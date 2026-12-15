'use strict';

/* ---------- Formularios de movimientos ---------- */
function categoryOptions(selected) {
  return Object.keys(TYPES).map(type => `<optgroup label="${TYPES[type]}">${state.categories.filter(c => c.type === type)
    .map(c => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
}
function txForm(prefix, date, min, max) {
  return `<form class="form-row tx-form" data-prefix="${prefix}">
    <label class="field">Fecha<input type="date" name="date" required min="${min || YEAR + '-01-01'}" max="${max || YEAR + '-12-31'}" value="${date}"></label>
    <label class="field">Categoría<select name="catId" required>${categoryOptions()}</select></label>
    <label class="field">Monto<input type="number" name="amount" required min="0" step="any" placeholder="0"></label>
    <label class="field" style="flex:1;min-width:160px">Descripción<input type="text" name="note" placeholder="Opcional"></label>
    <button class="btn primary" type="submit">Agregar</button></form>`;
}
function txTable(txs) {
  if (!txs.length) return '<p class="muted">No hay movimientos.</p>';
  return `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th class="left">Categoría</th><th class="left">Tipo</th><th class="left">Descripción</th><th>Monto</th><th></th></tr></thead><tbody>
    ${txs.map(t => { const c = catById(t.catId); return `<tr><td>${t.date}</td><td class="left">${esc(c.name)}</td><td class="left">${TYPES[c.type]}</td>
      <td class="left">${esc(t.note)}</td><td>${money(t.amount)}</td><td><button class="btn sm danger" data-action="del-tx" data-id="${t.id}">Eliminar</button></td></tr>`; }).join('')}
    </tbody></table></div>`;
}

/* ---------- Movimientos ---------- */
function renderMovs() {
  let txs = state.transactions.slice();
  if (ui.movMonth !== 'all') txs = txs.filter(t => monthOf(t.date) === Number(ui.movMonth));
  if (ui.movCat !== 'all') txs = txs.filter(t => t.catId === ui.movCat);
  txs.sort((a, b) => b.date.localeCompare(a.date));
  const tot = { ingreso: 0, gasto: 0, ahorro: 0 };
  txs.forEach(t => { tot[catById(t.catId).type] += t.amount; });
  const today = new Date();
  const def = today.getFullYear() === YEAR ? today.toISOString().slice(0, 10) : `${YEAR}-01-01`;
  $('#view-movs').innerHTML = `
    <div class="card"><h2>Registrar movimiento real</h2>${txForm('movs', def)}</div>
    <div class="card">
      <div class="card-head"><h2>Movimientos registrados</h2>
        <div class="form-row">
          <select id="f-month"><option value="all">Todos los meses</option>${MONTHS.map((n, i) => `<option value="${i}" ${String(i) === String(ui.movMonth) ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select id="f-cat"><option value="all">Todas las categorías</option>${categoryOptions(ui.movCat)}</select>
          <button class="btn" data-action="export-csv">Exportar CSV</button>
        </div></div>
      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="stat"><div class="label">Movimientos</div><div class="value">${txs.length}</div></div>
        <div class="stat"><div class="label">Ingresos</div><div class="value pos">${money(tot.ingreso)}</div></div>
        <div class="stat"><div class="label">Gastos</div><div class="value neg">${money(tot.gasto)}</div></div>
        <div class="stat"><div class="label">Ahorro</div><div class="value">${money(tot.ahorro)}</div></div>
      </div>
      ${txTable(txs)}
    </div>`;
  if (ui.movCat === 'all') $('#f-cat').value = 'all';
}
