import React, { useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import './TaskList.css';


// Draggable Task Item sub-component (no changes needed here)
function SortableTaskItem({ task, onTaskComplete, onTaskRemove, userRole }) {
 const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.key });
 const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };


 return (
   <li ref={setNodeRef} style={style} {...attributes} className="task-item">
     {userRole === 'admin' && <div className="drag-handle" {...listeners}>::</div>}
     <div className="task-info">
       <span className="task-attendee-name">{task.attendee}</span>
       <span className="task-seat-number">{task.number}</span>
     </div>
     <div className="task-actions">
       {userRole === 'admin' && (
         <button className="remove-task-btn" title="Remove Task" onClick={() => onTaskRemove(task)}>×</button>
       )}
       <button className="complete-task-btn" onClick={() => onTaskComplete(task)}>Check In</button>
     </div>
   </li>
 );
}


function TaskList({ tasks, onTaskComplete, onSwitchView, userRole, onTaskReorder, onTaskRemove }) {
 const [searchTerm, setSearchTerm] = useState('');
 const [rowFilter, setRowFilter] = useState('all'); // State for the row filter
 const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));


 // Filter tasks based on both search term and selected row
 const filteredTasks = tasks.filter(task => {
   const matchesSearch = task.attendee.toLowerCase().includes(searchTerm.toLowerCase());
   const matchesRow = rowFilter === 'all' || task.number.startsWith(rowFilter);
   return matchesSearch && matchesRow;
 });
  const handleDragEnd = (event) => {
   // ... (drag logic remains the same) ...
 };


 // Dynamically get the unique rows from the current tasks
 const uniqueRows = [...new Set(tasks.map(task => task.number.charAt(0)))].sort();


 return (
   <div className="task-list-container">
     <div className="header-controls">
       <h1>Attendee Check-in ({tasks.length})</h1>
       {onSwitchView && (
           <button className="view-chart-btn" onClick={onSwitchView}>
               Back to Seating Chart
           </button>
       )}
     </div>
     <div className="search-and-filter-controls">
       <div className="search-bar-container">
         <input type="search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search for attendee..." className="search-input"/>
       </div>
       {/* NEW: Filter Buttons */}
       <div className="filter-buttons">
         <button
           className={`filter-btn ${rowFilter === 'all' ? 'active' : ''}`}
           onClick={() => setRowFilter('all')}
         >
           All
         </button>
         {uniqueRows.map(row => (
           <button
             key={row}
             className={`filter-btn ${rowFilter === row ? 'active' : ''}`}
             onClick={() => setRowFilter(row)}
           >
             Row {row}
           </button>
         ))}
       </div>
     </div>
     <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} disabled={userRole !== 'admin'}>
       <SortableContext items={tasks.map(t => t.key)} strategy={verticalListSortingStrategy}>
         {filteredTasks.length > 0 ? (
           <ul className="task-list">
             {filteredTasks.map(task => (
               <SortableTaskItem
                 key={task.key}
                 task={task}
                 onTaskComplete={onTaskComplete}
                 onTaskRemove={onTaskRemove}
                 userRole={userRole}
               />
             ))}
           </ul>
         ) : (
           <p className="no-tasks">No pending check-ins found for the current filter.</p>
         )}
       </SortableContext>
     </DndContext>
   </div>
 );
}


export default TaskList;






