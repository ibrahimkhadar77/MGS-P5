/* Closed observations with evidence: adds a "Closed with Evidence" tab (gallery of closed observations that have photos/files). */
(function(){
  'use strict';
  var cur = [], PAGE = 24, shown = PAGE, mode = 'with', type = 'all', q = '';
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function kind(r){ var t = String(r.type || ''); return /positive/i.test(t) ? 'pos' : /act/i.test(t) ? 'act' : /condition/i.test(t) ? 'cond' : 'oth'; }
  var KL = {pos:'Positive', act:'Unsafe act', cond:'Unsafe condition', oth:'Other'}, KC = {pos:'#2e9e5b', act:'#d9822b', cond:'#d94a4a', oth:'#7b8794'};
  function fmt(d){ try { var x = d instanceof Date ? d : new Date(d); return isNaN(x) ? String(d || '') : x.toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric', timeZone:'UTC'}); } catch(e){ return String(d || ''); } }
  function fid(u){ try { return typeof getDriveFileId === 'function' ? getDriveFileId(u) : ''; } catch(e){ return ''; } }
  function thumb(u){ var id = fid(u); return id ? (typeof getEvidencePreviewUrl === 'function' ? getEvidencePreviewUrl(u) : 'https://drive.google.com/uc?export=view&id=' + id) : (/\.(png|jpe?g|gif|webp|bmp)(\?|#|$)/i.test(u) ? u : ''); }
  function alt(u){ var id = fid(u); return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w480' : u; }
  window.__cevX = function(i){ var s = document.createElement('span'); s.textContent = 'Photo preview unavailable. Click to open details.'; i.replaceWith(s); };
  function closedRows(){ var rows = typeof getFilteredRows === 'function' ? getFilteredRows() : (window.ALL_ROWS || []); return rows.filter(function(r){ return !isOpenStatus(r.status); }); }
  function hasEv(r){ return r.evidenceUrls && r.evidenceUrls.length > 0; }
  var CSS = '.tab-panels.cev-view{height:min(82vh,920px);min-height:560px}.tab-content[data-tab="evidence"]{overflow-y:auto;-webkit-overflow-scrolling:touch}#cevPanel .cv-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0 14px}' +
    '#cevPanel .cv-t{border:1px solid rgba(128,140,160,.28);border-radius:10px;padding:10px 12px}#cevPanel .cv-t b{display:block;font-size:24px;line-height:1.1}#cevPanel .cv-t span{font-size:11px;opacity:.7;text-transform:uppercase;letter-spacing:.06em}' +
    '#cevPanel .cv-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}' +
    '#cevPanel .cv-bar input,#cevPanel .cv-bar select{background:transparent;color:inherit;border:1px solid rgba(128,140,160,.4);border-radius:8px;padding:7px 10px;font:inherit;font-size:13px}#cevPanel .cv-bar select option{color:#111}' +
    '#cevPanel .cv-bar input{flex:1;min-width:180px}' +
    '#cevPanel .cv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}' +
    '#cevPanel .cv-card{border:1px solid rgba(128,140,160,.28);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}' +
    '#cevPanel .cv-img{position:relative;height:160px;background:rgba(128,140,160,.15);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:12px;opacity:1}' +
    '#cevPanel .cv-img img{width:100%;height:100%;object-fit:cover;display:block}#cevPanel .cv-img .cv-n{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.65);color:#fff;border-radius:12px;padding:2px 8px;font-size:11px}' +
    '#cevPanel .cv-b{padding:10px 12px;display:flex;flex-direction:column;gap:6px;flex:1}#cevPanel .cv-m{display:flex;justify-content:space-between;gap:8px;font-size:12px;opacity:.8}' +
    '#cevPanel .cv-pill{display:inline-block;border-radius:10px;padding:1px 8px;font-size:11px;font-weight:700;color:#fff}' +
    '#cevPanel .cv-w{font-size:13px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}' +
    '#cevPanel .cv-f{font-size:11px;opacity:.7}#cevPanel .cv-more{margin:14px auto 0;display:block;padding:9px 18px;border-radius:8px;border:1px solid rgba(128,140,160,.5);background:transparent;color:inherit;cursor:pointer;font:inherit}' +
    '#cevPanel .cv-empty{padding:30px;text-align:center;opacity:.7}';
  function build(){
    if(document.getElementById('cevPanel')) return true;
    var tabs = document.querySelector('.tabs'), host = document.querySelector('.tab-panels'); if(!tabs || !host) return false;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var btn = document.createElement('button'); btn.className = 'tab-btn'; btn.setAttribute('data-tab', 'evidence'); btn.textContent = 'Closed with Evidence'; tabs.appendChild(btn);
    var pane = document.createElement('div'); pane.className = 'tab-content'; pane.setAttribute('data-tab', 'evidence');
    pane.innerHTML = '<div class="t-panel" id="cevPanel"><div class="panel-head"><div class="panel-head-main">Closed Observations with Evidence</div><span class="sub" id="cevCount"></span></div>' +
      '<p class="hint">Closed observations that have photos or files attached. Click a card to open the full observation details and evidence. Follows the dashboard filters above.</p>' +
      '<div class="cv-tiles" id="cevTiles"></div>' +
      '<div class="cv-bar"><input id="cevQ" type="search" placeholder="Search observation, observer, location, category"><select id="cevMode"><option value="with">With evidence</option><option value="without">Closed without evidence</option><option value="all">All closed</option></select>' +
      '<select id="cevType"><option value="all">All types</option><option value="pos">Positive</option><option value="act">Unsafe act</option><option value="cond">Unsafe condition</option></select></div>' +
      '<div class="cv-grid" id="cevGrid"></div><div id="cevMore"></div></div>';
    host.appendChild(pane);
    btn.addEventListener('click', function(){
      document.querySelectorAll('.tab-btn').forEach(function(b){ b.classList.toggle('active', b === btn); }); var tp = document.querySelector('.tab-panels'); if(tp) tp.classList.add('cev-view');
      document.querySelectorAll('.tab-content').forEach(function(c){ c.classList.toggle('active', c === pane); });
      render();
    });
    document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.tab-btn'); if(b && b !== btn){ var p = document.querySelector('.tab-panels'); if(p) p.classList.remove('cev-view'); } }, true);
    document.getElementById('cevQ').addEventListener('input', function(e){ q = e.target.value.toLowerCase(); shown = PAGE; render(); });
    document.getElementById('cevMode').addEventListener('change', function(e){ mode = e.target.value; shown = PAGE; render(); });
    document.getElementById('cevType').addEventListener('change', function(e){ type = e.target.value; shown = PAGE; render(); });
    document.getElementById('cevGrid').addEventListener('click', function(e){
      var c = e.target.closest('.cv-card'); if(!c) return; var r = cur[Number(c.getAttribute('data-i'))]; if(r && typeof openReportModal === 'function') openReportModal(r);
    });
    return true;
  }
  function render(){
    var g = document.getElementById('cevGrid'); if(!g) return;
    var cl = closedRows(), w = cl.filter(hasEv), wo = cl.length - w.length;
    document.getElementById('cevTiles').innerHTML =
      '<div class="cv-t"><b>' + cl.length + '</b><span>Closed observations</span></div>' +
      '<div class="cv-t"><b style="color:#2e9e5b">' + w.length + '</b><span>With evidence</span></div>' +
      '<div class="cv-t"><b style="color:#d9822b">' + wo + '</b><span>Closed without evidence</span></div>' +
      '<div class="cv-t"><b>' + (cl.length ? Math.round(w.length / cl.length * 100) : 0) + '%</b><span>Evidence coverage</span></div>';
    var list = cl.filter(function(r){
      if(mode === 'with' && !hasEv(r)) return false; if(mode === 'without' && hasEv(r)) return false;
      if(type !== 'all' && kind(r) !== type) return false;
      if(q){ var s = (r.what + ' ' + r.observer + ' ' + r.location + ' ' + r.category).toLowerCase(); if(s.indexOf(q) < 0) return false; }
      return true;
    }).sort(function(a, b){ return (b.dateObs instanceof Date ? b.dateObs : new Date(b.dateObs)) - (a.dateObs instanceof Date ? a.dateObs : new Date(a.dateObs)) || (b.sheetRow - a.sheetRow); });
    document.getElementById('cevCount').textContent = list.length + ' shown'; cur = list;
    if(!list.length){ g.innerHTML = '<div class="cv-empty">No closed observations match.</div>'; document.getElementById('cevMore').innerHTML = ''; return; }
    g.innerHTML = list.slice(0, shown).map(function(r, ix){
      var k = kind(r), urls = r.evidenceUrls || [], u = urls[0] || '', t = u ? thumb(u) : '';
      var img = u ? '<div class="cv-img" data-u="' + esc(u) + '" title="View evidence">' + (t ? '<img loading="lazy" src="' + esc(t) + '" data-alt="' + esc(alt(u)) + '" alt="Evidence" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.alt}else{window.__cevX(this)}">' : '') + '<span>' + (t ? '' : 'Open evidence') + '</span>' + (urls.length > 1 ? '<span class="cv-n">' + urls.length + ' files</span>' : '') + '</div>'
        : '<div class="cv-img" style="cursor:default">No evidence attached</div>';
      return '<div class="cv-card" data-i="' + ix + '" style="cursor:pointer" title="Open full observation details">' + img + '<div class="cv-b"><div class="cv-m"><span>' + esc(fmt(r.dateObs)) + '</span><span class="cv-pill" style="background:' + KC[k] + '">' + KL[k] + '</span></div>' +
        '<div class="cv-w">' + esc(String(r.what || '').replace(/\s+/g, ' ')) + '</div><div class="cv-f">' + esc(r.observer) + ' &middot; ' + esc(r.location) + '</div></div></div>';
    }).join('');
    document.getElementById('cevMore').innerHTML = list.length > shown ? '<button class="cv-more" type="button">Show more (' + (list.length - shown) + ' left)</button>' : '';
    var m = document.querySelector('#cevMore .cv-more'); if(m) m.onclick = function(){ shown += PAGE; render(); };
  }
  function init(){
    if(!build()) return;
    var orig = window.renderAll;
    if(typeof orig === 'function' && !orig.__cev){
      var w = function(){ var r = orig.apply(this, arguments); try { if(document.querySelector('.tab-content[data-tab="evidence"].active')) render(); } catch(e){} return r; };
      w.__cev = true; window.renderAll = w;
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', function(){ setTimeout(init, 300); });
})();
