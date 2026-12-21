/* BQCL HSE reporting: period presets + Executive PDF, Excel register, Detailed PDF register.
   Loaded after app.js. Reads the dashboard's own ALL_ROWS (the full Google Sheets feed). All dates use Riyadh time (UTC+3). */
(function(){
  'use strict';
  var TZ = 3 * 3600000, DAY = 86400000, LOGO_URL = 'assets/Bin_Quraya_Logo-2048x1130.png', LOGO_FALLBACK = 'assets/logo.png';
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONFULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var PERIOD = null;
  var HSE_TEAM = ['HSE Officer','HSE Supervisor','SMS Coordinator','Safety Officer'];
  var SUPERVISION = ['Construction Manager','Site Supervisor / Engineer','Foreman','Work Permit Reciever','Work Permit Receiver'];
  var PROJECT = 'Master Gas System III  -  Package 05';

  // ---------- date helpers (Riyadh) ----------
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function parts(t){ var d = new Date(t + TZ); return {y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes()}; }
  function ymd(y, m, d){ return Date.UTC(y, m, d) - TZ; }
  function fmtDate(t){ var p = parts(t); return pad(p.d) + ' ' + MON[p.m] + ' ' + p.y; }
  function fmtShort(t){ var p = parts(t); return pad(p.d) + ' ' + MON[p.m]; }
  function fmtTime(t){ var p = parts(t); return (p.h || p.mi) ? pad(p.h) + ':' + pad(p.mi) : ''; }
  function ts(r){ if(r._ts === undefined){ var t = new Date(r.dateObs).getTime(); r._ts = isNaN(t) ? null : t; } return r._ts; }
  function pct(a, b){ return b ? Math.round(a * 1000 / b) / 10 : 0; }
  function isPos(r){ return /positive/i.test(r.type || ''); }
  function isAct(r){ return /unsafe act/i.test(r.type || ''); }
  function isCond(r){ return /unsafe condition/i.test(r.type || ''); }
  function isOpen(r){ return /open/i.test(r.status || '') || (typeof isOpenStatus === 'function' && isOpenStatus(r.status)); }
  function typeName(r){ return isPos(r) ? 'Positive' : isAct(r) ? 'Unsafe Act' : isCond(r) ? 'Unsafe Condition' : (r.type || 'Other'); }
  function inRange(r, p){ var t = ts(r); return t !== null && (!p || (t >= p.from && t <= p.to)); }
  function sevNum(r){ return r.severity == null || r.severity === '' ? null : Number(r.severity); }

  function presetRange(key){
    var now = Date.now(), p = parts(now), today = ymd(p.y, p.m, p.d), endToday = today + DAY - 1, ws, a;
    if(key === 'today') return {from: today, to: endToday, label: 'Today - ' + fmtDate(today)};
    if(key === 'yesterday') return {from: today - DAY, to: today - 1, label: 'Yesterday - ' + fmtDate(today - DAY)};
    if(key === 'week'){ ws = today - p.wd * DAY; return {from: ws, to: endToday, label: 'This week (' + fmtDate(ws) + ' - ' + fmtDate(today) + ')'}; }
    if(key === 'lastweek'){ ws = today - p.wd * DAY; return {from: ws - 7 * DAY, to: ws - 1, label: 'Previous week (' + fmtDate(ws - 7 * DAY) + ' - ' + fmtDate(ws - DAY) + ')'}; }
    if(key === 'month') return {from: ymd(p.y, p.m, 1), to: endToday, label: MONFULL[p.m] + ' ' + p.y + ' (to date)'};
    if(key === 'lastmonth'){ a = ymd(p.y, p.m - 1, 1); var pa = parts(a); return {from: a, to: ymd(p.y, p.m, 1) - 1, label: MONFULL[pa.m] + ' ' + pa.y}; }
    return null;
  }
  function setPeriod(key, custom){
    var p = null;
    if(key === 'custom' && custom) p = {from: custom.from, to: custom.to, label: fmtDate(custom.from) + ' - ' + fmtDate(custom.to)};
    else if(key !== 'all') p = presetRange(key);
    if(p) p.key = key;
    PERIOD = p; window.__period = p; paintChips();
    try{ renderAll(); }catch(e){}
  }
  if(typeof window.renderAll === 'function'){ var origRender = window.renderAll; window.renderAll = function(){ var r = origRender.apply(this, arguments); try{ paintChips(); }catch(e){} return r; }; }
  var origGet = window.getFilteredRows;
  if(typeof origGet === 'function'){
    window.getFilteredRows = function(){ var rows = origGet.apply(this, arguments); return PERIOD ? rows.filter(function(r){ return inRange(r, PERIOD); }) : rows; };
  }

  // ---------- UI ----------
  var CHIPS = [['all','All time'],['today','Today'],['yesterday','Yesterday'],['week','This week'],['lastweek','Previous week'],['month','This month'],['lastmonth','Previous month']];
  function paintChips(){
    var bar = document.getElementById('rptBar'); if(!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('[data-p]'), function(b){ b.classList.toggle('on', (PERIOD ? PERIOD.key : 'all') === b.getAttribute('data-p')); });
    var lbl = bar.querySelector('.p-label'); if(lbl) lbl.textContent = (PERIOD ? PERIOD.label : 'All data') + (curWho() ? '  |  Observer: ' + curWho() : '  |  All observers');
    var sc = document.getElementById('rptScope'); if(!sc){ sc = document.createElement('div'); sc.id = 'rptScope'; sc.style.cssText = 'font-size:11.5px;opacity:.75;margin:2px 0 0'; var rowEl = bar.querySelector('.row:last-child'); (rowEl || bar).appendChild(sc); if(rowEl) rowEl.style.flexWrap = 'wrap'; sc.style.flexBasis = '100%'; }
    var ig = []; try{ var f = FILTERS; if(f.status && f.status !== 'All') ig.push('Status = ' + f.status); if(f.designation && f.designation !== 'All') ig.push('Designation = ' + f.designation); if(f.category) ig.push('Category = ' + f.category); if(f.location) ig.push('Location = ' + f.location); if(f.search) ig.push('Search'); if(f._sev !== null && f._sev !== undefined) ig.push('Severity'); }catch(e){}
    sc.textContent = 'Exports use the report period and Observer only. Status, Designation, Category and Location filters are not applied' + (ig.length ? ' (currently active, not applied: ' + ig.join(', ') + ')' : '') + '.';
  }
  function buildUI(){
    if(document.getElementById('rptBar')) return;
    var css = document.createElement('style');
    css.textContent = '#rptBar{margin:10px 0 6px;font-size:12px}#rptBar .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}' +
      '#rptBar .p-title{font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px;opacity:.7}' +
      '#rptBar button.chip{border:1px solid rgba(128,140,160,.45);background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer}' +
      '#rptBar button.chip:hover{border-color:#0e9aa7}#rptBar button.chip.on{background:#0e9aa7;border-color:#0e9aa7;color:#fff;font-weight:600}' +
      '#rptBar input[type=date]{border:1px solid rgba(128,140,160,.45);background:transparent;color:inherit;border-radius:8px;padding:4px 6px;font-size:12px}' +
      '#rptBar .p-label{margin-left:6px;font-weight:600;opacity:.85}' +
      '#rptBar button.rep{background:#0f2a47;color:#fff;border:0;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer;font-size:12px}' +
      '#rptBar button.rep:hover{background:#0e9aa7}#rptBar button.rep[disabled]{opacity:.6;cursor:wait}#rptBar .rmsg{font-size:11px;opacity:.8;margin-left:4px}';
    document.head.appendChild(css);
    var bar = document.createElement('div'); bar.id = 'rptBar';
    var h = '<div class="row"><span class="p-title">Report period</span>';
    CHIPS.forEach(function(c){ h += '<button type="button" class="chip" data-p="' + c[0] + '">' + c[1] + '</button>'; });
    h += '<input type="date" id="pFrom" title="From"><span>to</span><input type="date" id="pTo" title="To"><button type="button" class="chip" data-p="custom">Apply</button><span class="p-label"></span></div>' +
      '<div class="row"><button type="button" class="rep" data-r="exec">&#8681; Executive Summary (PDF)</button><button type="button" class="rep" data-r="xlsx">&#8681; Observation Register (Excel)</button><button type="button" class="rep" data-r="detail">&#8681; Detailed Report (PDF)</button><span class="rmsg" id="rptMsg"></span></div>';
    bar.innerHTML = h;
    var anchor = document.getElementById('clearFiltersBtn');
    var host = anchor ? (anchor.closest('.fiObservation Register + Analysis (Excel)') || anchor.parentNode) : null;
    if(host && host.parentNode) host.parentNode.insertBefore(bar, host.nextSibling);
    else { var tabs = document.querySelector('.tabs'); (tabs && tabs.parentNode ? tabs.parentNode : document.body).insertBefore(bar, tabs || document.body.firstChild); }
    bar.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      if(b.getAttribute('data-r')) return runReport(b);
      var k = b.getAttribute('data-p'); if(!k) return;
      if(k === 'custom'){
        var f = document.getElementById('pFrom').value, t = document.getElementById('pTo').value;
        if(!f || !t){ alert('Choose both a From and a To date.'); return; }
        var fa = f.split('-').map(Number), ta = t.split('-').map(Number), a = ymd(fa[0], fa[1] - 1, fa[2]), z = ymd(ta[0], ta[1] - 1, ta[2]);
        if(z < a){ var x = a; a = z; z = x; }
        setPeriod('custom', {from: a, to: z + DAY - 1});
      } else setPeriod(k);
    });
    paintChips();
  }
  function msg(t){ var m = document.getElementById('rptMsg'); if(m) m.textContent = t || ''; }

  // ---------- data ----------
  function groupOf(d){ if(HSE_TEAM.indexOf(d) > -1) return 'HSE team'; if(SUPERVISION.indexOf(d) > -1) return 'Site supervision'; return 'Workers'; }
  function countBy(rows, fn){ var m = {}; rows.forEach(function(r){ var k = fn(r); if(k == null || k === '') return; m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function(k){ return [k, m[k]]; }).sort(function(a, b){ return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }); }
  function stats(rows, endTs){
    var o = {tot: rows.length, open: 0, pos: 0, act: 0, cond: 0, high: 0, old: 0};
    rows.forEach(function(r){ var op = isOpen(r); if(op) o.open++; if(isPos(r)) o.pos++; else if(isAct(r)) o.act++; else if(isCond(r)) o.cond++; var s = sevNum(r); if(s !== null && s >= 4) o.high++; if(op && endTs - ts(r) > 14 * DAY) o.old++; });
    o.closed = o.tot - o.open; o.other = o.tot - o.pos - o.act - o.cond; o.closure = pct(o.closed, o.tot); return o;
  }
  function curWho(){ try{ return (typeof FILTERS !== 'undefined' && FILTERS.observer && FILTERS.observer !== 'All') ? FILTERS.observer : null; }catch(e){ return null; } }
  function whoTxt(D){ return D.who ? '   |   Observer: ' + D.who : '   |   All observers'; }
  function buildData(){
    var WHO = curWho();
    var allRows = ALL_ROWS, everyone = ALL_ROWS.filter(function(r){ return ts(r) !== null; });
    var ALL_ROWS_X = WHO ? ALL_ROWS.filter(function(r){ return r.observer === WHO; }) : ALL_ROWS;
    var withDate = ALL_ROWS_X.filter(function(r){ return ts(r) !== null; });
    var minT = Math.min.apply(null, withDate.map(ts)), maxT = Math.max.apply(null, withDate.map(ts)), nowT = Date.now();
    var p = PERIOD ? {from: PERIOD.from, to: PERIOD.to, label: PERIOD.label} : {from: minT, to: Math.min(nowT, maxT), label: 'All data (' + fmtDate(minT) + ' - ' + fmtDate(Math.min(nowT, maxT)) + ')'};
    var rows = ALL_ROWS_X.filter(function(r){ return PERIOD ? inRange(r, p) : true; }).slice().sort(function(a, b){ return (ts(a) === null ? 0 : ts(a)) - (ts(b) === null ? 0 : ts(b)); });
    var inPeriod = rows.filter(function(r){ return ts(r) !== null; });
    rows.forEach(function(r, i){ r._no = i + 1; });
    var span = p.to - p.from, prev = null;
    if(PERIOD){ var pf = p.from - (span + 1), pt = p.from - 1; prev = withDate.filter(function(r){ return ts(r) >= pf && ts(r) <= pt; }); }
    var s = stats(rows, p.to), ps = prev ? stats(prev, p.from - 1) : null;
    var days = Math.max(1, Math.round((span + 1) / DAY)), unit = days <= 45 ? 'day' : (days <= 200 ? 'week' : 'month');
    function bucketKey(t){ var q = parts(t); if(unit === 'day') return ymd(q.y, q.m, q.d); if(unit === 'week') return ymd(q.y, q.m, q.d) - q.wd * DAY; return ymd(q.y, q.m, 1); }
    var buckets = {}, order = [], cur = bucketKey(p.from), last = bucketKey(p.to);
    while(cur <= last){ buckets[cur] = {act: 0, cond: 0, pos: 0, other: 0}; order.push(cur); if(unit === 'day') cur += DAY; else if(unit === 'week') cur += 7 * DAY; else { var q = parts(cur); cur = ymd(q.y, q.m + 1, 1); } }
    inPeriod.forEach(function(r){ var b = buckets[bucketKey(ts(r))]; if(!b) return; if(isPos(r)) b.pos++; else if(isAct(r)) b.act++; else if(isCond(r)) b.cond++; else b.other++; });
    var series = order.map(function(k){ var b = buckets[k]; return {t: k, act: b.act, cond: b.cond, pos: b.pos, other: b.other}; });
    var cats = countBy(rows, function(r){ return r.category || 'Uncategorised'; });
    var catRows = cats.map(function(c){ var rs = rows.filter(function(r){ return (r.category || 'Uncategorised') === c[0]; }); var st = stats(rs, p.to); st.name = c[0]; return st; });
    var prevCats = {}; if(prev) countBy(prev, function(r){ return r.category || 'Uncategorised'; }).forEach(function(c){ prevCats[c[0]] = c[1]; });
    var locSeen = {};
    var locName = function(r){ var v; try{ v = normLoc(r.location) || r.location; }catch(e){ v = r.location; } v = String(v || '').trim(); if(!v) return 'Not stated'; var k = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); if(!k) return v; if(!locSeen[k]) locSeen[k] = v.toUpperCase().replace(/\s+/g, ' '); return locSeen[k]; };
    var locs = countBy(rows, locName);
    var hot = countBy(rows.filter(function(r){ return !isPos(r); }), locName).map(function(c){ var o = rows.filter(function(r){ return !isPos(r) && isOpen(r) && locName(r) === c[0]; }).length; return [c[0], c[1], o]; });
    var obs = countBy(rows, function(r){ return r.observer; }).filter(function(x){ return x[0] !== 'Unknown'; });
    var groups = countBy(rows, function(r){ return groupOf(r.designation || ''); });
    var sev = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, NA: 0};
    rows.forEach(function(r){ var v = sevNum(r); if(v === null || isNaN(v) || v === 0) sev.NA++; else sev[Math.min(5, Math.max(1, Math.round(v)))]++; });
    var openRows = rows.filter(isOpen), posRows = rows.filter(isPos);
    var highOpen = rows.filter(function(r){ var v = sevNum(r); return isOpen(r) && v !== null && v >= 4; }).sort(function(a, b){ return ts(a) - ts(b); });
    var rank = null; if(WHO){ var pc = {}; everyone.forEach(function(r){ if(!PERIOD || inRange(r, p)){ if(r.observer && r.observer !== 'Unknown') pc[r.observer] = (pc[r.observer] || 0) + 1; } }); var mine = pc[WHO] || 0, names = Object.keys(pc); rank = {pos: 1 + names.filter(function(k){ return pc[k] > mine; }).length, of: names.length}; }
    var desig = countBy(rows, function(r){ return r.designation; }); 
    return {who: WHO, rank: rank, desig: desig.length ? desig[0][0] : '', p: p, rows: rows, s: s, ps: ps, unit: unit, series: series, cats: cats, catRows: catRows, prevCats: prevCats, locs: locs, hot: hot, obs: obs, groups: groups, sev: sev, openRows: openRows, posRows: posRows, highOpen: highOpen, days: days, locName: locName};
  }
  function reconcile(D){
    var s = D.s, n = D.rows.length, ids = {}, dup = 0;
    D.rows.forEach(function(r){ var k = r._no; if(ids[k]) dup++; ids[k] = 1; });
    var catSum = D.catRows.reduce(function(a, c){ return a + c.tot; }, 0);
    return {records: n, open: s.open, closed: s.closed, openPlusClosed: s.open + s.closed, pos: s.pos, act: s.act, cond: s.cond, other: s.other, typeSum: s.pos + s.act + s.cond + s.other, catSum: catSum, dup: dup,
      ok: n === s.open + s.closed && n === s.pos + s.act + s.cond + s.other && n === catSum && dup === 0};
  }

  // ---------- logo ----------
  var LOGO = null;
  function loadLogo(){
    if(LOGO) return Promise.resolve(LOGO);
    function get(url){ return fetch(url + '?v=' + Date.now()).then(function(r){ if(!r.ok) throw new Error('logo ' + r.status); return r.blob(); }); }
    return get(LOGO_URL).catch(function(){ return get(LOGO_FALLBACK); }).then(function(b){
      return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ var url = fr.result, im = new Image(); im.onload = function(){ LOGO = {url: url, w: im.naturalWidth, h: im.naturalHeight, ratio: im.naturalWidth / im.naturalHeight}; res(LOGO); }; im.onerror = rej; im.src = url; }; fr.onerror = rej; fr.readAsDataURL(b); });
    });
  }
  function loadScript(src){ return new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); }
  function ensurePdf(){
    var p = (window.jspdf && window.jspdf.jsPDF) ? Promise.resolve() : loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    return p.then(function(){ var d = new window.jspdf.jsPDF(); if(typeof d.autoTable === 'function') return; return loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'); });
  }
  function ensureExcel(){ return window.ExcelJS ? Promise.resolve() : loadScript('https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'); }

  // ---------- text for PDF (built-in fonts are Latin-1 only) ----------
  function pt(s){
    return String(s == null ? '' : s).replace(/[‐-―−]/g, '-').replace(/[‘’‛]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/•/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[→⇒]/g, '->')
      .replace(/[  -​ ]/g, ' ').replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E\xA0-\xFF]/g, '').replace(/\s{2,}/g, ' ').trim();
  }
  function nonLatinCount(rows){ var n = 0; rows.forEach(function(r){ var t = [r.what, r.correctiveAction, r.immediateAction, r.location, r.observer].join(' '); if(/[^\x00-ÿ‐-―‘-”…•≥≤→−​-‏ ]/.test(t)) n++; }); return n; }

  // ---------- PDF primitives ----------
  var C = {navy: [15, 42, 71], teal: [14, 154, 167], red: [200, 52, 52], amber: [232, 160, 0], green: [46, 158, 91], grey: [104, 116, 132], light: [243, 246, 250], line: [219, 226, 235], text: [30, 41, 57], white: [255, 255, 255], orange: [235, 120, 50]};
  function fill(d, c){ d.setFillColor(c[0], c[1], c[2]); } function stroke(d, c){ d.setDrawColor(c[0], c[1], c[2]); } function ink(d, c){ d.setTextColor(c[0], c[1], c[2]); }
  function font(d, size, bold){ d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); }
  function clip(d, s, w){ s = pt(s); if(d.getTextWidth(s) <= w) return s; while(s.length > 1 && d.getTextWidth(s + '...') > w) s = s.slice(0, -1); return s + '...'; }
  function wrapLines(d, s, w, max){ var l = d.splitTextToSize(pt(s), w); if(max && l.length > max){ l = l.slice(0, max); l[max - 1] = clip(d, l[max - 1] + ' ...', w); } return l; }
  function logoImg(d, x, y, h){ var w = h * LOGO.ratio; d.addImage(LOGO.url, 'PNG', x, y, w, h, 'bqcl', 'FAST'); return w; }

  function pageHeader(d, W, D, title){
    var pn = d.internal.getCurrentPageInfo().pageNumber; d.__hdr = d.__hdr || {}; if(d.__hdr[pn]) return; d.__hdr[pn] = 1;
    var h = 30, w = logoImg(d, 40, 16, h);
    font(d, 11, true); ink(d, C.navy); d.text(title, W - 40, 28, {align: 'right'});
    font(d, 8, false); ink(d, C.grey); d.text(pt(D.p.label + whoTxt(D)), W - 40, 40, {align: 'right'});
    stroke(d, C.navy); d.setLineWidth(1.2); d.line(40, 54, W - 40, 54); fill(d, C.teal); d.rect(40, 53, 60, 3, 'F');
  }
  function pageFooter(d, W, H, n, N, tag){
    stroke(d, C.line); d.setLineWidth(.6); d.line(40, H - 34, W - 40, H - 34);
    font(d, 7.5, false); ink(d, C.grey); d.text('Bin Quraya Company Ltd. (BQCL)  |  ' + PROJECT.replace(/\s{2,}/g, ' ') + '  |  ' + tag + '  |  Confidential', 40, H - 22);
    d.text('Page ' + n + ' of ' + N, W - 40, H - 22, {align: 'right'});
  }
  function sectionTitle(d, x, y, w, t){ font(d, 10.5, true); ink(d, C.navy); d.text(t.toUpperCase(), x, y); fill(d, C.teal); d.rect(x, y + 4, 24, 2, 'F'); stroke(d, C.line); d.setLineWidth(.6); d.line(x + 28, y + 5, x + w, y + 5); return y + 20; }
  function kpiCard(d, x, y, w, h, label, value, sub, color, delta){
    var hasD = delta !== null && delta !== undefined;
    fill(d, C.light); d.roundedRect(x, y, w, h, 5, 5, 'F'); fill(d, color); d.roundedRect(x, y, 4, h, 2, 2, 'F');
    font(d, 7.5, true); ink(d, C.grey); d.text(clip(d, label.toUpperCase(), w - 20), x + 13, y + 15);
    font(d, 23, true); ink(d, C.navy); d.text(String(value), x + 13, y + 41);
    font(d, 7.5, false); ink(d, C.grey); d.text(clip(d, sub, w - 20), x + 13, y + h - (hasD ? 21 : 9));
    if(hasD){ font(d, 7.5, true); ink(d, delta > 0 ? C.teal : delta < 0 ? C.red : C.grey); d.text((delta > 0 ? '+' : delta < 0 ? '-' : '') + Math.abs(delta) + '% vs previous period', x + 13, y + h - 9); }
  }
  function stackedBars(d, x, y, w, h, series, unit){
    var max = 1; series.forEach(function(s){ max = Math.max(max, s.act + s.cond + s.pos + s.other); });
    var ticks = 4, q = Math.max(1, Math.ceil(max / ticks)), mag = Math.pow(10, Math.floor(Math.log10(q))), nice = ticks * ([1, 2, 3, 4, 5, 6, 8, 10].map(function(m){ return m * mag; }).filter(function(v){ return v >= q; })[0] || q);
    font(d, 7, false); ink(d, C.grey); stroke(d, C.line); d.setLineWidth(.4);
    for(var i = 0; i <= ticks; i++){ var gy = y + h - h * i / ticks; d.line(x + 24, gy, x + w, gy); d.text(String(Math.round(nice * i / ticks)), x + 20, gy + 2.5, {align: 'right'}); }
    var n = series.length, gw = (w - 28) / n, bw = Math.max(1.2, Math.min(24, gw * 0.72));
    series.forEach(function(s, i){ var bx = x + 28 + i * gw + (gw - bw) / 2, base = y + h; [[s.cond, C.amber], [s.act, C.red], [s.pos, C.green], [s.other, C.grey]].forEach(function(p){ if(!p[0]) return; var bh = p[0] / nice * h; fill(d, p[1]); d.rect(bx, base - bh, bw, bh, 'F'); base -= bh; }); });
    var every = Math.max(1, Math.ceil(n / 14)); font(d, 7, false); ink(d, C.grey);
    series.forEach(function(s, i){ if(i % every) return; var q2 = parts(s.t); d.text(unit === 'month' ? MON[q2.m] + ' ' + String(q2.y).slice(2) : pad(q2.d) + ' ' + MON[q2.m], x + 28 + i * gw + gw / 2, y + h + 11, {align: 'center'}); });
  }
  function donut(d, cx, cy, r, ps){
    var tot = ps.reduce(function(a, p){ return a + p[1]; }, 0) || 1, a0 = -Math.PI / 2;
    ps.forEach(function(p){ if(!p[1]) return; var a1 = a0 + p[1] / tot * 2 * Math.PI, steps = Math.max(6, Math.ceil((a1 - a0) / 0.05)); fill(d, p[2]); var pts = [[cx + Math.cos(a0) * r, cy + Math.sin(a0) * r]]; for(var i = 1; i <= steps; i++){ var a = a0 + (a1 - a0) * i / steps; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } var ln = []; for(var j = 1; j < pts.length; j++) ln.push([pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]]); ln.push([cx - pts[pts.length - 1][0], cy - pts[pts.length - 1][1]]); d.lines(ln, pts[0][0], pts[0][1], [1, 1], 'F', true); a0 = a1; });
    fill(d, C.white); d.circle(cx, cy, r * 0.62, 'F');
  }
  function hbars(d, x, y, w, rowH, items, color, labelW, total, secondary){
    var max = Math.max.apply(null, items.map(function(i){ return i[1]; }).concat([1])), tw = w - labelW - 48;
    items.forEach(function(it, i){ var yy = y + i * rowH; font(d, 8, false); ink(d, C.text); d.text(clip(d, it[0], labelW - 6), x, yy + rowH * 0.64); var bw = Math.max(2, tw * it[1] / max); fill(d, C.light); d.roundedRect(x + labelW, yy + 3, tw, rowH - 7, 2, 2, 'F'); fill(d, color); d.roundedRect(x + labelW, yy + 3, bw, rowH - 7, 2, 2, 'F'); font(d, 8, true); ink(d, C.navy); d.text(String(it[1]) + (total ? ' (' + Math.round(it[1] * 100 / total) + '%)' : '') + (secondary ? '  ' + secondary(it) : ''), x + labelW + bw + 4, yy + rowH * 0.64); });
    return y + items.length * rowH;
  }
  function legend(d, x, y, items){ items.forEach(function(l){ fill(d, l[1]); d.rect(x, y - 7, 8, 8, 'F'); font(d, 8, false); ink(d, C.text); d.text(l[0], x + 12, y); x += 12 + d.getTextWidth(l[0]) + 16; }); }
  function bullets(d, x, y, w, list, size){ list.forEach(function(t){ fill(d, C.teal); d.circle(x + 3, y - 3, 2, 'F'); font(d, size || 9.5, false); ink(d, C.text); var ls = wrapLines(d, t, w - 14); d.text(ls, x + 12, y); y += ls.length * (size ? size * 1.3 : 12.4) + 5; }); return y; }

  function findings(D){
    var o = [], s = D.s, ps = D.ps;
    o.push(s.tot + ' observations were recorded (' + s.act + ' unsafe acts, ' + s.cond + ' unsafe conditions, ' + s.pos + ' positive).' + (ps ? ' This is ' + (s.tot >= ps.tot ? 'up ' : 'down ') + Math.abs(ps.tot ? Math.round((s.tot - ps.tot) * 100 / ps.tot) : 0) + '% on the previous period (' + ps.tot + ').' : ''));
    o.push('Closure rate is ' + s.closure + '%: ' + s.closed + ' closed and ' + s.open + ' open' + (s.old ? ', of which ' + s.old + ' have been open for more than 14 days' : '') + '.');
    if(D.cats[0]) o.push('"' + pt(D.cats[0][0]) + '" is the most reported category (' + D.cats[0][1] + ', ' + pct(D.cats[0][1], s.tot) + '%)' + (D.cats[1] ? ', followed by "' + pt(D.cats[1][0]) + '" (' + D.cats[1][1] + ').' : '.'));
    if(D.hot[0]) o.push('The location with the most unsafe findings is ' + pt(D.hot[0][0]) + ' (' + D.hot[0][1] + ')' + (D.hot[1] ? ', then ' + pt(D.hot[1][0]) + ' (' + D.hot[1][1] + ').' : '.'));
    var w = D.groups.filter(function(g){ return g[0] === 'Workers'; })[0];
    o.push('Positive observations are ' + pct(s.pos, s.tot) + '% of all reports' + (w ? '; ' + w[1] + ' observations (' + pct(w[1], s.tot) + '%) were raised by workers.' : '.'));
    if(s.high) o.push(s.high + ' observation' + (s.high === 1 ? ' was' : 's were') + ' rated high severity potential (4-5); ' + D.highOpen.length + ' of them ' + (D.highOpen.length === 1 ? 'is' : 'are') + ' still open.');
    return o;
  }

  // ---------- Personal observer summary page ----------
  function obsPage(d, W, H, M, CW, D){
    var s = D.s, xR = M + (CW - 24) / 2 + 24, colW = (CW - 24) / 2;
    logoImg(d, M, 22, 58);
    font(d, 8.5, true); ink(d, C.grey); d.text('BIN QURAYA COMPANY LTD. (BQCL)', W - M, 34, {align: 'right'});
    font(d, 21, true); ink(d, C.navy); d.text('OBSERVER SUMMARY', W - M, 58, {align: 'right'});
    font(d, 11, false); ink(d, C.teal); d.text('Personal HSE observation record', W - M, 76, {align: 'right'});
    stroke(d, C.navy); d.setLineWidth(1.6); d.line(M, 92, W - M, 92); fill(d, C.teal); d.rect(M, 90.6, 70, 3.4, 'F');
    fill(d, C.navy); d.roundedRect(M, 106, CW, 74, 5, 5, 'F');
    font(d, 7.5, true); ink(d, [140, 200, 210]); d.text('OBSERVER', M + 16, 124);
    font(d, 22, true); ink(d, C.white); d.text(clip(d, D.who, CW - 32), M + 16, 150);
    font(d, 9, false); ink(d, [190, 205, 220]); d.text(clip(d, (D.desig ? pt(D.desig) + '   |   ' : '') + pt(D.p.label) + '   |   ' + PROJECT.replace(/\s{2,}/g, ' '), CW - 32), M + 16, 168);
    var y = 200, kw = (CW - 20) / 3, kh = 64;
    var k = [['Observations raised', s.tot, D.days ? (s.tot / D.days).toFixed(2) + ' per day' : '', C.navy], ['Positive observations', s.pos, pct(s.pos, s.tot) + '% of own reports', C.green], ['Unsafe acts', s.act, pct(s.act, s.tot) + '% of own reports', C.red], ['Unsafe conditions', s.cond, pct(s.cond, s.tot) + '% of own reports', C.amber], ['Closure rate', s.closure + '%', s.closed + ' closed, ' + s.open + ' open', s.closure >= 90 ? C.green : C.orange], ['Ranking by volume', D.rank ? '#' + D.rank.pos : '-', D.rank ? 'of ' + D.rank.of + ' active observers' : '', C.teal]];
    k.forEach(function(c, i){ kpiCard(d, M + (i % 3) * (kw + 10), y + Math.floor(i / 3) * (kh + 10), kw, kh, c[0], c[1], c[2], c[3], null); });
    y += 2 * kh + 10 + 28;
    sectionTitle(d, M, y, colW, 'Top locations'); sectionTitle(d, xR, y, colW, 'Top categories');
    hbars(d, M, y + 22, colW, 22, D.locs.slice(0, 6), C.teal, 112, s.tot);
    hbars(d, xR, y + 22, colW, 22, D.cats.slice(0, 6), C.navy, 112, s.tot);
    y += 22 + 6 * 22 + 24;
    y = sectionTitle(d, M, y, CW, 'Observations over time');
    stackedBars(d, M, y + 4, CW, 120, D.series, D.unit); y += 120 + 30; legend(d, M + 28, y, [['Unsafe condition', C.amber], ['Unsafe act', C.red], ['Positive', C.green]]);
    y += 40;
    fill(d, C.light); d.roundedRect(M, y, CW, 46, 5, 5, 'F'); fill(d, C.teal); d.roundedRect(M, y, 4, 46, 2, 2, 'F');
    font(d, 10, true); ink(d, C.navy); d.text('Thank you for your contribution to a safer worksite.', M + 16, y + 20);
    font(d, 8, false); ink(d, C.grey); d.text('Figures cover observations recorded under this name in the HSE Observation Dashboard for the selected period.', M + 16, y + 35);
  }

  // ---------- Executive PDF ----------
  function execPdf(D){
    var jsPDF = window.jspdf.jsPDF, d = new jsPDF({unit: 'pt', format: 'a4'}), W = 595.28, H = 841.89, M = 40, CW = W - 2 * M, s = D.s, ps = D.ps;
    function dl(c, p){ return ps && p ? Math.round((c - p) * 100 / p) : null; }
    var TAG = 'Executive HSE Summary';
    if(D.who){ obsPage(d, W, H, M, CW, D); d.addPage(); }
    // ===== page 1: cover + summary
    var lw = logoImg(d, M, 22, 58);
    font(d, 8.5, true); ink(d, C.grey); d.text('BIN QURAYA COMPANY LTD. (BQCL)', W - M, 34, {align: 'right'});
    font(d, 21, true); ink(d, C.navy); d.text('HSE OBSERVATION REPORT', W - M, 58, {align: 'right'});
    font(d, 11, false); ink(d, C.teal); d.text(D.who ? 'Executive Summary - ' + pt(D.who) : 'Executive Summary', W - M, 76, {align: 'right'});
    stroke(d, C.navy); d.setLineWidth(1.6); d.line(M, 92, W - M, 92); fill(d, C.teal); d.rect(M, 90.6, 70, 3.4, 'F');
    fill(d, C.navy); d.roundedRect(M, 106, CW, 62, 5, 5, 'F');
    var c1 = M + 14, c2 = M + 14 + 200, c3 = M + 14 + 200 + 190;
    font(d, 7.5, true); ink(d, [140, 200, 210]); d.text('PROJECT', c1, 124); d.text('REPORTING PERIOD', c2, 124); d.text('GENERATED', c3, 124);
    font(d, 10.5, true); ink(d, C.white); d.text(wrapLines(d, PROJECT.replace(/\s{2,}/g, ' '), 180, 2), c1, 140); d.text(wrapLines(d, D.p.label, 180, 2), c2, 140); d.text(fmtDate(Date.now()) + ', ' + pad(parts(Date.now()).h) + ':' + pad(parts(Date.now()).mi), c3, 140);
    font(d, 8, false); ink(d, [190, 205, 220]); d.text(D.days + ' day' + (D.days === 1 ? '' : 's') + '  |  ' + s.tot + ' records', c2, 160); d.text('Live dashboard data', c3, 160);
    var y = 186, kw = (CW - 30) / 4, kh = 78;
    kpiCard(d, M, y, kw, kh, 'Total observations', s.tot, (s.tot / D.days).toFixed(1) + ' per day', C.navy, dl(s.tot, ps && ps.tot));
    kpiCard(d, M + (kw + 10), y, kw, kh, 'Closed', s.closed, pct(s.closed, s.tot) + '% of total', C.green, null);
    kpiCard(d, M + 2 * (kw + 10), y, kw, kh, 'Open', s.open, s.old + ' open > 14 days', s.open ? C.orange : C.green, null);
    kpiCard(d, M + 3 * (kw + 10), y, kw, kh, 'Closure rate', s.closure + '%', 'closed / total', s.closure >= 90 ? C.green : C.amber, ps ? Math.round(s.closure - ps.closure) : null);
    y += kh + 10;
    kpiCard(d, M, y, kw, kh, 'Positive', s.pos, pct(s.pos, s.tot) + '% of total', C.green, dl(s.pos, ps && ps.pos));
    kpiCard(d, M + (kw + 10), y, kw, kh, 'Unsafe acts', s.act, pct(s.act, s.tot) + '% of total', C.red, dl(s.act, ps && ps.act));
    kpiCard(d, M + 2 * (kw + 10), y, kw, kh, 'Unsafe conditions', s.cond, pct(s.cond, s.tot) + '% of total', C.amber, dl(s.cond, ps && ps.cond));
    kpiCard(d, M + 3 * (kw + 10), y, kw, kh, 'High severity (4-5)', s.high, D.highOpen.length + ' still open', s.high ? C.red : C.green, null);
    y += kh + 26;
    y = sectionTitle(d, M, y, CW, 'Observation mix');
    function mixBar(label, parts2){ font(d, 8.5, true); ink(d, C.navy); d.text(label, M, y + 9); var bx = M + 92, bw = CW - 92, tot = parts2.reduce(function(a, p){ return a + p[1]; }, 0) || 1, xx = bx; parts2.forEach(function(p){ if(!p[1]) return; var w2 = bw * p[1] / tot; fill(d, p[2]); d.rect(xx, y, w2, 14, 'F'); if(w2 > 38){ font(d, 7.5, true); ink(d, C.white); d.text(String(p[1]), xx + w2 / 2, y + 10, {align: 'center'}); } xx += w2; }); y += 20; }
    mixBar('By type', [['Unsafe condition', s.cond, C.amber], ['Unsafe act', s.act, C.red], ['Positive', s.pos, C.green], ['Other', s.other, C.grey]]);
    mixBar('By status', [['Closed', s.closed, C.teal], ['Open', s.open, C.orange]]);
    legend(d, M + 92, y + 10, [['Unsafe condition', C.amber], ['Unsafe act', C.red], ['Positive', C.green], ['Closed', C.teal], ['Open', C.orange]]);
    y += 34;
    y = sectionTitle(d, M, y, CW, 'Executive overview');
    y = bullets(d, M, y, CW, findings(D).slice(0, 3), 9.5) + 6;
    if(D.cats.length){ y = sectionTitle(d, M, y, CW, 'Category snapshot (top 6)'); hbars(d, M, y, CW, 20, D.cats.slice(0, 6), C.navy, 190, s.tot); }
    // ===== page 2: performance
    d.addPage(); pageHeader(d, W, D, 'Observation Performance'); y = 76;
    y = sectionTitle(d, M, y, CW, 'Observation trend (per ' + D.unit + ')');
    stackedBars(d, M, y + 4, CW, 150, D.series, D.unit); y += 150 + 30; legend(d, M + 28, y, [['Unsafe condition', C.amber], ['Unsafe act', C.red], ['Positive', C.green]]); y += 24;
    var half = (CW - 24) / 2, xR = M + half + 24;
    var yy = sectionTitle(d, M, y, half, 'Observation type'); sectionTitle(d, xR, y, half, 'Open vs closed');
    var tp = [['Unsafe condition', s.cond, C.amber], ['Unsafe act', s.act, C.red], ['Positive', s.pos, C.green]]; if(s.other) tp.push(['Other', s.other, C.grey]);
    donut(d, M + 50, yy + 52, 44, tp); font(d, 14, true); ink(d, C.navy); d.text(String(s.tot), M + 50, yy + 55, {align: 'center'});
    tp.forEach(function(p, i){ var y2 = yy + 12 + i * 20; fill(d, p[2]); d.roundedRect(M + 108, y2 - 8, 9, 9, 2, 2, 'F'); font(d, 9, true); ink(d, C.navy); d.text(String(p[1]), M + 122, y2); font(d, 8.5, false); ink(d, C.text); d.text(p[0] + ' (' + pct(p[1], s.tot) + '%)', M + 146, y2); });
    donut(d, xR + 50, yy + 52, 44, [['Closed', s.closed, C.teal], ['Open', s.open, C.orange]]); font(d, 14, true); ink(d, C.navy); d.text(s.closure + '%', xR + 50, yy + 55, {align: 'center'});
    [['Closed', s.closed, C.teal], ['Open', s.open, C.orange]].forEach(function(p, i){ var y2 = yy + 22 + i * 22; fill(d, p[2]); d.roundedRect(xR + 108, y2 - 8, 9, 9, 2, 2, 'F'); font(d, 9, true); ink(d, C.navy); d.text(String(p[1]), xR + 122, y2); font(d, 8.5, false); ink(d, C.text); d.text(p[0] + ' (' + pct(p[1], s.tot) + '%)', xR + 146, y2); });
    y = yy + 118;
    y = sectionTitle(d, M, y, CW, 'Positive vs negative observations');
    var neg = s.act + s.cond + s.other; var bw0 = CW; fill(d, C.green); d.rect(M, y, bw0 * s.pos / (s.tot || 1), 16, 'F'); fill(d, C.red); d.rect(M + bw0 * s.pos / (s.tot || 1), y, bw0 * neg / (s.tot || 1), 16, 'F');
    font(d, 8, true); ink(d, C.white); if(s.pos > 0) d.text('Positive ' + s.pos + ' (' + pct(s.pos, s.tot) + '%)', M + 6, y + 11); d.text('Negative ' + neg + ' (' + pct(neg, s.tot) + '%)', M + CW - 6, y + 11, {align: 'right'});
    y += 36;
    y = sectionTitle(d, M, y, CW, 'Category analysis');
    var topC = D.catRows.slice(0, 9), cmax = Math.max.apply(null, topC.map(function(c){ return c.tot; }).concat([1])), bwid = CW - 270;
    legend(d, M + 190, y - 2, [['Closed', C.teal], ['Open', C.orange]]);
    topC.forEach(function(c, i){ var y2 = y + 6 + i * 22; font(d, 8.5, false); ink(d, C.text); d.text(clip(d, c.name, 178), M, y2 + 11); var cw2 = bwid * c.closed / cmax, ow = bwid * c.open / cmax; fill(d, C.teal); d.rect(M + 190, y2 + 2, cw2, 13, 'F'); fill(d, C.orange); d.rect(M + 190 + cw2, y2 + 2, ow, 13, 'F'); font(d, 8, true); ink(d, C.navy); d.text(c.tot + ' (' + pct(c.tot, s.tot) + '%)', M + 196 + cw2 + ow, y2 + 12); });
    // ===== page 3: participation
    d.addPage(); pageHeader(d, W, D, D.who ? 'Locations and Hotspots' : 'Reporting Participation'); y = 76;
    var colW = (CW - 24) / 2;
    if(!D.who){
    var wk = (D.groups.filter(function(g){ return g[0] === 'Workers'; })[0] || ['', 0])[1], t5 = D.obs.slice(0, 5).reduce(function(a, o){ return a + o[1]; }, 0), k4 = (CW - 30) / 4;
    kpiCard(d, M, y, k4, 56, 'Active observers', D.obs.length, 'reported in this period', C.navy, null);
    kpiCard(d, M + (k4 + 10), y, k4, 56, 'Average per observer', D.obs.length ? (s.tot / D.obs.length).toFixed(1) : '0', 'observations each', C.teal, null);
    kpiCard(d, M + 2 * (k4 + 10), y, k4, 56, 'Top 5 reporters', pct(t5, s.tot) + '%', 'share of all reports', C.navy, null);
    kpiCard(d, M + 3 * (k4 + 10), y, k4, 56, 'Raised by workers', pct(wk, s.tot) + '%', wk + ' observations', C.green, null);
    y += 74;
    sectionTitle(d, M, y, colW, 'Top reporters'); sectionTitle(d, xR, y, colW, 'Reporting distribution');
    hbars(d, M, y + 22, colW, 22, D.obs.slice(0, 12), C.navy, 112, 0);
    var gcol = {'HSE team': C.navy, 'Site supervision': C.teal, 'Workers': C.green};
    ['HSE team', 'Site supervision', 'Workers'].forEach(function(g, i){ var c = (D.groups.filter(function(x){ return x[0] === g; })[0] || [g, 0])[1], y2 = y + 26 + i * 44; fill(d, C.light); d.roundedRect(xR, y2, colW, 38, 5, 5, 'F'); fill(d, gcol[g]); d.roundedRect(xR, y2, 4, 38, 2, 2, 'F'); font(d, 10, true); ink(d, C.navy); d.text(g, xR + 14, y2 + 16); font(d, 8, false); ink(d, C.grey); d.text(pct(c, s.tot) + '% of observations', xR + 14, y2 + 29); font(d, 18, true); ink(d, gcol[g]); d.text(String(c), xR + colW - 12, y2 + 25, {align: 'right'}); });
    font(d, 8, false); ink(d, C.text); d.text(D.obs.length + ' different observers reported in this period.', xR, y + 26 + 3 * 44 + 8);
    font(d, 7, false); ink(d, C.grey); d.text('Workers = worker, firewatch, helper, operator, flagman, rigger, drivers. Site supervision = supervisor/engineer, foreman, permit receiver.', xR, y + 26 + 3 * 44 + 20, {maxWidth: colW});
    }
    if(!D.who) y += 22 + 264 + 24;
    sectionTitle(d, M, y, colW, 'Location-wise reporting (top 12)'); sectionTitle(d, xR, y, colW, 'Observation hotspots (unsafe findings)');
    hbars(d, M, y + 22, colW, 22, D.locs.slice(0, 12), C.teal, 112, 0);
    hbars(d, xR, y + 22, colW, 22, D.hot.slice(0, 12).map(function(h){ return [h[0], h[1]]; }), C.red, 112, 0, function(it){ var o = D.hot.filter(function(h){ return h[0] === it[0]; })[0]; return o && o[2] ? '[' + o[2] + ' open]' : ''; });
    // ===== page 4: risk & management
    d.addPage(); pageHeader(d, W, D, 'Risk and Management Analysis'); y = 76;
    sectionTitle(d, M, y, colW, 'Severity distribution'); sectionTitle(d, xR, y, colW, 'Closure by category');
    var sv = [['1  Minor', D.sev[1], C.green], ['2  Low', D.sev[2], [137, 190, 80]], ['3  Moderate', D.sev[3], C.amber], ['4  High', D.sev[4], C.orange], ['5  Critical', D.sev[5], C.red], ['Not rated', D.sev.NA, C.grey]], smax = Math.max.apply(null, sv.map(function(v){ return v[1]; }).concat([1]));
    sv.forEach(function(v, i){ var y2 = y + 24 + i * 22, bw = Math.max(2, (colW - 112) * v[1] / smax); font(d, 8.5, false); ink(d, C.text); d.text(v[0], M, y2 + 11); fill(d, C.light); d.roundedRect(M + 64, y2 + 2, colW - 112, 13, 2, 2, 'F'); fill(d, v[2]); d.roundedRect(M + 64, y2 + 2, bw, 13, 2, 2, 'F'); font(d, 8, true); ink(d, C.navy); d.text(String(v[1]), M + 64 + bw + 4, y2 + 12); });
    D.catRows.slice(0, 6).forEach(function(c, i){ var y2 = y + 24 + i * 22; font(d, 8, false); ink(d, C.text); d.text(clip(d, c.name, 108), xR, y2 + 11); fill(d, C.light); d.roundedRect(xR + 112, y2 + 2, colW - 160, 13, 2, 2, 'F'); fill(d, c.closure >= 90 ? C.green : c.closure >= 75 ? C.amber : C.red); d.roundedRect(xR + 112, y2 + 2, Math.max(2, (colW - 160) * c.closure / 100), 13, 2, 2, 'F'); font(d, 8, true); ink(d, C.navy); d.text(c.closure + '%', xR + colW, y2 + 12, {align: 'right'}); });
    y += 24 + 6 * 22 + 14;
    y = sectionTitle(d, M, y, CW, 'Key findings'); y = bullets(d, M, y, CW, findings(D).slice(3), 9) + 4;
    y = sectionTitle(d, M, y, CW, ps ? 'Category trend vs previous period' : 'Most repeated categories');
    var body = D.cats.slice(0, 6).map(function(c){ var p0 = D.prevCats[c[0]] || 0, ch = ps ? (c[1] - p0) : null; return [pt(c[0]), c[1], pct(c[1], s.tot) + '%'].concat(ps ? [p0, (ch > 0 ? '+' : '') + ch] : []); });
    d.autoTable({startY: y, margin: {left: M, right: M, top: 70, bottom: 50}, head: [['Category', 'Observations', 'Share'].concat(ps ? ['Previous', 'Change'] : [])], body: body, theme: 'plain', styles: {font: 'helvetica', fontSize: 8.5, cellPadding: 4, textColor: C.text}, headStyles: {fillColor: C.navy, textColor: 255, fontStyle: 'bold'}, alternateRowStyles: {fillColor: C.light}, columnStyles: {0: {cellWidth: ps ? 240 : 300}}});
    y = d.lastAutoTable.finalY + 18;
    var attn = D.catRows.filter(function(c){ return c.old > 0; }).sort(function(a, b){ return b.old - a.old; }).slice(0, 4);
    if(y > H - 190){ d.addPage(); pageHeader(d, W, D, 'Risk and Management Analysis'); y = 76; }
    y = sectionTitle(d, M, y, CW, 'Areas requiring management attention');
    var al = []; if(attn.length) attn.forEach(function(c){ al.push(c.old + ' open observation' + (c.old === 1 ? '' : 's') + ' older than 14 days in "' + pt(c.name) + '" (' + c.open + ' open in total).'); }); else al.push('No observation has been open for more than 14 days.');
    if(D.highOpen.length) al.push(D.highOpen.length + ' high-severity (4-5) observation' + (D.highOpen.length === 1 ? ' is' : 's are') + ' still open; they are listed below.');
    y = bullets(d, M, y, CW, al, 9) + 2;
    if(D.highOpen.length){
      y = sectionTitle(d, M, y + 4, CW, 'High-severity observations still open');
      d.autoTable({startY: y, margin: {left: M, right: M, top: 70, bottom: 50}, head: [['Date', 'Location', 'Category', 'Observation', 'Sev.']], body: D.highOpen.map(function(r){ return [fmtDate(ts(r)), pt(r.location || '-'), pt(r.category || '-'), pt(r.what), sevNum(r)]; }), theme: 'plain', styles: {font: 'helvetica', fontSize: 7.5, cellPadding: 3, textColor: C.text, overflow: 'linebreak', valign: 'top'}, headStyles: {fillColor: C.navy, textColor: 255, fontStyle: 'bold'}, alternateRowStyles: {fillColor: C.light}, columnStyles: {0: {cellWidth: 50}, 1: {cellWidth: 72}, 2: {cellWidth: 90}, 3: {cellWidth: 'auto'}, 4: {cellWidth: 26, halign: 'center'}}, showHead: 'everyPage', rowPageBreak: 'avoid', didDrawPage: function(){ pageHeader(d, W, D, 'Risk and Management Analysis'); }});
    }
    // ===== open register
    d.addPage(); pageHeader(d, W, D, 'Observation Registers'); y = 76;
    y = sectionTitle(d, M, y, CW, 'Complete open observation register (' + D.openRows.length + ')');
    if(!D.openRows.length){ font(d, 10, false); ink(d, C.green); d.text('No open observations in this period. All observations are closed.', M, y + 10); y += 30; }
    else d.autoTable({startY: y, margin: {left: M, right: M, top: 70, bottom: 50}, head: [['#', 'Date', 'Location', 'Category', 'Observation', 'Age']], body: D.openRows.map(function(r){ var age = Math.max(0, Math.round((D.p.to - ts(r)) / DAY)); return [r._no, fmtDate(ts(r)), pt(r.location || '-'), pt(r.category || '-'), pt(r.what), age + ' d']; }), theme: 'plain', styles: {font: 'helvetica', fontSize: 7.5, cellPadding: 3, textColor: C.text, overflow: 'linebreak', valign: 'top'}, headStyles: {fillColor: C.navy, textColor: 255, fontStyle: 'bold'}, alternateRowStyles: {fillColor: C.light}, columnStyles: {0: {cellWidth: 26}, 1: {cellWidth: 50}, 2: {cellWidth: 72}, 3: {cellWidth: 90}, 4: {cellWidth: 'auto'}, 5: {cellWidth: 30, halign: 'right'}}, showHead: 'everyPage', rowPageBreak: 'avoid', didDrawPage: function(){ pageHeader(d, W, D, 'Observation Registers'); }});
    y = d.lastAutoTable ? d.lastAutoTable.finalY + 24 : y;
    // ===== positive summary
    if(y > H - 230){ d.addPage(); pageHeader(d, W, D, 'Observation Registers'); y = 76; }
    y = sectionTitle(d, M, y, CW, 'Positive observations summary (' + D.posRows.length + ')');
    if(!D.posRows.length){ font(d, 9.5, false); ink(d, C.grey); d.text('No positive observations in this period.', M, y + 10); }
    else {
      var pc = countBy(D.posRows, function(r){ return r.category || 'Uncategorised'; }), pl = countBy(D.posRows, function(r){ return D.locName(r); });
      d.autoTable({startY: y, margin: {left: M, right: M, top: 70, bottom: 50}, head: [['Category', 'Positive observations', 'Share']], body: pc.map(function(c){ return [pt(c[0]), c[1], pct(c[1], D.posRows.length) + '%']; }), theme: 'plain', styles: {font: 'helvetica', fontSize: 8.5, cellPadding: 3.5, textColor: C.text}, headStyles: {fillColor: C.green, textColor: 255, fontStyle: 'bold'}, alternateRowStyles: {fillColor: [236, 247, 240]}, columnStyles: {0: {cellWidth: 280}}, didDrawPage: function(){ pageHeader(d, W, D, 'Observation Registers'); }});
      font(d, 8.5, false); ink(d, C.grey); d.text('Positive observations by location: ' + pl.slice(0, 5).map(function(l){ return pt(l[0]) + ' (' + l[1] + ')'; }).join(', ') + '. The full list is in the Detailed Report and the Excel register.', M, d.lastAutoTable.finalY + 16, {maxWidth: CW});
    }
    var N = d.getNumberOfPages(); for(var i = 1; i <= N; i++){ d.setPage(i); pageFooter(d, W, H, i, N, TAG); }
    return d;
  }

  // ---------- Detailed PDF ----------
  function detailPdf(D){
    var jsPDF = window.jspdf.jsPDF, d = new jsPDF({unit: 'pt', format: 'a4', orientation: 'landscape'}), W = 841.89, H = 595.28, M = 30, CW = W - 2 * M, s = D.s, rc = reconcile(D);
    var TAG = 'Detailed Observation Report';
    function hdr(){ var w = logoImg(d, M, 14, 30); font(d, 11, true); ink(d, C.navy); d.text('Detailed HSE Observation Report', W - M, 26, {align: 'right'}); font(d, 8, false); ink(d, C.grey); d.text(pt(D.p.label + whoTxt(D)) + '  |  ' + D.rows.length + ' records', W - M, 38, {align: 'right'}); stroke(d, C.navy); d.setLineWidth(1.2); d.line(M, 52, W - M, 52); fill(d, C.teal); d.rect(M, 51, 60, 3, 'F'); }
    // cover / summary
    logoImg(d, M, 22, 60); font(d, 8.5, true); ink(d, C.grey); d.text('BIN QURAYA COMPANY LTD. (BQCL)', W - M, 34, {align: 'right'}); font(d, 22, true); ink(d, C.navy); d.text('DETAILED HSE OBSERVATION REPORT', W - M, 58, {align: 'right'}); font(d, 11, false); ink(d, C.teal); d.text(D.who ? 'Observer register - ' + pt(D.who) : 'Complete observation register', W - M, 76, {align: 'right'});
    stroke(d, C.navy); d.setLineWidth(1.6); d.line(M, 94, W - M, 94); fill(d, C.teal); d.rect(M, 92.6, 70, 3.4, 'F');
    fill(d, C.navy); d.roundedRect(M, 106, CW, 50, 5, 5, 'F'); var c1 = M + 14, c2 = M + 270, c3 = M + 560; font(d, 7.5, true); ink(d, [140, 200, 210]); d.text('PROJECT', c1, 122); d.text('REPORTING PERIOD', c2, 122); d.text('GENERATED', c3, 122); font(d, 10.5, true); ink(d, C.white); d.text(PROJECT.replace(/\s{2,}/g, ' '), c1, 140); d.text(pt(D.p.label), c2, 140); d.text(fmtDate(Date.now()), c3, 140);
    var y = 176, kw = (CW - 50) / 6, k2 = [['Total records', s.tot, C.navy], ['Closed', s.closed, C.green], ['Open', s.open, C.orange], ['Positive', s.pos, C.green], ['Unsafe acts', s.act, C.red], ['Unsafe conditions', s.cond, C.amber]];
    k2.forEach(function(k, i){ var x = M + i * (kw + 10); fill(d, C.light); d.roundedRect(x, y, kw, 52, 5, 5, 'F'); fill(d, k[2]); d.roundedRect(x, y, 4, 52, 2, 2, 'F'); font(d, 7.5, true); ink(d, C.grey); d.text(k[0].toUpperCase(), x + 12, y + 15); font(d, 20, true); ink(d, C.navy); d.text(String(k[1]), x + 12, y + 41); });
    y += 74; y = sectionTitle(d, M, y, CW, 'Record count check');
    font(d, 9, false); ink(d, C.text);
    var chk = ['Records in this report: ' + rc.records + '   |   Closed ' + rc.closed + ' + Open ' + rc.open + ' = ' + rc.openPlusClosed + '   |   Positive ' + rc.pos + ' + Unsafe acts ' + rc.act + ' + Unsafe conditions ' + rc.cond + (rc.other ? ' + Other ' + rc.other : '') + ' = ' + rc.typeSum + '   |   Category total = ' + rc.catSum + '.', 'Every record in the selected period is listed in the register that follows, grouped by category and sorted by date. Descriptions are shown in full.'];
    chk.forEach(function(t, i){ d.text(wrapLines(d, t, CW), M, y + i * 24); }); y += 52;
    var nl = nonLatinCount(D.rows); if(nl) { font(d, 8, false); ink(d, C.grey); d.text(nl + ' record(s) contain Arabic or special characters that this PDF font cannot display; the Excel register shows them in full.', M, y); y += 14; }
    y += 6; y = sectionTitle(d, M, y, CW, 'Category index');
    d.autoTable({startY: y, margin: {left: M, right: M, top: 64, bottom: 44}, head: [['Category', 'Total', 'Closed', 'Open', 'Positive', 'Unsafe acts', 'Unsafe conditions']], body: D.catRows.map(function(c){ return [pt(c.name), c.tot, c.closed, c.open, c.pos, c.act, c.cond]; }).concat([['All categories', s.tot, s.closed, s.open, s.pos, s.act, s.cond]]), theme: 'plain', styles: {font: 'helvetica', fontSize: 8.5, cellPadding: 3.5, textColor: C.text}, headStyles: {fillColor: C.navy, textColor: 255, fontStyle: 'bold'}, alternateRowStyles: {fillColor: C.light}, columnStyles: {0: {cellWidth: 260}, 1: {halign: 'right'}, 2: {halign: 'right'}, 3: {halign: 'right'}, 4: {halign: 'right'}, 5: {halign: 'right'}, 6: {halign: 'right'}}, didParseCell: function(h){ if(h.section === 'body' && h.row.index === D.catRows.length){ h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [225, 232, 240]; } }, didDrawPage: function(h){ if(h.pageNumber > 1) hdr(); }});
    // register, grouped by category
    d.addPage();
    var cw = {no: 28, date: 52, obs: 78, loc: 74, type: 54, sev: 26, act: 0, status: 40, ev: 30}; cw.desc = 0;
    var fixed = cw.no + cw.date + cw.obs + cw.loc + cw.type + cw.sev + cw.status + cw.ev, free = CW - fixed, descW = Math.floor(free * 0.52), actW = free - descW;
    var head = [['No.', 'Date', 'Observer / Designation', 'Location', 'Type', 'Observation', 'Sev.', 'Actions', 'Status', 'Evid.']], body = [];
    D.catRows.forEach(function(c){
      body.push([{content: pt(c.name) + '   -   ' + c.tot + ' observation' + (c.tot === 1 ? '' : 's') + '  (closed ' + c.closed + ', open ' + c.open + ')', colSpan: 10, styles: {fillColor: C.navy, textColor: 255, fontStyle: 'bold', fontSize: 8.5, cellPadding: 4}}]);
      D.rows.filter(function(r){ return (r.category || 'Uncategorised') === c.name; }).forEach(function(r){
        var acts = []; if(r.immediateAction) acts.push('Immediate: ' + pt(r.immediateAction)); if(r.correctiveAction) acts.push('Corrective: ' + pt(r.correctiveAction));
        var ev = r.evidenceUrls && r.evidenceUrls.length ? 'Link' : '';
        body.push([r._no, ts(r) !== null ? fmtDate(ts(r)) + (fmtTime(ts(r)) ? '\n' + fmtTime(ts(r)) : '') : '-', pt(r.observer) + (r.designation ? '\n' + pt(r.designation) : ''), pt(r.location || '-'), typeName(r), pt(r.what), sevNum(r) === null ? '-' : sevNum(r), acts.join('\n') || '-', isOpen(r) ? 'Open' : 'Closed', {content: ev, _url: ev ? r.evidenceUrls[0] : null}]);
      });
    });
    d.autoTable({startY: 66, margin: {left: M, right: M, top: 64, bottom: 44}, head: head, body: body, theme: 'grid', styles: {font: 'helvetica', fontSize: 7.5, cellPadding: 3, textColor: C.text, overflow: 'linebreak', valign: 'top', lineColor: C.line, lineWidth: .4}, headStyles: {fillColor: C.teal, textColor: 255, fontStyle: 'bold', halign: 'left'}, columnStyles: {0: {cellWidth: cw.no, halign: 'center'}, 1: {cellWidth: cw.date}, 2: {cellWidth: cw.obs}, 3: {cellWidth: cw.loc}, 4: {cellWidth: cw.type}, 5: {cellWidth: descW}, 6: {cellWidth: cw.sev, halign: 'center'}, 7: {cellWidth: actW}, 8: {cellWidth: cw.status, halign: 'center'}, 9: {cellWidth: cw.ev, halign: 'center'}}, showHead: 'everyPage', rowPageBreak: 'avoid', didParseCell: function(h){ if(h.section === 'body' && h.column.index === 8){ h.cell.styles.fontStyle = 'bold'; h.cell.styles.textColor = h.cell.raw === 'Open' ? C.amber : C.green; } if(h.section === 'body' && h.column.index === 4){ var t = h.cell.raw; h.cell.styles.textColor = t === 'Positive' ? C.green : t === 'Unsafe Act' ? C.red : [150, 100, 0]; h.cell.styles.fontStyle = 'bold'; } if(h.section === 'body' && h.column.index === 9 && h.cell.raw && h.cell.raw.content === 'Link'){ h.cell.styles.textColor = C.teal; } }, didDrawCell: function(h){ if(h.section === 'body' && h.column.index === 9 && h.cell.raw && h.cell.raw._url) d.link(h.cell.x, h.cell.y, h.cell.width, h.cell.height, {url: h.cell.raw._url}); }, didDrawPage: function(){ hdr(); }});
    var N = d.getNumberOfPages(); for(var i = 1; i <= N; i++){ d.setPage(i); stroke(d, C.line); d.setLineWidth(.6); d.line(M, H - 32, W - M, H - 32); font(d, 7.5, false); ink(d, C.grey); d.text('Bin Quraya Company Ltd. (BQCL)  |  ' + PROJECT.replace(/\s{2,}/g, ' ') + '  |  ' + TAG + '  |  Confidential', M, H - 20); d.text('Page ' + i + ' of ' + N, W - M, H - 20, {align: 'right'}); }
    return d;
  }

  // ---------- Excel ----------
  function excel(D){
    var ExcelJS = window.ExcelJS, wb = new ExcelJS.Workbook(); wb.creator = 'Bin Quraya Company Ltd. (BQCL)'; wb.created = new Date();
    var logoId = wb.addImage({base64: LOGO.url, extension: 'png'}), lh = 70, lw = Math.round(lh * LOGO.ratio);
    var NAVY = 'FF0F2A47', TEAL = 'FF0E9AA7', LIGHT = 'FFF3F6FA', BORDER = {style: 'thin', color: {argb: 'FFDBE2EB'}};
    var COLS = [['No.', 6, function(r){ return r._no; }], ['Date', 13, function(r){ return ts(r) === null ? '' : new Date(Date.UTC(parts(ts(r)).y, parts(ts(r)).m, parts(ts(r)).d)); }], ['Time', 8, function(r){ return fmtTime(ts(r)); }], ['Observer', 22, function(r){ return r.observer; }], ['Designation', 18, function(r){ return r.designation || ''; }], ['Location', 22, function(r){ return r.location || ''; }], ['Type', 16, typeName], ['Category', 28, function(r){ return r.category || ''; }], ['Observation (full description)', 70, function(r){ return r.what || ''; }], ['Severity', 9, function(r){ return sevNum(r) === null ? '' : sevNum(r); }], ['Immediate action', 38, function(r){ return r.immediateAction || ''; }], ['Corrected on the spot', 18, function(r){ return r.correctedOnSpot || ''; }], ['Responsible person', 22, function(r){ return r.responsible || ''; }], ['Corrective action', 50, function(r){ return r.correctiveAction || ''; }], ['Status', 10, function(r){ return isOpen(r) ? 'Open' : 'Closed'; }], ['Evidence', 16, function(r){ return r.evidenceUrls && r.evidenceUrls.length ? {text: r.evidenceUrls.length > 1 ? 'Link 1 of ' + r.evidenceUrls.length : 'View evidence', hyperlink: r.evidenceUrls[0]} : ''; }]];
    function banner(ws, title, sub, ncols){
      ws.getRow(1).height = 26; ws.getRow(2).height = 22; ws.getRow(3).height = 22; ws.getRow(4).height = 18; ws.getRow(5).height = 8;
      ws.addImage(logoId, {tl: {col: 0.15, row: 0.15}, ext: {width: lw, height: lh}});
      var tc = ws.getCell(1, 4); tc.value = 'Bin Quraya Company Ltd. (BQCL)'; tc.font = {name: 'Calibri', size: 10, bold: true, color: {argb: 'FF68748A'}};
      var t2 = ws.getCell(2, 4); t2.value = title; t2.font = {name: 'Calibri', size: 16, bold: true, color: {argb: NAVY}};
      var t3 = ws.getCell(3, 4); t3.value = PROJECT.replace(/\s{2,}/g, ' ') + '   |   Period: ' + D.p.label + '   |   ' + (D.who ? 'Observer: ' + D.who : 'All observers') + '   |   Status / Designation / Category filters not applied'; t3.font = {name: 'Calibri', size: 10, color: {argb: 'FF1E2939'}};
      var t4 = ws.getCell(4, 4); t4.value = sub; t4.font = {name: 'Calibri', size: 9, italic: true, color: {argb: 'FF68748A'}};
      ws.headerFooter.oddHeader = '&L&"Calibri,Bold"Bin Quraya Company Ltd. (BQCL)&R&"Calibri"' + title; ws.headerFooter.oddFooter = '&L&"Calibri"' + PROJECT.replace(/\s{2,}/g, ' ') + ' - Confidential&RPage &P of &N';
      ws.pageSetup = {orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '6:6'};
    }
    function register(name, title, rows, tab){
      var ws = wb.addWorksheet(name, {properties: {tabColor: {argb: tab || NAVY}}, views: [{state: 'frozen', ySplit: 6, showGridLines: false}]});
      COLS.forEach(function(c, i){ ws.getColumn(i + 1).width = c[1]; });
      banner(ws, title, rows.length + ' record' + (rows.length === 1 ? '' : 's') + (D.who ? '   |   Observer: ' + D.who : '') + '   |   Generated ' + fmtDate(Date.now()), COLS.length);
      var hr = ws.getRow(6); hr.height = 24; COLS.forEach(function(c, i){ var cell = hr.getCell(i + 1); cell.value = c[0]; cell.font = {name: 'Calibri', size: 10, bold: true, color: {argb: 'FFFFFFFF'}}; cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}}; cell.alignment = {vertical: 'middle', horizontal: 'left', wrapText: true}; cell.border = {bottom: {style: 'medium', color: {argb: TEAL}}}; });
      rows.forEach(function(r, ri){
        var row = ws.getRow(7 + ri);
        COLS.forEach(function(c, i){ var cell = row.getCell(i + 1), v = c[2](r); cell.value = v; cell.font = {name: 'Calibri', size: 10, color: {argb: 'FF1E2939'}}; cell.alignment = {vertical: 'top', wrapText: true, horizontal: (i === 0 || i === 9 || i === 14) ? 'center' : 'left'}; cell.border = {top: BORDER, bottom: BORDER, left: BORDER, right: BORDER}; if(ri % 2) cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: LIGHT}}; if(i === 1) cell.numFmt = 'dd-mmm-yyyy'; if(i === 15 && v) cell.font = {name: 'Calibri', size: 10, underline: true, color: {argb: TEAL}}; if(i === 14) cell.font = {name: 'Calibri', size: 10, bold: true, color: {argb: v === 'Open' ? 'FFB45309' : 'FF2E7D4F'}}; if(i === 6) cell.font = {name: 'Calibri', size: 10, bold: true, color: {argb: v === 'Positive' ? 'FF2E7D4F' : v === 'Unsafe Act' ? 'FFC83434' : 'FFB45309'}}; });
      });
      ws.autoFilter = {from: {row: 6, column: 1}, to: {row: 6 + Math.max(rows.length, 1), column: COLS.length}};
      return ws;
    }
    // summary sheet
    var sm = wb.addWorksheet('Summary', {properties: {tabColor: {argb: TEAL}}, views: [{showGridLines: false}]}), s = D.s, rc = reconcile(D);
    sm.getColumn(1).width = 6; sm.getColumn(2).width = 18; sm.getColumn(3).width = 16; sm.getColumn(4).width = 34; sm.getColumn(5).width = 16; sm.getColumn(6).width = 16; sm.getColumn(7).width = 16; sm.getColumn(8).width = 16; sm.getColumn(9).width = 16;
    banner(sm, 'HSE Observation Register - Summary', 'Generated ' + fmtDate(Date.now()) + (D.who ? '   |   Observer: ' + D.who : '') + '   |   Source: HSE Observation Dashboard', 9);
    function kv(r0, rows2, head2){ var hr2 = sm.getRow(r0); head2.forEach(function(h, i){ var c = hr2.getCell(4 + i); c.value = h; c.font = {name: 'Calibri', size: 10, bold: true, color: {argb: 'FFFFFFFF'}}; c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}}; c.alignment = {horizontal: i ? 'right' : 'left'}; }); rows2.forEach(function(rw, ri){ var row = sm.getRow(r0 + 1 + ri); rw.forEach(function(v, i){ var c = row.getCell(4 + i); c.value = v; c.font = {name: 'Calibri', size: 10, bold: rw.bold || false}; c.alignment = {horizontal: i ? 'right' : 'left'}; c.border = {bottom: BORDER}; if(ri % 2) c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: LIGHT}}; }); }); return r0 + rows2.length + 2; }
    var r0 = kv(7, [['Total observations', s.tot, '100%'], ['Closed', s.closed, pct(s.closed, s.tot) + '%'], ['Open', s.open, pct(s.open, s.tot) + '%'], ['Positive', s.pos, pct(s.pos, s.tot) + '%'], ['Unsafe acts', s.act, pct(s.act, s.tot) + '%'], ['Unsafe conditions', s.cond, pct(s.cond, s.tot) + '%'], ['Other types', s.other, pct(s.other, s.tot) + '%'], ['High severity (4-5)', s.high, pct(s.high, s.tot) + '%'], ['Closure rate', s.closure + '%', '']], ['Key figures', 'Count', 'Share']);
    r0 = kv(r0 + 1, [['Records in the Observation Register sheet', rc.records], ['Closed + Open', rc.openPlusClosed], ['Positive + Unsafe acts + Unsafe conditions + Other', rc.typeSum], ['Total of all categories', rc.catSum], ['Result', rc.ok ? 'All counts reconcile' : 'CHECK COUNTS']], ['Record count check', 'Value']);
    // other sheets
    register('All Observations', 'Complete Observation Register', D.rows, NAVY);
    register('Open', 'Open Observations', D.rows.filter(isOpen), 'FFE8A000');
    register('Closed', 'Closed Observations', D.rows.filter(function(r){ return !isOpen(r); }), 'FF2E9E5B');
    register('Positive', 'Positive Observations', D.rows.filter(isPos), 'FF2E9E5B');
    register('Unsafe Acts', 'Unsafe Act Observations', D.rows.filter(isAct), 'FFC83434');
    register('Unsafe Conditions', 'Unsafe Condition Observations', D.rows.filter(isCond), 'FFE8A000');
    var cs = wb.addWorksheet('By Category', {properties: {tabColor: {argb: TEAL}}, views: [{state: 'frozen', ySplit: 6, showGridLines: false}]});
    [['Category', 40], ['Total', 10], ['Closed', 10], ['Open', 10], ['Positive', 10], ['Unsafe acts', 12], ['Unsafe conditions', 16], ['Closure rate', 12]].forEach(function(c, i){ cs.getColumn(i + 1).width = c[1]; });
    cs.getColumn(1).width = 40; banner(cs, 'Observations by Category', D.catRows.length + ' categories', 8);
    var ch = cs.getRow(6); ['Category', 'Total', 'Closed', 'Open', 'Positive', 'Unsafe acts', 'Unsafe conditions', 'Closure rate'].forEach(function(h, i){ var c = ch.getCell(i + 1); c.value = h; c.font = {name: 'Calibri', size: 10, bold: true, color: {argb: 'FFFFFFFF'}}; c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}}; c.alignment = {horizontal: i ? 'right' : 'left'}; });
    D.catRows.concat([{name: 'All categories', tot: s.tot, closed: s.closed, open: s.open, pos: s.pos, act: s.act, cond: s.cond, closure: s.closure}]).forEach(function(c, ri, arr){ var row = cs.getRow(7 + ri); [c.name, c.tot, c.closed, c.open, c.pos, c.act, c.cond, c.closure / 100].forEach(function(v, i){ var cell = row.getCell(i + 1); cell.value = v; cell.font = {name: 'Calibri', size: 10, bold: ri === arr.length - 1}; cell.alignment = {horizontal: i ? 'right' : 'left'}; cell.border = {bottom: BORDER}; if(i === 7) cell.numFmt = '0.0%'; if(ri % 2) cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: LIGHT}}; }); });
    cs.autoFilter = {from: {row: 6, column: 1}, to: {row: 6 + D.catRows.length + 1, column: 8}};
    try{ if(window.HSEAnalysis){ var tp=parts(Date.now()); window.HSEAnalysis.add(wb,{D:D,vals:D.rows.map(function(r){return COLS.map(function(c){return c[2](r);});}),logo:{id:logoId,w:lw,h:lh},reportDate:new Date(Date.UTC(tp.y,tp.m,tp.d))}); } }catch(e){ console.error('Analysis tabs skipped',e); }
    return wb;
  }

  // ---------- run ----------
  function slug(D){ return (D.who ? D.who.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' : '') + D.p.label.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60); }
  function save(blob, name){ if(window.__reportDry){ window.__lastBlob = blob; window.__lastName = name; return; } var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function runReport(btn){
    var kind = btn.getAttribute('data-r'), orig = btn.innerHTML; btn.disabled = true; btn.textContent = 'Preparing...'; msg('Preparing ' + (kind === 'xlsx' ? 'Excel register' : 'PDF') + '...');
    var D;
    (kind === 'xlsx' ? Promise.all([ensureExcel(), loadLogo()]) : Promise.all([ensurePdf(), loadLogo()])).then(function(){
      D = buildData(); if(!D.rows.length){ alert('There are no observations in the selected period.'); msg(''); return; }
      return new Promise(function(r){ setTimeout(r, 30); }).then(function(){
        if(kind === 'exec'){ var d = execPdf(D); window.__lastDoc = d; if(window.__reportDry) window.__lastPdf = d.output('datauristring'); else d.save('BQCL_HSE_Executive_Summary_' + slug(D) + '.pdf'); }
        else if(kind === 'detail'){ var d2 = detailPdf(D); window.__lastDoc = d2; if(window.__reportDry) window.__lastPdf = d2.output('datauristring'); else d2.save('BQCL_HSE_Detailed_Report_' + slug(D) + '.pdf'); }
        else return excel(D).xlsx.writeBuffer().then(function(buf){ save(new Blob([buf], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), 'BQCL_HSE_Observation_Register_' + slug(D) + '.xlsx'); });
      }).then(function(){ var rc = reconcile(D); msg('Done - ' + rc.records + ' records exported' + (rc.ok ? ' (counts reconcile)' : ' - CHECK COUNTS')); });
    }).catch(function(e){ alert('Report could not be created: ' + e.message); console.error(e); msg(''); }).then(function(){ btn.disabled = false; btn.innerHTML = orig; });
  }

  window.HSEReport = {buildData: buildData, reconcile: reconcile, setPeriod: setPeriod, excel: excel, execPdf: execPdf, detailPdf: detailPdf, loadLogo: loadLogo, ensurePdf: ensurePdf, ensureExcel: ensureExcel};
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI); else buildUI();
})();
