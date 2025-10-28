import React from 'react';
import './AttendeeList.css';

function AttendeeList({ attendees, onSwitchView }) {
  return (
    <div className="attendee-list-container">
      <div className="header-controls">
        <h1>Attendee List ({attendees.length})</h1>
        <button className="view-chart-btn" onClick={onSwitchView}>
          Back to Seating Chart
        </button>
      </div>
      {attendees.length > 0 ? (
        <ul className="attendee-list">
          {attendees.map(attendee => (
            <li key={attendee.id} className="attendee-item">
              <span className="attendee-name">{attendee.attendee}</span>
              <span className="attendee-seat">{attendee.number}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="no-attendees">No attendees have been assigned a seat yet.</p>
      )}
    </div>
  );
}

export default AttendeeList;



