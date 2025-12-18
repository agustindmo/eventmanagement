import React from 'react';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowLeft, Star } from 'lucide-react';
import './AuthoritiesList.css';

function SortableAuthorityItem({ authority }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: authority.id });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 100 : 1,
  };

  return (
    <li ref={setNodeRef} style={style} className="auth-item">
      <div className="drag-handle" {...attributes} {...listeners}>
        <GripVertical size={18} />
      </div>
      <div className="auth-info">
        <span className="auth-name">{authority.attendee}</span>
        <span className="auth-role">{authority.position || 'Autoridad'}</span>
      </div>
      <div className="auth-seat-badge">{authority.number}</div>
    </li>
  );
}

function AuthoritiesList({ authorities, onReorder, onSwitchView }) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = authorities.findIndex((auth) => auth.id === active.id);
      const newIndex = authorities.findIndex((auth) => auth.id === over.id);
      onReorder(arrayMove(authorities, oldIndex, newIndex));
    }
  };

  return (
    <div className="list-view-container">
      <div className="list-header">
        <button className="back-btn" onClick={onSwitchView}><ArrowLeft size={20}/></button>
        <div>
            <h1>Orden de Precedencia</h1>
            <p className="subtitle">{authorities.length} Autoridades asignadas</p>
        </div>
      </div>
      
      <div className="list-content">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={authorities.map(auth => auth.id)} strategy={verticalListSortingStrategy}>
            <ul className="auth-list">
                {authorities.map((auth) => (
                <SortableAuthorityItem key={auth.id} authority={auth} />
                ))}
            </ul>
            </SortableContext>
        </DndContext>
        {authorities.length === 0 && <div className="empty-state">No hay autoridades asignadas.</div>}
      </div>
    </div>
  );
}

export default AuthoritiesList;