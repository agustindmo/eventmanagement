import React from 'react';
import './BoothMap.css';


// This is the URL for your floor plan image.
const MAP_BACKGROUND_URL = 'https://i.postimg.cc/Fz9G1thG/Whats-App-Image-2025-10-21-at-9-59-17-AM-1.jpg';


// This component now renders the new two-column layout
function BoothMap({ booths, onBoothSelect }) {
 return (
   <div className="booth-map-layout">
     {/* Left Column: The Static Map Image */}
     <div className="map-image-container">
       <img src={MAP_BACKGROUND_URL} alt="Event Floor Plan" className="map-image" />
     </div>


     {/* Right Column: The Interactive Booth List */}
     <div className="booth-list-container">
       <h3>All Booths ({booths.length})</h3>
       <div className="booth-list-items">
         {booths.map(booth => {
           const statusClass = `status-${(booth.status || 'Available').toLowerCase()}`;
           return (
             <div
               key={booth.numero}
               className={`booth-list-item ${statusClass}`}
               onClick={() => onBoothSelect(booth)}
             >
               <div className="item-header">
                 <span className="item-number">Booth #{booth.numero}</span>
                 <span className="item-size">{booth.tamano}</span>
               </div>
               <div className="item-status">
                 {booth.status || 'Available'}
               </div>
               {booth.clientInfo && (
                 <div className="item-client">
                   {booth.clientInfo.clientName}
                 </div>
               )}
             </div>
           );
         })}
       </div>
     </div>
   </div>
 );
}


export default BoothMap;






