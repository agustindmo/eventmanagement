import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import './AuthoritiesList.css';

// A separate component for each draggable list item
function SortableAuthorityItem({ authority }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging, // This detects if the item is currently being dragged
  } = useSortable({ id: authority.id });

  // Apply styles for dragging animation and visual feedback
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1, // Make the item semi-transparent while dragging
  };

  return (
    <li ref={setNodeRef} style={style} {...attributes} className="authority-item">
      <div className="drag-handle" {...listeners}>::</div>
      <div className="authority-info">
        <span className="authority-name">{authority.attendee}</span>
        <span className="authority-position">{authority.position}</span>
      </div>
      <span className="authority-seat">{authority.number}</span>
    </li>
  );
}

// The main list component
function AuthoritiesList({ authorities, onSwitchView, onReorder }) {
  // Set up sensors to detect user input (mouse clicks, keyboard)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // This function is called when a user finishes dragging an item
  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = authorities.findIndex((auth) => auth.id === active.id);
      const newIndex = authorities.findIndex((auth) => auth.id === over.id);
      // Call the onReorder function from App.js with the newly sorted array
      onReorder(arrayMove(authorities, oldIndex, newIndex));
    }
  };

  return (
    <div className="attendee-list-container">
      <div className="header-controls">
        <h1>Authorities List ({authorities.length})</h1>
        <button className="view-chart-btn" onClick={onSwitchView}>
          Back to Seating Chart
        </button>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={authorities.map(auth => auth.id)} // Provide a list of unique IDs
          strategy={verticalListSortingStrategy}
        >
          <ul className="authority-list">
            {authorities.map((auth) => (
              <SortableAuthorityItem key={auth.id} authority={auth} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}

export default AuthoritiesList;



