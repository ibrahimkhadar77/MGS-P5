/* Data-quality layer: observer-name cleanup + data-quality flags.
   Loaded before app.js. app.js calls DQ.process(rows) on load and DQ.render(rows) after render. */
(function(){
  // Curated merges (key = lowercase cleaned name). Only clear same-person variants are merged automatically;
  // anything ambiguous is listed under "Possible duplicates" instead of being merged.
  var ALIASES = {
    'sk abdul quadir':'Abdul Quadir',
    'mujib':'Mujib Ur Rehman','mujib rehman':'Mujib Ur Rehman',
    'mushtaq':'Sayed Mushtaq Hussain','mushtaq hussain':'Sayed Mushtaq Hussain','sayed mushtaq':'Sayed Mushtaq Hussain','sayed mushtaq h':'Sayed Mushtaq Hussain',
    'baseer':'Sayed Baseer Hussain','sayed baseer':'Sayed Baseer Hussain',
    'muhammed asghar ali':'Muhammad Asghar Ali','muhammed asghat ali':'Muhammad Asghar Ali',
    'raf romero':'Raf Bonlou J. Romero','raf bonlou romero':'Raf Bonlou J. Romero',
    'sadiq safwan':'Sadiq Hussain Safwan',
    'muzahir':'Muzahir Ali',
    'sheryar nisar':'Sheryar Nisar Ahmed',
    'vishnu dev k':'Vishnu Dev',
    'md. naushad alam':'Naushad Alam','md naushad alam':'Naushad Alam'
  };

  function titleCase(s){
    return s.toLowerCase().replace(/(^|[\s.\-'])([a-z])/g, function(m, p, c){ return p + c.toUpperCase(); });
  }

  function cleanName(raw){
    var s = String(raw == null ? '' : raw).trim();
    if(!s) return 'Unknown';
    if(s.indexOf('/') > -1) s = s.split('/')[0];                       // "Truck driver Sana Ullah # 1 /flag man X" -> first person
    s = s.replace(/^\s*name\s*:\s*/i, '')                              // "Name: X"
         .replace(/\b(iqama|bq\s*id|id)\s*[:#]?\s*\d+/ig, ' ')         // "IQAMA: 2595..", "BQ ID:4482"
         .replace(/\bbq\s*#?\s*\d+/ig, ' ')
         .replace(/#\s*\d+/g, ' ')                                    // "#90124"
         .replace(/[:]\s*\d{3,}/g, ' ')                               // ": 2507481014"
         .replace(/\b\d{3,}\b/g, ' ')                                 // bare ID numbers
         .replace(/\b(truck driver|flag man|hse supervisor|hse officer|supervisor)\b/ig, ' ')
         .replace(/^\s*(mr|mrs|ms|eng)\b[.\s]*/i, '')                 // "Mr. X", "Mr .X"
         .replace(/[:;,]+\s*$/g, ' ')
         .replace(/\s+/g, ' ').trim();
    if(!s) return 'Unknown';
    var key = titleCase(s).toLowerCase();
    if(ALIASES[key]) return ALIASES[key];
    return titleCase(s);
  }

  function lev(a, b){
    var m = a.length, n = b.length, i, j, prev = [], cur;
    for(j = 0; j <= n; j++) prev[j] = j;
    for(i = 1; i <= m; i++){
      cur = [i];
      for(j = 1; j <= n; j++){
        cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function process(rows){
    var now = new Date();
    return rows.map(function(r){
      var o = {}; for(var k in r) o[k] = r[k];
      o.observerRaw = r.observer;
      o.observer = cleanName(r.observer);
      return o;
    });
  }

  function analyse(rows){
    var now = new Date(), future = [], noSev = [], merged = {}, counts = {};
    rows.forEach(function(r){
      counts[r.observer] = (counts[r.observer] || 0) + 1;
      var d = (typeof parseDate === 'function') ? parseDate(r.dateObs) : null;
      if(d && d > now) future.push(r);
      if(r.severity === null && !isPositive(r.type)) noSev.push(r);
      var raw = String(r.observerRaw == null ? '' : r.observerRaw).trim();
      if(raw && raw !== r.observer){
        var key = r.observer + '\u0001' + raw;
        merged[key] = merged[key] || {from: raw, to: r.observer, n: 0};
        merged[key].n++;
      }
    });
    var names = Object.keys(counts).filter(function(n){ return n !== 'Unknown'; });
    var possible = [];
    for(var i = 0; i < names.length; i++){
      for(var j = i + 1; j < names.length; j++){
        var a = names[i].toLowerCase(), b = names[j].toLowerCase();
        var ta = a.split(' '), tb = b.split(' ');
        var small = ta.length <= tb.length ? ta : tb, big = ta.length <= tb.length ? tb : ta;
        var subset = small.every(function(t){ return big.indexOf(t) > -1; });
        var close = Math.abs(a.length - b.length) <= 2 && lev(a, b) <= 2;
        if(subset || close) possible.push([names[i], names[j]]);
      }
    }
    return {future: future, noSev: noSev, merged: Object.keys(merged).map(function(k){ return merged[k]; }).sort(function(x, y){ return y.n - x.n; }), possible: possible, counts: counts};
  }

  function ensureTab(){
    if(document.querySelector('.tab-btn[data-tab="dataquality"]')) return;
    var tabs = document.querySelector('.tabs'), panels = document.querySelector('.tab-panels');
    if(!tabs || !panels) return;
    var btn = document.createElement('button');
    btn.className = 'tab-btn'; btn.setAttribute('data-tab', 'dataquality'); btn.textContent = 'Data Quality';
    tabs.appendChild(btn);
    var pane = document.createElement('div');
    pane.className = 'tab-content'; pane.setAttribute('data-tab', 'dataquality');
    pane.innerHTML = '<div class="t-panel"><div class="panel-head"><div class="panel-head-main">' +
      '<svg class="ic" style="width:14px;height:14px" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/></svg>Data Quality</div></div>' +
      '<p class="hint">Entries that may distort counts &mdash; click a row to filter to it. Name variants are merged automatically; possible duplicates are only flagged.</p>' +
      '<div class="attn-summary" id="dqSummary"></div><div class="attn-list" id="dqList"></div></div>';
    panels.appendChild(pane);
  }

  function render(rows){
    ensureTab();
    var list = document.getElementById('dqList'), sum = document.getElementById('dqSummary');
    if(!list || !sum) return;
    var a = analyse(rows), esc = escapeHtml, html = '';
    sum.innerHTML =
      '<span class="attn-summary-chip ' + (a.future.length ? 'crit' : 'ok') + '">' + a.future.length + ' Future-dated</span>' +
      '<span class="attn-summary-chip ' + (a.noSev.length ? 'warn' : 'ok') + '">' + a.noSev.length + ' Missing severity</span>' +
      '<span class="attn-summary-chip ok">' + a.merged.reduce(function(s, m){ return s + m.n; }, 0) + ' Names cleaned</span>' +
      '<span class="attn-summary-chip ' + (a.possible.length ? 'warn' : 'ok') + '">' + a.possible.length + ' Possible duplicates</span>';
    a.future.forEach(function(r){
      html += '<div class="attn-row crit" data-loc="' + esc(normLoc(r.location)) + '"><span class="attn-badge">FUTURE DATE</span>' +
        '<span class="attn-meta"><b>' + esc((r.dateObs || '').split(' ')[0]) + '</b> &middot; ' + esc(r.location || '—') + ' &middot; ' + esc(r.observer) + '</span>' +
        '<span class="attn-days">check date</span></div>';
    });
    a.possible.forEach(function(p){
      html += '<div class="attn-row warn" data-obs="' + esc(p[0]) + '"><span class="attn-badge">POSSIBLE DUPLICATE</span>' +
        '<span class="attn-meta"><b>' + esc(p[0]) + '</b> (' + a.counts[p[0]] + ') &harr; <b>' + esc(p[1]) + '</b> (' + a.counts[p[1]] + ')</span>' +
        '<span class="attn-days">review</span></div>';
    });
    var shown = a.noSev.slice(0, 30);
    shown.forEach(function(r){
      html += '<div class="attn-row warn" data-loc="' + esc(normLoc(r.location)) + '"><span class="attn-badge">NO SEVERITY</span>' +
        '<span class="attn-meta"><b>' + esc(r.location || '—') + '</b> &middot; ' + esc(r.observer) + ' &middot; ' + esc((r.what || '').slice(0, 45)) + '</span>' +
        '<span class="attn-days">' + esc((r.dateObs || '').split(' ')[0]) + '</span></div>';
    });
    if(a.noSev.length > shown.length) html += '<div class="attn-empty">+ ' + (a.noSev.length - shown.length) + ' more rows without severity (non-positive observations).</div>';
    a.merged.forEach(function(m){
      html += '<div class="attn-row warn" data-obs="' + esc(m.to) + '"><span class="attn-badge">NAME MERGED</span>' +
        '<span class="attn-meta"><b>' + esc(m.from) + '</b> &rarr; <b>' + esc(m.to) + '</b></span><span class="attn-days">' + m.n + ' row' + (m.n > 1 ? 's' : '') + '</span></div>';
    });
    list.innerHTML = html || '<div class="attn-empty">No data-quality issues found.</div>';
    Array.prototype.forEach.call(list.querySelectorAll('.attn-row'), function(el){
      el.addEventListener('click', function(){
        var obs = el.getAttribute('data-obs'), loc = el.getAttribute('data-loc');
        if(obs) FILTERS.observer = obs; else if(loc) FILTERS.location = loc;
        renderAll();
        var b = document.querySelector('.tab-btn[data-tab="log"]'); if(b) b.click();
      });
    });
  }

  ensureTab();
  window.DQ = {process: process, render: render, cleanName: cleanName, analyse: analyse};
})();
