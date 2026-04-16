import React, { useState, useEffect } from 'react';
import { db, storage } from './firebase';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  Calendar, MapPin, Plus, Trash2, Edit2, X, Save, Image as ImageIcon, 
  Globe, Languages 
} from 'lucide-react';
import './Conferences.css';

const createParticipantId = () => `spk_${Date.now()}_${Math.random().toString(16).slice(2)}`;

const normalizeParticipants = (raw) => {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : Object.values(raw);
  return list
    .filter(Boolean)
    .map((p) => ({
      id: p.id || createParticipantId(),
      name: p.name || '',
      role: p.role || 'Speaker',
      company: p.company || '',
      cv: p.cv || '', // Inicializamos el CV
      picUrl: p.picUrl || '',
      origin: p.origin || 'National',
      language: p.language || 'Español'
    }));
};

// --- Subcomponent: Event Modal (Add/Edit) ---
function EventModal({ day, dayIndex, existingEvent, onSave, onDelete, onClose }) {
  const [topic, setTopic] = useState(existingEvent?.topic || '');
  const [type, setType] = useState(existingEvent?.type || 'Conferencia'); 
  const [startTime, setStartTime] = useState(existingEvent?.startTime || '09:00');
  const [endTime, setEndTime] = useState(existingEvent?.endTime || '10:00');
  const [location, setLocation] = useState(existingEvent?.location || 'Auditorio Principal');
  const [participants, setParticipants] = useState(normalizeParticipants(existingEvent?.participants));
  const [uploadingById, setUploadingById] = useState({});

  // Manage Participants
  const addParticipant = () => {
    setParticipants([...participants, { 
      id: createParticipantId(), 
      name: '', 
      role: 'Speaker', 
      company: '', 
      cv: '', // Campo nuevo
      picUrl: '',
      origin: 'National',
      language: 'Español'
    }]);
  };

  const updateParticipant = (index, field, value) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const removeParticipant = (index) => {
    if(window.confirm("¿Quitar este participante?")) {
        const updated = [...participants];
        updated.splice(index, 1);
        setParticipants(updated);
    }
  };

  const handleFileUpload = async (index, file) => {
    if (!file) return;
    const currentId = participants[index]?.id || createParticipantId();
    setUploadingById((prev) => ({ ...prev, [currentId]: true }));
    const safeName = file.name.replace(/[^\w.-]+/g, '_');
    const filePath = `speakers/${currentId}/${Date.now()}_${safeName}`;
    const fileRef = storageRef(storage, filePath);
    try {
      const snapshot = await uploadBytes(fileRef, file, { contentType: file.type || 'image/*' });
      const downloadURL = await getDownloadURL(snapshot.ref);
      updateParticipant(index, 'picUrl', downloadURL);
    } catch (error) {
      console.error("Error upload:", error);
      alert(`Error al subir imagen. Verifique permisos.`);
    } finally {
      setUploadingById((prev) => ({ ...prev, [currentId]: false }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ dayIndex, topic, type, startTime, endTime, location, participants });
  };

  const isUploading = Object.values(uploadingById).some(Boolean);

  return (
    <div className="modal-overlay">
      <div className="modal-content conference-modal">
        <div className="modal-header rich">
            <div>
              <p className="eyebrow">{existingEvent ? 'Edición de sesión' : 'Nueva sesión'}</p>
              <h2>{existingEvent ? 'Editar sesión' : 'Nueva sesión'}</h2>
              <span className="subtext">Define horarios, sala y ponentes con fotos reales.</span>
            </div>
            <button className="close-modal-btn" onClick={onClose}><X size={24}/></button>
        </div>
        <div className="modal-subtitle sticky-bar">
            <Calendar size={16}/> {day}
        </div>
        
        <form onSubmit={handleSubmit} className="conference-form">
          <div className="form-section form-panel floating">
              <div className="form-group full-width">
                  <label>Título / Tema</label>
                  <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ej. El Futuro de la IA" required className="input-lg"/>
              </div>
              
              <div className="form-grid-3">
                  <div className="form-group">
                      <label>Tipo</label>
                      <select value={type} onChange={(e) => setType(e.target.value)}>
                          <option>Conferencia</option>
                          <option>Panel</option>
                          <option>Workshop</option>
                          <option>Networking</option>
                      </select>
                  </div>
                  <div className="form-group span-2">
                      <label>Ubicación (Sala)</label>
                      <div className="input-with-icon pill">
                        <MapPin size={16}/>
                        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ej. Auditorio principal / Sala B" />
                      </div>
                  </div>
              </div>

              <div className="form-grid-2">
                  <div className="form-group">
                      <label>Hora inicio</label>
                      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                  </div>
                  <div className="form-group">
                      <label>Hora fin</label>
                      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                  </div>
              </div>
          </div>

          <div className="form-section form-panel speakers-section floating">
              <div className="section-header">
                  <div>
                    <h3>Participantes</h3>
                    <p className="helper">Sube una foto real y añade origen e idioma.</p>
                  </div>
                  <button type="button" className="btn-secondary-sm" onClick={addParticipant}><Plus size={14}/> Agregar</button>
              </div>
              
              <div className="speakers-list-grid">
                  {participants.map((p, i) => (
                      <div key={p.id || i} className="speaker-edit-card">
                          <div className="speaker-card-top">
                              <div className="speaker-avatar-upload">
                                  {p.picUrl ? <img src={p.picUrl} alt="Speaker" /> : <div className="placeholder"><ImageIcon size={20}/><span>Foto real</span></div>}
                                  <input
                                    type="file"
                                    id={`file-${p.id}`}
                                    className="hidden-input"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(i, e.target.files[0])}
                                  />
                                  <label htmlFor={`file-${p.id}`} className="upload-label">
                                    {uploadingById[p.id] ? 'Subiendo...' : (p.picUrl ? 'Cambiar foto' : 'Subir foto')}
                                  </label>
                              </div>
                              <button type="button" className="btn-icon-danger absolute-top-right" onClick={() => removeParticipant(i)}><Trash2 size={16}/></button>
                          </div>
                          
                          <div className="speaker-card-body">
                              <div className="form-group">
                                  <input className="input-bold" value={p.name} onChange={(e) => updateParticipant(i, 'name', e.target.value)} placeholder="Nombre completo" />
                              </div>
                              <div className="form-group">
                                  <input value={p.company} onChange={(e) => updateParticipant(i, 'company', e.target.value)} placeholder="Empresa / Cargo" />
                              </div>
                              
                              {/* --- NUEVO CAMPO SHORT CV --- */}
                              <div className="form-group">
                                  <textarea
                                      className="input-textarea"
                                      value={p.cv || ''}
                                      onChange={(e) => updateParticipant(i, 'cv', e.target.value)}
                                      placeholder="Breve reseña / Short CV..."
                                      rows={2}
                                  />
                              </div>

                              <div className="form-row-compact">
                                  <select value={p.role} onChange={(e) => updateParticipant(i, 'role', e.target.value)} className="select-sm">
                                    <option>Speaker</option>
                                    <option>Panelista</option>
                                    <option>Moderador</option>
                                  </select>
                              </div>
                              
                              <div className="speaker-meta-grid">
                                  <div className="meta-field">
                                      <Globe size={14} className="meta-icon"/>
                                      <select value={p.origin} onChange={(e) => updateParticipant(i, 'origin', e.target.value)}>
                                          <option value="National">Nacional</option>
                                          <option value="International">Internacional</option>
                                      </select>
                                  </div>
                                  <div className="meta-field">
                                      <Languages size={14} className="meta-icon"/>
                                      <select value={p.language} onChange={(e) => updateParticipant(i, 'language', e.target.value)}>
                                          <option value="Español">Español</option>
                                          <option value="English">English</option>
                                          <option value="Português">Português</option>
                                      </select>
                                  </div>
                              </div>
                          </div>
                      </div>
                  ))}
                  {participants.length === 0 && <div className="empty-speakers">Sin participantes aún.</div>}
              </div>
          </div>

          <div className="modal-footer">
            {existingEvent && (
                <button type="button" className="btn-delete" onClick={onDelete}><Trash2 size={18}/> Eliminar</button>
            )}
            <button type="submit" className="btn-save" disabled={isUploading}><Save size={18}/> Guardar cambios</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Main Conferences Component ---
function Conferences({ onNavigate }) {
  const [days, setDays] = useState([]);
  const [conferenceDays, setConferenceDays] = useState([]);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [events, setEvents] = useState([]);
  const [modalInfo, setModalInfo] = useState(null); 
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    onValue(ref(db, 'eventInfo/schedule'), (snapshot) => {
      const sched = snapshot.val();
      if (sched) {
        const arr = Array.isArray(sched) ? sched : Object.values(sched);
        const filtered = arr.map((day, idx) => ({ ...day, scheduleIndex: idx })).filter((day) => day.isConference);
        setConferenceDays(filtered);
        setDays(filtered.map((d) => new Date(d.date)));
      }
    });

    onValue(ref(db, 'conferences/setup'), (snapshot) => {
        const data = snapshot.val();
        if (data && data.startDate && conferenceDays.length === 0) {
            const start = new Date(data.startDate);
            const generated = [];
            for (let i = 0; i < (data.numDays||1); i++) {
                const d = new Date(start); d.setDate(start.getDate() + i); generated.push(d);
            }
            setDays(generated);
        }
    });

    onValue(ref(db, 'conferences/events'), (snapshot) => {
      const data = snapshot.val();
      const loaded = data ? Object.entries(data).map(([id, val]) => ({
            id, ...val,
            dayIndex: typeof val.dayIndex === 'string' ? parseInt(val.dayIndex, 10) : val.dayIndex,
            participants: normalizeParticipants(val.participants),
      })) : [];
      loaded.sort((a, b) => a.startTime.localeCompare(b.startTime));
      setEvents(loaded);
      setIsLoading(false);
    });
  }, [conferenceDays.length]);

  const handleSaveEvent = async (eventData) => {
    const displayDays = conferenceDays.length
      ? conferenceDays.map((d, idx) => ({ ...d, idx }))
      : days.map((d, idx) => ({ date: d?.toISOString?.() || '', scheduleIndex: idx, idx }));
    const safeDayIndex = displayDays.length ? Math.min(activeDayIndex, displayDays.length - 1) : 0;
    const dayMeta = conferenceDays[safeDayIndex];
    const derivedDate = dayMeta?.date || (displayDays[safeDayIndex]?.date || '').split('T')[0];
    const payload = {
      ...eventData,
      dayIndex: dayMeta?.scheduleIndex ?? safeDayIndex,
      ...(derivedDate ? { dayDate: derivedDate } : {}),
    };
    if (modalInfo.event) await update(ref(db, `conferences/events/${modalInfo.event.id}`), payload);
    else await push(ref(db, 'conferences/events'), payload);
    setModalInfo(null);
  };

  const handleDeleteEvent = async () => {
      if (window.confirm("¿Eliminar esta sesión?")) {
          await remove(ref(db, `conferences/events/${modalInfo.event.id}`));
          setModalInfo(null);
      }
  };

  const displayDays = conferenceDays.length
    ? conferenceDays.map((d, idx) => ({ label: d.label || `Día ${idx + 1}`, dateObj: new Date(d.date), scheduleIndex: d.scheduleIndex }))
    : days.map((d, idx) => ({ label: `Día ${idx + 1}`, dateObj: d, scheduleIndex: idx }));
  const hasDays = displayDays.length > 0;
  const safeDayIndex = hasDays ? Math.min(activeDayIndex, displayDays.length - 1) : 0;
  const dayMeta = conferenceDays[safeDayIndex];
  const targetDate = dayMeta?.date; 
  const targetIndex = dayMeta?.scheduleIndex ?? safeDayIndex;
  const currentDayEvents = events.filter(e => {
    if (targetDate && e.dayDate) return e.dayDate === targetDate;
    return e.dayIndex === targetIndex;
  });

  if (isLoading) return <div className="loading-screen">Cargando Agenda...</div>;

  return (
    <div className="conferences-container">
      <div className="conf-header">
          <div className="conf-hero">
              <div className="conf-hero-kicker"><Calendar size={16}/> Agenda académica</div>
              <h1>Conferencias y paneles</h1>
              <p>Coordina ponentes, salas y sesiones con una vista más rica y visual.</p>
              <div className="conf-hero-tags">
                <span className="tag-pill"><MapPin size={14}/> Logística detallada</span>
                <span className="tag-pill live">Actualización en vivo</span>
              </div>
          </div>
          {hasDays && <button className="btn-primary" onClick={() => setModalInfo({ dayIndex: safeDayIndex })}><Plus size={18}/> Agregar sesión</button>}
      </div>

      {!hasDays ? (
          <div className="empty-state-large"><Calendar size={48} /><h3>Configuración requerida</h3><p>Defina el cronograma primero.</p></div>
      ) : (
          <>
            <div className="days-nav">
                {displayDays.map((day, index) => (
                    <button key={index} className={`day-nav-item ${index === safeDayIndex ? 'active' : ''}`} onClick={() => setActiveDayIndex(index)}>
                        <span className="nav-day-label">Día {index + 1}</span>
                        <span className="nav-date">{day.dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
                    </button>
                ))}
            </div>
            <div className="agenda-list">
                {currentDayEvents.length === 0 ? <div className="empty-day-state"><p>Sin actividades.</p></div> : 
                    currentDayEvents.map(event => (
                        <div key={event.id} className="agenda-card">
                            <div className="card-time-col">
                                <span className="time-start">{event.startTime}</span>
                                <span className="time-end">{event.endTime}</span>
                            </div>
                            <div className="card-info-col">
                                <div className="card-meta">
                                    <span className={`type-badge ${event.type.toLowerCase()}`}>{event.type}</span>
                                    <span className="location-text"><MapPin size={14}/> {event.location}</span>
                                </div>
                                <h3 className="event-topic">{event.topic}</h3>
                                {event.participants && (
                                    <div className="speakers-row">
                                        {event.participants.map((p, i) => (
                                            <div key={i} className="speaker-chip">
                                                {p.picUrl ? <img src={p.picUrl} alt="Speaker" /> : <div className="speaker-initial">{(p.name||'?')[0]}</div>}
                                                <div className="speaker-details">
                                                    <span className="speaker-name">{p.name}</span>
                                                    <span className="speaker-sub">{p.origin === 'International' ? 'Inv. Intl.' : 'Inv. Nac.'} · {p.language}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="card-actions-col">
                                <button className="btn-icon" onClick={() => setModalInfo({ dayIndex: safeDayIndex, event })}><Edit2 size={18}/></button>
                            </div>
                        </div>
                    ))
                }
            </div>
          </>
      )}
      {modalInfo && <EventModal day={displayDays[modalInfo.dayIndex]?.dateObj?.toLocaleDateString()} dayIndex={modalInfo.dayIndex} existingEvent={modalInfo.event} onClose={() => setModalInfo(null)} onSave={handleSaveEvent} onDelete={handleDeleteEvent} />}
    </div>
  );
}

export default Conferences;