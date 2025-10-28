import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import SortableItem from './SortableItem';
import './UnassignedReservations.css';


function UnassignedReservations({ unassigned, onAddUnassigned, onUpdateUnassigned, onDeleteUnassigned }) {
 const { isOver, setNodeRef } = useDroppable({
   id: 'unassigned-area',
 });
  // State for the "add new" form
 const [newName, setNewName] = useState('');
 const [isAuthorityNew, setIsAuthorityNew] = useState(false);
 const [positionNew, setPositionNew] = useState('');
 const [searchTerm, setSearchTerm] = useState(''); // State for the search input


 // State for the "edit" modal
 const [personToEdit, setPersonToEdit] = useState(null);
 const [editedName, setEditedName] = useState('');
 const [isAuthorityEdit, setIsAuthorityEdit] = useState(false);
 const [positionEdit, setPositionEdit] = useState('');
 const [showConfirmDelete, setShowConfirmDelete] = useState(false);


 const handleAddSubmit = (e) => {
   e.preventDefault();
   if (newName.trim()) {
     onAddUnassigned({
       name: newName.trim(),
       isAuthority: isAuthorityNew,
       position: isAuthorityNew ? positionNew.trim() : null,
     });
     // Reset form fields
     setNewName('');
     setIsAuthorityNew(false);
     setPositionNew('');
   }
 };


 // This function is triggered by a double-click on a list item
 const handleEditDoubleClick = (person) => {
   setPersonToEdit(person);
   setEditedName(person.attendee);
   setIsAuthorityEdit(person.isAuthority || false);
   setPositionEdit(person.position || '');
   setShowConfirmDelete(false); // Reset delete confirmation on open
 };


 const closeEditModal = () => {
   setPersonToEdit(null);
 };


 const handleUpdateSubmit = (e) => {
   e.preventDefault();
   onUpdateUnassigned(personToEdit.fbKey, {
     attendee: editedName.trim(),
     isAuthority: isAuthorityEdit,
     position: isAuthorityEdit ? positionEdit.trim() : null,
   });
   closeEditModal();
 };


 const handleDelete = () => {
   onDeleteUnassigned(personToEdit.fbKey);
   closeEditModal();
 };


 // Filter the list based on the search term
 const filteredUnassigned = unassigned.filter(person =>
   person.attendee.toLowerCase().includes(searchTerm.toLowerCase())
 );


 return (
   <div className="unassigned-container">
     <h3>Unassigned ({unassigned.length})</h3>
    
     {/* Search Bar */}
     <div className="search-bar-container">
       <input
         type="search"
         value={searchTerm}
         onChange={(e) => setSearchTerm(e.target.value)}
         placeholder="Search attendees..."
         className="search-input"
       />
     </div>
    
     <div ref={setNodeRef} className={`unassigned-list ${isOver ? 'is-over' : ''}`}>
       <SortableContext items={filteredUnassigned.map(u => u.id)} strategy={verticalListSortingStrategy}>
         {filteredUnassigned.map(person => (
           <SortableItem key={person.id} item={person} onDoubleClick={handleEditDoubleClick} />
         ))}
       </SortableContext>
     </div>
    
     <form onSubmit={handleAddSubmit} className="add-unassigned-form">
       <input
         type="text"
         value={newName}
         onChange={(e) => setNewName(e.target.value)}
         placeholder="Add new attendee..."
         required
       />
       <div className="authority-checkbox-unassigned">
         <input
           type="checkbox"
           id="authority-check-unassigned"
           checked={isAuthorityNew}
           onChange={(e) => setIsAuthorityNew(e.target.checked)}
         />
         <label htmlFor="authority-check-unassigned">Authority</label>
       </div>
       {isAuthorityNew && (
         <input
           type="text"
           value={positionNew}
           onChange={(e) => setPositionNew(e.target.value)}
           placeholder="Position..."
           required
         />
       )}
       <button type="submit">Add</button>
     </form>


     {/* Edit Modal for Unassigned Attendees */}
     {personToEdit && (
       <div className="modal-overlay">
         <div className="modal-content">
           <h2>Edit Attendee</h2>
           <form onSubmit={handleUpdateSubmit}>
             <input type="text" className="attendee-input" value={editedName} onChange={(e) => setEditedName(e.target.value)} required />
             <div className="authority-checkbox">
               <input type="checkbox" id="authority-check-edit" checked={isAuthorityEdit} onChange={(e) => setIsAuthorityEdit(e.target.checked)} />
               <label htmlFor="authority-check-edit">Authority</label>
             </div>
             {isAuthorityEdit && (
               <input type="text" className="attendee-input" placeholder="Enter position" value={positionEdit} onChange={(e) => setPositionEdit(e.target.value)} required />
             )}
            
             <div className="modal-buttons">
               {showConfirmDelete ? (
                 <div className="confirm-delete">
                   <p>Are you sure?</p>
                   <button type="button" className="btn-remove" onClick={handleDelete}>Yes, Delete</button>
                   <button type="button" className="btn-cancel" onClick={() => setShowConfirmDelete(false)}>Cancel</button>
                 </div>
               ) : (
                 <>
                   <button type="submit" className="btn-assign">Update</button>
                   <button type="button" className="btn-remove" onClick={() => setShowConfirmDelete(true)}>Delete</button>
                   <button type="button" className="btn-cancel" onClick={closeEditModal}>Close</button>
                 </>
               )}
             </div>
           </form>
         </div>
       </div>
     )}
   </div>
 );
}


export default UnassignedReservations;






