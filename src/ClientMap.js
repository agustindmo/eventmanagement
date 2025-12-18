import React from 'react';
import { DndContext, useDraggable, DragOverlay } from '@dnd-kit/core';
import './ClientMap.css';


// This is the URL for your floor plan image.
const MAP_BACKGROUND_URL = 'https://i.postimg.cc/Fz9G1thG/Whats-App-Image-2025-10-21-at-9-59-17-AM-1.jpg';


// A draggable "tag" for a client, placed on the map
const DraggableClientTag = ({ tag, isDragging, disableDrag, onTagClick }) => {
 const { attributes, listeners, setNodeRef } = useDraggable({
   id: tag.id,
   disabled: disableDrag
 });
 const style = {
   left: `${tag.x}px`,
   top: `${tag.y}px`,
   opacity: isDragging ? 0.5 : 1,
 };
 return (
   <div
     ref={setNodeRef}
     style={style}
     {...(disableDrag ? {} : listeners)}
     {...attributes}
     className={`client-tag ${tag.statusClass} ${disableDrag ? 'locked' : ''}`}
     onClick={() => onTagClick(tag)}
   >
     <span className="tag-booth">#{tag.boothNumber}</span>
  </div>
 );
};


// The main map component
function ClientMap({ clientTags, onTagMove, disableDrag = false, onTagClick = () => {} }) {
 const [activeTag, setActiveTag] = React.useState(null);


 const handleDragStart = (event) => {
   const tag = clientTags.find(t => t.id === event.active.id);
   setActiveTag(tag);
 };


 const handleDragEnd = (event) => {
   const { active, delta } = event;
   const tag = clientTags.find(t => t.id === active.id);
   if (tag) {
     const newX = tag.x + delta.x;
     const newY = tag.y + delta.y;
     onTagMove(tag.id, { x: newX, y: newY });
   }
   setActiveTag(null);
 };


 return (
   <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
     <div className="client-map-container">
       <div className="map-background" style={{ backgroundImage: `url(${MAP_BACKGROUND_URL})` }}>
         {clientTags.map(tag => (
           <DraggableClientTag key={tag.id} tag={tag} isDragging={activeTag?.id === tag.id} disableDrag={disableDrag} onTagClick={onTagClick} />
         ))}
       </div>
     </div>
     <DragOverlay dropAnimation={null}>
       {activeTag ?
         <div className={`client-tag is-overlay ${activeTag.statusClass}`}>
           <span className="tag-booth">#{activeTag.boothNumber}</span>
         </div>
       : null}
     </DragOverlay>
   </DndContext>
 );
}


export default ClientMap;






