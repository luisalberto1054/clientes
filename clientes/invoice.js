// invoice.js - simple invoice generator (PDF generation without autoTable plugin)
(function(){
  const $ = id => document.getElementById(id);
  const itemsTbody = document.querySelector('#itemsTable tbody');
  const addItemBtn = document.getElementById('addItem');
  const preview = document.getElementById('preview');
  const invoiceDate = $('invoiceDate');

  invoiceDate.valueAsDate = new Date();

  function createRow(desc='', qty=1, price=0){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="desc" value="${desc}" /></td>
      <td><input class="qty" type="number" min="1" value="${qty}" /></td>
      <td><input class="price" type="number" min="0" step="0.01" value="${price}" /></td>
      <td class="subtotal">0.00</td>
      <td><button class="remove">X</button></td>
    `;
    itemsTbody.appendChild(tr);

    const qtyInput = tr.querySelector('.qty');
    const priceInput = tr.querySelector('.price');
    const removeBtn = tr.querySelector('.remove');

    function updateSubtotal(){
      const q = parseFloat(qtyInput.value) || 0;
      const p = parseFloat(priceInput.value) || 0;
      tr.querySelector('.subtotal').textContent = (q*p).toFixed(2);
    }
    qtyInput.addEventListener('input', updateSubtotal);
    priceInput.addEventListener('input', updateSubtotal);
    removeBtn.addEventListener('click', ()=> { tr.remove(); renderPreview(); });

    updateSubtotal();
    return tr;
  }

  addItemBtn.addEventListener('click', ()=> { createRow('Nuevo servicio',1,0); renderPreview(); });

  function gatherData(){
    const clientName = $('clientName').value.trim();
    const clientAddress = $('clientAddress').value.trim();
    const date = $('invoiceDate').value;
    const items = [];
    itemsTbody.querySelectorAll('tr').forEach(tr=>{
      const desc = tr.querySelector('.desc').value;
      const qty = parseFloat(tr.querySelector('.qty').value) || 0;
      const price = parseFloat(tr.querySelector('.price').value) || 0;
      if(desc || qty>0 || price>0) items.push({desc, qty, price, subtotal: +(qty*price).toFixed(2)});
    });
    const subtotal = items.reduce((s,i)=>s+i.subtotal,0);
    const tax = +(subtotal * 0.12).toFixed(2); // ejemplo 12% IVA
    const total = +(subtotal + tax).toFixed(2);
    return { clientName, clientAddress, date, items, subtotal, tax, total };
  }

  function renderPreview(){
    const d = gatherData();
    if(!d.clientName && d.items.length===0){ preview.innerHTML = '<em>Rellene datos y añada ítems para ver la vista previa.</em>'; return; }
    let html = `<h3>Factura (vista)</h3>
      <div><strong>Cliente:</strong> ${escapeHtml(d.clientName)} </div>
      <div><strong>Dirección:</strong> ${escapeHtml(d.clientAddress)}</div>
      <div><strong>Fecha:</strong> ${escapeHtml(d.date)}</div>
      <table><thead><tr><th>Descripción</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead><tbody>`;
    d.items.forEach(it=>{
      html += `<tr><td>${escapeHtml(it.desc)}</td><td>${it.qty}</td><td>${it.price.toFixed(2)}</td><td>${it.subtotal.toFixed(2)}</td></tr>`;
    });
    html += `</tbody></table><div style="margin-top:8px"><strong>Subtotal:</strong> ${d.subtotal.toFixed(2)}</div>
      <div><strong>IVA 12%:</strong> ${d.tax.toFixed(2)}</div>
      <div><strong>Total:</strong> ${d.total.toFixed(2)}</div>`;
    preview.innerHTML = html;
  }

  function escapeHtml(s){ return (s+'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }

  document.getElementById('generate').addEventListener('click', renderPreview);

  document.getElementById('downloadJSON').addEventListener('click', ()=>{
    const data = gatherData();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'factura.json'; a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('downloadPDF').addEventListener('click', async ()=>{
    const data = gatherData();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({unit:'pt', format:'a4'});
    doc.setFontSize(12);
    let x = 40, y = 40;
    doc.text(`Factura - Cliente: ${data.clientName || '-'}`, x, y);
    doc.text(`Fecha: ${data.date || '-'}`, x, y+16);
    y += 40;
    // header
    doc.setFontSize(11);
    doc.text('Descripción', x, y);
    doc.text('Cantidad', x+300, y);
    doc.text('Precio', x+380, y);
    doc.text('Subtotal', x+460, y);
    y += 10;
    doc.line(x, y, 550, y);
    y += 14;
    data.items.forEach(it=>{
      const desc = it.desc || '-';
      doc.text(truncateText(doc, desc, 40), x, y);
      doc.text(String(it.qty), x+300, y);
      doc.text(it.price.toFixed(2), x+380, y);
      doc.text(it.subtotal.toFixed(2), x+460, y);
      y += 16;
      if(y > 740){ doc.addPage(); y = 40; }
    });
    y += 10;
    doc.text(`Subtotal: ${data.subtotal.toFixed(2)}`, x, y);
    doc.text(`IVA 15%: ${data.tax.toFixed(2)}`, x, y+16);
    doc.text(`Total: ${data.total.toFixed(2)}`, x, y+32);
    doc.save('factura.pdf');
  });

  function truncateText(doc, text, maxChars){
    if(text.length <= maxChars) return text;
    return text.slice(0, maxChars-3) + '...';
  }

  // initialize with one row
  createRow('Producto inicial',1,0);
  renderPreview();

  document.getElementById('invoiceForm').addEventListener('input', renderPreview);
})();
