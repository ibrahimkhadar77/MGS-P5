/* Period presets + designed PDF report. Loaded after app.js. Does not change app.js. */
(function(){
  'use strict';
  var DAY = 86400000;
  var PERIOD = null;            // {key,label,from,to} (ms) or null = all time
  var HSE_TEAM = ['HSE Officer','HSE Supervisor','SMS Coordinator','Safety Officer'];
  var SUPERVISION = ['Site Supervisor / Engineer','Foreman','Work Permit Reciever','Work Permit Receiver'];

  function ts(r){ if(r._ts===undefined){ var t = new Date(r.dateObs).getTime(); r._ts = isNaN(t) ? null : t; } return r._ts; }
  function startOfDay(d){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function endOfDay(d){ return startOfDay(d) + DAY - 1; }
  function fmt(d){ return new Date(d).toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric'}); }
  function pct(a, b){ return b ? Math.round(a * 1000 / b) / 10 : 0; }
  function isPos(r){ return /positive/i.test(r.type || ''); }
  function isAct(r){ return /unsafe act/i.test(r.type || ''); }
  function isCond(r){ return /unsafe condition/i.test(r.type || ''); }
  function isOpen(r){ return /open/i.test(r.status || '') || (typeof isOpenStatus === 'function' && isOpenStatus(r.status)); }
  function inRange(r, p){ var t = ts(r); return t !== null && (!p || (t >= p.from && t <= p.to)); }

  function presetRange(key){
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    if(key === 'month') return {from: new Date(y, m, 1).getTime(), to: endOfDay(now), label: now.toLocaleDateString('en-GB', {month:'long', year:'numeric'}) + ' (to date)'};
    if(key === 'lastmonth') { var a = new Date(y, m - 1, 1), b = new Date(y, m, 0); return {from: a.getTime(), to: endOfDay(b), label: a.toLocaleDateString('en-GB', {month:'long', year:'numeric'})}; }
    if(key === '30') return {from: startOfDay(new Date(Date.now() - 29 * DAY)), to: endOfDay(now), label: 'Last 30 days'};
    if(key === '90') return {from: startOfDay(new Date(Date.now() - 89 * DAY)), to: endOfDay(now), label: 'Last 90 days'};
    if(key === 'ytd') return {from: new Date(y, 0, 1).getTime(), to: endOfDay(now), label: 'Year to date ' + y};
    return null;
  }
  function setPeriod(key, custom){
    var p = null;
    if(key === 'custom' && custom) p = {from: custom.from, to: custom.to, label: fmt(custom.from) + ' – ' + fmt(custom.to)};
    else if(key !== 'all') p = presetRange(key);
    if(p) p.key = key;
    PERIOD = p;
    window.__period = p;
    paintChips();
    try{ renderAll(); }catch(e){}
  }

  var origGet = window.getFilteredRows;
  if(typeof origGet === 'function'){
    window.getFilteredRows = function(){
      var rows = origGet.apply(this, arguments);
      return PERIOD ? rows.filter(function(r){ return inRange(r, PERIOD); }) : rows;
    };
  }

  var CHIPS = [['all','All time'],['month','This month'],['lastmonth','Last month'],['30','Last 30 days'],['90','Last 90 days'],['ytd','Year to date']];
  function paintChips(){
    var bar = document.getElementById('periodBar'); if(!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('[data-p]'), function(b){
      b.classList.toggle('on', (PERIOD ? PERIOD.key : 'all') === b.getAttribute('data-p'));
    });
    var lbl = bar.querySelector('.p-label'); if(lbl) lbl.textContent = PERIOD ? PERIOD.label : 'All data';
  }
  function buildUI(){
    if(document.getElementById('periodBar')) return;
    var css = document.createElement('style');
    css.textContent = '#periodBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 4px;font-size:12px}' +
      '#periodBar .p-title{font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px;opacity:.7;margin-right:2px}' +
      '#periodBar button.chip{border:1px solid rgba(128,140,160,.45);background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer}' +
      '#periodBar button.chip:hover{border-color:#0e9aa7}' +
      '#periodBar button.chip.on{background:#0e9aa7;border-color:#0e9aa7;color:#fff;font-weight:600}' +
      '#periodBar input[type=date]{border:1px solid rgba(128,140,160,.45);background:transparent;color:inherit;border-radius:8px;padding:4px 6px;font-size:12px}' +
      '#periodBar .p-label{margin-left:6px;font-weight:600;opacity:.85}' +
      '#periodBar button.rep{margin-left:auto;background:#0f2a47;color:#fff;border:0;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer;font-size:12px;letter-spacing:.03em}' +
      '#periodBar button.rep:hover{background:#0e9aa7}#periodBar button.rep[disabled]{opacity:.6;cursor:wait}';
    document.head.appendChild(css);
    var bar = document.createElement('div'); bar.id = 'periodBar';
    var h = '<span class="p-title">Period</span>';
    CHIPS.forEach(function(c){ h += '<button type="button" class="chip" data-p="' + c[0] + '">' + c[1] + '</button>'; });
    h += '<input type="date" id="pFrom" title="From"> <span>to</span> <input type="date" id="pTo" title="To"><button type="button" class="chip" data-p="custom">Apply</button>' +
         '<span class="p-label"></span><button type="button" class="rep" id="reportBtn">&#8681; Download Report (PDF)</button>';
    bar.innerHTML = h;
    var anchor = document.getElementById('clearFiltersBtn');
    var host = anchor ? (anchor.closest('.filters, .filter-bar, .toolbar') || anchor.parentNode) : null;
    if(host && host.parentNode) host.parentNode.insertBefore(bar, host.nextSibling);
    else { var tabs = document.querySelector('.tabs'); (tabs && tabs.parentNode ? tabs.parentNode : document.body).insertBefore(bar, tabs || document.body.firstChild); }
    bar.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      if(b.id === 'reportBtn') return generateReport(b);
      var k = b.getAttribute('data-p'); if(!k) return;
      if(k === 'custom'){
        var f = document.getElementById('pFrom').value, t = document.getElementById('pTo').value;
        if(!f || !t) { alert('Choose both a From and a To date.'); return; }
        var a = new Date(f + 'T00:00:00'), z = new Date(t + 'T00:00:00');
        if(z < a){ var x = a; a = z; z = x; }
        setPeriod('custom', {from: startOfDay(a), to: endOfDay(z)});
      } else setPeriod(k);
    });
    paintChips();
  }

  function groupOf(d){
    if(HSE_TEAM.indexOf(d) > -1) return 'HSE team';
    if(SUPERVISION.indexOf(d) > -1) return 'Site supervision';
    return 'Workers';
  }
  function countBy(rows, fn){ var m = {}; rows.forEach(function(r){ var k = fn(r); if(k == null || k === '') return; m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function(k){ return [k, m[k]]; }).sort(function(a, b){ return b[1] - a[1]; }); }
  function stats(rows, endTs){
    var tot = rows.length, open = rows.filter(isOpen).length, pos = rows.filter(isPos).length;
    var act = rows.filter(isAct).length, cond = rows.filter(isCond).length;
    var high = rows.filter(function(r){ return r.severity != null && Number(r.severity) >= 4; }).length;
    var old = rows.filter(function(r){ return isOpen(r) && endTs - ts(r) > 14 * DAY; }).length;
    return {tot: tot, open: open, closed: tot - open, pos: pos, act: act, cond: cond, high: high, old: old, closure: pct(tot - open, tot)};
  }
  function buildData(){
    var all = ALL_ROWS.filter(function(r){ return ts(r) !== null; });
    var minT = Math.min.apply(null, all.map(ts)), maxT = Math.max.apply(null, all.map(ts));
    var p = PERIOD ? {from: PERIOD.from, to: PERIOD.to, label: PERIOD.label} : {from: minT, to: Math.min(Date.now(), maxT), label: 'All data (' + fmt(minT) + ' – ' + fmt(Math.min(Date.now(), maxT)) + ')'};
    var rows = all.filter(function(r){ return inRange(r, p); });
    var span = p.to - p.from, prevRows = null;
    if(PERIOD){ var pf = p.from - (span + 1), pt = p.from - 1; prevRows = all.filter(function(r){ return ts(r) >= pf && ts(r) <= pt; }); }
    var s = stats(rows, p.to), ps = prevRows ? stats(prevRows, p.from - 1) : null;
    var days = Math.max(1, Math.round(span / DAY));
    var unit = days <= 45 ? 'day' : (days <= 200 ? 'week' : 'month');
    var buckets = {}, order = [];
    function bucketKey(t){
      var d = new Date(t);
      if(unit === 'day') return startOfDay(d);
      if(unit === 'week'){ var wd = (d.getDay() + 6) % 7; return startOfDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd)); }
      return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    }
    var cur = bucketKey(p.from), last = bucketKey(p.to);
    while(cur <= last){
      buckets[cur] = {act: 0, cond: 0, pos: 0, other: 0}; order.push(cur);
      var d2 = new Date(cur);
      cur = unit === 'day' ? cur + DAY : unit === 'week' ? cur + 7 * DAY : new Date(d2.getFullYear(), d2.getMonth() + 1, 1).getTime();
    }
    rows.forEach(function(r){ var k = bucketKey(ts(r)); var b = buckets[k]; if(!b) return; if(isPos(r)) b.pos++; else if(isAct(r)) b.act++; else if(isCond(r)) b.cond++; else b.other++; });
    var series = order.map(function(k){ var b = buckets[k]; return {t: k, act: b.act, cond: b.cond, pos: b.pos + 0, other: b.other}; });
    var cats = countBy(rows, function(r){ return r.category; });
    var locs = countBy(rows, function(r){ try{ return normLoc(r.location); }catch(e){ return r.location; } }).filter(function(x){ return x[0] && x[0] !== '—'; });
    var obs = countBy(rows, function(r){ return r.observer; }).filter(function(x){ return x[0] !== 'Unknown'; });
    var groups = countBy(rows, function(r){ return groupOf(r.designation || ''); });
    var sev = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, NA: 0};
    rows.forEach(function(r){ if(r.severity == null) sev.NA++; else sev[Math.min(5, Math.max(1, Number(r.severity)))]++; });
    var openRows = rows.filter(isOpen).sort(function(a, b){ return ts(a) - ts(b); });
    var positives = rows.filter(isPos).sort(function(a, b){ return ts(b) - ts(a); });
    var catOC = cats.slice(0, 7).map(function(c){ var rs = rows.filter(function(r){ return r.category === c[0]; }); var o = rs.filter(isOpen).length; return {name: c[0], open: o, closed: rs.length - o}; });
    return {p: p, rows: rows, s: s, ps: ps, unit: unit, series: series, cats: cats, locs: locs, obs: obs, groups: groups, sev: sev, openRows: openRows, positives: positives, catOC: catOC, days: days};
  }

  var C = {navy: [15, 42, 71], teal: [14, 154, 167], red: [214, 69, 69], amber: [242, 169, 0], green: [46, 158, 91], grey: [110, 122, 138], light: [243, 246, 250], line: [219, 226, 235], text: [32, 44, 60], white: [255, 255, 255]};
  function loadScript(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); }
  function ensureJsPdf(){ if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve(); return loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); }
  function clip(doc, s, w){ s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); if(doc.getTextWidth(s) <= w) return s; while(s.length > 1 && doc.getTextWidth(s + '…') > w) s = s.slice(0, -1); return s + '…'; }
  function wrap(doc, s, w, maxLines){ var lines = doc.splitTextToSize(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), w); if(maxLines && lines.length > maxLines){ lines = lines.slice(0, maxLines); lines[maxLines - 1] = clip(doc, lines[maxLines - 1] + ' …', w); } return lines; }
  function fill(doc, c){ doc.setFillColor(c[0], c[1], c[2]); }
  function stroke(doc, c){ doc.setDrawColor(c[0], c[1], c[2]); }
  function ink(doc, c){ doc.setTextColor(c[0], c[1], c[2]); }
  function font(doc, size, bold){ doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); }

  function sectionTitle(doc, x, y, w, t){ font(doc, 10.5, true); ink(doc, C.navy); doc.text(t.toUpperCase(), x, y); fill(doc, C.teal); doc.rect(x, y + 4, 26, 2, 'F'); stroke(doc, C.line); doc.setLineWidth(.6); doc.line(x + 30, y + 5, x + w, y + 5); return y + 18; }
  function kpi(doc, x, y, w, h, label, value, sub, color, delta){
    fill(doc, C.light); doc.roundedRect(x, y, w, h, 6, 6, 'F'); fill(doc, color); doc.roundedRect(x, y, 4, h, 2, 2, 'F');
    font(doc, 8, true); ink(doc, C.grey); doc.text(label.toUpperCase(), x + 14, y + 17);
    font(doc, 24, true); ink(doc, C.navy); doc.text(String(value), x + 14, y + 45);
    font(doc, 8, false); ink(doc, C.grey); doc.text(clip(doc, sub, (delta !== null && delta !== undefined) ? w - 88 : w - 22), x + 14, y + h - 10);
    if(delta !== null && delta !== undefined){
      var up = delta > 0, c = delta === 0 ? C.grey : up ? C.teal : C.amber; font(doc, 8.5, true); ink(doc, c);
      var t = (delta > 0 ? '+' : delta < 0 ? '-' : '') + Math.abs(delta) + '% vs prev.';
      doc.text(t, x + w - 10, y + h - 10, {align: 'right'});
    }
  }
  function stackedBars(doc, x, y, w, h, series, unit){
    var max = 1; series.forEach(function(s){ max = Math.max(max, s.act + s.cond + s.pos + s.other); });
    var ticks = 4, q = Math.max(1, Math.ceil(max / ticks)), mag = Math.pow(10, Math.floor(Math.log10(q))), nice = ticks * ([1, 2, 3, 4, 5, 6, 8, 10].map(function(m){ return m * mag; }).filter(function(v){ return v >= q; })[0] || q);
    font(doc, 7, false); ink(doc, C.grey); stroke(doc, C.line); doc.setLineWidth(.4);
    for(var i = 0; i <= ticks; i++){ var gy = y + h - h * i / ticks; doc.line(x + 22, gy, x + w, gy); doc.text(String(Math.round(nice * i / ticks)), x + 18, gy + 2.5, {align: 'right'}); }
    var n = series.length, gw = (w - 26) / n, bw = Math.max(1.5, Math.min(26, gw * 0.7));
    series.forEach(function(s, i){
      var bx = x + 26 + i * gw + (gw - bw) / 2, base = y + h; var parts = [[s.cond, C.amber], [s.act, C.red], [s.pos, C.green], [s.other, C.grey]];
      parts.forEach(function(pt){ if(!pt[0]) return; var bh = pt[0] / nice * h; fill(doc, pt[1]); doc.rect(bx, base - bh, bw, bh, 'F'); base -= bh; });
    });
    var every = Math.max(1, Math.ceil(n / 12)); font(doc, 7, false); ink(doc, C.grey);
    series.forEach(function(s, i){ if(i % every) return; var d = new Date(s.t); var lab = unit === 'month' ? d.toLocaleDateString('en-GB', {month: 'short', year: '2-digit'}) : d.toLocaleDateString('en-GB', {day: '2-digit', month: 'short'}); doc.text(lab, x + 26 + i * gw + gw / 2, y + h + 11, {align: 'center'}); });
  }
  function donut(doc, cx, cy, r, parts){
    var tot = parts.reduce(function(a, p){ return a + p[1]; }, 0) || 1, a0 = -Math.PI / 2;
    parts.forEach(function(p){
      if(!p[1]) return; var a1 = a0 + p[1] / tot * 2 * Math.PI; var steps = Math.max(6, Math.ceil((a1 - a0) / 0.05)); fill(doc, p[2]);
      var pts = [[cx + Math.cos(a0) * r, cy + Math.sin(a0) * r]]; for(var i = 1; i <= steps; i++){ var a = a0 + (a1 - a0) * i / steps; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      var lines = []; for(var j = 1; j < pts.length; j++) lines.push([pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]]);
      lines.push([cx - pts[pts.length - 1][0], cy - pts[pts.length - 1][1]]); doc.lines(lines, pts[0][0], pts[0][1], [1, 1], 'F', true); a0 = a1;
    });
    fill(doc, C.white); doc.circle(cx, cy, r * 0.62, 'F');
  }
  function hbars(doc, x, y, w, rowH, items, color, labelW, total){
    var max = Math.max.apply(null, items.map(function(i){ return i[1]; }).concat([1]));
    items.forEach(function(it, i){
      var yy = y + i * rowH; font(doc, 8, false); ink(doc, C.text); doc.text(clip(doc, it[0], labelW - 6), x, yy + rowH * 0.62);
      var bw = Math.max(2, (w - labelW - 46) * it[1] / max); fill(doc, C.light); doc.roundedRect(x + labelW, yy + 3, w - labelW - 46, rowH - 7, 2, 2, 'F'); fill(doc, color); doc.roundedRect(x + labelW, yy + 3, bw, rowH - 7, 2, 2, 'F');
      font(doc, 8, true); ink(doc, C.navy); doc.text(String(it[1]) + (total ? '  (' + Math.round(it[1] * 100 / total) + '%)' : ''), x + labelW + bw + 4, yy + rowH * 0.62);
    });
    return y + items.length * rowH;
  }
  function header(doc, W, D, first){
    if(first){
      fill(doc, C.navy); doc.rect(0, 0, W, 128, 'F'); fill(doc, C.teal); doc.rect(0, 128, W, 4, 'F');
      font(doc, 9, true); ink(doc, [150, 205, 214]); doc.text('BIN QURAYA COMPANY LTD.  ·  MASTER GAS SYSTEM III  ·  PACKAGE 05', 40, 36);
      font(doc, 27, true); ink(doc, C.white); doc.text('HSE Observation Report', 40, 72);
      font(doc, 11.5, false); ink(doc, [200, 214, 228]); doc.text('Safety performance summary  ·  ' + D.p.label, 40, 94);
      font(doc, 8.5, false); ink(doc, [150, 170, 192]); doc.text('Reporting window: ' + fmt(D.p.from) + ' – ' + fmt(D.p.to) + '   |   Generated ' + fmt(Date.now()), 40, 112);
    } else {
      fill(doc, C.navy); doc.rect(0, 0, W, 34, 'F'); fill(doc, C.teal); doc.rect(0, 34, W, 2, 'F');
      font(doc, 9, true); ink(doc, C.white); doc.text('HSE Observation Report', 40, 22); font(doc, 8.5, false); ink(doc, [170, 190, 210]); doc.text(D.p.label, W - 40, 22, {align: 'right'});
    }
  }
  function footer(doc, W, H, n, N){ stroke(doc, C.line); doc.setLineWidth(.6); doc.line(40, H - 34, W - 40, H - 34); font(doc, 7.5, false); ink(doc, C.grey); doc.text('Bin Quraya Company Ltd.  ·  MGS III Package 05  ·  HSE Observation Dashboard  ·  Confidential', 40, H - 22); doc.text('Page ' + n + ' of ' + N, W - 40, H - 22, {align: 'right'}); }

  function findings(D){
    var out = [], s = D.s, ps = D.ps;
    out.push(s.tot + ' observations were recorded in the period (' + s.act + ' unsafe acts, ' + s.cond + ' unsafe conditions, ' + s.pos + ' positive observations).' + (ps ? ' This is ' + (s.tot >= ps.tot ? 'up ' : 'down ') + Math.abs(ps.tot ? Math.round((s.tot - ps.tot) * 100 / ps.tot) : 0) + '% on the previous period (' + ps.tot + ').' : ''));
    out.push('The closure rate is ' + s.closure + '% with ' + s.open + ' item' + (s.open === 1 ? '' : 's') + ' still open' + (s.old ? ', of which ' + s.old + ' have been open for more than 14 days' : '') + '.');
    if(D.cats[0]) out.push('"' + D.cats[0][0] + '" is the most frequent category (' + D.cats[0][1] + ' observations, ' + pct(D.cats[0][1], s.tot) + '%)' + (D.cats[1] ? ', followed by "' + D.cats[1][0] + '" (' + D.cats[1][1] + ').' : '.'));
    if(D.locs[0]) out.push('Most findings were reported at ' + D.locs[0][0] + ' (' + D.locs[0][1] + ')' + (D.locs[1] ? ' and ' + D.locs[1][0] + ' (' + D.locs[1][1] + ').' : '.'));
    var w = D.groups.filter(function(g){ return g[0] === 'Workers'; })[0];
    out.push('Positive observations make up ' + pct(s.pos, s.tot) + '% of the total' + (w ? '; ' + w[1] + ' observations (' + pct(w[1], s.tot) + '%) were raised by workers.' : '.'));
    if(s.high) out.push(s.high + ' observation' + (s.high === 1 ? ' was' : 's were') + ' rated high severity potential (4–5) and should be reviewed first.');
    return out;
  }

  function generateReport(btn){
    var orig = btn.innerHTML; btn.disabled = true; btn.textContent = 'Preparing report…';
    ensureJsPdf().then(function(){
      var D = buildData();
      if(!D.rows.length){ alert('There are no observations in the selected period.'); return; }
      var doc = new window.jspdf.jsPDF({unit: 'pt', format: 'a4'}), W = 595.28, H = 841.89, M = 40, CW = W - 2 * M, s = D.s, ps = D.ps;
      function dl(cur, prev){ return ps && prev ? Math.round((cur - prev) * 100 / prev) : null; }
      header(doc, W, D, true); var y = 152;
      var kw = (CW - 20) / 3, kh = 62;
      kpi(doc, M, y, kw, kh, 'Total observations', s.tot, (s.tot / Math.max(1, D.days)).toFixed(1) + ' per day', C.navy, dl(s.tot, ps && ps.tot));
      kpi(doc, M + kw + 10, y, kw, kh, 'Closure rate', s.closure + '%', s.closed + ' closed  ·  ' + s.open + ' open', s.closure >= 90 ? C.green : C.amber, ps ? Math.round(s.closure - ps.closure) : null);
      kpi(doc, M + 2 * (kw + 10), y, kw, kh, 'Open items', s.open, s.old + ' open more than 14 days', s.open ? C.amber : C.green, null);
      y += kh + 10;
      kpi(doc, M, y, kw, kh, 'Positive observations', s.pos, pct(s.pos, s.tot) + '% of total', C.green, dl(s.pos, ps && ps.pos));
      kpi(doc, M + kw + 10, y, kw, kh, 'Unsafe acts / conditions', s.act + ' / ' + s.cond, pct(s.act + s.cond, s.tot) + '% of total', C.red, dl(s.act + s.cond, ps && (ps.act + ps.cond)));
      kpi(doc, M + 2 * (kw + 10), y, kw, kh, 'High severity (4–5)', s.high, 'potential if left uncorrected', s.high ? C.red : C.green, null);
      y += kh + 22;
      y = sectionTitle(doc, M, y, CW, 'Observation trend (per ' + D.unit + ')');
      stackedBars(doc, M, y + 4, CW, 128, D.series, D.unit);
      var lx = M + 30, ly = y + 156; [['Unsafe condition', C.amber], ['Unsafe act', C.red], ['Positive', C.green]].forEach(function(l){ fill(doc, l[1]); doc.rect(lx, ly - 7, 9, 9, 'F'); font(doc, 8, false); ink(doc, C.text); doc.text(l[0], lx + 13, ly + 1); lx += 100; });
      y += 176;
      var half = (CW - 24) / 2;
      var yL = sectionTitle(doc, M, y, half, 'Observation type');
      var parts = [['Unsafe condition', s.cond, C.amber], ['Unsafe act', s.act, C.red], ['Positive', s.pos, C.green]]; var other = s.tot - s.cond - s.act - s.pos; if(other > 0) parts.push(['Other', other, C.grey]);
      donut(doc, M + 52, yL + 56, 46, parts); font(doc, 15, true); ink(doc, C.navy); doc.text(String(s.tot), M + 52, yL + 58, {align: 'center'}); font(doc, 7, false); ink(doc, C.grey); doc.text('TOTAL', M + 52, yL + 68, {align: 'center'});
      parts.forEach(function(p, i){ var yy = yL + 18 + i * 22; fill(doc, p[2]); doc.roundedRect(M + 118, yy - 8, 9, 9, 2, 2, 'F'); font(doc, 9, true); ink(doc, C.navy); doc.text(String(p[1]), M + 132, yy); font(doc, 8.5, false); ink(doc, C.text); doc.text(p[0] + '  (' + pct(p[1], s.tot) + '%)', M + 154, yy); });
      var xR = M + half + 24; sectionTitle(doc, xR, y, half, 'Top categories');
      hbars(doc, xR, y + 18, half, 20, D.cats.slice(0, 7), C.teal, 112, s.tot);
      doc.addPage(); header(doc, W, D, false); y = 60;
      y = sectionTitle(doc, M, y, CW, 'Open vs closed by category');
      var catMax = Math.max.apply(null, D.catOC.map(function(c){ return c.open + c.closed; }).concat([1]));
      D.catOC.forEach(function(c, i){ var yy = y + i * 22; font(doc, 8.5, false); ink(doc, C.text); doc.text(clip(doc, c.name, 170), M, yy + 11); var bw = (CW - 250) * c.closed / catMax, ow = (CW - 250) * c.open / catMax; fill(doc, C.teal); doc.rect(M + 178, yy + 2, bw, 12, 'F'); fill(doc, C.amber); doc.rect(M + 178 + bw, yy + 2, ow, 12, 'F'); font(doc, 8, true); ink(doc, C.navy); doc.text(c.closed + ' closed' + (c.open ? ' · ' + c.open + ' open' : ''), M + 184 + bw + ow, yy + 11); });
      y += D.catOC.length * 22 + 18;
      var colW = (CW - 24) / 2;
      sectionTitle(doc, M, y, colW, 'Top reporters'); sectionTitle(doc, M + colW + 24, y, colW, 'Who reports');
      var yb = hbars(doc, M, y + 18, colW, 19, D.obs.slice(0, 10), C.navy, 112, 0);
      var gy = y + 22, gcol = {'HSE team': C.navy, 'Site supervision': C.teal, 'Workers': C.green}; var gx = M + colW + 24;
      ['HSE team', 'Site supervision', 'Workers'].forEach(function(g, i){ var c = (D.groups.filter(function(x){ return x[0] === g; })[0] || [g, 0])[1]; var yy = gy + i * 40; fill(doc, C.light); doc.roundedRect(gx, yy, colW, 34, 5, 5, 'F'); fill(doc, gcol[g]); doc.roundedRect(gx, yy, 4, 34, 2, 2, 'F'); font(doc, 9.5, true); ink(doc, C.navy); doc.text(g, gx + 14, yy + 15); font(doc, 8, false); ink(doc, C.grey); doc.text(pct(c, s.tot) + '% of observations', gx + 14, yy + 27); font(doc, 17, true); ink(doc, gcol[g]); doc.text(String(c), gx + colW - 12, yy + 23, {align: 'right'}); });
      font(doc, 7, false); ink(doc, C.grey); doc.text('Workers = worker, firewatch, helper, operator, flagman, riggers and drivers.', gx, gy + 126);
      y = Math.max(yb, gy + 134) + 20;
      sectionTitle(doc, M, y, colW, 'Hot-spot locations'); sectionTitle(doc, M + colW + 24, y, colW, 'Severity potential');
      hbars(doc, M, y + 18, colW, 19, D.locs.slice(0, 8), C.amber, 112, 0);
      var sv = [['1  Minor', D.sev[1], C.green], ['2  Low', D.sev[2], [137, 190, 80]], ['3  Moderate', D.sev[3], C.amber], ['4  High', D.sev[4], [235, 120, 50]], ['5  Critical', D.sev[5], C.red], ['Not rated', D.sev.NA, C.grey]];
      var smax = Math.max.apply(null, sv.map(function(v){ return v[1]; }).concat([1]));
      sv.forEach(function(v, i){ var yy = y + 18 + i * 22; font(doc, 8.5, false); ink(doc, C.text); doc.text(v[0], gx, yy + 12); var bw = Math.max(2, (colW - 100) * v[1] / smax); fill(doc, C.light); doc.roundedRect(gx + 70, yy + 3, colW - 100, 13, 2, 2, 'F'); fill(doc, v[2]); doc.roundedRect(gx + 70, yy + 3, bw, 13, 2, 2, 'F'); font(doc, 8, true); ink(doc, C.navy); doc.text(String(v[1]), gx + 70 + bw + 4, yy + 13); });
      y += 18 + Math.max(D.locs.slice(0, 8).length * 19, 6 * 22) + 20;
      y = sectionTitle(doc, M, y, CW, 'Key findings');
      findings(D).forEach(function(t){ fill(doc, C.teal); doc.circle(M + 4, y - 3, 2.2, 'F'); font(doc, 9.5, false); ink(doc, C.text); var ls = wrap(doc, t, CW - 18, 3); doc.text(ls, M + 14, y); y += ls.length * 12.5 + 5; });
      doc.addPage(); header(doc, W, D, false); y = 60;
      y = sectionTitle(doc, M, y, CW, 'Open items requiring attention (' + s.open + ')');
      var cols = [['Date', 56], ['Location', 78], ['Category', 108], ['Description', 215], ['Age', 58]], cx = M;
      fill(doc, C.navy); doc.rect(M, y, CW, 18, 'F'); font(doc, 8, true); ink(doc, C.white); cols.forEach(function(c){ doc.text(c[0], cx + 5, y + 12); cx += c[1]; }); y += 18;
      var shown = D.openRows.slice(0, 12), now = D.p.to;
      shown.forEach(function(r, i){
        var desc = wrap(doc, String(r.what || '—').replace(/[*_#]+/g, ' ').replace(/\s+/g, ' ').trim(), cols[3][1] - 10, 3), rh = Math.max(22, desc.length * 10 + 8);
        if(i % 2 === 0){ fill(doc, C.light); doc.rect(M, y, CW, rh, 'F'); }
        var age = Math.max(0, Math.round((now - ts(r)) / DAY)); cx = M; font(doc, 7.5, false); ink(doc, C.text);
        doc.text(new Date(ts(r)).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: '2-digit'}), cx + 5, y + 12); cx += cols[0][1];
        doc.text(clip(doc, r.location || '—', cols[1][1] - 8), cx + 5, y + 12); cx += cols[1][1];
        doc.text(wrap(doc, r.category || '—', cols[2][1] - 10, 2), cx + 5, y + 12); cx += cols[2][1];
        doc.text(desc, cx + 5, y + 10); cx += cols[3][1];
        font(doc, 7.5, true); ink(doc, age > 14 ? C.red : age > 7 ? C.amber : C.grey); doc.text(age + ' days', cx + 5, y + 12);
        y += rh;
      });
      if(!shown.length){ font(doc, 9.5, false); ink(doc, C.green); doc.text('No open items in this period. All observations are closed.', M, y + 14); y += 24; }
      else if(D.openRows.length > shown.length){ font(doc, 8, false); ink(doc, C.grey); doc.text('+ ' + (D.openRows.length - shown.length) + ' more open items (oldest shown first). See the Observation Log tab for the full list.', M, y + 14); y += 20; }
      y += 16;
      if(y < H - 200){
        y = sectionTitle(doc, M, y, CW, 'Positive observations');
        D.positives.slice(0, Math.max(2, Math.min(6, Math.floor((H - 60 - y) / 46)))).forEach(function(r){ fill(doc, [233, 246, 238]); doc.roundedRect(M, y, CW, 38, 5, 5, 'F'); fill(doc, C.green); doc.roundedRect(M, y, 4, 38, 2, 2, 'F'); font(doc, 7.5, true); ink(doc, C.green); doc.text(new Date(ts(r)).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}) + '  ·  ' + (r.location || '—') + '  ·  ' + (r.observer || ''), M + 12, y + 13); font(doc, 8.5, false); ink(doc, C.text); doc.text(wrap(doc, String(r.what || '').replace(/[*_#]+/g, ' ').replace(/\s+/g, ' ').trim(), CW - 24, 2), M + 12, y + 25); y += 44; });
      }
      var N = doc.getNumberOfPages(); for(var i = 1; i <= N; i++){ doc.setPage(i); footer(doc, W, H, i, N); }
      var nm = 'HSE_Observation_Report_' + (PERIOD ? PERIOD.label : 'All_data').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '.pdf';
      if(window.__reportDry){ window.__lastPdf = doc.output('datauristring'); window.__lastDoc = doc; } else doc.save(nm);
    }).catch(function(e){ alert('Report could not be created: ' + e.message); console.error(e); })
      .then(function(){ btn.disabled = false; btn.innerHTML = orig; });
  }

  window.HSEReport = {buildData: buildData, setPeriod: setPeriod};
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI); else buildUI();
})();
