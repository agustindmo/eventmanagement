import React from 'react';
import './Dashboard.css';


function Dashboard({ onNavigate }) {
 return (
   <div className="dashboard-container">
     <h1 className="dashboard-title">Application Modules</h1>
     <div className="module-grid">
       <div className="module-card" onClick={() => onNavigate('seating')}>
         <div className="module-icon">🗣️</div>
         <h2 className="module-name">Event</h2>
         <p className="module-description">Manage event layout, attendees, and check-in tasks.</p>
       </div>
       <div className="module-card" onClick={() => onNavigate('conferences')}>
         <div className="module-icon">🎙️</div>
         <h2 className="module-name">Conferences</h2>
         <p className="module-description">Plan and manage conference schedules and speakers.</p>
       </div>
       <div className="module-card" onClick={() => onNavigate('sales')}>
         <div className="module-icon">📈</div>
         <h2 className="module-name">Sales</h2>
         <p className="module-description">Manage sales information for booths and partners.</p>
       </div>
       <div className="module-card" onClick={() => onNavigate('procurement')}>
         <div className="module-icon">🛒</div>
         <h2 className="module-name">Procurement</h2>
         <p className="module-description">Manage products, services, offers, and budgets.</p>
       </div>
       <div className="module-card" onClick={() => onNavigate('summary')}>
         <div className="module-icon">📊</div>
         <h2 className="module-name">Summary</h2>
         <p className="module-description">View high-level statistics for sales and budget.</p>
       </div>
     </div>
   </div>
 );
}


export default Dashboard;







