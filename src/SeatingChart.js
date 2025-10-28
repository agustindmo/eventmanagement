import React, { useState } from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import UnassignedReservations from './UnassignedReservations';
import './SeatingChart.css';


function Seat({ seat, onClick, isSwapCandidate, isFirstSwapSeat }) {
 const { isOver, setNodeRef: droppableRef } = useDroppable({ id: seat.id, disabled: false });
 const { attributes, listeners, setNodeRef: draggableRef, isDragging } = useDraggable({ id: seat.id, disabled: seat.status !== 'reserved' && seat.status !== 'taken' });
 const setNodeRef = (seat.status === 'reserved' || seat.status === 'taken') ? draggableRef : droppableRef;
 const style = {
   opacity: isDragging ? 0.5 : 1,
   outline: isOver && seat.status !== 'unassigned' ? '3px solid #28a745' : 'none',
   outlineOffset: '2px',
   cursor: isSwapCandidate ? 'copy' : (seat.status === 'reserved' || seat.status === 'taken' ? 'grab' : 'pointer')
 };


 return (
   <div
     ref={setNodeRef}
     style={style}
     className={`seat ${seat.status} ${isFirstSwapSeat ? 'is-first-swap' : ''}`}
     onClick={() => onClick(seat)}
     title={seat.attendee ? `${seat.status.charAt(0).toUpperCase() + seat.status.slice(1)}: ${seat.attendee}` : `Seat ${seat.number}`}
     {...(seat.status === 'reserved' || seat.status === 'taken' ? listeners : {})}
     {...(seat.status === 'reserved' || seat.status === 'taken' ? attributes : {})}
   >
     <div className="seat-content">{seat.number.substring(1)}</div>
     <div className="edit-icon">✎</div>
   </div>
 );
}


