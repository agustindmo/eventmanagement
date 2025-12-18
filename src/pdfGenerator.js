export function generateReservationPDF(item, docType = 'Reserva') {
  // Determine if it is a Booth or Sponsorship based on available fields
  const isBooth = !!item.numero;
  const id = isBooth ? item.numero : item.id;
  const typeLabel = isBooth ? 'Stand' : 'Auspicio';
  const secondaryLabel = isBooth ? 'Tamaño' : 'Ubicación';
  const secondaryValue = isBooth ? item.tamano : item.location;
  
  const client = item.clientInfo || {};
  const termsAndConditionsUrl = 'https://docs.google.com/document/d/1QambSKQ8Y1oaJVrYYaldMt_hPREDYFer/edit?usp=sharing';

  // --- Payment Logic Helper ---
  let paymentDetailsHtml = '';
  if (client.paymentType === 'installments' && client.installments && Array.isArray(client.installments)) {
      const rows = client.installments.map(inst => 
        `<tr>
           <td style="padding: 5px; border-bottom: 1px solid #eee;">${inst.date}</td>
           <td style="padding: 5px; border-bottom: 1px solid #eee; text-align: right;"><strong>$${parseFloat(inst.amount).toFixed(2)}</strong></td>
         </tr>`
      ).join('');
      
      paymentDetailsHtml = `
        <tr><th style="text-align:left; padding: 8px; background:#f9f9f9;">Tipo de Pago</th><td style="padding: 8px;">Crédito (Cuotas)</td></tr>
        <tr>
          <th style="text-align:left; padding: 8px; background:#f9f9f9; vertical-align: top;">Cronograma</th>
          <td style="padding: 8px;">
            <table style="width: 100%; border: none; font-size: 9pt;">
              ${rows}
            </table>
          </td>
        </tr>
      `;
  } else {
      paymentDetailsHtml = `<tr><th style="text-align:left; padding: 8px; background:#f9f9f9;">Tipo de Pago</th><td style="padding: 8px;">Contado (Pago Completo)</td></tr>`;
  }

  const title = docType === 'Contrato' ? 'CONTRATO FINAL' : 'CONFIRMACIÓN DE RESERVA';
  const colorPrimary = '#6C63FF';

  const content = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title} - ${typeLabel} #${id}</title>
      <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; margin: 0; color: #333; font-size: 10pt; line-height: 1.5; }
        .container { width: 100%; max-width: 210mm; margin: 0 auto; padding: 15mm; box-sizing: border-box; }
        
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; border-bottom: 3px solid ${colorPrimary}; padding-bottom: 20px; }
        .brand h1 { margin: 0; font-size: 24pt; color: ${colorPrimary}; font-weight: 900; letter-spacing: -1px; }
        .brand p { margin: 0; font-size: 10pt; color: #666; }
        .doc-info { text-align: right; }
        .doc-title { font-size: 14pt; font-weight: bold; text-transform: uppercase; color: #333; }
        .doc-date { font-size: 9pt; color: #888; margin-top: 5px; }

        .section { margin-bottom: 30px; }
        .section-title { font-size: 11pt; font-weight: bold; text-transform: uppercase; color: ${colorPrimary}; border-bottom: 1px solid #ddd; margin-bottom: 10px; padding-bottom: 5px; }

        table.info-table { width: 100%; border-collapse: collapse; }
        table.info-table th { width: 35%; color: #555; font-weight: 600; }
        table.info-table td { color: #000; }
        table.info-table th, table.info-table td { padding: 8px; border-bottom: 1px solid #eee; text-align: left; }
        table.info-table tr:last-child th, table.info-table tr:last-child td { border-bottom: none; }

        .highlight-box { background-color: #f4f4f4; border-radius: 8px; padding: 15px; }
        .price-tag { font-size: 14pt; font-weight: bold; color: ${colorPrimary}; }

        .contract-link { background: #eef2ff; border: 1px solid #c7d2fe; color: #4338ca; padding: 10px; border-radius: 6px; font-size: 9pt; text-align: center; margin-top: 10px; }
        .contract-link a { color: #4338ca; text-decoration: none; font-weight: bold; }

        .legal-text { font-size: 8pt; color: #777; text-align: justify; margin-top: 20px; border-top: 1px solid #eee; padding-top: 10px; }
        
        .signatures { margin-top: 60px; display: flex; justify-content: space-between; page-break-inside: avoid; }
        .sig-box { width: 45%; border-top: 2px solid #333; padding-top: 10px; }
        .sig-box strong { display: block; margin-bottom: 5px; font-size: 9pt; }
        .sig-box span { font-size: 9pt; color: #666; display: block; }

        @media print {
          body { -webkit-print-color-adjust: exact; }
          .section { page-break-inside: avoid; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="brand">
            <h1>BTM26</h1>
            <p>Event Manager System</p>
          </div>
          <div class="doc-info">
            <div class="doc-title">${title}</div>
            <div class="doc-date">${new Date().toLocaleDateString()}</div>
            <div style="font-size: 10pt; font-weight: bold; margin-top: 5px;">#${id}</div>
          </div>
        </div>
       
        <div class="section">
          <div class="section-title">Detalle del Producto</div>
          <table class="info-table">
            <tr><th>Tipo</th><td>${typeLabel}</td></tr>
            ${!isBooth ? `<tr><th>Nombre</th><td>${item.name}</td></tr>` : ''}
            <tr><th>${secondaryLabel}</th><td>${secondaryValue}</td></tr>
          </table>
        </div>

        <div class="section">
          <div class="section-title">Datos del Cliente</div>
          <table class="info-table">
            <tr><th>Razón Social</th><td>${client.clientName || '-'}</td></tr>
            <tr><th>Identificación (ID/RUC)</th><td>${client.clientId || '-'}</td></tr>
            <tr><th>Teléfono</th><td>${client.clientPhone || '-'}</td></tr>
            <tr><th>Email</th><td>${client.clientEmail || '-'}</td></tr>
            ${client.vendorId ? `<tr><th>Ejecutivo de Cuenta</th><td>${client.vendorId}</td></tr>` : ''}
          </table>
        </div>

        <div class="section">
          <div class="section-title">Acuerdo Económico</div>
          <div class="highlight-box">
            <table class="info-table" style="background: transparent;">
              <tr>
                <th style="background:transparent; border-bottom: 1px solid #ddd;">Precio Acordado</th>
                <td style="border-bottom: 1px solid #ddd;"><span class="price-tag">$${parseFloat(client.price || 0).toFixed(2)}</span></td>
              </tr>
              ${paymentDetailsHtml}
            </table>
          </div>
        </div>

        ${client.contractLink ? `
        <div class="contract-link">
            Documento Digital Adjunto: <br>
            <a href="${client.contractLink}" target="_blank">${client.contractLink}</a>
        </div>` : ''}

        <div class="legal-text">
          <strong>TÉRMINOS Y CONDICIONES:</strong> El cliente declara haber leído y aceptado los <a href="${termsAndConditionsUrl}" target="_blank" style="color:#666;">términos y condiciones</a> generales del evento BTM26. 
          Este documento representa un compromiso formal de participación. Los pagos realizados no son reembolsables salvo estipulación contraria en el contrato principal.
        </div>

        <div class="signatures">
          <div class="sig-box">
            <strong>POR BTM26 ORGANIZACIÓN</strong>
            <span>Firma Autorizada</span>
          </div>
          <div class="sig-box">
            <strong>POR EL CLIENTE</strong>
            <span>${client.clientName}</span>
            <span>ID: ${client.clientId || '__________________'}</span>
          </div>
        </div>
      </div>
      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  const newWindow = window.open('', '_blank');
  newWindow.document.write(content);
  newWindow.document.close();
}