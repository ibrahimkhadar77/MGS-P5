/* Data-quality layer: observer-name cleanup + data-quality flags.
   Loaded before app.js. app.js calls DQ.process(rows) on load and DQ.render(rows) after render. */
(function(){
  // Curated merges (key = lowercase cleaned name). Only clear same-person variants are merged automatically;
  // anything ambiguous is listed under "Possible duplicates" instead of being merged.
  var ALIASES = {
    /* spelling merges added Dec 2026 */
    'mudassar':'Muhammad Mudassar','hamza':'Hamza Khan','abdullah ali a almustafa':'Abdullah Almustafa','sadiq':'Sadiq Hussain Safwan','sidney':'Sidney Bentic',
    'umer':'Muhammad Umar','umar':'Muhammad Umar','munawar':'Mohammed Munawwar','hussain mohammmed':'Hussain Mohammed','zakir khan':'Zakir Ullah Khan',
    'carlo castillio':'Carlo Castillo','b. joseph':'B Joseph','muhammed asghar all':'Muhammad Asghar Ali','muhammed asghar alo':'Muhammad Asghar Ali',
    'adeel shams ud din':'Adeel Shams','aftab abis':'Aftab Abid','faiyaz ahmad':'Faiyaz Ahmad Syed Raza Ahmad','faryan':'Faryan Qamar Ali','hafiz zaid':'Hafiz Zaid Ahmed',
    'matthew diji':'Diji Matthew','muhammad waleed hussain':'Muhammad Waleed','kunwar':'Kunwar Dixit','mukesh':'Mukesh Shah','mosa':'Mosa Khan','sumodh':'Sumodh Sunil',
    'tufail khan':'Tufail Ahmed Khan','vishnu':'Vishnu Dev','sheraz shoukat':'Muhammad Sheraz Shoukat','dilip panday':'Dilip Kumar Pamday','ank k john':'Anu K John',
    'ishfaque ahmed.':'Ishfaque Ahmed','md, salahudin':'Md Salahudin',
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
    'md. naushad alam':'Naushad Alam','md naushad alam':'Naushad Alam',
    'fahad':'Fahad Alsahli',
    'nadeem':'Nadeem Lohar',
    'asghar':'Muhammad Asghar Ali','ali asghar':'Muhammad Asghar Ali'
  };
  // Pairs confirmed as different people: never listed as possible duplicates.
  var DIFFERENT = ['kaleem|nadeem lohar','abdullah nadeem|nadeem lohar','shaji|shahid'];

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

  // Observation dates in the future are impossible. If the day/month are swapped (e.g. 12 Nov entered as 12/11
  // and read as 11 Dec) and the swapped date is not in the future, use the swapped date; otherwise use today's date.
  function fixDate(str){
    if(!str) return null;
    var o = new Date(String(str).trim());
    if(isNaN(o.getTime())) return null;
    var now = new Date();
    if(o <= now) return null;
    var how, d2;
    var day = o.getUTCDate(), mon = o.getUTCMonth() + 1;
    var sw = day <= 12 ? new Date(Date.UTC(o.getUTCFullYear(), day - 1, mon, o.getUTCHours(), o.getUTCMinutes())) : null;
    if(sw && !isNaN(sw.getTime()) && sw <= now){ d2 = sw; how = 'day/month swapped'; }
    else {
      d2 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), o.getUTCHours(), o.getUTCMinutes()));
      if(d2 > now) d2 = now;
      how = 'set to today';
    }
    return {iso: d2.toISOString(), how: how};
  }

  function process(rows){
    return rows.map(function(r){
      var o = {}; for(var k in r) o[k] = r[k];
      o.observerRaw = r.observer;
      o.observer = cleanName(r.observer);
      var f = fixDate(r.dateObs);
      if(f){ o.dateObsRaw = r.dateObs; o.dateObs = f.iso; o.dateFix = f.how; }
      return o;
    });
  }

  function analyse(rows){
    var fixed = [], noSev = [], merged = {}, counts = {};
    rows.forEach(function(r){
      counts[r.observer] = (counts[r.observer] || 0) + 1;
      if(r.dateFix) fixed.push(r);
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
        var skip = DIFFERENT.indexOf(a + '|' + b) > -1 || DIFFERENT.indexOf(b + '|' + a) > -1;
        if(!skip && (subset || (close && a.length >= 8))) possible.push([names[i], names[j]]);
      }
    }
    return {fixed: fixed, noSev: noSev, merged: Object.keys(merged).map(function(k){ return merged[k]; }).sort(function(x, y){ return y.n - x.n; }), possible: possible, counts: counts};
  }

  function ensureTab(){ return; /* Data Quality tab removed; corrections still apply */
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
      '<p class="hint">Corrections applied automatically (names, impossible future dates) and entries still needing a fix in the sheet. Click a row to filter to it.</p>' +
      '<div class="attn-summary" id="dqSummary"></div><div class="attn-list" id="dqList"></div></div>';
    panels.appendChild(pane);
  }

  function render(rows){
    ensureTab();
    var list = document.getElementById('dqList'), sum = document.getElementById('dqSummary');
    if(!list || !sum) return;
    var a = analyse(rows), esc = escapeHtml, html = '';
    sum.innerHTML =
      '<span class="attn-summary-chip ok">' + a.fixed.length + ' Dates corrected</span>' +
      '<span class="attn-summary-chip ' + (a.noSev.length ? 'warn' : 'ok') + '">' + a.noSev.length + ' Missing severity</span>' +
      '<span class="attn-summary-chip ok">' + a.merged.reduce(function(s, m){ return s + m.n; }, 0) + ' Names cleaned</span>' +
      '<span class="attn-summary-chip ' + (a.possible.length ? 'warn' : 'ok') + '">' + a.possible.length + ' Possible duplicates</span>';
    a.fixed.forEach(function(r){
      html += '<div class="attn-row warn" data-loc="' + esc(normLoc(r.location)) + '"><span class="attn-badge">DATE CORRECTED</span>' +
        '<span class="attn-meta"><b>' + esc(String(r.dateObsRaw).slice(0, 10)) + '</b> &rarr; <b>' + esc(String(r.dateObs).slice(0, 10)) + '</b> &middot; ' + esc(r.location || '—') + ' &middot; ' + esc(r.observer) + '</span>' +
        '<span class="attn-days">' + esc(r.dateFix) + '</span></div>';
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
    if(a.noSev.length > shown.length) html += '<div class="attn-empty">+ ' + (a.noSev.length - shown.length) + ' more rows without severity (non-positive observations; shown as N/A, complete them in the sheet).</div>';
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
