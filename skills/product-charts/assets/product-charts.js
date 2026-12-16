/*! product-charts runtime (en) | MIT License | built by tools/build_runtime.py */
(function(global){'use strict';
if(typeof document==='undefined'){return}
function __el(id,cls){let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.className=cls;e.style.display='none';(document.body||document.documentElement).appendChild(e)}return e}
const SPECS={};

// ---------- utils ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const nf=new Intl.NumberFormat('en-US');const nf1=new Intl.NumberFormat('en-US',{maximumFractionDigits:1,minimumFractionDigits:1});
const fmtN=v=>nf.format(Math.round(v));
const fmtC=v=>{const a=Math.abs(v);if(a>=1e6)return nf1.format(v/1e6)+'M';if(a>=1e4)return nf1.format(v/1e3)+'K';return nf.format(Math.round(v))};
const fmtP=v=>nf1.format(v)+'%';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const fmtD=d=>MON[d.getMonth()]+' '+d.getDate();
const fmtDL=d=>MON[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear();
const S=i=>`var(--s${i+1})`;

// ---------- data ----------
const N=180, END=new Date(2026,11,15);
const DAYS=[...Array(N)].map((_,i)=>{const d=new Date(END);d.setDate(END.getDate()-(N-1-i));return d});
const MIN_IDX=N-90;
const EVENTS=[
 {name:'App Open',cat:'Activity',base:12400,desc:'App Open'},
 {name:'Start Lesson',cat:'Activity',base:6900,desc:'Start Lesson'},
 {name:'Complete Lesson',cat:'Activity',base:4300,desc:'Complete Lesson'},
 {name:'Sign Up',cat:'Growth',base:640,desc:'Sign up for an account'},
 {name:'Start Checkout',cat:'Doanh thu',base:1500,desc:'Open checkout page'},
 {name:'Purchase',cat:'Doanh thu',base:210,desc:'Purchase'}];
const DIMS={
 'Platform':{iOS:.46,Android:.38,Web:.16},
 'Country':{'Vietnam':.52,'Japan':.17,'Thailand':.12,Singapore:.11,Indonesia:.08},
 'Plan':{Free:.71,Pro:.24,Team:.05}};
const WK=[0.8,1.06,1.04,1.02,1.0,0.95,0.76];// Sun..Sat
const BUMP={'App Open':1.03,'Start Lesson':1.12,'Complete Lesson':1.15,'Sign Up':1.02,'Start Checkout':1.04,'Purchase':1.01};
const memo=new Map();
function total(ev){const k='t|'+ev;if(memo.has(k))return memo.get(k);const e=EVENTS.find(x=>x.name===ev);const r=rng(hash(ev));
 const v=DAYS.map((d,i)=>e.base*(1+0.0019*i)*WK[d.getDay()]*(1+(r()-.5)*.1)*(i>=N-15?BUMP[ev]:1));memo.set(k,v);return v}
function segSeries(ev,dim,seg){const k=ev+'|'+dim+'|'+seg;if(memo.has(k))return memo.get(k);const t=total(ev),sh=DIMS[dim][seg],r=rng(hash(k)),ph=r()*6;
 const v=t.map((x,i)=>x*sh*(1+.06*Math.sin(i/14+ph))*(1+(r()-.5)*.08));memo.set(k,v);return v}

// ---------- state ----------
const st={event:'App Open',filters:[],bd:'Platform',range:{preset:30,a:N-30,b:N-1},gran:'day',cmp:true};
const PRESETS=[{k:7,l:'Last 7 days'},{k:30,l:'Last 30 days'},{k:90,l:'Last 90 days'},{k:'m',l:'This month'},{k:'lm',l:'Last month'}];
function idxOf(d){return DAYS.findIndex(x=>x.toDateString()===d.toDateString())}
function setPreset(k){let a,b=N-1;if(typeof k==='number')a=N-k;else if(k==='m')a=idxOf(new Date(2026,11,1));else{a=idxOf(new Date(2026,10,1));b=idxOf(new Date(2026,10,30))}st.range={preset:k,a,b}}
function factorExcept(dim){let f=1;for(const fl of st.filters){if(fl.dim===dim)continue;f*=fl.values.reduce((s,v)=>s+DIMS[fl.dim][v],0)}return f}
function segsOf(dim){const fl=st.filters.find(f=>f.dim===dim);return Object.keys(DIMS[dim]).filter(s=>!fl||fl.values.includes(s))}
function win(){const {a,b}=st.range;const len=b-a+1;return {a,b,len,pa:a-len,pb:a-1}}
function agg(vals,dates){if(st.gran==='day')return {v:vals,d:dates};const v=[],d=[];for(let i=vals.length;i>0;i-=7){const s=Math.max(0,i-7);v.unshift(vals.slice(s,i).reduce((x,y)=>x+y,0));d.unshift(dates[s])}return {v,d}}
function seriesFor(ev,dim){// returns {dates, series:[{name,values,previous,color}]}
 const w=win();const dates=DAYS.slice(w.a,w.b+1);let out;
 if(!dim){const f=factorExcept(null);const t=total(ev);out=[{name:ev,values:t.slice(w.a,w.b+1).map(x=>x*f),previous:t.slice(w.pa,w.pb+1).map(x=>x*f),ci:0}]}
 else{const f=factorExcept(dim);const all=Object.keys(DIMS[dim]);out=segsOf(dim).map(s=>{const v=segSeries(ev,dim,s);return {name:s,values:v.slice(w.a,w.b+1).map(x=>x*f),previous:v.slice(w.pa,w.pb+1).map(x=>x*f),ci:all.indexOf(s)}})}
 let dd=dates;out=out.map(s=>{const A=agg(s.values,dates),B=agg(s.previous,dates);dd=A.d;return {...s,values:A.v,previous:B.v}});
 return {dates:dd,series:out}}
const sum=a=>a.reduce((x,y)=>x+y,0);
function totalWin(ev){const w=win(),f=factorExcept(null),t=total(ev);return {cur:sum(t.slice(w.a,w.b+1))*f,prev:sum(t.slice(w.pa,w.pb+1))*f,daily:t.slice(w.a,w.b+1).map(x=>x*f)}}

// ---------- tooltip ----------
const tip=__el('tip','tip');
function showTip(e,html){tip.innerHTML=html;tip.style.display='block';const r=tip.getBoundingClientRect();let x=e.clientX+14,y=e.clientY+14;if(x+r.width>innerWidth-8)x=e.clientX-r.width-14;if(y+r.height>innerHeight-8)y=e.clientY-r.height-14;tip.style.left=Math.max(8,x)+'px';tip.style.top=Math.max(8,y)+'px'}
function hideTip(){tip.style.display='none'}
const tRow=(c,val,name,dash)=>`<div class="r"><span class="key${dash?' d':''}" style="${dash?'border-color':'background'}:${c}"></span><strong>${esc(val)}</strong><span>${esc(name)}</span></div>`;

// ---------- axis helpers ----------
function nice(max){if(max<=0)return [0,1];const p=Math.pow(10,Math.floor(Math.log10(max)));const m=max/p;const step=(m<=1.5?.25:m<=3?.5:m<=7?1:2)*p;const top=Math.ceil(max/step)*step;const t=[];for(let v=0;v<=top+1e-9;v+=step)t.push(v);return t}
function niceSym(min,max){const t=nice(Math.max(max,-min));const st=t[1]-t[0];const lo=-Math.ceil(-min/st)*st;const out=[];for(let v=lo;v<=t[t.length-1]+1e-9;v+=st)out.push(v);return out}
const PAD={l:46,r:12,t:10,b:26};

// ---------- chart registry ----------
const charts=[];const hidden=new Map();const KIND={"a-ins": "Metric insights", "k1": "KPI card", "k2": "KPI card", "k3": "KPI card", "k4": "KPI card", "d-line": "Line", "d-fun": "Funnel", "d-don": "Pie", "d-ret": "Cohort", "i-line": "Line", "i-area": "Stacked area", "i-col": "Column", "i-scol": "Stacked column", "i-bar": "Thanh ngang", "i-pie": "Pie", "i-met": "Number", "i-tab": "Table", "f-steps": "Funnel", "f-trend": "Line", "f-ttc": "Histogram", "r-grid": "Cohort", "r-curve": "Line", "flow": "Sankey", "q-freq": "Histogram", "q-life": "Positive and negative columns", "kpitree": "KPI tree", "i-pct": "100% stacked", "i-cum": "Cumulative", "i-geo": "Region table", "i-list": "Sparkline table", "r-cmp": "Line", "timeline": "Timeline", "d-heat": "Heatmap", "d-hist": "Histogram", "d-scat": "Bubble", "d-box": "Box plot", "d-sig": "Diverging bars", "o-goal": "Progress", "o-bullet": "Bullet", "o-gauge": "Gauge", "o-wf": "Waterfall", "o-imp": "Before and after", "o-exp": "Experiments", "a-anom": "Anomalies", "a-fc": "Forecast", "a-cal": "Heatmap", "a-small": "Small multiples", "a-pareto": "Pareto", "a-tree": "Treemap", "a-eng": "Matrix", "a-comp": "Behavior threshold", "a-ltv": "LTV", "a-attr": "Channel split", "a-dumb": "Dumbbell", "f-mece": "Funnel MECE", "f-mtree": "Branch tree"};
function card(grid,o){SPECS[o.id]=o;return o}
function draw(c){try{const data=c.data();c.render(c,data);if(c.pre)c.pre.textContent=JSON.stringify(trim(data),null,1).replace(/"…"/g,'…')}catch(err){c.plot.textContent='Could not draw this chart: '+err.message}}
function trim(o){if(Array.isArray(o))return o.length>6?[...o.slice(0,5).map(trim),'…']:o.map(trim);if(o instanceof Date)return o.toISOString().slice(0,10);if(typeof o==='number')return Math.round(o*10)/10;if(o&&typeof o==='object'){const r={};for(const k in o)if(k!=='ci')r[k]=trim(o[k]);return r}return o}
function renderAll(){for(const c of charts)draw(c)}
function legend(c,items,withPrev){const hs=hidden.get(c.id)||new Set();hidden.set(c.id,hs);if(items.length<2&&!withPrev){c.leg.hidden=true;return hs}c.leg.hidden=false;
 c.leg.innerHTML=items.map(it=>`<button aria-pressed="${!hs.has(it.name)}" data-n="${esc(it.name)}"><span class="key" style="background:${S(it.ci)}"></span>${esc(it.name)}</button>`).join('')+(withPrev?`<button disabled style="cursor:default"><span class="key d" style="border-color:var(--ink2)"></span>Previous period</button>`:'');
 c.leg.querySelectorAll('button[data-n]').forEach(b=>b.onclick=()=>{const n=b.dataset.n;hs.has(n)?hs.delete(n):hs.add(n);if(hs.size===items.length)hs.delete(n);draw(c)});return hs}

// ---------- renderers ----------
function labStep(labels,W){const n=labels.length;if(!n)return 1;const lw=Math.max(...labels.map(l=>String(l).length))*6.6+12;return Math.max(1,Math.ceil(n*lw/Math.max(60,W-PAD.l-PAD.r)))}
function xLabels(dates,x,W,H){const n=dates.length;const k=Math.max(1,Math.ceil(n/Math.max(2,Math.floor(W/70))));let s='';for(let i=0;i<n;i+=k){s+=`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${fmtD(dates[i])}</text>`}return s}
function yAxis(ticks,y,W,fmt){const top=ticks[ticks.length-1];if(fmt===fmtC)fmt=v=>top>=1e6?nf.format(v/1e6)+'M':top>=1e4?nf.format(v/1e3)+'K':nf.format(v);else if(fmt===fmtP)fmt=v=>nf.format(v)+'%';return ticks.map(t=>`<line x1="${PAD.l}" x2="${W-PAD.r}" y1="${y(t)}" y2="${y(t)}" stroke="${t===0?'var(--axis)':'var(--grid)'}"/><text x="${PAD.l-8}" y="${y(t)+4}" text-anchor="end">${fmt(t)}</text>`).join('')}
function lineChart(c,d){// opts on c: area, stacked, fmt, labels(x strings), annotations, noPrev
 const W=c.plot.clientWidth,H=c.h||240;const fmt=c.fmt||fmtC;const hs=legend(c,d.series,c.cmpAware&&st.cmp);
 let ser=d.series.filter(s=>!hs.has(s.name));const n=d.dates?d.dates.length:d.labels.length;
 if(c.normalize){const tot=[...Array(n)].map((_,i)=>sum(ser.map(s=>s.values[i]))||1);ser=ser.map(s=>({...s,values:s.values.map((v,i)=>v/tot[i]*100)}))}
 const x=i=>PAD.l+(n<=1?0:i*(W-PAD.l-PAD.r)/(n-1));
 let stackTop=null;if(c.stacked){stackTop=[];let acc=Array(n).fill(0);for(const s of ser){const lo=acc.slice();acc=acc.map((v,i)=>v+s.values[i]);stackTop.push({s,lo,hi:acc.slice()})}}
 const showPrev=c.cmpAware&&st.cmp&&!c.stacked;
 let max=0;if(c.stacked)max=Math.max(...stackTop[stackTop.length-1].hi);else for(const s of ser){max=Math.max(max,...s.values,...(showPrev?s.previous:[]))}
 const tv=c.target?c.target(d):null;if(tv)max=Math.max(max,tv)
 const ticks=c.yMax?nice(c.yMax):nice(max*1.05);const top=ticks[ticks.length-1];const y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-v/top);
 let g=yAxis(ticks,y,W,fmt);
 if(tv){g+=`<line x1="${PAD.l}" x2="${W-PAD.r}" y1="${y(tv)}" y2="${y(tv)}" stroke="var(--ink2)" stroke-dasharray="6 4" stroke-width="1.5"/><text x="${W-PAD.r}" y="${y(tv)-6}" text-anchor="end" class="halo" style="fill:var(--ink);font-weight:600">Goal ${fmt(tv)}</text>`}
 if(c.annot&&d.dates){for(const an of c.annot){const i=d.dates.findIndex(dd=>dd.toDateString()===an.d.toDateString()||(st.gran==='week'&&dd<=an.d&&(+an.d-dd)<7*864e5));if(i>=0){g+=`<line x1="${x(i)}" x2="${x(i)}" y1="${PAD.t}" y2="${H-PAD.b}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><circle cx="${x(i)}" cy="${PAD.t+2}" r="4" style="fill:var(--ink2)" stroke="var(--panel)" stroke-width="2"/><text x="${x(i)+8}" y="${PAD.t+6}" class="halo" style="fill:var(--ink)">${esc(an.l)}</text>`}}}
 const path=(vals,yy=y)=>vals.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+','+yy(v).toFixed(1)).join('');
 if(c.stacked){for(const {s,lo,hi} of stackTop){const p=path(hi)+lo.map((v,i)=>'L'+x(n-1-i).toFixed(1)+','+y(lo[n-1-i]).toFixed(1)).join('')+'Z';g+=`<path d="${p}" style="fill:${S(s.ci)}" fill-opacity=".82" stroke="var(--panel)" stroke-width="2"/>`}}
 else{for(const s of ser){if(c.area)g+=`<path d="${path(s.values)}L${x(n-1)},${y(0)}L${x(0)},${y(0)}Z" style="fill:${S(s.ci)}" fill-opacity=".1"/>`;
  if(showPrev)g+=`<path d="${path(s.previous)}" fill="none" style="stroke:${S(s.ci)}" stroke-width="1.6" stroke-dasharray="4 4" stroke-opacity=".65"/>`;
  g+=`<path d="${path(s.values)}" fill="none" style="stroke:${S(s.ci)}" stroke-width="2" stroke-linejoin="round"/>`}}
 g+=d.dates?xLabels(d.dates,x,W,H):(k=>d.labels.map((l,i)=>i%k?'':`<text x="${x(i)}" y="${H-6}" text-anchor="${i===0&&W<520?'start':'middle'}">${esc(l)}</text>`).join(''))(labStep(d.labels,W));
 g+=`<line class="xh" x1="0" x2="0" y1="${PAD.t}" y2="${H-PAD.b}" stroke="var(--ink2)" stroke-width="1" visibility="hidden"/><g class="dots"></g><rect x="${PAD.l}" y="0" width="${Math.max(0,W-PAD.l-PAD.r)}" height="${H}" fill="transparent"/>`;
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`;
 const svg=c.plot.firstChild,xh=svg.querySelector('.xh'),dots=svg.querySelector('.dots');
 svg.onpointermove=e=>{const r=svg.getBoundingClientRect();const px=(e.clientX-r.left)*W/r.width;let i=Math.round((px-PAD.l)/((W-PAD.l-PAD.r)/Math.max(1,n-1)));i=Math.max(0,Math.min(n-1,i));
  xh.setAttribute('x1',x(i));xh.setAttribute('x2',x(i));xh.setAttribute('visibility','visible');
  const hdr=d.dates?(st.gran==='week'&&c.cmpAware?'Week of '+fmtDL(d.dates[i]):fmtDL(d.dates[i])):d.labels[i];
  let rows=ser.map((s,k)=>({s,v:s.values[i],yv:c.stacked?stackTop[k].hi[i]:s.values[i]})).sort((p,q)=>q.v-p.v);
  dots.innerHTML=rows.map(r=>`<circle cx="${x(i)}" cy="${y(r.yv)}" r="4.5" style="fill:${S(r.s.ci)}" stroke="var(--panel)" stroke-width="2"/>`).join('');
  showTip(e,`<div class="h">${esc(hdr)}</div>`+rows.map(r=>tRow(S(r.s.ci),fmt(r.v),r.s.name)+(showPrev?tRow(S(r.s.ci),fmt(r.s.previous[i]),'Previous period',1):'')).join(''))};
 svg.onpointerleave=()=>{xh.setAttribute('visibility','hidden');dots.innerHTML='';hideTip()}}

function columnChart(c,d){// d: {labels|dates, series:[{name,values,ci}]}, c.stacked, c.signed
 const W=c.plot.clientWidth,H=c.h||240;const fmt=c.fmt||fmtC;const hs=d.series.length>1?legend(c,d.series):new Set();
 const ser=d.series.filter(s=>!hs.has(s.name));const n=(d.dates||d.labels).length;
 const bw=(W-PAD.l-PAD.r)/n;const gap=Math.min(8,bw*.22);
 let lo=0,hi=0;for(let i=0;i<n;i++){if(c.stacked){let p=0,m=0;for(const s of ser){const v=s.values[i];v>=0?p+=v:m+=v}hi=Math.max(hi,p);lo=Math.min(lo,m)}else for(const s of ser)hi=Math.max(hi,s.values[i])}
 const ticks=lo<0?niceSym(lo*1.05,hi*1.05):nice(hi*1.08);const t0=ticks[0],t1=ticks[ticks.length-1];const y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-(v-t0)/(t1-t0));
 let g=yAxis(ticks,y,W,fmt);const tips=[];
 for(let i=0;i<n;i++){const cx=PAD.l+i*bw+bw/2;
  if(c.stacked){const w=Math.min(24,bw*.72),x0=cx-w/2;let p=0,m=0;const segs=[];ser.forEach(s=>{const v=s.values[i];if(v>=0){segs.push({s,a:p,b:p+v,up:1});p+=v}else{segs.push({s,a:m,b:m+v,up:0});m+=v}});
   const lu=segs.filter(q=>q.up).pop(),ld=segs.filter(q=>!q.up).pop();
   segs.forEach(q=>{tips.push({i,s:q.s,v:q.b-q.a});let top=y(Math.max(q.a,q.b)),h=y(Math.min(q.a,q.b))-top;if(q.up&&q.a!==0)h-=2;if(!q.up&&q.a!==0){top+=2;h-=2}
    g+=`<path data-t="${tips.length-1}" d="${barPath(x0,top,w,h,q.up?'up':'down',q===lu||q===ld)}" style="fill:${S(q.s.ci)}"/>`})}
  else{const k=ser.length,sw=Math.min(24,(bw*.72-2*(k-1))/k),x0=cx-(sw*k+2*(k-1))/2;ser.forEach((s,j)=>{const v=s.values[i];tips.push({i,s,v});const yt=y(v);g+=`<path data-t="${tips.length-1}" d="${barPath(x0+j*(sw+2),yt,sw,y(0)-yt,'up',true)}" style="fill:${S(s.ci)}"/>`})}}
 if(d.dates){const x=i=>PAD.l+i*bw+bw/2;g+=xLabels(d.dates,x,W,H)}else{const k=labStep(d.labels,W);d.labels.forEach((l,i)=>{if(i%k===0)g+=`<text x="${PAD.l+i*bw+bw/2}" y="${H-6}" text-anchor="middle">${esc(l)}</text>`})}
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`;
 c.plot.querySelectorAll('path[data-t]').forEach(r=>{r.onpointermove=e=>{const t=tips[r.dataset.t];r.setAttribute('fill-opacity','.8');const hdr=d.dates?(st.gran==='week'?'Week of '+fmtDL(d.dates[t.i]):fmtDL(d.dates[t.i])):d.labels[t.i];showTip(e,`<div class="h">${esc(hdr)}</div>`+tRow(S(t.s.ci),fmt(t.v),t.s.name))};r.onpointerleave=()=>{r.removeAttribute('fill-opacity');hideTip()}})}

function barPath(x,y,w,h,dir,round=true){if(!(h>0.5))return '';const r=round?Math.min(4,w/2,h):0;if(dir==='up')return `M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`;return `M${x},${y}V${y+h-r}Q${x},${y+h} ${x+r},${y+h}H${x+w-r}Q${x+w},${y+h} ${x+w},${y+h-r}V${y}Z`}
function hbar(c,rows){// rows [{name,value,ci}]
 const max=Math.max(...rows.map(r=>r.value));const tot=sum(rows.map(r=>r.value));
 c.plot.innerHTML=`<div style="display:grid;gap:10px;padding:4px 0">${rows.map((r,i)=>`<div data-i="${i}" style="display:grid;grid-template-columns:minmax(0,7.5em) minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px"><span>${esc(r.name)}</span><div style="height:18px;border-radius:0 4px 4px 0;background:${S(r.ci)};width:${(r.value/max*100).toFixed(1)}%"></div><strong style="font-variant-numeric:tabular-nums">${fmtC(r.value)}</strong></div>`).join('')}</div>`;
 c.plot.querySelectorAll('[data-i]').forEach(el=>{el.onpointermove=e=>{const r=rows[el.dataset.i];showTip(e,tRow(S(r.ci),fmtN(r.value),r.name)+`<div class="h" style="margin:4px 0 0">${fmtP(r.value/tot*100)} total</div>`)};el.onpointerleave=hideTip})}

