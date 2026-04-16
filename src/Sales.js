import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue, update, set, remove } from 'firebase/database';
import { generateReservationPDF } from './pdfGenerator';
import ClientMap from './ClientMap';
import { 
  LayoutList, Map as MapIcon, Award, Handshake, CalendarDays, 
  FileText, X, Search, FileCheck, Plus, Trash2, DollarSign, CreditCard, Calendar, CheckCircle,
  User, AlertTriangle
} from 'lucide-react';
import './Sales.css';

// --- MODALS ---

function NegotiationModal({ item, type, onClose, onSave }) {
    const [clientName, setClientName] = useState(item.clientInfo?.clientName || '');
    const [vendorId, setVendorId] = useState(item.clientInfo?.vendorId || '');
    const [notes, setNotes] = useState(item.clientInfo?.notes || '');

    const handleSubmit = (e) => { 
        e.preventDefault(); 
        onSave(item, { clientName, vendorId, notes }, 'Negotiating'); 
        onClose(); 
    };

    return (
      <div className="modal-overlay">
        <div className="modal-content sales-modal">
          <div className="modal-header rich">
             <div>
               <p className="eyebrow">Negociación</p>
               <h2><Handshake size={24}/> Iniciar conversación</h2>
               <span className="subtext">Agrega datos del prospecto antes de reservar.</span>
             </div>
             <button className="close-modal-btn" onClick={onClose}><X size={24}/></button>
          </div>
          <div className="modal-body modern-body">
             <div className="item-summary pill-row">
                <span className="badge-id">#{item.numero || item.id}</span>
                <span className="item-title">{type === 'booth' ? `Stand` : item.name}</span>
                <span className="status-chip negotiating">Negociando</span>
             </div>
             <form onSubmit={handleSubmit} className="sales-form grid-two">
                <div className="form-group">
                    <label>Prospecto / Cliente</label>
                    <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Ej. Empresa ABC" required />
                </div>
                <div className="form-group">
                    <label>Vendedor asignado</label>
                    <input value={vendorId} onChange={(e) => setVendorId(e.target.value)} placeholder="Nombre completo" />
                </div>
                <div className="form-group full-span">
                    <label>Notas iniciales</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interés alto, decisión en 2 días..." />
                </div>
                <div className="modal-footer">
                    <button type="submit" className="btn-primary full-width">Iniciar negociación</button>
                </div>
             </form>
          </div>
        </div>
      </div>
    );
}

