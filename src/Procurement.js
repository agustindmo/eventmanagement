import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue, push, update, set } from 'firebase/database';
import { 
  ShoppingCart, Plus, Search, FileText, X, CheckCircle, 
  Filter, DollarSign, ArrowLeft, ExternalLink, Briefcase, Users, Layout, Tag
} from 'lucide-react';
import './Procurement.css';

// --- Sub-component for the Add/Edit Modal ---
function ProcurementModal({ item, onClose, onSave }) {
  // State for Form Data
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
    docLink: item?.docLink || ''
  });

  // State for Active Offer Tab (1, 2, or 3)
  const [activeOfferTab, setActiveOfferTab] = useState(1);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAreaChange = (e) => {
    const { value, checked } = e.target;
    setFormData(prev => {
      const currentAreas = prev.areas || [];
      if (checked) return { ...prev, areas: [...currentAreas, value] };
      else return { ...prev, areas: currentAreas.filter(area => area !== value) };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content procurement-modal">
        <div className="modal-header">
            <div>
              <h2>{item.key ? 'Editar Requerimiento' : 'Nuevo Requerimiento'}</h2>
              <p className="modal-subtitle">Gestión de compras y proveedores</p>
            </div>
            <button className="close-modal-btn" onClick={onClose}><X size={24}/></button>
        </div>
        
        <form onSubmit={handleSubmit} className="procurement-form">
          
          {/* Section 1: Core Info */}
          <div className="form-block">
              <h3 className="block-title"><Tag size={16}/> Detalles del Item</h3>
              <div className="form-grid">
                  <div className="form-group span-full">
                    <label>Producto o Servicio</label>
                    <input name="productService" value={formData.productService} onChange={handleInputChange} placeholder="Ej. Servicio de Catering" required />
                  </div>
                  <div className="form-group">
                    <label>Cantidad</label>
                    <input name="quantity" type="number" value={formData.quantity} onChange={handleInputChange} placeholder="0" />
                  </div>
                  <div className="form-group">
                    <label>Presupuesto ($)</label>
                    <div className="input-icon-wrap">
                        <DollarSign size={14}/>
                        <input name="budget" type="number" value={formData.budget} onChange={handleInputChange} placeholder="0.00" />
                    </div>
                  </div>
              </div>
          </div>

          {/* Section 2: Areas (Checkboxes) */}
          <div className="form-block">
              <h3 className="block-title"><Users size={16}/> Áreas Impactadas</h3>
              <div className="checkbox-group">
                  {['Evento', 'Stands', 'Conferencias', 'Logística', 'Marketing'].map(area => (
                      <label key={area} className={`chk-label ${formData.areas.includes(area) ? 'active' : ''}`}>
                          <input type="checkbox" name="areas" value={area} checked={formData.areas.includes(area)} onChange={handleAreaChange} />
                          {area}
                      </label>
                  ))}
              </div>
          </div>

          {/* Section 3: Offers (Tabs) */}
          <div className="form-block">
              <h3 className="block-title"><Briefcase size={16}/> Comparativa de Ofertas</h3>
              
              <div className="offer-tabs">
                  {[1, 2, 3].map(num => (
                      <button 
                        key={num} 
                        type="button" 
                        className={`offer-tab-btn ${activeOfferTab === num ? 'active' : ''}`}
                        onClick={() => setActiveOfferTab(num)}
                      >
                        Oferta {num}
                      </button>
                  ))}
              </div>

              <div className="offer-content">
                  <div className="form-group">
                      <label>Proveedor / Empresa (Oferta {activeOfferTab})</label>
                      <input 
                        name={`offer${activeOfferTab}_offeree`} 
                        value={formData[`offer${activeOfferTab}_offeree`]} 
                        onChange={handleInputChange} 
                        placeholder="Nombre del Proveedor" 
                      />
                  </div>
                  <div className="form-group">
                      <label>Precio Oferta {activeOfferTab} ($)</label>
                      <div className="input-icon-wrap">
                          <DollarSign size={14}/>
                          <input 
                            name={`offer${activeOfferTab}_price`} 
                            type="number" 
                            value={formData[`offer${activeOfferTab}_price`]} 
                            onChange={handleInputChange} 
                            placeholder="0.00" 
                          />
                      </div>
                  </div>
              </div>
          </div>

          {/* Section 4: Status & Docs */}
          <div className="form-block gray-bg">
              <div className="form-grid">
                  <div className="form-group span-full">
                      <label>Link a Documento (Drive/PDF)</label>
                      <div className="input-icon-wrap">
                          <ExternalLink size={14}/>
                          <input name="docLink" value={formData.docLink} onChange={handleInputChange} placeholder="https://drive.google.com/..." />
                      </div>
                  </div>
                  <div className="form-group span-full">
                      <label>Estado del Proceso</label>
                      <select name="status" value={formData.status} onChange={handleInputChange} className={`status-select ${formData.status.toLowerCase().replace(' ', '-')}`}>
                        <option value="Not Started">No Iniciado</option>
                        <option value="Negotiating">Cotizando</option>
                        <option value="Confirmed">Confirmado</option>
                        <option value="Rejected">Rechazado</option>
                      </select>
                  </div>
              </div>
          </div>

          <div className="modal-footer">
             <button type="submit" className="btn-save full-width"><CheckCircle size={18}/> Guardar Cambios</button>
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
  const [searchTerm, setSearchTerm] = useState('');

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
      update(ref(db, `procurement/${editingItem.key}`), formData);
    } else {
      push(ref(db, 'procurement'), formData);
    }
    setEditingItem(null);
  };

  const filteredItems = items.filter(item => 
      item.productService.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.areas && item.areas.some(a => a.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  return (
    <div className="procurement-container">
      <div className="procurement-header">
        <div className="header-left">
            <button className="back-button" onClick={() => onNavigate('dashboard')}><ArrowLeft size={20}/></button>
            <div>
              <h1>Compras</h1>
              <p className="subtitle">Gestión de proveedores y presupuesto</p>
            </div>
        </div>
        <button className="add-item-btn" onClick={() => setEditingItem({})}>
            <Plus size={18} /> Nuevo
        </button>
      </div>

      <div className="procurement-toolbar">
          <div className="search-box">
              <Search size={18}/>
              <input 
                placeholder="Buscar item..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
          </div>
      </div>

      <div className="procurement-content">
        <div className="table-card">
            <div className="table-responsive">
                <table className="procurement-table">
                <thead>
                    <tr>
                    <th>Item</th>
                    <th>Cant.</th>
                    <th>Áreas</th>
                    <th>Oferta 1</th>
                    <th>Oferta 2</th>
                    <th>Oferta 3</th>
                    <th>Presupuesto</th>
                    <th>Docs</th>
                    <th>Estado</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredItems.map(item => (
                    <tr key={item.key} onClick={() => setEditingItem(item)} className="clickable-row">
                        <td className="main-cell">{item.productService}</td>
                        <td>{item.quantity || '-'}</td>
                        <td>
                            <div className="area-tags">
                                {item.areas && item.areas.slice(0, 2).map(a => <span key={a}>{a}</span>)}
                                {item.areas && item.areas.length > 2 && <span>+{item.areas.length - 2}</span>}
                            </div>
                        </td>
                        <td className={item.offer1_price ? 'has-offer' : 'no-offer'}>{item.offer1_price ? `$${item.offer1_price}` : '-'}</td>
                        <td className={item.offer2_price ? 'has-offer' : 'no-offer'}>{item.offer2_price ? `$${item.offer2_price}` : '-'}</td>
                        <td className={item.offer3_price ? 'has-offer' : 'no-offer'}>{item.offer3_price ? `$${item.offer3_price}` : '-'}</td>
                        <td className="budget-cell">{item.budget ? `$${item.budget}` : '-'}</td>
                        <td onClick={(e) => e.stopPropagation()}>
                            {item.docLink ? (
                                <a href={item.docLink} target="_blank" rel="noopener noreferrer" className="doc-link-btn" title="Ver Documento">
                                    <FileText size={16}/>
                                </a>
                            ) : <span className="text-muted">-</span>}
                        </td>
                        <td>
                            <span className={`status-pill status-${(item.status || 'not-started').toLowerCase().replace(' ', '-')}`}>
                                {item.status === 'Not Started' ? 'Pendiente' : item.status === 'Negotiating' ? 'Cotizando' : item.status === 'Confirmed' ? 'Confirmado' : item.status}
                            </span>
                        </td>
                    </tr>
                    ))}
                    {filteredItems.length === 0 && (
                        <tr><td colSpan="9" className="empty-table">No se encontraron items.</td></tr>
                    )}
                </tbody>
                </table>
            </div>
        </div>
      </div>
      
      {editingItem && <ProcurementModal item={editingItem} onClose={() => setEditingItem(null)} onSave={handleSaveItem} />}
    </div>
  );
}

export default Procurement;