function donut(c,rows){const W=c.plot.clientWidth,H=c.h||240;const tot=sum(rows.map(r=>r.value));const R=Math.min(H/2-6,W/4.2),r0=R*.62;const cx=Math.min(W/2,R+10),cy=H/2;let a=-Math.PI/2;let g='';
 rows.forEach((r,i)=>{const a2=a+r.value/tot*Math.PI*2;const big=a2-a>Math.PI?1:0;const p=(rr,an)=>[cx+rr*Math.cos(an),cy+rr*Math.sin(an)];const [x1,y1]=p(R,a),[x2,y2]=p(R,a2),[x3,y3]=p(r0,a2),[x4,y4]=p(r0,a);
  g+=`<path data-i="${i}" d="M${x1},${y1}A${R},${R} 0 ${big} 1 ${x2},${y2}L${x3},${y3}A${r0},${r0} 0 ${big} 0 ${x4},${y4}Z" style="fill:${S(r.ci)}" stroke="var(--panel)" stroke-width="2"/>`;a=a2});
 g+=`<text x="${cx}" y="${cy-2}" text-anchor="middle" style="font-size:22px;font-weight:700;fill:var(--ink)">${fmtC(tot)}</text><text x="${cx}" y="${cy+18}" text-anchor="middle">total</text>`;
 const lx=cx+R+24;const leg=rows.map((r,i)=>`<g transform="translate(${lx},${cy-rows.length*13+i*26+8})"><rect width="10" height="10" rx="2" style="fill:${S(r.ci)}"/><text x="18" y="10" style="fill:var(--ink);font-size:13px">${esc(r.name)}</text><text x="${Math.max(120,W-lx-4)}" y="10" text-anchor="end" style="font-size:13px">${fmtP(r.value/tot*100)}</text></g>`).join('');
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}${W-lx>110?leg:''}</svg>`;
 if(W-lx<=110){hidden.set(c.id,new Set());c.leg.hidden=false;c.leg.innerHTML=rows.map(r=>`<button disabled><span class="key" style="background:${S(r.ci)}"></span>${esc(r.name)} ${fmtP(r.value/tot*100)}</button>`).join('')}else c.leg.hidden=true;
 c.plot.querySelectorAll('path[data-i]').forEach(p=>{p.onpointermove=e=>{const r=rows[p.dataset.i];showTip(e,tRow(S(r.ci),fmtN(r.value),r.name)+`<div class="h" style="margin:4px 0 0">${fmtP(r.value/tot*100)} total</div>`)};p.onpointerleave=hideTip})}

function delta(cur,prev,good=1){if(!prev)return '';const p=(cur-prev)/prev*100;const up=p>=0;const cls=(up?1:-1)*good>0?'up':'down';return `<span class="${cls}">${up?'▲':'▼'} ${fmtP(Math.abs(p))}</span>`}
function spark(vals,ci){const W=200,H=40;const mx=Math.max(...vals),mn=Math.min(...vals);const p=vals.map((v,i)=>(i?'L':'M')+(i*W/(vals.length-1)).toFixed(1)+','+(H-3-(v-mn)/(mx-mn||1)*(H-6)).toFixed(1)).join('');
 return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:40px;display:block"><path d="${p}" fill="none" style="stroke:${S(ci)}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}
function kpi(c,d){c.plot.innerHTML=`<div class="kpi"><div class="v">${esc(d.display)}</div><div class="d">${st.cmp?delta(d.cur,d.prev,d.good||1)+'<span style="color:var(--ink2)">vs previous period</span>':'<span style="color:var(--ink2)">'+esc(rangeLabel())+'</span>'}</div>${d.spark?spark(d.spark,d.ci||0):''}</div>`}

function funnelSteps(c,d){const f=d.steps;const first=f[0].count;
 c.plot.innerHTML=`<div class="funnel">${f.map((s,i)=>{const pf=s.count/first*100,pp=i?f[i-1].count/first*100:100;const conv=i?s.count/f[i-1].count*100:100;
  return `<div class="fstep" data-i="${i}"><span class="pct">${fmtP(pf)}</span><div class="fcol"><div class="ghost" style="height:${pp}%"></div><div class="fill" style="height:${pf}%"></div></div>
  <div class="nm">${i+1}. ${esc(s.name)}</div><div class="meta">${fmtN(s.count)} users${i?`<br>${fmtP(conv)} from previous step<br>${fmtN(f[i-1].count-s.count)} gone${s.time?`<br>median ${esc(s.time)}`:''}`:''}</div></div>`}).join('')}</div>
  <p style="margin:12px 0 0;font-size:14px">Full funnel conversion <strong>${fmtP(f[f.length-1].count/first*100)}</strong>, ${fmtN(f[f.length-1].count)} out of ${fmtN(first)} users.</p>`;
 if(innerWidth<=620)c.plot.querySelectorAll('.fcol').forEach((el,i)=>{const pf=f[i].count/first*100,pp=i?f[i-1].count/first*100:100;el.querySelector('.fill').style.cssText=`width:${pf}%;height:auto`;el.querySelector('.ghost').style.cssText=`width:${pp}%;height:auto`});
 c.plot.querySelectorAll('.fstep').forEach(el=>{el.onpointermove=e=>{const i=+el.dataset.i,s=f[i];showTip(e,`<div class="h">Step ${i+1}: ${esc(s.name)}</div>`+tRow(S(0),fmtN(s.count),'users')+(i?tRow('var(--acc)',fmtN(f[i-1].count-s.count),'gone'):''))};el.onpointerleave=hideTip})}

const RAMP=['#e3effd','#cce3fd','#b6d5f8','#9dc8f7','#84b9f3','#6aabf1','#519ced','#338ced','#257de0','#2370cd','#1b64be','#1757ac','#0f4a96','#0e3d7e'];
function retGrid(c,d){const cols=d.cohorts[0].retained.length;
 const cell=(pct,cnt,ci,k)=>{if(pct==null)return '<td class="z"></td>';const sq=seq(k===0?1:Math.min(.92,pct/60*.92)),bg=sq.bg,fg=sq.fg;return `<td data-t="${esc(ci)}|${k}|${pct}|${cnt}" style="background:${bg};color:${fg}">${k===0?'100%':Math.round(pct)+'%'}</td>`};
 const avg=[];for(let k=0;k<cols;k++){let n=0,s=0;for(const co of d.cohorts){if(co.retained[k]!=null){n+=co.size;s+=co.retained[k]}}avg.push(n?{pct:s/n*100,cnt:s}:null)}
 const totSize=sum(d.cohorts.map(c=>c.size));
 c.plot.innerHTML=`<div class="scroll"><table class="ret"><thead><tr><th>Cohort</th><th class="n">Users</th>${[...Array(cols)].map((_,k)=>`<th class="n" style="text-align:center">Week ${k}</th>`).join('')}</tr></thead><tbody>
 <tr class="avg"><td class="c">Average</td><td class="c n">${fmtN(totSize)}</td>${avg.map((a,k)=>a?cell(a.pct,a.cnt,'Average',k):'<td class="z"></td>').join('')}</tr>
 ${d.cohorts.map(co=>`<tr><td class="c">${esc(co.cohort)}</td><td class="c n">${fmtN(co.size)}</td>${co.retained.map((r,k)=>r==null?'<td class="z"></td>':cell(r/co.size*100,r,co.cohort,k)).join('')}</tr>`).join('')}</tbody></table></div>`;
 c.plot.querySelectorAll('td[data-t]').forEach(td=>{td.onpointermove=e=>{const [co,k,p,n]=td.dataset.t.split('|');showTip(e,`<div class="h">Cohort ${esc(co)}, weeks ${k}</div>`+tRow(S(0),fmtP(+p),'returning')+tRow(S(0),fmtN(+n),'users'))};td.onpointerleave=hideTip})}

const NODE_C={'Sign Up':0,'Start Lesson':1,'Complete Lesson':2,'Browse Courses':3,'App Open':4,'Start Checkout':5,'Purchase':6};
function sankey(c,d){const W=Math.max(c.plot.clientWidth,640),H=c.h||380;const nw=12;const cols=Math.max(...d.nodes.map(n=>n.col))+1;
 const colX=i=>i*(W-nw-lab)/(cols-1);const byCol=[...Array(cols)].map((_,i)=>d.nodes.filter(n=>n.col===i));
 const val=n=>Math.max(sum(d.links.filter(l=>l.source===n.id).map(l=>l.value)),sum(d.links.filter(l=>l.target===n.id).map(l=>l.value)));
 d.nodes.forEach(n=>n.v=val(n));const lab=Math.max(132,...d.nodes.filter(n=>n.col===cols-1).map(n=>(n.name.length+fmtC(n.v).length+1)*7.4+16));const pad=14;const maxTot=Math.max(...byCol.map(cn=>sum(cn.map(n=>n.v))));const maxN=Math.max(...byCol.map(cn=>cn.length));const k=(H-20-pad*(maxN-1))/maxTot;
 byCol.forEach(cn=>{let yy=10;cn.forEach(n=>{n.x=colX(n.col);n.y=yy;n.h=Math.max(2,n.v*k);n.so=0;n.to=0;yy+=n.h+pad})});
 const N=Object.fromEntries(d.nodes.map(n=>[n.id,n]));const order=(a,b)=>N[a].y-N[b].y;
 const links=[...d.links].sort((a,b)=>order(a.source,b.source)||order(a.target,b.target));let g='';
 const L=links.map((l,i)=>{const s=N[l.source],t=N[l.target],h=l.value*k;const y0=s.y+s.so,y1=t.y+t.to;s.so+=h;t.to+=h;const x0=s.x+nw,x1=t.x,mx=(x0+x1)/2;
  const p=`M${x0},${y0}C${mx},${y0} ${mx},${y1} ${x1},${y1}L${x1},${y1+h}C${mx},${y1+h} ${mx},${y0+h} ${x0},${y0+h}Z`;
  return `<path class="lk" data-i="${i}" data-s="${esc(l.source)}" data-t="${esc(l.target)}" d="${p}" style="fill:${t.drop?'var(--drop)':S(NODE_C[s.name]??7)}" fill-opacity=".32"/>`}).join('');
 const nodes=d.nodes.map(n=>`<g class="nd" data-id="${esc(n.id)}"><rect x="${n.x}" y="${n.y}" width="${nw}" height="${n.h}" rx="3" style="fill:${n.drop?'var(--drop)':S(NODE_C[n.name]??7)}"/>${n.h>=14||true?`<text x="${n.x+nw+6}" y="${n.y+Math.min(n.h/2,n.h)+4}" style="fill:var(--ink);font-size:12.5px;paint-order:stroke;stroke:var(--panel);stroke-width:3px;stroke-linejoin:round">${esc(n.name)} <tspan style="fill:var(--ink2)">${fmtC(n.v)}</tspan></text>`:''}</g>`).join('');
 const heads=[...Array(cols)].map((_,i)=>`<span style="position:absolute;left:${colX(i)}px">${i===0?'Start':'Step '+i}</span>`).join('');
 c.plot.innerHTML=`<div class="scroll"><div style="position:relative;height:20px;min-width:${W}px;font-size:13px;color:var(--ink2)">${heads}</div><svg viewBox="0 0 ${W} ${H}" style="width:${W}px;max-width:none" height="${H}" role="img" aria-label="${esc(c.title)}">${L}${nodes}</svg></div>`;
 const svg=c.plot.querySelector('svg');const lks=[...svg.querySelectorAll('.lk')];
 svg.querySelectorAll('.lk').forEach(p=>{p.onpointermove=e=>{const l=links[p.dataset.i];lks.forEach(q=>q.setAttribute('fill-opacity',q===p?'.6':'.12'));showTip(e,`<div class="h">${esc(N[l.source].name)} → ${esc(N[l.target].name)}</div>`+tRow(S(NODE_C[N[l.source].name]??7),fmtN(l.value),'users')+`<div class="h" style="margin:4px 0 0">${fmtP(l.value/N[l.source].v*100)} of ${esc(N[l.source].name)}</div>`)};p.onpointerleave=()=>{lks.forEach(q=>q.setAttribute('fill-opacity','.32'));hideTip()}});
 svg.querySelectorAll('.nd').forEach(gn=>{gn.onpointermove=e=>{const id=gn.dataset.id,n=N[id];lks.forEach(q=>q.setAttribute('fill-opacity',q.dataset.s===id||q.dataset.t===id?'.6':'.12'));showTip(e,`<div class="h">${n.col===0?'Start':'Step '+n.col}</div>`+tRow(n.drop?'var(--drop)':S(NODE_C[n.name]??7),fmtN(n.v),n.name))};gn.onpointerleave=()=>{lks.forEach(q=>q.setAttribute('fill-opacity','.32'));hideTip()}})}

function breakdownTable(c,d){const max=Math.max(...d.rows.map(r=>r.value));
 c.plot.innerHTML=`<table class="stack"><thead><tr><th>${esc(d.dim)}</th><th class="n">${esc(d.event)}</th><th></th>${st.cmp?'<th class="n">Previous period</th><th class="n">Change</th>':''}</tr></thead><tbody>${d.rows.map(r=>`<tr><td>${esc(r.segment)}</td><td class="n">${fmtN(r.value)}</td><td style="width:32%"><div class="inbar"><span style="width:${(r.value/max*100).toFixed(1)}%;background:${S(r.ci)}"></span></div></td>${st.cmp?`<td class="n">${fmtN(r.previous)}</td><td class="n">${delta(r.value,r.previous)}</td>`:''}</tr>`).join('')}</tbody></table>`}

// ---------- query helpers ----------
const bdDim=()=>st.bd||'Country';
function rangeLabel(){const p=PRESETS.find(p=>p.k===st.range.preset);return p?p.l:fmtD(DAYS[st.range.a])+' – '+fmtDL(DAYS[st.range.b])}
function breakdownRows(ev,dim){const w=win(),f=factorExcept(dim),all=Object.keys(DIMS[dim]);return segsOf(dim).map(s=>{const v=segSeries(ev,dim,s);return {segment:s,value:sum(v.slice(w.a,w.b+1))*f,previous:sum(v.slice(w.pa,w.pb+1))*f,ci:all.indexOf(s)}}).sort((a,b)=>b.value-a.value)}
function funnelData(){const su=totalWin('Sign Up');const n=su.cur;const R=[1,.68,.61,.36,.43];const names=['Sign Up','Start Lesson','Complete Lesson','Start Checkout','Purchase'];const times=['','4 min','1.2 hours','2.3 days','18 min'];
 let v=n;return {steps:names.map((nm,i)=>{v=i?v*R[i]:n;return {name:nm,count:Math.round(v),time:times[i]}})}}
function retData(){const f=factorExcept(null);const r=rng(7);const base=[100,41,33,29,26.5,25,24,23,22.5,22];const cohorts=[];
 for(let i=0;i<10;i++){const d=new Date(2026,9,6+7*i);const size=Math.round((1100+i*38+r()*160)*f);cohorts.push({cohort:fmtD(d)+', '+d.getFullYear(),size,retained:base.map((b,k)=>k>9-i?null:Math.round(size*(k?Math.min(100,b+i*.35+(r()-.5)*3):100)/100))})}return {unit:'week',cohorts}}
function flowData(){const k=totalWin('Sign Up').cur/1000;const nd=(id,name,col,drop)=>({id,name,col,drop:!!drop});
 const nodes=[nd('a','Sign Up',0),nd('b1','Start Lesson',1),nd('b2','Browse Courses',1),nd('b3','App Open',1),nd('bx','Gone',1,1),nd('c1','Complete Lesson',2),nd('c2','Start Lesson',2),nd('c3','Start Checkout',2),nd('cx','Gone',2,1),nd('d1','Purchase',3),nd('d2','Start Lesson',3),nd('d3','Complete Lesson',3),nd('dx','Gone',3,1)];
 const L=[['a','b1',560],['a','b2',230],['a','b3',90],['a','bx',120],['b1','c1',330],['b1','c3',60],['b1','cx',170],['b2','c2',150],['b2','c3',40],['b2','cx',40],['b3','c2',40],['b3','cx',50],['c1','d1',70],['c1','d2',180],['c1','dx',80],['c2','d3',120],['c2','dx',70],['c3','d1',55],['c3','dx',45]];
 return {nodes,links:L.map(([s,t,v])=>({source:s,target:t,value:Math.round(v*k)}))}}

// ---------- cards ----------
const ev=()=>st.event;
const ann=[{d:new Date(2026,11,1),l:'Learning path launch'}];
// dashboard
card('#g-dash',{id:'k1',span:'s3',title:'Daily active users',shape:'KpiData',render:kpi,data:()=>{const t=totalWin('App Open');return {label:'Average DAU',display:fmtC(t.cur/t.daily.length),cur:t.cur,prev:t.prev,spark:t.daily,ci:0}}});
card('#g-dash',{id:'k2',span:'s3',title:'New sign ups',shape:'KpiData',render:kpi,data:()=>{const t=totalWin('Sign Up');return {label:'Sign Up',display:fmtN(t.cur),cur:t.cur,prev:t.prev,spark:t.daily,ci:1}}});
card('#g-dash',{id:'k3',span:'s3',title:'Lessons completed',shape:'KpiData',render:kpi,data:()=>{const t=totalWin('Complete Lesson');return {label:'Complete Lesson',display:fmtC(t.cur),cur:t.cur,prev:t.prev,spark:t.daily,ci:2}}});
card('#g-dash',{id:'k4',span:'s3',title:'Payment succeeded',shape:'KpiData',render:kpi,data:()=>{const a=totalWin('Start Checkout'),b=totalWin('Purchase');const cur=b.cur/a.cur*100,prev=b.prev/a.prev*100;return {label:'Purchase / Start Checkout',display:fmtP(cur),cur,prev,spark:b.daily.map((v,i)=>v/a.daily[i]),ci:3}}});
card('#g-dash',{id:'d-line',span:'s8',title:'Trend over time',q:'The selected event, split by the selected property, dashed lines are the previous period.',shape:'InsightsData',h:280,cmpAware:1,annot:ann,render:lineChart,data:()=>seriesFor(ev(),st.bd)});
card('#g-dash',{id:'d-fun',span:'s4',cls:'dfun',title:'Funnel from sign up to purchase',q:'Three main steps.',shape:'FunnelData',render:(c,d)=>funnelSteps(c,{steps:[d.steps[0],d.steps[2],d.steps[4]]}),data:funnelData});
card('#g-dash',{id:'d-don',span:'s5',title:'Share by group',shape:'BreakdownRow[]',render:donut,data:()=>breakdownRows(ev(),bdDim()).map(r=>({name:r.segment,value:r.value,ci:r.ci}))});
card('#g-dash',{id:'d-ret',span:'s7',title:'Weekly cohort retention',shape:'RetentionData',render:(c,d)=>retGrid(c,{...d,cohorts:d.cohorts.slice(4).map(co=>({...co,retained:co.retained.slice(0,6)}))}),data:retData});
// insights
card('#g-ins',{id:'i-line',title:'Line chart',q:'How does the metric change over time?',shape:'InsightsData',cmpAware:1,render:lineChart,data:()=>seriesFor(ev(),st.bd)});
card('#g-ins',{id:'i-area',title:'Stacked area chart',q:'How much does each group add to the total over time?',shape:'InsightsData',stacked:1,render:lineChart,data:()=>seriesFor(ev(),bdDim())});
card('#g-ins',{id:'i-col',title:'Column chart',q:'What is the total for each day or week?',shape:'InsightsData',render:columnChart,data:()=>{const d=seriesFor(ev(),null);return d}});
card('#g-ins',{id:'i-scol',title:'Stacked column chart',q:'Total per period split by group.',shape:'InsightsData',stacked:1,render:columnChart,data:()=>{const d=seriesFor(ev(),bdDim());if(st.gran==='day'&&d.dates.length>31){st.gran='week';const w=seriesFor(ev(),bdDim());st.gran='day';return w}return d}});
card('#g-ins',{id:'i-bar',title:'Horizontal bar chart',q:'Which group is largest in the selected range?',shape:'BreakdownRow[]',render:hbar,data:()=>breakdownRows(ev(),bdDim()).map(r=>({name:r.segment,value:r.value,ci:r.ci}))});
card('#g-ins',{id:'i-pie',title:'Pie chart',q:'What percentage is each group?',shape:'BreakdownRow[]',render:donut,data:()=>breakdownRows(ev(),bdDim()).map(r=>({name:r.segment,value:r.value,ci:r.ci}))});
card('#g-ins',{id:'i-met',span:'s4',title:'Big number',q:'One single number, with its change.',shape:'MetricData',render:(c,d)=>{c.plot.innerHTML=`<div class="big">${fmtC(d.value)}</div><div class="kpi"><div class="d">${st.cmp?delta(d.value,d.previous)+'<span style="color:var(--ink2)">vs previous period, '+fmtN(d.previous)+'</span>':''}</div></div><p class="q" style="margin-top:8px">Total ${esc(d.event)}, ${esc(rangeLabel())}</p>`},data:()=>{const t=totalWin(ev());return {event:ev(),value:t.cur,previous:t.prev}}});
card('#g-ins',{id:'i-tab',span:'s8',title:'Breakdown table',q:'Compare groups with figures and change.',shape:'BreakdownTableData',render:breakdownTable,data:()=>({event:ev(),dim:bdDim(),rows:breakdownRows(ev(),bdDim())})});
// funnels
card('#g-fun',{id:'f-steps',span:'s12',title:'Step funnel',q:'Where do users drop off? The striped part is people who left since the previous step.',shape:'FunnelData',render:funnelSteps,data:funnelData});
// ---------- MECE funnel ----------
const MB=[{k:'next',name:'Moved on',col:()=>S(0)},{k:'wait',name:'Still within the waiting window',col:()=>'var(--neutral)'},{k:'idle',name:'Still using the app, not this step yet',col:()=>S(3)},{k:'gone',name:'Did not return to the app',col:()=>S(7)}];
function meceData(){const st5=funnelData().steps;const W=[.10,.08,.22,.12],A=[.38,.46,.41,.30];
 return {window:'7 days',steps:st5.map((s,i)=>{if(i===st5.length-1)return {name:s.name,entered:s.count,buckets:[{key:'done',name:'Funnel completed',count:s.count}]};
  const nx=st5[i+1].count,rest=s.count-nx,w=Math.round(rest*W[i]),a=Math.round(rest*A[i]);
  return {name:s.name,next:st5[i+1].name,entered:s.count,buckets:[{key:'next',name:'Moved on',count:nx},{key:'wait',name:'Still within the waiting window',count:w},{key:'idle',name:'Still using the app, not this step yet',count:a},{key:'gone',name:'Did not return to the app',count:rest-w-a}]}})}}
const mCol=k=>k==='done'?S(0):MB.find(b=>b.k===k).col();
function meceBars(c,d){const W=c.plot.clientWidth;const narrow=W<600;miniLegend(c,MB.map(b=>[b.col(),b.name]));
 const rows=d.steps.slice(0,-1).map((s,i)=>{const sumC=sum(s.buckets.map(b=>b.count));const ok=sumC===s.entered;
  const segs=s.buckets.map((b,j)=>{const p=b.count/s.entered*100;return `<i data-i="${i}" data-j="${j}" style="width:${p.toFixed(2)}%;background:${mCol(b.key)}">${p>=(narrow?13:8)?`<b>${nf.format(Math.round(p))}%</b>`:''}</i>`}).join('');
  return `<div class="mc-row"><div class="mc-l"><b>${esc(s.name)} → ${esc(s.next)}</b><span>${fmtN(s.entered)} users entering step</span></div><div class="mc-bar">${segs}</div><div class="mc-sum ${ok?'up':'down'}" title="The parts add up">${ok?'●':'▲'} ${fmtP(sumC/s.entered*100)}</div></div>`}).join('');
 c.plot.innerHTML=`<div class="mc">${rows}</div><p class="q" style="margin-top:10px">Everyone who enters a step falls into exactly one group, with no overlap and nothing missed, so each bar adds up to exactly 100%. "Still within the waiting window" is people who entered the step less than ${esc(d.window)}, not counted as gone yet.</p>`;
 bindTips(c,'.mc-bar i',el=>{const s=d.steps[+el.dataset.i],b=s.buckets[+el.dataset.j];return `<div class="h">${esc(s.name)} → ${esc(s.next)}</div>`+tRow(mCol(b.key),fmtN(b.count),b.name)+`<div class="h">${fmtP(b.count/s.entered*100)} people entering the step</div>`})}
function meceTree(c,d){const W0=c.plot.clientWidth;if(W0<600)return meceTreeV(c,d);const W=Math.max(W0,680);const H=c.h||380;const n=d.steps.length;const gap=10;const cw=(W-gap*(n-1))/n;const top=24;const ph=H-top-4;const N0=d.steps[0].entered;const y=v=>top+ph*v/N0;
 let g='';const nodes=[];
 d.steps.forEach((s,i)=>{const x=i*(cw+gap);g+=`<text x="${x}" y="14" style="fill:var(--ink);font-weight:600">${esc(s.name)}</text>`;
  if(i===0){nodes.push({i,x,y0:0,y1:s.entered,name:'Entered funnel',count:s.entered,key:'next',parent:null})}
  const prev=d.steps[i-1];if(prev){let acc=0;prev.buckets.forEach(b=>{const node={i,x,y0:acc,y1:acc+b.count,name:b.key==='next'?'To '+s.name:b.name,count:b.count,key:b.key,parent:prev};nodes.push(node);acc+=b.count})}});
 nodes.forEach((nd,k)=>{const h=y(nd.y1)-y(nd.y0);if(h<.5)return;const yy=y(nd.y0);const term=nd.key!=='next';const pct=nd.count/N0*100;
  g+=`<rect data-k="${k}" x="${nd.x}" y="${yy+.5}" width="${cw}" height="${Math.max(1,h-1)}" rx="4" style="fill:${mCol(nd.key)}" ${term?'fill-opacity=".85"':''}/>`;
  if(nd.parent&&nd.key==='next'){}
  const label=nd.i===0?'Sign Up':nd.key==='next'?'Moved on':nd.name;const fits=h>=34&&label.length*6.6<cw-12,fits1=h>=17&&cw>70;
  const fg=nd.key==='wait'||nd.key==='idle'?'#0b0b0b':'#fff';
  if(fits)g+=`<text x="${nd.x+8}" y="${yy+16}" style="fill:${fg};font-weight:600;pointer-events:none">${esc(label)}</text><text x="${nd.x+8}" y="${yy+31}" style="fill:${fg};pointer-events:none">${fmtC(nd.count)} · ${nf1.format(pct)}%</text>`;
  else if(fits1)g+=`<text x="${nd.x+6}" y="${yy+h/2+4}" style="fill:${fg};font-size:11px;pointer-events:none">${nf1.format(pct)}%</text>`});
 // links: continuing node -> its children span in next column
 nodes.filter(nd=>nd.key==='next'&&nd.i<n-1).forEach(nd=>{const x1=nd.x+cw,x2=x1+gap;g+=`<path d="M${x1},${y(nd.y0)+.5}L${x2},${y(nd.y0)+.5}M${x1},${y(nd.y1)-.5}L${x2},${y(nd.y1)-.5}" stroke="var(--ink2)" stroke-width="1" stroke-dasharray="2 2"/>`});
 const last=d.steps[n-1];
 c.leg.hidden=true;
 c.plot.innerHTML=`<div class="scroll"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="width:${W}px;max-width:none" role="img" aria-label="${esc(c.title)}">${g}</svg></div><p class="q" style="margin-top:8px">Each column splits the "Moved on" of the previous column, so the children always add up to the parent. Read from left to right: ${fmtN(d.steps[0].entered)} sign ups, ${fmtN(last.entered)} buyers (${fmtP(last.entered/d.steps[0].entered*100)}).</p>`;
 bindTips(c,'rect[data-k]',el=>{const nd=nodes[+el.dataset.k];return `<div class="h">${nd.i===0?'Sign Up':esc(nd.parent.name)+' → '+esc(d.steps[nd.i].name)}</div>`+tRow(mCol(nd.key),fmtN(nd.count),nd.i===0?'users entering the funnel':nd.name)+(nd.parent?`<div class="h">${fmtP(nd.count/nd.parent.entered*100)} of previous step · ${fmtP(nd.count/N0*100)} of total</div>`:'')})}
function meceNodes(d){const nodes=[];d.steps.forEach((s,i)=>{if(i===0){nodes.push({i,y0:0,y1:s.entered,name:'Entered funnel',count:s.entered,key:'next',parent:null});return}const prev=d.steps[i-1];let acc=0;prev.buckets.forEach(b=>{nodes.push({i,y0:acc,y1:acc+b.count,name:b.key==='next'?'To '+s.name:b.name,count:b.count,key:b.key,parent:prev});acc+=b.count})});return nodes}
function meceTreeV(c,d){const W=c.plot.clientWidth;const n=d.steps.length,rh=40,lh=22,gap=10;const H=n*(rh+lh+gap);const N0=d.steps[0].entered;const x=v=>W*v/N0;const nodes=meceNodes(d);let g='';
 d.steps.forEach((s,i)=>g+=`<text x="0" y="${i*(rh+lh+gap)+15}" style="fill:var(--ink);font-weight:600">${esc(s.name)}</text><text x="${W}" y="${i*(rh+lh+gap)+15}" text-anchor="end">${fmtC(s.entered)} · ${nf1.format(s.entered/N0*100)}%</text>`);
 nodes.forEach((nd,k)=>{const w=x(nd.y1)-x(nd.y0);if(w<.5)return;const yy=nd.i*(rh+lh+gap)+lh;const fg=nd.key==='wait'||nd.key==='idle'?'#0b0b0b':'#fff';const pct=nd.count/N0*100;
  g+=`<rect data-k="${k}" x="${x(nd.y0)+.5}" y="${yy}" width="${Math.max(1,w-1)}" height="${rh}" rx="4" style="fill:${mCol(nd.key)}" ${nd.key!=='next'?'fill-opacity=".85"':''}/>`;
  const t=nf1.format(pct)+'%';if(w>t.length*6.4+10)g+=`<text x="${x(nd.y0)+w/2}" y="${yy+rh/2+4}" text-anchor="middle" style="fill:${fg};font-size:12px;pointer-events:none">${t}</text>`});
 nodes.filter(nd=>nd.key==='next'&&nd.i<n-1).forEach(nd=>{const y1=nd.i*(rh+lh+gap)+lh+rh,y2=y1+gap+lh;g+=`<path d="M${x(nd.y0)+.5},${y1}L${x(nd.y0)+.5},${y2}M${x(nd.y1)-.5},${y1}L${x(nd.y1)-.5},${y2}" stroke="var(--ink2)" stroke-width="1" stroke-dasharray="2 2"/>`});
 miniLegend(c,MB.map(b=>[b.col(),b.name]));const last=d.steps[n-1];
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg><p class="q" style="margin-top:8px">Each row splits the "Moved on" of the row above, so the children always add up to the parent. ${fmtN(d.steps[0].entered)} sign ups, ${fmtN(last.entered)} buyers (${fmtP(last.entered/N0*100)}).</p>`;
 bindTips(c,'rect[data-k]',el=>{const nd=nodes[+el.dataset.k];return `<div class="h">${nd.i===0?'Sign Up':esc(nd.parent.name)+' → '+esc(d.steps[nd.i].name)}</div>`+tRow(mCol(nd.key),fmtN(nd.count),nd.i===0?'users entering the funnel':nd.name)+(nd.parent?`<div class="h">${fmtP(nd.count/nd.parent.entered*100)} of previous step</div>`:'')})}
