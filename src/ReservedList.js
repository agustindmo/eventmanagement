import React, { useState } from 'react';
import './AttendeeList.css';


function ReservedList({ reserved, tasks, onSwitchView, onTaskCreate }) {
 const [searchTerm, setSearchTerm] = useState('');


 const filteredReserved = reserved.filter(person =>
   person.attendee.toLowerCase().includes(searchTerm.toLowerCase())
 );
  // Create a set of seat IDs that are already pending in the task list for quick lookup
 const pendingTaskSeatIds = new Set(tasks.map(task => task.seatId));


 return (
   <div className="attendee-list-container">
     <div className="header-controls">
       <h1>Reserved List ({reserved.length})</h1>
       <button className="view-chart-btn" onClick={onSwitchView}>
         Back to Seating Chart
       </button>
     </div>
     <div className="search-bar-container">
       <input
         type="search"
         value={searchTerm}
         onChange={(e) => setSearchTerm(e.target.value)}
         placeholder="Search attendees..."
         className="search-input"
       />
     </div>
     {filteredReserved.length > 0 ? (
       <ul className="attendee-list">
         {filteredReserved.map(person => (
           <li key={person.id} className="attendee-item">
             <span className="attendee-name">{person.attendee}</span>
             <div className="attendee-details">
               <span className="attendee-seat">{person.number}</span>
               {/* Check if a task is pending for this person's seat */}
               {pendingTaskSeatIds.has(person.id) ? (
                 <span className="pending-tag">Pending</span>
               ) : (
                 <input
                   type="checkbox"
                   className="task-checkbox"
                   title="Add to check-in list"
                   onChange={() => onTaskCreate(person)}
                 />
               )}
             </div>
           </li>
         ))}
       </ul>
     ) : (
       <p className="no-attendees">No seats are currently reserved.</p>
     )}
   </div>
 );
}


export default ReservedList;






