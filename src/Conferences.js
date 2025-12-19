import React, { useState, useEffect } from 'react';
import { db, storage } from './firebase';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  Calendar, MapPin, Plus, Trash2, Edit2, X, Save, Image as ImageIcon 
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
      picUrl: p.picUrl || '',
    }));
};

// --- Subcomponent: Event Modal (Add/Edit) ---
function EventModal({ day, dayIndex, existingEvent, onSave, onDelete, onClose }) {
  const [topic, setTopic] = useState(existingEvent?.topic || '');
  const [type, setType] = useState(existingEvent?.type || 'Conferencia'); // Conferencia, Panel, Workshop
  const [startTime, setStartTime] = useState(existingEvent?.startTime || '09:00');
  const [endTime, setEndTime] = useState(existingEvent?.endTime || '10:00');
  const [location, setLocation] = useState(existingEvent?.location || 'Auditorio Principal');
  const [participants, setParticipants] = useState(normalizeParticipants(existingEvent?.participants));
  const [uploadingById, setUploadingById] = useState({});

  // Manage Participants
  const addParticipant = () => {
    setParticipants([...participants, { id: createParticipantId(), name: '', role: 'Speaker', company: '', cv: '', picUrl: '' }]);
  };

  const updateParticipant = (index, field, value) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const removeParticipant = (index) => {
    const updated = [...participants];
    updated.splice(index, 1);
    setParticipants(updated);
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
      const message = error?.code ? `${error.code}` : 'unknown';
      alert(`Error al subir imagen (${message}). Verifique permisos de Storage y autenticaciA3n.`);
    } finally {
      setUploadingById((prev) => ({ ...prev, [currentId]: false }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const eventData = { 
      dayIndex, 
      topic, 
      type, 
      startTime, 
      endTime, 
      location, 
      participants 
    };
    onSave(eventData);
  };

  const isUploading = Object.values(uploadingById).some(Boolean);

  return (
    <div className="modal-overlay">
      <div className="modal-content conference-modal">
        <div className="modal-header">
            <h2>{existingEvent ? 'Editar Sesión' : 'Nueva Sesión'}</h2>
            <button className="close-modal-btn" onClick={onClose}><X size={24}/></button>
        </div>
        <div className="modal-subtitle">
            <Calendar size={16}/> {day}
        </div>
        
        <form onSubmit={handleSubmit} className="conference-form">
          {/* Session Details */}
          <div className="form-section">
              <div className="form-group">
                  <label>Título / Tema</label>
                  <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ej. El Futuro de la IA" required />
              </div>
              
              <div className="form-row">
                  <div className="form-group">
                      <label>Tipo</label>
                      <select value={type} onChange={(e) => setType(e.target.value)}>
                          <option>Conferencia</option>
                          <option>Panel</option>
                          <option>Workshop</option>
                          <option>Networking</option>
                      </select>
                  </div>
                  <div className="form-group">
                      <label>Ubicación (Sala)</label>
                      <input value={location} onChange={(e) => setLocation(e.target.value)} />
                  </div>
              </div>

              <div className="form-row">
                  <div className="form-group">
                      <label>Hora Inicio</label>
                      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                  </div>
                  <div className="form-group">
                      <label>Hora Fin</label>
                      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                  </div>
              </div>
          </div>

          {/* Speakers Section */}
          <div className="form-section speakers-section">
              <div className="section-header">
                  <h3>Participantes / Speakers</h3>
                  <button type="button" className="btn-link" onClick={addParticipant}><Plus size={14}/> Agregar</button>
              </div>
              
              <div className="speakers-list-form">
                  {participants.map((p, i) => (
                      <div key={p.id || i} className="speaker-form-row">
                          <div className="speaker-avatar-upload">
                              {p.picUrl ? <img src={p.picUrl} alt="Speaker" /> : <div className="placeholder"><ImageIcon size={16}/></div>}
                              <input
                                type="file"
                                id={`file-${p.id}`}
                                className="hidden-input"
                                accept="image/*"
                                onChange={(e) => handleFileUpload(i, e.target.files[0])}
                              />
                              <button
                                type="button"
                                className="upload-trigger"
                                onClick={() => document.getElementById(`file-${p.id}`)?.click()}
                                disabled={!!uploadingById[p.id]}
                              >
                                {uploadingById[p.id] ? '...' : 'Subir'}
                              </button>
                          </div>
                          <div className="speaker-inputs">
                              <input value={p.name} onChange={(e) => updateParticipant(i, 'name', e.target.value)} placeholder="Nombre Completo" />
                              <select value={p.role} onChange={(e) => updateParticipant(i, 'role', e.target.value)}>
                                <option>Speaker</option>
                                <option>Panelista</option>
                                <option>Moderador</option>
                              </select>
                              <input value={p.company} onChange={(e) => updateParticipant(i, 'company', e.target.value)} placeholder="Empresa" />
                              <textarea value={p.cv || ''} onChange={(e) => updateParticipant(i, 'cv', e.target.value)} placeholder="CV breve / Bio (opcional)"></textarea>
                          </div>
                          <button type="button" className="btn-icon-danger" onClick={() => removeParticipant(i)}><Trash2 size={16}/></button>
                      </div>
                  ))}
                  {participants.length === 0 && <p className="empty-text">No hay speakers asignados.</p>}
              </div>
          </div>

          <div className="modal-footer">
            {existingEvent && (
                <button type="button" className="btn-delete" onClick={onDelete}><Trash2 size={18}/> Eliminar Sesión</button>
            )}
            <button type="submit" className="btn-save" disabled={isUploading}><Save size={18}/> Guardar Sesión</button>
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
  const [modalInfo, setModalInfo] = useState(null); // { dayIndex, event? }
  const [isLoading, setIsLoading] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Fetch schedule days and filter only conference days
    onValue(ref(db, 'eventInfo/schedule'), (snapshot) => {
      const sched = snapshot.val();
      if (sched) {
        const arr = Array.isArray(sched) ? sched : Object.values(sched);
        const filtered = arr
          .map((day, idx) => ({ ...day, scheduleIndex: idx }))
          .filter((day) => day.isConference);
        setConferenceDays(filtered);
        setDays(filtered.map((d) => new Date(d.date)));
        setActiveDayIndex(0);
      }
    });

    // Fetch Setup (kept for backwards compatibility)
    onValue(ref(db, 'conferences/setup'), (snapshot) => {
      const data = snapshot.val();
      if (data && data.startDate) {
        const start = new Date(data.startDate);
        const generatedDays = [];
        const count = data.numDays || 1;
        for (let i = 0; i < count; i++) {
            const current = new Date(start);
            current.setDate(start.getDate() + i);
            generatedDays.push(current);
        }
        // Only set if no schedule data
        if (conferenceDays.length === 0) {
          setDays(generatedDays);
        }
      }
    });

    // Fetch Events
    onValue(ref(db, 'conferences/events'), (snapshot) => {
      const data = snapshot.val();
      const loaded = data
        ? Object.entries(data).map(([id, val]) => ({
            id,
            ...val,
            dayIndex: typeof val.dayIndex === 'string' ? parseInt(val.dayIndex, 10) : val.dayIndex,
            dayDate: val.dayDate,
            participants: normalizeParticipants(val.participants),
          }))
        : [];
      // Sort by time
      loaded.sort((a, b) => a.startTime.localeCompare(b.startTime));
      setEvents(loaded);
      setIsLoading(false);
    });
  }, []);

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
    if (modalInfo.event) {
        await update(ref(db, `conferences/events/${modalInfo.event.id}`), payload);
    } else {
        await push(ref(db, 'conferences/events'), payload);
    }
    setModalInfo(null);
  };

  const handleDeleteEvent = async () => {
      if (window.confirm("¿Eliminar esta sesión?")) {
          await remove(ref(db, `conferences/events/${modalInfo.event.id}`));
          setModalInfo(null);
      }
  };

  // Filter events for current day
  const displayDays = conferenceDays.length
    ? conferenceDays.map((d, idx) => ({ label: d.label || `Día ${idx + 1}`, dateObj: new Date(d.date), scheduleIndex: d.scheduleIndex }))
    : days.map((d, idx) => ({ label: `Día ${idx + 1}`, dateObj: d, scheduleIndex: idx }));
  const hasDays = displayDays.length > 0;
  const safeDayIndex = hasDays ? Math.min(activeDayIndex, displayDays.length - 1) : 0;
  const dayMeta = conferenceDays[safeDayIndex];
  const targetDate = dayMeta?.date || (displayDays[safeDayIndex]?.dateObj ? displayDays[safeDayIndex].dateObj.toISOString().split('T')[0] : undefined);
  const targetIndex = dayMeta?.scheduleIndex ?? safeDayIndex;
  const currentDayEvents = events.filter(e => {
    if (targetDate && e.dayDate) return e.dayDate === targetDate;
    return e.dayIndex === targetIndex;
  });

  if (isLoading) return <div className="loading-screen">Cargando Agenda...</div>;

  return (
    <div className="conferences-container">
      <div className="conf-header">
          <div>
            <h1>Agenda de Conferencias</h1>
            <p>Gestione el cronograma académico del evento.</p>
          </div>
          {hasDays && (
              <button className="btn-primary" onClick={() => setModalInfo({ dayIndex: safeDayIndex })}>
                  <Plus size={18}/> Agregar Sesión
              </button>
          )}
      </div>

      {!hasDays ? (
          <div className="empty-state-large">
              <Calendar size={48} />
              <h3>No hay días configurados</h3>
              <p>Vaya a <strong>Configuración</strong> para definir las fechas del evento.</p>
              <button className="btn-outline" onClick={() => onNavigate('setup')}>Ir a Configuración</button>
          </div>
      ) : (
          <>
            {/* Day Tabs */}
            <div className="days-nav">
                {displayDays.map((day, index) => (
                    <button 
                        key={index} 
                        className={`day-nav-item ${index === safeDayIndex ? 'active' : ''}`}
                        onClick={() => setActiveDayIndex(index)}
                    >
                        <span className="nav-day-label">Día {index + 1}</span>
                        <span className="nav-date">{day.dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
                    </button>
                ))}
            </div>

            {/* Agenda List */}
            <div className="agenda-list">
                {currentDayEvents.length === 0 ? (
                    <div className="empty-day-state">
                        <p>No hay sesiones programadas para este día.</p>
                        <button className="btn-link" onClick={() => setModalInfo({ dayIndex: safeDayIndex })}>+ Agregar la primera sesión</button>
                    </div>
                ) : (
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
                                
                                {event.participants && event.participants.length > 0 && (
                                    <div className="speakers-row">
                                        {event.participants.map((p, i) => (
                                            <div key={i} className="speaker-chip">
                                                {p.picUrl ? <img src={p.picUrl} alt={p.name || 'Speaker'} /> : <div className="speaker-initial">{(p.name || '?')[0]}</div>}
                                                <div className="speaker-details">
                                                    <span className="speaker-name">{p.name}</span>
                                                    <span className="speaker-role">{p.company}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="card-actions-col">
                                <button className="btn-icon" onClick={() => setModalInfo({ dayIndex: safeDayIndex, event })}>
                                    <Edit2 size={18}/>
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
          </>
      )}

      {modalInfo && (
          <EventModal 
            day={displayDays[modalInfo.dayIndex]?.dateObj?.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            dayIndex={modalInfo.dayIndex}
            existingEvent={modalInfo.event}
            onClose={() => setModalInfo(null)}
            onSave={handleSaveEvent}
            onDelete={handleDeleteEvent}
          />
      )}
    </div>
  );
}

export default Conferences;
