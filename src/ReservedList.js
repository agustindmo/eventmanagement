import React, { useState } from 'react';
import { ArrowLeft, Search, CheckSquare, Square } from 'lucide-react';
import './ReservedList.css';

function ReservedList({ reserved, tasks, onSwitchView, onTaskCreate }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReserved = reserved.filter(person =>
    person.attendee.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const pendingTaskSeatIds = new Set(tasks.map(task => task.seatId));

  return (
    <div className="list-view-container">
      <div className="list-header">
        <button className="back-btn" onClick={onSwitchView}><ArrowLeft size={20}/></button>
        <div>
            <h1>Lista de Reservas</h1>
            <p className="subtitle">{reserved.length} Asientos reservados</p>
        </div>
      </div>

      <div className="search-bar">
        <Search size={18}/>
        <input 
            type="search" 
            placeholder="Buscar asistente..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
        />
      </div>

      <div className="list-content">
        {filteredReserved.length > 0 ? (
          <ul className="reserved-list">
            {filteredReserved.map(person => (
              <li key={person.id} className="reserved-item">
                <div className="res-info">
                    <span className="res-name">{person.attendee}</span>
                    <span className="res-seat-label">Asiento {person.number}</span>
                </div>
                
                <button 
                    className={`task-toggle ${pendingTaskSeatIds.has(person.id) ? 'pending' : ''}`}
                    onClick={() => !pendingTaskSeatIds.has(person.id) && onTaskCreate(person)}
                    title={pendingTaskSeatIds.has(person.id) ? "Tarea Pendiente" : "Crear Tarea"}
                    disabled={pendingTaskSeatIds.has(person.id)}
                >
                    {pendingTaskSeatIds.has(person.id) ? <CheckSquare size={20}/> : <Square size={20}/>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">No se encontraron reservas.</div>
        )}
      </div>
    </div>
  );
}

export default ReservedList;