function SeatingChart({ seats, unassigned, tasks, onSeatUpdate, onMoveReservation, onSwapSeats, onAddUnassigned, onUpdateUnassigned, onDeleteUnassigned, onSwitchView }) {
 const [seatToEdit, setSeatToEdit] = useState(null);
 const [attendeeName, setAttendeeName] = useState('');
 const [isAuthority, setIsAuthority] = useState(false);
 const [position, setPosition] = useState('');
  const [isSwapMode, setIsSwapMode] = useState(false);
 const [firstSeatToSwap, setFirstSeatToSwap] = useState(null);


 const takenCount = seats.filter(s => s.status === 'taken').length;
 const reservedCount = seats.filter(s => s.status === 'reserved').length;
 const authoritiesCount = seats.filter(s => s.isAuthority).length;


 const closeModal = () => {
   setSeatToEdit(null);
   setAttendeeName('');
   setIsAuthority(false);
   setPosition('');
 };


 const handleSeatClick = (seat) => {
   if (isSwapMode) {
     if (seat.status === 'taken' || seat.status === 'reserved') {
       if (!firstSeatToSwap) {
         setFirstSeatToSwap(seat);
       } else if (firstSeatToSwap.id === seat.id) {
         setFirstSeatToSwap(null);
       } else {
         onSwapSeats(firstSeatToSwap.id, seat.id);
         setIsSwapMode(false);
         setFirstSeatToSwap(null);
       }
     }
   } else {
     setSeatToEdit(seat);
     setAttendeeName(seat.attendee || '');
     setIsAuthority(seat.isAuthority || false);
     setPosition(seat.position || '');
   }
 };


 const cancelSwap = () => {
   setIsSwapMode(false);
   setFirstSeatToSwap(null);
 };
  const createPayload = (status) => {
   const isAuth = isAuthority;
   const wasAuthority = !!seatToEdit.isAuthority;
   const payload = { status, attendee: attendeeName, isAuthority: isAuth, position: isAuth ? position : null, displayOrder: seatToEdit.displayOrder };
   if (isAuth && !wasAuthority) payload.displayOrder = authoritiesCount;
   else if (!isAuth) payload.displayOrder = null;
   if (payload.displayOrder === undefined) payload.displayOrder = null;
   return payload;
 };
 const handleConfirmSeat = (e) => { e.preventDefault(); if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload('taken')); closeModal(); };
 const handleReserve = () => { if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload('reserved')); closeModal(); };
 const handleUpdateDetails = () => { if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload(seatToEdit.status)); closeModal(); };
 const handleRevertToReserved = () => { if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload('reserved')); closeModal(); };
 const handleRemove = () => { onSeatUpdate(seatToEdit.id, { status: 'available', attendee: null, isAuthority: false, position: null, displayOrder: null }); closeModal(); };
  const seatsByRow = seats.reduce((acc, seat) => {
   const row = seat.number.charAt(0);
   if (!acc[row]) acc[row] = [];
   acc[row].push(seat);
   return acc;
 }, {});


 const handleDragEnd = (event) => {
   const { active, over } = event;
   if (over && active.id !== over.id) {
     onMoveReservation(active.id, over.id);
   }
 };


 return (
   <DndContext onDragEnd={handleDragEnd}>
     <div className={`main-layout ${isSwapMode ? 'swap-mode-active' : ''}`}>
       <UnassignedReservations
         unassigned={unassigned}
         onAddUnassigned={onAddUnassigned}
         onUpdateUnassigned={onUpdateUnassigned}
         onDeleteUnassigned={onDeleteUnassigned}
       />
       <div className="app-container">
         <div className="header-controls">
           <h1>Event Seating Chart</h1>
           {/* UPDATED: Button container with two rows */}
           <div className="view-buttons-container">
             <div className="button-row">
               <button className="view-list-btn reserved" onClick={() => onSwitchView('reserved')}>Reserved ({reservedCount})</button>
               <button className="view-list-btn attendees" onClick={() => onSwitchView('list')}>Attendees ({takenCount})</button>
               <button className="view-list-btn authorities" onClick={() => onSwitchView('authorities')}>Authorities ({authoritiesCount})</button>
             </div>
             <div className="button-row">
               {isSwapMode ? (
                 <button className="view-list-btn swap-active" onClick={cancelSwap}>Cancel Swap</button>
               ) : (
                 <button className="view-list-btn swap" onClick={() => setIsSwapMode(true)}>Swap Seats</button>
               )}
               <button className="view-list-btn tasks" onClick={() => onSwitchView('task')}>Tasks ({tasks.length})</button>
             </div>
           </div>
         </div>
         {isSwapMode && (
           <div className="swap-banner">
             {firstSeatToSwap ? `Select second seat to swap with ${firstSeatToSwap.number}` : 'Swap Mode: Select first occupied seat'}
           </div>
         )}
         <div className="screen">STAGE</div>
         <div className="seating-chart-container">
           <div className="seating-block">
               {Object.entries(seatsByRow).map(([row, seatsInRow]) => (
               <div className="seat-row" key={row}>
                   <div className="row-label">{row}</div>
                   {seatsInRow.map((seat) => (
                   <Seat
                       key={seat.id}
                       seat={seat}
                       onClick={handleSeatClick}
                       isSwapCandidate={isSwapMode && (seat.status === 'taken' || seat.status === 'reserved')}
                       isFirstSwapSeat={firstSeatToSwap && firstSeatToSwap.id === seat.id}
                   />
                   ))}
                   <div className="row-label">{row}</div>
               </div>
               ))}
           </div>
         </div>
         <div className="legend">
           <div className="legend-item"><div className="seat available"></div><span>Available</span></div>
           <div className="legend-item"><div className="seat reserved"></div><span>Reserved</span></div>
           <div className="legend-item"><div className="seat taken"></div><span>Taken</span></div>
         </div>
         {seatToEdit && (
           <div className="modal-overlay">
             <div className="modal-content">
               <button type="button" className="close-modal-btn" onClick={closeModal}>×</button>
               <h2>Seat {seatToEdit.number}</h2>
               <form>
                 <input type="text" className="attendee-input" placeholder="Enter attendee's name" value={attendeeName} onChange={(e) => setAttendeeName(e.target.value)} autoFocus required />
                 <div className="authority-checkbox">
                   <input type="checkbox" id="authority-check" checked={isAuthority} onChange={(e) => setIsAuthority(e.target.checked)} />
                   <label htmlFor="authority-check">Authority</label>
                 </div>
                 {isAuthority && (
                   <input type="text" className="attendee-input" placeholder="Enter position" value={position} onChange={(e) => setPosition(e.target.value)} required />
                 )}
                 <div className="modal-buttons">
                   {seatToEdit.status === 'available' && (<>
                     <button type="button" className="btn-reserve" onClick={handleReserve}>Reserve</button>
                     <button type="button" className="btn-assign" onClick={handleConfirmSeat}>Assign</button>
                   </>)}
                   {seatToEdit.status === 'reserved' && (<>
                     <button type="button" className="btn-update" onClick={handleUpdateDetails}>Update</button>
                     <button type="button" className="btn-assign" onClick={handleConfirmSeat}>Confirm Seat</button>
                     <button type="button" className="btn-remove" onClick={handleRemove}>Cancel Reservation</button>
                   </>)}
                   {seatToEdit.status === 'taken' && (<>
                     <button type="button" className="btn-revert" onClick={handleRevertToReserved}>Revert to Reserved</button>
                     <button type="button" className="btn-update" onClick={handleUpdateDetails}>Update</button>
                     <button type="button" className="btn-remove" onClick={handleRemove}>Remove Attendee</button>
                   </>)}
                 </div>
               </form>
             </div>
           </div>
         )}
       </div>
     </div>
   </DndContext>
 );
}


export default SeatingChart;