card('#g-fun',{id:'f-mece',span:'s12',title:'MECE funnel: every step adds up to 100%',q:'Where do people at each step go? Each person is in exactly one group: moved on, still within the waiting window, still using the app but not this step yet, or did not come back.',shape:'MeceFunnelData',render:meceBars,data:meceData});
card('#g-fun',{id:'f-mtree',span:'s12',title:'MECE funnel tree',q:'From sign up to purchase, how are all users split into branches? Children always add up to the parent.',shape:'MeceFunnelData',h:380,render:meceTree,data:meceData});
card('#g-fun',{id:'f-trend',title:'Weekly conversion rate',q:'Is the funnel improving over time?',shape:'InsightsData',fmt:fmtP,render:lineChart,data:()=>{const r=rng(11);const labels=[],vals=[];for(let i=0;i<12;i++){const d=new Date(2026,8,22+7*i);labels.push(fmtD(d));vals.push(5.4+i*.09+(r()-.5)*.6)}return {labels,series:[{name:'Sign Up → Purchase',values:vals,ci:0}]}}});
card('#g-fun',{id:'f-ttc',title:'Time to convert',q:'How long from sign up to purchase?',shape:'HistogramData',fmt:v=>fmtP(v),render:columnChart,data:()=>({labels:['<1 hour','1–6 hours','6–24 hours','1–3 days','3–7 days','7–14 days','>14 days'],series:[{name:'Buyer share',values:[9,14,17,24,18,11,7],ci:0}]})});
// retention
card('#g-ret',{id:'r-grid',span:'s12',title:'Cohort retention table',q:'In each group that signed up in the same week, how many came back to learn in later weeks?',shape:'RetentionData',render:retGrid,data:retData});
card('#g-ret',{id:'r-curve',span:'s6',title:'Retention curves by plan',q:'Has each plan’s retention curve flattened yet?',shape:'InsightsData',fmt:fmtP,yMax:100,h:260,render:lineChart,data:()=>{const lab=[...Array(10)].map((_,k)=>'Week '+k);const mk=(w1,end)=>lab.map((_,k)=>k?end+(w1-end)*Math.exp(-(k-1)/2.3):100);return {labels:lab,series:[{name:'Free',values:mk(36,17),ci:0},{name:'Pro',values:mk(58,41),ci:1},{name:'Team',values:mk(66,52),ci:2}]}}});
// flows
card('#g-flow',{id:'flow',span:'s12',title:'Flow after sign up',q:'Hover a branch to see the number of people, the gray part is people who left.',shape:'FlowData',h:380,render:sankey,data:flowData});
// frequency
card('#g-freq',{id:'q-freq',title:'Weekly study frequency',q:'How many of the last 7 days were learners active?',shape:'HistogramData',fmt:fmtP,render:columnChart,data:()=>({labels:['1 day','2 days','3 days','4 days','5 days','6 days','7 days'],series:[{name:'Learner share',values:[34,21,14,10,8,6,7],ci:0}]})});
card('#g-freq',{id:'q-life',title:'User lifecycle by week',q:'New, returning, back after a break, and dormant (negative).',shape:'LifecycleData',stacked:1,render:columnChart,data:()=>{const r=rng(5),f=factorExcept(null);const labels=[],a=[],b=[],c2=[],dd=[];for(let i=0;i<12;i++){labels.push(fmtD(new Date(2026,8,22+7*i)));a.push((880+i*14+r()*120)*f);b.push((3050+i*40+r()*200)*f);c2.push((380+r()*90)*f);dd.push(-(1250+r()*260)*f)}
 return {labels,series:[{name:'New',values:a,ci:0},{name:'Returning',values:b,ci:1},{name:'Back after a break',values:c2,ci:2},{name:'Dormant',values:dd,ci:3}]}}});

// ---------- theme-aware sequential ramp ----------
const RAMP_D=['#1c2a3d','#0e3d7e','#0f4a96','#1757ac','#1b64be','#2370cd','#257de0','#338ced','#519ced','#6aabf1','#84b9f3','#9dc8f7','#b6d5f8','#cce3fd'];
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
function seq(t){t=Math.max(0,Math.min(1,t));const d=isDark(),R=d?RAMP_D:RAMP;const i=Math.round(t*(R.length-1));return {bg:R[i],fg:d?(i>=7?'#0b0b0b':'#ffffff'):(i>=7?'#ffffff':'#0b0b0b')}}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>renderAll());
new MutationObserver(()=>renderAll()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const median=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const sgn=v=>(v>0?'+':'')+fmtP(v);
function miniLegend(c,items){c.leg.hidden=false;c.leg.innerHTML=items.map(([col,l])=>`<button disabled style="cursor:default"><span class="key" style="background:${col};height:10px;width:10px;border-radius:2px"></span>${esc(l)}</button>`).join('')}

// ---------- metric tree ----------
const TREE={id:'hrs',name:'Study hours per week (North Star)',unit:'h',op:'×',formula:'Active learners × Lessons completed per learner × Minutes per lesson ÷ 60',kids:[
 {id:'wau',name:'Weekly active learners',unit:'n',op:'+',formula:'New active users + Retained from last week + Returned after a break',kids:[
  {id:'newu',name:'New active users',unit:'n',op:'×',formula:'New sign ups × Activation rate',kids:[{id:'signup',name:'New sign ups',unit:'n'},{id:'act',name:'Activation rate',unit:'%'}]},
  {id:'ret',name:'Retained from last week',unit:'n'},
  {id:'res',name:'Back after a break',unit:'n'}]},
 {id:'lpu',name:'Lessons completed per learner',unit:'x',op:'×',formula:'Lessons started per learner × Lesson completion rate',kids:[{id:'lstart',name:'Lessons started per learner',unit:'x'},{id:'lrate',name:'Lesson completion rate',unit:'%'}]},
 {id:'mins',name:'Study minutes per lesson',unit:'m'}]};
const TREE_OPEN=new Set(['hrs','wau','lpu']);
const UNIT={h:v=>fmtC(v)+' hours',n:v=>fmtC(v),'%':v=>fmtP(v*100),x:v=>nf1.format(v),m:v=>nf1.format(v)+' min'};
function treeVals(){const f=factorExcept(null);const su=totalWin('Sign Up');const wk=7/win().len;
 const L={signup:{cur:su.cur*wk,prev:su.prev*wk},act:{cur:.62,prev:.58},ret:{cur:9800*f,prev:9520*f},res:{cur:1340*f,prev:1250*f},lstart:{cur:4.1,prev:3.95},lrate:{cur:.632,prev:.611},mins:{cur:11.5,prev:11.9}};
 const mul=(a,b)=>({cur:a.cur*b.cur,prev:a.prev*b.prev});const newu=mul(L.signup,L.act);
 const wau={cur:newu.cur+L.ret.cur+L.res.cur,prev:newu.prev+L.ret.prev+L.res.prev};const lpu=mul(L.lstart,L.lrate);
 return {...L,newu,wau,lpu,hrs:{cur:wau.cur*lpu.cur*L.mins.cur/60,prev:wau.prev*lpu.prev*L.mins.prev/60}}}
function treeData(){const V=treeVals();const b=n=>({id:n.id,name:n.name,unit:n.unit,...(n.op?{op:n.op,formula:n.formula}:{}),value:V[n.id].cur,previous:V[n.id].prev,...(n.kids?{children:n.kids.map(b)}:{})});return b(TREE)}
function contrib(p,k){if(p.op==='+'){const dp=p.value-p.previous;return Math.abs(dp/p.previous)<.003?null:(k.value-k.previous)/dp}const lp=Math.log(p.value/p.previous);return Math.abs(lp)<.003?null:Math.log(k.value/k.previous)/lp}
function metricTree(c,root){const narrow=c.plot.clientWidth<700;const nw=narrow?196:236,nh=112,gx=narrow?44:64,gy=16;let leaf=0;const P=[];
 const lay=(n,d,par)=>{const open=!!n.children&&TREE_OPEN.has(n.id);let y;if(open){const ys=n.children.map(k=>lay(k,d+1,n));y=(ys[0]+ys[ys.length-1])/2}else{y=leaf*(nh+gy);leaf++}P.push({n,d,y,par,open});return y};
 lay(root,0,null);const pos=new Map(P.map(p=>[p.n.id,p]));const X=d=>d*(nw+gx);
 const W=(Math.max(...P.map(p=>p.d))+1)*(nw+gx)-gx,H=leaf*(nh+gy)-gy;let e='',ops='';
 for(const p of P){if(!p.open)continue;const px=X(p.d)+nw,py=p.y+nh/2,mx=px+gx/2;
  for(const k of p.n.children){const q=pos.get(k.id),cy=q.y+nh/2;e+=`<path d="M${px},${py}H${mx}V${cy}H${X(q.d)}" fill="none" stroke="var(--axis)" stroke-width="1.5"/>`}
  ops+=`<circle cx="${mx}" cy="${py}" r="13" style="fill:var(--panel)" stroke="var(--axis)" stroke-width="1.5"/><text x="${mx}" y="${py+5}" text-anchor="middle" style="fill:var(--ink);font-size:15px;font-weight:700">${p.n.op}</text>`}
 const nodes=P.map(p=>{const n=p.n,sh=p.par?contrib(p.par,n):null,kids=n.children?n.children.length:0;
  return `<div class="mt-node${p.par?'':' root'}" data-id="${n.id}" style="left:${X(p.d)}px;top:${p.y}px;width:${nw}px;height:${nh}px"><div class="mt-name">${esc(n.name)}</div><div class="mt-val">${UNIT[n.unit](n.value)}</div><div class="mt-d">${st.cmp?delta(n.value,n.previous)+(sh!=null?`<span class="sh">share ${fmtP(sh*100)}</span>`:''):''}</div>${kids?`<button class="mt-tg" data-t="${n.id}" aria-expanded="${p.open}" aria-label="${p.open?'Collapse':'Open'} ${esc(n.name)}">${p.open?'−':'+'+kids}</button>`:''}</div>`}).join('');
 const forms=[];const walk=n=>{if(n.formula)forms.push(`<li><b>${esc(n.name.replace(' (North Star)',''))}</b> = ${esc(n.formula)}</li>`);(n.children||[]).forEach(walk)};walk(root);
 c.plot.innerHTML=`<div class="mt-tools"><button class="ctl" data-all="1">Expand all</button><button class="ctl" data-all="0">Collapse all</button></div><div class="scroll"><div class="mt-wrap" style="width:${W}px;height:${H}px"><svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;width:${W}px;height:${H}px" aria-hidden="true">${e}${ops}</svg>${nodes}</div></div><ul class="mt-f">${forms.join('')}</ul><p class="q" style="margin-top:8px">"Share" is that node’s share of its parent’s change. For multiplication, shares use logs so the children add up to exactly 100%.</p>`;
 c.plot.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const id=b.dataset.t;TREE_OPEN.has(id)?TREE_OPEN.delete(id):TREE_OPEN.add(id);draw(c);const nb=c.plot.querySelector(`[data-t="${id}"]`);nb&&nb.focus()});
 c.plot.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const all=b.dataset.all==='1';const ids=[];const w=n=>{if(n.kids){ids.push(n.id);n.kids.forEach(w)}};w(TREE);TREE_OPEN.clear();(all?ids:['hrs']).forEach(i=>TREE_OPEN.add(i));draw(c)});
 c.plot.querySelectorAll('.mt-node').forEach(el=>{el.onpointermove=ev=>{if(ev.target.closest('button'))return hideTip();const p=pos.get(el.dataset.id),n=p.n;showTip(ev,`<div class="h">${esc(n.name)}</div>`+tRow(S(0),UNIT[n.unit](n.value),'this period')+tRow(S(0),UNIT[n.unit](n.previous),'previous period',1)+(n.formula?`<div class="h" style="margin:6px 0 0;max-width:260px">= ${esc(n.formula)}</div>`:''))};el.onpointerleave=hideTip})}

// ---------- heatmap ----------
const HOUR=[.15,.08,.05,.04,.05,.12,.35,.72,.8,.55,.48,.52,.7,.62,.5,.48,.52,.6,.7,.88,1,.95,.7,.38];
function heatData(){const t=totalWin(ev());const avg=t.cur/t.daily.length;const r=rng(hash('heat'+ev()));const wm=sum(WK)/7,hsum=sum(HOUR);const di=[1,2,3,4,5,6,0];
 return {event:ev(),days:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],values:di.map(d=>HOUR.map((h,hi)=>{const we=d===0||d===6;const hp=we?HOUR[(hi+23)%24]*.55+HOUR[(hi+22)%24]*.45:h;return avg*WK[d]/wm*hp/hsum*(1+(r()-.5)*.14)}))}}
function heatmap(c,d){const W=c.plot.clientWidth;const lw=30,cw=(W-lw)/24,ch=28,H=7*ch+22;const mx=Math.max(...d.values.flat());let g='';
 d.values.forEach((row,r)=>{g+=`<text x="${lw-8}" y="${r*ch+ch/2+4}" text-anchor="end">${d.days[r]}</text>`;row.forEach((v,h)=>{const s=seq(v/mx);g+=`<rect data-r="${r}" data-h="${h}" x="${(lw+h*cw+1).toFixed(1)}" y="${r*ch+1}" width="${Math.max(1,cw-2).toFixed(1)}" height="${ch-2}" rx="3" fill="${s.bg}"/>`})});
 for(let h=0;h<24;h+=3)g+=`<text x="${lw+h*cw+cw/2}" y="${7*ch+16}" text-anchor="middle">${h}h</text>`;
 const R=isDark()?RAMP_D:RAMP;
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg><div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ink2);margin-top:8px">Low<span style="display:flex;width:140px;height:8px;border-radius:4px;overflow:hidden">${R.map(x=>`<i style="flex:1;background:${x}"></i>`).join('')}</span>High</div>`;
 c.plot.querySelectorAll('rect[data-r]').forEach(el=>{el.onpointermove=e=>{const r=+el.dataset.r,h=+el.dataset.h;el.setAttribute('stroke','var(--ink)');el.setAttribute('stroke-width','1.5');showTip(e,`<div class="h">${d.days[r]}, ${h}:00–${h+1}:00</div>`+tRow(seq(.75).bg,fmtN(d.values[r][h]),'events '+d.event+' (average)'))};el.onpointerleave=()=>{el.removeAttribute('stroke');hideTip()}})}

// ---------- scatter / bubble ----------
const COURSES=[['English conversation',0],['IELTS 6.5',0],['Japanese N3',0],['Chinese HSK3',0],['Korean for beginners',0],['Python basics',1],['SQL for analytics',1],['React in practice',1],['Data analysis',1],['Git and GitHub',1],['Presenting',2],['Time management',2],['Business email writing',2],['Critical thinking',2]];
function scatterData(){const f=factorExcept(null);const r=rng(21);
 return {groups:[{name:'Languages',ci:0},{name:'Programming',ci:1},{name:'Soft skills',ci:2}],points:COURSES.map(([name,g])=>{const x=(g===0?2600:g===1?1500:900)*(0.4+r()*1.4)*f;const y=(g===1?44:g===0?56:68)+(r()-.5)*26;return {name,g,x,y,revenue:x*(g===1?.11:g===0?.08:.04)*(0.6+r()*.8)}})}}
