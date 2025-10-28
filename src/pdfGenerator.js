// This utility function creates a new browser window with a printable HTML document.
// For a true PDF, a library like jsPDF would be needed, but this provides a simple, printable receipt.


export function generateReservationPDF(booth) {
 const { numero, tamano, clientInfo } = booth;
 const termsAndConditionsUrl = 'https://docs.google.com/document/d/1QambSKQ8Y1oaJVrYYaldMt_hPREDYFer/edit?usp=sharing&ouid=118167886459879590073&rtpof=true&sd=true';


 const content = `
   <!DOCTYPE html>
   <html>
   <head>
     <title>Reservation Confirmation - Booth #${numero}</title>
     <style>
       /* --- UPDATED COMPACT STYLES --- */
       body {
         font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
         margin: 0;
         color: #333;
         font-size: 10pt; /* Reduced base font size */
       }
       .container {
         width: 210mm; /* A4 width */
         height: 297mm; /* A4 height */
         padding: 20mm;
         box-sizing: border-box;
       }
       h1 {
         text-align: center;
         font-size: 18pt;
         margin-bottom: 15px;
       }
       h2 {
         text-align: center;
         border-bottom: 1px solid #eee;
         padding-bottom: 8px;
         margin-top: 20px;
         font-size: 14pt;
       }
       table {
         width: 100%;
         border-collapse: collapse;
         margin-top: 15px;
       }
       th, td {
         border: 1px solid #ddd;
         padding: 8px; /* Reduced padding */
         text-align: left;
       }
       th {
         background-color: #f2f2f2;
         width: 30%;
       }
      
       .acceptance-section {
         margin-top: 25px;
         font-size: 0.8rem;
         text-align: center;
         padding: 10px;
         background-color: #f8f9fa;
         border: 1px solid #dee2e6;
         border-radius: 8px;
       }
       .acceptance-section a {
         color: #007bff;
         font-weight: bold;
       }
       .signature-block {
         margin-top: 60px; /* Reduced margin */
         width: 250px;
       }
       .signature-line {
         border-top: 1px solid #333;
         padding-top: 8px;
       }
       .footer {
         text-align: center;
         margin-top: 30px;
         font-style: italic;
         font-size: 8pt;
         color: #777;
       }
       @media print {
         body {
           font-size: 9pt; /* Further reduce font size for printing */
         }
       }
     </style>
   </head>
   <body>
     <div class="container">
       <h1>Reservation Confirmation</h1>
      
       <h2>Booth Details</h2>
       <table>
         <tr><th>Booth Number</th><td>${numero}</td></tr>
         <tr><th>Booth Size</th><td>${tamano}</td></tr>
       </table>


       <h2>Client Information</h2>
       <table>
         <tr><th>Client Name</th><td>${clientInfo.clientName}</td></tr>
         <tr><th>Client ID</th><td>${clientInfo.clientId}</td></tr>
         <tr><th>Phone Number</th><td>${clientInfo.clientPhone}</td></tr>
         <tr><th>Email</th><td>${clientInfo.clientEmail}</td></tr>
         ${clientInfo.vendorId ? `<tr><th>Vendor ID</th><td>${clientInfo.vendorId}</td></tr>` : ''}
       </table>


       <h2>Payment Details</h2>
       <table>
         <tr><th>Price</th><td>$${parseFloat(clientInfo.price).toFixed(2)}</td></tr>
         <tr><th>Payment Type</th><td>${clientInfo.paymentType === 'full' ? 'Full Payment' : 'Installments'}</td></tr>
         <tr>
           <th>Payment Date(s)</th>
           <td>${clientInfo.paymentDates.join('<br>')}</td>
         </tr>
       </table>


       <div class="acceptance-section">
         The client knows and accepts the <a href="${termsAndConditionsUrl}" target="_blank">Terms and Conditions</a> of this agreement.
       </div>


       <div class="signature-block">
         <div class="signature-line">
           <strong>Signature</strong><br>
           ${clientInfo.clientName}<br>
           ID: ${clientInfo.clientId}
         </div>
       </div>


       <div class="footer">
         This document confirms the reservation of the specified booth.
       </div>
     </div>
     <script>
       window.onload = function() {
         window.print();
       }
     </script>
   </body>
   </html>
 `;


 const newWindow = window.open();
 newWindow.document.write(content);
 newWindow.document.close();
}






