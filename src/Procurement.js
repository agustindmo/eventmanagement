
import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue, push, update, set } from 'firebase/database';
import './Procurement.css';


// --- Sub-component for the Add/Edit Modal ---
function ProcurementModal({ item, onClose, onSave }) {
 const [formData, setFormData] = useState({
   productService: item?.productService || '',
   quantity: item?.quantity || '',
   areas: item?.areas || [],
   offer1_price: item?.offer1_price || '',
   offer1_offeree: item?.offer1_offeree || '',
   offer2_price: item?.offer2_price || '',
   offer2_offeree: item?.offer2_offeree || '',
   offer3_price: item?.offer3_price || '',
   offer3_offeree: item?.offer3_offeree || '',
   budget: item?.budget || '',
   status: item?.status || 'Not Started',
 });


 const handleInputChange = (e) => {
   const { name, value } = e.target;
   setFormData(prev => ({ ...prev, [name]: value }));
 };


 // --- UPDATED: Handle Area change using checkboxes ---
 const handleAreaChange = (e) => {
   const { value, checked } = e.target;
   setFormData(prev => {
     const currentAreas = prev.areas;
     if (checked) {
       // Add the area if it's not already there
       return { ...prev, areas: [...currentAreas, value] };
     } else {
       // Remove the area
       return { ...prev, areas: currentAreas.filter(area => area !== value) };
     }
   });
 };


 const handleSubmit = (e) => {
   e.preventDefault();
   onSave(formData);
 };


 return (
   <div className="modal-overlay">
     <div className="modal-content procurement-modal">
       <button className="close-modal-btn" onClick={onClose}>×</button>
       <h2>{item.key ? 'Edit' : 'Add'} Product/Service</h2>
       <form onSubmit={handleSubmit} className="procurement-form">
         <input name="productService" value={formData.productService} onChange={handleInputChange} placeholder="Product / Service" required />
         <input name="quantity" type="number" value={formData.quantity} onChange={handleInputChange} placeholder="Quantity (if applicable)" />
        
         {/* --- UPDATED: Replaced <select multiple> with checkboxes --- */}
         <fieldset className="checkbox-group-fieldset">
           <legend>Area(s)</legend>
           <div className="checkbox-group">
             <label>
               <input type="checkbox" name="areas" value="Event" checked={formData.areas.includes('Event')} onChange={handleAreaChange} />
               Event
             </label>
             <label>
               <input type="checkbox" name="areas" value="Booths" checked={formData.areas.includes('Booths')} onChange={handleAreaChange} />
               Booths
             </label>
             <label>
               <input type="checkbox" name="areas" value="Conferences" checked={formData.areas.includes('Conferences')} onChange={handleAreaChange} />
               Conferences
             </label>
           </div>
         </fieldset>
        
         <fieldset>
           <legend>Offer 1</legend>
           <input name="offer1_price" type="number" value={formData.offer1_price} onChange={handleInputChange} placeholder="Price" />
           <input name="offer1_offeree" value={formData.offer1_offeree} onChange={handleInputChange} placeholder="Offeree" />
         </fieldset>
         <fieldset>
           <legend>Offer 2</legend>
           <input name="offer2_price" type="number" value={formData.offer2_price} onChange={handleInputChange} placeholder="Price" />
           <input name="offer2_offeree" value={formData.offer2_offeree} onChange={handleInputChange} placeholder="Offeree" />
         </fieldset>
         <fieldset>
           <legend>Offer 3</legend>
           <input name="offer3_price" type="number" value={formData.offer3_price} onChange={handleInputChange} placeholder="Price" />
           <input name="offer3_offeree" value={formData.offer3_offeree} onChange={handleInputChange} placeholder="Offeree" />
         </fieldset>
         <input name="budget" type="number" value={formData.budget} onChange={handleInputChange} placeholder="Budget Price" />
         <select name="status" value={formData.status} onChange={handleInputChange}>
           <option value="Not Started">Not Started</option>
           <option value="Negotiating">Negotiating</option>
           <option value="Confirmed">Confirmed</option>
         </select>
         <div className="modal-buttons">
           <button type="submit" className="btn-assign">Save</button>
         </div>
       </form>
     </div>
   </div>
 );
}




// --- Main Procurement Component ---
function Procurement({ onNavigate }) {
 const [items, setItems] = useState([]);
 const [isLoading, setIsLoading] = useState(true);
 const [editingItem, setEditingItem] = useState(null);
  useEffect(() => {
   const procurementRef = ref(db, 'procurement');
   const unsubscribe = onValue(procurementRef, (snapshot) => {
     const data = snapshot.val();
     const loadedItems = data ? Object.entries(data).map(([key, value]) => ({ key, ...value })) : [];
     setItems(loadedItems);
     setIsLoading(false);
   });
   return () => unsubscribe();
 }, []);


 const handleSaveItem = (formData) => {
   if (editingItem.key) {
     // Update existing item
     const itemRef = ref(db, `procurement/${editingItem.key}`);
     update(itemRef, formData);
   } else {
     // Add new item
     const procurementRef = ref(db, 'procurement');
     const newItemRef = push(procurementRef);
     set(newItemRef, formData);
   }
   setEditingItem(null);
 };


 if (isLoading) return <div className="loading-screen">Loading Procurement Data...</div>;


 return (
   <div className="procurement-container">
     <button className="back-button" onClick={() => onNavigate('dashboard')}>
       &larr; Back to Dashboard
     </button>
     <div className="procurement-header">
       <h1>Procurement Management</h1>
       <button className="add-item-btn" onClick={() => setEditingItem({})}>+ Add Product/Service</button>
     </div>
     <div className="procurement-table-container">
       <table className="procurement-table">
         <thead>
           <tr>
             <th>Product/Service</th>
             <th>Qty</th>
             <th>Area(s)</th>
             <th>Offer 1</th>
             <th>Offer 2</th>
             <th>Offer 3</th>
             <th>Budget</th>
             <th>Status</th>
           </tr>
         </thead>
         <tbody>
           {items.map(item => (
             <tr key={item.key} onClick={() => setEditingItem(item)}>
               <td>{item.productService}</td>
               <td>{item.quantity}</td>
               <td>{item.areas ? item.areas.join(', ') : ''}</td>
               <td>{item.offer1_price ? `$${item.offer1_price} (${item.offer1_offeree})` : '-'}</td>
               <td>{item.offer2_price ? `$${item.offer2_price} (${item.offer2_offeree})` : '-'}</td>
               <td>{item.offer3_price ? `$${item.offer3_price} (${item.offer3_offeree})` : '-'}</td>
               <td>{item.budget ? `$${item.budget}` : '-'}</td>
               <td><span className={`status-pill status-${(item.status || '').toLowerCase().replace(' ', '-')}`}>{item.status}</span></td>
             </tr>
           ))}
         </tbody>
       </table>
     </div>
     {editingItem && <ProcurementModal item={editingItem} onClose={() => setEditingItem(null)} onSave={handleSaveItem} />}
   </div>
 );
}


export default Procurement;





