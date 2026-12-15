'use strict';

/* ---------- Resumen ---------- */
function renderResumen(agg) {
  const { P, R, cutoff } = agg;
  const all = range(0, 11), ytd = cutoff >= 0 ? range(0, cutoff) : [];
  const k = computeKPIs(state, agg, cutoff >= 0 ? ytd : all, money);
  const proj = k.kpis.find(x => x.name.startsWith('Proyección'));
  const noPlan = state.categories.every(c => state.plan[c.id].every(v => !v));
  const label = cutoff >= 0 ? `Real Ene–${MONTHS_SHORT[cutoff]}` : 'Sin registros reales aún';

  const stat = (lbl, plan, real, cls) => `<div class="stat"><div class="label">${lbl}</div>
    <div class="value ${cls || ''}">${money(plan)}</div>
    <div class="hint">Plan anual · ${label}: <b>${money(real)}</b></div></div>`;

  const cumP = [], cumR = [];
  all.reduce((a, m) => { cumP.push(a + P.balance[m] + P.ahorro[m]); return a + P.balance[m] + P.ahorro[m]; }, 0);
  all.reduce((a, m) => { const v = a + R.balance[m] + R.ahorro[m]; cumR.push(m <= cutoff ? v : null); return v; }, 0);

  const row = (name, arrP, arrR, invert) => {
    const tP = sumOver(arrP, all), tR = sumOver(arrR, all);
    return `<tr class="group-row"><td colspan="14">${name}</td></tr>
      <tr><td>Plan</td>${all.map(m => `<td>${money(arrP[m])}</td>`).join('')}<td><b>${money(tP)}</b></td></tr>
      <tr><td>Real</td>${all.map(m => `<td>${agg.monthsWithData.has(m) ? money(arrR[m]) : '<span class="muted">—</span>'}</td>`).join('')}<td><b>${money(tR)}</b></td></tr>
      <tr><td>Diferencia</td>${all.map(m => {
        if (!agg.monthsWithData.has(m)) return '<td class="muted">—</td>';
        const d = arrR[m] - arrP[m];
        return `<td class="${(invert ? d <= 0 : d >= 0) ? 'pos' : 'neg'}">${money(d)}</td>`;
      }).join('')}<td></td></tr>`;
  };

  $('#view-resumen').innerHTML = `
    ${state.isExample ? `<div class="notice"><div><b>Estás viendo datos de ejemplo.</b> Explora las pestañas y, cuando quieras, empieza tu propio presupuesto 2027 (se conservan las categorías, con montos en cero).</div>
      <button class="btn primary" data-action="start-own">Empezar mi presupuesto</button></div>`
    : noPlan ? `<div class="notice"><div><b>¡Bienvenido!</b> Programa tu presupuesto en <i>Planificación</i> y registra lo real en <i>Movimientos</i>.</div>
      <button class="btn" data-goto="plan">Ir a Planificación</button></div>` : ''}
    <div class="grid grid-4" style="margin-bottom:18px">
      ${stat('Ingresos', P.ingreso.reduce((a, b) => a + b, 0), sumOver(R.ingreso, ytd))}
      ${stat('Gastos', P.gasto.reduce((a, b) => a + b, 0), sumOver(R.gasto, ytd))}
      ${stat('Ahorro e inversión', P.ahorro.reduce((a, b) => a + b, 0), sumOver(R.ahorro, ytd))}
      <div class="stat"><div class="label">Proyección de saldo libre al cierre</div>
        <div class="value ${proj.status === 'bad' ? 'neg' : 'pos'}">${proj.value}</div>
        <div class="hint">${proj.target}</div></div>
    </div>
    <div class="grid grid-2">
      <div class="card"><h3>Gastos mensuales: plan vs. real</h3>
        ${barChart([{ name: 'Plan', color: 'var(--plan)', values: P.gasto }, { name: 'Real', color: 'var(--expense)', values: all.map(m => agg.monthsWithData.has(m) ? R.gasto[m] : 0) }], MONTHS_SHORT, { format: money })}</div>
      <div class="card"><h3>Ahorro acumulado (ingresos − gastos)</h3>
        ${lineChart([{ name: 'Plan', color: 'var(--plan)', values: cumP, dashed: true }, { name: 'Real', color: 'var(--saving)', values: cumR }], MONTHS_SHORT, { format: money })}</div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Vista anual 2027 — todos los meses</h2>
        <span class="small muted">Saldo libre = ingresos − gastos − ahorro programado</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Concepto</th>${MONTHS_SHORT.map(m => `<th>${m}</th>`).join('')}<th>Total</th></tr></thead>
        <tbody>
          ${row('Ingresos', P.ingreso, R.ingreso, false)}
          ${row('Gastos', P.gasto, R.gasto, true)}
          ${row('Ahorro e inversión', P.ahorro, R.ahorro, false)}
          ${row('Saldo libre', P.balance, R.balance, false)}
          <tr class="total-row"><td>Estado del mes</td>${all.map(m => `<td>${badge(monthStatus(agg, m), STATUS_TEXT[monthStatus(agg, m)])}</td>`).join('')}<td></td></tr>
        </tbody></table></div>
    </div>
    <div class="card"><div class="card-head"><h3>Indicadores clave (${cutoff >= 0 ? 'acumulado Ene–' + MONTHS_SHORT[cutoff] : 'plan anual'})</h3>
      <button class="btn sm" data-goto="kpi">Ver todos los KPI →</button></div>
      <div class="grid grid-4">${k.kpis.slice(0, 4).map(kpiCard).join('')}</div></div>`;
}

