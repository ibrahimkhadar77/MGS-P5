/* Premium corporate polish: palette, outstanding strip, reconciliation, notes, print, phone filters */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i);};
  var fmt=function(n){return Number(n).toLocaleString('en-US');};
  /* ---------- styles ---------- */
  var css=
  ':root{--radius-lg:14px;--radius-md:12px;--radius-sm:8px}'+
  ':root[data-theme="light"]{--shadow-card:0 1px 2px rgba(16,24,40,.06),0 2px 8px rgba(16,24,40,.05);--shadow-hover:0 4px 14px rgba(16,24,40,.10)}'+
  '.kpi:hover{transform:translateY(-2px)}.kpi:active{transform:none}'+
  '.kpi.kpi-hero{background:var(--card)}'+
  '.hero{padding:14px 22px;margin-bottom:14px}.hero h1{font-size:24px}'+
  '.hero::before,:root[data-theme="light"] .hero::before{background:#1F3A5F}'+
  '.filter-bar{padding:12px 18px;margin-bottom:12px}'+
  '.kpis{gap:14px;margin-bottom:12px}'+
  '.kpi-badge .badge-lbl{font-size:10px}.kpi-trend .trend-label{font-size:10.5px;text-transform:none;letter-spacing:0}.attn-badge{font-size:10.5px}.hero-company{font-size:11px}'+
  /* semantic palette: navy total, green positive/closed, amber at-risk, red critical */
  ':root[data-theme="light"] .kpi.k-blue{border-top-color:#1F3A5F}:root[data-theme="light"] .kpi.k-blue .kpi-ic{background:rgba(31,58,95,.10);color:#1F3A5F;box-shadow:inset 0 0 0 1px rgba(31,58,95,.25)}'+
  ':root[data-theme="light"] .kpi.k-red{border-top-color:#D97706}:root[data-theme="light"] .kpi.k-red .kpi-ic{background:rgba(217,119,6,.12);color:#B45309;box-shadow:inset 0 0 0 1px rgba(217,119,6,.3)}:root[data-theme="light"] .kpi.k-red .kpi-badge{color:#B45309;background:rgba(217,119,6,.12)}'+
  ':root[data-theme="light"] .kpi.k-navy{border-top-color:#C2410C}:root[data-theme="light"] .kpi.k-navy .kpi-ic{background:rgba(194,65,12,.10);color:#C2410C;box-shadow:inset 0 0 0 1px rgba(194,65,12,.28)}:root[data-theme="light"] .kpi.k-navy .kpi-badge{color:#C2410C;background:rgba(194,65,12,.10)}'+
  ':root[data-theme="light"] .kpi.k-teal{border-top-color:#DC2626}:root[data-theme="light"] .kpi.k-teal .kpi-ic{background:rgba(220,38,38,.10);color:#B91C1C;box-shadow:inset 0 0 0 1px rgba(220,38,38,.28)}:root[data-theme="light"] .kpi.k-teal .kpi-badge{color:#B91C1C;background:rgba(220,38,38,.10)}'+
  ':root[data-theme="light"] .kpi.k-olive{border-top-color:#15803D}:root[data-theme="light"] .kpi.k-olive .kpi-ic{background:rgba(21,128,61,.10);color:#15803D;box-shadow:inset 0 0 0 1px rgba(21,128,61,.28)}'+
  /* outstanding strip */
  '#outStrip{display:flex;flex-wrap:wrap;align-items:stretch;gap:10px;margin:0 0 18px}'+
  '#outStrip .os{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:var(--radius-md);padding:9px 14px;cursor:pointer;font:inherit;color:inherit;text-align:left;min-height:44px}'+
  '#outStrip .os b{font-size:22px;font-weight:800;line-height:1}#outStrip .os span{font-size:12px;font-weight:600;color:var(--ink-soft);line-height:1.25}'+
  '#outStrip .os.amber{border-left-color:#D97706}#outStrip .os.amber b{color:#B45309}#outStrip .os.red{border-left-color:#DC2626}#outStrip .os.red b{color:#B91C1C}#outStrip .os.green{border-left-color:#15803D}#outStrip .os.green b{color:#15803D}'+
  '#outStrip .os:hover{box-shadow:var(--shadow-hover)}'+
  '#outStrip .os-rec{flex:1 1 320px;align-self:center;font-size:11.5px;color:var(--ink-faint);line-height:1.4}'+
  '.chart-note{font-size:11px;color:var(--ink-faint);margin-top:8px;line-height:1.4}'+
  /* tablet / phone grids */
  '@media(min-width:1700px){.wrap{max-width:1560px}}'+
  '@media(max-width:1099px){.kpis{grid-template-columns:repeat(3,1fr)!important}}'+
  '@media(max-width:700px){.kpis{grid-template-columns:repeat(2,1fr)!important;gap:10px}.hero h1{font-size:20px}#outStrip .os{flex:1 1 calc(50% - 10px)}'+
  '#rptBar button.chip,#rptBar button.rep{min-height:40px}.hero-company{font-size:11px}'+
  '.kpi.kpi-hero{grid-column:auto!important}.kpi .cap{display:none}.kpi .num{font-size:26px}.kpi.kpi-hero .num{font-size:28px}}'+
  '@media(max-width:900px){body.f-collapsed .filter-bar,body.f-collapsed #rptBar{display:none}#fToggle{display:flex!important}}'+
  '#fToggle{display:none;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:46px;padding:10px 14px;margin:0 0 12px;background:var(--card);border:1px solid var(--line);border-radius:var(--radius-md);font:inherit;font-weight:700;font-size:14px;color:inherit;cursor:pointer}'+
  '#fToggle small{font-weight:500;color:var(--ink-faint);font-size:12px}'+
  /* print */
  '@page{size:A4 landscape;margin:10mm}'+
  '@media print{html,body{background:#fff!important;color:#000!important}.filter-bar,#rptBar,#fToggle,.theme-toggle,#logFilters,.no-fab,.pager,#logPager,.tabs,.tab-nav,.expand-btn,.maximize-btn,.closeout-btn,.panel-maximize-btn,[class*=fab],.safety-ov,#reportModal{display:none!important}'+
  '.wrap{max-width:none;padding:0}.hero,.kpi,.t-panel{box-shadow:none!important;break-inside:avoid;border:1px solid #bbb!important}.kpis{grid-template-columns:repeat(6,1fr)!important}.tab-content{display:block!important;break-inside:avoid}.tab-panels{height:auto!important;min-height:0!important}.log-scroll{max-height:none!important;overflow:visible!important}#logBody tr{break-inside:avoid}}';
  var st=document.createElement('style');st.id='polishCss';st.textContent=css;document.head.appendChild(st);

  /* ---------- helpers ---------- */
  function rows(){try{return getFilteredRows();}catch(e){return [];}}
  function ageDays(r){var d=parseDate(r.dateObs);return d?Math.max(0,Math.round((Date.now()-d)/86400000)):null;}
  function gotoTab(name){var b=Array.prototype.find.call(document.querySelectorAll('.tab-btn'),function(x){return x.getAttribute('data-tab')===name;});if(b){b.click();var t=b.getBoundingClientRect().top+window.scrollY-10;window.scrollTo(0,Math.max(0,t));}}
  /* ---------- outstanding strip + reconciliation ---------- */
  function strip(){
    var k=document.querySelector('.kpis');if(!k)return;
    var s=$('outStrip');if(!s){s=document.createElement('div');s.id='outStrip';k.parentNode.insertBefore(s,window.matchMedia('(max-width:700px)').matches?k:k.nextSibling);
      s.addEventListener('click',function(e){var b=e.target.closest('.os');if(!b)return;var a=b.getAttribute('data-a');
        if(a==='open'){FILTERS.status='Open';syncDropdowns();renderAll();gotoTab('log');}else if(a==='attn'){gotoTab('attention');}});}
    var r=rows(),open=r.filter(function(x){return isOpenStatus(x.status);});
    var over=open.filter(function(x){var a=ageDays(x);return a!==null&&a>=30;}).length;
    var crit=open.filter(function(x){return x.severity>=4;}).length;
    var cnt={positive:0,unsafeact:0,unsafecondition:0,nearmiss:0,stop:0,other:0};
    r.forEach(function(x){var n=detailedNature(x.type);if(n==='unsafeother'){if(/stop work/i.test(x.type||''))cnt.stop++;else cnt.other++;}else cnt[n]++;});
    var sum=cnt.positive+cnt.unsafeact+cnt.unsafecondition+cnt.nearmiss+cnt.stop+cnt.other;
    s.innerHTML='<button type="button" class="os amber" data-a="open"><b>'+fmt(open.length)+'</b><span>Open<br>observations</span></button>'+
      '<button type="button" class="os red" data-a="attn"><b>'+fmt(over)+'</b><span>Overdue<br>30+ days</span></button>'+
      '<button type="button" class="os red" data-a="attn"><b>'+fmt(crit)+'</b><span>Critical open<br>(severity 4-5)</span></button>'+
      '<div class="os-rec"><b>Total '+fmt(r.length)+'</b> = '+fmt(cnt.positive)+' positive + '+fmt(cnt.unsafeact)+' unsafe acts + '+fmt(cnt.unsafecondition)+' unsafe conditions + '+fmt(cnt.nearmiss)+' near misses + '+fmt(cnt.stop)+' stop work + '+fmt(cnt.other)+' other/unclassified type'+(sum===r.length?' ✓':' ⚠ (does not add up)')+'. Day trend compares the day in progress with yesterday.</div>';
  }
  /* ---------- chart notes ---------- */
  function note(canvasId,key,html){var c=$(canvasId);if(!c)return;var host=c.closest('.t-panel')||c.parentNode;var n=host.querySelector('.chart-note[data-k="'+key+'"]');if(!n){n=document.createElement('div');n.className='chart-note';n.setAttribute('data-k',key);host.appendChild(n);}n.innerHTML=html;}
  function notes(){
    var r=rows();
    try{var d=charts.desigChart;if(d){var sum=d.data.datasets[0].data.reduce(function(a,b){return a+(+b||0);},0);var shown=d.data.labels.length;
      var all={};r.forEach(function(x){all[x.designation]=1;});var tot=Object.keys(all).length;
      note('desigChart','d',sum<r.length?'Top '+shown+' of '+tot+' designations shown ('+fmt(sum)+' of '+fmt(r.length)+' observations). '+fmt(r.length-sum)+' observations from '+(tot-shown)+' smaller designations are not charted; use the Designation filter to see them.':'All '+tot+' designations shown.');}}catch(e){}
    try{var c=charts.catDonut;if(c){var cs=c.data.datasets[0].data.reduce(function(a,b){return a+(+b||0);},0);var tags=0,none=0;r.forEach(function(x){var t=(x.category||'').split(',').map(function(s){return s.trim();}).filter(Boolean);tags+=t.length;if(!t.length)none++;});
      note('catDonut','c','Counts category tags. An observation can carry several, so slices add up to more than the observation total. '+fmt(cs)+' of '+fmt(tags)+' tags charted'+(tags>cs?'; '+fmt(tags-cs)+' free-text tags are not charted':'')+(none?'; '+none+' observations have no category':'')+'.');}}catch(e){}
  }
  /* ---------- phone: collapsible filters ---------- */
  function filterToggle(){
    var fb=document.querySelector('.filter-bar');if(!fb)return;var b=$('fToggle');
    if(!b){b=document.createElement('button');b.id='fToggle';b.type='button';fb.parentNode.insertBefore(b,fb);
      if(window.matchMedia('(max-width:900px)').matches)document.body.classList.add('f-collapsed');
      b.addEventListener('click',function(){document.body.classList.toggle('f-collapsed');upd();});}
    upd();
    function upd(){var n=0;if(FILTERS.observer!=='All')n++;if(FILTERS.designation!=='All')n++;if(FILTERS.status!=='All')n++;if(FILTERS.search)n++;
      var on=document.querySelector('#rptBar button.chip.on');if(on&&on.textContent.trim()!=='All time')n++;
      b.innerHTML='<span>Filters &amp; report period'+(n?' ('+n+' active)':'')+'</span><small>'+(document.body.classList.contains('f-collapsed')?'Show ▾':'Hide ▴')+'</small>';}
  }
  /* ---------- auto-clear status messages ---------- */
  var seen=new WeakMap();
  setInterval(function(){var bar=$('rptBar');if(!bar)return;Array.prototype.forEach.call(bar.querySelectorAll('*'),function(e){
    if(e.children.length===0&&/^(Done|Ready)\b/.test((e.textContent||'').trim())){var t=seen.get(e);if(!t){seen.set(e,Date.now());}else if(Date.now()-t>8000){e.textContent='';seen.delete(e);}}});},2000);
  /* ---------- keyboard access + minimum text size ---------- */
  var st2=document.createElement('style');st2.textContent='.kpi:focus-visible,.aging-row:focus-visible,.attn-row:focus-visible,.hs-row:focus-visible,.leg-row:focus-visible,.rep-row:focus-visible,tr.main-row:focus-visible{outline:2px solid #2f6fdb;outline-offset:1px}.rep-rank,.kpi-badge .badge-lbl,small,.kpi-trend .trend-label,.attn-badge,.pill,th{font-size:11px!important}';st2.textContent+='#attentionList{max-height:560px;overflow:auto}.tab-content[data-tab="trends"] .t-panel:nth-child(2){align-self:start;min-height:0;height:auto}#attentionSummary{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#attentionSummary .seg-toggle{margin-left:auto}';document.head.appendChild(st2);
  function kb(){try{Array.prototype.forEach.call(document.querySelectorAll('.kpi,.aging-row,.attn-row,.hs-row,.leg-row,.rep-row,tr.main-row'),function(e){if(e.getAttribute('tabindex')===null){e.setAttribute('tabindex','0');e.setAttribute('role','button');}});}catch(x){}}
  document.addEventListener('keydown',function(ev){if((ev.key==='Enter'||ev.key===' ')&&ev.target&&ev.target.matches&&ev.target.matches('.kpi,.aging-row,.attn-row,.hs-row,.leg-row,.rep-row,tr.main-row')){ev.preventDefault();ev.target.click();}});
  /* ---------- wrap renderAll ---------- */
  var orig=window.renderAll;
  window.renderAll=function(){var fa=document.activeElement,fk=null;try{if(fa&&fa.matches&&fa.matches('.kpi,.aging-row,.attn-row,.hs-row,.leg-row,.rep-row')){fk=[fa.className.split(' ')[0],Array.prototype.indexOf.call(document.querySelectorAll('.'+fa.className.split(' ')[0]),fa)];}}catch(x){}orig.apply(this,arguments);try{if(fk){kb();var nl=document.querySelectorAll('.'+fk[0]);if(nl[fk[1]])nl[fk[1]].focus();}}catch(x){}try{strip();notes();filterToggle();kb();}catch(e){}};
  try{if(ALL_ROWS.length)window.renderAll();}catch(e){}
})();
