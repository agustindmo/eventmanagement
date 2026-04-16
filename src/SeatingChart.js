import React, { useState } from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import UnassignedReservations from './UnassignedReservations';
import { 
  Armchair, 
  Users, 
  UserCheck, 
  ClipboardList, 
  ArrowLeftRight, 
  X, 
  Check, 
  User, 
  Star,
  Maximize
} from 'lucide-react';
import './SeatingChart.css';

// --- Single Seat Component ---
function Seat({ seat, onClick, isSwapCandidate, isFirstSwapSeat }) {
  const { isOver, setNodeRef: droppableRef } = useDroppable({ id: seat.id, disabled: false });
  const { attributes, listeners, setNodeRef: draggableRef, isDragging } = useDraggable({ 
    id: seat.id, 
    disabled: seat.status !== 'reserved' && seat.status !== 'taken' 
  });
  
  const setNodeRef = (seat.status === 'reserved' || seat.status === 'taken') ? draggableRef : droppableRef;
  
  // Safe display logic
  const displayContent = isNaN(seat.number) ? String(seat.number).substring(1) : seat.number;

  return (
    <div
      ref={setNodeRef}
      className={`seat seat-${seat.status} ${isFirstSwapSeat ? 'seat-swapping' : ''} ${isOver ? 'seat-hover' : ''} ${isSwapCandidate ? 'seat-candidate' : ''}`}
      onClick={() => onClick(seat)}
      title={seat.attendee ? `${seat.attendee}` : `Asiento ${seat.number}`}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      {...(seat.status !== 'available' ? listeners : {})}
      {...(seat.status !== 'available' ? attributes : {})}
    >
      <span className="seat-num">{displayContent}</span>
      {seat.isAuthority && <div className="authority-indicator" title="Autoridad"><Star size={10} fill="gold" stroke="none"/></div>}
    </div>
  );
}

