import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import SortableItem from './SortableItem';
import { 
  UserPlus, Search, X, Star, Save, Trash2, MoreVertical, User
} from 'lucide-react';
import './UnassignedReservations.css';

function UnassignedReservations({ unassigned, onAddUnassigned, onUpdateUnassigned, onDeleteUnassigned }) {
  const { isOver, setNodeRef } = useDroppable({ id: 'unassigned-area' });
  
  // Add Form State
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [isAuthorityNew, setIsAuthorityNew] = useState(false);
  const [positionNew, setPositionNew] = useState('');
  
  // Search & Edit State
  const [searchTerm, setSearchTerm] = useState('');
  const [personToEdit, setPersonToEdit] = useState(null);
  const [editedName, setEditedName] = useState('');
  const [isAuthorityEdit, setIsAuthorityEdit] = useState(false);
  const [positionEdit, setPositionEdit] = useState('');

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (newName.trim()) {
      onAddUnassigned({
        name: newName.trim(),
        isAuthority: isAuthorityNew,
        position: isAuthorityNew ? positionNew.trim() : null,
      });
      setNewName('');
      setPositionNew('');
      setIsAuthorityNew(false);
      setIsAdding(false);
    }
  };

  const openEditModal = (person) => {
    setPersonToEdit(person);
    setEditedName(person.name);
    setIsAuthorityEdit(person.isAuthority || false);
    setPositionEdit(person.position || '');
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    onUpdateUnassigned(personToEdit.id, {
      name: editedName,
      isAuthority: isAuthorityEdit,
      position: isAuthorityEdit ? positionEdit : null,
    });
    setPersonToEdit(null);
  };

  const handleDelete = () => {
    if(window.confirm("¿Eliminar de la lista?")) {
        onDeleteUnassigned(personToEdit.id);
        setPersonToEdit(null);
    }
  };

  const filteredList = unassigned.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`unassigned-container ${isOver ? 'drag-over' : ''}`} ref={setNodeRef}>
      
      {/* Header & Search */}
      <div className="panel-header">
          <h3>Sin Asignar <span className="count-badge">{unassigned.length}</span></h3>
          <div className="search-row">
              <Search size={16} className="search-icon"/>
              <input 
                type="text" 
                placeholder="Buscar..." 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
              />
              <button className={`add-toggle ${isAdding ? 'active' : ''}`} onClick={() => setIsAdding(!isAdding)} title="Agregar Persona">
                  <UserPlus size={18}/>
              </button>
          </div>
      </div>

      {/* Quick Add Form */}
      {isAdding && (
          <form onSubmit={handleAddSubmit} className="quick-add-form fade-in">
              <input 
                autoFocus
                placeholder="Nombre completo" 
                value={newName} 
                onChange={(e) => setNewName(e.target.value)} 
                required 
              />
              <div className="options-row">
                  <label className={`chk-pill ${isAuthorityNew ? 'active' : ''}`}>
                      <input type="checkbox" checked={isAuthorityNew} onChange={e => setIsAuthorityNew(e.target.checked)}/>
                      <Star size={12}/> VIP
                  </label>
                  {isAuthorityNew && (
                      <input 
                        className="pos-input"
                        placeholder="Cargo"
                        value={positionNew} 
                        onChange={(e) => setPositionNew(e.target.value)} 
                      />
                  )}
              </div>
              <button type="submit" className="btn-submit-small">Agregar</button>
          </form>
      )}

      {/* List */}
      <div className="unassigned-list-wrapper">
          <SortableContext items={filteredList.map(u => u.id)} strategy={verticalListSortingStrategy}>
            {filteredList.map((item) => (
              <div key={item.id} className="list-item-wrapper" onClick={() => openEditModal(item)}>
                  <SortableItem id={item.id}>
                      <div className="card-content">
                          <div className="avatar-circle">
                              {item.isAuthority ? <Star size={12} fill="white"/> : <User size={12}/>}
                          </div>
                          <div className="info">
                              <span className="name">{item.name}</span>
                              {item.isAuthority && <span className="role">{item.position}</span>}
                          </div>
                          <MoreVertical size={14} className="more-icon"/>
                      </div>
                  </SortableItem>
              </div>
            ))}
            {filteredList.length === 0 && <p className="empty-msg">Lista vacía</p>}
          </SortableContext>
      </div>

      {/* Edit Modal */}
      {personToEdit && (
        <div className="modal-overlay">
          <div className="modal-content mini-modal">
            <div className="modal-header-simple">
                <h4>Editar Persona</h4>
                <button onClick={() => setPersonToEdit(null)}><X size={18}/></button>
            </div>
            <form onSubmit={handleUpdate} className="mini-form">
                <div className="form-group">
                    <label>Nombre</label>
                    <input value={editedName} onChange={e => setEditedName(e.target.value)} required />
                </div>
                <div className="form-group">
                    <label className="checkbox-row">
                        <input type="checkbox" checked={isAuthorityEdit} onChange={e => setIsAuthorityEdit(e.target.checked)}/>
                        Es Autoridad / VIP
                    </label>
                </div>
                {isAuthorityEdit && (
                    <div className="form-group">
                        <label>Cargo</label>
                        <input value={positionEdit} onChange={e => setPositionEdit(e.target.value)} />
                    </div>
                )}
                <div className="modal-actions">
                    <button type="button" className="btn-icon-danger" onClick={handleDelete}><Trash2 size={18}/></button>
                    <button type="submit" className="btn-primary">Guardar</button>
                </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UnassignedReservations;