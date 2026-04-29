// =============================================
// GMR Canarias · Registro de Jornada Agrícola
// =============================================

// --- ACTIVIDADES ---
const ACTIVIDADES = [
  { id: 'P000B', codigo: 'P000B', nombre: 'Bajas médicas',    sub: 'Bajas, días sin empleo y sueldo', cls: 'code-p000b' },
  { id: 'P000F', codigo: 'P000F', nombre: 'Formación',        sub: 'Formación',                       cls: 'code-p000f' },
  { id: 'P000V', codigo: 'P000V', nombre: 'Vacaciones',       sub: 'Vacaciones, AAPP y permisos retri...', cls: 'code-p000v' },
  { id: 'P0626A',codigo: 'P0626', nombre: 'Inspección visual parte aérea vid', sub: 'Capataz Agrícola', cls: 'code-p0626-aire' },
  { id: 'P0626T',codigo: 'P0626', nombre: 'Toma muestra tierra vid',           sub: 'Capataz Agrícola', cls: 'code-p0626-tierra' },
  { id: 'P0626F',codigo: 'P0626', nombre: 'Trabajos erradicación filoxera',    sub: 'Capataz Agrícola', cls: 'code-p0626-filoxera' },
];

// --- FESTIVOS CANARIAS (fijos + variables 2026/2027) ---
const FESTIVOS = new Set([
  // 2026
  '2026-01-01','2026-01-06','2026-04-02','2026-04-03',
  '2026-05-01','2026-05-30','2026-07-25','2026-08-15',
  '2026-10-12','2026-11-01','2026-12-06','2026-12-08','2026-12-25',
  // Canarias específicos
  '2026-05-30','2026-11-20',
  // 2027
  '2027-01-01','2027-01-06','2027-03-25','2027-03-26',
  '2027-05-01','2027-05-30','2027-07-25','2027-08-15',
  '2027-10-12','2027-11-01','2027-12-06','2027-12-08','2027-12-25',
]);

const OBJETIVO = 150;
const HORAS_OPCIONES = [0.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8];
const MESES_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIAS_ES  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

// --- STATE ---
// Periodos disponibles: Mayo 2026 → Febrero 2027
const PERIODOS = [
  {m:4,y:2026},{m:5,y:2026},{m:6,y:2026},{m:7,y:2026},
  {m:8,y:2026},{m:9,y:2026},{m:10,y:2026},{m:11,y:2026},
  {m:0,y:2027},{m:1,y:2027},
];

let periodoIdx = 0; // índice en PERIODOS
// datos[periodoKey][actividadId][dia] = horas
let datos = {};

let modalActIdx = null;
let modalDay    = null;
let selectedHour = null;

// --- PERSISTENCIA (LOCALSTORAGE) ---
function loadData() {
  const guardado = localStorage.getItem('gmr_jornada_datos');
  if (guardado) {
    try {
      datos = JSON.parse(guardado);
    } catch (e) {
      console.error('Error cargando datos', e);
      datos = {};
    }
  }
}

function saveData() {
  localStorage.setItem('gmr_jornada_datos', JSON.stringify(datos));
}

// --- HELPERS ---
function periodoKey(p) { return `${p.y}-${p.m}`; }
function isBlocked(year, month, day) {
  const d = new Date(year, month, day);
  const dow = d.getDay();
  const iso = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  return dow === 0 || FESTIVOS.has(iso);
}
function isToday(year, month, day) {
  const t = new Date();
  return t.getFullYear()===year && t.getMonth()===month && t.getDate()===day;
}
function daysInMonth(year, month) { return new Date(year, month+1, 0).getDate(); }
function fmt(h) {
  if (!h || h === 0) return '0 h';
  return Number.isInteger(h) ? `${h} h` : `${h} h`;
}
function fmtNum(h) { return h.toFixed(1).replace('.',','); }
function ensurePeriodo(key) {
  if (!datos[key]) {
    datos[key] = {};
    ACTIVIDADES.forEach(a => { datos[key][a.id] = {}; });
  }
}

