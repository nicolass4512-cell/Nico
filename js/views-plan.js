'use strict';

/* ---------- Planificación ---------- */
function renderPlan(agg) {
  const all = range(0, 11);
  const groupRows = type => {
    const cats = state.categories.filter(c => c.type === type);
    const sub = all.map(m => cats.reduce((a, c) => a + state.plan[c.id][m], 0));
    return `<tr class="group-row"><td>${TYPES[type]}</td>${sub.map((v, m) => `<td data-sub="${type}-${m}">${money(v)}</td>`).join('')}<td data-sub="${type}-t">${money(sub.reduce((a, b) => a + b, 0))}</td><td></td></tr>` +
      cats.map(c => `<tr><td title="${esc(c.name)}">${esc(c.name)}${c.fixed ? ' <span class="badge none">fijo</span>' : ''}${c.group === 'deseo' ? ' <span class="badge warn">deseo</span>' : ''}</td>
        ${all.map(m => `<td><input type="number" min="0" step="any" data-cat="${c.id}" data-m="${m}" value="${state.plan[c.id][m] || ''}" placeholder="0"></td>`).join('')}
        <td data-rowtot="${c.id}"><b>${money(state.plan[c.id].reduce((a, b) => a + b, 0))}</b></td>
        <td><button class="btn sm" data-action="repeat-row" data-cat="${c.id}" title="Copiar el valor de enero a todos los meses">Repetir ene.</button></td></tr>`).join('');
  };
  $('#view-plan').innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Programación mensual del presupuesto 2027</h2>
        <div class="btn-row">
          <button class="btn" data-action="copy-jan">Copiar enero a todo el año</button>
          <button class="btn" data-action="increase">Aplicar incremento %</button>
          <button class="btn" data-action="fit-real" ${agg.cutoff < 0 || agg.cutoff >= 11 ? 'disabled' : ''}>Ajustar al promedio real</button>
        </div></div>
      <p class="small muted" style="margin-top:0">Escribe el monto planificado de cada categoría para cada mes. Los cambios se guardan automáticamente.
        "Ajustar al promedio real" reemplaza el plan de los meses sin registros por el promedio real de las categorías variables.</p>
      <div class="table-wrap plan-table"><table>
        <thead><tr><th>Categoría</th>${MONTHS_SHORT.map(m => `<th>${m}</th>`).join('')}<th>Total</th><th></th></tr></thead>
        <tbody>${groupRows('ingreso')}${groupRows('gasto')}${groupRows('ahorro')}
          <tr class="total-row"><td>Saldo libre planificado</td>${all.map(m => `<td data-bal="${m}">${signed(agg.P.balance[m])}</td>`).join('')}<td data-bal="t">${signed(agg.P.balance.reduce((a, b) => a + b, 0))}</td><td></td></tr>
        </tbody></table></div>
    </div>`;
}

function refreshPlanTotals() {
  const agg = aggregate(state);
  state.categories.forEach(c => {
    const el = document.querySelector(`[data-rowtot="${c.id}"]`);
    if (el) el.innerHTML = `<b>${money(state.plan[c.id].reduce((a, b) => a + b, 0))}</b>`;
  });
  Object.keys(TYPES).forEach(type => {
    let t = 0;
    for (let m = 0; m < 12; m++) {
      t += agg.P[type][m];
      const el = document.querySelector(`[data-sub="${type}-${m}"]`);
      if (el) el.textContent = money(agg.P[type][m]);
    }
    const el = document.querySelector(`[data-sub="${type}-t"]`);
    if (el) el.textContent = money(t);
  });
  for (let m = 0; m < 12; m++) { const el = document.querySelector(`[data-bal="${m}"]`); if (el) el.innerHTML = signed(agg.P.balance[m]); }
  const el = document.querySelector('[data-bal="t"]');
  if (el) el.innerHTML = signed(agg.P.balance.reduce((a, b) => a + b, 0));
}
