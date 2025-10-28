import React from 'react';
import './AgendaView.css';


// This is the new, redesigned, detailed event card.
function DetailedEventCard({ event }) {
 return (
   <div className="detailed-event-card">
     <div className="detailed-event-header">
       <span className="detailed-event-time">{event.startTime} - {event.endTime}</span>
       <span className="detailed-event-type-badge">{event.type}</span>
     </div>
     <h3 className="detailed-event-topic">{event.topic}</h3>


     {event.participants && event.participants.length > 0 && (
       <div className="detailed-participants-section">
         <h4>Participants</h4>
         {event.participants.map((p, index) => (
           <div key={index} className="participant-detail">
             <img
               src={p.picUrl || 'https://placehold.co/60x60/e9ecef/adb5bd?text=?'}
               alt={p.name}
               className="participant-pic-large"
             />
             <div className="participant-info">
               <span className="participant-name">{p.name}</span>
               <span className="participant-meta">{p.nationality} | Language: {p.language}</span>
               {p.cv && <p className="participant-cv">{p.cv}</p>}
             </div>
           </div>
         ))}
       </div>
     )}
   </div>
 );
}


function AgendaView({ days, events }) {
 return (
   <div className="agenda-view-container">
     {days.map((day, dayIndex) => {
       const eventsForDay = events.filter(e => e.dayIndex === dayIndex).sort((a, b) => a.startTime.localeCompare(b.startTime));
       if (eventsForDay.length === 0) return null;


       return (
         <div key={dayIndex} className="agenda-day-section">
           <div className="agenda-day-header">
             <h2>Day {dayIndex + 1}</h2>
             <span>{day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
           </div>
           <div className="agenda-events-list">
             {eventsForDay.map(event => (
               <DetailedEventCard key={event.id} event={event} />
             ))}
           </div>
         </div>
       );
     })}
   </div>
 );
}


export default AgendaView;