function ReservationModal({ item, type, onClose, onSave }) {
    const [formData, setFormData] = useState({
      clientName: item.clientInfo?.clientName || '', 
      clientId: item.clientInfo?.clientId || '',
      clientPhone: item.clientInfo?.clientPhone || '', 
      clientEmail: item.clientInfo?.clientEmail || '',
      vendorId: item.clientInfo?.vendorId || '', 
      price: item.clientInfo?.price || item.price || '',
    });

    // Payment Logic
    const [paymentType, setPaymentType] = useState(item.clientInfo?.paymentType || 'full'); // 'full' | 'installments'
    const [installments, setInstallments] = useState(item.clientInfo?.installments || [{ date: '', amount: '' }]);

    // Handlers
    const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
    
    const handleInstChange = (index, field, value) => {
        const newInst = [...installments];
        newInst[index][field] = value;
        setInstallments(newInst);
    };
    const addInst = () => setInstallments([...installments, { date: '', amount: '' }]);
    const removeInst = (index) => { const n = [...installments]; n.splice(index, 1); setInstallments(n); };

    // Validation / Calculation
    const totalPrice = parseFloat(formData.price) || 0;
    const coveredAmount = installments.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
    const remaining = totalPrice - coveredAmount;

    const handleSubmit = (e) => { 
        e.preventDefault(); 
        const payload = {
            ...formData,
            paymentType,
            installments: paymentType === 'installments' ? installments : []
        };
        onSave(item, payload, 'Reserved'); 
        onClose(); 
    };

    return (
      <div className="modal-overlay">
        <div className="modal-content sales-modal wide-modal">
          <div className="modal-header-modern">
             <div className="header-text">
                 <h2>Reservar {type === 'booth' ? 'Stand' : 'Auspicio'}</h2>
                 <p>{type === 'booth' ? `Stand #${item.numero}` : item.name}</p>
             </div>
             <button className="close-modern" onClick={onClose}><X size={20}/></button>
          </div>
          
          <form onSubmit={handleSubmit} className="sales-modern-grid">
             {/* LEFT COLUMN: Client Data */}
             <div className="modern-col">
                 <h3 className="section-head"><User size={16}/> Datos del cliente</h3>
                 <div className="field-group">
                     <label>Razón social</label>
                     <input name="clientName" value={formData.clientName} onChange={handleInputChange} placeholder="Nombre de la empresa" required />
                 </div>
                 <div className="field-row">
                     <div className="field-group">
                         <label>RUC / CI</label>
                         <input name="clientId" value={formData.clientId} onChange={handleInputChange} required />
                     </div>
                     <div className="field-group">
                         <label>Celular</label>
                         <input name="clientPhone" value={formData.clientPhone} onChange={handleInputChange} />
                     </div>
                 </div>
                 <div className="field-group">
                     <label>Email corporativo</label>
                     <input name="clientEmail" type="email" value={formData.clientEmail} onChange={handleInputChange} required />
                 </div>
                 <div className="field-group">
                     <label>Vendedor asignado</label>
                     <input name="vendorId" value={formData.vendorId} onChange={handleInputChange} placeholder="Ej. Maria Perez" />
                 </div>
             </div>

             {/* RIGHT COLUMN: Payment Data */}
             <div className="modern-col payment-col">
                 <h3 className="section-head"><CreditCard size={16}/> Acuerdo de pago</h3>
                 
                 <div className="price-display">
                    <label>Valor total ($)</label>
                    <input name="price" type="number" value={formData.price} onChange={handleInputChange} className="big-price-input" required />
                 </div>

                 <div className="payment-type-switch">
                     <button type="button" className={paymentType === 'full' ? 'active' : ''} onClick={() => setPaymentType('full')}>
                        Contado
                     </button>
                     <button type="button" className={paymentType === 'installments' ? 'active' : ''} onClick={() => setPaymentType('installments')}>
                        Crédito
                     </button>
                 </div>

                 {paymentType === 'installments' ? (
                     <div className="installments-box">
                         <div className="inst-table-head">
                             <span>Fecha de pago</span>
                             <span>Monto ($)</span>
                         </div>
                         <div className="inst-scroll">
                            {installments.map((inst, i) => (
                                <div key={i} className="inst-input-row">
                                    <input type="date" value={inst.date} onChange={(e) => handleInstChange(i, 'date', e.target.value)} required />
                                    <input type="number" value={inst.amount} onChange={(e) => handleInstChange(i, 'amount', e.target.value)} required />
                                    <button type="button" className="remove-row" onClick={() => removeInst(i)}><X size={14}/></button>
                                </div>
                            ))}
                         </div>
                         <button type="button" className="add-inst-btn" onClick={addInst}><Plus size={14}/> Agregar cuota</button>
                         
                         <div className={`balance-status ${Math.abs(remaining) < 1 ? 'ok' : 'pending'}`}>
                             {Math.abs(remaining) < 1 ? <CheckCircle size={14}/> : <AlertTriangle size={14}/>}
                             <span>Restante: <strong>${remaining.toFixed(2)}</strong></span>
                         </div>
                     </div>
                 ) : (
                     <div className="full-payment-msg">
                         <CheckCircle size={32}/>
                         <p>Pago único contra entrega de factura.</p>
                     </div>
                 )}
             </div>

             <div className="modal-footer full-width">
                <button type="submit" className="btn-save-lg">Confirmar Reserva</button>
             </div>
          </form>
        </div>
      </div>
    );
}