function scatter(c,d){const W=c.plot.clientWidth,H=c.h||300;const hs=legend(c,d.groups);const pts=d.points.filter(p=>!hs.has(d.groups[p.g].name));
 const xt=nice(Math.max(...d.points.map(p=>p.x))*1.1),xm=xt[xt.length-1];const pl=PAD.l,pr=W-14,pt=24,pb=H-40;
 const x=v=>pl+(pr-pl)*v/xm,y=v=>pb-(pb-pt)*v/100;const rmax=Math.max(...d.points.map(p=>p.revenue));const rad=s=>5+16*Math.sqrt(s/rmax);
 let g=[0,20,40,60,80,100].map(t=>`<line x1="${pl}" x2="${pr}" y1="${y(t)}" y2="${y(t)}" stroke="${t?'var(--grid)':'var(--axis)'}"/><text x="${pl-8}" y="${y(t)+4}" text-anchor="end">${t}%</text>`).join('');
 g+=(k=>xt.map((t,i)=>i%k?'':`<text x="${x(t)}" y="${pb+18}" text-anchor="middle">${fmtC(t)}</text>`).join(''))(labStep(xt.map(fmtC),W+PAD.r))+`<text x="${pr}" y="${pb+36}" text-anchor="end">Learners →</text><text x="${pl}" y="12">↑ Course completion rate</text>`;
 if(pts.length){const mx=median(pts.map(p=>p.x)),my=median(pts.map(p=>p.y));
  g+=`<line x1="${x(mx)}" x2="${x(mx)}" y1="${pt}" y2="${pb}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><line x1="${pl}" x2="${pr}" y1="${y(my)}" y2="${y(my)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${pr}" y="${y(my)-6}" text-anchor="end" class="halo">Median ${fmtP(my)}</text>`}
 const sorted=[...pts].sort((a,b)=>b.revenue-a.revenue);const top=new Set(sorted.slice(0,W<520?2:3));const placed=[];if(pts.length){const my=median(pts.map(p=>p.y)),tw=('Median '+fmtP(my)).length*6.6;placed.push([pr-tw,y(my)-20,pr,y(my)-4])}const hit=r=>placed.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
 g+=sorted.map(p=>`<circle data-i="${d.points.indexOf(p)}" cx="${x(p.x)}" cy="${y(p.y)}" r="${rad(p.revenue)}" style="fill:${S(d.groups[p.g].ci)}" fill-opacity=".78" stroke="var(--panel)" stroke-width="2"/>`).join('');
 g+=[...top].map(p=>{const cx=x(p.x),cy=y(p.y),r=rad(p.revenue),tw=p.name.length*6.6;const cands=[[cx+r+4,cy+4,'start'],[cx-r-4,cy+4,'end'],[cx,cy-r-6,'middle'],[cx,cy+r+14,'middle']];for(const [tx,ty,an] of cands){const x0=an==='start'?tx:an==='end'?tx-tw:tx-tw/2;const rc=[x0,ty-12,x0+tw,ty+3];if(x0<pl||x0+tw>pr+10||hit(rc))continue;placed.push(rc);return `<text x="${tx}" y="${ty}" text-anchor="${an}" class="halo" style="fill:var(--ink)">${esc(p.name)}</text>`}return ''}).join('');
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg><p class="q" style="margin-top:4px">Bubble size is revenue in the period.</p>`;
 c.plot.querySelectorAll('circle[data-i]').forEach(el=>{el.onpointermove=e=>{const p=d.points[el.dataset.i];el.setAttribute('fill-opacity','1');showTip(e,`<div class="h">${esc(p.name)}</div>`+tRow(S(d.groups[p.g].ci),fmtN(p.x),'learners')+tRow(S(d.groups[p.g].ci),fmtP(p.y),'course completion')+tRow(S(d.groups[p.g].ci),fmtN(p.revenue)+' M VND','doanh thu'))};el.onpointerleave=()=>{el.setAttribute('fill-opacity','.78');hideTip()}})}

// ---------- box plot ----------
function boxData(){const dim=bdDim(),all=Object.keys(DIMS[dim]);return {dim,unit:'min',groups:segsOf(dim).map(s=>{const r=rng(hash('box'+s));const med=8+r()*6,q1=med*(.5+r()*.1),q3=med*(1.55+r()*.2);return {name:s,ci:all.indexOf(s),min:Math.max(.5,q1*.3),q1,median:med,q3,max:q3+1.5*(q3-q1)*(.6+r()*.4)}})}}
function boxplot(c,d){const W=c.plot.clientWidth,H=c.h||260;const ticks=nice(Math.max(...d.groups.map(g=>g.max))*1.05);const top=ticks[ticks.length-1];const y=v=>PAD.t+12+(H-PAD.t-12-PAD.b)*(1-v/top);
 let g=yAxis(ticks,y,W,v=>nf.format(v))+`<text x="${PAD.l-8}" y="10" text-anchor="end">min</text>`;const n=d.groups.length,bw=(W-PAD.l-PAD.r)/n;
 d.groups.forEach((b,i)=>{const cx=PAD.l+bw*i+bw/2,w=Math.min(44,bw*.45),col=S(b.ci);
  g+=`<g data-i="${i}"><line x1="${cx}" x2="${cx}" y1="${y(b.max)}" y2="${y(b.q3)}" stroke="var(--ink2)" stroke-width="1.5"/><line x1="${cx}" x2="${cx}" y1="${y(b.q1)}" y2="${y(b.min)}" stroke="var(--ink2)" stroke-width="1.5"/><line x1="${cx-w/4}" x2="${cx+w/4}" y1="${y(b.max)}" y2="${y(b.max)}" stroke="var(--ink2)" stroke-width="1.5"/><line x1="${cx-w/4}" x2="${cx+w/4}" y1="${y(b.min)}" y2="${y(b.min)}" stroke="var(--ink2)" stroke-width="1.5"/><rect x="${cx-w/2}" y="${y(b.q3)}" width="${w}" height="${y(b.q1)-y(b.q3)}" rx="4" style="fill:${col}" fill-opacity=".28"/><rect x="${cx-w/2}" y="${y(b.median)-1.5}" width="${w}" height="3" rx="1.5" style="fill:${col}"/><rect x="${cx-bw/2}" y="${PAD.t}" width="${bw}" height="${H-PAD.t-PAD.b}" fill="transparent"/></g><text x="${cx}" y="${H-6}" text-anchor="middle">${esc(b.name)}</text>`});
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`;
 c.plot.querySelectorAll('g[data-i]').forEach(el=>{el.onpointermove=e=>{const b=d.groups[el.dataset.i],col=S(b.ci),f=v=>nf1.format(v)+' min';showTip(e,`<div class="h">${esc(b.name)}</div>`+tRow(col,f(b.max),'highest (excluding outliers)')+tRow(col,f(b.q3),'75th percentile')+tRow(col,f(b.median),'median')+tRow(col,f(b.q1),'25th percentile')+tRow(col,f(b.min),'lowest'))};el.onpointerleave=hideTip})}

// ---------- waterfall ----------
function wfData(){const V=treeVals();const start=V.wau.prev,end=V.wau.cur,nw=V.newu.cur,res=V.res.cur;return {metric:'Weekly active learners',steps:[{name:'Previous period',value:start,type:'total'},{name:'New users',value:nw,type:'delta'},{name:'Back after a break',value:res,type:'delta'},{name:'Gone',value:end-start-nw-res,type:'delta'},{name:'This period',value:end,type:'total'}]}}
function waterfall(c,d){const W=c.plot.clientWidth,H=(c.h||260)+(W<520?14:0);const PB=W<520?PAD.b+14:PAD.b;let run=0;const bars=d.steps.map(s=>{let a,b;if(s.type==='total'){a=0;b=s.value;run=s.value}else{a=run;b=run+s.value;run=b}return {...s,a,b}});
 const ticks=nice(Math.max(...bars.map(b=>Math.max(b.a,b.b)))*1.12),top=ticks[ticks.length-1];const y=v=>PAD.t+(H-PAD.t-PB)*(1-v/top);let g=yAxis(ticks,y,W,fmtC);
 const bw=(W-PAD.l-PAD.r)/bars.length,w=Math.min(40,bw*.55);const tight=bw<80;const sh=v=>tight&&Math.abs(v)>=1000?nf1.format(Math.abs(v)/1000)+'K':fmtC(Math.abs(v));const wrapL=(t,x)=>{if(!tight||t.length<9)return `<text x="${x}" y="${H-6}" text-anchor="middle">${esc(t)}</text>`;const ws=t.split(' ');let best=1,bd=1e9;for(let i=1;i<ws.length;i++){const a=ws.slice(0,i).join(' ').length,b=ws.slice(i).join(' ').length;if(Math.abs(a-b)<bd){bd=Math.abs(a-b);best=i}}return `<text x="${x}" y="${H-18}" text-anchor="middle"><tspan x="${x}">${esc(ws.slice(0,best).join(' '))}</tspan><tspan x="${x}" dy="13">${esc(ws.slice(best).join(' '))}</tspan></text>`};const col=b=>b.type==='total'?'var(--neutral)':b.value>=0?S(0):S(7);
 bars.forEach((b,i)=>{const cx=PAD.l+bw*i+bw/2,lo=Math.min(b.a,b.b),hi=Math.max(b.a,b.b);const yt=y(hi),h=y(lo)-yt;
  g+=`<path data-i="${i}" d="${barPath(cx-w/2,yt,w,h,b.type==='total'||b.value>=0?'up':'down',b.type==='total')}" style="fill:${col(b)}"/>`;
  if(i<bars.length-1)g+=`<line x1="${cx+w/2}" x2="${cx+bw-w/2}" y1="${y(b.b)}" y2="${y(b.b)}" stroke="var(--ink2)" stroke-dasharray="3 3"/>`;
  g+=`<text x="${cx}" y="${yt-6}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${b.type==='total'?sh(b.value):(b.value>=0?'+':'−')+sh(b.value)}</text>`+wrapL(b.name,cx)});
 miniLegend(c,[['var(--neutral)','Total'],[S(0),'Up'],[S(7),'Down']]);
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`;
 c.plot.querySelectorAll('path[data-i]').forEach(el=>{el.onpointermove=e=>{const b=bars[el.dataset.i];showTip(e,`<div class="h">${esc(b.name)}</div>`+tRow(col(b),(b.type==='delta'&&b.value>0?'+':'')+fmtN(b.value),'learners'))};el.onpointerleave=hideTip})}

// ---------- goals, bullet, gauge ----------
function goalData(){const f=factorExcept(null);const a=idxOf(new Date(2026,9,1));const q=name=>sum(total(name).slice(a))*f;const el=(N-a)/92;
 return {quarter:'Q4 2026',elapsed:el,goals:[{name:'New sign ups',current:q('Sign Up'),target:q('Sign Up')/.86},{name:'Plan purchases',current:q('Purchase'),target:q('Purchase')/.74},{name:'Lessons completed',current:q('Complete Lesson'),target:q('Complete Lesson')/.9}]}}
function goals(c,d){c.plot.innerHTML=`<div class="rows" style="gap:18px">${d.goals.map(g=>{const p=g.current/g.target*100,pace=d.elapsed*100,ok=p>=pace-1;
 return `<div><div style="display:flex;justify-content:space-between;gap:8px;font-size:14px;flex-wrap:wrap"><span style="font-weight:600">${esc(g.name)}</span><span style="color:var(--ink2)"><strong style="color:var(--ink)">${fmtC(g.current)}</strong> / ${fmtC(g.target)}</span></div>
 <div style="position:relative;height:10px;border-radius:5px;background:${seq(.08).bg};margin:8px 0 6px"><div style="position:absolute;inset:0 auto 0 0;width:${Math.min(100,p)}%;border-radius:5px;background:var(--s1)"></div><div style="position:absolute;top:-5px;bottom:-5px;left:calc(${pace}% - 1px);width:2px;border-radius:1px;background:var(--ink)"></div></div>
 <div style="font-size:13px;color:var(--ink2)">Met ${fmtP(p)} · <span class="${ok?'up':'down'}">${ok?'● On track':'▲ Behind schedule'}</span></div></div>`}).join('')}</div><p class="q" style="margin-top:14px">The black mark is the level needed today (${fmtP(d.elapsed*100)} time of ${esc(d.quarter)}) to meet the Dec 31 deadline.</p>`}
function bulletData(){return {rows:[{name:'Activation rate',value:62,target:65,bands:[40,55,80]},{name:'Week 4 retention',value:26,target:30,bands:[15,25,40]},{name:'Lessons done',value:63.2,target:60,bands:[40,55,80]},{name:'Bought after trial',value:18.5,target:20,bands:[10,16,30]}]}}
function bullet(c,d){c.plot.innerHTML=`<div class="rows">${d.rows.map((r,i)=>{const mx=r.bands[2],X=v=>v/mx*100;
 return `<div class="rowg" data-i="${i}"><span>${esc(r.name)}</span><svg viewBox="0 0 100 24" preserveAspectRatio="none" style="width:100%;height:24px;display:block"><rect x="0" y="0" width="${X(r.bands[0])}" height="24" fill="var(--b3)"/><rect x="${X(r.bands[0])}" y="0" width="${X(r.bands[1])-X(r.bands[0])}" height="24" fill="var(--b2)"/><rect x="${X(r.bands[1])}" y="0" width="${100-X(r.bands[1])}" height="24" fill="var(--b1)"/><rect x="0" y="8" width="${X(r.value)}" height="8" style="fill:var(--s1)"/><line x1="${X(r.target)}" x2="${X(r.target)}" y1="3" y2="21" stroke="var(--ink)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><strong style="font-variant-numeric:tabular-nums">${fmtP(r.value)}</strong></div>`}).join('')}</div>
 <div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--ink2);margin-top:12px"><span><i style="display:inline-block;width:12px;height:6px;background:var(--s1);vertical-align:middle"></i> Actual</span><span><i style="display:inline-block;width:2px;height:12px;background:var(--ink);vertical-align:middle"></i> Goal</span><span>Dark → light background: poor, on target, good</span></div>`;
 c.plot.querySelectorAll('.rowg').forEach(el=>{el.onpointermove=e=>{const r=d.rows[el.dataset.i];showTip(e,`<div class="h">${esc(r.name)}</div>`+tRow(S(0),fmtP(r.value),'actual')+tRow('var(--ink)',fmtP(r.target),'goal'))};el.onpointerleave=hideTip})}
function gauge(c,d){const W=c.plot.clientWidth;const R=Math.min(W/2-24,130),cx=W/2,cy=R+20,H=cy+58;const A=t=>Math.PI+t*Math.PI;const pt=(r,a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
 const arc=(t0,t1)=>{const [x0,y0]=pt(R,A(t0)),[x1,y1]=pt(R,A(t1));return `M${x0},${y0}A${R},${R} 0 0 1 ${x1},${y1}`};const t=d.value/100,tt=d.target/100;const [a1,b1]=pt(R-18,A(tt)),[a2,b2]=pt(R+18,A(tt));
 c.plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}"><path d="${arc(0,1)}" fill="none" stroke="${seq(.08).bg}" stroke-width="22"/><path d="${arc(0,t)}" fill="none" style="stroke:var(--s1)" stroke-width="22"/><line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="var(--ink)" stroke-width="2.5"/>
 <text x="${cx}" y="${cy-8}" text-anchor="middle" style="fill:var(--ink);font-size:44px;font-weight:700">${d.value}</text><text x="${cx}" y="${cy+16}" text-anchor="middle">out of 100</text>
 <text x="${cx-R}" y="${cy+20}" text-anchor="middle">0</text><text x="${cx+R}" y="${cy+20}" text-anchor="middle">100</text>
 <text x="${cx}" y="${cy+46}" text-anchor="middle" style="fill:var(--ink)">Goal ${d.target} · previous period ${d.previous}</text></svg>`}

// ---------- impact ----------
function impactData(){const f=factorExcept(null);const b=idxOf(new Date(2026,11,1));const avg=(n,a,z)=>sum(total(n).slice(a,z))/(z-a)*f;
 return {change:'Learning path launch',date:'Dec 1, 2026',window:'14 days before and after',rows:['Start Lesson','Complete Lesson','App Open','Purchase'].map(n=>({metric:n,before:avg(n,b-14,b),after:avg(n,b,b+14)}))}}
function impact(c,d){const mx=Math.max(...d.rows.map(r=>Math.max(r.before,r.after)));
 c.plot.innerHTML=`<div class="rows" style="gap:16px">${d.rows.map(r=>{const l=(r.after-r.before)/r.before*100;return `<div><div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><span style="font-weight:600">${esc(r.metric)}</span><span class="${l>=0?'up':'down'}">${l>=0?'▲':'▼'} ${fmtP(Math.abs(l))}</span></div>
 <div class="rowg imp" style="margin-top:4px"><span style="color:var(--ink2);font-size:13px">Before</span><div style="height:12px;border-radius:0 4px 4px 0;background:var(--neutral);width:${(r.before/mx*100).toFixed(1)}%"></div><span style="font-size:13px;text-align:right">${fmtC(r.before)}</span></div>
 <div class="rowg imp" style="margin-top:2px"><span style="color:var(--ink2);font-size:13px">Sau</span><div style="height:12px;border-radius:0 4px 4px 0;background:var(--s1);width:${(r.after/mx*100).toFixed(1)}%"></div><span style="font-size:13px;text-align:right">${fmtC(r.after)}</span></div></div>`}).join('')}</div><p class="q" style="margin-top:12px">Average per day, ${esc(d.window)} ${esc(d.date)}. The before and after comparison does not remove seasonality, so read it as a signal, not a conclusion.</p>`}

// ---------- experiment ----------
function expData(){const V=[['Control: current pricing page',8240,.051],['A: annual plan highlighted',8190,.059],['B: 14-day free trial',8215,.0532]];const [,n0,p0]=V[0];
 return {name:'Pricing page experiment',metric:'Plan purchase rate',confidence:95,variants:V.map(([name,n,p],i)=>{if(!i)return {name,users:n,rate:p*100,control:true};const se=Math.sqrt(p*(1-p)/n+p0*(1-p0)/n0),dd=p-p0;return {name,users:n,rate:p*100,lift:dd/p0*100,lo:(dd-1.96*se)/p0*100,hi:(dd+1.96*se)/p0*100}})}}
function experiment(c,d){const vs=d.variants.filter(v=>!v.control);const lo=Math.min(0,...vs.map(v=>v.lo))-4,hi=Math.max(...vs.map(v=>v.hi))+4;const X=v=>(v-lo)/(hi-lo)*100;
 const bar=v=>v.control?'<span style="color:var(--ink2);font-size:13px">Comparison point</span>':`<svg viewBox="0 0 100 22" preserveAspectRatio="none" style="width:100%;min-width:120px;height:22px;display:block"><line x1="${X(0)}" x2="${X(0)}" y1="0" y2="22" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><rect x="${X(v.lo)}" y="8" width="${X(v.hi)-X(v.lo)}" height="6" style="fill:var(--s1)" fill-opacity=".35"/><line x1="${X(v.lift)}" x2="${X(v.lift)}" y1="3" y2="19" style="stroke:var(--s1)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
 const verdict=v=>v.control?'':v.lo>0?'<span class="up">▲ Wins</span>':v.hi<0?'<span class="down">▼ Thua</span>':'<span style="color:var(--ink2)">○ Not reliable yet</span>';
 c.plot.innerHTML=`<div class="scroll"><table class="stack"><thead><tr><th>Variant</th><th class="n">Users</th><th class="n">Purchase rate</th><th>Lift, confidence interval ${d.confidence}%</th><th>Conclusion</th></tr></thead><tbody>${d.variants.map(v=>`<tr><td>${esc(v.name)}</td><td class="n">${fmtN(v.users)}</td><td class="n">${fmtP(v.rate)}</td><td>${v.control?bar(v):`<div style="display:flex;justify-content:space-between;gap:6px;font-size:13px"><strong>${sgn(v.lift)}</strong><span style="color:var(--ink2)">${sgn(v.lo)} to ${sgn(v.hi)}</span></div>${bar(v)}`}</td><td>${verdict(v)}</td></tr>`).join('')}</tbody></table></div><p class="q" style="margin-top:10px">The dashed line is 0%. When the green band does not touch it, the difference is reliable at ${d.confidence}%.</p>`}

// ---------- tables ----------
const CONV_M={'Vietnam':1,'Japan':1.45,'Singapore':1.6,'Thailand':.85,'Indonesia':.7};
function geoData(){const w=win(),f=factorExcept('Country'),dim='Country';const rows=segsOf(dim).map(s=>{const v=segSeries(ev(),dim,s);const ck=sum(segSeries('Start Checkout',dim,s).slice(w.a,w.b+1)),pu=sum(segSeries('Purchase',dim,s).slice(w.a,w.b+1));return {region:s,value:sum(v.slice(w.a,w.b+1))*f,previous:sum(v.slice(w.pa,w.pb+1))*f,conversion:pu/ck*100*CONV_M[s]}}).sort((a,b)=>b.value-a.value);return {event:ev(),rows}}
function geoTable(c,d){const tot=sum(d.rows.map(r=>r.value))||1;const cmx=Math.max(...d.rows.map(r=>r.conversion));
 c.plot.innerHTML=`<table class="stack"><thead><tr><th>Country</th><th class="n">${esc(d.event)}</th><th>Share</th><th class="n">Purchase conversion</th>${st.cmp?'<th class="n">Change</th>':''}</tr></thead><tbody>${d.rows.map(r=>{const sc=seq(.15+.75*r.conversion/cmx);return `<tr><td>${esc(r.region)}</td><td class="n">${fmtN(r.value)}</td><td style="min-width:120px"><div style="display:flex;align-items:center;gap:8px"><div class="inbar" style="flex:1"><span style="width:${(r.value/tot*100).toFixed(1)}%"></span></div><span style="font-size:13px;min-width:3.4em;text-align:right">${fmtP(r.value/tot*100)}</span></div></td><td class="n"><span style="display:inline-block;padding:2px 8px;border-radius:6px;background:${sc.bg};color:${sc.fg}">${fmtP(r.conversion)}</span></td>${st.cmp?`<td class="n">${delta(r.value,r.previous)}</td>`:''}</tr>`}).join('')}</tbody></table>`}
function metricList(c,d){c.plot.innerHTML=`<table class="stack"><thead><tr><th>Event</th><th class="n">Total</th>${st.cmp?'<th class="n">Change</th>':''}<th>Trend</th></tr></thead><tbody>${d.rows.map(r=>`<tr><td>${esc(r.metric)}</td><td class="n">${fmtC(r.value)}</td>${st.cmp?`<td class="n">${delta(r.value,r.previous)}</td>`:''}<td style="width:34%;min-width:110px">${spark(r.trend,0)}</td></tr>`).join('')}</tbody></table>`}

