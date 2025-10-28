import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import './SortableItem.css';


// This is a generic, reusable component for any draggable item in a list.
// It now uses an onDoubleClick handler to trigger an action.
function SortableItem({ item, onDoubleClick }) {
 const {
   attributes,
   listeners,
   setNodeRef,
   transform,
   transition,
   isDragging,
 } = useSortable({ id: item.id });


 const style = {
   transform: CSS.Transform.toString(transform),
   transition,
   opacity: isDragging ? 0.5 : 1,
 };


 return (
   // The onDoubleClick handler is now attached to the main list item.
   <li ref={setNodeRef} style={style} {...attributes} className="sortable-item" onDoubleClick={() => onDoubleClick(item)}>
     <div className="drag-handle" {...listeners}>::</div>
     <div className="item-info">
       <span className="item-name">{item.attendee}</span>
       {/* Only show position if it exists (for authorities) */}
       {item.position && <span className="item-position">{item.position}</span>}
     </div>
     {/* Show seat number only if the item is assigned to one */}
     {item.number && <span className="item-seat">{item.number}</span>}
   </li>
 );
}


export default SortableItem;






