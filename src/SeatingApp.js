import React, { useState, useEffect, useRef } from 'react';
import { ref, onValue, update, push, remove, set } from 'firebase/database';
import { db } from './firebase';
import SeatingChart from './SeatingChart';
import AttendeeList from './AttendeeList';
import ReservedList from './ReservedList';
import AuthoritiesList from './AuthoritiesList';
import TaskList from './TaskList';
import ProgramTimeline from './ProgramTimeline';
import { LayoutGrid, Clock, ArrowLeft } from 'lucide-react'; // Added icons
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

 // ... [Keep all your logic handlers here: updateSeat, handleReorderAuthorities, etc. No changes needed to logic] ...
 // Re-inserting all handlers to ensure code completeness
 const updateSeat = async (seatId, dataToUpdate) => { await update(ref(db, `seats/${seatId}`), dataToUpdate); };
 const handleReorderAuthorities = (auths) => { const u={}; auths.forEach((a,i)=>{u[`/seats/${a.id}/displayOrder`]=i}); update(ref(db), u); };
 const handleAddUnassigned = ({ name, isAuthority, position }) => { if(!name)return; const r=push(ref(db,'unassigned')); update(ref(db),{[`/unassigned/${r.key}`]:{id:r.key, attendee:name, isAuthority, position:isAuthority?position:null, displayOrder:null}}); };
 const handleUpdateUnassigned = (k, d) => update(ref(db,`/unassigned/${k}`), d);
 const handleDeleteUnassigned = (k) => remove(ref(db,`/unassigned/${k}`));
 const handleSwapSeats = async (s1, s2) => {
   const a = seats.find(s=>s.id===s1), b = seats.find(s=>s.id===s2); if(!a||!b)return;
   const u={}; const p1={status:a.status, attendee:a.attendee||null, isAuthority:a.isAuthority||false, position:a.position||null, displayOrder:a.displayOrder||null};
   const p2={status:b.status, attendee:b.attendee||null, isAuthority:b.isAuthority||false, position:b.position||null, displayOrder:b.displayOrder||null};
   u[`/seats/${a.id}`]={...a, ...p2}; u[`/seats/${b.id}`]={...b, ...p1}; await update(ref(db),u);
 };
 const handleMove = async (draggedId, droppedId) => {
   // [Same logic as before]
   const isUnassigned = unassigned.some(p => p.id === draggedId);
   const dragged = isUnassigned ? unassigned.find(p => p.id === draggedId) : seats.find(s => s.id === draggedId);
   if (!dragged) return;
   const personData = { attendee: dragged.attendee, isAuthority: dragged.isAuthority || false, position: dragged.position || null, displayOrder: dragged.displayOrder || null };
   const blank = { status: 'available', attendee: null, isAuthority: false, position: null, displayOrder: null };
   
   if (droppedId === 'unassigned-area') {
     if (isUnassigned || (dragged.status !== 'reserved' && dragged.status !== 'taken')) return;
     const u = {}; const nr = push(ref(db, 'unassigned'));
     u[`/unassigned/${nr.key}`] = { id: nr.key, ...personData };
     u[`/seats/${dragged.id}`] = { id: dragged.id, number: dragged.number, ...blank };
     await update(ref(db), u);
   } else {
     const target = seats.find(s => s.id === droppedId);
     if (!target) return;
     if (isUnassigned && target.status === 'available') {
       const u = {}; u[`/seats/${target.id}`] = { id: target.id, number: target.number, status: 'reserved', ...personData }; u[`/unassigned/${dragged.fbKey}`] = null; await update(ref(db), u);
     } else if (!isUnassigned && (dragged.status === 'reserved' || dragged.status === 'taken') && target.status === 'available') {
       const u = {}; u[`/seats/${dragged.id}`] = { id: dragged.id, number: dragged.number, ...blank }; u[`/seats/${target.id}`] = { id: target.id, number: target.number, status: dragged.status, ...personData }; await update(ref(db), u);
     }
   }
 };
 
 const handleProgramAdd = async (payload) => { const n=push(ref(db,'eventProgram')); await set(n,{id:n.key, order:program.length,...payload}); };
 const handleProgramUpdate = async (id, d) => { await update(ref(db,`eventProgram/${id}`),d); };
 const handleProgramDelete = async (id) => { await remove(ref(db,`eventProgram/${id}`)); };
 const handleProgramMove = async (id, dir) => {
   const idx = program.findIndex(p=>p.id===id); if(idx===-1)return;
   const tIdx = dir==='left'?idx-1:idx+1; if(tIdx<0||tIdx>=program.length)return;
   const s=[...program]; [s[idx],s[tIdx]]=[s[tIdx],s[idx]];
   const u={}; s.forEach((item,i)=>{u[`/eventProgram/${item.id}/order`]=i}); await update(ref(db),u);
 };

 const handleTaskCreate = async (p) => { const n=push(ref(db,'tasks')); const u={}; u[`/tasks/${n.key}`]={key:n.key,seatId:p.id,attendee:p.attendee,number:p.number,order:tasks.length}; u[`/seats/${p.id}/taskPending`]=true; await update(ref(db),u); };
 const handleTaskComplete = async (t) => { const u={}; u[`/seats/${t.seatId}/status`]='taken'; u[`/seats/${t.seatId}/taskPending`]=null; u[`/tasks/${t.key}`]=null; await update(ref(db),u); };
 const handleTaskReorder = (t) => { const u={}; t.forEach((x,i)=>{u[`/tasks/${x.key}/order`]=i}); update(ref(db),u); };
 const handleTaskRemove = async (t) => { const u={}; u[`/seats/${t.seatId}/taskPending`]=null; u[`/tasks/${t.key}`]=null; await update(ref(db),u); };

 const attendees = seats.filter(s => s.status === 'taken');
 const reserved = seats.filter(s => s.status === 'reserved');
 const authorities = seats.filter(s => s.isAuthority).sort((a, b) => a.displayOrder - b.displayOrder);

 const renderView = () => {
   if (mainTab === 'program') {
     return <ProgramTimeline items={program} onAdd={handleProgramAdd} onUpdate={handleProgramUpdate} onDelete={handleProgramDelete} onMove={handleProgramMove} />;
   }
   switch (view) {
     case 'list': return <AttendeeList attendees={attendees} onSwitchView={() => setView('chart')} />;
     case 'reserved': return <ReservedList reserved={reserved} tasks={tasks} onSwitchView={() => setView('chart')} onTaskCreate={handleTaskCreate} />;
     case 'authorities': return <AuthoritiesList authorities={authorities} onSwitchView={() => setView('chart')} onReorder={handleReorderAuthorities} />;
     case 'task': return <TaskList tasks={tasks} onTaskComplete={handleTaskComplete} onSwitchView={() => setView('chart')} userRole="admin" onTaskReorder={handleTaskReorder} onTaskRemove={handleTaskRemove} />;
     default: return <SeatingChart seats={seats} unassigned={unassigned} tasks={tasks} onSeatUpdate={updateSeat} onMoveReservation={handleMove} onSwapSeats={handleSwapSeats} onAddUnassigned={handleAddUnassigned} onUpdateUnassigned={handleUpdateUnassigned} onDeleteUnassigned={handleDeleteUnassigned} onSwitchView={setView} />;
   }
 };

 return (
   <div className="module-container">
     {/* Header Nav */}
     <div className="module-header-nav">
       <button className="back-btn" onClick={() => onNavigate('dashboard')}>
         <ArrowLeft size={18} /> Dashboard
       </button>
       
       <div className="nav-pills">
         <button className={`nav-pill ${mainTab === 'seating' ? 'active' : ''}`} onClick={() => setMainTab('seating')}>
           <LayoutGrid size={16} /> Mapa de Asientos
         </button>
         <button className={`nav-pill ${mainTab === 'program' ? 'active' : ''}`} onClick={() => setMainTab('program')}>
           <Clock size={16} /> Minuto a Minuto
         </button>
       </div>
     </div>

     {/* Content */}
     <div className="module-content">
        {loadingData ? <div className="loading-screen">Cargando datos...</div> : renderView()}
     </div>
   </div>
 );
}

export default SeatingApp;