// ---------- timeline ----------
function tlData(){return {user:'Sample user #48213',plan:'Pro',platform:'iOS',sessions:[
 {start:'Dec 13, 07:42',duration:'14 min',events:[['07:42','App Open',''],['07:43','Start Lesson','Japanese N3, lesson 12'],['07:55','Complete Lesson','Score 9/10'],['07:56','Left the app','']]},
 {start:'Dec 14, 20:05',duration:'26 min',events:[['20:05','App Open','From a study reminder'],['20:06','Browse Courses','Language courses category'],['20:14','Start Checkout','Annual plan'],['20:17','Purchase','Annual Pro plan'],['20:18','Start Lesson','Japanese N3, lesson 13']]},
 {start:'Dec 15, 12:20',duration:'9 min',events:[['12:20','App Open',''],['12:21','Start Lesson','Japanese N3, lesson 13'],['12:28','Complete Lesson','Score 10/10'],['12:29','Share certificate','']]}]}}
function timeline(c,d){c.plot.innerHTML=`<p style="margin:0 0 12px;font-size:14px"><strong>${esc(d.user)}</strong> <span style="color:var(--ink2)">· plans ${esc(d.plan)} · ${esc(d.platform)}</span></p><div class="tl">${d.sessions.map((s,i)=>`<div><h4>Session ${i+1} <span>· ${esc(s.start)} · ${esc(s.duration)}</span></h4><ol>${s.events.map(([t,e,p])=>`<li style="--c:${NODE_C[e]!=null?S(NODE_C[e]):'var(--neutral)'}"><time>${t}</time><span>${esc(e)}${p?`<small>${esc(p)}</small>`:''}</span></li>`).join('')}</ol></div>`).join('')}</div>`}

// ---------- signals ----------
function sigData(){return {outcome:'Still learning in week 4',rows:[['Finish 3 lessons in the first 7 days',.42,2.6],['Turn on daily study reminders',.35,2.1],['Join a study group',.28,1.8],['Take the placement test',.16,1.4],['Change avatar',.04,1.1],['Skip the first lesson',-.19,.6],['Turn off notifications',-.31,.45]].map(([behavior,corr,ratio])=>({behavior,corr,ratio}))}}
function signals(c,d){c.plot.innerHTML=`<div class="rows">${d.rows.map((r,i)=>{const w=Math.abs(r.corr)/.5*50;return `<div class="rowg sig" data-i="${i}"><span>${esc(r.behavior)}</span><div style="position:relative;height:16px"><div style="position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--axis)"></div><div style="position:absolute;top:2px;height:12px;${r.corr>=0?`left:calc(50% + 1px);border-radius:0 4px 4px 0;background:var(--s1)`:`right:calc(50% + 1px);border-radius:4px 0 0 4px;background:var(--s8)`};width:${w.toFixed(1)}%"></div></div><strong style="text-align:right;font-variant-numeric:tabular-nums">${r.corr>0?'+':''}${nf.format(Math.round(r.corr*100)/100)}</strong></div>`}).join('')}</div>
 <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink2);margin-top:10px;gap:10px"><span>← Goes with leaving</span><span>Goes with staying →</span></div><p class="q" style="margin-top:8px">Correlation with "${esc(d.outcome)}". Correlation does not prove cause.</p>`;
 c.plot.querySelectorAll('.rowg').forEach(el=>{el.onpointermove=e=>{const r=d.rows[el.dataset.i];showTip(e,`<div class="h">${esc(r.behavior)}</div>`+tRow(r.corr>=0?S(0):S(7),(r.corr>0?'+':'')+nf.format(r.corr),'correlation coefficient')+`<div class="h" style="margin:4px 0 0">People who did this are still learning in week 4 at a rate of ${nf1.format(r.ratio)} times those who did not</div>`)};el.onpointerleave=hideTip})}

// ---------- new cards ----------
card('#g-tree',{id:'kpitree',span:'s12',title:'Company KPI tree',q:'Which goal is behind, because of which driver, and what the team is trying to lift it?',shape:'KpiTreeData',render:kpiTree,data:kpiTreeData});
card('#g-tree',{id:'a-ins',span:'s12',title:'What changed and why',q:'The agent reads the data behind the charts, points out unusual days and big moves, then follows the metric tree down to the child metric that caused them.',shape:'InsightsData',render:insights,data:insightsData});
card('#g-ins',{id:'i-pct',title:'Share over time',q:'How does each group’s share of the total change?',shape:'InsightsData',stacked:1,normalize:1,fmt:v=>nf.format(Math.round(v))+'%',yMax:100,render:lineChart,data:()=>seriesFor(ev(),bdDim())});
card('#g-ins',{id:'i-cum',title:'Cumulative total vs goal',q:'How much has been reached so far, and will the period goal be met?',shape:'InsightsData',cmpAware:1,target:d=>d.target,render:lineChart,data:()=>{const d=seriesFor(ev(),null);const cs=a=>{let s=0;return a.map(v=>s+=v)};const series=d.series.map(s=>({...s,name:'Cumulative '+s.name,values:cs(s.values),previous:cs(s.previous)}));return {dates:d.dates,series,target:Math.round(series[0].previous[series[0].previous.length-1]*1.12/100)*100}}});
card('#g-ins',{id:'i-geo',span:'s7',title:'Table by country',q:'Which market is largest, and where people buy most?',shape:'RegionTableData',render:geoTable,data:geoData});
card('#g-ins',{id:'i-list',span:'s5',title:'Metric tracking table',q:'All key events in one table, with trends.',shape:'MetricListData',render:metricList,data:()=>({rows:EVENTS.map(e=>{const t=totalWin(e.name);return {metric:e.name,value:t.cur,previous:t.prev,trend:t.daily}})})});
card('#g-ret',{id:'r-cmp',title:'Retention of two groups compared',q:'Do learning path users stay longer?',shape:'InsightsData',fmt:fmtP,yMax:100,h:260,render:lineChart,data:()=>{const lab=[...Array(9)].map((_,k)=>'Week '+k);const mk=(w1,end)=>lab.map((_,k)=>k?end+(w1-end)*Math.exp(-(k-1)/2.2):100);return {labels:lab,series:[{name:'Used the learning path',values:mk(58,38),ci:0},{name:'Not used',values:mk(37,18),ci:1}]}}});
card('#g-flow',{id:'timeline',span:'s12',title:'One user’s journey',q:'What one specific person did, session by session.',shape:'UserTimelineData',render:timeline,data:tlData});
card('#g-dist',{id:'d-heat',span:'s7',title:'Activity by day and hour',q:'When in the week are learners most active?',shape:'HeatmapData',render:heatmap,data:heatData});
card('#g-dist',{id:'d-hist',span:'s5',title:'Study session length distribution',q:'How long do study sessions usually last? Median about 11 minutes.',shape:'HistogramData',fmt:v=>nf.format(Math.round(v))+'%',render:columnChart,data:()=>({labels:['0–2′','2–5′','5–10′','10–15′','15–20′','20–30′','30–45′','45′+'],series:[{name:'Session share',values:[6,14,22,19,13,13,8,5],ci:0}]})});
card('#g-dist',{id:'d-scat',span:'s7',title:'Courses: size and completion',q:'Which courses have many learners and are also finished?',shape:'ScatterData',h:320,render:scatter,data:scatterData});
card('#g-dist',{id:'d-box',span:'s5',title:'Session length by group',q:'Which group learns longer, and how spread out it is?',shape:'BoxPlotData',render:boxplot,data:boxData});
card('#g-dist',{id:'d-sig',span:'s12',title:'Signals tied to staying',q:'Which first-week behaviors go together with users still learning in week 4?',shape:'SignalData',render:signals,data:sigData});
card('#g-goal',{id:'o-goal',title:'Quarterly goal progress',q:'How far from the goal, and will it be met in time?',shape:'GoalData',render:goals,data:goalData});
card('#g-goal',{id:'o-bullet',title:'Metrics vs goal',q:'Is each metric poor, on target or good?',shape:'BulletData',render:bullet,data:bulletData});
card('#g-goal',{id:'o-gauge',span:'s4',title:'Learner satisfaction',q:'Average satisfaction score from the post-lesson survey.',shape:'GaugeData',render:gauge,data:()=>({name:'Satisfaction score',value:86,target:85,previous:83})});
card('#g-goal',{id:'o-wf',span:'s8',title:'What changed active learners',q:'From last period to this one: how many new users, how many came back, and how many were lost.',shape:'WaterfallData',render:waterfall,data:wfData});
card('#g-goal',{id:'o-imp',span:'s5',title:'Impact of a new feature',q:'How did the metrics change after the learning path launch?',shape:'ImpactData',render:impact,data:impactData});
card('#g-goal',{id:'o-exp',span:'s7',title:'A/B test results',q:'Which variant raises the purchase rate, and is it reliable yet?',shape:'ExperimentData',render:experiment,data:expData});

{const secs=document.querySelectorAll('section .grid').length;if(document.getElementById('stats'))document.getElementById('stats').innerHTML=`<span><b>${charts.length}</b> chart</span><span><b>${new Set(Object.values(KIND)).size}</b> display types</span><span><b>${secs}</b> group</span><span><b>6</b> shared controls</span>`}
// ---------- KPI tree canvas ----------
const KT={view:null,sel:'eng',tab:'ctx',asOf:0,q:'',notes:[],mode:null,open:false,moved:false};
const ASOF=[{l:'Dec 15, 2026',d:0},{l:'Nov 30, 2026',d:15},{l:'Oct 31, 2026',d:45}];
const KM={
 rev:{name:'Grow revenue',ev:'Purchase',kind:'sum',base:690000,unit:'VND in 30 days',fmt:v=>nf1.format(v/1e9)+' B',yoy:23.9,chips:['MoM','YoY'],team:'Revenue team',ctx:'The top goal for the quarter. Every metric below was chosen because it moves this one.',def:{event:'Purchase',measure:'total plan value',window:'30 days'}},
 csat:{name:'Learner satisfaction',ev:'Complete Lesson',kind:'mean',base:86,damp:.12,unit:'CSAT score',fmt:v=>nf.format(Math.round(v)),yoy:6.1,chips:['MoM','YoY'],team:'Learning Experience team',ctx:'Average score from a short survey after each lesson. Satisfied learners renew more often.',def:{event:'Survey Answered',measure:'average score',window:'30 days'}},
 eng:{name:'Increase engagement',ev:'Complete Lesson',kind:'mean',base:3.4,damp:.55,unit:'study hours per user per week',fmt:v=>nf1.format(v),yoy:14.2,chips:['WoW','MoM','YoY'],target:{label:'Q1 2027 goal',value:3.8},team:'Learning Product team',ctx:'Actual study time, not counting time the app is open. This is the biggest revenue driver in the current model.',def:{event:'Complete Lesson',measure:'total minutes ÷ active users ÷ 60',window:'7 days, 30-day average'}},
 arpu:{name:'Revenue per user',ev:'Purchase',kind:'mean',base:128000,damp:.5,unit:'VND per paying user',fmt:v=>nf.format(Math.round(v/1000))+'K',yoy:9.8,chips:['MoM','YoY'],team:'Revenue team',ctx:'Revenue divided by paying users in the period. Goes up when users pick annual or team plans.',def:{event:'Purchase',measure:'total value ÷ paying users',window:'30 days'}},
 habit:{name:'Daily study habit',ev:'App Open',kind:'mean',base:27.6,damp:.45,unit:'DAU/MAU',fmt:v=>nf1.format(v)+'%',yoy:3.4,chips:['MoM','YoY'],team:'Growth team',ctx:'Share of monthly users who open the app every day. Shows whether learning has become a habit.',def:{event:'App Open',measure:'DAU ÷ MAU',window:'30 days'}},
 ret30:{name:'30-day retention',ev:'Start Lesson',kind:'mean',base:31.4,damp:.35,unit:'new users still learning',fmt:v=>nf1.format(v)+'%',yoy:7.1,chips:['MoM','YoY'],team:'Growth team',ctx:'Share of sign ups still starting lessons on day 30. Affects both engagement and revenue.',def:{event:'Start Lesson',measure:'day 30 retention',window:'30-day cohort'}},
 subs:{name:'Total paid plans',ev:'Purchase',kind:'level',base:18600,unit:'active plans',fmt:v=>fmtC(v),yoy:31.5,chips:['MoM','YoY'],team:'Revenue team',ctx:'Pro and Team plans still active at the end of the period.',def:{event:'Subscription Active',measure:'plans at period end',window:'days left in period'}}};
const KEXP={
 eng:{run:[['Reminders at the usual study time','Started Dec 2, 2026']],done:[['Study streaks with rewards','Oct 14, 2026 · 22.4K users',4.5,2],['Next lesson suggestions','Sep 28, 2026 · 61K users',-1.5,1],['New onboarding guide','Sep 5, 2026 · 38K users',5.7,3],['Rework the lesson screen','Aug 12, 2026 · 27K users',2.7,2]]},
 arpu:{run:[['In-app upgrade prompts','Started Dec 1, 2026']],done:[['Pricing page: annual plan highlighted','Nov 20, 2026 · 16.4K users',15.7,13.7],['New checkout flow','Sep 18, 2026 · 11.4K users',4.5,2]]},
 rev:{run:[],done:[['Pricing page: annual plan highlighted','Nov 20, 2026 · 16.4K users',15.7,13.7]]},
 csat:{run:[['Voice feedback after speaking lessons','Started Dec 9, 2026']],done:[['Detailed answer explanations','Oct 2, 2026 · 44K users',3.2,1.5]]},
 habit:{run:[['Study reminder widget on the home screen','Started Dec 5, 2026']],done:[['Daily study goal','Sep 21, 2026 · 52K users',6.1,2.4]]},
 ret30:{run:[],done:[['7-day welcome email','Aug 30, 2026 · 35K users',2.2,1.8],['Skip the placement test','Jul 12, 2026 · 29K users',-2.8,1.9]]},
 subs:{run:[['14-day free trial','Started Nov 20, 2026']],done:[]}};
const KPOS={rev:[575,40],csat:[150,400],eng:[710,400],arpu:[1000,400],habit:[636,810],ret30:[926,810],subs:[1216,810]};
const KW=262,KWW=1500,KWH=1110;const kH=id=>KM[id].target?292:244;
const KEDGES=[['csat','rev',2],['eng','rev',2],['arpu','rev',3],['habit','eng',3],['ret30','eng',2],['ret30','arpu',1],['subs','arpu',1],['s1','csat',0],['s2','csat',0]];
const KSTRAT=[{id:'s1',x:40,y:810,w:270,title:'Refresh the first-run journey',body:'Redesign the first 7 days so new users finish their first lesson in the first session.',links:[['View impact','#card-o-imp']]},
 {id:'s2',x:338,y:810,w:270,title:'Mobile first',body:'Key initiatives:',list:['Rework the main learning flow','Separate layout for phones','Personalized home screen','Speed up common flows'],links:[['View experiment','#card-o-exp']]}];
const KLVL=[['Level 1 · Goal',24,96],['Level 2 · Drivers',24,356],['Q1 2027 strategy and input metrics',24,766]];
const STR=['','Weak','Medium','Strong'];
const IC={target:'<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="7.2"/><circle cx="9" cy="9" r="3.8"/><circle cx="9" cy="9" r=".9" fill="currentColor"/></svg>',
 flag:'<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 16V2.5M4 3h9l-2 3.2L13 9.5H4"/></svg>',
 note:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.5 2.5h11v7l-4 4h-7z"/><path d="M9.5 13.5v-4h4"/></svg>',
 bulb:'<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 16h6M9 19h4M11 3a5.5 5.5 0 0 0-3.2 10c.5.4.7.9.7 1.5V15h5v-.5c0-.6.2-1.1.7-1.5A5.5 5.5 0 0 0 11 3z"/></svg>'};
function kMetric(id){const m=KM[id],asOf=ASOF[KT.asOf],end=N-1-asOf.d;const t=total(m.ev),f=factorExcept(null);const ref=sum(t.slice(N-30))/30;const r=rng(hash('kt'+id));
 const daily=t.map((v,i)=>{const x=v/ref;if(m.kind==='sum')return v*f*m.base;if(m.kind==='level')return m.base*f*(1-.0011*(N-1-i))*(1+(x-1)*.04);return m.base*(1+m.damp*(x-1))*(1+(r()-.5)*.03)});
 const cur=daily.slice(end-29,end+1),prev=daily.slice(end-59,end-29),wk=daily.slice(end-6,end+1),pwk=daily.slice(end-13,end-6);
 const agg=a=>m.kind==='sum'?sum(a):m.kind==='level'?a[a.length-1]:sum(a)/a.length;
 const value=agg(cur),previous=agg(prev);const pc=(a,b)=>(a-b)/b*100;
 return {id,name:m.name,unit:m.unit,value,previous,changes:{WoW:pc(agg(wk),agg(pwk)),MoM:pc(value,previous),YoY:m.yoy-asOf.d*.05},target:m.target||null,series:cur,previousSeries:prev}}
function kpiTreeData(){return {asOf:ASOF[KT.asOf].l,metrics:Object.keys(KM).map(kMetric),links:KEDGES.map(([from,to,s])=>({from,to,strength:STR[s]||'Linear'})),strategies:KSTRAT.map(s=>({id:s.id,title:s.title})),notes:['n1',...KT.notes.map((_,i)=>'n'+(i+2))]}}
function kSpark(a,b){const all=[...a,...b],mx=Math.max(...all),mn=Math.min(...all),W=226,H=46;const p=arr=>arr.map((v,i)=>(i?'L':'M')+(i*W/(arr.length-1)).toFixed(1)+','+(H-4-(v-mn)/(mx-mn||1)*(H-8)).toFixed(1)).join('');
 return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:46px;display:block;margin:8px 0 10px" aria-hidden="true"><path d="${p(b)}" fill="none" stroke="var(--neutral)" stroke-width="1.5" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><path d="${p(a)}" fill="none" style="stroke:var(--s1)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}
const kChg=v=>`<b class="${v>=0?'up':'down'}">${v>=0?'▲':'▼'} ${fmtP(Math.abs(v))}</b>`;
function kCard(d,rel){const m=KM[d.id],[x,y]=KPOS[d.id];const tg=d.target?(()=>{const p=d.value/d.target.value*100,ok=p>=88;return `<div class="kt"><div class="ktl"><span>${esc(d.target.label)}: ${m.fmt(d.target.value)}</span><span class="${ok?'up':'down'}">${ok?'● On track':'▲ Needs to speed up'}</span></div><div class="ktb"><i style="width:${Math.min(100,p).toFixed(1)}%"></i></div></div>`})():'';
 return `<div class="kc${KT.sel===d.id?' sel':''}" data-k="${d.id}" tabindex="0" role="button" aria-pressed="${KT.sel===d.id}" style="left:${x}px;top:${y}px;width:${KW}px;height:${kH(d.id)}px"><div class="kh">${IC.target}<span>${esc(d.name)}</span></div><div class="kv">${m.fmt(d.value)}</div><div class="ku">${esc(d.unit)}</div>${kSpark(d.series,d.previousSeries)}<div class="kchips" style="grid-template-columns:repeat(${m.chips.length},minmax(0,1fr))">${m.chips.map(k=>`<div><span>${k}</span>${kChg(d.changes[k])}</div>`).join('')}</div>${tg}${rel||''}</div>`}