/* ---------- Meses ---------- */
function renderMeses(agg) {
  const { P, R } = agg;
  $('#view-meses').innerHTML = `
    <div class="card-head"><h2>Los 12 meses de 2027</h2><span class="small muted">Haz clic en un mes para ver el detalle por categoría y registrar movimientos</span></div>
    <div class="grid grid-3">${range(0, 11).map(m => {
      const st = monthStatus(agg, m), has = agg.monthsWithData.has(m);
      return `<div class="card month-card" data-month="${m}" style="margin:0">
        <div class="m-title"><h3>${MONTHS[m]}</h3>${badge(st, STATUS_TEXT[st])}</div>
        <div class="kv"><span>Ingresos</span><span>${money(R.ingreso[m])} / ${money(P.ingreso[m])}</span></div>
        ${progress(R.ingreso[m], P.ingreso[m], true)}
        <div class="kv"><span>Gastos</span><span>${money(R.gasto[m])} / ${money(P.gasto[m])}</span></div>
        ${progress(R.gasto[m], P.gasto[m], false)}
        <div class="kv"><span>Ahorro</span><span>${money(R.ahorro[m])} / ${money(P.ahorro[m])}</span></div>
        ${progress(R.ahorro[m], P.ahorro[m], true)}
        <div class="kv"><span><b>Saldo libre</b></span><span>${has ? signed(R.balance[m]) : '<span class="muted">—</span>'} <span class="muted small">(plan ${money(P.balance[m])})</span></span></div>
      </div>`;
    }).join('')}</div>`;
}

function renderMonthModal(agg, m) {
  const { P, R, realByCat } = agg;
  const txs = state.transactions.filter(t => monthOf(t.date) === m).sort((a, b) => a.date.localeCompare(b.date));
  const rows = Object.keys(TYPES).map(type => {
    const cats = state.categories.filter(c => c.type === type);
    if (!cats.length) return '';
    return `<tr class="group-row"><td colspan="5">${TYPES[type]}</td></tr>` + cats.map(c => {
      const p = state.plan[c.id][m], r = realByCat[c.id][m], d = r - p;
      const good = type === 'gasto' ? d <= 0 : d >= 0;
      return `<tr><td>${esc(c.name)}</td><td>${money(p)}</td><td>${money(r)}</td><td class="${good ? 'pos' : 'neg'}">${money(d)}</td>
        <td>${p ? (r / p * 100).toFixed(0) + ' %' : '—'}</td></tr>`;
    }).join('');
  }).join('');
  const day = `${YEAR}-${String(m + 1).padStart(2, '0')}-01`;
  $('#modal-content').innerHTML = `
    <h2>${MONTHS[m]} 2027</h2>
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="stat"><div class="label">Ingresos</div><div class="value">${money(R.ingreso[m])}</div><div class="hint">Plan ${money(P.ingreso[m])}</div></div>
      <div class="stat"><div class="label">Gastos</div><div class="value">${money(R.gasto[m])}</div><div class="hint">Plan ${money(P.gasto[m])}</div></div>
      <div class="stat"><div class="label">Ahorro</div><div class="value">${money(R.ahorro[m])}</div><div class="hint">Plan ${money(P.ahorro[m])}</div></div>
      <div class="stat"><div class="label">Saldo libre</div><div class="value">${signed(R.balance[m])}</div><div class="hint">Plan ${money(P.balance[m])}</div></div>
    </div>
    <h3>Registrar movimiento</h3>
    ${txForm('modal', day, day, `${YEAR}-${String(m + 1).padStart(2, '0')}-${new Date(YEAR, m + 1, 0).getDate()}`)}
    <h3 style="margin-top:18px">Detalle por categoría</h3>
    <div class="table-wrap"><table><thead><tr><th>Categoría</th><th>Plan</th><th>Real</th><th>Diferencia</th><th>Ejecución</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3 style="margin-top:18px">Movimientos del mes (${txs.length})</h3>
    ${txTable(txs)}`;
  $('#modal').classList.remove('hidden');
}
