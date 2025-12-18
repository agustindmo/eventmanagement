import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue, set, update, remove } from 'firebase/database';
import { 
  Calendar, 
  MapPin, 
  Store, 
  Armchair, 
  Save, 
  Plus, 
  Trash2,
  AlertTriangle,
  CalendarDays,
  Award,
  Copy,
  X,
  CheckCircle,
  RotateCcw // New Icon for Reset
} from 'lucide-react';
import './EventSetup.css';

function EventSetup() {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  
  // --- State Models ---
  const [generalInfo, setGeneralInfo] = useState({
    eventName: '',
    inaugurationDate: '',
    inaugurationTime: '',
    venue: '',
    startDate: '', 
    endDate: ''    
  });

  const [dailySchedule, setDailySchedule] = useState([]);
  const [sponsorships, setSponsorships] = useState([]);
  const [booths, setBooths] = useState([]);
  const [seatConfig, setSeatConfig] = useState({ totalSeats: 0, rows: 0, cols: 0 });

  // --- Load Data ---
  useEffect(() => {
    const fetchData = () => {
      onValue(ref(db, 'eventInfo/general'), (s) => s.exists() && setGeneralInfo(prev => ({ ...prev, ...s.val() })));
      onValue(ref(db, 'eventInfo/schedule'), (s) => s.exists() && setDailySchedule(Array.isArray(s.val()) ? s.val() : Object.values(s.val())));
      onValue(ref(db, 'sales/sponsorships'), (s) => {
          if (s.exists()) {
              const data = s.val();
              setSponsorships(Array.isArray(data) ? data : Object.values(data));
          } else {
              setSponsorships([]);
          }
      });
      onValue(ref(db, 'sales/booths'), (s) => {
          if (s.exists()) {
             const data = s.val();
             setBooths(Array.isArray(data) ? data : Object.values(data));
          } else {
             setBooths([]);
          }
      });
      onValue(ref(db, 'seats/config'), (s) => s.exists() && setSeatConfig(prev => ({ ...prev, ...s.val() })));
    };
    fetchData();
  }, []);

  // --- Handlers ---
  const handleGeneralChange = (e) => setGeneralInfo({ ...generalInfo, [e.target.name]: e.target.value });

  const generateScheduleList = () => {
    if (!generalInfo.startDate || !generalInfo.endDate) return alert("Seleccione fechas de inicio y fin primero.");
    const start = new Date(generalInfo.startDate);
    const end = new Date(generalInfo.endDate);
    if (start > end) return alert("Fechas inválidas.");
    
    const newSchedule = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const existing = dailySchedule.find(s => s.date === dateStr);
        newSchedule.push(existing || { date: dateStr, isConference: true, confStart: '09:00', confEnd: '18:00', isExhibition: true, expoStart: '10:00', expoEnd: '20:00' });
    }
    setDailySchedule(newSchedule);
    setActiveTab('schedule');
  };

  const handleScheduleChange = (i, f, v) => { const u = [...dailySchedule]; u[i] = { ...u[i], [f]: v }; setDailySchedule(u); };

  // Sponsorships
  const addSponsorship = () => setSponsorships([...sponsorships, { id: `SP-${Date.now().toString().slice(-4)}`, name: '', location: '', price: '', benefits: [], status: 'Available' }]);
  const updateSponsorship = (i, f, v) => { const u = [...sponsorships]; u[i] = { ...u[i], [f]: v }; setSponsorships(u); };
  const handleSpBenefitChange = (i, bi, v) => { const u = [...sponsorships]; u[i].benefits[bi] = v; setSponsorships(u); };
  const addSpBenefit = (i) => { const u = [...sponsorships]; if(!u[i].benefits) u[i].benefits=[]; u[i].benefits.push(''); setSponsorships(u); };
  const removeSpBenefit = (i, bi) => { const u = [...sponsorships]; u[i].benefits.splice(bi, 1); setSponsorships(u); };
  const removeSponsorship = (i) => { if(window.confirm("¿Eliminar?")) { const u = [...sponsorships]; u.splice(i, 1); setSponsorships(u); }};
  const duplicateSponsorship = (i) => { const copy = { ...sponsorships[i], id: `SP-${Date.now().toString().slice(-4)}`, location: '', status: 'Available', clientInfo: null }; const u = [...sponsorships]; u.splice(i+1, 0, copy); setSponsorships(u); };

  // Booths
  const addBooth = () => {
      const nextNum = booths.length > 0 ? Math.max(...booths.map(b => parseInt(b.numero) || 0)) + 1 : 1;
      setBooths([...booths, { numero: String(nextNum), tamano: '3x3', location: '', price: '', benefits: [], status: 'Available' }]);
  };
  const updateBooth = (index, field, value) => { const updated = [...booths]; updated[index] = { ...updated[index], [field]: value }; setBooths(updated); };
  const handleBoothBenefitChange = (index, bIndex, value) => { const updated = [...booths]; updated[index].benefits[bIndex] = value; setBooths(updated); };
  const addBoothBenefit = (index) => { const updated = [...booths]; if(!updated[index].benefits) updated[index].benefits = []; updated[index].benefits.push(''); setBooths(updated); };
  const removeBoothBenefit = (index, bIndex) => { const updated = [...booths]; updated[index].benefits.splice(bIndex, 1); setBooths(updated); };
  const duplicateBooth = (index) => {
      const original = booths[index];
      const nextNum = Math.max(...booths.map(b => parseInt(b.numero) || 0)) + 1;
      const copy = { ...original, numero: String(nextNum), location: '', status: 'Available', clientInfo: null };
      const updated = [...booths];
      updated.splice(index + 1, 0, copy);
      setBooths(updated);
  };
  const removeBooth = (index) => { if(window.confirm("¿Eliminar este stand?")) { const updated = [...booths]; updated.splice(index, 1); setBooths(updated); }};

  // --- Saving ---
  const saveGeneral = async () => { setLoading(true); await set(ref(db, 'eventInfo/general'), generalInfo); setLoading(false); alert('Info General Guardada'); };
  
  const saveSchedule = async () => { 
      setLoading(true); 
      await update(ref(db, 'eventInfo/general'), { inaugurationDate: generalInfo.inaugurationDate, inaugurationTime: generalInfo.inaugurationTime });
      await set(ref(db, 'eventInfo/schedule'), dailySchedule); 
      if(dailySchedule.length) await update(ref(db, 'conferences/setup'), { startDate: generalInfo.startDate, endDate: generalInfo.endDate, numDays: dailySchedule.length });
      setLoading(false); 
      alert('Cronograma Guardado'); 
  };

  const saveSponsorships = async () => { setLoading(true); await set(ref(db, 'sales/sponsorships'), sponsorships); setLoading(false); alert('Auspicios Guardados'); };
  const saveBooths = async () => { setLoading(true); await set(ref(db, 'sales/booths'), booths); setLoading(false); alert('Stands Guardados'); };
  const saveSeatConfig = async () => { setLoading(true); await set(ref(db, 'seats/config'), seatConfig); setLoading(false); alert('Config Asientos Guardada'); };
  
  const generateSeats = async () => {
    if(!window.confirm("¿Resetear mapa de asientos?")) return;
    const newSeats = {};
    const rowLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for(let r=0; r<seatConfig.rows; r++) {
        for(let c=0; c<seatConfig.cols; c++) {
            const rowLabel = rowLabels[r] || `R${r+1}`;
            const number = `${rowLabel}${c+1}`;
            const seatId = `seat-${number}`;
            newSeats[seatId] = { id: seatId, number, row: rowLabel, col: c+1, status: 'available' };
        }
    }
    await set(ref(db, 'seats'), newSeats);
    alert('Asientos Generados');
  };

  // --- RESET HANDLERS ---
  const resetGeneral = async () => {
      if(window.confirm("¿ESTÁ SEGURO? Esto borrará toda la información general del evento.")) {
          setLoading(true);
          const empty = { eventName: '', inaugurationDate: '', inaugurationTime: '', venue: '', startDate: '', endDate: '' };
          setGeneralInfo(empty);
          await set(ref(db, 'eventInfo/general'), empty);
          setLoading(false);
      }
  };

  const resetSchedule = async () => {
      if(window.confirm("¿ESTÁ SEGURO? Esto eliminará todos los días del cronograma.")) {
          setLoading(true);
          setDailySchedule([]);
          await remove(ref(db, 'eventInfo/schedule'));
          setLoading(false);
      }
  };

  const resetSponsorships = async () => {
      if(window.confirm("¿ESTÁ SEGURO? Esto eliminará todo el catálogo de auspicios.")) {
          setLoading(true);
          setSponsorships([]);
          await remove(ref(db, 'sales/sponsorships'));
          setLoading(false);
      }
  };

  const resetBooths = async () => {
      if(window.confirm("¿ESTÁ SEGURO? Esto eliminará todos los stands inventariados.")) {
          setLoading(true);
          setBooths([]);
          await remove(ref(db, 'sales/booths'));
          setLoading(false);
      }
  };

  const resetSeats = async () => {
      if(window.confirm("¿ESTÁ SEGURO? Esto eliminará el mapa de asientos y su configuración.")) {
          setLoading(true);
          setSeatConfig({ totalSeats: 0, rows: 0, cols: 0 });
          await remove(ref(db, 'seats'));
          await remove(ref(db, 'seats/config'));
          setLoading(false);
      }
  };

  return (
    <div className="setup-container">
      <div className="setup-header">
        <h1>Configuración del Evento</h1>
        <p>Ajuste los parámetros generales, fechas y estructura del sistema.</p>
      </div>

      <div className="setup-tabs-wrapper">
        <div className="setup-tabs">
            {[
              { id: 'general', icon: <Calendar size={18}/>, label: 'General' },
              { id: 'schedule', icon: <CalendarDays size={18}/>, label: 'Cronograma' },
              { id: 'sponsorships', icon: <Award size={18}/>, label: 'Auspicios' },
              { id: 'booths', icon: <Store size={18}/>, label: 'Stands' },
              { id: 'seats', icon: <Armchair size={18}/>, label: 'Asientos' },
            ].map(t => (
                <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
                    {t.icon} {t.label}
                </button>
            ))}
        </div>
      </div>

      <div className="setup-content">
        
        {activeTab === 'general' && (
            <div className="setup-card fade-in">
                <div className="card-header-row">
                    <div className="card-header-title">
                        <h2>Información Básica</h2>
                        <p>Detalles principales del evento.</p>
                    </div>
                    <button className="btn-icon-danger" onClick={resetGeneral} title="Reiniciar General"><RotateCcw size={20}/></button>
                </div>
                <div className="form-grid">
                    <div className="form-group span-2">
                        <label>Nombre del Evento</label>
                        <input name="eventName" value={generalInfo.eventName} onChange={handleGeneralChange} className="input-lg"/>
                    </div>
                    <div className="form-group span-2">
                        <label>Lugar / Venue</label>
                        <div className="input-with-icon">
                            <MapPin size={18} />
                            <input name="venue" value={generalInfo.venue} onChange={handleGeneralChange}/>
                        </div>
                    </div>
                    <div className="form-group span-2 section-divider">
                        <label>Duración del Evento</label>
                        <div className="date-range-group">
                            <input type="date" name="startDate" value={generalInfo.startDate} onChange={handleGeneralChange}/>
                            <span className="separator">hasta</span>
                            <input type="date" name="endDate" value={generalInfo.endDate} onChange={handleGeneralChange}/>
                        </div>
                    </div>
                </div>
                <div className="card-actions">
                    <button className="btn-outline" onClick={() => {saveGeneral(); generateScheduleList();}}>
                        <CheckCircle size={16}/> Guardar y Generar Días
                    </button>
                    <button className="btn-primary" onClick={saveGeneral}><Save size={18}/> Guardar Cambios</button>
                </div>
            </div>
        )}

        {activeTab === 'schedule' && (
            <div className="setup-layout fade-in">
                <div className="setup-card mb-4 highlight-card">
                    <div className="card-row">
                        <div>
                            <h3><Calendar size={20} className="icon-inline"/> Inauguración</h3>
                            <p>Defina cuándo comienza oficialmente el evento.</p>
                        </div>
                        <div className="inauguration-inputs">
                             <div className="form-group">
                                <label>Fecha</label>
                                <input type="date" name="inaugurationDate" value={generalInfo.inaugurationDate} onChange={handleGeneralChange} />
                             </div>
                             <div className="form-group">
                                <label>Hora</label>
                                <input type="time" name="inaugurationTime" value={generalInfo.inaugurationTime} onChange={handleGeneralChange} />
                             </div>
                        </div>
                    </div>
                </div>

                <div className="setup-card">
                    <div className="card-header-row">
                        <div className="card-header-title">
                            <h2>Agenda por Días</h2>
                        </div>
                        <button className="btn-icon-danger" onClick={resetSchedule} title="Reiniciar Cronograma"><RotateCcw size={20}/></button>
                    </div>
                    <div className="days-grid">
                        {dailySchedule.map((day, i) => (
                            <div key={i} className="day-card">
                                <div className="day-header">
                                    <span className="day-number">Día {i + 1}</span>
                                    <span className="day-date">{day.date}</span>
                                </div>
                                <div className={`toggle-section ${day.isConference ? 'active' : ''}`}>
                                    <label className="switch-label">
                                        <input type="checkbox" checked={day.isConference} onChange={e=>handleScheduleChange(i,'isConference',e.target.checked)}/>
                                        <span className="label-text">Conferencias</span>
                                    </label>
                                    {day.isConference && (
                                        <div className="time-row">
                                            <input type="time" value={day.confStart} onChange={e=>handleScheduleChange(i,'confStart',e.target.value)}/> - <input type="time" value={day.confEnd} onChange={e=>handleScheduleChange(i,'confEnd',e.target.value)}/>
                                        </div>
                                    )}
                                </div>
                                <div className={`toggle-section ${day.isExhibition ? 'active' : ''}`}>
                                    <label className="switch-label">
                                        <input type="checkbox" checked={day.isExhibition} onChange={e=>handleScheduleChange(i,'isExhibition',e.target.checked)}/>
                                        <span className="label-text">Exhibición</span>
                                    </label>
                                    {day.isExhibition && (
                                        <div className="time-row">
                                            <input type="time" value={day.expoStart} onChange={e=>handleScheduleChange(i,'expoStart',e.target.value)}/> - <input type="time" value={day.expoEnd} onChange={e=>handleScheduleChange(i,'expoEnd',e.target.value)}/>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="card-actions">
                         <button className="btn-primary" onClick={saveSchedule}><Save size={18}/> Guardar Cronograma</button>
                    </div>
                </div>
            </div>
        )}

        {/* AUSPICIOS TAB */}
        {activeTab === 'sponsorships' && (
             <div className="setup-card fade-in">
                 <div className="card-header-row">
                     <div>
                        <h2>Catálogo de Auspicios</h2>
                        <p>Configure los productos de auspicio.</p>
                     </div>
                     <div className="header-actions" style={{display:'flex', gap:'10px'}}>
                        <button className="btn-icon-danger" onClick={resetSponsorships} title="Reiniciar Auspicios"><RotateCcw size={20}/></button>
                        <button className="btn-outline" onClick={addSponsorship}><Plus size={16}/> Nuevo Auspicio</button>
                     </div>
                 </div>
                 <div className="sponsorships-list">
                     {sponsorships.map((item, i) => (
                         <div key={i} className="sponsorship-item-card">
                             <div className="sp-header">
                                 <div className="sp-id-badge">ID: <input value={item.id} onChange={e => updateSponsorship(i, 'id', e.target.value)} /></div>
                                 <div className="sp-actions">
                                     <button className="btn-icon" title="Duplicar" onClick={() => duplicateSponsorship(i)}><Copy size={16}/></button>
                                     <button className="btn-icon-danger" title="Eliminar" onClick={() => removeSponsorship(i)}><Trash2 size={16}/></button>
                                 </div>
                             </div>
                             <div className="sp-body">
                                 <div className="form-group">
                                     <label>Nombre / Tipo</label>
                                     <input value={item.name} placeholder="Ej. Auspicio Gold" onChange={e => updateSponsorship(i, 'name', e.target.value)} />
                                 </div>
                                 <div className="form-group">
                                     <label>Ubicación</label>
                                     <input value={item.location} placeholder="Ej. Hall Principal" onChange={e => updateSponsorship(i, 'location', e.target.value)} />
                                 </div>
                                 <div className="form-group">
                                     <label>Precio ($)</label>
                                     <input type="number" value={item.price} placeholder="0.00" onChange={e => updateSponsorship(i, 'price', e.target.value)} />
                                 </div>
                             </div>
                             <div className="sp-benefits">
                                 <label>Beneficios Adicionales:</label>
                                 {item.benefits && item.benefits.map((b, bIndex) => (
                                     <div key={bIndex} className="benefit-row">
                                         <span className="bullet">•</span>
                                         <input value={b} onChange={e => handleSpBenefitChange(i, bIndex, e.target.value)} placeholder="Beneficio..." />
                                         <button className="btn-icon-tiny" onClick={() => removeSpBenefit(i, bIndex)}><X size={12}/></button>
                                     </div>
                                 ))}
                                 <button className="btn-link-sm" onClick={() => addSpBenefit(i)}>+ Agregar Beneficio</button>
                             </div>
                         </div>
                     ))}
                     {sponsorships.length === 0 && <div className="empty-state"><Award size={32}/><p>No hay auspicios creados.</p></div>}
                 </div>
                 <div className="card-actions">
                     <button className="btn-primary" onClick={saveSponsorships}><Save size={18}/> Guardar Catálogo</button>
                 </div>
             </div>
        )}

        {/* STANDS (BOOTHS) TAB */}
        {activeTab === 'booths' && (
            <div className="setup-card fade-in">
                 <div className="card-header-row">
                     <div>
                        <h2>Inventario de Stands</h2>
                        <p>Gestione ubicación, tamaño y precio de cada stand.</p>
                     </div>
                     <div className="header-actions" style={{display:'flex', gap:'10px'}}>
                        <button className="btn-icon-danger" onClick={resetBooths} title="Reiniciar Stands"><RotateCcw size={20}/></button>
                        <button className="btn-outline" onClick={addBooth}><Plus size={16}/> Nuevo Stand</button>
                     </div>
                 </div>
                 <div className="sponsorships-list">
                     {booths.map((item, i) => (
                         <div key={i} className="sponsorship-item-card">
                             <div className="sp-header">
                                 <div className="sp-id-badge">#: <input value={item.numero} onChange={e => updateBooth(i, 'numero', e.target.value)} /></div>
                                 <div className="sp-actions">
                                     <button className="btn-icon" title="Duplicar" onClick={() => duplicateBooth(i)}><Copy size={16}/></button>
                                     <button className="btn-icon-danger" title="Eliminar" onClick={() => removeBooth(i)}><Trash2 size={16}/></button>
                                 </div>
                             </div>
                             <div className="sp-body">
                                 <div className="form-group">
                                     <label>Ubicación</label>
                                     <input value={item.location} placeholder="Ej. Zona A, Pasillo 1" onChange={e => updateBooth(i, 'location', e.target.value)} />
                                 </div>
                                 <div className="form-group">
                                     <label>Tamaño</label>
                                     <input value={item.tamano} placeholder="Ej. 3x3" onChange={e => updateBooth(i, 'tamano', e.target.value)} />
                                 </div>
                                 <div className="form-group">
                                     <label>Precio ($)</label>
                                     <input type="number" value={item.price} placeholder="0.00" onChange={e => updateBooth(i, 'price', e.target.value)} />
                                 </div>
                             </div>
                             <div className="sp-benefits">
                                 <label>Derechos Adicionales:</label>
                                 {item.benefits && item.benefits.map((b, bIndex) => (
                                     <div key={bIndex} className="benefit-row">
                                         <span className="bullet">•</span>
                                         <input value={b} onChange={e => handleBoothBenefitChange(i, bIndex, e.target.value)} placeholder="Derecho..." />
                                         <button className="btn-icon-tiny" onClick={() => removeBoothBenefit(i, bIndex)}><X size={12}/></button>
                                     </div>
                                 ))}
                                 <button className="btn-link-sm" onClick={() => addBoothBenefit(i)}>+ Agregar Derecho</button>
                             </div>
                         </div>
                     ))}
                     {booths.length === 0 && <div className="empty-state"><Store size={32}/><p>No hay stands configurados.</p></div>}
                 </div>
                 <div className="card-actions">
                     <button className="btn-primary" onClick={saveBooths}><Save size={18}/> Guardar Stands</button>
                 </div>
            </div>
        )}

        {/* SEATS TAB */}
        {activeTab === 'seats' && (
             <div className="setup-card fade-in">
                 <div className="card-header-row">
                     <h2>Mapa de Asientos</h2>
                     <button className="btn-icon-danger" onClick={resetSeats} title="Reiniciar Asientos"><RotateCcw size={20}/></button>
                 </div>
                 <div className="form-grid mb-4">
                     <div className="form-group">
                         <label>Filas</label>
                         <input type="number" value={seatConfig.rows} onChange={e=>setSeatConfig({...seatConfig, rows: parseInt(e.target.value)})}/>
                     </div>
                     <div className="form-group">
                         <label>Columnas</label>
                         <input type="number" value={seatConfig.cols} onChange={e=>setSeatConfig({...seatConfig, cols: parseInt(e.target.value)})}/>
                     </div>
                 </div>
                 <div className="warning-box">
                     <AlertTriangle size={24}/>
                     <div>
                         <h4>Generación de Mapa</h4>
                         <p>Se crearán {seatConfig.rows * seatConfig.cols} asientos.</p>
                     </div>
                     <button className="btn-danger" onClick={generateSeats}>Generar Mapa</button>
                 </div>
                 <div className="card-actions">
                     <button className="btn-primary" onClick={saveSeatConfig}><Save size={18}/> Guardar Cambios</button>
                 </div>
             </div>
        )}
      </div>
    </div>
  );
}

export default EventSetup;