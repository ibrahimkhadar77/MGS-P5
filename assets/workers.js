/* Reporting by group: HSE team, site supervision and workers. Adds one panel to the Reporters & Designation tab. */
(function(){
  'use strict';
  var HSE = ['hse officer','hse supervisor','sms coordinator','safety officer','hse manager','hse manger','deputy hse manager','dupty manager hse','assistant hse manager'];
  var SUP = ['construction manager','cm','site supervisor / engineer','foreman','civil foreman','civil supervisor','work permit reciever','work permit receiver'];
  var COL = {'HSE team': '#1f4e79', 'Site supervision': '#0e9aa7', 'Workers': '#2e9e5b'};
  var chart = null;
  function groupOf(d){ var k = String(d || '').trim().toLowerCase(); return HSE.indexOf(k) > -1 ? 'HSE team' : SUP.indexOf(k) > -1 ? 'Site supervision' : 'Workers'; }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function build(){
    if(document.getElementById('grpPanel')) return true;
    var tab = document.querySelector('.tab-content[data-tab="team"]'); if(!tab) return false;
    var css = document.createElement('style');
    css.textContent = '#grpPanel .g-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:20px;align-items:center}' +
      '#grpPanel .g-chart{position:relative;height:250px}#grpPanel .g-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}' +
      '#grpPanel .g-center b{font-size:26px;line-height:1}#grpPanel .g-center span{font-size:11px;opacity:.7}' +
      '#grpPanel .g-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;border:1px solid rgba(128,140,160,.25);margin-bottom:8px;border-left-width:4px}' +
      '#grpPanel .g-row .n{font-weight:700;font-size:20px;margin-left:auto}#grpPanel .g-row .l{font-weight:600}#grpPanel .g-row .s{font-size:12px;opacity:.7}' +
      '#grpPanel .g-sub{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin:14px 0 6px}' +
      '@media (max-width:760px){#grpPanel .g-wrap{grid-template-columns:1fr}}';
    document.head.appendChild(css);
    var p = document.createElement('div'); p.className = 't-panel'; p.id = 'grpPanel'; p.style.marginTop = '16px';
    p.innerHTML = '<div class="panel-head"><div class="panel-head-main">Reporting by Group</div></div>' +
      '<p class="hint">HSE team, site supervision and workers (firewatch, helpers, operators, flagmen, riggers, drivers)</p>' +
      '<div class="g-wrap"><div class="g-chart"><canvas id="grpChart"></canvas><div class="g-center"><b id="grpTot">0</b><span>observations</span></div></div>' +
      '<div><div id="grpRows"></div><div class="g-sub">Top worker reporters</div><div class="reporter-list" id="grpWorkers"></div></div></div>';
    var host = document.querySelector('.tab-panels'); if(!host || !host.parentNode) return false; host.parentNode.insertBefore(p, host.nextSibling); function sync(){ p.style.display = tab.classList.contains('active') ? '' : 'none'; } sync(); new MutationObserver(sync).observe(tab, {attributes: true, attributeFilter: ['class']});
    return true;
  }
  function render(){
    if(!build()) return;
    var rows = (typeof getFilteredRows === 'function') ? getFilteredRows() : [];
    var names = ['HSE team', 'Site supervision', 'Workers'], c = {'HSE team': 0, 'Site supervision': 0, 'Workers': 0}, pos = {'HSE team': 0, 'Site supervision': 0, 'Workers': 0}, wk = {};
    rows.forEach(function(r){ var g = groupOf(r.designation); c[g]++; if(/positive/i.test(r.type || '')) pos[g]++; if(g === 'Workers' && r.observer && r.observer !== 'Unknown') wk[r.observer] = (wk[r.observer] || 0) + 1; });
    var tot = rows.length;
    document.getElementById('grpTot').textContent = tot.toLocaleString();
    document.getElementById('grpRows').innerHTML = names.map(function(n){ var pc = tot ? Math.round(c[n] * 1000 / tot) / 10 : 0; return '<div class="g-row" style="border-left-color:' + COL[n] + '"><div><div class="l">' + n + '</div><div class="s">' + pc + '% of observations, ' + pos[n] + ' positive</div></div><div class="n" style="color:' + COL[n] + '">' + c[n].toLocaleString() + '</div></div>'; }).join('');
    var top = Object.keys(wk).map(function(k){ return [k, wk[k]]; }).sort(function(a, b){ return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).slice(0, 5);
    document.getElementById('grpWorkers').innerHTML = top.length ? top.map(function(t, i){ return '<div class="rep-row" data-name="' + esc(t[0]) + '"><div class="rep-rank ' + (i === 0 ? 'gold' : '') + '">' + (i + 1) + '</div><div class="rep-name">' + esc(t[0]) + '</div><div class="rep-count">' + t[1] + ' reports</div></div>'; }).join('') : '<p class="hint">No worker-raised observations in this selection.</p>';
    if(typeof Chart === 'undefined') return;
    var data = names.map(function(n){ return c[n]; }), colors = names.map(function(n){ return COL[n]; });
    if(chart){ chart.data.datasets[0].data = data; chart.update(); return; }
    var ctx = document.getElementById('grpChart');
    chart = new Chart(ctx, {type: 'doughnut', data: {labels: names, datasets: [{data: data, backgroundColor: colors, borderWidth: 2, borderColor: 'rgba(255,255,255,.9)'}]}, options: {responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: {legend: {position: 'bottom', labels: {color: getComputedStyle(document.body).color, usePointStyle: true, boxWidth: 8}}}}});
  }
  if(typeof window.renderAll === 'function'){ var orig = window.renderAll; window.renderAll = function(){ var r = orig.apply(this, arguments); try{ render(); }catch(e){ console.error(e); } return r; }; }
  function boot(){ try{ render(); }catch(e){} }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