function ContractModal({ item, type, onClose, onSave }) {
    const [formData, setFormData] = useState({
        contractLink: item.clientInfo?.contractLink || '',
        price: item.clientInfo?.price || item.price || '',
        notes: item.clientInfo?.notes || ''
    });

    const handleSubmit = (e) => { 
        e.preventDefault();
        onSave(item, { ...item.clientInfo, ...formData }, 'Contracted'); 
        onClose(); 
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content sales-modal">
                <div className="modal-header">
                    <h2><FileCheck size={24}/> Finalizar contrato</h2>
                    <button className="close-modal-btn" onClick={onClose}><X size={24}/></button>
                </div>
                <div className="item-summary">
                     <span className="item-title">{type === 'booth' ? `Stand #${item.numero}` : item.name}</span>
                     <span className="client-tag">{item.clientInfo?.clientName}</span>
                </div>
                
                <form onSubmit={handleSubmit} className="sales-form">
                    <div className="form-group">
                        <label>Monto final contrato ($)</label>
                        <input type="number" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
                    </div>
                    <div className="form-group">
                        <label>Link al documento (PDF/Drive)</label>
                        <input value={formData.contractLink} onChange={e => setFormData({...formData, contractLink: e.target.value})} placeholder="https://..." />
                    </div>
                    <div className="form-group">
                        <label>Observaciones finales</label>
                        <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                    </div>
                    
                    <div className="modal-footer">
                        <button type="submit" className="btn-primary btn-success full-width">
                            Cerrar contrato
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// --- MAIN SALES COMPONENT ---

function Sales({ onNavigate }) {
  const [activeView, setActiveView] = useState('list');
  const [booths, setBooths] = useState([]);
  const [sponsorships, setSponsorships] = useState([]);
  const [clientTags, setClientTags] = useState([]);
  const [tagInfo, setTagInfo] = useState(null);
  const [dragLocked, setDragLocked] = useState(false);
  const [modalState, setModalState] = useState({ type: null, item: null, itemType: null });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    const salesRef = ref(db, 'sales');
    const unsubscribe = onValue(salesRef, (snapshot) => {
      const data = snapshot.val() || {};
      const boothsData = data.booths ? Object.values(data.booths) : [];
      boothsData.sort((a, b) => (parseInt(a.numero) || 0) - (parseInt(b.numero) || 0));
      setBooths(boothsData);
      
      const spData = data.sponsorships ? Object.entries(data.sponsorships).map(([key, val]) => ({ index: key, ...val })) : [];
      setSponsorships(spData);
      const tagsData = data.clientTags ? Object.entries(data.clientTags).map(([id, val]) => ({ id, ...val })) : [];
      setClientTags(tagsData);
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = (item, clientInfo, status, itemType) => {
      let path = '';
      let tagPath = '';
      let tagData = null;

      if (itemType === 'booth') {
          const index = booths.findIndex(b => b.numero === item.numero);
          if(index === -1) return;
          path = `sales/booths/${index}`;
          tagPath = `sales/clientTags/${item.numero}`;
          tagData = { id: String(item.numero), boothNumber: String(item.numero), clientName: clientInfo?.clientName, statusClass: `status-${status.toLowerCase()}`, x: 50, y: 50 };
      } else {
          path = `sales/sponsorships/${item.index}`;
      }

      update(ref(db, path), { status, clientInfo })
          .then(() => {
              if (tagPath) {
                  if (status !== 'Available') update(ref(db, tagPath), tagData);
                  else remove(ref(db, tagPath));
              }
          });
  };

  const handleWrapperSave = (item, data, status) => { handleUpdateStatus(item, data, status, modalState.itemType); };
  const handleCancel = (item, itemType) => { if (window.confirm("¿Liberar este espacio?")) handleUpdateStatus(item, null, 'Available', itemType); };

  const getStatusMeta = (status = 'Available') => {
      const dict = {
        Available: { label: 'Disponible', pill: 'pill-available', tone: 'tone-available' },
        Negotiating: { label: 'Negociando', pill: 'pill-negotiating', tone: 'tone-negotiating' },
        Reserved: { label: 'Reservado', pill: 'pill-reserved', tone: 'tone-reserved' },
        Contracted: { label: 'Contratado', pill: 'pill-contracted', tone: 'tone-contracted' },
      };
      return dict[status] || dict.Available;
  };

  const renderActions = (item, type) => {
      const status = item.status || 'Available';
      return (
          <div className="actions-row">
              {status === 'Available' && (
                  <>
                    <button className="btn-icon" title="Negociar" onClick={() => setModalState({ type: 'negotiate', item, itemType: type })}><Handshake size={18}/></button>
                    <button className="btn-icon" title="Reservar" onClick={() => setModalState({ type: 'reserve', item, itemType: type })}><CalendarDays size={18}/></button>
                  </>
              )}
              {status === 'Negotiating' && (
                  <button className="btn-icon" title="Reservar" onClick={() => setModalState({ type: 'reserve', item, itemType: type })}><CalendarDays size={18}/></button>
              )}
              {(status === 'Reserved' || status === 'Contracted') && (
                  <>
                     <button className="btn-icon" title="PDF Reserva" onClick={() => generateReservationPDF(item, 'Reserva')}><FileText size={18}/></button>
                     {status === 'Contracted' && (
                        <button className="btn-icon success-hover" title="Contrato" onClick={() => setModalState({ type: 'contract', item, itemType: type })}><FileCheck size={18}/></button>
                     )}
                  </>
              )}
              {status !== 'Available' && <button className="btn-icon danger-hover" title="Cancelar" onClick={() => handleCancel(item, type)}><X size={18}/></button>}
          </div>
      );
  };

  const filterList = (list) => list.filter(item => (statusFilter === 'All' || (item.status || 'Available') === statusFilter) && JSON.stringify(item).toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="sales-container">
      <div className="sales-header">
        <div className="header-left"><h1>Gestión de ventas</h1></div>
        <div className="sales-toggle">
          <button className={`toggle-btn ${activeView === 'list' ? 'active' : ''}`} onClick={() => setActiveView('list')}><LayoutList size={16}/> Stands</button>
          <button className={`toggle-btn ${activeView === 'sponsorships' ? 'active' : ''}`} onClick={() => setActiveView('sponsorships')}><Award size={16}/> Auspicios</button>
          <button className={`toggle-btn ${activeView === 'map' ? 'active' : ''}`} onClick={() => setActiveView('map')}><MapIcon size={16}/> Mapa</button>
        </div>
      </div>
      <div className="sales-toolbar">
         <div className="search-box"><Search size={18} /><input placeholder="Buscar..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /></div>
         <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="status-filter">
             <option value="All">Todos</option><option value="Available">Disponibles</option><option value="Negotiating">Negociando</option><option value="Reserved">Reservados</option><option value="Contracted">Contratados</option>
         </select>
      </div>
      <div className="sales-content">
        {activeView === 'list' && <div className="cards-rail stand-rail">{filterList(booths).map(b => {
             const meta = getStatusMeta(b.status || 'Available');
             const hasClient = Boolean(b.clientInfo);
             return (
             <div key={b.numero} className={`sale-card stand-card ${meta.tone}`}>
                 <div className="card-top">
                    <div className="id-badge">Stand #{b.numero}</div>
                    <span className={`pill ${meta.pill}`}>{meta.label}</span>
                 </div>
                 <div className="card-main-info stand-layout">
                    <div className="stand-price">
                      <p className="price-lg">${b.price || 'N/D'}</p>
                      <span className="caption">{b.tamano || 'Tamaño no definido'}</span>
                    </div>
                    <div className="stand-details">
                       <div className={`client-block ${hasClient ? '' : 'empty'}`}>
                          {hasClient ? (
                            <>
                              <p className="tag-label">Cliente</p>
                              <h3>{b.clientInfo.clientName}</h3>
                              <p className="vendor">Vend: {b.clientInfo.vendorId || 'N/D'}</p>
                            </>
                          ) : (
                            <p className="muted">Disponible. Asigna cliente y bloquea el stand.</p>
                          )}
                       </div>
                       <div className="meta-row">
                          <span><MapIcon size={14}/> {b.location || 'Ubicación N/D'}</span>
                          <span><CalendarDays size={14}/> {b.fecha || 'Fecha N/D'}</span>
                       </div>
                    </div>
                 </div>
                 <div className="card-footer lined">{renderActions(b, 'booth')}</div>
             </div>
        );})}</div>}
        {activeView === 'sponsorships' && <div className="cards-rail stand-rail">{filterList(sponsorships).map(sp => {
             const meta = getStatusMeta(sp.status || 'Available');
             const hasClient = Boolean(sp.clientInfo);
             return (
             <div key={sp.index} className={`sale-card stand-card ${meta.tone}`}>
                 <div className="card-top">
                    <div className="id-badge sp-badge">{sp.id}</div>
                    <span className={`pill ${meta.pill}`}>{meta.label}</span>
                 </div>
                 <div className="card-main-info stand-layout">
                    <div className="stand-price">
                      <p className="price-lg">${sp.price || 'N/D'}</p>
                      <span className="caption">{sp.location || 'Ubicación N/D'}</span>
                    </div>
                    <div className="stand-details">
                       <div className={`client-block ${hasClient ? '' : 'empty'}`}>
                          {hasClient ? (
                            <>
                              <p className="tag-label">Cliente</p>
                              <h3>{sp.clientInfo.clientName}</h3>
                            </>
                          ) : (
                            <p className="muted">Disponible. Asigna patrocinador.</p>
                          )}
                       </div>
                       <div className="meta-row">
                          <span><CalendarDays size={14}/> {sp.deadline || 'Fecha N/D'}</span>
                          <span><DollarSign size={14}/> Condiciones {sp.conditions || 'N/D'}</span>
                       </div>
                    </div>
                 </div>
                 <div className="card-footer lined">{renderActions(sp, 'sponsor')}</div>
             </div>
        );})}</div>}
        {activeView === 'map' && (
          <div className="map-panel">
            <div className="map-toolbar">
              <button className="pill-btn primary" onClick={() => setDragLocked(!dragLocked)}>
                {dragLocked ? 'Desbloquear drag' : 'Bloquear drag'}
              </button>
              <span className="map-hint">Click un numero para ver al cliente.</span>
            </div>
            <ClientMap
              clientTags={clientTags}
              disableDrag={dragLocked}
              onTagMove={(id, pos) => update(ref(db, `sales/clientTags/${id}`), pos)}
              onTagClick={(tag) => setTagInfo(tag)}
            />
            {tagInfo && (
              <div className="tag-info-card">
                <div className="tag-info-header">
                  <span>#{tagInfo.boothNumber}</span>
                  <button className="icon-btn danger" onClick={() => setTagInfo(null)}><X size={14}/></button>
                </div>
                <div className="tag-info-body">
                  <div><strong>Cliente:</strong> {tagInfo.clientName || 'N/A'}</div>
                  <div><strong>Estado:</strong> {tagInfo.statusClass ? tagInfo.statusClass.replace('status-','') : ''}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {modalState.type === 'negotiate' && <NegotiationModal item={modalState.item} type={modalState.itemType} onClose={()=>setModalState({type:null})} onSave={handleWrapperSave}/>}
      {modalState.type === 'reserve' && <ReservationModal item={modalState.item} type={modalState.itemType} onClose={()=>setModalState({type:null})} onSave={handleWrapperSave}/>}
      {modalState.type === 'contract' && <ContractModal item={modalState.item} type={modalState.itemType} onClose={()=>setModalState({type:null})} onSave={handleWrapperSave}/>}
    </div>
  );
}

export default Sales;
