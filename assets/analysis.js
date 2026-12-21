/* BQCL HSE register export: analysis tabs (Dashboard, Quarterly, Monthly, Observer, Designation, Acts & Conditions,
   Severity, Category, Open-Closed, Positive, Data Quality). Adds live-formula sheets to the ExcelJS workbook built by report2.js.
   Every figure is a COUNTIFS/SUM formula over the 'All Observations' sheet, with the computed value cached so it shows before recalculation. */
(function(root){
  'use strict';
  var NAVY='FF0F2A47', GREY='FF68748A', LIGHT='FFE8EDF4', BORDER={style:'thin',color:{argb:'FFC9D1DC'}};
  var FONT='Calibri', INT='#,##0', PCT='0.0%', DT='dd-mmm-yyyy';
  var SH="'All Observations'!";
  function colL(n){var s='';while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
  function lc(s){return String(s==null?'':s).toLowerCase();}
  function add(wb, ctx){
    var D=ctx.D, V=ctx.vals, N=V.length, L=7, LAST=6+N, PROJECT='Master Gas System III - Package 05';
    var IDX={A:0,B:1,D:3,E:4,G:6,H:7,J:9,M:13,O:14};
    function rng(c){return SH+'$'+c+'$'+L+':$'+c+'$'+LAST;}
    // ---- criteria + counting (formula text and its value) ----
    function K(col,op,val,ref){
      var f;
      if(op==='like') f='"*"&'+ref+'&"*"';
      else if(ref) f=(op==='='?'':'"'+op+'"&')+ref;
      else if(typeof val==='number') f=(op==='='?String(val):'"'+op+val+'"');
      else f='"'+(op==='='?'':op)+String(val).replace(/"/g,'""')+'"';
      var ix=IDX[col];
      var fn=function(row){
        var x=row[ix];
        if(op==='like') return lc(x).indexOf(lc(val))>=0;
        if(val instanceof Date){ if(!(x instanceof Date)) return false; var a=x.getTime(),b=val.getTime(); return op==='>='?a>=b:op==='<'?a<b:op==='<='?a<=b:op==='>'?a>b:a===b; }
        if(typeof val==='number'){ if(typeof x!=='number') return false; return op==='>='?x>=val:op==='<'?x<val:op==='<='?x<=val:op==='>'?x>val:x===val; }
        if(op==='<>') return lc(x)!==lc(val);
        return lc(x)===lc(val);
      };
      return {f:rng(col)+','+f, fn:fn};
    }
    function C(list){ var v=0; for(var i=0;i<V.length;i++){ var ok=true; for(var j=0;j<list.length;j++){ if(!list[j].fn(V[i])){ok=false;break;} } if(ok) v++; } return {f:'COUNTIFS('+list.map(function(k){return k.f;}).join(',')+')', v:v}; }
    var UA='Unsafe Act', UC='Unsafe Condition', POS='Positive';
    // ---- cell helpers ----
    function st(c,o){ o=o||{}; c.font={name:FONT,size:o.size||10,bold:!!o.b,color:{argb:o.color||'FF1E2939'},italic:!!o.i}; c.border={top:BORDER,bottom:BORDER,left:BORDER,right:BORDER}; if(o.fmt) c.numFmt=o.fmt; if(o.fill) c.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}}; if(o.al) c.alignment=o.al; return c; }
    function put(ws,r,c,v,o){ return st(ws.getCell(r,c),o).value=v, ws.getCell(r,c); }
    function fx(ws,r,c,f,v,o){ var cell=ws.getCell(r,c); cell.__r=v; if(typeof v==='number'&&!isFinite(v)){ if(root.console) console.warn('NaN at',ws.name,r,c,f); v=0; } cell.value={formula:f,result:v}; st(cell,o); return cell; }
    function hdr(ws,r,labels,c0){ c0=c0||1; labels.forEach(function(t,j){ var c=ws.getCell(r,c0+j); c.value=t; c.font={name:FONT,size:10,bold:true,color:{argb:'FFFFFFFF'}}; c.fill={type:'pattern',pattern:'solid',fgColor:{argb:NAVY}}; c.border={top:BORDER,bottom:BORDER,left:BORDER,right:BORDER}; c.alignment={horizontal:j?'center':'left',vertical:'middle',wrapText:true}; }); ws.getRow(r).height=30; }
    function sec(ws,r,t){ var c=ws.getCell(r,1); c.value=t; c.font={name:FONT,size:12,bold:true,color:{argb:NAVY}}; }
    function note(ws,r,t,c0){ var c=ws.getCell(r,c0||1); c.value=t; c.font={name:FONT,size:9,italic:true,color:{argb:GREY}}; }
    function sheet(name,title,sub,widths,tab){
      var ws=wb.addWorksheet(name,{properties:{tabColor:{argb:tab||NAVY}},views:[{showGridLines:false}]});
      widths.forEach(function(w,i){ ws.getColumn(i+1).width=w; });
      ws.getCell('A1').value='Bin Quraya Company Ltd. (BQCL)'; ws.getCell('A1').font={name:FONT,size:11,bold:true,color:{argb:GREY}};
      ws.getCell('A2').value=title; ws.getCell('A2').font={name:FONT,size:16,bold:true,color:{argb:NAVY}};
      ws.getCell('A3').value=sub; ws.getCell('A3').font={name:FONT,size:9,color:{argb:GREY}};
      ws.getCell('A4').value="Source: 'All Observations' tab of this workbook ("+N.toLocaleString('en-US')+" records)  |  all figures are live formulas"; ws.getCell('A4').font={name:FONT,size:9,color:{argb:GREY}};
      ws.orderNo=-1000+order++; return ws;
    }
    var order=0;
    // 8 standard columns: Total, UA, UC, Pos, Other, Closed, Open, High severity
    function tcols(ws,r,c,crit,o){
      var base=C(crit), a=C(crit.concat([K('G','=',UA)])), b=C(crit.concat([K('G','=',UC)])), p=C(crit.concat([K('G','=',POS)]));
      var cl=C(crit.concat([K('O','=','Closed')])), op=C(crit.concat([K('O','=','Open')])), hi=C(crit.concat([K('J','>=',4)]));
      fx(ws,r,c,base.f,base.v,{fmt:INT}); fx(ws,r,c+1,a.f,a.v,{fmt:INT}); fx(ws,r,c+2,b.f,b.v,{fmt:INT}); fx(ws,r,c+3,p.f,p.v,{fmt:INT});
      var oth=base.v-a.v-b.v-p.v; fx(ws,r,c+4,colL(c)+r+'-'+colL(c+1)+r+'-'+colL(c+2)+r+'-'+colL(c+3)+r,oth,{fmt:INT});
      fx(ws,r,c+5,cl.f,cl.v,{fmt:INT}); fx(ws,r,c+6,op.f,op.v,{fmt:INT}); fx(ws,r,c+7,hi.f,hi.v,{fmt:INT});
      return {tot:base.v,ua:a.v,uc:b.v,pos:p.v,oth:oth,cl:cl.v,op:op.v,hi:hi.v};
    }
    var TH=['Total','Unsafe acts','Unsafe conditions','Positive','Other types','Closed','Open','High severity (4-5)'];
    function sumRow(ws,r,c1,c2,first,last,label,labelCol,vals,o){
      put(ws,r,labelCol||1,label,{b:1,fill:LIGHT});
      for(var c=c1;c<=c2;c++){ var s=0; for(var q=first;q<=last;q++){ var x=ws.getCell(q,c).__r; s+=(typeof x==='number'?x:0); } fx(ws,r,c,'SUM('+colL(c)+first+':'+colL(c)+last+')',s,{b:1,fill:LIGHT,fmt:INT}); }
    }
    function pc(a,b){return b?a/b:0;}
    function blankCols(ws,r,c,col){ var ix=IDX[col], bl=V.filter(function(v){return !v[ix];}), R=rng(col), G=rng('G'), O=rng('O'), J=rng('J');
      var x={tot:bl.length,ua:bl.filter(function(v){return v[6]===UA;}).length,uc:bl.filter(function(v){return v[6]===UC;}).length,pos:bl.filter(function(v){return v[6]===POS;}).length,cl:bl.filter(function(v){return v[14]==='Closed';}).length,op:bl.filter(function(v){return v[14]==='Open';}).length,hi:bl.filter(function(v){return typeof v[9]==='number'&&v[9]>=4;}).length};
      fx(ws,r,c,'SUMPRODUCT(--('+R+'=""))',x.tot,{fmt:INT}); fx(ws,r,c+1,'SUMPRODUCT(('+R+'="")*('+G+'="Unsafe Act"))',x.ua,{fmt:INT}); fx(ws,r,c+2,'SUMPRODUCT(('+R+'="")*('+G+'="Unsafe Condition"))',x.uc,{fmt:INT}); fx(ws,r,c+3,'SUMPRODUCT(('+R+'="")*('+G+'="Positive"))',x.pos,{fmt:INT});
      x.oth=x.tot-x.ua-x.uc-x.pos; fx(ws,r,c+4,colL(c)+r+'-'+colL(c+1)+r+'-'+colL(c+2)+r+'-'+colL(c+3)+r,x.oth,{fmt:INT});
      fx(ws,r,c+5,'SUMPRODUCT(('+R+'="")*('+O+'="Closed"))',x.cl,{fmt:INT}); fx(ws,r,c+6,'SUMPRODUCT(('+R+'="")*('+O+'="Open"))',x.op,{fmt:INT}); fx(ws,r,c+7,'SUMPRODUCT(('+R+'="")*('+J+'>=4))',x.hi,{fmt:INT}); return x; }
    // ---- period lists ----
    var minT=Infinity,maxT=-Infinity; V.forEach(function(r){ if(r[1] instanceof Date){ var t=r[1].getTime(); if(t<minT)minT=t; if(t>maxT)maxT=t; } });
    if(minT===Infinity){ minT=maxT=Date.now(); }
    var d0=new Date(minT), quarters=[], months=[];
    for(var t=Date.UTC(d0.getUTCFullYear(),Math.floor(d0.getUTCMonth()/3)*3,1); t<=maxT; ){ var d=new Date(t); quarters.push({lab:'Q'+(Math.floor(d.getUTCMonth()/3)+1)+' '+d.getUTCFullYear(),s:new Date(t),e:new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+3,1))}); t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+3,1); }
    var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    for(var t2=Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),1); t2<=maxT; ){ var e=new Date(t2); months.push({lab:MN[e.getUTCMonth()]+' '+e.getUTCFullYear(),s:new Date(t2),e:new Date(Date.UTC(e.getUTCFullYear(),e.getUTCMonth()+1,1))}); t2=Date.UTC(e.getUTCFullYear(),e.getUTCMonth()+1,1); }
    var sub=PROJECT+'  |  Period: '+D.p.label+(D.who?'  |  Observer: '+D.who:'  |  All observers');
    var CH={}; // chart data
    // ======== Quarterly ========
    function periodSheet(name,title,list,step){
      var ws=sheet(name,title,sub,[13,13,15,11,11,13,11,11,9,9,12,11,10,12,12]);
      var extra=step===1?['Closure rate','Share of total','Cumulative total','Change vs prior']:['Closure rate','Share of total','Change vs prior'];
      hdr(ws,6,[step===1?'Month':'Quarter','Start date','Next start'].concat(TH,extra));
      var n=list.length, tr=7+n, rows=[];
      list.forEach(function(p,i){
        var r=7+i; put(ws,r,1,p.lab,{b:1}); put(ws,r,2,p.s,{fmt:DT,color:'FF0000FF'}); fx(ws,r,3,'EDATE(B'+r+','+(step===1?1:3)+')',p.e,{fmt:DT});
        var x=tcols(ws,r,4,[K('B','>=',p.s,'$B'+r),K('B','<',p.e,'$C'+r)]); rows.push(x);
        fx(ws,r,12,'IFERROR(I'+r+'/D'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); fx(ws,r,13,'IFERROR(D'+r+'/D$'+tr+',0)',pc(x.tot,N),{fmt:PCT});
        var ci=14; if(step===1){ var cum=0; for(var q=0;q<=i;q++)cum+=rows[q].tot; fx(ws,r,14,'SUM(D$7:D'+r+')',cum,{fmt:INT}); ci=15; }
        if(i&&rows[i-1].tot) fx(ws,r,ci,'IFERROR(D'+r+'/D'+(r-1)+'-1,"")',x.tot/rows[i-1].tot-1,{fmt:PCT}); else put(ws,r,ci,'');
      });
      sumRow(ws,tr,4,11,7,tr-1,'Total'); put(ws,tr,2,'',{fill:LIGHT}); put(ws,tr,3,'',{fill:LIGHT});
      var tot=rows.reduce(function(a,x){return a+x.tot;},0), cl=rows.reduce(function(a,x){return a+x.cl;},0);
      fx(ws,tr,12,'IFERROR(I'+tr+'/D'+tr+',0)',pc(cl,tot),{b:1,fill:LIGHT,fmt:PCT}); fx(ws,tr,13,'SUM(M7:M'+(tr-1)+')',tot?rows.reduce(function(a,x){return a+pc(x.tot,N);},0):0,{b:1,fill:LIGHT,fmt:PCT});
      var chk=C([]); put(ws,tr+2,1,'Check: total vs records',{b:1}); fx(ws,tr+2,4,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(ws,tr+2,5,'IF(D'+tr+'=D'+(tr+2)+',"Reconciles","CHECK")',tot===N?'Reconciles':'CHECK',{b:1});
      note(ws,tr+3,'Start dates (blue) are inputs; each row counts records with Date >= start and < next start.');
      ws.views=[{state:'frozen',xSplit:1,ySplit:6,showGridLines:false}];
      return {ws:ws,rows:rows,tr:tr};
    }
    var Q=periodSheet('Quarterly','Quarterly Observation Distribution',quarters,3);
    var M=periodSheet('Monthly','Monthly Observation Statistics',months,1);
    (function(){ var ws=M.ws,tr=M.tr, vals=M.rows.map(function(x){return x.tot;}), nz=vals.filter(function(x){return x>0;});
      put(ws,tr+3,1,'Monthly average',{b:1}); fx(ws,tr+3,4,'AVERAGEIF(D7:D'+(tr-1)+',">0")',nz.length?nz.reduce(function(a,b){return a+b;},0)/nz.length:0,{fmt:'#,##0.0'});
      var mx=Math.max.apply(null,vals); put(ws,tr+4,1,'Highest month',{b:1}); fx(ws,tr+4,4,'MAX(D7:D'+(tr-1)+')',mx,{fmt:INT}); fx(ws,tr+4,5,'INDEX(A7:A'+(tr-1)+',MATCH(D'+(tr+4)+',D7:D'+(tr-1)+',0))',months[vals.indexOf(mx)].lab,{b:1});
      put(ws,tr+5,1,'Months with no records',{b:1}); fx(ws,tr+5,4,'COUNTIF(D7:D'+(tr-1)+',0)',vals.filter(function(x){return x===0;}).length,{fmt:INT}); M.zero=tr+5; })();
    CH.q=Q.rows.map(function(x,i){return {l:quarters[i].lab,ua:x.ua,uc:x.uc,pos:x.pos,oth:x.oth};});
    CH.m=M.rows.map(function(x,i){return {l:months[i].lab,t:x.tot};});
    // ======== Observer ========
    var oc={},od0={}; V.forEach(function(r){ var k=lc(r[3]); oc[k]=(oc[k]||0)+1; if(!od0[k]) od0[k]=r[3]; });
    var onames=Object.keys(oc).sort(function(a,b){return oc[b]-oc[a]||(a<b?-1:1);}).map(function(k){return od0[k];});
    var wo=sheet('Observer Analysis','Observer-wise Analysis','All observers ranked by total observations (counts are live formulas)',[7,30,26,11,11,13,11,11,9,9,12,10,12,10]);
    hdr(wo,6,['Rank','Observer','Designation (as recorded)'].concat(TH,['Share of total','Cumulative share','Closure rate']));
    var OT=7+onames.length, ocum=0, orows=[];
    onames.forEach(function(n,i){ var r=7+i; put(wo,r,1,i+1,{fmt:'0'}); put(wo,r,2,n);
      var first=V.filter(function(x){return lc(x[3])===lc(n);})[0][4]; fx(wo,r,3,'INDEX('+rng('E')+',MATCH(B'+r+','+rng('D')+',0))',first);
      var x=tcols(wo,r,4,[K('D','=',n,'$B'+r)]); orows.push(x); ocum+=pc(x.tot,N);
      fx(wo,r,12,'IFERROR(D'+r+'/D$'+OT+',0)',pc(x.tot,N),{fmt:PCT}); fx(wo,r,13,'SUM(L$7:L'+r+')',ocum,{fmt:PCT}); fx(wo,r,14,'IFERROR(I'+r+'/D'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); });
    put(wo,OT,1,'',{fill:LIGHT}); put(wo,OT,2,'Total',{b:1,fill:LIGHT}); put(wo,OT,3,'',{fill:LIGHT}); sumRow(wo,OT,4,11,7,OT-1,'Total',2);
    put(wo,OT,1,'',{fill:LIGHT}); fx(wo,OT,12,'SUM(L7:L'+(OT-1)+')',ocum,{b:1,fill:LIGHT,fmt:PCT});
    put(wo,OT+2,2,'Check: total vs records',{b:1}); fx(wo,OT+2,4,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wo,OT+2,5,'IF(D'+OT+'=D'+(OT+2)+',"Reconciles","CHECK")','Reconciles',{b:1});
    put(wo,OT+3,2,'Distinct observers',{b:1}); fx(wo,OT+3,4,'COUNTA(B7:B'+(OT-1)+')',onames.length,{fmt:INT});
    wo.views=[{state:'frozen',xSplit:3,ySplit:6,showGridLines:false}]; wo.autoFilter={from:{row:6,column:1},to:{row:Math.max(7,OT-1),column:14}};
    CH.obs=onames.slice(0,10).map(function(n,i){return {l:n,v:orows[i].tot};});
    // ======== Designation ========
    function grp(x){ var s=lc(x); if(/hse|sms/.test(s)) return 'HSE team'; if(/supervisor|foreman|construction manager|\bcm\b|engineer|manager/.test(s)) return 'Site supervision / management'; return 'Workers / other'; }
    var dseen={}, dnames=[]; V.forEach(function(r){ var k=lc(r[4]); if(!dseen[k]){dseen[k]={n:r[4],c:0};dnames.push(k);} dseen[k].c++; });
    dnames.sort(function(a,b){return dseen[b].c-dseen[a].c||(a<b?-1:1);});
    var wd=sheet('Designation Analysis','Designation-wise Analysis','Designations exactly as recorded; the reporting group is an analysis aid only',[7,34,30,11,11,13,11,11,9,9,12,10,11]);
    hdr(wd,6,['Rank','Designation (as recorded)','Reporting group (analysis only)'].concat(TH,['Share of total','Closure rate']));
    var DT0=7+dnames.length, drows=[];
    dnames.forEach(function(k,i){ var r=7+i,n=dseen[k].n; put(wd,r,1,i+1,{fmt:'0'}); put(wd,r,2,n===''?'(blank)':n); put(wd,r,3,n===''?'Workers / other':grp(n),{color:'FF0000FF'});
      var x=(n==='')?blankCols(wd,r,4,'E'):tcols(wd,r,4,[K('E','=',n,'$B'+r)]); drows.push(x); fx(wd,r,12,'IFERROR(D'+r+'/D$'+DT0+',0)',pc(x.tot,N),{fmt:PCT}); fx(wd,r,13,'IFERROR(I'+r+'/D'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); });
    sumRow(wd,DT0,4,11,7,DT0-1,'Total',2); put(wd,DT0,1,'',{fill:LIGHT}); put(wd,DT0,3,'',{fill:LIGHT});
    fx(wd,DT0,12,'SUM(L7:L'+(DT0-1)+')',1,{b:1,fill:LIGHT,fmt:PCT});
    put(wd,DT0+1,2,'Check: total vs records',{b:1}); fx(wd,DT0+1,4,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wd,DT0+1,5,'IF(D'+DT0+'=D'+(DT0+1)+',"Reconciles","CHECK")','Reconciles',{b:1});
    var g0=DT0+4; sec(wd,g0-1,'By reporting group'); hdr(wd,g0,['','Reporting group',''].concat(TH,['Share of total','Closure rate']));
    var GN=['HSE team','Site supervision / management','Workers / other'], grows=[];
    GN.forEach(function(g,i){ var r=g0+1+i; put(wd,r,1,''); put(wd,r,2,g,{b:1}); put(wd,r,3,''); var tot={};
      for(var c=4;c<=11;c++){ var s=0; dnames.forEach(function(k,j){ if(grp(dseen[k].n)===g){ s+=wd.getCell(7+j,c).__r; } });
        fx(wd,r,c,'SUMIF($C$7:$C$'+(DT0-1)+',$B'+r+','+colL(c)+'$7:'+colL(c)+'$'+(DT0-1)+')',s,{fmt:INT}); tot[c]=s; }
      grows.push(tot); fx(wd,r,12,'IFERROR(D'+r+'/D$'+(g0+4)+',0)',pc(tot[4],N),{fmt:PCT}); fx(wd,r,13,'IFERROR(I'+r+'/D'+r+',0)',pc(tot[9],tot[4]),{fmt:PCT}); });
    var gt=g0+4; put(wd,gt,1,'',{fill:LIGHT}); put(wd,gt,3,'',{fill:LIGHT}); sumRow(wd,gt,4,11,g0+1,g0+3,'Total',2); fx(wd,gt,12,'SUM(L'+(g0+1)+':L'+(g0+3)+')',1,{b:1,fill:LIGHT,fmt:PCT});
    note(wd,gt+2,'Group mapping (blue, column C): names with HSE/SMS = HSE team; supervisor/engineer/foreman/manager = Site supervision / management; all others = Workers / other. Recorded designations are not changed.',2);
    wd.views=[{state:'frozen',xSplit:3,ySplit:6,showGridLines:false}];
    CH.grp=GN.map(function(g,i){return {l:g,v:grows[i][4]};});
    // ======== Severity ========
    var wsv=sheet('Severity','Severity-wise Distribution','Severity potential if left uncorrected: 0 = not applicable (positive observations), 1 = Negligible ... 5 = Critical',[40,10,11,11,13,11,11,9,9,12,11]);
    hdr(wsv,6,['Severity','Level'].concat(TH,['Share of total']));
    var LEVT=V.filter(function(v){return typeof v[9]==='number'&&v[9]>=0&&v[9]<=5&&v[9]===Math.floor(v[9]);}).length;
    var LAB=['0 - Not applicable (positive)','1 - Negligible','2 - Minor','3 - Moderate','4 - Serious','5 - Critical'], srows=[];
    for(var lv=0;lv<6;lv++){ var r=7+lv; put(wsv,r,1,LAB[lv],{b:1}); put(wsv,r,2,lv,{fmt:'0',color:'FF0000FF'}); var x=tcols(wsv,r,3,[K('J','=',lv,'$B'+r)]); srows.push(x); fx(wsv,r,11,'IFERROR(C'+r+'/C$13,0)',pc(x.tot,LEVT),{fmt:PCT}); }
    put(wsv,13,1,'Total',{b:1,fill:LIGHT}); put(wsv,13,2,'',{fill:LIGHT}); sumRow(wsv,13,3,10,7,12,'Total'); fx(wsv,13,11,'SUM(K7:K12)',1,{b:1,fill:LIGHT,fmt:PCT});
    var sblank=V.filter(function(v){return v[9]==='';}).length; put(wsv,14,1,'Records with no severity recorded',{b:1}); fx(wsv,14,3,'SUMPRODUCT(--('+rng('J')+'=""))',sblank,{fmt:INT});
    put(wsv,15,1,'Check: rated levels + unrated vs records',{b:1}); fx(wsv,15,3,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wsv,15,4,'IF(C13+C14=C15,"Reconciles","CHECK")',(LEVT+sblank===N)?'Reconciles':'CHECK',{b:1});
    var hi=srows[4].tot+srows[5].tot; put(wsv,16,1,'High severity (4-5) records',{b:1}); fx(wsv,16,3,'C11+C12',hi,{fmt:INT}); fx(wsv,16,4,'IFERROR(C16/C13,0)',pc(hi,LEVT),{fmt:PCT});
    put(wsv,17,1,'High severity share of non-positive records',{b:1}); fx(wsv,17,3,'IFERROR(C16/(C13-C7),0)',pc(hi,LEVT-srows[0].tot),{fmt:PCT});
    var sv=V.filter(function(r){return typeof r[9]==='number'&&r[9]>0;}); put(wsv,18,1,'Average severity (rated records, severity > 0)',{b:1}); fx(wsv,18,3,'AVERAGEIF('+rng('J')+',">0")',sv.length?sv.reduce(function(a,r){return a+r[9];},0)/sv.length:0,{fmt:'0.00'});
    sec(wsv,20,'Severity by quarter'); hdr(wsv,21,['Quarter','','Sev 0','Sev 1','Sev 2','Sev 3','Sev 4','Sev 5','Total']);
    quarters.forEach(function(q,i){ var r=22+i; put(wsv,r,1,q.lab,{b:1}); put(wsv,r,2,''); var s=0; for(var l=0;l<6;l++){ var k=C([K('B','>=',q.s,'Quarterly!$B'+(7+i)),K('B','<',q.e,'Quarterly!$C'+(7+i)),K('J','=',l)]); fx(wsv,r,3+l,k.f,k.v,{fmt:INT}); s+=k.v; } fx(wsv,r,9,'SUM(C'+r+':H'+r+')',s,{b:1,fmt:INT}); });
    var sq=22+quarters.length; put(wsv,sq,1,'Total',{b:1,fill:LIGHT}); put(wsv,sq,2,'',{fill:LIGHT}); sumRow(wsv,sq,3,9,22,sq-1,'Total');
    wsv.views=[{state:'frozen',ySplit:6,showGridLines:false}];
    CH.sev=srows.map(function(x,i){return {l:LAB[i],v:x.tot};});
    // ======== Category ========
    var cck={},cd0={}; V.forEach(function(r){ var k=lc(r[7]||''); cck[k]=(cck[k]||0)+1; if(!cd0[k]) cd0[k]=r[7]||''; });
    var cc={}; Object.keys(cck).forEach(function(k){ cc[cd0[k]]=cck[k]; });
    var cnames=Object.keys(cc).sort(function(a,b){return cc[b]-cc[a]||(a<b?-1:1);});
    var wc=sheet('Category Analysis','Category-wise Distribution','Section A: category exactly as recorded  |  Section B: individual categories counted per mention',[64,11,11,13,11,11,9,9,12,11,11]);
    sec(wc,5,'A. Categories as recorded'); hdr(wc,6,['Category (as recorded)'].concat(TH,['Share of total','Closure rate']));
    var CT=7+cnames.length, crows=[];
    cnames.forEach(function(n,i){ var r=7+i, x;
      if(n===''){ put(wc,r,1,'(blank)'); x=blankCols(wc,r,2,'H');
      } else { put(wc,r,1,n); x=tcols(wc,r,2,[K('H','=',n,'$A'+r)]); }
      crows.push(x); fx(wc,r,10,'IFERROR(B'+r+'/B$'+CT+',0)',pc(x.tot,N),{fmt:PCT}); fx(wc,r,11,'IFERROR(G'+r+'/B'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); });
    sumRow(wc,CT,2,9,7,CT-1,'Total'); fx(wc,CT,10,'SUM(J7:J'+(CT-1)+')',1,{b:1,fill:LIGHT,fmt:PCT}); put(wc,CT,11,'',{fill:LIGHT});
    put(wc,CT+1,1,'Check: total vs records',{b:1}); fx(wc,CT+1,2,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wc,CT+1,3,'IF(B'+CT+'=B'+(CT+1)+',"Reconciles","CHECK")','Reconciles',{b:1});
    var tk={}; cnames.forEach(function(n){ if(!n) return; n.replace('Slips, Trips & Falls','SLIPS_TOKEN').split(',').forEach(function(t){ t=t.trim(); if(t==='SLIPS_TOKEN') t='Slips, Trips & Falls'; if(t) tk[t]=(tk[t]||0)+cc[n]; }); });
    var tnames=Object.keys(tk).sort(function(a,b){return tk[b]-tk[a]||(a<b?-1:1);}), b0=CT+4, BT=b0+1+tnames.length;
    sec(wc,b0-1,'B. Individual categories (a record with several categories counts once under each)'); hdr(wc,b0,['Category (individual)'].concat(TH,['Share of mentions','Closure rate']));
    tnames.forEach(function(n,i){ var r=b0+1+i; put(wc,r,1,n); var x=tcols(wc,r,2,[K('H','like',n,'$A'+r)]); fx(wc,r,10,'IFERROR(B'+r+'/B$'+BT+',0)',0,{fmt:PCT}); fx(wc,r,11,'IFERROR(G'+r+'/B'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); });
    // fix share-of-mentions cached values
    var mt=0; tnames.forEach(function(n,i){ mt+=wc.getCell(b0+1+i,2).__r; }); tnames.forEach(function(n,i){ var r=b0+1+i; wc.getCell(r,10).value={formula:'IFERROR(B'+r+'/B$'+BT+',0)',result:pc(wc.getCell(r,2).__r,mt)}; });
    sumRow(wc,BT,2,9,b0+1,BT-1,'Total mentions'); fx(wc,BT,10,'SUM(J'+(b0+1)+':J'+(BT-1)+')',1,{b:1,fill:LIGHT,fmt:PCT}); put(wc,BT,11,'',{fill:LIGHT});
    wc.views=[{state:'frozen',xSplit:1,ySplit:6,showGridLines:false}];
    CH.cat=cnames.filter(function(n){return n;}).slice(0,10).map(function(n){return {l:n.length>38?n.slice(0,36)+'..':n,v:cc[n]};});
    // ======== Acts and Conditions ========
    var wa=sheet('Acts and Conditions','Unsafe Acts and Unsafe Conditions Summary','Type of observation: Unsafe Act, Unsafe Condition, Positive, and other recorded types',[44,13,13,13,13,13,13,13,13]);
    hdr(wa,6,['Type of observation','Total','Share of total','Closed','Open','Closure rate','Severity 4-5','High severity share','Avg severity']);
    var tr3=[['Unsafe acts',UA],['Unsafe conditions',UC],['Positive observations',POS]], av=[], ax=[];
    tr3.forEach(function(t,i){ var r=7+i; put(wa,r,1,t[0],{b:1}); var a=C([K('G','=',t[1])]), cl=C([K('G','=',t[1]),K('O','=','Closed')]), op=C([K('G','=',t[1]),K('O','=','Open')]), h=C([K('G','=',t[1]),K('J','>=',4)]);
      fx(wa,r,2,a.f,a.v,{fmt:INT}); fx(wa,r,4,cl.f,cl.v,{fmt:INT}); fx(wa,r,5,op.f,op.v,{fmt:INT}); fx(wa,r,7,h.f,h.v,{fmt:INT}); ax.push({tot:a.v,cl:cl.v,op:op.v,hi:h.v});
      var rs=V.filter(function(v){return v[6]===t[1]&&typeof v[9]==='number'&&v[9]>0;}); fx(wa,r,9,'IFERROR(AVERAGEIFS('+rng('J')+','+rng('G')+',"'+t[1]+'",'+rng('J')+',">0"),0)',rs.length?rs.reduce(function(s,v){return s+v[9];},0)/rs.length:0,{fmt:'0.00'}); });
    var tcl=V.filter(function(v){return v[14]==='Closed';}).length, top=V.filter(function(v){return v[14]==='Open';}).length, thi=V.filter(function(v){return typeof v[9]==='number'&&v[9]>=4;}).length;
    var o4={tot:N-ax[0].tot-ax[1].tot-ax[2].tot,cl:tcl-ax[0].cl-ax[1].cl-ax[2].cl,op:top-ax[0].op-ax[1].op-ax[2].op,hi:thi-ax[0].hi-ax[1].hi-ax[2].hi}; ax.push(o4);
    put(wa,10,1,'Other recorded types',{b:1}); fx(wa,10,2,'COUNTA('+rng('A')+')-SUM(B7:B9)',o4.tot,{fmt:INT}); fx(wa,10,4,'COUNTIFS('+rng('O')+',"Closed")-SUM(D7:D9)',o4.cl,{fmt:INT}); fx(wa,10,5,'COUNTIFS('+rng('O')+',"Open")-SUM(E7:E9)',o4.op,{fmt:INT}); fx(wa,10,7,'COUNTIFS('+rng('J')+',">=4")-SUM(G7:G9)',o4.hi,{fmt:INT});
    var ro=V.filter(function(v){return v[6]!==UA&&v[6]!==UC&&v[6]!==POS&&typeof v[9]==='number'&&v[9]>0;}); fx(wa,10,9,'IFERROR((SUMIF('+rng('J')+',">0")-SUMIFS('+rng('J')+','+rng('G')+',"Unsafe Act")-SUMIFS('+rng('J')+','+rng('G')+',"Unsafe Condition")-SUMIFS('+rng('J')+','+rng('G')+',"Positive"))/(COUNTIF('+rng('J')+',">0")-COUNTIFS('+rng('G')+',"Unsafe Act",'+rng('J')+',">0")-COUNTIFS('+rng('G')+',"Unsafe Condition",'+rng('J')+',">0")-COUNTIFS('+rng('G')+',"Positive",'+rng('J')+',">0")),0)',ro.length?ro.reduce(function(s,v){return s+v[9];},0)/ro.length:0,{fmt:'0.00'});
    for(var q3=7;q3<=10;q3++){ var xx=ax[q3-7]; fx(wa,q3,3,'IFERROR(B'+q3+'/B$11,0)',pc(xx.tot,N),{fmt:PCT}); fx(wa,q3,6,'IFERROR(D'+q3+'/B'+q3+',0)',pc(xx.cl,xx.tot),{fmt:PCT}); fx(wa,q3,8,'IFERROR(G'+q3+'/B'+q3+',0)',pc(xx.hi,xx.tot),{fmt:PCT}); }
    put(wa,11,1,'Total',{b:1,fill:LIGHT}); [2,4,5,7].forEach(function(c){ var k={2:'tot',4:'cl',5:'op',7:'hi'}[c]; fx(wa,11,c,'SUM('+colL(c)+'7:'+colL(c)+'10)',N&&ax.reduce(function(s,x){return s+x[k];},0),{b:1,fill:LIGHT,fmt:INT}); });
    fx(wa,11,3,'SUM(C7:C10)',1,{b:1,fill:LIGHT,fmt:PCT}); fx(wa,11,6,'IFERROR(D11/B11,0)',pc(tcl,N),{b:1,fill:LIGHT,fmt:PCT}); fx(wa,11,8,'IFERROR(G11/B11,0)',pc(thi,N),{b:1,fill:LIGHT,fmt:PCT}); put(wa,11,9,'',{fill:LIGHT});
    put(wa,12,1,'Check: total vs records',{b:1}); fx(wa,12,2,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wa,12,3,'IF(B11=B12,"Reconciles","CHECK")','Reconciles',{b:1});
    put(wa,13,1,'Unsafe conditions per unsafe act',{b:1}); fx(wa,13,2,'IFERROR(B8/B7,0)',ax[0].tot?ax[1].tot/ax[0].tot:0,{fmt:'0.0'});
    sec(wa,15,'Unsafe acts vs unsafe conditions by quarter (linked to Quarterly)'); hdr(wa,16,['Quarter','Unsafe acts','Unsafe conditions','Positive','Other types','Total','Unsafe act share (acts + conditions)']);
    quarters.forEach(function(q,i){ var r=17+i,x=Q.rows[i]; fx(wa,r,1,'Quarterly!A'+(7+i),q.lab,{b:1}); [[2,'E',x.ua],[3,'F',x.uc],[4,'G',x.pos],[5,'H',x.oth],[6,'D',x.tot]].forEach(function(z){ fx(wa,r,z[0],'Quarterly!'+z[1]+(7+i),z[2],{fmt:INT}); }); fx(wa,r,7,'IFERROR(B'+r+'/(B'+r+'+C'+r+'),0)',pc(x.ua,x.ua+x.uc),{fmt:PCT}); });
    var aq=17+quarters.length; put(wa,aq,1,'Total',{b:1,fill:LIGHT}); sumRow(wa,aq,2,6,17,aq-1,'Total'); fx(wa,aq,7,'IFERROR(B'+aq+'/(B'+aq+'+C'+aq+'),0)',pc(ax[0].tot,ax[0].tot+ax[1].tot),{b:1,fill:LIGHT,fmt:PCT});
    var rowp=aq+3;
    [[UA,'Top 10 categories - Unsafe acts',7],[UC,'Top 10 categories - Unsafe conditions',8]].forEach(function(b){ var cx={},cxd={}; V.forEach(function(v){ if(v[6]===b[0]&&v[7]){ var k=lc(v[7]); cx[k]=(cx[k]||0)+1; if(!cxd[k]) cxd[k]=v[7]; } });
      var top10=Object.keys(cx).sort(function(a,c2){return cx[c2]-cx[a]||(a<c2?-1:1);}).slice(0,10).map(function(k){return cxd[k];}); sec(wa,rowp,b[1]); hdr(wa,rowp+1,['Category (as recorded)','Count','Share','Closed','Open','High severity (4-5)']);
      top10.forEach(function(n,i){ var r=rowp+2+i; put(wa,r,1,n); var a=C([K('G','=',b[0]),K('H','=',n,'$A'+r)]),cl=C([K('G','=',b[0]),K('H','=',n,'$A'+r),K('O','=','Closed')]),op=C([K('G','=',b[0]),K('H','=',n,'$A'+r),K('O','=','Open')]),h=C([K('G','=',b[0]),K('H','=',n,'$A'+r),K('J','>=',4)]);
        fx(wa,r,2,a.f,a.v,{fmt:INT}); fx(wa,r,3,'IFERROR(B'+r+'/$B$'+b[2]+',0)',pc(a.v,ax[b[2]-7].tot),{fmt:PCT}); fx(wa,r,4,cl.f,cl.v,{fmt:INT}); fx(wa,r,5,op.f,op.v,{fmt:INT}); fx(wa,r,6,h.f,h.v,{fmt:INT}); });
      rowp+=14; });
    var oth=(function(){ var m={},d={}; V.forEach(function(v){ if(v[6]!==UA&&v[6]!==UC&&v[6]!==POS){ var k=lc(v[6]); m[k]=1; if(!d[k]) d[k]=v[6]; } }); return Object.keys(m).map(function(k){return d[k];}); })();
    sec(wa,rowp,'Other recorded types (non-standard values in the Type column)'); hdr(wa,rowp+1,['Type value as recorded','Count','Closed','Open']);
    oth.forEach(function(n,i){ var r=rowp+2+i; put(wa,r,1,n); var a=C([K('G','=',n,'$A'+r)]),cl=C([K('G','=',n,'$A'+r),K('O','=','Closed')]),op=C([K('G','=',n,'$A'+r),K('O','=','Open')]); fx(wa,r,2,a.f,a.v,{fmt:INT}); fx(wa,r,3,cl.f,cl.v,{fmt:INT}); fx(wa,r,4,op.f,op.v,{fmt:INT}); });
    if(oth.length){ var oe=rowp+2+oth.length; put(wa,oe,1,'Total',{b:1,fill:LIGHT}); sumRow(wa,oe,2,4,rowp+2,oe-1,'Total'); }
    // ======== Open-Closed ========
    var wst=sheet('Open-Closed Status','Open and Closed Observation Summary','Status as recorded; ageing is measured to the report date in cell B5',[44,13,22,20,22,13,34,12,12]);
    var rd=new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),new Date().getUTCDate())); if(ctx.reportDate) rd=ctx.reportDate;
    put(wst,5,1,'Report date (input)',{b:1}); put(wst,5,2,rd,{fmt:DT,color:'FF0000FF'});
    hdr(wst,7,['Status','Total','Share','Unsafe acts','Unsafe conditions','Positive','Other types','High severity (4-5)']);
    var sr={};
    ['Closed','Open'].forEach(function(s,i){ var r=8+i; put(wst,r,1,s,{b:1}); var a=C([K('O','=',s)]),u=C([K('O','=',s),K('G','=',UA)]),c2=C([K('O','=',s),K('G','=',UC)]),p=C([K('O','=',s),K('G','=',POS)]),h=C([K('O','=',s),K('J','>=',4)]);
      fx(wst,r,2,a.f,a.v,{fmt:INT}); fx(wst,r,3,'IFERROR(B'+r+'/B$10,0)',pc(a.v,N),{fmt:PCT}); fx(wst,r,4,u.f,u.v,{fmt:INT}); fx(wst,r,5,c2.f,c2.v,{fmt:INT}); fx(wst,r,6,p.f,p.v,{fmt:INT}); fx(wst,r,7,'B'+r+'-D'+r+'-E'+r+'-F'+r,a.v-u.v-c2.v-p.v,{fmt:INT}); fx(wst,r,8,h.f,h.v,{fmt:INT}); sr[s]={tot:a.v}; });
    put(wst,10,1,'Total',{b:1,fill:LIGHT}); [2,4,5,6,7,8].forEach(function(c){ var s=0; [8,9].forEach(function(rr){ s+=wst.getCell(rr,c).__r; }); fx(wst,10,c,'SUM('+colL(c)+'8:'+colL(c)+'9)',s,{b:1,fill:LIGHT,fmt:INT}); }); fx(wst,10,3,'SUM(C8:C9)',1,{b:1,fill:LIGHT,fmt:PCT});
    put(wst,11,1,'Closure rate',{b:1}); fx(wst,11,2,'IFERROR(B8/B10,0)',pc(sr.Closed.tot,N),{fmt:PCT});
    put(wst,12,1,'Check: total vs records',{b:1}); fx(wst,12,2,'COUNTA('+rng('A')+')',N,{fmt:INT}); fx(wst,12,3,'IF(B10=B12,"Reconciles","CHECK")','Reconciles',{b:1});
    sec(wst,14,'Open and closed by quarter'); hdr(wst,15,['Quarter','Total','Closed','Open','Closure rate']);
    quarters.forEach(function(q,i){ var r=16+i,x=Q.rows[i]; fx(wst,r,1,'Quarterly!A'+(7+i),q.lab,{b:1}); fx(wst,r,2,'Quarterly!D'+(7+i),x.tot,{fmt:INT}); fx(wst,r,3,'Quarterly!I'+(7+i),x.cl,{fmt:INT}); fx(wst,r,4,'Quarterly!J'+(7+i),x.op,{fmt:INT}); fx(wst,r,5,'IFERROR(C'+r+'/B'+r+',0)',pc(x.cl,x.tot),{fmt:PCT}); });
    var a0=16+quarters.length+2; sec(wst,a0,'Open observations - ageing'); hdr(wst,a0+1,['Age band (days since observation)','From (days)','To (days)','Open count','Share of open']);
    var openV=V.filter(function(v){return v[14]==='Open';}), DAYMS=86400000;
    var bands=[['0 - 7 days',0,7],['8 - 14 days',8,14],['15 - 30 days',15,30],['31 - 60 days',31,60],['Over 60 days',61,99999]], ageRows=[];
    bands.forEach(function(b,i){ var r=a0+2+i; put(wst,r,1,b[0],{b:1}); put(wst,r,2,b[1],{fmt:'0',color:'FF0000FF'}); put(wst,r,3,b[2],{fmt:'0',color:'FF0000FF'});
      var n=openV.filter(function(v){ if(!(v[1] instanceof Date)) return false; var age=Math.round((rd.getTime()-v[1].getTime())/DAYMS); return age>=b[1]&&age<=b[2]; }).length; ageRows.push(n);
      fx(wst,r,4,'COUNTIFS('+rng('O')+',"Open",'+rng('B')+',"<="&($B$5-B'+r+'),'+rng('B')+',">="&($B$5-C'+r+'))',n,{fmt:INT}); fx(wst,r,5,'IFERROR(D'+r+'/D$'+(a0+7)+',0)',pc(n,openV.length),{fmt:PCT}); });
    put(wst,a0+7,1,'Total open',{b:1,fill:LIGHT}); put(wst,a0+7,2,'',{fill:LIGHT}); put(wst,a0+7,3,'',{fill:LIGHT}); fx(wst,a0+7,4,'SUM(D'+(a0+2)+':D'+(a0+6)+')',ageRows.reduce(function(a,b){return a+b;},0),{b:1,fill:LIGHT,fmt:INT}); fx(wst,a0+7,5,'SUM(E'+(a0+2)+':E'+(a0+6)+')',openV.length?1:0,{b:1,fill:LIGHT,fmt:PCT});
    put(wst,a0+8,1,'Check vs open count above',{b:1}); fx(wst,a0+8,4,'B9',openV.length,{fmt:INT}); fx(wst,a0+8,5,'IF(D'+(a0+7)+'=D'+(a0+8)+',"Reconciles","CHECK")',ageRows.reduce(function(a,b){return a+b;},0)===openV.length?'Reconciles':'CHECK',{b:1});
    var s0=a0+10; sec(wst,s0,'By severity'); hdr(wst,s0+1,['Severity','Open','Closed','Total']);
    for(var l2=0;l2<6;l2++){ var r=s0+2+l2; put(wst,r,1,LAB[l2],{b:1}); var o=C([K('O','=','Open'),K('J','=',l2)]),c3=C([K('O','=','Closed'),K('J','=',l2)]); fx(wst,r,2,o.f,o.v,{fmt:INT}); fx(wst,r,3,c3.f,c3.v,{fmt:INT}); fx(wst,r,4,'B'+r+'+C'+r,o.v+c3.v,{fmt:INT}); }
    put(wst,s0+8,1,'Total',{b:1,fill:LIGHT}); sumRow(wst,s0+8,2,4,s0+2,s0+7,'Total');
    var l0=s0+11; sec(wst,l0-1,'List of open observations (linked to the All Observations tab)'); hdr(wst,l0,['Register No.','Date','Observer','Designation','Location','Type','Category','Severity','Days open']);
    D.rows.forEach(function(row,i){ if(V[i][14]!=='Open') return; var sr2=7+i; l0++; var r=l0;
      fx(wst,r,1,SH+'A'+sr2,V[i][0],{fmt:'0',al:{horizontal:'left'}}); fx(wst,r,2,SH+'B'+sr2,V[i][1],{fmt:DT}); [[3,'D',3],[4,'E',4],[5,'F',5],[6,'G',6],[7,'H',7]].forEach(function(z){ fx(wst,r,z[0],SH+z[1]+sr2,V[i][z[2]]||''); });
      fx(wst,r,8,SH+'J'+sr2,V[i][9]===''?0:V[i][9],{fmt:'0'}); fx(wst,r,9,'$B$5-B'+r,V[i][1] instanceof Date?Math.round((rd.getTime()-V[i][1].getTime())/DAYMS):0,{fmt:'0'}); });
    // ======== Positive ========
    var wp=sheet('Positive Analysis','Positive Observations (reported separately)','Positive observations are recognised good practices; they carry severity 0 and are excluded from hazard rates',[44,13,15,13,16],'FF2E9E5B');
    hdr(wp,6,['Measure','Value']);
    var pos=ax[2]; var psv=C([K('G','=',POS),K('J','<>',0)]);
    var meas=[['Positive observations','COUNTIFS('+rng('G')+',"Positive")',pos.tot,INT],['Share of all observations','IFERROR(B7/COUNTA('+rng('A')+'),0)',pc(pos.tot,N),PCT],['Closed','COUNTIFS('+rng('G')+',"Positive",'+rng('O')+',"Closed")',pos.cl,INT],['Open','COUNTIFS('+rng('G')+',"Positive",'+rng('O')+',"Open")',pos.op,INT],['Positive records with severity other than 0','COUNTIFS('+rng('G')+',"Positive",'+rng('J')+',"<>0")',V.filter(function(v){return v[6]===POS&&v[9]!==0;}).length,INT],['Positive observations per 100 unsafe acts + conditions',"IFERROR(B7/('Acts and Conditions'!B7+'Acts and Conditions'!B8)*100,0)",(ax[0].tot+ax[1].tot)?pos.tot/(ax[0].tot+ax[1].tot)*100:0,'0.0']];
    meas.forEach(function(m,i){ put(wp,7+i,1,m[0],{b:1}); fx(wp,7+i,2,m[1],m[2],{fmt:m[3]}); });
    sec(wp,14,'Positive observations by quarter'); hdr(wp,15,['Quarter','Positive','Total observations','Positive share']);
    quarters.forEach(function(q,i){ var r=16+i,x=Q.rows[i]; fx(wp,r,1,'Quarterly!A'+(7+i),q.lab,{b:1}); fx(wp,r,2,'Quarterly!G'+(7+i),x.pos,{fmt:INT}); fx(wp,r,3,'Quarterly!D'+(7+i),x.tot,{fmt:INT}); fx(wp,r,4,'IFERROR(B'+r+'/C'+r+',0)',pc(x.pos,x.tot),{fmt:PCT}); });
    var pq=16+quarters.length; put(wp,pq,1,'Total',{b:1,fill:LIGHT}); sumRow(wp,pq,2,3,16,pq-1,'Total'); fx(wp,pq,4,'IFERROR(B'+pq+'/C'+pq+',0)',pc(pos.tot,N),{b:1,fill:LIGHT,fmt:PCT});
    var pm=pq+2; sec(wp,pm,'Positive observations by month'); hdr(wp,pm+1,['Month','Positive','Total observations','Positive share']);
    months.forEach(function(m,i){ var r=pm+2+i,x=M.rows[i]; fx(wp,r,1,'Monthly!A'+(7+i),m.lab,{b:1}); fx(wp,r,2,'Monthly!G'+(7+i),x.pos,{fmt:INT}); fx(wp,r,3,'Monthly!D'+(7+i),x.tot,{fmt:INT}); fx(wp,r,4,'IFERROR(B'+r+'/C'+r+',0)',pc(x.pos,x.tot),{fmt:PCT}); });
    var pme=pm+2+months.length; put(wp,pme,1,'Total',{b:1,fill:LIGHT}); sumRow(wp,pme,2,3,pm+2,pme-1,'Total'); fx(wp,pme,4,'IFERROR(B'+pme+'/C'+pme+',0)',pc(pos.tot,N),{b:1,fill:LIGHT,fmt:PCT});
    var po=pme+2, pcn={}, pcd={}; V.forEach(function(v){ if(v[6]===POS){ var k=lc(v[3]); pcn[k]=(pcn[k]||0)+1; if(!pcd[k]) pcd[k]=v[3]; } }); var ptop=Object.keys(pcn).sort(function(a,b){return pcn[b]-pcn[a]||(a<b?-1:1);}).slice(0,15).map(function(k){return pcd[k];});
    sec(wp,po,'Top 15 observers by positive observations'); hdr(wp,po+1,['Observer','Positive','Share of all positive','Observer total','Positive share of observer total']);
    ptop.forEach(function(n,i){ var r=po+2+i; put(wp,r,1,n); var a=C([K('D','=',n,'$A'+r),K('G','=',POS)]),t3=C([K('D','=',n,'$A'+r)]); fx(wp,r,2,a.f,a.v,{fmt:INT}); fx(wp,r,3,'IFERROR(B'+r+'/$B$7,0)',pc(a.v,pos.tot),{fmt:PCT}); fx(wp,r,4,t3.f,t3.v,{fmt:INT}); fx(wp,r,5,'IFERROR(B'+r+'/D'+r+',0)',pc(a.v,t3.v),{fmt:PCT}); });
    var pg=po+2+ptop.length+2; sec(wp,pg,'Positive observations by designation group'); hdr(wp,pg+1,['Reporting group','Positive','Share of all positive']);
    for(var gi=0;gi<3;gi++){ var r=pg+2+gi; fx(wp,r,1,"'Designation Analysis'!B"+(g0+1+gi),GN[gi],{b:1}); fx(wp,r,2,"'Designation Analysis'!G"+(g0+1+gi),grows[gi][7],{fmt:INT}); fx(wp,r,3,'IFERROR(B'+r+'/$B$7,0)',pc(grows[gi][7],pos.tot),{fmt:PCT}); }
    put(wp,pg+5,1,'Total',{b:1,fill:LIGHT}); sumRow(wp,pg+5,2,2,pg+2,pg+4,'Total'); fx(wp,pg+5,3,'SUM(C'+(pg+2)+':C'+(pg+4)+')',1,{b:1,fill:LIGHT,fmt:PCT});
    // ======== Data Quality ========
    var wq=sheet('Data Quality','Data-Quality Flags','Issues are flagged only - no data in the register has been changed',[6,62,14,14,12,80],'FFC0392B');
    hdr(wq,6,['#','Check','Result','Expected','Status','Note']);
    var nonstd=V.filter(function(v){return v[6]!==UA&&v[6]!==UC&&v[6]!==POS;}), p0=V.filter(function(v){return v[6]!==POS&&v[9]===0;}), bc=V.filter(function(v){return !v[7];});
    var multi=0, od={}; V.forEach(function(v){ var k=lc(v[3]); (od[k]=od[k]||{})[lc(v[4])]=1; }); Object.keys(od).forEach(function(k){ if(Object.keys(od[k]).length>1) multi++; });
    var multiCat=V.filter(function(v){ return String(v[7]||'').replace('Slips, Trips','Slips Trips').indexOf(', ')>=0; }).length;
    var blankCore=V.filter(function(v){return !v[3]||!v[4]||!v[5]||v[9]===''||!v[14];}).length;
    var closedNoCor=V.filter(function(v){return v[14]==='Closed'&&!v[13];}).length;
    var late=V.reduce(function(m,v){ return (v[1] instanceof Date&&v[1].getTime()>m)?v[1].getTime():m; },0), early=V.reduce(function(m,v){ return (v[1] instanceof Date&&v[1].getTime()<m)?v[1].getTime():m; },Infinity);
    var chk=[
     ['Records in All Observations vs Summary tab total','COUNTA('+rng('A')+')',N,"Summary!E8",N,INT,'Summary tab agrees.'],
     ['Open records vs Summary tab','COUNTIF('+rng('O')+',"Open")',top,'Summary!E10',top,INT,'Summary tab agrees.'],
     ['Type values other than Unsafe Act / Unsafe Condition / Positive','COUNTA('+rng('A')+')-COUNTIF('+rng('G')+',"Unsafe Act")-COUNTIF('+rng('G')+',"Unsafe Condition")-COUNTIF('+rng('G')+',"Positive")',nonstd.length,0,0,INT,'Non-standard Type text; reported as "Other types" (see Acts and Conditions tab).'],
     ['Positive records with severity other than 0','COUNTIFS('+rng('G')+',"Positive",'+rng('J')+',"<>0")',V.filter(function(v){return v[6]===POS&&v[9]!==0;}).length,0,0,INT,'All positive observations should carry severity 0.'],
     ['Non-positive records with severity 0','COUNTIFS('+rng('G')+',"<>Positive",'+rng('J')+',0)',p0.length,0,0,INT,'Severity 0 on records whose type is not Positive.'],
     ['Blank category','SUMPRODUCT(--('+rng('H')+'=""))',bc.length,0,0,INT,'Category is empty.'],
     ['Multi-category entries (several categories in one record)','SUMPRODUCT(--ISNUMBER(SEARCH(", ",SUBSTITUTE('+rng('H')+',"Slips, Trips","Slips Trips"))))',multiCat,0,0,INT,'Informational. Counted as recorded in Category Analysis section A and per mention in section B.'],
     ['Blank observer, designation, location, severity or status','SUMPRODUCT(--('+rng('D')+'=""))+SUMPRODUCT(--('+rng('E')+'=""))+SUMPRODUCT(--('+rng('F')+'=""))+SUMPRODUCT(--('+rng('J')+'=""))+SUMPRODUCT(--('+rng('O')+'=""))',blankCore,0,0,INT,'Core fields should not be blank.'],
     ['Closed records with blank corrective action','SUMPRODUCT(('+rng('O')+'="Closed")*('+rng('N')+'=""))',closedNoCor,0,0,INT,'Closed records should carry a corrective action.'],
     ['Observers recorded under more than one designation',String(multi),multi,0,0,INT,'Static count at export time.'],
     ['Latest observation date (vs report date)','MAX('+rng('B')+')',late?new Date(late):'', "'Open-Closed Status'!B5",rd,DT,'Must not exceed the report date.'],
     ['Months with no records in the period','Monthly!D'+M.zero,M.rows.filter(function(x){return x.tot===0;}).length,0,0,INT,'Informational.'],
     ['Open records older than 30 days',"'Open-Closed Status'!D"+(a0+5)+"+'Open-Closed Status'!D"+(a0+6),ageRows[3]+ageRows[4],0,0,INT,'Open items beyond 30 days at the report date.']
    ];
    chk.forEach(function(c,i){ var r=7+i; put(wq,r,1,i+1,{fmt:'0'}); put(wq,r,2,c[0],{al:{wrapText:true,vertical:'top'}}); fx(wq,r,3,c[1],c[2],{fmt:c[5]}); fx(wq,r,4,String(c[3]).charAt(0)==="'"||/^[A-Za-z]/.test(String(c[3]))?c[3]:String(c[3]),c[4],{fmt:c[5]});
      var okv=(c[2] instanceof Date)?(c[2].getTime()<=(c[4] instanceof Date?c[4].getTime():0)):(c[2]===c[4]);
      fx(wq,r,5,/Latest/.test(c[0])?'IF(C'+r+'<=D'+r+',"OK","Review")':'IF(C'+r+'=D'+r+',"OK","Review")',okv?'OK':'Review',{b:1}); put(wq,r,6,c[6],{al:{wrapText:true,vertical:'top'}}); wq.getRow(r).height=30; });
    var qe=7+chk.length; put(wq,qe+1,2,'Overall: checks needing review',{b:1}); fx(wq,qe+1,3,'COUNTIF(E7:E'+(qe-1)+',"Review")',0,{b:1});
    var fl=[]; V.forEach(function(v,i){ if(v[6]!==UA&&v[6]!==UC&&v[6]!==POS) fl.push([i,'Non-standard Type value']); if(v[6]!==POS&&v[9]===0) fl.push([i,'Severity 0 on non-positive record']); if(!v[7]) fl.push([i,'Blank category']); });
    var fr=qe+4; sec(wq,fr-1,'Flagged records (linked to All Observations; sheet row shown for reference)'); hdr(wq,fr,['Row','Issue','Register No.','Severity','Type','Observer | category | date']);
    fl.forEach(function(f,k){ var r=fr+1+k,sr3=7+f[0],v=V[f[0]]; put(wq,r,1,sr3,{fmt:'0'}); put(wq,r,2,f[1]); fx(wq,r,3,SH+'A'+sr3,v[0],{fmt:'0',al:{horizontal:'left'}}); fx(wq,r,4,SH+'J'+sr3,v[9]===''?0:v[9],{fmt:'0'}); fx(wq,r,5,SH+'G'+sr3,v[6]); put(wq,r,6,v[3]+'  |  '+(v[7]||'(no category)')); });
    wq.views=[{state:'frozen',ySplit:6,showGridLines:false}];
    // fix overall count cache
    var rv=0; for(var z=0;z<chk.length;z++){ if(wq.getCell(7+z,5).__r==='Review') rv++; } wq.getCell(qe+1,3).value={formula:'COUNTIF(E7:E'+(qe-1)+',"Review")',result:rv};
    // ======== Dashboard ========
    var wdh=wb.addWorksheet('Dashboard',{properties:{tabColor:{argb:NAVY}},views:[{showGridLines:false}]}); wdh.orderNo=-2000;
    for(var cI=1;cI<=16;cI++) wdh.getColumn(cI).width=12.5;
    if(ctx.logo){ wdh.addImage(ctx.logo.id,{tl:{col:0.15,row:0.15},ext:{width:ctx.logo.w,height:ctx.logo.h}}); }
    wdh.getCell('D1').value='Bin Quraya Company Ltd. (BQCL)'; wdh.getCell('D1').font={name:FONT,size:11,bold:true,color:{argb:GREY}};
    wdh.getCell('D2').value='HSE Observation Register - Summary Dashboard'; wdh.getCell('D2').font={name:FONT,size:18,bold:true,color:{argb:NAVY}};
    wdh.getCell('D3').value=sub+'  |  Generated '+new Date().toISOString().slice(0,10); wdh.getCell('D3').font={name:FONT,size:9,color:{argb:GREY}};
    wdh.getRow(1).height=26; wdh.getRow(2).height=28;
    var tiles=[['Total observations','COUNTA('+rng('A')+')',N,INT],['Closed',"'Open-Closed Status'!B8",tcl,INT],['Open',"'Open-Closed Status'!B9",top,INT],['Closure rate',"'Open-Closed Status'!B11",pc(tcl,N),PCT],['Unsafe acts',"'Acts and Conditions'!B7",ax[0].tot,INT],['Unsafe conditions',"'Acts and Conditions'!B8",ax[1].tot,INT],['Positive observations',"'Acts and Conditions'!B9",ax[2].tot,INT],['High severity (4-5)','Severity!C16',hi,INT]];
    tiles.forEach(function(t,i){ var c=1+i*2; wdh.mergeCells(5,c,5,c+1); wdh.mergeCells(6,c,6,c+1);
      var a=wdh.getCell(5,c); a.value=t[0]; a.font={name:FONT,size:9,bold:true,color:{argb:'FFFFFFFF'}}; a.fill={type:'pattern',pattern:'solid',fgColor:{argb:NAVY}}; a.alignment={horizontal:'center',vertical:'middle'};
      var b=wdh.getCell(6,c); b.value={formula:t[1],result:t[2]}; b.font={name:FONT,size:20,bold:true,color:{argb:NAVY}}; b.fill={type:'pattern',pattern:'solid',fgColor:{argb:LIGHT}}; b.numFmt=t[3]; b.alignment={horizontal:'center',vertical:'middle'}; });
    wdh.getRow(5).height=20; wdh.getRow(6).height=36;
    function mini(r0,c0,title,head,rows,fmts){ var tc=wdh.getCell(r0,c0); tc.value=title; tc.font={name:FONT,size:11,bold:true,color:{argb:NAVY}}; hdr(wdh,r0+1,head,c0); wdh.getRow(r0+1).height=22;
      rows.forEach(function(row,i){ row.forEach(function(v,j){ var c=wdh.getCell(r0+2+i,c0+j); if(v&&v.f!==undefined) c.value={formula:v.f,result:v.r}; else c.value=v; c.font={name:FONT,size:10,bold:j===0}; c.border={top:BORDER,bottom:BORDER,left:BORDER,right:BORDER}; if(j&&fmts[j-1]) c.numFmt=fmts[j-1]; }); }); }
    function lk(f,r){return {f:f,r:r};}
    mini(8,1,'Observation type',['Type','Count','Share'],[['Unsafe acts',lk("'Acts and Conditions'!B7",ax[0].tot),lk("'Acts and Conditions'!C7",pc(ax[0].tot,N))],['Unsafe conditions',lk("'Acts and Conditions'!B8",ax[1].tot),lk("'Acts and Conditions'!C8",pc(ax[1].tot,N))],['Positive',lk("'Acts and Conditions'!B9",ax[2].tot),lk("'Acts and Conditions'!C9",pc(ax[2].tot,N))],['Other types',lk("'Acts and Conditions'!B10",ax[3].tot),lk("'Acts and Conditions'!C10",pc(ax[3].tot,N))]],[INT,PCT]);
    mini(8,5,'Status',['Status','Count','Share'],[['Closed',lk("'Open-Closed Status'!B8",tcl),lk("'Open-Closed Status'!C8",pc(tcl,N))],['Open',lk("'Open-Closed Status'!B9",top),lk("'Open-Closed Status'!C9",pc(top,N))]],[INT,PCT]);
    mini(8,9,'Severity',['Level','Count','Share'],srows.map(function(x,i){return [lk('Severity!A'+(7+i),LAB[i]),lk('Severity!C'+(7+i),x.tot),lk('Severity!K'+(7+i),pc(x.tot,LEVT))];}),[INT,PCT]);
    mini(8,13,'Designation group',['Group','Count','Share'],GN.map(function(g,i){return [lk("'Designation Analysis'!B"+(g0+1+i),g),lk("'Designation Analysis'!D"+(g0+1+i),grows[i][4]),lk("'Designation Analysis'!L"+(g0+1+i),pc(grows[i][4],N))];}),[INT,PCT]);
    var qn=quarters.length, qrow=18, qrs=Q.rows.map(function(x,i){ return [lk('Quarterly!A'+(7+i),quarters[i].lab)].concat([['D',x.tot],['E',x.ua],['F',x.uc],['G',x.pos],['H',x.oth],['I',x.cl],['J',x.op]].map(function(z){return lk('Quarterly!'+z[0]+(7+i),z[1]);})).concat([lk('Quarterly!L'+(7+i),pc(x.cl,x.tot))]); });
    qrs.push(['Total'].concat([['D',N],['E',ax[0].tot],['F',ax[1].tot],['G',ax[2].tot],['H',ax[3].tot],['I',tcl],['J',top]].map(function(z){return lk('Quarterly!'+z[0]+Q.tr,z[1]);})).concat([lk('Quarterly!L'+Q.tr,pc(tcl,N))]));
    mini(qrow,1,'Quarterly distribution',['Quarter','Total','Unsafe acts','Unsafe cond.','Positive','Other','Closed','Open','Closure'],qrs,[INT,INT,INT,INT,INT,INT,INT,PCT]);
    var topRow=qrow; mini(topRow,11,'Top 10 observers',['Observer','','Total','Share'],orows.slice(0,10).map(function(x,i){return [lk("'Observer Analysis'!B"+(7+i),onames[i]),'',lk("'Observer Analysis'!D"+(7+i),x.tot),lk("'Observer Analysis'!L"+(7+i),pc(x.tot,N))];}),[null,INT,PCT]);
    for(var mI=0;mI<Math.min(10,onames.length)+1;mI++) wdh.mergeCells(topRow+1+mI,11,topRow+1+mI,12);
    var chartRow=Math.max(qrow+qn+4,qrow+14);
    // ---- chart images ----
    try{
      var Chart=root.Chart; if(Chart){
        var imgs=[];
        function draw(cfg,w,h){ var cv=document.createElement('canvas'); cv.width=w; cv.height=h; cfg.options=cfg.options||{}; cfg.options.animation=false; cfg.options.responsive=false; cfg.options.devicePixelRatio=1; cfg.options.plugins=cfg.options.plugins||{};
          var bg={id:'bg',beforeDraw:function(ch){var x=ch.ctx;x.save();x.fillStyle='#fff';x.fillRect(0,0,ch.width,ch.height);x.restore();}}; cfg.plugins=[bg]; var ch=new Chart(cv.getContext('2d'),cfg); var url=cv.toDataURL('image/png'); ch.destroy(); return url; }
        var pal=['#C0392B','#E6A23C','#2E9E6B','#8A94A6'], W=640,H=300;
        imgs.push(draw({type:'bar',data:{labels:CH.q.map(function(x){return x.l;}),datasets:[['Unsafe acts','ua',pal[0]],['Unsafe conditions','uc',pal[1]],['Positive','pos',pal[2]],['Other','oth',pal[3]]].map(function(d){return {label:d[0],data:CH.q.map(function(x){return x[d[1]];}),backgroundColor:d[2]};})},options:{plugins:{title:{display:true,text:'Observations by quarter'},legend:{position:'bottom'}},scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true}}}},W,H));
        imgs.push(draw({type:'line',data:{labels:CH.m.map(function(x){return x.l;}),datasets:[{label:'Observations',data:CH.m.map(function(x){return x.t;}),borderColor:'#0F2A47',backgroundColor:'#0F2A47',tension:0,pointRadius:2}]},options:{plugins:{title:{display:true,text:'Observations by month'},legend:{display:false}},scales:{y:{beginAtZero:true}}}},W,H));
        imgs.push(draw({type:'doughnut',data:{labels:['Unsafe acts','Unsafe conditions','Positive','Other types'],datasets:[{data:ax.map(function(x){return x.tot;}),backgroundColor:pal}]},options:{plugins:{title:{display:true,text:'Observation type mix'},legend:{position:'bottom'}}}},W,H));
        imgs.push(draw({type:'bar',data:{labels:CH.sev.map(function(x){return x.l.split(' - ')[0];}),datasets:[{label:'Observations',data:CH.sev.map(function(x){return x.v;}),backgroundColor:'#0F2A47'}]},options:{plugins:{title:{display:true,text:'Severity distribution (0 = positive)'},legend:{display:false}},scales:{y:{beginAtZero:true}}}},W,H));
        imgs.push(draw({type:'bar',data:{labels:CH.grp.map(function(x){return x.l;}),datasets:[{label:'Observations',data:CH.grp.map(function(x){return x.v;}),backgroundColor:'#2E9E6B'}]},options:{indexAxis:'y',plugins:{title:{display:true,text:'Observations by designation group'},legend:{display:false}}}},W,H));
        imgs.push(draw({type:'doughnut',data:{labels:['Closed','Open'],datasets:[{data:[tcl,top],backgroundColor:['#2E9E6B','#E6A23C']}]},options:{plugins:{title:{display:true,text:'Closed vs open'},legend:{position:'bottom'}}}},W,H));
        imgs.push(draw({type:'bar',data:{labels:CH.obs.map(function(x){return x.l;}),datasets:[{label:'Observations',data:CH.obs.map(function(x){return x.v;}),backgroundColor:'#0F2A47'}]},options:{indexAxis:'y',plugins:{title:{display:true,text:'Top 10 observers'},legend:{display:false}}}},W,340));
        imgs.push(draw({type:'bar',data:{labels:CH.cat.map(function(x){return x.l;}),datasets:[{label:'Observations',data:CH.cat.map(function(x){return x.v;}),backgroundColor:'#E6A23C'}]},options:{indexAxis:'y',plugins:{title:{display:true,text:'Top 10 categories (as recorded)'},legend:{display:false}}}},W,340));
        imgs.forEach(function(u,i){ var id=wb.addImage({base64:u,extension:'png'}), col=(i%2)*8, row=chartRow+Math.floor(i/2)*17; wdh.addImage(id,{tl:{col:col+0.1,row:row},ext:{width:W*0.93,height:(i>=6?340:300)*0.93}}); });
      }
    }catch(e){ if(root.console) console.warn('Charts skipped',e); }
    note(wdh,chartRow+70,'All figures on this dashboard are formulas linked to the analysis tabs, which count the All Observations tab. See the Data Quality tab for flagged items.');
    wdh.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
    [Q.ws,M.ws,wo,wd,wsv,wc,wa,wst,wp,wq].forEach(function(w){ w.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0}; });
    return wb;
  }
  root.HSEAnalysis={add:add};
  if(typeof module!=='undefined') module.exports={add:add};
})(typeof window!=='undefined'?window:globalThis);
