import React, { useState, useEffect, useRef } from 'react';
import { ref, onValue, update, push, remove, set } from 'firebase/database';
import { db } from './firebase';
import SeatingChart from './SeatingChart';
import AttendeeList from './AttendeeList';
import ReservedList from './ReservedList';
import AuthoritiesList from './AuthoritiesList';
import TaskList from './TaskList';
import ProgramTimeline from './ProgramTimeline';
import './App.css';


// This component now contains all the logic for the Seating Module.
function SeatingApp({ onNavigate }) {
 const [view, setView] = useState('chart');
 const [mainTab, setMainTab] = useState('seating');
 const [seats, setSeats] = useState([]);
 const [unassigned, setUnassigned] = useState([]);
 const [tasks, setTasks] = useState([]);
 const [program, setProgram] = useState([]);
 const [loadingData, setLoadingData] = useState(true);
 const dataStateRef = useRef();


 // Effect for robust data fetching for all data paths
 useEffect(() => {
   setLoadingData(true);
   const dbRef = ref(db);
   const unsubscribe = onValue(dbRef, (snapshot) => {
     const data = snapshot.val() || {};
    
     const seatsData = data.seats ? Object.values(data.seats).map(s => ({...s})) : [];
     seatsData.sort((a, b) => a.id - b.id);


     const unassignedData = data.unassigned
       ? Object.entries(data.unassigned).map(([fbKey, value]) => ({ ...value, fbKey }))
       : [];
     unassignedData.sort((a, b) => a.fbKey.localeCompare(b.fbKey));
    
     const tasksData = data.tasks
       ? Object.values(data.tasks).sort((a, b) => a.order - b.order)
       : [];

     const programData = data.eventProgram
       ? Object.values(data.eventProgram).sort((a, b) => (a.order || 0) - (b.order || 0))
       : [];

     const stableData = { seats: seatsData, unassigned: unassignedData, tasks: tasksData, program: programData };
     const incomingDataString = JSON.stringify(stableData);


     if (dataStateRef.current === incomingDataString) return;
     dataStateRef.current = incomingDataString;


     setSeats(seatsData);
     setUnassigned(unassignedData);
     setTasks(tasksData);
     setProgram(programData);
     setLoadingData(false);
   }, (error) => {
     console.error("Firebase read failed: ", error);
     setLoadingData(false);
   });
   return () => unsubscribe();
 }, []);


 const updateSeat = async (seatId, dataToUpdate) => {
   const seatRef = ref(db, `seats/${seatId}`);
   await update(seatRef, dataToUpdate);
 };


 const handleReorderAuthorities = (reorderedAuthorities) => {
   const updates = {};
   reorderedAuthorities.forEach((authority, index) => {
     updates[`/seats/${authority.id}/displayOrder`] = index;
   });
   update(ref(db), updates);
 };


 const handleAddUnassigned = ({ name, isAuthority, position }) => {
   if (!name) return;
   const newUnassignedRef = push(ref(db, 'unassigned'));
   const newUnassignedPerson = {
     id: newUnassignedRef.key,
     attendee: name,
     isAuthority: isAuthority,
     position: isAuthority ? position : null,
     displayOrder: null,
   };
   update(ref(db), { [`/unassigned/${newUnassignedRef.key}`]: newUnassignedPerson });
 };


 const handleUpdateUnassigned = (fbKey, dataToUpdate) => {
   const unassignedRef = ref(db, `/unassigned/${fbKey}`);
   update(unassignedRef, dataToUpdate);
 };


 const handleDeleteUnassigned = (fbKey) => {
   const unassignedRef = ref(db, `/unassigned/${fbKey}`);
   remove(unassignedRef);
 };
  const handleSwapSeats = async (seat1Id, seat2Id) => {
   const seat1 = seats.find(s => s.id === seat1Id);
   const seat2 = seats.find(s => s.id === seat2Id);


   if (!seat1 || !seat2) return;


   const updates = {};
   const seat1PersonData = { status: seat1.status, attendee: seat1.attendee || null, isAuthority: seat1.isAuthority || false, position: seat1.position || null, displayOrder: seat1.displayOrder || null };
   const seat2PersonData = { status: seat2.status, attendee: seat2.attendee || null, isAuthority: seat2.isAuthority || false, position: seat2.position || null, displayOrder: seat2.displayOrder || null };
  
   updates[`/seats/${seat1.id}`] = { ...seat1, ...seat2PersonData };
   updates[`/seats/${seat2.id}`] = { ...seat2, ...seat1PersonData };
  
   await update(ref(db), updates);
 };
  const handleMove = async (draggedId, droppedId) => {
   const isDraggedItemUnassigned = unassigned.some(p => p.id === draggedId);
   const draggedItem = isDraggedItemUnassigned
     ? unassigned.find(p => p.id === draggedId)
     : seats.find(s => s.id === draggedId);
    
   if (!draggedItem) return;


   const personData = { attendee: draggedItem.attendee, isAuthority: draggedItem.isAuthority || false, position: draggedItem.position || null, displayOrder: draggedItem.displayOrder || null };
   const blankSeatData = { status: 'available', attendee: null, isAuthority: false, position: null, displayOrder: null };


   if (droppedId === 'unassigned-area') {
     if (isDraggedItemUnassigned || (draggedItem.status !== 'reserved' && draggedItem.status !== 'taken')) return;
     const updates = {};
     const newUnassignedRef = push(ref(db, 'unassigned'));
     updates[`/unassigned/${newUnassignedRef.key}`] = { id: newUnassignedRef.key, ...personData };
     updates[`/seats/${draggedItem.id}`] = { id: draggedItem.id, number: draggedItem.number, ...blankSeatData };
     await update(ref(db), updates);
   } else {
     const droppedOnSeat = seats.find(s => s.id === droppedId);
     if (!droppedOnSeat) return;


     if (isDraggedItemUnassigned && droppedOnSeat.status === 'available') {
       const updates = {};
       updates[`/seats/${droppedOnSeat.id}`] = { id: droppedOnSeat.id, number: droppedOnSeat.number, status: 'reserved', ...personData };
       updates[`/unassigned/${draggedItem.fbKey}`] = null;
       await update(ref(db), updates);
     }
     else if (!isDraggedItemUnassigned && (draggedItem.status === 'reserved' || draggedItem.status === 'taken') && droppedOnSeat.status === 'available') {
       const updates = {};
       updates[`/seats/${draggedItem.id}`] = { id: draggedItem.id, number: draggedItem.number, ...blankSeatData };
       updates[`/seats/${droppedOnSeat.id}`] = { id: droppedOnSeat.id, number: droppedOnSeat.number, status: draggedItem.status, ...personData };
       await update(ref(db), updates);
     } else {
       console.error("Invalid move operation. Cannot drop on an occupied seat unless swapping.");
     }
   }
 };


 // Program handlers
 const handleProgramAdd = async (payload) => {
   const newRef = push(ref(db, 'eventProgram'));
   const order = program.length;
   await set(newRef, { id: newRef.key, order, ...payload });
 };

 const handleProgramUpdate = async (id, dataToUpdate) => {
   await update(ref(db, `eventProgram/${id}`), dataToUpdate);
 };

 const handleProgramDelete = async (id) => {
   await remove(ref(db, `eventProgram/${id}`));
 };

 const handleProgramMove = async (id, direction) => {
   const index = program.findIndex((p) => p.id === id);
   if (index === -1) return;
   const targetIndex = direction === 'left' ? index - 1 : index + 1;
   if (targetIndex < 0 || targetIndex >= program.length) return;
   const swapped = [...program];
   [swapped[index], swapped[targetIndex]] = [swapped[targetIndex], swapped[index]];
   const updates = {};
   swapped.forEach((item, idx) => {
     updates[`/eventProgram/${item.id}/order`] = idx;
   });
   await update(ref(db), updates);
 };


 const handleTaskCreate = async (person) => {
   const newTaskRef = push(ref(db, 'tasks'));
   const taskData = { key: newTaskRef.key, seatId: person.id, attendee: person.attendee, number: person.number, order: tasks.length };
   const updates = {};
   updates[`/tasks/${newTaskRef.key}`] = taskData;
   updates[`/seats/${person.id}/taskPending`] = true;
   await update(ref(db), updates);
 };
 const handleTaskComplete = async (task) => {
   const updates = {};
   updates[`/seats/${task.seatId}/status`] = 'taken';
   updates[`/seats/${task.seatId}/taskPending`] = null;
   updates[`/tasks/${task.key}`] = null;
   await update(ref(db), updates);
 };
 const handleTaskReorder = (reorderedTasks) => {
   const updates = {};
   reorderedTasks.forEach((task, index) => {
     updates[`/tasks/${task.key}/order`] = index;
   });
   update(ref(db), updates);
 };
 const handleTaskRemove = async (task) => {
   const updates = {};
   updates[`/seats/${task.seatId}/taskPending`] = null;
   updates[`/tasks/${task.key}`] = null;
   await update(ref(db), updates);
 };


 const attendees = seats.filter(s => s.status === 'taken');
 const reserved = seats.filter(s => s.status === 'reserved');
 const authorities = seats.filter(s => s.isAuthority).sort((a, b) => a.displayOrder - b.displayOrder);


 const renderView = () => {
   if (mainTab === 'program') {
     return (
       <ProgramTimeline
         items={program}
         onAdd={handleProgramAdd}
         onUpdate={handleProgramUpdate}
         onDelete={handleProgramDelete}
         onMove={handleProgramMove}
       />
     );
   }
   switch (view) {
     case 'list':
       return <AttendeeList attendees={attendees} onSwitchView={() => setView('chart')} />;
     case 'reserved':
       return <ReservedList reserved={reserved} tasks={tasks} onSwitchView={() => setView('chart')} onTaskCreate={handleTaskCreate} />;
     case 'authorities':
       return <AuthoritiesList authorities={authorities} onSwitchView={() => setView('chart')} onReorder={handleReorderAuthorities} />;
     case 'task':
       return <TaskList tasks={tasks} onTaskComplete={handleTaskComplete} onSwitchView={() => setView('chart')} userRole="admin" onTaskReorder={handleTaskReorder} onTaskRemove={handleTaskRemove} />;
     default:
       return <SeatingChart
         seats={seats}
         unassigned={unassigned}
         tasks={tasks}
         onSeatUpdate={updateSeat}
         onMoveReservation={handleMove}
         onSwapSeats={handleSwapSeats}
         onAddUnassigned={handleAddUnassigned}
         onUpdateUnassigned={handleUpdateUnassigned}
         onDeleteUnassigned={handleDeleteUnassigned}
         onSwitchView={setView}
       />;
   }
 };


  return (
   <>
     <button className="back-button-main" onClick={() => onNavigate('dashboard')}>
       &larr; Back to Dashboard
     </button>
     <div className="module-tabs">
       <button className={`pill-btn ${mainTab === 'seating' ? 'primary' : 'ghost'}`} onClick={() => setMainTab('seating')}>
         Seating chart
       </button>
       <button className={`pill-btn ${mainTab === 'program' ? 'primary' : 'ghost'}`} onClick={() => setMainTab('program')}>
         Programa (minuto a minuto)
       </button>
     </div>
     {loadingData ? <div className="loading-screen">Loading Seating Data...</div> : renderView()}
   </>
 );
}


export default SeatingApp;