// --- BUILD TABLE ---
function buildTable() {
  const p = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  ensurePeriodo(key);
  const days = daysInMonth(p.y, p.m);

  // HEAD
  const thead = document.getElementById('tableHead');
  thead.innerHTML = '';
  const trHead = document.createElement('tr');

  const thAct = document.createElement('th');
  thAct.className = 'th-actividad';
  thAct.textContent = 'Actividad';
  trHead.appendChild(thAct);

  for (let d = 1; d <= days; d++) {
    const date = new Date(p.y, p.m, d);
    const dow  = date.getDay();
    const blocked = isBlocked(p.y, p.m, d);
    const today   = isToday(p.y, p.m, d);
    const th = document.createElement('th');
    th.className = 'th-day' + (blocked ? ' is-blocked' : '') + (today ? ' is-today' : '');
    th.innerHTML = `<span class="day-num">${String(d).padStart(2,'0')}</span><span class="day-name">${DIAS_ES[dow]}</span>`;
    trHead.appendChild(th);
  }

  const thTotal = document.createElement('th');
  thTotal.className = 'th-total';
  thTotal.textContent = 'Total';
  trHead.appendChild(thTotal);
  thead.appendChild(trHead);

  // BODY
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';

  ACTIVIDADES.forEach((act, aIdx) => {
    const tr = document.createElement('tr');
    tr.className = 'row-actividad';
    tr.dataset.actIdx = aIdx;

    const tdAct = document.createElement('td');
    tdAct.className = 'td-actividad';
    tdAct.innerHTML = `
      <div class="act-badge">
        <span class="act-code ${act.cls}">${act.codigo}</span>
        <div class="act-names">
          <span class="act-name">${act.nombre}</span>
          <span class="act-sub">${act.sub}</span>
        </div>
      </div>`;
    tr.appendChild(tdAct);

    let rowTotal = 0;
    for (let d = 1; d <= days; d++) {
      const blocked = isBlocked(p.y, p.m, d);
      const today   = isToday(p.y, p.m, d);
      const val     = datos[key][act.id][d] || 0;
      rowTotal += val;

      const td = document.createElement('td');
      td.className = 'td-cell' + (blocked ? ' blocked' : '') + (today ? ' is-today' : '') + (val > 0 ? ' has-value' : '');
      td.dataset.actIdx = aIdx;
      td.dataset.day    = d;

      const btn = document.createElement('button');
      btn.className = 'cell-btn' + (blocked ? ' blocked' : '') + (val > 0 ? ' filled' : '');
      btn.disabled  = blocked;
      btn.setAttribute('aria-label', `${act.nombre} día ${d}`);

      if (blocked) {
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
      } else if (val > 0) {
        btn.textContent = fmtNum(val);
      } else {
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
      }

      if (!blocked) {
        btn.addEventListener('click', () => openModal(aIdx, d));
      }
      td.appendChild(btn);
      tr.appendChild(td);
    }

    const tdTotal = document.createElement('td');
    tdTotal.className = 'td-row-total';
    tdTotal.id = `row-total-${aIdx}`;
    tdTotal.textContent = fmtNum(rowTotal);
    tr.appendChild(tdTotal);
    tbody.appendChild(tr);
  });

  // FOOT
  buildFoot(p, key, days);
  updateSummary(key, days);
  applyFilter();
}

function buildFoot(p, key, days) {
  const tfoot = document.getElementById('tableFoot');
  tfoot.innerHTML = '';
  const tr = document.createElement('tr');

  const tdLabel = document.createElement('td');
  tdLabel.className = 'tf-label';
  tdLabel.textContent = 'Total día';
  tr.appendChild(tdLabel);

  let grand = 0;
  for (let d = 1; d <= days; d++) {
    const blocked = isBlocked(p.y, p.m, d);
    let daySum = 0;
    ACTIVIDADES.forEach(a => { daySum += datos[key][a.id][d] || 0; });
    grand += daySum;

    const td = document.createElement('td');
    td.className = 'tf-day-total' + (blocked ? ' blocked' : '');
    td.id = `col-total-${d}`;
    td.textContent = daySum > 0 ? fmtNum(daySum) : '0 h';
    tr.appendChild(td);
  }

  const tdGrand = document.createElement('td');
  tdGrand.className = 'tf-grand-total';
  tdGrand.id = 'grand-total';
  tdGrand.textContent = fmtNum(grand);
  tr.appendChild(tdGrand);
  tfoot.appendChild(tr);
}

