'use strict';

/* ---------- KPI ---------- */
function kpiCard(k) {
  return `<div class="stat kpi ${k.status}">
    <div class="kpi-top"><div class="label">${k.name}</div>${badge(k.status, STATUS_TEXT[k.status])}</div>
    <div class="value">${k.value}</div>
    <div class="hint">${k.detail}</div>
    <div class="hint"><b>${k.target}</b></div>
    <div class="formula">${k.formula}</div></div>`;
}

function renderKPI(agg) {
  const months = ui.kpiPeriod === 'ytd' ? (agg.cutoff >= 0 ? range(0, agg.cutoff) : range(0, 11)) : [Number(ui.kpiPeriod)];
  const periodName = ui.kpiPeriod === 'ytd' ? (agg.cutoff >= 0 ? `Acumulado enero–${MONTHS[agg.cutoff].toLowerCase()}` : 'Año completo (solo plan)') : MONTHS[months[0]];
  const k = computeKPIs(state, agg, months, money);
  const d = k.dist;
  const seg = (v, color, name) => v > 0 ? `<span style="width:${Math.min(100, v * 100)}%;background:${color}" title="${name}">${(v * 100).toFixed(0)}%</span>` : '';

  // Tablero mensual
  const monthly = range(0, 11).map(m => computeKPIs(state, agg, [m], money).kpis);
  const pick = (ks, n) => ks.find(x => x.name === n);
  const boardRow = name => `<tr><td>${name}</td>${monthly.map((ks, m) => {
    const x = pick(ks, name);
    return `<td>${agg.monthsWithData.has(m) ? `<span class="badge ${x.status}">${x.value}</span>` : '<span class="muted">—</span>'}</td>`;
  }).join('')}</tr>`;

  $('#view-kpi').innerHTML = `
    <div class="card-head"><h2>KPI de gestión y optimización — ${periodName}</h2>
      <label class="form-row small muted">Periodo
        <select id="kpi-period"><option value="ytd">Acumulado del año</option>${MONTHS.map((n, i) => `<option value="${i}" ${String(i) === String(ui.kpiPeriod) ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="grid grid-3" style="margin-bottom:18px">${k.kpis.map(kpiCard).join('')}</div>
    <div class="grid grid-2">
      <div class="card"><h3>Recomendaciones de optimización</h3>
        <ul class="reco">${k.reco.map(r => `<li class="${r.level}">${r.text}</li>`).join('')}</ul></div>
      <div class="card"><h3>Distribución de ingresos vs. regla 50/30/20</h3>
        ${d ? `<p class="small muted">Real</p><div class="stack">${seg(d.necesidad, 'var(--accent)', 'Necesidades')}${seg(d.deseo, 'var(--expense)', 'Deseos')}${seg(d.ahorro, 'var(--income)', 'Ahorro')}</div>
          <p class="small muted">Ideal</p><div class="stack">${seg(0.5, 'var(--accent)', 'Necesidades')}${seg(0.3, 'var(--expense)', 'Deseos')}${seg(0.2, 'var(--income)', 'Ahorro')}</div>
          <div class="legend"><span><i style="background:var(--accent)"></i>Necesidades ${pct(d.necesidad, 0)}</span><span><i style="background:var(--expense)"></i>Deseos ${pct(d.deseo, 0)}</span><span><i style="background:var(--income)"></i>Ahorro ${pct(d.ahorro, 0)}</span></div>`
        : '<p class="muted">Registra ingresos reales para ver la distribución.</p>'}
        <h3 style="margin-top:20px">Ejecución por mes (gasto real ÷ plan)</h3>
        ${barChart([{ name: 'Ejecución %', color: 'var(--accent)', values: range(0, 11).map(m => agg.monthsWithData.has(m) && agg.P.gasto[m] ? agg.R.gasto[m] / agg.P.gasto[m] * 100 : 0) }], MONTHS_SHORT, { height: 200, format: v => v.toFixed(1) + ' %' })}
      </div>
    </div>
    <div class="card"><h3>Control por categoría — semáforo</h3>
      <div class="table-wrap"><table><thead><tr><th>Categoría</th><th class="left">Tipo</th><th>Plan</th><th>Real</th><th>Diferencia</th><th>Ejecución</th><th style="min-width:140px"></th><th>Estado</th></tr></thead><tbody>
      ${k.cats.sort((a, b) => (b.exec === Infinity ? 1e9 : b.exec || 0) - (a.exec === Infinity ? 1e9 : a.exec || 0)).map(x => `<tr>
        <td>${esc(x.cat.name)}</td><td class="left">${x.cat.type === 'ahorro' ? 'Ahorro' : GROUPS[x.cat.group]}</td><td>${money(x.plan)}</td><td>${money(x.real)}</td>
        <td class="${(x.cat.type === 'ahorro' ? x.diff >= 0 : x.diff <= 0) ? 'pos' : 'neg'}">${money(x.diff)}</td>
        <td>${x.exec == null ? '—' : x.exec === Infinity ? 'Sin plan' : (x.exec * 100).toFixed(0) + ' %'}</td>
        <td><div class="bar" style="margin:0"><span style="width:${Math.min(100, (x.exec === Infinity ? 1 : x.exec || 0) * 100)}%;background:${colorOf(x.status)}"></span></div></td>
        <td>${badge(x.status, STATUS_TEXT[x.status])}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="card"><h3>Tablero mensual de KPI</h3>
      <div class="table-wrap"><table><thead><tr><th>Indicador</th>${MONTHS_SHORT.map(m => `<th>${m}</th>`).join('')}</tr></thead><tbody>
        ${['Ejecución del presupuesto de gastos', 'Cumplimiento de ingresos', 'Tasa de ahorro real', 'Cumplimiento del ahorro programado', 'Gasto discrecional (deseos)', 'Peso de gastos fijos', 'Precisión de la planificación'].map(boardRow).join('')}
      </tbody></table></div></div>`;
}

/* ---------- Configuración ---------- */
function renderConfig() {
  const s = state.settings;
  const currencies = ['USD', 'EUR', 'COP', 'MXN', 'CLP', 'ARS', 'PEN', 'BOB', 'UYU', 'PYG', 'GTQ', 'CRC', 'DOP', 'VES', 'BRL'];
  $('#view-config').innerHTML = `
    <div class="card"><h2>Parámetros</h2>
      <div class="form-row">
        <label class="field">Moneda<select data-setting="currency">${currencies.map(c => `<option ${c === s.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="field">Meta de tasa de ahorro (%)<input type="number" min="0" max="100" data-setting="savingsGoal" value="${s.savingsGoal}"></label>
        <label class="field">Tolerancia de desviación (%)<input type="number" min="0" max="50" data-setting="tolerance" value="${s.tolerance}"></label>
        <label class="field">Saldo inicial fondo de emergencia<input type="number" min="0" step="any" data-setting="emergencyFund" value="${s.emergencyFund}"></label>
      </div></div>
    <div class="card"><div class="card-head"><h2>Categorías</h2><button class="btn primary" data-action="add-cat">+ Nueva categoría</button></div>
      <p class="small muted" style="margin-top:0">El tipo y la clasificación (necesidad/deseo, fijo/variable) alimentan los KPI. Una categoría de ahorro cuyo nombre contenga "emergencia" se usa para la cobertura del fondo de emergencia.</p>
      <div class="table-wrap"><table><thead><tr><th>Nombre</th><th class="left">Tipo</th><th class="left">Clasificación</th><th class="left">Fijo</th><th></th></tr></thead><tbody>
      ${state.categories.map(c => `<tr>
        <td><input type="text" data-catfield="name" data-id="${c.id}" value="${esc(c.name)}" style="min-width:240px"></td>
        <td class="left"><select data-catfield="type" data-id="${c.id}">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === c.type ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td class="left">${c.type === 'gasto' ? `<select data-catfield="group" data-id="${c.id}">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}" ${k === c.group ? 'selected' : ''}>${v}</option>`).join('')}</select>` : '<span class="muted">—</span>'}</td>
        <td class="left"><input type="checkbox" data-catfield="fixed" data-id="${c.id}" ${c.fixed ? 'checked' : ''}></td>
        <td><button class="btn sm danger" data-action="del-cat" data-id="${c.id}">Eliminar</button></td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="card"><h2>Datos</h2>
      <p class="small muted" style="margin-top:0">Los datos se guardan en este navegador. Exporta una copia de respaldo con regularidad.</p>
      <div class="btn-row">
        <button class="btn" data-action="export-json">Exportar respaldo (JSON)</button>
        <label class="btn">Importar respaldo<input type="file" id="import-file" accept=".json,application/json" hidden></label>
        <button class="btn" data-action="export-csv">Exportar movimientos (CSV)</button>
        <button class="btn" data-action="export-plan-csv">Exportar plan (CSV)</button>
        <button class="btn" data-action="load-example">Cargar datos de ejemplo</button>
        <button class="btn danger" data-action="reset">Borrar todo</button>
      </div></div>`;
}
