'use strict';

/* ---------- Utilidades ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
let moneyFmt;
function buildFormatter() {
  try { moneyFmt = new Intl.NumberFormat('es', { style: 'currency', currency: state.settings.currency, maximumFractionDigits: 0 }); }
  catch (e) { moneyFmt = new Intl.NumberFormat('es', { maximumFractionDigits: 0 }); }
}
const money = v => moneyFmt.format(Math.round(v || 0));
const signed = v => `<span class="${v >= 0 ? 'pos' : 'neg'}">${money(v)}</span>`;
const catById = id => state.categories.find(c => c.id === id);

function persist() {
  const local = saveState(state);
  const cloud = Cloud.save(state);
  if (!local && !cloud) toast('No se pudo guardar (almacenamiento bloqueado). Exporta tus datos.');
}
function setSyncStatus(text, level) {
  const el = $('#sync');
  if (!el) return;
  el.textContent = text;
  el.className = 'sync ' + (level || '');
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}
async function download(name, content, type) {
  // Dentro de claude.ai las descargas pasan por la capacidad "downloads"
  const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
  if (dl) {
    try { await dl.save({ filename: name, data: content }); toast('Archivo listo'); }
    catch (e) { if (e && e.code !== 'declined') toast('No se pudo descargar el archivo en esta vista'); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* Diálogo propio (confirm/prompt no están disponibles en todas las vistas) */
function askDialog({ title, body = '', fields = '', ok = 'Aceptar', danger = false }) {
  return new Promise(resolve => {
    const box = $('#dialog');
    box.innerHTML = `<form class="dialog-box" id="dialog-form">
      <h3>${title}</h3>${body ? `<p>${body}</p>` : ''}${fields}
      <div class="btn-row" style="justify-content:flex-end">
        <button type="button" class="btn" id="dialog-cancel">Cancelar</button>
        <button type="submit" class="btn ${danger ? 'danger-solid' : 'primary'}" id="dialog-ok">${ok}</button></div></form>`;
    box.classList.remove('hidden');
    const form = $('#dialog-form');
    const close = v => { box.classList.add('hidden'); box.innerHTML = ''; resolve(v); };
    $('#dialog-cancel').onclick = () => close(null);
    form.onsubmit = e => { e.preventDefault(); close(Object.fromEntries(new FormData(form))); };
    (form.querySelector('input,select') || $('#dialog-ok')).focus();
  });
}
const badge = (status, text) => `<span class="badge ${status}">${text}</span>`;
const STATUS_TEXT = { good: 'En meta', warn: 'Alerta', bad: 'Crítico', none: 'Sin datos' };
const colorOf = st => ({ good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' }[st] || 'var(--plan)');
function progress(real, plan, invert) {
  const r = plan ? real / plan : 0;
  const st = !plan ? 'none' : invert ? (r >= 1 ? 'good' : r >= 0.75 ? 'warn' : 'bad') : (r <= 1 ? 'good' : r <= 1.05 ? 'warn' : 'bad');
  return `<div class="bar"><span style="width:${Math.min(100, r * 100)}%;background:${colorOf(st)}"></span></div>`;
}
function monthStatus(agg, m) {
  if (!agg.monthsWithData.has(m)) return 'none';
  const tol = (state.settings.tolerance || 0) / 100;
  const p = agg.P.gasto[m], r = agg.R.gasto[m];
  if (!p) return r ? 'bad' : 'good';
  return r <= p ? 'good' : r <= p * (1 + tol) ? 'warn' : 'bad';
}