function kNode(id){if(KPOS[id]){const [x,y]=KPOS[id];return {x,y,w:KW,h:kH(id)}}const s=KSTRAT.find(q=>q.id===id);return {x:s.x,y:s.y,w:s.w,h:0}}
const ktNarrow=()=>matchMedia('(max-width:1023px)').matches;
function kRel(id){const up=KEDGES.filter(e=>e[0]===id).map(e=>`${esc(KM[e[1]].name)} <span class="krs">${STR[e[2]]}</span>`);return up.length?`<div class="krel">Moves: ${up.join(', ')}</div>`:''}
function kStrat(s,abs){return `<div class="ks"${abs?` style="left:${s.x}px;top:${s.y}px;width:${s.w}px"`:''}><h5>${IC.flag}${esc(s.title)}</h5><div>${esc(s.body)}</div>${s.list?`<ol>${s.list.map(i=>`<li>${esc(i)}</li>`).join('')}</ol>`:''}<div class="kl">${s.links.map(([t,h])=>`<a href="${h}">${esc(t)}</a>`).join(' · ')}</div>${abs?'':'<div class="krel">Moves: Learner satisfaction</div>'}</div>`}
const kNote1=abs=>`<div class="kn"${abs?' style="left:436px;top:420px;width:250px"':''}><div class="kn-h">${IC.note}Notes</div><div>Satisfaction most likely went up thanks to the learning path launch on Dec 1. <a href="#card-o-imp">View analysis</a></div><div class="kn-f">Team note · Dec 14, 2026</div></div>`;
const kNotes=abs=>KT.notes.map((n,i)=>`<div class="kn"${abs?` style="left:${n.x}px;top:${n.y}px;width:230px"`:''}><div class="kn-h">${IC.note}New note</div><div contenteditable="true" data-n="${i}" aria-label="Note text">${esc(n.text)}</div><div class="kn-f">Saved for this view only</div></div>`).join('');
function kpiTree(c,d){const byId=Object.fromEntries(d.metrics.map(m=>[m.id,m]));
 const W=c.plot.clientWidth||900;const mode=KT.mode||(W<600?'list':'canvas');const touch=matchMedia('(hover:none)').matches;
 const tools=`<button class="ctl" data-asof aria-haspopup="true"><span class="k">As of</span><b>${esc(d.asOf)}</b> ▾</button><button class="ctl" data-kf>+ Filters</button><button class="ctl" data-kn>+ Notes</button><div class="seg kmode" role="group" aria-label="View"><button data-m="canvas" aria-pressed="${mode==='canvas'}">Canvas</button><button data-m="list" aria-pressed="${mode==='list'}">List</button></div>`;
 let body;
 if(mode==='list'){const lv=[['Level 1 · Goal',['rev']],['Level 2 · Drivers',['csat','eng','arpu']],['Input metrics',['habit','ret30','subs']]];
  body=`<div class="klist"><div class="kctl static">${tools}</div>${lv.map(([t,ids],li)=>`<div class="klvl static">${esc(t)}</div><div class="kgrid">${ids.map(id=>kCard(byId[id],kRel(id))).join('')}${li===1?kNote1(false)+kNotes(false):''}</div>`).join('')}<div class="klvl static">Q1 2027 strategy</div><div class="kgrid">${KSTRAT.map(s=>kStrat(s,false)).join('')}</div></div>`}
 else{let svg='',chips='';const arrows=new Set();
  KEDGES.forEach(([a,b,s])=>{const A=kNode(a),B=kNode(b);const x0=A.x+A.w/2,y0=A.y,x1=B.x+B.w/2,y1=B.y+B.h+8;const c1=y0-80,c2=y1+80;
   const col=s>=2?'var(--s1)':'var(--neutral)';svg+=`<path d="M${x0},${y0}C${x0},${c1} ${x1},${c2} ${x1},${y1}" fill="none" style="stroke:${col}" stroke-width="${s===3?2.2:1.7}" stroke-dasharray="6 5" stroke-opacity="${s===2?.75:1}"/>`;arrows.add(b);
   if(s){const mx=(x0+3*x0+3*x1+x1)/8,my=(y0+3*c1+3*c2+y1)/8;chips+=`<span class="kchip" style="left:${mx}px;top:${my}px" title="Link strength: ${STR[s]}"><span class="bars">${[1,2,3].map(i=>`<i class="${i<=s?'on':''}" style="height:${4+i*3}px"></i>`).join('')}</span>${STR[s]}</span>`}});
  arrows.forEach(b=>{const B=kNode(b),x=B.x+B.w/2,y=B.y+B.h;svg+=`<path d="M${x-6},${y+10}L${x},${y+2}L${x+6},${y+10}Z" style="fill:var(--neutral)"/>`});
  const lv=KLVL.map(([t,x,y])=>`<div class="klvl" style="left:${x}px;top:${y}px">${esc(t)}</div>`).join('');
  body=`<div class="kv-port" aria-label="KPI tree, drag to move"><div class="kworld" style="width:${KWW}px;height:${KWH}px">${lv}<svg viewBox="0 0 ${KWW} ${KWH}" style="position:absolute;inset:0;width:${KWW}px;height:${KWH}px;overflow:visible" aria-hidden="true">${svg}</svg>${chips}${KSTRAT.map(s=>kStrat(s,true)).join('')}${kNote1(true)}${kNotes(true)}${d.metrics.map(m=>kCard(m,'')).join('')}</div>
 <div class="kctl">${tools}</div>
 <div class="kzoom"><button data-z="1.2" aria-label="Zoom in">+</button><button data-z="0.833" aria-label="Zoom out">−</button><button data-z="fit" aria-label="View the whole tree" title="View the whole tree" style="font-size:14px">⤢</button></div>
 <div class="khint${KT.hinted?' gone':''}">${touch?'Drag with one finger to move · Pinch to zoom · Tap a card for details':'Drag the background to move · Ctrl and scroll to zoom · Press a card for details'}</div></div>`}
 c.plot.innerHTML=`<div class="kt-wrap ${mode}${KT.open?' open':''}">${body}<aside class="kp" aria-label="Metric details"></aside></div>`;
 const wrap=c.plot.querySelector('.kt-wrap'),panel=c.plot.querySelector('.kp');
 if(mode==='canvas'){const port=c.plot.querySelector('.kv-port'),world=c.plot.querySelector('.kworld');
  const apply=()=>{world.style.transform=`translate(${KT.view.tx}px,${KT.view.ty}px) scale(${KT.view.k})`};
  const fit=all=>{const W=port.clientWidth||900,H=port.clientHeight||640;const top=(c.plot.querySelector('.kctl')?.offsetHeight||48)+22;const k=all?Math.max(.3,Math.min(1,W/KWW,(H-top)/KWH)):ktNarrow()?Math.max(.7,Math.min(1,W/KWW)):Math.max(.5,Math.min(1,W/KWW,(H-top)/KWH));return {k,tx:all||W>=KWW*k?(W-KWW*k)/2:W/2-(KPOS.eng[0]+KW/2-60)*k,ty:Math.max(top,(H-KWH*k)/2)}};
  if(!KT.view||KT.viewW!==port.clientWidth){if(!KT.moved)KT.view=fit(false);KT.viewW=port.clientWidth}apply();
  const zoomTo=(k,cx,cy)=>{const v=KT.view;k=Math.max(.3,Math.min(1.8,k));cx??=port.clientWidth/2;cy??=port.clientHeight/2;v.tx=cx-(cx-v.tx)*k/v.k;v.ty=cy-(cy-v.ty)*k/v.k;v.k=k;KT.moved=true;apply()};
  c.plot.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{if(b.dataset.z==='fit'){KT.view=fit(true);KT.moved=true;apply()}else zoomTo(KT.view.k*+b.dataset.z)});
  port.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=port.getBoundingClientRect();zoomTo(KT.view.k*(e.deltaY<0?1.1:.91),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  const pts=new Map();let drag=null,pinch=null;
  const two=()=>{const [a,b]=[...pts.values()];const r=port.getBoundingClientRect();return {dist:Math.hypot(a.x-b.x,a.y-b.y),cx:(a.x+b.x)/2-r.left,cy:(a.y+b.y)/2-r.top}};
  port.onpointerdown=e=>{if(!KT.hinted){KT.hinted=true;c.plot.querySelector('.khint')?.classList.add('gone')}if(e.target.closest('.kctl,.kzoom,a,button,[contenteditable]'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pts.size===2){const t=two();pinch={d:t.dist,k:KT.view.k};drag=null;port.setPointerCapture?.(e.pointerId);return}
   if(e.target.closest('.kc,.ks,.kn'))return;drag={x:e.clientX,y:e.clientY,tx:KT.view.tx,ty:KT.view.ty};port.setPointerCapture?.(e.pointerId);port.classList.add('drag')};
  port.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinch&&pts.size===2){const t=two();zoomTo(pinch.k*t.dist/pinch.d,t.cx,t.cy);return}
   if(!drag)return;KT.view.tx=drag.tx+e.clientX-drag.x;KT.view.ty=drag.ty+e.clientY-drag.y;KT.moved=true;apply()};
  port.onpointerup=port.onpointercancel=e=>{pts.delete(e?.pointerId);if(pts.size<2)pinch=null;if(!pts.size){drag=null;port.classList.remove('drag')}}}
 const setOpen=o=>{KT.open=o;wrap.classList.toggle('open',o);ktSheet(o&&ktNarrow())};
 const select=id=>{KT.sel=id;c.plot.querySelectorAll('.kc').forEach(k=>{const on=k.dataset.k===id;k.classList.toggle('sel',on);k.setAttribute('aria-pressed',on)});kPanel(panel,byId[id],()=>setOpen(false));if(ktNarrow())setOpen(true)};
 c.plot.querySelectorAll('.kc').forEach(k=>{k.onclick=()=>select(k.dataset.k);k.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(k.dataset.k)}}});
 c.plot.querySelector('[data-asof]').onclick=e=>{const b=e.currentTarget;openPop(b,`<div class="grp">Data as of</div>`+ASOF.map((a,i)=>`<button class="it${i===KT.asOf?' on':''}" data-a="${i}"><span class="ck">${i===KT.asOf?'✓':''}</span>${esc(a.l)}</button>`).join(''));pop.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{KT.asOf=+x.dataset.a;closePop();draw(c)})};
 c.plot.querySelector('[data-kf]').onclick=e=>($('#c-addf')||{onclick(){}}).onclick({currentTarget:e.currentTarget});
 c.plot.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{KT.mode=b.dataset.m;draw(c)});
 c.plot.querySelector('[data-kn]').onclick=()=>{const v=KT.view||{k:1,tx:0,ty:0},port=c.plot.querySelector('.kv-port');const pw=port?port.clientWidth:600,ph=port?port.clientHeight:400;KT.notes.push({x:Math.round((pw/2-v.tx)/v.k-115),y:Math.round((ph/2-v.ty)/v.k-50),text:'Write a note here'});draw(c);const el=c.plot.querySelector(`[data-n="${KT.notes.length-1}"]`);if(el){el.focus();document.getSelection().selectAllChildren(el)}};
 c.plot.querySelectorAll('[data-n]').forEach(el=>el.oninput=()=>{KT.notes[+el.dataset.n].text=el.textContent});
 KT.close=()=>setOpen(false);
 kPanel(panel,byId[KT.sel],()=>setOpen(false))}
function ktSheet(on){document.body.classList.toggle('lock',on);if($('#scrim'))$('#scrim').hidden=!(on||document.querySelector('.bar.open,nav.sections.open'))}
function kPanel(el,d,onClose){const m=KM[d.id],ex=KEXP[d.id]||{run:[],done:[]};
 const parents=KEDGES.filter(e=>e[0]===d.id).map(e=>`${KM[e[1]].name} (${STR[e[2]].toLowerCase()})`),kids=KEDGES.filter(e=>e[1]===d.id).map(e=>KM[e[0]]?`${KM[e[0]].name} (${STR[e[2]].toLowerCase()})`:KSTRAT.find(s=>s.id===e[0]).title+' (strategy)');
 const tabs=[['ctx','Context'],['exp','Experiments'],['qry','Query']];
 const expList=()=>{const q=KT.q.trim().toLowerCase(),f=a=>a.filter(x=>x[0].toLowerCase().includes(q));const run=f(ex.run),done=f(ex.done);
  return `<div class="kp-sec">Running</div>${run.length?run.map(([n,s])=>`<div class="kx"><div>${esc(n)}<small>${esc(s)}</small></div><span class="lift tbd">No result yet</span></div>`).join(''):'<div class="kx"><small>No experiments</small></div>'}
  <div class="kp-sec">Finished, statistically significant</div>${done.length?done.map(([n,s,l,ci])=>`<div class="kx"><div>${esc(n)}<small>${esc(s)}</small></div><span class="lift ${l>=0?'up':'down'}">${l>=0?'▲':'▼'} ${fmtP(Math.abs(l))} ±${nf1.format(ci)}</span></div>`).join(''):'<div class="kx"><small>No experiments</small></div>'}`};
 const body=KT.tab==='ctx'?`<p style="margin:0">${esc(m.ctx)}</p><div class="kp-sec">Owning team</div><div>${esc(m.team)}</div>${parents.length?`<div class="kp-sec">Affects</div><div>${parents.map(esc).join('<br>')}</div>`:''}${kids.length?`<div class="kp-sec">Influenced by</div><div>${kids.map(esc).join('<br>')}</div>`:''}<div class="kp-sec">Change</div><div class="kchips" style="grid-template-columns:repeat(3,minmax(0,1fr))">${['WoW','MoM','YoY'].map(k=>`<div><span>${k}</span>${kChg(d.changes[k])}</div>`).join('')}</div><small style="color:var(--ink2)">YoY is a fixed sample number because the sample data only covers 6 months.</small>`
  :KT.tab==='exp'?`<input type="search" class="kp-q" placeholder="Find an experiment" aria-label="Find an experiment" value="${esc(KT.q)}"><div class="kp-list">${expList()}</div>`
  :`<p style="margin:0">How this metric is calculated, in the shape the skill takes:</p><pre style="margin:0;background:var(--panel2);padding:10px;border-radius:8px;font-size:12.5px;white-space:pre-wrap">${esc(JSON.stringify({metric:d.id,...m.def,filters:st.filters,asOf:ASOF[KT.asOf].l},null,2))}</pre>`;
 el.innerHTML=`<div class="kp-grab" aria-hidden="true"></div><div class="kp-head"><button class="kp-x" aria-label="Close details">✕</button><span class="kp-ic">${IC.bulb}</span><h4>${esc(d.name)}</h4><div class="kp-v">${m.fmt(d.value)} <span>${esc(d.unit)}</span></div><p>One place for everything known about this metric: context, experiments and how it is calculated.</p></div><div class="kp-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${KT.tab===k}" data-tab="${k}">${l}</button>`).join('')}</div><div class="kp-body">${body}</div>`;
 el.querySelector('.kp-x').onclick=()=>onClose&&onClose();
 el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{KT.tab=b.dataset.tab;kPanel(el,d,onClose);el.querySelector(`[data-tab="${KT.tab}"]`).focus()});
 const q=el.querySelector('.kp-q');if(q)q.oninput=()=>{KT.q=q.value;el.querySelector('.kp-list').innerHTML=expList()}}
// ---------- insights (metric-insights skill) ----------
const INS_SAMPLE=/*insights-sample*/{"checked":5,"findings":[{"kind":"anomaly","severity":"high","metric":"Study hours","source":"Study hours metric tree","start":"2026-11-21","end":"2026-11-21","days":1,"value":2398.96,"expected":1741.51,"change":0.3775,"z":18.2,"title":"Study hours up 38% on Nov 21","detail":"Expected about 1,742, actual 2,399. The normal range comes from the same weekday in the 4 weeks before. Most of it comes from Minutes per lesson (+35%), which explains 98% of the move.","path":[{"id":"hrs","name":"Study hours","change":0.3775},{"id":"mins","name":"Minutes per lesson","change":0.3529,"share":0.98}],"metricId":"hrs","driver":"mins"},{"kind":"funnel","severity":"high","metric":"Sign up to purchase","source":"Sign up to purchase","step":"Start Checkout","change":-0.3054,"value":0.2501,"previous":0.36,"title":"Conversion from Complete Lesson to Start Checkout down 31%","detail":"25% of people moved on, against 36% in the previous period. Overall conversion down 29%.","path":[{"name":"Complete Lesson","change":null},{"name":"Start Checkout","change":-0.3054}]},{"kind":"anomaly","severity":"high","metric":"Study hours","source":"Study hours metric tree","start":"2026-12-07","end":"2026-12-13","days":7,"value":1704.2871,"expected":2099.5679,"change":-0.1883,"z":-6.5,"title":"Study hours down 19% from Dec 7 to Dec 13","detail":"Expected about 2,100, actual 1,704. The normal range comes from the same weekday in the 4 weeks before. Most of it comes from Returning learners (−23%), which explains 99% of the move.","path":[{"id":"hrs","name":"Study hours","change":-0.1883},{"id":"dau","name":"Active learners","change":-0.1832,"share":0.993},{"id":"ret","name":"Returning learners","change":-0.2328,"share":1.003}],"metricId":"hrs","driver":"ret"},{"kind":"anomaly","severity":"high","metric":"30-day retention","source":"Company KPI tree","start":23,"end":29,"days":7,"value":26.3214,"expected":31.0,"change":-0.1509,"z":-20.6,"title":"30-day retention down 15% in the last 7 days","detail":"Expected about 31, actual 26.3. The normal range comes from the same weekday in the 4 weeks before.","path":[],"metricId":"ret30"},{"kind":"anomaly","severity":"high","metric":"Increase engagement","source":"Company KPI tree","start":23,"end":26,"days":4,"value":3.0461,"expected":3.3094,"change":-0.0796,"z":-9.5,"title":"Increase engagement down 8% 3 to 6 days ago","detail":"Expected about 3.31, actual 3.05. The normal range comes from the same weekday in the 4 weeks before. The most likely driver in the KPI tree is 30-day retention (−15%, medium link). Links are not formulas, so check it.","path":[{"id":"eng","name":"Increase engagement","change":-0.0796},{"id":"ret30","name":"30-day retention","change":-0.1513,"strength":"Medium"}],"metricId":"eng","driver":"ret30"},{"kind":"anomaly","severity":"medium","metric":"Study hours","source":"Study hours metric tree","start":"2026-11-28","end":"2026-11-28","days":1,"value":1586.53,"expected":1790.87,"change":-0.1141,"z":-5.7,"title":"Study hours down 11% on Nov 28","detail":"Expected about 1,791, actual 1,587. The normal range comes from the same weekday in the 4 weeks before. Most of it comes from Activation rate (−55%), which explains 63% of the move. Lessons per learner adds 26%.","path":[{"id":"hrs","name":"Study hours","change":-0.1141},{"id":"dau","name":"Active learners","change":-0.0835,"share":0.724},{"id":"newu","name":"New active learners","change":-0.5501,"share":0.874},{"id":"actr","name":"Activation rate","change":-0.553,"share":1.003}],"metricId":"hrs","driver":"actr"},{"kind":"segment","severity":"medium","metric":"Plan purchases","source":"Plan purchases by platform","segment":"Android","change":-0.0907,"value":9820,"previous":10800,"share":1.122,"title":"Plan purchases down 9.1%, mostly from Android","detail":"Android is down 27% and explains 100% of the change.","path":[{"name":"Plan purchases","change":-0.0907},{"name":"Android","change":-0.2683,"share":1.122}]},{"kind":"change","severity":"low","metric":"Increase engagement","metricId":"eng","source":"Company KPI tree","change":-0.0747,"title":"Increase engagement down 7.5% against the previous period","detail":"3.06 now, 3.3 before. The most likely driver in the KPI tree is 30-day retention (−15%, medium link). Links are not formulas, so check it.","path":[{"id":"eng","name":"Increase engagement","change":-0.0747},{"id":"ret30","name":"30-day retention","change":-0.1513,"strength":"Medium"}],"value":3.0577,"previous":3.3044,"driver":"ret30"}],"empty":"Nothing moved far enough to report."}/*end-insights-sample*/;
function insightsData(){return JSON.parse(JSON.stringify(INS_SAMPLE))}
const INS_SEV={high:'High',medium:'Medium',low:'Low'},INS_KIND={anomaly:'Unusual days',change:'Period change',funnel:'Funnel step',segment:'By segment'};
const insPct=v=>{const a=Math.abs(v*100);return (v>0?'+':v<0?'−':'')+nf.format(a>=10?Math.round(a):Math.round(a*10)/10)+'%'};
function insights(c,d){const f=(d&&d.findings)||[];
 if(!f.length){c.plot.innerHTML=`<p class="q">${esc((d&&d.empty)||'Nothing moved far enough to report.')}</p>`;return}
 const hi=f.filter(x=>x.severity==='high').length;
 c.plot.innerHTML=`<p class="ins-sum">${nf.format(f.length)} findings, ${nf.format(hi)} high.</p><ol class="ins">${f.map(x=>`<li class="ins-i sev-${esc(x.severity||'low')}"><div class="ins-m"><span class="ins-sev">${INS_SEV[x.severity]||''}</span>${INS_KIND[x.kind]?`<span>${INS_KIND[x.kind]}</span>`:''}${x.source&&x.source!==x.metric?`<span>${esc(x.source)}</span>`:''}</div><h4>${esc(x.title)}</h4>${x.detail?`<p>${esc(x.detail)}</p>`:''}${x.path&&x.path.length>1?`<div class="ins-path" role="list" aria-label="Path to the cause">${x.path.map(p=>`<span class="ins-step" role="listitem">${esc(p.name)}${p.change!=null?` <b class="${p.change>=0?'up':'down'}">${insPct(p.change)}</b>`:''}</span>`).join('<span class="ins-arr" aria-hidden="true">›</span>')}</div>`:''}</li>`).join('')}</ol>`}
// ---------- advanced charts ----------
const LAST=N-1;const sd=a=>{const m=sum(a)/a.length;return Math.sqrt(sum(a.map(x=>(x-m)**2))/a.length)};
function svgWrap(c,W,H,g){return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`}
function bindTips(c,sel,fn){c.plot.querySelectorAll(sel).forEach(el=>{el.onpointermove=e=>showTip(e,fn(el));el.onpointerleave=hideTip})}
// 1. anomaly band
function anomData(){const f=factorExcept(null),t=total(st.event).map(v=>v*f);const a=N-90;const vals=t.slice(a).map((v,i)=>a+i===LAST-37?v*.58:a+i===LAST-61?v*1.38:v);
 const full=t.map((v,i)=>i>=a?vals[i-a]:v);const exp=[],lo=[],hi=[];
 for(let i=a;i<N;i++){const p=[1,2,3,4].map(k=>full[i-7*k]);const m=sum(p)/4;const s=Math.max(sd(p),m*.045);exp.push(m);lo.push(m-2.2*s);hi.push(m+2.2*s)}
 const anomalies=vals.map((v,i)=>v<lo[i]?{i,kind:'low'}:v>hi[i]?{i,kind:'high'}:null).filter(Boolean);
 return {event:st.event,dates:DAYS.slice(a),values:vals,expected:exp,lower:lo,upper:hi,anomalies}}
function anomaly(c,d){const W=c.plot.clientWidth,H=c.h||250;const n=d.values.length;const top=nice(Math.max(...d.upper,...d.values)*1.04);const T=top[top.length-1];
 const x=i=>PAD.l+i*(W-PAD.l-PAD.r)/(n-1),y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-Math.max(0,v)/T);let g=yAxis(top,y,W,fmtC);
 g+=`<path d="M${d.upper.map((v,i)=>x(i)+','+y(v)).join('L')}L${d.lower.map((v,i)=>x(i)+','+y(v)).reverse().join('L')}Z" style="fill:var(--s1)" fill-opacity=".13"/>`;
 g+=`<path d="M${d.expected.map((v,i)=>x(i)+','+y(v)).join('L')}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
 g+=`<path d="M${d.values.map((v,i)=>x(i)+','+y(v)).join('L')}" fill="none" style="stroke:var(--s1)" stroke-width="2" stroke-linejoin="round"/>`;
 g+=xLabels(d.dates,x,W,H);
 const big=[...d.anomalies].sort((a,b)=>Math.abs(d.values[b.i]-d.expected[b.i])-Math.abs(d.values[a.i]-d.expected[a.i]))[0];
 g+=d.anomalies.map(a=>`<circle data-i="${a.i}" cx="${x(a.i)}" cy="${y(d.values[a.i])}" r="5.5" style="fill:var(--s8)" stroke="var(--panel)" stroke-width="2"/>`).join('');
 if(big){const p=(d.values[big.i]-d.expected[big.i])/d.expected[big.i]*100;const right=x(big.i)<W*.6;g+=`<text x="${x(big.i)+(right?10:-10)}" y="${y(d.values[big.i])+(big.kind==='low'?16:-10)}" text-anchor="${right?'start':'end'}" class="halo" style="fill:var(--ink);font-weight:600">${fmtD(d.dates[big.i])}: ${p>0?'+':'−'}${nf.format(Math.round(Math.abs(p)))}% vs expected</text>`}

 g+=`<rect class="hov" x="${PAD.l}" y="${PAD.t}" width="${W-PAD.l-PAD.r}" height="${H-PAD.t-PAD.b}" fill="transparent"/>`;
 miniLegend(c,[[S(0),'Actual'],['color-mix(in srgb,var(--s1) 25%,transparent)','Normal range'],[S(7),'Anomalies']]);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">${d.anomalies.length} days fell outside the normal range in 90 days. The range comes from the same weekday in the previous 4 weeks.</p>`;
 const r=c.plot.querySelector('.hov');r.onpointermove=e=>{const b=r.getBoundingClientRect();const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-b.left)/b.width*(n-1))));const an=d.anomalies.find(a=>a.i===i);
  showTip(e,`<div class="h">${fmtDL(d.dates[i])}${an?' · unusual':''}</div>`+tRow(S(an?7:0),fmtN(d.values[i]),'actual')+tRow('var(--ink2)',fmtN(d.expected[i]),'expected',true)+`<div class="h">Normal: ${fmtC(d.lower[i])} to ${fmtC(d.upper[i])}</div>`)};r.onpointerleave=hideTip}