function updateSummary(key, days) {
  let total = 0;
  ACTIVIDADES.forEach(a => {
    Object.values(datos[key][a.id]).forEach(h => { total += h; });
  });

  const restantes = Math.max(0, OBJETIVO - total);
  const pct = Math.min(100, (total / OBJETIVO) * 100);

  document.getElementById('cardTotal').textContent     = `${fmtNum(total)} h`;
  document.getElementById('cardRestantes').textContent = `${fmtNum(restantes)} h`;
  document.getElementById('progressBar').style.width   = `${pct.toFixed(1)}%`;
  document.getElementById('progressPct').textContent   = `${pct.toFixed(1)}%`;
  document.getElementById('progressLabel').textContent = `Restantes: ${fmtNum(restantes)} h`;

  const extras = Math.max(0, total - OBJETIVO);
  document.getElementById('extrasHours').textContent      = `${fmtNum(extras)} h`;
  document.getElementById('compensadasHours').textContent = '0,0 h';
}

// --- MODAL ---
function openModal(aIdx, day) {
  modalActIdx  = aIdx;
  modalDay     = day;
  const p   = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  selectedHour  = datos[key][ACTIVIDADES[aIdx].id][day] || null;

  const act  = ACTIVIDADES[aIdx];
  const date = new Date(p.y, p.m, day);
  document.getElementById('modalActivity').textContent = `${act.codigo} · ${act.nombre}`;
  document.getElementById('modalDate').textContent =
    `${String(day).padStart(2,'0')} de ${MESES_ES[p.m]} de ${p.y} (${DIAS_ES[date.getDay()]})`;

  const grid = document.getElementById('hoursGrid');
  grid.innerHTML = '';
  HORAS_OPCIONES.forEach(h => {
    const btn = document.createElement('button');
    btn.className = 'hour-btn' + (selectedHour === h ? ' selected' : '');
    btn.textContent = h % 1 === 0 ? `${h}h` : `${h}h`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hour-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedHour = h;
    });
    grid.appendChild(btn);
  });

  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  modalActIdx = null; modalDay = null; selectedHour = null;
}

function confirmModal() {
  if (modalActIdx === null || modalDay === null) return;
  const p   = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  const act = ACTIVIDADES[modalActIdx];
  const days = daysInMonth(p.y, p.m);

  if (selectedHour !== null) {
    datos[key][act.id][modalDay] = selectedHour;
  } else {
    delete datos[key][act.id][modalDay];
  }
  saveData(); // Guardar cambios en el dispositivo
  closeModal();
  buildTable();
  showToast(`✓ ${act.codigo} día ${modalDay}: ${selectedHour ? fmtNum(selectedHour)+' h' : 'borrado'}`, 'success');
}

function clearModal() {
  selectedHour = null;
  document.querySelectorAll('.hour-btn').forEach(b => b.classList.remove('selected'));
}

// --- PERIOD NAVIGATION ---
function setPeriodo(idx) {
  periodoIdx = idx;
  document.getElementById('selectMes').selectedIndex = idx;
  buildTable();
}

// --- FILTER ---
function applyFilter() {
  const q = document.getElementById('filterActividad').value.toLowerCase();
  document.querySelectorAll('.row-actividad').forEach(tr => {
    const idx = parseInt(tr.dataset.actIdx);
    const act = ACTIVIDADES[idx];
    const match = act.codigo.toLowerCase().includes(q) || act.nombre.toLowerCase().includes(q);
    tr.style.display = match ? '' : 'none';
  });
}

