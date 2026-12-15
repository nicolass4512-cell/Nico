'use strict';

/* ---------- Acciones ---------- */
function csvCell(v) { const s = String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

const actions = {
  async 'load-example'() {
    if (!state.isExample && state.transactions.length && !await askDialog({ title: 'Cargar datos de ejemplo', body: 'Tus datos actuales se reemplazarán por datos de ejemplo. Exporta un respaldo antes si quieres conservarlos.', ok: 'Reemplazar', danger: true })) return;
    state = Object.assign(exampleState(), { isExample: true }); persist(); render(); toast('Datos de ejemplo cargados');
  },
  async 'start-own'() {
    if (!await askDialog({ title: 'Empezar mi presupuesto', body: 'Se borran los montos y movimientos de ejemplo. Las categorías quedan listas para que pongas tus cifras.', ok: 'Empezar' })) return;
    state = emptyState(); persist(); ui.view = 'plan'; $('#tabs button[data-view="plan"]').click(); toast('Listo: programa tu presupuesto mes a mes');
  },
  async reset() {
    if (!await askDialog({ title: 'Borrar todo', body: 'Se eliminan el presupuesto, los movimientos y las categorías personalizadas. No se puede deshacer.', ok: 'Borrar todo', danger: true })) return;
    state = emptyState(); persist(); render(); toast('Datos borrados');
  },
  'del-tx'(el) {
    state.transactions = state.transactions.filter(t => t.id !== el.dataset.id); persist(); render();
  },
  'close-modal'() { ui.modalMonth = null; $('#modal').classList.add('hidden'); render(); },
  'repeat-row'(el) {
    const p = state.plan[el.dataset.cat]; p.fill(p[0]); persist(); render();
  },
  async 'copy-jan'() {
    if (!await askDialog({ title: 'Copiar enero a todo el año', body: 'Los montos de enero de cada categoría reemplazan los de febrero a diciembre.', ok: 'Copiar' })) return;
    state.categories.forEach(c => state.plan[c.id].fill(state.plan[c.id][0])); persist(); render(); toast('Plan de enero replicado');
  },
  async increase() {
    const r = await askDialog({ title: 'Aplicar incremento %', ok: 'Aplicar', fields: `<div class="form-row">
      <label class="field">Porcentaje (ej. 5 o -3)<input id="inc-pct" name="pct" type="number" step="any" value="5" required></label>
      <label class="field">Desde el mes<select id="inc-from" name="from">${MONTHS.map((n, i) => `<option value="${i + 1}">${n}</option>`).join('')}</select></label>
      <label class="field">Aplicar a<select id="inc-scope" name="scope"><option value="gasto">Solo gastos</option><option value="all">Todas las categorías</option></select></label></div>` });
    if (!r) return;
    const pctV = Number(String(r.pct).replace(',', '.')), from = Number(r.from), scope = r.scope === 'gasto';
    if (!isFinite(pctV)) return toast('Escribe un porcentaje válido');
    state.categories.filter(c => !scope || c.type === 'gasto').forEach(c => {
      for (let m = from - 1; m < 12; m++) state.plan[c.id][m] = Math.round(state.plan[c.id][m] * (1 + pctV / 100) * 100) / 100;
    });
    persist(); render(); toast(`Incremento de ${pctV} % aplicado desde ${MONTHS[from - 1]}`);
  },
  async 'fit-real'() {
    const agg = aggregate(state);
    const data = [...agg.monthsWithData];
    if (!data.length) return;
    if (!await askDialog({ title: 'Ajustar al promedio real', body: `El plan de ${MONTHS[agg.cutoff + 1].toLowerCase()} a diciembre de los gastos variables se reemplaza por su promedio real.`, ok: 'Ajustar' })) return;
    state.categories.filter(c => c.type === 'gasto' && !c.fixed).forEach(c => {
      const avg = Math.round(sumOver(agg.realByCat[c.id], data) / data.length);
      for (let m = agg.cutoff + 1; m < 12; m++) state.plan[c.id][m] = avg;
    });
    persist(); render(); toast('Plan ajustado al promedio real');
  },
  'add-cat'() {
    const c = { id: uid(), name: 'Nueva categoría', type: 'gasto', group: 'necesidad', fixed: false };
    state.categories.push(c); state.plan[c.id] = zeros(); persist(); render();
  },
  async 'del-cat'(el) {
    const c = catById(el.dataset.id);
    const n = state.transactions.filter(t => t.catId === c.id).length;
    if (!await askDialog({ title: 'Eliminar categoría', body: `Se elimina "${esc(c.name)}"${n ? ` y sus ${n} movimientos` : ''}.`, ok: 'Eliminar', danger: true })) return;
    state.categories = state.categories.filter(x => x.id !== c.id);
    delete state.plan[c.id];
    state.transactions = state.transactions.filter(t => t.catId !== c.id);
    persist(); render();
  },
  'export-json'() { download('presupuesto-2027.json', JSON.stringify(state, null, 2), 'application/json'); },
  'export-csv'() {
    const lines = [['Fecha', 'Mes', 'Categoría', 'Tipo', 'Descripción', 'Monto'].join(';')];
    state.transactions.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
      const c = catById(t.catId);
      lines.push([t.date, MONTHS[monthOf(t.date)], c.name, TYPES[c.type], t.note, t.amount].map(csvCell).join(';'));
    });
    download('movimientos-2027.csv', '﻿' + lines.join('\n'), 'text/csv');
  },
  'export-plan-csv'() {
    const lines = [['Categoría', 'Tipo', ...MONTHS, 'Total'].join(';')];
    state.categories.forEach(c => lines.push([c.name, TYPES[c.type], ...state.plan[c.id], state.plan[c.id].reduce((a, b) => a + b, 0)].map(csvCell).join(';')));
    download('plan-2027.csv', '﻿' + lines.join('\n'), 'text/csv');
  },
};