// 2. forecast
function fcData(){const f=factorExcept(null),t=total(st.event).map(v=>v*f);const wk=[];for(let e=N;e-7>=N-112;e-=7)wk.unshift(sum(t.slice(e-7,e)));
 const dates=[...Array(16)].map((_,i)=>{const d=new Date(DAYS[N-112+i*7]);return d});const m=12,xs=wk.slice(-m),xm=(m-1)/2,ym=sum(xs)/m;let num=0,den=0;xs.forEach((v,i)=>{num+=(i-xm)*(v-ym);den+=(i-xm)**2});const b=num/den,a0=ym-b*xm;
 const res=sd(xs.map((v,i)=>v-(a0+b*i)));const fc=[...Array(8)].map((_,h)=>{const v=a0+b*(m+h);const s=res*Math.sqrt(1+(h+1)/3);return {date:new Date(dates[15].getTime()+(h+1)*7*864e5),value:v,lo80:v-1.28*s,hi80:v+1.28*s,lo95:v-1.96*s,hi95:v+1.96*s}});
 const target=Math.round(wk[15]*1.06/100)*100;const hitAt=fc.findIndex(p=>p.value>=target);return {event:st.event,history:wk.map((v,i)=>({date:dates[i],value:v})),forecast:fc,target,hitWeek:hitAt<0?null:fc[hitAt].date}}
function forecast(c,d){const W=c.plot.clientWidth,H=c.h||250;const all=[...d.history,...d.forecast];const n=all.length;const top=nice(Math.max(d.target,...d.forecast.map(p=>p.hi95),...d.history.map(p=>p.value))*1.05);const T=top[top.length-1];const lo=Math.min(...d.history.map(p=>p.value),...d.forecast.map(p=>p.lo95))*.9;const t0=Math.floor(lo/(top[1]||1))*(top[1]||1);const ticks=top.filter(v=>v>=t0);
 const x=i=>PAD.l+i*(W-PAD.l-PAD.r)/(n-1),y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-(v-ticks[0])/(T-ticks[0]));let g=yAxis(ticks,y,W,fmtC);const h0=d.history.length-1;
 const band=(lk,hk,op)=>`<path d="M${x(h0)},${y(d.history[h0].value)}L${d.forecast.map((p,i)=>x(h0+1+i)+','+y(p[hk])).join('L')}L${d.forecast.map((p,i)=>x(h0+1+i)+','+y(p[lk])).reverse().join('L')}Z" style="fill:var(--s1)" fill-opacity="${op}"/>`;
 g+=band('lo95','hi95',.1)+band('lo80','hi80',.18);
 g+=`<line x1="${x(h0)}" x2="${x(h0)}" y1="${PAD.t}" y2="${H-PAD.b}" stroke="var(--line)"/><text x="${x(h0)+6}" y="${PAD.t+12}">Forecast →</text>`;
 g+=`<line x1="${PAD.l}" x2="${W-PAD.r}" y1="${y(d.target)}" y2="${y(d.target)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${PAD.l+4}" y="${y(d.target)-6}" class="halo" style="fill:var(--ink);font-weight:600">Goal ${fmtC(d.target)}/week</text>`;
 g+=`<path d="M${d.history.map((p,i)=>x(i)+','+y(p.value)).join('L')}" fill="none" style="stroke:var(--s1)" stroke-width="2"/><path d="M${x(h0)},${y(d.history[h0].value)}L${d.forecast.map((p,i)=>x(h0+1+i)+','+y(p.value)).join('L')}" fill="none" style="stroke:var(--s1)" stroke-width="2" stroke-dasharray="5 4"/>`;
 g+=xLabels(all.map(p=>p.date),x,W,H);
 const hi=d.hitWeek?d.forecast.findIndex(p=>+p.date===+d.hitWeek):-1;if(hi>=0){const i=hi;g+=`<circle cx="${x(h0+1+i)}" cy="${y(d.forecast[i].value)}" r="5" style="fill:var(--panel);stroke:var(--s1)" stroke-width="2.5"/>`}
 g+=`<rect class="hov" x="${PAD.l}" y="${PAD.t}" width="${W-PAD.l-PAD.r}" height="${H-PAD.t-PAD.b}" fill="transparent"/>`;
 miniLegend(c,[[S(0),'Actual and forecast'],['color-mix(in srgb,var(--s1) 30%,transparent)','About 80%'],['color-mix(in srgb,var(--s1) 12%,transparent)','About 95%']]);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">${d.hitWeek?`Based on the trend of the last 12 weeks, ${esc(d.event)} reaches the goal in week ${fmtDL(d.hitWeek)}.`:`Based on the trend of the last 12 weeks, ${esc(d.event)} will not reach the goal in the next 8 weeks.`}</p>`;
 const r=c.plot.querySelector('.hov');r.onpointermove=e=>{const b=r.getBoundingClientRect();const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-b.left)/b.width*(n-1))));const p=all[i];const fcp=i>h0;
  showTip(e,`<div class="h">Week of ${fmtDL(p.date)}${fcp?' · forecast':''}</div>`+tRow(S(0),fmtN(p.value),fcp?'forecast':'actual',fcp)+(fcp?`<div class="h">80%: ${fmtC(p.lo80)} to ${fmtC(p.hi80)}</div>`:''))};r.onpointerleave=hideTip}
// 3. calendar heatmap
function calData(){const f=factorExcept(null),t=total(st.event);let s=Math.max(0,N-7*26);while(DAYS[s].getDay()!==1)s++;return {event:st.event,days:DAYS.slice(s).map((d,i)=>({date:d,value:t[s+i]*f}))}}
function calendar(c,d){const W=c.plot.clientWidth;const weeks=Math.ceil(d.days.length/7);const lw=28;const cell=Math.max(8,Math.min(18,Math.floor((W-lw)/weeks)-3));const gap=cell>=12?3:2;const H=20+7*(cell+gap)+4;
 const vs=d.days.map(p=>p.value),mn=Math.min(...vs),mx=Math.max(...vs);let g='';const DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 [0,2,4,6].forEach(r=>g+=`<text x="0" y="${20+r*(cell+gap)+cell-2}" style="font-size:11px">${DN[r]}</text>`);let lastM=-1,lastX=-99;
 d.days.forEach((p,i)=>{const w=Math.floor(i/7),r=i%7;const cx=lw+w*(cell+gap),cy=20+r*(cell+gap);const col=seq((p.value-mn)/(mx-mn||1)*.9+.08);
  if(r===0&&p.date.getMonth()!==lastM&&w<weeks-1&&cx-lastX>=32){lastM=p.date.getMonth();lastX=cx;g+=`<text x="${cx}" y="12" style="font-size:11px">${MON[lastM]}</text>`}
  g+=`<rect data-i="${i}" x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="${cell>=12?3:2}" style="fill:${col.bg}"/>`});
 const best=d.days.reduce((a,b)=>b.value>a.value?b:a);
 c.leg.hidden=false;c.leg.innerHTML=`<span class="q" style="display:flex;align-items:center;gap:6px;font-size:13px">Low ${[.08,.3,.5,.7,.98].map(t=>`<span style="width:12px;height:12px;border-radius:3px;background:${seq(t).bg};display:inline-block"></span>`).join('')} High</span>`;
 c.plot.innerHTML=`<div class="scroll">`+svgWrap(c,lw+weeks*(cell+gap),H,g).replace('<svg ','<svg style="width:auto;max-width:none" ')+`</div><p class="q" style="margin-top:4px">Peak day: ${fmtDL(best.date)} with ${fmtN(best.value)} events. Weekends are clearly lower, each column is one week.</p>`;
 bindTips(c,'rect[data-i]',el=>{const p=d.days[+el.dataset.i];return `<div class="h">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][p.date.getDay()]}, ${fmtDL(p.date)}</div>`+tRow(S(0),fmtN(p.value),d.event)})}
// 4. small multiples
function smallData(){const dim='Country',f=factorExcept(dim),w=win();return {event:st.event,dim,dates:DAYS.slice(w.a,w.b+1),panels:Object.keys(DIMS[dim]).map((s,ci)=>{const v=segSeries(st.event,dim,s).map(x=>x*f);return {name:s,values:v.slice(w.a,w.b+1),total:sum(v.slice(w.a,w.b+1)),previous:sum(v.slice(w.pa,w.pb+1)),ci}})}}
function smallMult(c,d){const W=c.plot.clientWidth;const shared=!c.own;const cols=Math.max(1,Math.min(d.panels.length,Math.floor((W+14)/(W<600?150:220))));const cw=Math.floor((W-14*(cols-1))/cols),ch=96;
 const gmax=Math.max(...d.panels.flatMap(p=>p.values));
 const cells=d.panels.map((p,k)=>{const mx=shared?gmax:Math.max(...p.values);const n=p.values.length;const x=i=>2+i*(cw-4)/(n-1),y=v=>4+(ch-8)*(1-v/(mx||1));
  const line=p.values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(v).toFixed(1)).join('');const last=p.values[n-1];
  return `<div class="sm"><div class="sm-h"><b>${esc(p.name)}</b><span>${fmtC(p.total)} ${delta(p.total,p.previous)}</span></div><svg viewBox="0 0 ${cw} ${ch}" height="${ch}" data-k="${k}" role="img" aria-label="${esc(p.name)}"><line x1="0" x2="${cw}" y1="${ch-4}" y2="${ch-4}" stroke="var(--axis)"/><path d="${line}L${x(n-1)},${ch-4}L${x(0)},${ch-4}Z" style="fill:var(--s1)" fill-opacity=".1"/><path d="${line}" fill="none" style="stroke:var(--s1)" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${x(n-1)}" cy="${y(last)}" r="3.5" style="fill:var(--s1)"/></svg></div>`}).join('');
 c.leg.hidden=true;
 c.plot.innerHTML=`<div class="seg" role="group" aria-label="Vertical axis" style="margin-bottom:12px"><button data-o="0" aria-pressed="${shared}">Shared axis</button><button data-o="1" aria-pressed="${!shared}">Separate axes</button></div><div class="smg" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div><p class="q" style="margin-top:8px">${shared?'Shared axis to compare size across countries.':'Separate axes to see the trend shape of small countries.'} Viewing ${esc(d.event)}, ${esc(rangeLabel()).toLowerCase()}.</p>`;
 c.plot.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{c.own=b.dataset.o==='1';draw(c)});
 c.plot.querySelectorAll('svg[data-k]').forEach(sv=>{const p=d.panels[+sv.dataset.k];sv.onpointermove=e=>{const b=sv.getBoundingClientRect();const n=p.values.length;const i=Math.max(0,Math.min(n-1,Math.round((e.clientX-b.left)/b.width*(n-1))));showTip(e,`<div class="h">${esc(p.name)} · ${fmtDL(d.dates[i])}</div>`+tRow(S(0),fmtN(p.values[i]),d.event))};sv.onpointerleave=hideTip})}
// 5. pareto
function paretoData(){const f=factorExcept(null);const raw=[['No time to study',312],['Price too high for my needs',241],['No suitable course',158],['App keeps crashing',96],['Switch to another app',71],['Reached study goal',52],['Other reasons',38]];const tot=sum(raw.map(r=>r[1]));let acc=0;
 return {question:'Plan cancellation reasons (cancellation survey)',rows:raw.map(([name,v])=>{acc+=v;return {name,count:Math.round(v*f),cumulative:acc/tot*100}})}}
function pareto(c,d){const W=c.plot.clientWidth;const cut=d.rows.findIndex(r=>r.cumulative>=80);const mx=Math.max(...d.rows.map(r=>r.count));
 if(W<680){const rows=d.rows.map((r,i)=>`<div class="pr" data-i="${i}"><div class="pr-n">${esc(r.name)}</div><div class="pr-b"><i style="width:${(r.count/mx*100).toFixed(1)}%;background:${i<=cut?S(0):'var(--neutral)'}"></i></div><div class="pr-v">${fmtN(r.count)}</div><div class="pr-c">${nf.format(Math.round(r.cumulative))}%</div></div>`).join('');
  c.leg.hidden=true;c.plot.innerHTML=`<div class="pr-hd"><span>Reason</span><span>Events</span><span>Cumulative</span></div>${rows}<p class="q" style="margin-top:8px">${cut+1} reasons cause 80% of cancellations.</p>`;
  bindTips(c,'.pr',el=>{const r=d.rows[+el.dataset.i];return `<div class="h">${esc(r.name)}</div>`+tRow(S(0),fmtN(r.count),'cancellations')+tRow('var(--ink)',fmtP(r.cumulative),'cumulative')});return}
 const H=c.h||270,PB=40;const n=d.rows.length;const bw=(W-PAD.l-44)/n,w=Math.min(46,bw*.62);const ticks=nice(mx*1.08),T=ticks[ticks.length-1];const y=v=>PAD.t+(H-PAD.t-PB)*(1-v/T),yp=p=>PAD.t+(H-PAD.t-PB)*(1-p/100);
 let g=ticks.map(t=>`<line x1="${PAD.l}" x2="${W-44}" y1="${y(t)}" y2="${y(t)}" stroke="${t?'var(--grid)':'var(--axis)'}"/><text x="${PAD.l-8}" y="${y(t)+4}" text-anchor="end">${fmtC(t)}</text>`).join('');
 g+=[0,20,40,60,80,100].map(p=>`<text x="${W-38}" y="${yp(p)+4}">${p}%</text>`).join('');
 g+=`<line x1="${PAD.l}" x2="${W-44}" y1="${yp(80)}" y2="${yp(80)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
 const cx=i=>PAD.l+bw*i+bw/2;d.rows.forEach((r,i)=>{g+=`<path data-i="${i}" d="${barPath(cx(i)-w/2,y(r.count),w,y(0)-y(r.count),'up')}" style="fill:${i<=cut?S(0):'var(--neutral)'}"/>`;
  const ws=r.name.split(' ');const mid=Math.ceil(ws.length/2);g+=`<text x="${cx(i)}" y="${H-PB+16}" text-anchor="middle"><tspan x="${cx(i)}">${esc(ws.slice(0,mid).join(' '))}</tspan><tspan x="${cx(i)}" dy="13">${esc(ws.slice(mid).join(' '))}</tspan></text>`});
 g+=`<path d="M${d.rows.map((r,i)=>cx(i)+','+yp(r.cumulative)).join('L')}" fill="none" stroke="var(--ink)" stroke-width="1.8"/>`+d.rows.map((r,i)=>`<circle cx="${cx(i)}" cy="${yp(r.cumulative)}" r="3.5" style="fill:var(--ink)" stroke="var(--panel)" stroke-width="1.5"/>`).join('');
 miniLegend(c,[[S(0),'Reasons making up 80%'],['var(--neutral)','Remaining'],['var(--ink)','Cumulative']]);
 c.plot.innerHTML=svgWrap(c,W,H+10,g)+`<p class="q" style="margin-top:4px">${cut+1} reasons cause 80% of cancellations. The dashed line marks 80%.</p>`;
 bindTips(c,'path[data-i]',el=>{const r=d.rows[+el.dataset.i];return `<div class="h">${esc(r.name)}</div>`+tRow(S(0),fmtN(r.count),'cancellations')+tRow('var(--ink)',fmtP(r.cumulative),'cumulative')})}
// 6. treemap
function treeMapData(){const f=factorExcept(null);const rev=sum(total('Purchase').slice(N-30))*f*690000/1e6;const r=rng(31);const plans=[['Pro',.74,0],['Team',.26,2]];
 return {unit:'million VND, 30 days',groups:plans.map(([p,sh,ci])=>({name:p,ci,children:Object.entries(DIMS['Country']).map(([k,v])=>({name:k,value:rev*sh*v*(0.75+r()*.5),growth:(r()-.35)*30}))}))}}
function squarify(items,x,y,w,h){const out=[];const tot=sum(items.map(i=>i.value));if(!tot)return out;let rest=items.map(i=>({...i,a:i.value/tot*w*h})).sort((a,b)=>b.a-a.a);
 while(rest.length){const short=Math.min(w,h);let row=[rest[0]],best=worst(row,short),k=1;while(k<rest.length){const nr=[...row,rest[k]];const nw=worst(nr,short);if(nw>best)break;row=nr;best=nw;k++}
  const ra=sum(row.map(r=>r.a));if(w>=h){const rw=ra/h;let yy=y;row.forEach(r=>{const rh=r.a/rw;out.push({...r,x,y:yy,w:rw,h:rh});yy+=rh});x+=rw;w-=rw}else{const rh=ra/w;let xx=x;row.forEach(r=>{const rw=r.a/rh;out.push({...r,x:xx,y,w:rw,h:rh});xx+=rw});y+=rh;h-=rh}rest=rest.slice(row.length)}
 return out;function worst(row,s){const a=sum(row.map(r=>r.a)),mx=Math.max(...row.map(r=>r.a)),mn=Math.min(...row.map(r=>r.a));return Math.max(s*s*mx/(a*a),a*a/(s*s*mn))}}
function treemap(c,d){const W=c.plot.clientWidth,H=c.h||(W<520?300:270);const tot=sum(d.groups.flatMap(g=>g.children.map(x=>x.value)));
 const top=squarify(d.groups.map(g=>({...g,value:sum(g.children.map(x=>x.value))})),0,0,W,H);let g='';
 top.forEach(gr=>{const pad=2;const kids=squarify(gr.children,gr.x+pad,gr.y+20,gr.w-pad*2,gr.h-22);
  g+=`<rect x="${gr.x+1}" y="${gr.y+1}" width="${gr.w-2}" height="${gr.h-2}" rx="6" style="fill:var(--panel2)"/><text x="${gr.x+8}" y="${gr.y+15}" style="fill:var(--ink);font-weight:600">${esc(gr.name)} · ${nf.format(Math.round(gr.value/tot*100))}%</text>`;
  kids.forEach(k=>{const share=k.value/tot*100;const id=gr.name+'|'+k.name;g+=`<rect data-id="${esc(id)}" x="${k.x+1}" y="${k.y+1}" width="${Math.max(0,k.w-2)}" height="${Math.max(0,k.h-2)}" rx="4" style="fill:${S(gr.ci)}" fill-opacity="${(.45+.55*Math.min(1,k.value/top[0].value*3)).toFixed(2)}"/>`;
   const l2=`${nf.format(Math.round(k.value))}M · ${nf1.format(share)}%`;if(k.w>Math.max(k.name.length,l2.length)*6.8+14&&k.h>40)g+=`<text x="${k.x+8}" y="${k.y+18}" style="fill:#fff;font-weight:600;pointer-events:none">${esc(k.name)}</text><text x="${k.x+8}" y="${k.y+33}" style="fill:#fff;pointer-events:none">${l2}</text>`;
   else if(k.w>k.name.split(' ')[0].length*6.4+12&&k.h>22)g+=`<text x="${k.x+6}" y="${k.y+15}" style="fill:#fff;font-size:11px;pointer-events:none">${esc(k.name.split(' ')[0])}</text>`})});
 miniLegend(c,[[S(0),'Pro'],[S(2),'Team']]);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">Area is 30-day revenue (${esc(d.unit)}). The darker the cell, the larger its share of revenue within that plan.</p>`;
 bindTips(c,'rect[data-id]',el=>{const [p,n]=el.dataset.id.split('|');const k=d.groups.find(g=>g.name===p).children.find(x=>x.name===n);return `<div class="h">${esc(n)} · plans ${esc(p)}</div>`+tRow(S(d.groups.find(g=>g.name===p).ci),nf.format(Math.round(k.value))+' M VND','doanh thu')+tRow('var(--ink2)',fmtP(k.value/tot*100),'share')+`<div class="h">${k.growth>=0?'▲':'▼'} ${fmtP(Math.abs(k.growth))} vs previous period</div>`})}
// 7. engagement matrix
function engData(){const f=factorExcept(null);const raw=[['Video lessons',82,3.9],['Speaking practice with AI',34,4.6],['Flashcard',58,4.1],['Quiz',61,1.6],['Learning path',47,3.2],['Forum',22,1.3],['Download lessons offline',18,3.8],['Ranking table',39,1.9],['Notes',27,2.4],['Certificates',12,1.1]];
 return {features:raw.map(([name,adoption,freq])=>({name,adoption:Math.min(95,adoption*(0.94+0.12*f)),daysPerWeek:freq}))}}
function engMatrix(c,d){const W=c.plot.clientWidth,H=c.h||320;const pl=PAD.l,pr=W-14,pt=26,pb=H-40;const x=v=>pl+(pr-pl)*v/100,y=v=>pb-(pb-pt)*v/5;
 const mx=median(d.features.map(f=>f.adoption)),my=median(d.features.map(f=>f.daysPerWeek));
 let g=[0,1,2,3,4,5].map(t=>`<line x1="${pl}" x2="${pr}" y1="${y(t)}" y2="${y(t)}" stroke="${t?'var(--grid)':'var(--axis)'}"/><text x="${pl-8}" y="${y(t)+4}" text-anchor="end">${t}</text>`).join('');
 g+=(W<420?[0,50,100]:[0,25,50,75,100]).map(t=>`<text x="${x(t)}" y="${pb+18}" text-anchor="middle">${t}%</text>`).join('')+`<text x="${pr}" y="${pb+36}" text-anchor="end">Share of users who used it →</text><text x="${pl}" y="12">↑ Days active per week</text>`;
 g+=`<line x1="${x(mx)}" x2="${x(mx)}" y1="${pt}" y2="${pb}" stroke="var(--ink2)" stroke-dasharray="6 4" stroke-width="1.5"/><line x1="${pl}" x2="${pr}" y1="${y(my)}" y2="${y(my)}" stroke="var(--ink2)" stroke-dasharray="6 4" stroke-width="1.5"/>`;
 const Q=[['Favorite niche',pl+6,pt+14,'start'],['Core',pr-6,pt+14,'end'],['Needs review',pl+6,pb-8,'start'],['Tried and dropped',pr-6,pb-8,'end']];
 g+=Q.map(([t,xx,yy,an])=>`<text x="${xx}" y="${yy}" text-anchor="${an}" style="font-weight:600;fill:var(--ink2)">${t}</text>`).join('');
 const placed=Q.map(([t,xx,yy,an])=>{const tw=t.length*7;const x0=an==='end'?xx-tw:xx;return [x0,yy-12,x0+tw,yy+3]});const hit=r=>placed.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
 const quad=f=>(f.adoption>=mx?1:0)+(f.daysPerWeek>=my?2:0);const col=f=>[S(7),S(3),S(1),S(0)][quad(f)];
 g+=d.features.map((f,i)=>`<circle data-i="${i}" cx="${x(f.adoption)}" cy="${y(f.daysPerWeek)}" r="7" style="fill:${col(f)}" stroke="var(--panel)" stroke-width="2"/>`).join('');
 d.features.forEach(f=>placed.push([x(f.adoption)-8,y(f.daysPerWeek)-8,x(f.adoption)+8,y(f.daysPerWeek)+8]));
 const order=[...d.features].sort((a,b)=>b.adoption-a.adoption);
 g+=order.map(f=>{const cx=x(f.adoption),cy=y(f.daysPerWeek),tw=f.name.length*6.6;for(const [tx,ty,an] of [[cx+11,cy+4,'start'],[cx-11,cy+4,'end'],[cx,cy-12,'middle'],[cx,cy+20,'middle']]){const x0=an==='start'?tx:an==='end'?tx-tw:tx-tw/2;const rc=[x0,ty-12,x0+tw,ty+3];if(x0<pl||x0+tw>pr||hit(rc))continue;placed.push(rc);return `<text x="${tx}" y="${ty}" text-anchor="${an}" class="halo" style="fill:var(--ink)">${esc(f.name)}</text>`}return ''}).join('');
 c.leg.hidden=true;c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">The dashed lines are medians. Top right is core features, bottom right is features many people try and drop.</p>`;
 bindTips(c,'circle[data-i]',el=>{const f=d.features[+el.dataset.i];return `<div class="h">${esc(f.name)} · ${['Needs review','Tried and dropped','Favorite niche','Core'][quad(f)]}</div>`+tRow(col(f),fmtP(f.adoption),'users who used it')+tRow(col(f),nf1.format(f.daysPerWeek)+' days','per week')})}
