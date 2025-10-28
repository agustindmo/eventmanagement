import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue } from 'firebase/database';
import './Summary.css';


function Summary({ onNavigate }) {
 const [boothStats, setBoothStats] = useState({
   totalBooths: 0,
   available: 0,
   reserved: 0,
   negotiating: 0,
   booked: 0,
   totalParticipants: 0,
   totalSales: 0,
 });
 const [budgetStats, setBudgetStats] = useState({
   allocated: 0,
   executed: 0,
 });
 const [isLoading, setIsLoading] = useState(true);


 useEffect(() => {
   let salesLoaded = false;
   let procurementLoaded = false;
  
   const updateLoading = () => {
     if (salesLoaded && procurementLoaded) {
       setIsLoading(false);
     }
   };


   // 1. Fetch Sales Data
   const salesRef = ref(db, 'sales/booths');
   const salesUnsubscribe = onValue(salesRef, (snapshot) => {
     const data = snapshot.val() || {};
     const booths = Object.values(data);


     const reservedBooths = booths.filter(b => b.status === 'Reserved');
     const bookedBooths = booths.filter(b => b.status === 'Booked');
     const soldBooths = [...reservedBooths, ...bookedBooths];


     // Calculate unique participants
     const clientIds = new Set(soldBooths.map(b => b.clientInfo?.clientId).filter(id => id));
    
     // Calculate total sales
     const totalSales = soldBooths.reduce((sum, b) => sum + (parseFloat(b.clientInfo?.price) || 0), 0);


     setBoothStats({
       totalBooths: booths.length,
       available: booths.filter(b => b.status === 'Available' || !b.status).length,
       reserved: reservedBooths.length,
       negotiating: booths.filter(b => b.status === 'Negotiating').length,
       booked: bookedBooths.length,
       totalParticipants: clientIds.size,
       totalSales: totalSales,
     });
     salesLoaded = true;
     updateLoading();
   });


   // 2. Fetch Procurement Data
   const procurementRef = ref(db, 'procurement');
   const procurementUnsubscribe = onValue(procurementRef, (snapshot) => {
     const data = snapshot.val() || {};
     const items = Object.values(data);
    
     const allocated = items.reduce((sum, i) => sum + (parseFloat(i.budget) || 0), 0);
     const executed = items
       .filter(i => i.status === 'Confirmed')
       .reduce((sum, i) => sum + (parseFloat(i.budget) || 0), 0);
    
     setBudgetStats({
       allocated,
       executed,
     });
     procurementLoaded = true;
     updateLoading();
   });


   return () => {
     salesUnsubscribe();
     procurementUnsubscribe();
   };
 }, []);


 const formatCurrency = (value) => `$${value.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;


 if (isLoading) {
   return <div className="loading-screen">Loading Summary Data...</div>;
 }


 return (
   <div className="summary-container">
     <button className="back-button" onClick={() => onNavigate('dashboard')}>
       &larr; Back to Dashboard
     </button>
     <h1>Event Summary</h1>
    
     <div className="summary-grid">
       <div className="summary-card">
         <h2>Booth Sales</h2>
         <div className="stat-item">
           <span>Total Sales</span>
           <strong>{formatCurrency(boothStats.totalSales)}</strong>
         </div>
         <div className="stat-item">
           <span>Total Participants</span>
           <strong>{boothStats.totalParticipants}</strong>
         </div>
         <hr />
         <div className="stat-item">
           <span>Total Booths</span>
           <strong>{boothStats.totalBooths}</strong>
         </div>
         <div className="stat-item">
           <span>Available</span>
           <strong>{boothStats.available}</strong>
         </div>
         <div className="stat-item">
           <span>Reserved</span>
           <strong>{boothStats.reserved}</strong>
         </div>
          <div className="stat-item">
           <span>Negotiating</span>
           <strong>{boothStats.negotiating}</strong>
         </div>
         <div className="stat-item">
           <span>Booked</span>
           <strong>{boothStats.booked}</strong>
         </div>
       </div>


       <div className="summary-card">
         <h2>Procurement Budget</h2>
         <div className="stat-item large">
           <span>Allocated Budget</span>
           <strong>{formatCurrency(budgetStats.allocated)}</strong>
         </div>
         <div className="stat-item large">
           <span>Executed Budget</span>
           <strong>{formatCurrency(budgetStats.executed)}</strong>
         </div>
         <div className="stat-item">
           <span>Remaining</span>
           <strong>{formatCurrency(budgetStats.allocated - budgetStats.executed)}</strong>
         </div>
       </div>
     </div>
   </div>
 );
}


export default Summary;





