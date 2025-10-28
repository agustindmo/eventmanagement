import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue, update, set, remove } from 'firebase/database';
import { generateReservationPDF } from './pdfGenerator';
import ClientMap from './ClientMap';
import './Sales.css';


// --- Sub-component for the simple "Negotiation" Modal ---
function NegotiationModal({ booth, onClose, onSave }) {
 const [clientName, setClientName] = useState(booth.clientInfo?.clientName || '');
 const [vendorId, setVendorId] = useState(booth.clientInfo?.vendorId || '');


 const handleSubmit = (e) => {
   e.preventDefault();
   onSave(booth.numero, { clientName, vendorId });
   onClose();
 };
  return (
   <div className="modal-overlay">
     <div className="modal-content sales-modal">
       <button className="close-modal-btn" onClick={onClose}>×</button>
       <h2>Negotiation for Booth #{booth.numero}</h2>
       <form onSubmit={handleSubmit} className="reservation-form">
         <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client's Name" required />
         <input value={vendorId} onChange={(e) => setVendorId(e.target.value)} placeholder="Vendor ID" />
         <div className="modal-buttons">
           <button type="submit" className="btn-assign">Save Negotiation</button>
         </div>
       </form>
     </div>
   </div>
 );
}


// --- Sub-component for the full "Reservation" Modal ---
function ReservationModal({ booth, onClose, onSave }) {
 const [formData, setFormData] = useState({
   clientName: booth.clientInfo?.clientName || '',
   clientId: booth.clientInfo?.clientId || '',
   clientPhone: booth.clientInfo?.clientPhone || '',
   clientEmail: booth.clientInfo?.clientEmail || '',
   vendorId: booth.clientInfo?.vendorId || '',
   price: booth.clientInfo?.price || '',
   paymentType: booth.clientInfo?.paymentType || 'full',
   paymentDates: booth.clientInfo?.paymentDates || ['']
 });


 const handleInputChange = (e) => {
   const { name, value } = e.target;
   setFormData(prev => ({ ...prev, [name]: value }));
 };


 const handleDateChange = (index, value) => {
   const newDates = [...formData.paymentDates];
   newDates[index] = value;
   setFormData(prev => ({ ...prev, paymentDates: newDates }));
 };


 const addPaymentDate = () => {
   setFormData(prev => ({ ...prev, paymentDates: [...prev.paymentDates, ''] }));
 };


 const handleSubmit = (e) => {
   e.preventDefault();
   onSave(booth.numero, formData);
   onClose();
 };


 return (
   <div className="modal-overlay">
     <div className="modal-content sales-modal">
       <button className="close-modal-btn" onClick={onClose}>×</button>
       <h2>Reserve Booth #{booth.numero}</h2>
       <form onSubmit={handleSubmit} className="reservation-form">
         <input name="clientName" value={formData.clientName} onChange={handleInputChange} placeholder="Client's Name" required />
         <input name="clientId" value={formData.clientId} onChange={handleInputChange} placeholder="Client's ID" required />
         <input name="clientPhone" value={formData.clientPhone} onChange={handleInputChange} placeholder="Client Phone Number" required />
         <input name="clientEmail" type="email" value={formData.clientEmail} onChange={handleInputChange} placeholder="Client Email" required />
         <input name="vendorId" value={formData.vendorId} onChange={handleInputChange} placeholder="Vendor ID" />
         <input name="price" type="number" value={formData.price} onChange={handleInputChange} placeholder="Price" required />
         <select name="paymentType" value={formData.paymentType} onChange={handleInputChange}>
           <option value="full">Full Payment</option>
           <option value="installments">Installments</option>
         </select>
         <div className="payment-dates">
           <label>Payment Date(s):</label>
           {formData.paymentDates.map((date, index) => (
             <input key={index} type="date" value={date} onChange={(e) => handleDateChange(index, e.target.value)} required />
           ))}
           {formData.paymentType === 'installments' && (
             <button type="button" onClick={addPaymentDate} className="add-date-btn">+ Add Date</button>
           )}
         </div>
         <div className="modal-buttons">
           <button type="submit" className="btn-assign">Save Reservation</button>
         </div>
       </form>
     </div>
   </div>
 );
}