// 8. behaviour threshold
function compData(){const f=factorExcept(null);const rows=[1,2,3,4,5,6,7,8].map(n=>{const reach=Math.max(4,88*Math.exp(-(n-1)/3.1));const rIn=24+30*(1-Math.exp(-n/2.2));const rOut=14+4*(1-Math.exp(-n/3));return {lessons:n,reachPct:reach,retainedIfReached:rIn,retainedIfNot:rOut}});
 rows.forEach(r=>{r.gap=r.retainedIfReached-r.retainedIfNot;r.score=r.gap*Math.sqrt(r.reachPct)});const best=rows.reduce((a,b)=>b.score>a.score?b:a);return {behavior:'Lessons completed in the first 7 days',outcome:'Day 30 retention',rows,best:best.lessons}}
function compass(c,d){const W=c.plot.clientWidth,H=c.h||260;const n=d.rows.length;const bw=(W-PAD.l-PAD.r)/n,w=Math.min(30,bw*.56);const y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-v/100);let g=yAxis([0,25,50,75,100],y,W,fmtP);const cx=i=>PAD.l+bw*i+bw/2;
 d.rows.forEach((r,i)=>{const b=r.lessons===d.best;g+=`<path data-i="${i}" d="${barPath(cx(i)-w/2,y(r.gap),w,y(0)-y(r.gap),'up')}" style="fill:var(--s1)" fill-opacity="${b?1:.42}"/><text x="${cx(i)}" y="${H-6}" text-anchor="middle" style="${b?'fill:var(--ink);font-weight:600':''}">${r.lessons}</text>`;if(b)g+=`<text x="${cx(i)}" y="${y(r.gap)-8}" text-anchor="middle" class="halo" style="fill:var(--ink);font-weight:600">+${nf.format(Math.round(r.gap))} points</text>`});
 g+=`<path d="M${d.rows.map((r,i)=>cx(i)+','+y(r.reachPct)).join('L')}" fill="none" style="stroke:var(--s2)" stroke-width="2"/>`+d.rows.map((r,i)=>`<circle cx="${cx(i)}" cy="${y(r.reachPct)}" r="3.5" style="fill:var(--s2)" stroke="var(--panel)" stroke-width="1.5"/>`).join('');
 miniLegend(c,[[S(0),'Day 30 retention difference'],[S(1),'% new users reach the threshold']]);
 const b=d.rows.find(r=>r.lessons===d.best);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">The horizontal axis is lessons finished in the first 7 days. Threshold to aim for: ${b.lessons} lessons, ${nf.format(Math.round(b.reachPct))}% new users reach it and they stay more ${nf.format(Math.round(b.gap))} points.</p>`;
 bindTips(c,'path[data-i]',el=>{const r=d.rows[+el.dataset.i];return `<div class="h">Learned from ${r.lessons} lessons in the first 7 days</div>`+tRow(S(0),fmtP(r.retainedIfReached),'stay if reached')+tRow('var(--neutral)',fmtP(r.retainedIfNot),'stay if not reached')+tRow(S(1),fmtP(r.reachPct),'new users reached')})}
// 9. LTV curves
function ltvData(){const f=factorExcept(null);const M=['07/2026','08/2026','09/2026','10/2026','11/2026'];return {unit:'thousand VND per user',cac:118,cohorts:M.map((m,k)=>{const len=6-k;const base=34+k*3.5;return {name:'Joined '+m,ci:k,values:[...Array(len)].map((_,i)=>base*(1+i*0.78-i*i*0.035)*(0.97+0.06*f))}})}}
function ltv(c,d){const W=c.plot.clientWidth,H=c.h||260;const hs=legend(c,d.cohorts);const ser=d.cohorts.filter(s=>!hs.has(s.name));const n=6;const mx=Math.max(d.cac,...d.cohorts.flatMap(s=>s.values));const ticks=nice(mx*1.08),T=ticks[ticks.length-1];
 const x=i=>PAD.l+i*(W-PAD.l-PAD.r)/(n-1),y=v=>PAD.t+(H-PAD.t-PAD.b)*(1-v/T);let g=yAxis(ticks,y,W,v=>nf.format(v)+'K');
 g+=[0,1,2,3,4,5].map(i=>`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${W<420?'M'+i:'Month '+i}</text>`).join('');
 g+=`<line x1="${PAD.l}" x2="${W-PAD.r}" y1="${y(d.cac)}" y2="${y(d.cac)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${PAD.l+4}" y="${y(d.cac)-6}" class="halo" style="fill:var(--ink);font-weight:600">Acquisition cost ${d.cac}K</text>`;
 ser.forEach(s=>{g+=`<path d="M${s.values.map((v,i)=>x(i)+','+y(v)).join('L')}" fill="none" style="stroke:${S(s.ci)}" stroke-width="2"/>`+s.values.map((v,i)=>`<circle data-s="${s.ci}" data-i="${i}" cx="${x(i)}" cy="${y(v)}" r="${i===s.values.length-1?4:2.5}" style="fill:${S(s.ci)}" stroke="var(--panel)" stroke-width="1.5"/>`).join('')});
 const be=d.cohorts.map(s=>s.values.findIndex(v=>v>=d.cac)).filter(i=>i>=0);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">Cumulative revenue per user, counted from the sign up month (${esc(d.unit)}). ${be.length?`Early cohorts pay back the acquisition cost after about ${Math.min(...be)} month.`:''}</p>`;
 bindTips(c,'circle[data-s]',el=>{const s=d.cohorts[+el.dataset.s],i=+el.dataset.i;return `<div class="h">${esc(s.name)} · month ${i}</div>`+tRow(S(s.ci),nf.format(Math.round(s.values[i]))+'K VND','per user')})}
// 10. attribution
function attrData(){const f=factorExcept(null);const tot=Math.round(sum(total('Purchase').slice(N-30))*f);const ch=['Search','Social media','Friend referral','Email','Video ads'];
 const M={'First touch':[.31,.29,.12,.06,.22],'Last touch':[.27,.14,.19,.29,.11],'Even split':[.29,.22,.16,.17,.16]};return {purchases:tot,models:Object.keys(M).map((m,ci)=>({name:m,ci:[0,1,3][ci],values:M[m].map(v=>Math.round(v*tot))})),channels:ch}}
function attribution(c,d){const W=c.plot.clientWidth;const hs=legend(c,d.models);const ms=d.models.filter(m=>!hs.has(m.name));const lw=W<480?104:140;const bh=10,gp=3;const rowH=ms.length*(bh+gp)+18;const H=d.channels.length*rowH+20;const mx=Math.max(...d.models.flatMap(m=>m.values));const x=v=>lw+(W-lw-56)*v/mx;let g='';
 d.channels.forEach((ch,k)=>{const y0=k*rowH+10;g+=`<text x="${lw-10}" y="${y0+(ms.length*(bh+gp))/2+4}" text-anchor="end" style="fill:var(--ink)">${esc(ch)}</text>`;
  ms.forEach((m,j)=>{const v=m.values[k];const yy=y0+j*(bh+gp);g+=`<path data-m="${d.models.indexOf(m)}" data-k="${k}" d="M${lw},${yy}H${x(v)-3}Q${x(v)},${yy} ${x(v)},${yy+3}V${yy+bh-3}Q${x(v)},${yy+bh} ${x(v)-3},${yy+bh}H${lw}Z" style="fill:${S(m.ci)}"/><text x="${x(v)+6}" y="${yy+bh-1}" style="font-size:11px">${fmtN(v)}</text>`})});
 g+=`<line x1="${lw}" x2="${lw}" y1="4" y2="${H-8}" stroke="var(--axis)"/>`;
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">${fmtN(d.purchases)} purchases in 30 days, split across channels by three methods. Email is nearly invisible with first touch only.</p>`;
 bindTips(c,'path[data-m]',el=>{const k=+el.dataset.k;return `<div class="h">${esc(d.channels[k])}</div>`+d.models.map(m=>tRow(S(m.ci),fmtN(m.values[k]),m.name)).join('')})}
// 11. dumbbell
function dumbData(){const r=rng(41);const segs=[['iOS','Platform'],['Android','Platform'],['Web','Platform'],['Free','Plan'],['Pro','Plan'],['Team','Plan'],['Vietnam','Country'],['Japan','Country']];
 return {metric:'Lessons completed per learner per week',before:'Nov 1 to Nov 30, 2026',after:'Dec 1 to Dec 15, 2026',rows:segs.map(([s,dim])=>{const b=(dim==='Plan'?(s==='Free'?1.6:s==='Pro'?3.4:3.9):2.4)+(r()-.5)*.6;const lift=s==='Web'?-.04:s==='Team'?.03:.08+r()*.16;return {segment:s,dimension:dim,before:b,after:b*(1+lift)}})}}
function dumbbell(c,d){const W=c.plot.clientWidth;const lw=W<480?84:110;const rh=30;const H=d.rows.length*rh+34;const mx=Math.ceil(Math.max(...d.rows.map(r=>Math.max(r.before,r.after)))+.5);const x=v=>lw+(W-lw-64)*v/mx;let g='';
 for(let t=0;t<=mx;t++)g+=`<line x1="${x(t)}" x2="${x(t)}" y1="6" y2="${H-26}" stroke="var(--grid)"/><text x="${x(t)}" y="${H-8}" text-anchor="middle">${t}</text>`;let lastDim='';
 d.rows.forEach((r,i)=>{const yy=14+i*rh;const up=r.after>=r.before;const p=(r.after-r.before)/r.before*100;
  if(r.dimension!==lastDim&&i){g+=`<line x1="4" x2="${W-4}" y1="${yy-rh/2}" y2="${yy-rh/2}" stroke="var(--line)"/>`}lastDim=r.dimension;
  g+=`<text x="${lw-10}" y="${yy+4}" text-anchor="end" style="fill:var(--ink)">${esc(r.segment)}</text><line x1="${x(r.before)}" x2="${x(r.after)}" y1="${yy}" y2="${yy}" stroke="var(--neutral)" stroke-width="3"/><circle cx="${x(r.before)}" cy="${yy}" r="6" style="fill:var(--neutral)" stroke="var(--panel)" stroke-width="2"/><circle data-i="${i}" cx="${x(r.after)}" cy="${yy}" r="6" style="fill:var(--s1)" stroke="var(--panel)" stroke-width="2"/><text x="${W-6}" y="${yy+4}" text-anchor="end" class="${up?'up':'down'}" style="fill:currentColor;font-weight:600">${up?'▲':'▼'} ${nf.format(Math.round(Math.abs(p)))}%</text>`});
 miniLegend(c,[['var(--neutral)','Before launch'],[S(0),'After launch']]);
 c.plot.innerHTML=svgWrap(c,W,H,g)+`<p class="q" style="margin-top:4px">${esc(d.metric)}, November compared with the first half of December. The Web group barely changed.</p>`;
 bindTips(c,'circle[data-i]',el=>{const r=d.rows[+el.dataset.i];return `<div class="h">${esc(r.segment)} · ${esc(r.dimension)}</div>`+tRow('var(--neutral)',nf1.format(r.before),'before')+tRow(S(0),nf1.format(r.after),'sau')})}
card('#g-adv',{id:'a-anom',span:'s7',title:'Unusual day detection',q:'Which days are far off the normal level, high or low?',shape:'AnomalyData',render:anomaly,data:anomData});
card('#g-adv',{id:'a-fc',span:'s5',title:'Weekly forecast',q:'At the current pace, when will the goal be reached?',shape:'ForecastData',render:forecast,data:fcData});
card('#g-adv',{id:'a-cal',span:'s12',title:'6-month activity calendar',q:'How many events on each day of the last six months, by week and weekday.',shape:'CalendarData',render:calendar,data:calData});
card('#g-adv',{id:'a-small',span:'s12',title:'Trend by country',q:'One small chart per country, same axis, to compare the shape of each trend.',shape:'SmallMultiplesData',render:smallMult,data:smallData});
card('#g-adv',{id:'a-pareto',title:'Plan cancellation reasons',q:'Which few reasons cause most cancellations?',shape:'ParetoData',render:pareto,data:paretoData});
card('#g-adv',{id:'a-tree',title:'Revenue by plan and country',q:'Where is most of the revenue?',shape:'TreemapData',render:treemap,data:treeMapData});
card('#g-adv',{id:'a-eng',span:'s7',title:'Feature matrix',q:'Which features are used by many people and often, and which ones are tried and dropped?',shape:'EngagementMatrixData',render:engMatrix,data:engData});
card('#g-adv',{id:'a-comp',span:'s5',title:'Retention behavior threshold',q:'How many lessons in the first week makes new users stay noticeably more?',shape:'ThresholdData',render:compass,data:compData});
card('#g-adv',{id:'a-ltv',title:'Lifetime revenue by cohort',q:'How much money each user brings over time, and how long until break even?',shape:'LtvData',render:ltv,data:ltvData});
card('#g-adv',{id:'a-attr',title:'Purchases by channel',q:'Which channel gets credit, depending on the method?',shape:'AttributionData',render:attribution,data:attrData});
card('#g-adv',{id:'a-dumb',span:'s12',title:'Before and after by group',q:'After the learning path launch, which groups grew and which stayed flat?',shape:'DumbbellData',render:dumbbell,data:dumbData});

const pop=__el('pop','pop');let popFor=null;
function openPop(btn,html,wide){popFor=btn;pop.className='pop'+(wide?' wide':'');pop.innerHTML=html;pop.style.display='block';const r=btn.getBoundingClientRect();const pw=pop.offsetWidth;let left=r.left+scrollX;if(left+pw>scrollX+innerWidth-12)left=scrollX+innerWidth-12-pw;pop.style.left=Math.max(12,left)+'px';const ph=pop.offsetHeight;const below=r.bottom+6+ph<=innerHeight-8||r.top-6-ph<8;pop.style.top=(below?r.bottom+scrollY+6:r.top+scrollY-6-ph)+'px';btn.setAttribute('aria-expanded','true');const f=pop.querySelector('input,button');f&&f.focus()}
function closePop(){if(!popFor)return;pop.style.display='none';popFor.setAttribute('aria-expanded','false');popFor.focus({preventScroll:true});popFor=null}
document.addEventListener('pointerdown',e=>{if(popFor&&!pop.contains(e.target)&&!popFor.contains(e.target))closePop()});
let touchTip=false;const _hide=hideTip;hideTip=function(force){if(touchTip&&force!==true)return;_hide()};
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'){touchTip=false;return}let el=e.target;while(el&&el.nodeType===1&&!el.onpointermove)el=el.parentNode;
 touchTip=false;hideTip(true);if(el&&el.nodeType===1&&el.onpointermove&&el.closest('.plot')&&!el.closest('.kv-port')){el.onpointermove(e);touchTip=tip.style.display==='block'}},true);
addEventListener('scroll',()=>{if(touchTip){touchTip=false;hideTip(true)}},{passive:true});
const ALIASES={"kpi-card": "k1", "trend-line": "d-line", "funnel-compact": "d-fun", "donut": "d-don", "retention-compact": "d-ret", "line": "i-line", "stacked-area": "i-area", "column": "i-col", "stacked-column": "i-scol", "bar": "i-bar", "pie": "i-pie", "big-number": "i-met", "breakdown-table": "i-tab", "percent-stacked": "i-pct", "cumulative-vs-target": "i-cum", "region-table": "i-geo", "metric-list": "i-list", "funnel": "f-steps", "mece-funnel": "f-mece", "mece-funnel-tree": "f-mtree", "conversion-trend": "f-trend", "time-to-convert": "f-ttc", "retention-grid": "r-grid", "retention-curve": "r-curve", "retention-compare": "r-cmp", "sankey": "flow", "user-timeline": "timeline", "frequency": "q-freq", "lifecycle": "q-life", "kpi-tree": "kpitree", "metric-tree": "metric-tree", "heatmap": "d-heat", "histogram": "d-hist", "bubble": "d-scat", "box-plot": "d-box", "signals": "d-sig", "goal-progress": "o-goal", "bullet": "o-bullet", "gauge": "o-gauge", "waterfall": "o-wf", "before-after": "o-imp", "experiment": "o-exp", "anomaly": "a-anom", "forecast": "a-fc", "calendar-heatmap": "a-cal", "small-multiples": "a-small", "pareto": "a-pareto", "treemap": "a-tree", "engagement-matrix": "a-eng", "behavior-threshold": "a-comp", "ltv-curves": "a-ltv", "attribution": "a-attr", "dumbbell": "a-dumb", "insights": "a-ins"};
// ---------- public API (tools/api.js) ----------
const MT_SPEC={id:'metric-tree',title:'Metric tree',q:'A main metric split into child metrics by formula.',shape:'MetricTreeData',
 render:(c,d)=>{if(!TREE_OPEN.has(d.id)){TREE_OPEN.add(d.id);(d.children||[]).forEach(k=>{if(k.children)TREE_OPEN.add(k.id)})}metricTree(c,d)},data:treeData};
function __hasPrev(v,n){if(n>6||!v||typeof v!=='object'||v instanceof Date)return false;if(Array.isArray(v))return v.slice(0,3).some(x=>__hasPrev(x,n+1));if('previous' in v||'prev' in v)return true;return Object.keys(v).some(k=>__hasPrev(v[k],n+1))}
let __uid=0;const __mounts=new Set();
function __spec(name){const id=ALIASES[name]||name;if(id==='metric-tree')return MT_SPEC;return SPECS[id]||null}
function __names(){return Object.keys(ALIASES)}
const ISO=/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/;
function __revive(v){if(typeof v==='string'&&ISO.test(v)){const d=new Date(v.length===10?v+'T00:00:00':v);return isNaN(d)?v:d}
 if(Array.isArray(v)){const a=v.map(__revive);if(a.length&&a.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&!(x instanceof Date)&&x.ci===undefined))a.forEach((x,i)=>{x.ci=i%8});return a}if(v&&typeof v==='object'&&!(v instanceof Date)){const o={};for(const k in v)o[k]=__revive(v[k]);return o}return v}
function __plain(v){return JSON.parse(JSON.stringify(v,function(k,x){const r=this[k];return r instanceof Date?r.getFullYear()+'-'+String(r.getMonth()+1).padStart(2,'0')+'-'+String(r.getDate()).padStart(2,'0'):x}))}
function __note(c,note){if(note===undefined)return;const ps=[...c.plot.querySelectorAll('p.q')];if(note===false){ps.forEach(p=>p.remove());return}
 if(ps.length)ps[ps.length-1].textContent=note;else{const p=document.createElement('p');p.className='q';p.style.marginTop='8px';p.textContent=note;c.plot.appendChild(p)}}
function mount(target,opts){opts=opts||{};const host=typeof target==='string'?document.querySelector(target):target;if(!host)throw new Error('ProductCharts.mount: target not found');
 const spec=__spec(opts.chart);if(!spec)throw new Error('ProductCharts.mount: unknown chart "'+opts.chart+'". Known: '+__names().join(', '));
 let custom=opts.data!==undefined;let data=custom?__revive(opts.data):null;
 const title=opts.title!==undefined?opts.title:(custom?'':spec.title);const q=opts.question!==undefined?opts.question:(custom?'':spec.q);
 host.classList.add('pchart');const card=document.createElement('article');card.className='card pchart-card'+(opts.frame===false?' pchart-bare':'');card.dataset.chart=opts.chart;
 card.innerHTML=`${title?`<div class="hd"><h3>${esc(title)}</h3></div>`:''}${q?`<p class="q">${esc(q)}</p>`:''}<div class="legend" hidden></div><div class="plot"></div>`;
 if(opts.append!==true)host.innerHTML='';host.appendChild(card);
 const c={...spec,el:card,plot:card.querySelector('.plot'),leg:card.querySelector('.legend'),pre:null,h:opts.height||spec.h,title:title||spec.title};
 c.data=()=>custom?data:spec.data();const note=opts.note!==undefined?opts.note:(custom?false:undefined);
 const run=()=>{const keep=st.cmp;st.cmp=opts.compare!==undefined?!!opts.compare:(custom?__hasPrev(data,0):true);try{draw(c)}finally{st.cmp=keep}__note(c,note);if(opts.onRender)opts.onRender(card)};
 let raf=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(run)});ro.observe(c.plot);run();
 const h={el:card,update(d){data=__revive(d);custom=true;run()},redraw:run,destroy(){ro.disconnect();__mounts.delete(h);card.remove()}};__mounts.add(h);return h}
function mountAll(root){root=root||document;const out=[];root.querySelectorAll('[data-pchart]').forEach(el=>{if(el.__pchart)return;let data;const s=el.querySelector('script[type="application/json"]');
 if(s)data=JSON.parse(s.textContent);else if(el.dataset.pchartData)data=JSON.parse(el.dataset.pchartData);
 const o={chart:el.dataset.pchart,data};if(el.dataset.pchartTitle!==undefined)o.title=el.dataset.pchartTitle;if(el.dataset.pchartQuestion!==undefined)o.question=el.dataset.pchartQuestion;if(el.dataset.pchartNote!==undefined)o.note=el.dataset.pchartNote;if(el.dataset.pchartHeight)o.height=+el.dataset.pchartHeight;if(el.dataset.pchartCompare!==undefined)o.compare=el.dataset.pchartCompare!=='false';
 el.__pchart=mount(el,o);out.push(el.__pchart)});return out}
function list(){return __names().map(n=>{const s=__spec(n);return {name:n,title:s&&s.title,question:s&&s.q,shape:s&&s.shape,kind:s&&KIND[s.id]||(n==='metric-tree'?'Metric tree':undefined)}})}
function sample(name){const s=__spec(name);if(!s)throw new Error('ProductCharts.sample: unknown chart "'+name+'"');return __plain(s.data())}
function setTheme(t){const r=document.documentElement;if(t==='light'||t==='dark')r.dataset.theme=t;else delete r.dataset.theme;__mounts.forEach(m=>m.redraw())}
global.ProductCharts={version:'0.1.0',mount,mountAll,list,sample,setTheme,names:__names};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountAll());else setTimeout(()=>mountAll(),0);

})(typeof window!=='undefined'?window:this);
