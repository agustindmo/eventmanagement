import React, { useState, useEffect } from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import { db, storage } from './firebase';
import { ref, onValue, set, push, update, remove } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import AgendaView from './AgendaView'; // Import the new component
import './Conferences.css';


// --- (EventModal and TimeSlot sub-components are unchanged from the previous complete version) ---
function EventModal({ day, dayIndex, existingEvent, onSave, onDelete, onClose }) {
 const [formStep, setFormStep] = useState(0);
 const [topic, setTopic] = useState(existingEvent?.topic || '');
 const [type, setType] = useState(existingEvent?.type || 'Conference');
 const [startTime, setStartTime] = useState(existingEvent?.startTime || '09:00');
 const [endTime, setEndTime] = useState(existingEvent?.endTime || '10:00');
 const [participants, setParticipants] = useState(existingEvent?.participants || [{ name: '', nationality: 'Local', language: 'English', picUrl: '', cv: '' }]);
 const [numParticipants, setNumParticipants] = useState(existingEvent?.participants?.length || 1);
 const [isUploading, setIsUploading] = useState(false);


 useEffect(() => {
   const diff = numParticipants - participants.length;
   if (diff > 0) {
     const newPs = Array(diff).fill().map(() => ({ name: '', nationality: 'Local', language: 'English', picUrl: '', cv: '' }));
     setParticipants(p => [...p, ...newPs]);
   } else if (diff < 0) {
     setParticipants(p => p.slice(0, numParticipants));
   }
 }, [numParticipants, participants.length]);


 const handleFileUpload = async (index, file) => {
   if (!file) return;
   setIsUploading(true);
   const filePath = `pictures/${Date.now()}_${file.name}`;
   const fileStorageRef = storageRef(storage, filePath);
   try {
     const snapshot = await uploadBytes(fileStorageRef, file);
     const downloadURL = await getDownloadURL(snapshot.ref);
     const newParticipants = [...participants];
     newParticipants[index]['picUrl'] = downloadURL;
     setParticipants(newParticipants);
   } catch (error) { console.error("Upload failed:", error); alert("Upload failed."); }
   finally { setIsUploading(false); }
 };
  const handleParticipantChange = (index, field, value) => {
   const newParticipants = [...participants];
   newParticipants[index][field] = value;
   setParticipants(newParticipants);
 };


 const handleSubmit = (e) => {
   e.preventDefault();
   const [startHour] = startTime.split(':').map(Number);
   const eventData = { dayIndex, time: startHour, startTime, endTime, topic, type, participants };
   onSave(eventData);
 };
  const languageOptions = ["English", "Spanish", "French", "German", "Mandarin", "Other"];


 return (
   <div className="modal-overlay">
     <div className="modal-content conference-modal">
       <button className="close-modal-btn" onClick={onClose}>×</button>
       <h2>{existingEvent ? 'Edit Event' : 'Add Event'}</h2>
       <p>Date: <strong>{day}</strong></p>
       <form onSubmit={handleSubmit} className="event-form">
         {formStep === 0 && (
           <div className="form-step">
             <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Event Topic" required />
             <div className="time-input-container">
               <label htmlFor="start-time">Start:</label>
               <input type="time" id="start-time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
               <label htmlFor="end-time">End:</label>
               <input type="time" id="end-time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
             </div>
             <div className="event-type-select">
               <label><input type="radio" value="Conference" checked={type === 'Conference'} onChange={() => setType('Conference')} /> Conference</label>
               <label><input type="radio" value="Round Table" checked={type === 'Round Table'} onChange={() => setType('Round Table')} /> Round Table</label>
             </div>
             <div className="num-participants-container">
               <label htmlFor="num-participants">Number of Participants:</label>
               <input type="number" id="num-participants" min="1" value={numParticipants} onChange={(e) => setNumParticipants(Math.max(1, parseInt(e.target.value, 10)))} />
             </div>
             <div className="modal-buttons">
               <button type="button" className="btn-assign" onClick={() => setFormStep(1)}>Next &rarr;</button>
             </div>
           </div>
         )}


         {formStep > 0 && (
           <div className="form-step">
             <h3>Participant {formStep} of {numParticipants}</h3>
             <div className="participant-form">
               <input type="text" value={participants[formStep - 1]?.name} onChange={(e) => handleParticipantChange(formStep - 1, 'name', e.target.value)} placeholder={`Participant ${formStep} Name`} required />
               <select value={participants[formStep - 1]?.nationality} onChange={(e) => handleParticipantChange(formStep - 1, 'nationality', e.target.value)}>
                   <option value="Local">Local</option>
                   <option value="International">International</option>
               </select>
               <select value={participants[formStep - 1]?.language} onChange={(e) => handleParticipantChange(formStep - 1, 'language', e.target.value)}>
                 {languageOptions.map(lang => <option key={lang} value={lang}>{lang}</option>)}
               </select>
               <textarea value={participants[formStep - 1]?.cv || ''} onChange={(e) => handleParticipantChange(formStep - 1, 'cv', e.target.value)} placeholder="Enter CV text here..."></textarea>
               <div className="file-inputs">
                 <input type="file" id={`pic-${formStep}`} accept="image/*" onChange={(e) => handleFileUpload(formStep - 1, e.target.files[0])} />
                 <label htmlFor={`pic-${formStep}`} className="file-label">{participants[formStep - 1]?.picUrl ? "Change Pic" : "Upload Pic"}</label>
                 {participants[formStep - 1]?.picUrl && <img src={participants[formStep - 1]?.picUrl} alt="Preview" className="pic-preview" />}
               </div>
             </div>
             <div className="modal-buttons navigation-buttons">
               <button type="button" className="btn-cancel" onClick={() => setFormStep(formStep - 1)}>&larr; Back</button>
               {isUploading && <div className="upload-indicator">Uploading...</div>}
               {existingEvent && <button type="button" className="btn-remove" onClick={onDelete}>Delete</button>}
               {formStep < numParticipants ? (
                 <button type="button" className="btn-assign" onClick={() => setFormStep(formStep + 1)}>Next &rarr;</button>
               ) : (
                 <button type="submit" className="btn-assign" disabled={isUploading}>{existingEvent ? 'Update' : 'Save'}</button>
               )}
             </div>
           </div>
         )}
       </form>
     </div>
   </div>
 );
}
function TimeSlot({ day, dayIndex, time, onDoubleClick }) {
 const hour = parseInt(time.split(':')[0], 10);
 const { setNodeRef } = useDroppable({
   id: `${dayIndex}-${hour}`,
   data: { day: dayIndex, time: hour },
 });


 return (
   <div ref={setNodeRef} className="time-slot" onDoubleClick={() => onDoubleClick({ day, dayIndex, time: hour })}>
     <div className="time-label">{time}</div>
   </div>
 );
}