// --- Main Component ---
function SeatingChart({ seats, unassigned, tasks, onSeatUpdate, onMoveReservation, onSwapSeats, onAddUnassigned, onUpdateUnassigned, onDeleteUnassigned, onSwitchView }) {
  const [seatToEdit, setSeatToEdit] = useState(null);
  const [attendeeName, setAttendeeName] = useState('');
  const [isAuthority, setIsAuthority] = useState(false);
  const [position, setPosition] = useState('');
  const [isSwapMode, setIsSwapMode] = useState(false);
  const [firstSeatToSwap, setFirstSeatToSwap] = useState(null);

  // Counts
  const takenCount = seats.filter(s => s.status === 'taken').length;
  const reservedCount = seats.filter(s => s.status === 'reserved').length;
  const authoritiesCount = seats.filter(s => s.isAuthority).length;

  // Handlers
  const closeModal = () => {
    setSeatToEdit(null);
    setAttendeeName('');
    setIsAuthority(false);
    setPosition('');
  };

  const handleSeatClick = (seat) => {
    if (isSwapMode) {
      if (seat.status === 'taken' || seat.status === 'reserved') {
        if (!firstSeatToSwap) {
          setFirstSeatToSwap(seat);
        } else if (firstSeatToSwap.id === seat.id) {
          setFirstSeatToSwap(null);
        } else {
          onSwapSeats(firstSeatToSwap.id, seat.id);
          setIsSwapMode(false);
          setFirstSeatToSwap(null);
        }
      }
    } else {
      setSeatToEdit(seat);
      setAttendeeName(seat.attendee || '');
      setIsAuthority(seat.isAuthority || false);
      setPosition(seat.position || '');
    }
  };

  const cancelSwap = () => { setIsSwapMode(false); setFirstSeatToSwap(null); };

  const createPayload = (status) => {
    const payload = { status, attendee: attendeeName, isAuthority, position: isAuthority ? position : null };
    return payload;
  };

  const handleConfirmSeat = (e) => { e.preventDefault(); if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload('taken')); closeModal(); };
  const handleReserve = () => { if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload('reserved')); closeModal(); };
  const handleUpdateDetails = () => { if (!attendeeName) return; onSeatUpdate(seatToEdit.id, createPayload(seatToEdit.status)); closeModal(); };
  const handleRemove = () => { onSeatUpdate(seatToEdit.id, { status: 'available', attendee: null, isAuthority: false, position: null }); closeModal(); };

  // Organize Grid
  const seatsByRow = seats.reduce((acc, seat) => {
    let rowLabel = seat.row ? String(seat.row) : String(seat.number).charAt(0);
    if (!acc[rowLabel]) acc[rowLabel] = [];
    acc[rowLabel].push(seat);
    return acc;
  }, {});

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onMoveReservation(active.id, over.id);
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="seating-layout">
        
        {/* Left Sidebar: Unassigned List */}
        <div className="side-panel">
            <UnassignedReservations
                unassigned={unassigned}
                onAddUnassigned={onAddUnassigned}
                onUpdateUnassigned={onUpdateUnassigned}
                onDeleteUnassigned={onDeleteUnassigned}
            />
        </div>

        {/* Main Chart Area */}
        <div className="chart-area">
          <header className="chart-header">
            <div>
                <h1>Mapa de asientos</h1>
                <p>Gestión de ubicaciones y asistentes</p>
            </div>
            
            <div className="toolbar">
                <div className="toolbar-group">
                    <button className="tool-btn" onClick={() => onSwitchView('reserved')} title="Ver Reservados">
                        <Users size={18}/> <span>{reservedCount}</span>
                    </button>
                    <button className="tool-btn" onClick={() => onSwitchView('list')} title="Ver Asistentes">
                        <UserCheck size={18}/> <span>{takenCount}</span>
                    </button>
                    <button className="tool-btn" onClick={() => onSwitchView('authorities')} title="Ver Autoridades">
                        <Star size={18}/> <span>{authoritiesCount}</span>
                    </button>
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-group">
                    <button className={`tool-btn ${isSwapMode ? 'active-mode' : ''}`} onClick={() => setIsSwapMode(!isSwapMode)} title="Intercambiar asientos">
                        <ArrowLeftRight size={18}/> {isSwapMode ? 'Cancelar' : 'Swap'}
                    </button>
                    <button className="tool-btn" onClick={() => onSwitchView('task')} title="Tareas">
                        <ClipboardList size={18}/> <span>{tasks.length}</span>
                    </button>
                </div>
            </div>
          </header>

          {isSwapMode && (
            <div className="swap-banner">
              <ArrowLeftRight size={16}/>
              {firstSeatToSwap 
                ? `Seleccione el segundo asiento para intercambiar con ${firstSeatToSwap.number}` 
                : 'Modo intercambio: seleccione el primer asiento ocupado'}
            </div>
          )}

          <div className="stage-container">
              <div className="stage-curve">ESCENARIO PRINCIPAL</div>
          </div>

          <div className="grid-viewport">
            <div className="seating-grid">
                {Object.entries(seatsByRow).map(([row, seatsInRow]) => (
                <div className="grid-row" key={row}>
                    <div className="row-marker left">{row}</div>
                    <div className="seats-track">
                        {seatsInRow.map((seat) => (
                        <Seat
                            key={seat.id}
                            seat={seat}
                            onClick={handleSeatClick}
                            isSwapCandidate={isSwapMode && (seat.status === 'taken' || seat.status === 'reserved')}
                            isFirstSwapSeat={firstSeatToSwap && firstSeatToSwap.id === seat.id}
                        />
                        ))}
                    </div>
                    <div className="row-marker right">{row}</div>
                </div>
                ))}
            </div>
          </div>

          <div className="floating-legend">
            <div className="legend-pill"><span className="dot available"></span>Libre</div>
            <div className="legend-pill"><span className="dot reserved"></span>Reservado</div>
            <div className="legend-pill"><span className="dot taken"></span>Ocupado</div>
            <div className="legend-pill"><span className="dot authority"></span>VIP</div>
          </div>
        </div>

        {/* Edit Modal */}
        {seatToEdit && (
            <div className="modal-overlay">
              <div className="modal-content seat-modal">
                <div className="modal-header-simple">
                    <h3>Asiento {seatToEdit.number}</h3>
                    <button onClick={closeModal}><X size={20}/></button>
                </div>
                
                <form className="seat-form">
                  <div className="form-group">
                      <label><User size={14}/> Nombre del Asistente</label>
                      <input 
                        type="text" 
                        value={attendeeName} 
                        onChange={(e) => setAttendeeName(e.target.value)} 
                        placeholder="Nombre completo..." 
                        autoFocus 
                      />
                  </div>
                  
                  <div className="form-group-row">
                      <label className="checkbox-card">
                          <input type="checkbox" checked={isAuthority} onChange={(e) => setIsAuthority(e.target.checked)} />
                          <div className="chk-content">
                              <span className="chk-title">Es Autoridad / VIP</span>
                          </div>
                      </label>
                  </div>

                  {isAuthority && (
                    <div className="form-group fade-in">
                        <label>Cargo / Posición</label>
                        <input value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Ej. Gerente General" />
                    </div>
                  )}

                  <div className="modal-actions-col">
                    {seatToEdit.status === 'available' && (
                        <div className="btn-group">
                            <button type="button" className="btn-secondary" onClick={handleReserve}>Reservar</button>
                            <button type="button" className="btn-primary" onClick={handleConfirmSeat}>Confirmar</button>
                        </div>
                    )}
                    {(seatToEdit.status === 'reserved' || seatToEdit.status === 'taken') && (
                        <>
                            <div className="btn-group">
                                <button type="button" className="btn-primary" onClick={handleUpdateDetails}>Actualizar Datos</button>
                                {seatToEdit.status === 'reserved' && (
                                    <button type="button" className="btn-success" onClick={handleConfirmSeat}><Check size={16}/> Confirmar</button>
                                )}
                            </div>
                            <button type="button" className="btn-text-danger" onClick={handleRemove}>Liberar Asiento</button>
                        </>
                    )}
                  </div>
                </form>
              </div>
            </div>
        )}

      </div>
    </DndContext>
  );
}

export default SeatingChart;
