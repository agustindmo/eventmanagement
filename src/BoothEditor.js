import React, { useState, useEffect } from 'react';
import { DndContext, useDraggable, DragOverlay } from '@dnd-kit/core';
import './BoothEditor.css';


// A simple presentational component for the item being dragged in the overlay
const BoothOverlay = ({ booth }) => {
 if (!booth) return null;
 const statusClass = `status-${(booth.status || 'Available').toLowerCase()}`;
 return (
   <div style={{ width: `${booth.width}px`, height: `${booth.height}px` }} className={`editor-booth on-canvas is-overlay ${statusClass}`}>
     <span>#{booth.numero}</span>
   </div>
 );
};


// A single draggable booth, used ONLY on the canvas for repositioning
const CanvasBooth = ({ booth, onResize, onContextMenu, isDragging }) => {
 const { attributes, listeners, setNodeRef } = useDraggable({ id: booth.numero });
 const statusClass = `status-${(booth.status || 'Available').toLowerCase()}`;
 const style = {
   left: `${booth.x}px`,
   top: `${booth.y}px`,
   width: `${booth.width}px`,
   height: `${booth.height}px`,
   opacity: isDragging ? 0.5 : 1,
 };


 return (
   <div ref={setNodeRef} style={style} {...listeners} {...attributes} className={`editor-booth on-canvas ${statusClass}`} onClick={() => onResize(booth.numero)} onContextMenu={(e) => { e.preventDefault(); onContextMenu(booth.numero); }}>
     <span>#{booth.numero}</span>
   </div>
 );
};


// The main Map Editor component
function BoothEditor({ booths, onLayoutUpdate, onResizeBooth }) {
 const [placedBooths, setPlacedBooths] = useState([]);
 const [unplacedBooths, setUnplacedBooths] = useState([]);
 const [placingBooth, setPlacingBooth] = useState(null); // The booth currently being placed
 const [activeDragBooth, setActiveDragBooth] = useState(null); // The booth being repositioned


 useEffect(() => {
   setPlacedBooths(booths.filter(b => b.x != null && b.y != null));
   setUnplacedBooths(booths.filter(b => b.x == null || b.y == null));
 }, [booths]);


 const handleSelectToPlace = (booth) => {
   setPlacingBooth(booth);
 };


 const handleCanvasClick = (e) => {
   if (placingBooth) {
     const canvasRect = e.currentTarget.getBoundingClientRect();
     const newX = e.clientX - canvasRect.left;
     const newY = e.clientY - canvasRect.top;
     onLayoutUpdate(placingBooth.numero, { x: Math.round(newX), y: Math.round(newY) });
     setPlacingBooth(null); // Finish placement
   }
 };
  const handleDragStart = (event) => {
   const booth = booths.find(b => b.numero === event.active.id);
   setActiveDragBooth(booth);
 };


 const handleDragEnd = (event) => {
   const { active, delta } = event;
   const booth = booths.find(b => b.numero === active.id);
   if (!booth) return;
  
   const newX = booth.x + delta.x;
   const newY = booth.y + delta.y;
   onLayoutUpdate(booth.numero, { x: Math.round(newX), y: Math.round(newY) });
   setActiveDragBooth(null);
 };
  const handleUnplace = (boothId) => {
   onLayoutUpdate(boothId, { x: null, y: null });
 };
  return (
   <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
     <div className="booth-editor-layout">
       <div className="booth-sidebar">
         <h3>Unplaced Booths ({unplacedBooths.length})</h3>
         <div className="booth-list">
           {unplacedBooths.map(booth => (
             <div key={booth.numero} className={`editor-booth in-list status-${(booth.status || 'Available').toLowerCase()}`} onClick={() => handleSelectToPlace(booth)}>
               Booth #{booth.numero} ({booth.tamano})
             </div>
           ))}
         </div>
       </div>
       <div className="booth-canvas" onClick={handleCanvasClick} onContextMenu={(e) => e.preventDefault()}>
         {placedBooths.map(booth => (
           <CanvasBooth key={booth.numero} booth={booth} onResize={onResizeBooth} onContextMenu={handleUnplace} isDragging={activeDragBooth?.numero === booth.numero}/>
         ))}
       </div>
     </div>
    
     <DragOverlay dropAnimation={null}>
       {activeDragBooth ? <BoothOverlay booth={activeDragBooth} /> : null}
     </DragOverlay>
   </DndContext>
 );
}


export default BoothEditor;