// --- EXPORT CSV ---
function exportCSV() {
  const p   = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  const days = daysInMonth(p.y, p.m);
  ensurePeriodo(key);

  let csv = 'Actividad,Código';
  for (let d = 1; d <= days; d++) csv += `,${d}`;
  csv += ',Total\n';

  ACTIVIDADES.forEach(act => {
    let row = `"${act.nombre}",${act.codigo}`;
    let total = 0;
    for (let d = 1; d <= days; d++) {
      const h = datos[key][act.id][d] || 0;
      total += h;
      row += `,${h > 0 ? h : ''}`;
    }
    csv += row + `,${total}\n`;
  });

  // Totales por día
  let footRow = 'Total día,';
  let grand = 0;
  for (let d = 1; d <= days; d++) {
    let s = 0;
    ACTIVIDADES.forEach(a => { s += datos[key][a.id][d] || 0; });
    grand += s;
    footRow += `,${s > 0 ? s : 0}`;
  }
  csv += footRow + `,${grand}\n`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `Jornada_${MESES_ES[p.m]}_${p.y}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('✓ CSV descargado correctamente', 'success');
}

// --- EXPORT PDF (via print) ---
function exportPDF() {
  const p   = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  const days = daysInMonth(p.y, p.m);
  ensurePeriodo(key);

  let html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
  <title>Informe Jornada ${MESES_ES[p.m]} ${p.y}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:10px;color:#111;margin:20px;}
    h1{font-size:14px;margin-bottom:4px;}
    .sub{font-size:10px;color:#555;margin-bottom:16px;}
    table{border-collapse:collapse;width:100%;}
    th,td{border:1px solid #ccc;padding:4px 6px;text-align:center;}
    th{background:#1a1d27;color:#fff;}
    .act-col{text-align:left;min-width:140px;}
    .blocked{background:#fee2e2;color:#999;}
    .filled{background:#dbeafe;font-weight:bold;}
    .total-row{background:#f0fdf4;font-weight:bold;}
    tfoot td{background:#fef9c3;font-weight:bold;}
    .summary{display:flex;gap:24px;margin-bottom:16px;}
    .card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 16px;}
    .card-label{font-size:9px;color:#64748b;text-transform:uppercase;}
    .card-value{font-size:16px;font-weight:700;color:#1e40af;}
  </style></head><body>
  <h1>GMR Canarias · Registro de Jornada Agrícola</h1>
  <div class="sub">Periodo: ${MESES_ES[p.m]} ${p.y} · Código: 110B · Centro: ALMACÉN SC · Área: AGRICULTURA</div>`;

  let total = 0;
  ACTIVIDADES.forEach(a => {
    Object.values(datos[key][a.id]).forEach(h => { total += h; });
  });
  const restantes = Math.max(0, OBJETIVO - total);

  html += `<div class="summary">
    <div class="card"><div class="card-label">Horas Registradas</div><div class="card-value">${fmtNum(total)} h</div></div>
    <div class="card"><div class="card-label">Objetivo</div><div class="card-value">150,0 h</div></div>
    <div class="card"><div class="card-label">Restantes</div><div class="card-value">${fmtNum(restantes)} h</div></div>
  </div><table><thead><tr><th class="act-col">Actividad</th><th>Cód</th>`;

  for (let d = 1; d <= days; d++) {
    const bl = isBlocked(p.y, p.m, d);
    html += `<th${bl ? ' class="blocked"' : ''}>${d}</th>`;
  }
  html += '<th>Total</th></tr></thead><tbody>';

  ACTIVIDADES.forEach(act => {
    let rowTotal = 0;
    let cells = '';
    for (let d = 1; d <= days; d++) {
      const bl = isBlocked(p.y, p.m, d);
      const h  = datos[key][act.id][d] || 0;
      rowTotal += h;
      if (bl) cells += `<td class="blocked">—</td>`;
      else cells += `<td${h > 0 ? ' class="filled"' : ''}>${h > 0 ? h : ''}</td>`;
    }
    html += `<tr><td class="act-col">${act.nombre}</td><td>${act.codigo}</td>${cells}<td class="total-row">${fmtNum(rowTotal)}</td></tr>`;
  });

  html += '</tbody><tfoot><tr><td colspan="2">Total día</td>';
  let grand = 0;
  for (let d = 1; d <= days; d++) {
    let s = 0; ACTIVIDADES.forEach(a => { s += datos[key][a.id][d] || 0; });
    grand += s;
    html += `<td>${s > 0 ? fmtNum(s) : ''}</td>`;
  }
  html += `<td>${fmtNum(grand)}</td></tr></tfoot></table>
  <p style="margin-top:20px;font-size:9px;color:#999;">Generado el ${new Date().toLocaleString('es-ES')} · GMR Canarias v1.2.0</p>
  </body></html>`;

  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); }, 400);
  showToast('✓ PDF listo para imprimir', 'success');
}

