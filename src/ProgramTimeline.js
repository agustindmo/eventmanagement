import React, { useState } from 'react';
import { Plus, ArrowUp, ArrowDown, Edit2, Trash2, CheckCircle2, Clock } from 'lucide-react';
import './ProgramTimeline.css';

function ProgramTimeline({ items, onAdd, onUpdate, onDelete, onMove }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ time: '', title: '', responsible: '', comments: '' });
  const [newDraft, setNewDraft] = useState({ time: '', title: '', responsible: '', comments: '' });
  const [showNew, setShowNew] = useState(false);

  const startEdit = (item) => {
    setEditingId(item.id);
    setDraft({
      time: item.startTime || '',
      title: item.topic || '',
      responsible: item.responsible || item.lead || '',
      comments: item.comments || item.description || '',
    });
  };

  const saveEdit = (id) => {
    onUpdate(id, {
      startTime: draft.time,
      topic: draft.title,
      responsible: draft.responsible,
      comments: draft.comments,
      description: draft.comments,
    });
    setEditingId(null);
  };

  const saveNew = () => {
    if (!newDraft.title) return;
    onAdd({
      startTime: newDraft.time,
      topic: newDraft.title,
      responsible: newDraft.responsible,
      comments: newDraft.comments,
      description: newDraft.comments,
    });
    setShowNew(false);
    setNewDraft({ time: '', title: '', responsible: '', comments: '' });
  };

  return (
    <div className="timeline-container">
      <div className="timeline-header">
        <div>
          <h2>Minuto a Minuto</h2>
          <p className="timeline-subtitle">Actividades con hora, responsable y comentarios.</p>
        </div>
        <button className="btn-primary-add" onClick={() => setShowNew(true)}>
          <Plus size={18} /> Agregar Actividad
        </button>
      </div>

      {showNew && (
        <div className="timeline-card new-card fade-in">
          <div className="card-header-row">
            <h3>Nueva Actividad</h3>
            <button className="btn-icon-close" onClick={() => setShowNew(false)}>✕</button>
          </div>
          <div className="edit-grid">
            <label>Hora</label>
            <input type="time" value={newDraft.time} onChange={e => setNewDraft({ ...newDraft, time: e.target.value })} />
            <label>Título</label>
            <input value={newDraft.title} onChange={e => setNewDraft({ ...newDraft, title: e.target.value })} />
            <label>Persona a cargo</label>
            <input value={newDraft.responsible} onChange={e => setNewDraft({ ...newDraft, responsible: e.target.value })} />
            <label>Comentarios</label>
            <textarea value={newDraft.comments} onChange={e => setNewDraft({ ...newDraft, comments: e.target.value })} />
          </div>
          <div className="card-actions-right">
            <button className="btn-primary-sm" onClick={saveNew}>Guardar actividad</button>
          </div>
        </div>
      )}

      <div className="vertical-timeline-wrapper">
        {items.length === 0 ? (
          <div className="empty-state-timeline">
            <p>No hay actividades programadas.</p>
          </div>
        ) : (
          items.map((item, index) => (
            <div key={item.id} className="timeline-node">
              <div className="time-marker">
                <span className="time-text">{item.startTime || '--:--'}</span>
                <div className="line-connector"></div>
              </div>

              <div className={`timeline-content ${editingId === item.id ? 'editing-mode' : ''}`}>
                {editingId === item.id ? (
                  <div className="edit-mode-wrapper">
                    <div className="edit-grid">
                      <label>Hora</label>
                      <input type="time" value={draft.time} onChange={e => setDraft({ ...draft, time: e.target.value })} />
                      <label>Título</label>
                      <input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
                      <label>Persona a cargo</label>
                      <input value={draft.responsible} onChange={e => setDraft({ ...draft, responsible: e.target.value })} />
                      <label>Comentarios</label>
                      <textarea value={draft.comments} onChange={e => setDraft({ ...draft, comments: e.target.value })} />
                    </div>
                    <div className="edit-actions">
                      <button className="btn-cancel" onClick={() => setEditingId(null)}>Cancelar</button>
                      <button className="btn-save" onClick={() => saveEdit(item.id)}><CheckCircle2 size={16}/> Guardar</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="content-header">
                      <h3 className="item-title">{item.topic || 'Sin título'}</h3>
                      <div className="item-actions">
                        <button onClick={() => onMove(item.id, 'left')} title="Subir" disabled={index === 0}><ArrowUp size={16}/></button>
                        <button onClick={() => onMove(item.id, 'right')} title="Bajar" disabled={index === items.length - 1}><ArrowDown size={16}/></button>
                        <button onClick={() => startEdit(item)} title="Editar"><Edit2 size={16}/></button>
                        <button className="btn-danger-icon" onClick={() => onDelete(item.id)} title="Eliminar"><Trash2 size={16}/></button>
                      </div>
                    </div>
                    <div className="content-meta">
                      {item.responsible && <span className="meta-tag"><Clock size={12}/> {item.responsible}</span>}
                      {item.comments && <p className="meta-desc">{item.comments}</p>}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ProgramTimeline;