// --- SIMPLIFIED Event Card for Calendar View ---
function EventCard({ event, onEdit }) {
 const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: event.id });
  const startTime = event.startTime || '00:00';
 const endTime = event.endTime || '00:00';
 const start = new Date(`1970-01-01T${startTime}`);
 const end = new Date(`1970-01-01T${endTime}`);
 const durationMinutes = Math.max((end - start) / (1000 * 60), 15);
 const cardHeight = (durationMinutes / 60) * 80;
 const startMinute = start.getMinutes();
 const topPosition = (startMinute / 60) * 80;


 const style = {
   transform: `translate3d(0, ${transform?.y ?? 0}px, 0)`,
   opacity: isDragging ? 0.5 : 1,
   position: 'absolute',
   top: `${topPosition}px`,
   height: `${Math.max(cardHeight - 4, 30)}px`,
   zIndex: isDragging ? 20 : 10,
 };


 return (
   <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="event-card" onClick={(e) => { e.stopPropagation(); onEdit(event); }}>
     <h4 className="event-topic">{startTime} - {event.topic}</h4>
     <p className="event-type">{event.type}</p>
     {event.participants && <p className="event-card-participants">{event.participants.map(p => p.name).join(', ')}</p>}
   </div>
 );
}




// --- Main Conferences Component ---
function Conferences({ onNavigate }) {
 const [dateRange, setDateRange] = useState({ start: '', end: '' });
 const [days, setDays] = useState([]);
 const [showCalendar, setShowCalendar] = useState(false);
 const [modalInfo, setModalInfo] = useState(null);
 const [events, setEvents] = useState([]);
 const [isLoading, setIsLoading] = useState(true);
 const [activeDayIndex, setActiveDayIndex] = useState(0);
 const [currentView, setCurrentView] = useState('calendar'); // 'calendar' or 'agenda'


 useEffect(() => {
   const confRef = ref(db, 'conferences');
   const unsubscribe = onValue(confRef, (snapshot) => {
     const data = snapshot.val() || {};
     const setupData = data.setup;
     if (setupData && setupData.startDate && setupData.endDate) {
       setDateRange({ start: setupData.startDate, end: setupData.endDate });
       const start = new Date(setupData.startDate);
       const end = new Date(setupData.endDate);
       const generatedDays = [];
       let currentDate = new Date(start);
       currentDate.setMinutes(currentDate.getMinutes() + currentDate.getTimezoneOffset());
       while(currentDate <= end) {
         generatedDays.push(new Date(currentDate));
         currentDate.setDate(currentDate.getDate() + 1);
       }
       setDays(generatedDays);
       setShowCalendar(true);
     }
     const eventsData = data.events;
     const loadedEvents = eventsData ? Object.entries(eventsData).map(([id, data]) => ({ id, ...data })) : [];
     setEvents(loadedEvents);
     setIsLoading(false);
   });
   return () => unsubscribe();
 }, []);


 const handleDateSelectionSubmit = (e) => {
   e.preventDefault();
   if (!dateRange.start || !dateRange.end) {
     alert("Please select both a start and end date.");
     return;
   }
   const setupRef = ref(db, 'conferences/setup');
   set(setupRef, { startDate: dateRange.start, endDate: dateRange.end });
 };
  const handleSaveEvent = (eventData) => {
   if (modalInfo?.event?.id) {
     const eventRef = ref(db, `conferences/events/${modalInfo.event.id}`);
     update(eventRef, eventData);
   } else {
     const eventsRef = ref(db, 'conferences/events');
     const newEventRef = push(eventsRef);
     set(newEventRef, eventData);
   }
   setModalInfo(null);
 };


 const handleDeleteEvent = () => {
   if (modalInfo?.event?.id) {
     if(window.confirm(`Are you sure you want to delete the event: "${modalInfo.event.topic}"?`)){
       const eventRef = ref(db, `conferences/events/${modalInfo.event.id}`);
       remove(eventRef);
       setModalInfo(null);
     }
   }
 };


 const handleDragEnd = (event) => {
   const { over, active } = event;
   if (over) {
     const { day, time } = over.data.current;
     const draggedEvent = events.find(e => e.id === active.id);
     if (draggedEvent) {
       const eventRef = ref(db, `conferences/events/${active.id}`);
       const start = new Date(`1970-01-01T${draggedEvent.startTime}`);
       const end = new Date(`1970-01-01T${draggedEvent.endTime}`);
       const duration = (end - start);
       const newStartMinute = start.getMinutes();
       const newStart = new Date(`1970-01-01T${String(time).padStart(2, '0')}:${String(newStartMinute).padStart(2, '0')}`);
       const newEnd = new Date(newStart.getTime() + duration);
       const newStartTime = `${String(newStart.getHours()).padStart(2, '0')}:${String(newStart.getMinutes()).padStart(2, '0')}`;
       const newEndTime = `${String(newEnd.getHours()).padStart(2, '0')}:${String(newEnd.getMinutes()).padStart(2, '0')}`;


       update(eventRef, { dayIndex: day, time: time, startTime: newStartTime, endTime: newEndTime });
     }
   }
 };


 const timeSlots = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);


 if (isLoading) return <div className="loading-screen">Loading Conference Data...</div>;


 if (!showCalendar) {
   return (
       <div className="conferences-container setup-view">
         <button className="back-button" onClick={() => onNavigate('dashboard')}>&larr; Back</button>
         <h1>Conference Setup</h1>
         <form onSubmit={handleDateSelectionSubmit} className="day-setup-form">
           <div className="date-picker-container">
             <div>
               <label htmlFor="start-date">Start Date</label>
               <input type="date" id="start-date" value={dateRange.start} onChange={(e) => setDateRange({...dateRange, start: e.target.value})} required />
             </div>
             <div>
               <label htmlFor="end-date">End Date</label>
               <input type="date" id="end-date" value={dateRange.end} onChange={(e) => setDateRange({...dateRange, end: e.target.value})} required />
             </div>
           </div>
           <button type="submit" className="btn-assign">Create Calendar</button>
         </form>
       </div>
     );
 }
  return (
   <DndContext onDragEnd={handleDragEnd}>
     <div className="conferences-container">
       <div className="conference-header">
         <button className="back-button" onClick={() => onNavigate('dashboard')}>&larr; Back to Dashboard</button>
         <button
           className="view-toggle-btn"
           onClick={() => setCurrentView(currentView === 'calendar' ? 'agenda' : 'calendar')}
         >
           {currentView === 'calendar' ? 'Show Full Agenda' : 'Show Calendar View'}
         </button>
       </div>
       <h1>Conference Schedule</h1>
      
       {currentView === 'calendar' && (
         <>
           <div className="day-tabs">
             {days.map((day, index) => (
               <button key={index} className={`day-tab ${index === activeDayIndex ? 'active' : ''}`} onClick={() => setActiveDayIndex(index)}>
                 Day {index + 1}
               </button>
             ))}
           </div>
           <div className="calendar-grid">
             {days.map((day, dayIndex) => (
               <div key={dayIndex} className="calendar-day" style={{ display: dayIndex === activeDayIndex ? 'flex' : 'none' }}>
                 <div className="day-header">
                   <span className="day-name">{day.toLocaleDateString('en-US', { weekday: 'long' })}</span>
                   <span className="day-number">{day.getDate()}</span>
                 </div>
                 <div className="time-slots">
                   {timeSlots.map(time => {
                     const hour = parseInt(time.split(':')[0], 10);
                     return (
                       <TimeSlot
                         key={time}
                         day={day.toLocaleDateString()}
                         dayIndex={dayIndex}
                         time={time}
                         onDoubleClick={setModalInfo}
                       />
                     );
                   })}
                   {events.filter(e => e.dayIndex === dayIndex).map(event => (
                     <div key={event.id} className="event-container" style={{top: `${event.time * 80}px`}}>
                        <EventCard event={event} onEdit={() => setModalInfo({ day: day.toLocaleDateString(), dayIndex, event })} />
                     </div>
                   ))}
                 </div>
               </div>
             ))}
           </div>
         </>
       )}


       {currentView === 'agenda' && (
         <AgendaView days={days} events={events} />
       )}


       {modalInfo && <EventModal day={days[modalInfo.dayIndex]?.toLocaleDateString()} dayIndex={modalInfo.dayIndex} time={modalInfo.time} existingEvent={modalInfo.event} onSave={handleSaveEvent} onDelete={handleDeleteEvent} onClose={() => setModalInfo(null)} />}
     </div>
   </DndContext>
 );
}


export default Conferences;






