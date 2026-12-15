/* Interfaz principal del gestor de presupuesto 2027 */
'use strict';

// Primera visita: se abre con datos de ejemplo claramente marcados
let state = loadState() || Object.assign(exampleState(), { isExample: true });

const ui = { view: 'resumen', kpiPeriod: 'ytd', movMonth: 'all', movCat: 'all', modalMonth: null };

/* ---------- Navegación ---------- */
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-view]');
  if (!b) return;
  ui.view = b.dataset.view;
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + ui.view));
  render();
  window.scrollTo(0, 0);
});

function render() {
  buildFormatter();
  const agg = aggregate(state);
  ({ resumen: renderResumen, meses: renderMeses, plan: renderPlan, movs: renderMovs, kpi: renderKPI, config: renderConfig })[ui.view](agg);
  if (ui.modalMonth != null) renderMonthModal(agg, ui.modalMonth);
}

document.addEventListener('click', e => {
  const goto = e.target.closest('[data-goto]');
  if (goto) { $(`#tabs button[data-view="${goto.dataset.goto}"]`).click(); return; }
  const a = e.target.closest('[data-action]');
  if (a && actions[a.dataset.action]) { e.preventDefault(); actions[a.dataset.action](a); return; }
  const mc = e.target.closest('.month-card');
  if (mc) { ui.modalMonth = Number(mc.dataset.month); render(); return; }
  if (e.target.id === 'modal') actions['close-modal']();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.modalMonth != null) actions['close-modal'](); });

document.addEventListener('submit', e => {
  const f = e.target.closest('.tx-form');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  const date = fd.get('date'), amount = Number(fd.get('amount'));
  if (!/^2027-\d{2}-\d{2}$/.test(date)) return toast('La fecha debe estar dentro de 2027');
  if (!(amount > 0)) return toast('Ingresa un monto mayor que cero');
  const catId = fd.get('catId');
  state.transactions.push({ id: uid(), date, catId, amount, note: String(fd.get('note') || '').trim() || catById(catId).name });
  persist(); render();
  toast('Movimiento registrado');
  const nf = document.querySelector(`.tx-form[data-prefix="${f.dataset.prefix}"]`);
  if (nf) { nf.date.value = date; nf.catId.value = catId; nf.amount.focus(); }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-cat][data-m]')) {
    state.plan[t.dataset.cat][Number(t.dataset.m)] = Math.max(0, Number(t.value) || 0);
    persist(); refreshPlanTotals(); return;
  }
  if (t.id === 'f-month') { ui.movMonth = t.value; render(); return; }
  if (t.id === 'f-cat') { ui.movCat = t.value; render(); return; }
  if (t.id === 'kpi-period') { ui.kpiPeriod = t.value; render(); return; }
  if (t.dataset.setting) {
    const k = t.dataset.setting;
    state.settings[k] = k === 'currency' ? t.value : Math.max(0, Number(t.value) || 0);
    persist(); render(); return;
  }
  if (t.dataset.catfield) {
    const c = catById(t.dataset.id), f = t.dataset.catfield;
    if (f === 'fixed') c.fixed = t.checked;
    else if (f === 'name') c.name = t.value.trim() || c.name;
    else if (f === 'type') { c.type = t.value; c.group = c.type === 'gasto' ? (c.group || 'necesidad') : ''; }
    else c[f] = t.value;
    persist(); render(); return;
  }
  if (t.id === 'import-file' && t.files[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      try { state = normalizeState(JSON.parse(reader.result)); persist(); render(); toast('Respaldo importado'); }
      catch (err) { toast('El archivo no es un respaldo válido'); }
    };
    reader.readAsText(t.files[0]);
  }
});

render();
Cloud.start({
  onRemote(remote) { state = remote; render(); },
  localState: () => state,
  onStatus: setSyncStatus,
});
