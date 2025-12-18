import React, { useState } from 'react';
import './ProgramTimeline.css';

function ProgramCard({ item, index, onUpdate, onDelete, onMove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  const save = () => {
    onUpdate(item.id, draft);
    setEditing(false);
  };

  return (
    <div className="program-card">
      <div className="program-card-top">
        <span className="program-order">#{index + 1}</span>
        <div className="program-actions">
          <button className="icon-btn" onClick={() => onMove(item.id, 'left')} disabled={index === 0}>⟵</button>
          <button className="icon-btn" onClick={() => onMove(item.id, 'right')}>⟶</button>
          <button className="icon-btn danger" onClick={() => onDelete(item.id)}>✕</button>
        </div>
      </div>

      {editing ? (
        <div className="program-fields">
          <input
            placeholder="Ej. Discurso de apertura"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <input
            placeholder="00:00"
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
          <textarea
            placeholder="Detalle / quién participa"
            value={draft.detail || ''}
            onChange={(e) => setDraft({ ...draft, detail: e.target.value })}
          />
          <div className="program-inline-actions">
            <button className="pill-btn ghost" onClick={() => { setDraft(item); setEditing(false); }}>Cancelar</button>
            <button className="pill-btn primary" onClick={save}>Guardar</button>
          </div>
        </div>
      ) : (
        <>
          <div className="program-title">{item.title}</div>
          <div className="program-time">{item.time}</div>
          {item.detail && <div className="program-detail">{item.detail}</div>}
          <button className="pill-btn ghost" onClick={() => setEditing(true)}>Editar</button>
        </>
      )}
    </div>
  );
}

function ProgramTimeline({ items, onAdd, onUpdate, onDelete, onMove }) {
  const [draft, setDraft] = useState({ title: '', time: '', detail: '' });

  const handleAdd = () => {
    if (!draft.title) return;
    onAdd(draft);
    setDraft({ title: '', time: '', detail: '' });
  };

  return (
    <div className="program-timeline">
      <div className="program-header">
        <div>
          <h2>Programa minuto a minuto</h2>
          <p>Tarjetas horizontales con lo siguiente en agenda.</p>
        </div>
        <div className="program-add">
          <input
            placeholder="Título"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <input
            placeholder="Hora (ej. 09:30)"
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
          <input
            placeholder="Detalle breve"
            value={draft.detail}
            onChange={(e) => setDraft({ ...draft, detail: e.target.value })}
          />
          <button className="pill-btn primary" onClick={handleAdd}>Agregar</button>
        </div>
      </div>

      <div className="program-rail">
        {items.length === 0 && (
          <div className="program-empty">Agrega el primer bloque del programa para verlos aquí.</div>
        )}
        {items.map((item, i) => (
          <ProgramCard
            key={item.id}
            item={item}
            index={i}
            onUpdate={onUpdate}
            onDelete={onDelete}
            onMove={onMove}
          />
        ))}
      </div>
    </div>
  );
}

export default ProgramTimeline;
