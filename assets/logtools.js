/* Observation Log: filter bar inside the log + weekly continuous scroll */
(function(){
  'use strict';
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var sortKey='new', savedMode=null, W0=3, mode='week', loaded=W0, nature='All', sig='', lastRows=[], groups=[], gOf={}, io=null, busy=false;
  var fmtDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'});
  var $=function(i){return document.getElementById(i);};
  function dayOf(r){var d=parseDate(r.dateObs);if(!d)return null;var p=fmtDay.format(d).split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
  function wkStart(d){var x=new Date(d.getTime());x.setDate(x.getDate()-x.getDay());return x;}
  function lab(s){var e=new Date(s.getTime());e.setDate(e.getDate()+6);var y=s.getFullYear()!==e.getFullYear();return s.getDate()+' '+MON[s.getMonth()]+(y?' '+s.getFullYear():'')+' – '+e.getDate()+' '+MON[e.getMonth()]+' '+e.getFullYear();}
  function groupsOf(rows){var g=[],map={},idx={};rows.forEach(function(r,i){var d=dayOf(r),k='none',s=null;if(d){s=wkStart(d);k=String(s.getTime());}
    var gi=map[k];if(gi===undefined){gi=g.length;map[k]=gi;g.push({label:s?lab(s):'No date',n:0,open:0,first:i});}
    g[gi].n++;if(isOpenStatus(r.status))g[gi].open++;idx[i]=gi;});return {g:g,idx:idx};}
  function sortDesc(rows){return rows.slice().sort(function(a,b){var da=parseDate(a.dateObs),db=parseDate(b.dateObs);return (db?db.getTime():0)-(da?da.getTime():0);});}
  function filt(rows){lastRows=rows;var out=nature==='All'?rows:rows.filter(function(r){return detailedNature(r.type)===nature;});
    var s=out.length+'|'+nature+'|'+mode+'|'+(out[0]?out[0].dateObs:'')+'|'+(out.length?out[out.length-1].dateObs:'');
    if(s!==sig){sig=s;loaded=W0;}return out;}
  function pageSize(rows){if(mode!=='week'||!rows.length)return 25;var G=groupsOf(sortDesc(rows)).g;if(loaded>=G.length)return rows.length;return Math.max(1,G[loaded].first);}
  function scroller(){var sc=document.querySelector('.log-scroll');if(!sc)return null;return (/auto|scroll/.test(getComputedStyle(sc).overflowY)&&sc.scrollHeight>sc.clientHeight+4)?sc:null;}
  function more(){if(busy||loaded>=groups.length)return;busy=true;loaded=Math.min(groups.length,loaded+2);try{renderTable(lastRows);}finally{busy=false;}}
  function mk(){
    if($('logFilters'))return true;
    var host=document.querySelector('.tab-content[data-tab="log"] .log-controls');if(!host)return false;
    var d=document.createElement('div');d.id='logFilters';
    var rng=['All time','Today','Yesterday','This week','Previous week','This month','Previous month'];
    d.innerHTML='<input id="lfSearch" type="search" placeholder="Search findings, location, observer...">'+
      '<label><span>Period</span><select id="lfRange"><option value="">Custom range</option>'+rng.map(function(x){return '<option>'+x+'</option>';}).join('')+'</select></label>'+
      '<label><span>Nature</span><select id="lfNature"><option value="All">All</option><option value="positive">Positive</option><option value="nearmiss">Near miss</option><option value="unsafeact">Unsafe act</option><option value="unsafecondition">Unsafe condition</option></select></label>'+
      '<label><span>Status</span><select id="lfStatus"><option>All</option><option>Open</option><option>Closed</option></select></label>'+
      '<label><span>Observer</span><select id="lfObserver"><option>All</option></select></label>'+
      '<label><span>Sort</span><select id="lfSort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="sev">Severity (high to low)</option><option value="open">Open first</option></select></label>'+
      '<label id="lfWkW"><span>Jump to week</span><select id="lfWeek"><option value="">Select...</option></select></label>'+
      '<button type="button" class="lf-btn" id="lfView"></button><button type="button" class="lf-btn" id="lfClear">Clear all</button>';
    host.parentNode.insertBefore(d,host);
    var t=null;$('lfSearch').addEventListener('input',function(e){clearTimeout(t);t=setTimeout(function(){var s=$('fSearch');if(s){s.value=e.target.value;s.dispatchEvent(new Event('input',{bubbles:true}));}else{FILTERS.search=e.target.value;renderAll();}},250);});
    $('lfStatus').addEventListener('change',function(e){FILTERS.status=e.target.value;syncDropdowns();renderAll();});
    $('lfObserver').addEventListener('change',function(e){FILTERS.observer=e.target.value;syncDropdowns();renderAll();});
    $('lfNature').addEventListener('change',function(e){nature=e.target.value;logPage=1;renderTable(lastRows);});
    $('lfRange').addEventListener('change',function(e){var v=e.target.value;if(!v)return;var c=Array.prototype.find.call(document.querySelectorAll('#rptBar button.chip'),function(b){return b.textContent.trim()===v;});if(c)c.click();});
    $('lfSort').addEventListener('change',function(e){sortKey=e.target.value;var dd=function(r){var x=parseDate(r.dateObs);return x?x.getTime():0;};
      var C={new:null,old:function(a,b){return dd(a)-dd(b);},sev:function(a,b){return (b.severity||0)-(a.severity||0)||dd(b)-dd(a);},open:function(a,b){return (isOpenStatus(b.status)?1:0)-(isOpenStatus(a.status)?1:0)||dd(b)-dd(a);}};
      window.__logCmp=C[sortKey]||null;if(sortKey!=='new'){if(mode==='week'){savedMode='week';mode='page';}}else if(savedMode==='week'){mode='week';savedMode=null;}
      loaded=W0;logPage=1;renderTable(lastRows);});
    $('lfView').addEventListener('click',function(){mode=mode==='week'?'page':'week';loaded=W0;logPage=1;renderTable(lastRows);});
    $('lfClear').addEventListener('click',function(){nature='All';sortKey='new';window.__logCmp=null;if(savedMode==='week'){mode='week';savedMode=null;}var c=Array.prototype.find.call(document.querySelectorAll('#rptBar button.chip'),function(b){return b.textContent.trim()==='All time';});if(c)c.click();var x=$('clearFiltersBtn');if(x)x.click();else renderAll();});
    $('lfWeek').addEventListener('change',function(e){var i=e.target.value;if(i==='')return;i=+i;if(i>=loaded){loaded=i+1;renderTable(lastRows);}
      var h=document.querySelector('#logBody tr.week-hdr[data-g="'+i+'"]'),sc=scroller();if(!h)return;if(!sc){window.scrollBy(0,h.getBoundingClientRect().top-12);return;}
      var th=sc.querySelector('thead th'),off=(th&&getComputedStyle(th).position==='sticky')?sc.querySelector('thead').offsetHeight:0;
      sc.scrollTop+=h.getBoundingClientRect().top-sc.getBoundingClientRect().top-off;});
    return true;
  }
  function bar(){
    if(!mk())return;
    var o=$('lfObserver'),obs=Array.from(new Set(ALL_ROWS.map(function(r){return r.observer;}))).sort();
    if(o.options.length!==obs.length+1){o.innerHTML='<option>All</option>'+obs.map(function(x){return '<option>'+escapeHtml(x)+'</option>';}).join('');}
    $('lfStatus').value=FILTERS.status;o.value=FILTERS.observer;$('lfNature').value=nature;
    if(document.activeElement!==$('lfSearch'))$('lfSearch').value=FILTERS.search||'';
    var on=document.querySelector('#rptBar button.chip.on'),t=on?on.textContent.trim():'',sel=$('lfRange');
    sel.value=Array.prototype.some.call(sel.options,function(x){return x.value===t&&t;})?t:'';
    var w=$('lfWeek');$('lfWkW').style.display=(mode==='week'&&sortKey==='new')?'':'none';
    w.innerHTML='<option value="">Select...</option>'+groups.map(function(g,i){return '<option value="'+i+'">'+escapeHtml(g.label)+' ('+g.n+')</option>';}).join('');
    $('lfView').textContent=mode==='week'?'Switch to pages':'Switch to weekly scroll';$('lfView').style.display=sortKey==='new'?'':'none';$('lfSort').value=sortKey;
  }
  function post(){
    var body=$('logBody');if(!body)return;
    if(io){io.disconnect();io=null;}
    var gi=groupsOf(logRowsCache);groups=gi.g;gOf=gi.idx;
    if(mode==='week'){
      var prev=-1,rows=body.querySelectorAll('tr.main-row'),shown=rows.length;
      Array.prototype.forEach.call(rows,function(tr){var i=+tr.getAttribute('data-i'),g=gOf[i];
        if(g!==prev){prev=g;var h=document.createElement('tr');h.className='week-hdr';h.setAttribute('data-g',g);
          h.innerHTML='<td colspan="6">'+escapeHtml(groups[g].label)+'<small>'+groups[g].n+' observation'+(groups[g].n===1?'':'s')+' · '+groups[g].open+' open</small></td>';
          tr.parentNode.insertBefore(h,tr);}});
      if(shown&&loaded<groups.length){var m=document.createElement('tr');m.className='week-more';m.innerHTML='<td colspan="6"><button type="button" class="lf-btn">Load older weeks</button></td>';body.appendChild(m);
        m.querySelector('button').onclick=more;
        if('IntersectionObserver' in window){io=new IntersectionObserver(function(en){if(en[0].isIntersecting)more();},{root:scroller(),rootMargin:'300px'});io.observe(m);}}
      var sum=$('logSummary');if(sum&&shown){sum.textContent='Showing '+shown+' of '+logRowsCache.length+' records · '+Math.min(loaded,groups.length)+' of '+groups.length+' weeks, newest first'+(loaded<groups.length?' (scroll for older weeks)':'');}
    }
    var pg=$('logPager');if(mode==='week'&&pg)pg.innerHTML='';
    bar();
  }
  var orig=window.renderTable;
  window.renderTable=function(rows){var out=filt(rows);if(mode==='week')logPage=1;LOG_PAGE_SIZE=pageSize(out);orig(out);post();};
  var css=document.createElement('style');
  css.textContent='#logFilters{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin:10px 0 4px}'+
   '#logFilters label{display:flex;flex-direction:column;gap:3px;font-size:11px;opacity:.95}#logFilters label span{font-weight:600;text-transform:uppercase;letter-spacing:.05em;opacity:.7;font-size:10.5px}'+
   '#logFilters input,#logFilters select,.lf-btn{background:var(--card);color:inherit;border:1px solid var(--line);border-radius:8px;padding:7px 10px;font:inherit;font-size:12.5px;min-height:34px}'+
   '#logFilters select option{background:var(--card)}#logFilters #lfSearch{flex:1 1 200px;min-width:160px}.lf-btn{cursor:pointer;font-weight:600}.lf-btn:hover{border-color:#0e9aa7}'+
   '.tab-panels.log-view{height:min(82vh,920px)}'+
   '#logBody tr.week-hdr td{background:rgba(14,154,167,.16);font-weight:700;font-size:12px;letter-spacing:.04em;text-transform:uppercase;padding:9px 14px;border-top:1px solid var(--line)}'+
   '#logBody tr.week-hdr td small{font-weight:500;opacity:.8;margin-left:12px;text-transform:none;letter-spacing:0}#logBody tr.week-more td{text-align:center;padding:14px}'+
   '@media(max-width:700px){.tab-panels.log-view{height:auto;min-height:0}.log-scroll{flex:none;height:68vh}#logFilters{gap:8px}#logFilters #lfSearch{flex:1 1 100%}#logFilters label{flex:1 1 calc(50% - 8px);min-width:0}#logFilters .lf-btn{flex:1 1 calc(50% - 8px)}#logFilters select{width:100%;min-width:0}#logFilters input,#logFilters select,.lf-btn{font-size:16px;min-height:42px}#logBody tr.week-hdr,#logBody tr.week-hdr td,#logBody tr.week-more,#logBody tr.week-more td{display:block;width:100%}}';
  document.head.appendChild(css);
  mk();try{if(ALL_ROWS.length)renderAll();}catch(e){}
})();