function Sales({ onNavigate }) {
 const [activeView, setActiveView] = useState('map');
 const [booths, setBooths] = useState([]);
 const [clientTags, setClientTags] = useState([]);
 const [isLoading, setIsLoading] = useState(true);
 const [modalState, setModalState] = useState({ type: null, booth: null });


 useEffect(() => {
   const salesRef = ref(db, 'sales');
   const unsubscribe = onValue(salesRef, (snapshot) => {
     const data = snapshot.val() || {};
     const boothsData = data.booths ? Object.values(data.booths) : [];
     boothsData.sort((a, b) => Number(a.numero) - Number(b.numero));
     setBooths(boothsData);


     const tagsData = data.clientTags ? Object.entries(data.clientTags).map(([id, val]) => ({ id, ...val })) : [];
     setClientTags(tagsData);
    
     setIsLoading(false);
   });
   return () => unsubscribe();
 }, []);


 const handleStartNegotiation = (boothNumber, negotiationInfo) => {
   const boothRef = ref(db, `sales/booths/${boothNumber}`);
   const tagRef = ref(db, `sales/clientTags/${boothNumber}`);
   const newTag = {
     id: String(boothNumber),
     boothNumber: String(boothNumber),
     clientName: negotiationInfo.clientName,
     statusClass: 'status-negotiating',
     x: 50,
     y: 50
   };
  
   update(boothRef, { status: 'Negotiating', clientInfo: negotiationInfo });
   set(tagRef, newTag);
 };


 const handleSaveReservation = (boothNumber, clientInfo) => {
   const boothRef = ref(db, `sales/booths/${boothNumber}`);
   const tagRef = ref(db, `sales/clientTags/${boothNumber}`);
  
   const existingTag = clientTags.find(t => t.id === String(boothNumber));
  
   const newTag = {
     id: String(boothNumber),
     boothNumber: String(boothNumber),
     clientName: clientInfo.clientName,
     statusClass: 'status-reserved',
     x: existingTag?.x || 100,
     y: existingTag?.y || 100,
   };


   update(boothRef, { status: 'Reserved', clientInfo });
   set(tagRef, newTag);
 };


 const handleCancel = (boothNumber) => {
   if (window.confirm("Are you sure you want to cancel this negotiation/reservation?")) {
     const boothRef = ref(db, `sales/booths/${boothNumber}`);
     const tagRef = ref(db, `sales/clientTags/${boothNumber}`);
     update(boothRef, { status: 'Available', clientInfo: null });
     remove(tagRef);
   }
 };
  const handleTagMove = (tagId, newPosition) => {
   const tagRef = ref(db, `sales/clientTags/${tagId}`);
   update(tagRef, newPosition);
 };


 const renderBoothsList = () => {
   if (isLoading) return <p>Loading booths...</p>;
   return (
     <div className="booths-grid">
       {booths.map(booth => (
         <div key={booth.numero} className={`booth-card status-${(booth.status || 'Available').toLowerCase()}`}>
           <div className="booth-header">
             <h3>Booth #{booth.numero}</h3>
             <span className="booth-size">{booth.tamano}</span>
           </div>
           <div className="booth-status">Status: <strong>{booth.status || 'Available'}</strong></div>
           {booth.clientInfo && (
             <div className="client-info">
               <strong>Client:</strong> {booth.clientInfo.clientName}
             </div>
           )}
           <div className="booth-actions">
             {(!booth.status || booth.status === 'Available') && (
               <>
                 <button className="negotiate-btn" onClick={() => setModalState({ type: 'negotiate', booth })}>Negotiate</button>
                 <button className="reserve-btn" onClick={() => setModalState({ type: 'reserve', booth })}>Reserve</button>
               </>
             )}
             {booth.status === 'Negotiating' && (
               <>
                 <button className="reserve-btn" onClick={() => setModalState({ type: 'reserve', booth })}>Reserve</button>
                 <button className="cancel-btn" onClick={() => handleCancel(booth.numero)}>Close Negotiation</button>
               </>
             )}
             {booth.status === 'Reserved' && (
               <>
                 <button className="pdf-btn" onClick={() => generateReservationPDF(booth)}>Generate PDF</button>
                 <button className="cancel-btn" onClick={() => handleCancel(booth.numero)}>Cancel Reservation</button>
               </>
             )}
              {(booth.status === 'Reserved' || booth.status === 'Negotiating') && (
                <button className="edit-btn" onClick={() => setModalState({ type: 'reserve', booth })}>Edit</button>
             )}
           </div>
         </div>
       ))}
     </div>
   );
 };


 return (
   <div className="sales-container">
     <button className="back-button" onClick={() => onNavigate('dashboard')}>&larr; Back</button>
     <div className="sales-header">
       <h1>Sales Information</h1>
       <div className="sales-toggle">
         <button className={`toggle-btn ${activeView === 'map' ? 'active' : ''}`} onClick={() => setActiveView('map')}>Map</button>
         <button className={`toggle-btn ${activeView === 'booths' ? 'active' : ''}`} onClick={() => setActiveView('booths')}>Booths</button>
         <button className={`toggle-btn ${activeView === 'partners' ? 'active' : ''}`} onClick={() => setActiveView('partners')}>Partners</button>
       </div>
     </div>


     <div className="sales-content">
       {activeView === 'map' && <ClientMap clientTags={clientTags} onTagMove={handleTagMove} />}
       {activeView === 'booths' && renderBoothsList()}
       {activeView === 'partners' && <div className="placeholder-content"><h2>Partners View</h2><p>This area is under construction.</p></div>}
     </div>


     {modalState.type === 'negotiate' && <NegotiationModal booth={modalState.booth} onClose={() => setModalState({ type: null, booth: null })} onSave={handleStartNegotiation} />}
     {modalState.type === 'reserve' && <ReservationModal booth={modalState.booth} onClose={() => setModalState({ type: null, booth: null })} onSave={handleSaveReservation} />}
   </div>
 );
}


export default Sales;