// --- EMAIL MODAL ---
function openEmailModal() {
  const p = PERIODOS[periodoIdx];
  document.getElementById('emailSubject').value =
    `Resumen Jornada ${MESES_ES[p.m]} ${p.y} · GMR Canarias`;
  document.getElementById('emailOverlay').classList.add('open');
}
function closeEmailModal() {
  document.getElementById('emailOverlay').classList.remove('open');
}
function sendEmail() {
  const to      = document.getElementById('emailTo').value.trim();
  const subject = document.getElementById('emailSubject').value.trim();
  const body    = document.getElementById('emailBody').value.trim();
  if (!to) { showToast('⚠ Introduce un correo destinatario', 'error'); return; }

  const p   = PERIODOS[periodoIdx];
  const key = periodoKey(p);
  ensurePeriodo(key);
  let total = 0;
  ACTIVIDADES.forEach(a => { Object.values(datos[key][a.id]).forEach(h => { total += h; }); });

  const mailBody = encodeURIComponent(
    `Resumen Jornada ${MESES_ES[p.m]} ${p.y}\n\nHoras registradas: ${fmtNum(total)} h\nObjetivo: 150,0 h\nRestantes: ${fmtNum(Math.max(0, OBJETIVO-total))} h\n\n${body}`
  );
  window.open(`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${mailBody}`);
  closeEmailModal();
  showToast('✓ Cliente de correo abierto', 'success');
}

// --- TOAST ---
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 3000);
}

// --- CLOCK & LAST LOGIN ---
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  document.getElementById('footerClock').textContent = `${h}:${m}`;
}
function setLastLogin() {
  const last = new Date();
  last.setDate(last.getDate() - 2);
  const d = String(last.getDate()).padStart(2,'0');
  const mo = String(last.getMonth()+1).padStart(2,'0');
  const y = last.getFullYear();
  document.getElementById('lastLogin').textContent =
    `Última conexión: ${d}/${mo}/${y} a las 05:56`;
}

// --- SIDEBAR TOGGLE ---
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const mc = document.getElementById('mainContent');
  const ft = document.querySelector('.app-footer');
  if (window.innerWidth <= 768) {
    sb.classList.toggle('open');
  } else {
    sb.classList.toggle('collapsed');
    mc.classList.toggle('full');
    ft.classList.toggle('full');
  }
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  loadData(); // Cargar datos guardados previamente

  // Set default periodo to current or closest
  const now = new Date();
  const nowM = now.getMonth(), nowY = now.getFullYear();
  let bestIdx = 0;
  PERIODOS.forEach((p, i) => {
    if (p.y === nowY && p.m === nowM) bestIdx = i;
  });
  periodoIdx = bestIdx;
  document.getElementById('selectMes').selectedIndex = periodoIdx;

  buildTable();
  setLastLogin();
  updateClock();
  setInterval(updateClock, 30000);

  // Events
  document.getElementById('hamburgerBtn').addEventListener('click', toggleSidebar);
  document.getElementById('selectMes').addEventListener('change', e => {
    periodoIdx = e.target.selectedIndex; buildTable();
  });
  document.getElementById('btnPrevMes').addEventListener('click', () => {
    if (periodoIdx > 0) setPeriodo(periodoIdx - 1);
  });
  document.getElementById('btnNextMes').addEventListener('click', () => {
    if (periodoIdx < PERIODOS.length - 1) setPeriodo(periodoIdx + 1);
  });
  document.getElementById('filterActividad').addEventListener('input', applyFilter);

  // Modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
  document.getElementById('btnConfirm').addEventListener('click', confirmModal);
  document.getElementById('btnClear').addEventListener('click', clearModal);

  // Export
  document.getElementById('btnExportCSV').addEventListener('click', exportCSV);
  document.getElementById('btnExportPDF').addEventListener('click', exportPDF);
  document.getElementById('btnEmail').addEventListener('click', openEmailModal);

  // Email modal
  document.getElementById('emailClose').addEventListener('click', closeEmailModal);
  document.getElementById('emailCancel').addEventListener('click', closeEmailModal);
  document.getElementById('emailSend').addEventListener('click', sendEmail);
  document.getElementById('emailOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeEmailModal(); });

  // Nav items (visual only)
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });
});
