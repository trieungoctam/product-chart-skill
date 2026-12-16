// ---------- public API (tools/api.js) ----------
const MT_SPEC={id:'metric-tree',title:'Cây chỉ số',q:'Chỉ số chính tách thành các chỉ số con theo công thức.',shape:'MetricTreeData',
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
function __warn(n,d){const e=validate(n,d);if(e.length&&typeof console!=='undefined')console.warn('ProductCharts: data for "'+n+'" does not match spec 1.0 (the chart may draw wrong):\n - '+e.join('\n - '))}
// Stacked tables (class "stack") show each cell's column name on phones; fill it from the header row.
function __lab(root){for(const c of root.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan||1;const t=c.closest('table'),hr=t&&t.rows[0];c.dataset.l=(hr&&hr.cells[i]&&hr!==c.parentElement)?hr.cells[i].textContent:''}}
let __lo=null;function __labWatch(){if(__lo||typeof MutationObserver==='undefined')return;__lo=new MutationObserver(()=>__lab(document));__lo.observe(document.documentElement,{childList:true,subtree:true})}
function mount(target,opts){opts=opts||{};const host=typeof target==='string'?document.querySelector(target):target;if(!host)throw new Error('ProductCharts.mount: target not found');
 const spec=__spec(opts.chart);if(!spec)throw new Error('ProductCharts.mount: unknown chart "'+opts.chart+'". Known: '+__names().join(', '));
 let custom=opts.data!==undefined;let data=custom?__revive(opts.data):null;if(custom&&opts.validate!==false)__warn(opts.chart,opts.data);
 const title=opts.title!==undefined?opts.title:(custom?'':spec.title);const q=opts.question!==undefined?opts.question:(custom?'':spec.q);
 host.classList.add('pchart');const card=document.createElement('article');card.className='card pchart-card'+(opts.frame===false?' pchart-bare':'');card.dataset.chart=opts.chart;
 card.innerHTML=`${title?`<div class="hd"><h3>${esc(title)}</h3></div>`:''}${q?`<p class="q">${esc(q)}</p>`:''}<div class="legend" hidden></div><div class="plot"></div>`;
 if(opts.append!==true)host.innerHTML='';host.appendChild(card);
 const c={...spec,el:card,plot:card.querySelector('.plot'),leg:card.querySelector('.legend'),pre:null,h:opts.height||spec.h,title:title||spec.title};
 c.data=()=>custom?data:spec.data();const note=opts.note!==undefined?opts.note:(custom?false:undefined);
 const run=()=>{const keep=st.cmp;st.cmp=opts.compare!==undefined?!!opts.compare:(custom?__hasPrev(data,0):true);try{draw(c)}finally{st.cmp=keep}__note(c,note);__lab(card);__labWatch();if(opts.onRender)opts.onRender(card)};
 let raf=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(run)});ro.observe(c.plot);run();
 const h={el:card,update(d){if(opts.validate!==false)__warn(opts.chart,d);data=__revive(d);custom=true;run()},redraw:run,destroy(){ro.disconnect();__mounts.delete(h);card.remove()}};__mounts.add(h);return h}
function mountAll(root){root=root||document;const out=[];root.querySelectorAll('[data-pchart]').forEach(el=>{if(el.__pchart)return;let data;const s=el.querySelector('script[type="application/json"]');
 if(s)data=JSON.parse(s.textContent);else if(el.dataset.pchartData)data=JSON.parse(el.dataset.pchartData);
 const o={chart:el.dataset.pchart,data};if(el.dataset.pchartTitle!==undefined)o.title=el.dataset.pchartTitle;if(el.dataset.pchartQuestion!==undefined)o.question=el.dataset.pchartQuestion;if(el.dataset.pchartNote!==undefined)o.note=el.dataset.pchartNote;if(el.dataset.pchartHeight)o.height=+el.dataset.pchartHeight;if(el.dataset.pchartCompare!==undefined)o.compare=el.dataset.pchartCompare!=='false';
 el.__pchart=mount(el,o);out.push(el.__pchart)});return out}
function list(){return __names().map(n=>{const s=__spec(n);return {name:n,title:s&&s.title,question:s&&s.q,shape:s&&s.shape,kind:s&&KIND[s.id]||(n==='metric-tree'?'Cây chỉ số':undefined)}})}
function sample(name){const s=__spec(name);if(!s)throw new Error('ProductCharts.sample: unknown chart "'+name+'"');return __plain(s.data())}
function setTheme(t){const r=document.documentElement;if(t==='light'||t==='dark')r.dataset.theme=t;else delete r.dataset.theme;__mounts.forEach(m=>m.redraw())}
// ---------- data validation against the spec schema (tools/schema/gen_schema.py fills the schema) ----------
const __SCHEMA=/*schema*/null/*end-schema*/;
function __type(v){return v===null?'null':Array.isArray(v)?'array':typeof v==='number'?(Number.isFinite(v)?'number':'not-a-number'):typeof v}
function __check(s,v,p,out,depth){if(out.length>=20||depth>40||!s)return;
 if(s.$ref){__check(__SCHEMA[s.$ref.replace('#/$defs/','')],v,p,out,depth+1);return}
 const at=p||'data';
 if(s.enum&&!s.enum.some(e=>e===v)){out.push(at+': got '+JSON.stringify(v)+'; must be one of '+s.enum.map(e=>JSON.stringify(e)).join(', '));return}
 if('const' in s&&s.const!==v){out.push(at+': must be '+JSON.stringify(s.const));return}
 if(s.type){const t=__type(v),want=[].concat(s.type);if(!want.includes(t)){out.push(at+': expected '+want.join(' or ')+', got '+(t==='not-a-number'?'NaN':t));return}}
 if(s.anyOf&&!s.anyOf.some(x=>{const o=[];__check(x,v,p,o,depth+1);return!o.length})){out.push(at+': does not match any allowed form');return}
 if(s.not){const o=[];__check(s.not,v,p,o,depth+1);if(!o.length){out.push(at+': has a form that is not allowed');return}}
 if(s.if){const o=[];__check(s.if,v,p,o,depth+1);const b=o.length?s.else:s.then;if(b)__check(b,v,p,out,depth+1)}
 (s.allOf||[]).forEach(x=>__check(x,v,p,out,depth+1));
 if(v&&typeof v==='object'&&!Array.isArray(v)){(s.required||[]).forEach(k=>{if(!(k in v))out.push(at+': missing "'+k+'"')});
  const pr=s.properties||{};for(const k in pr)if(k in v)__check(pr[k],v[k],p?p+'.'+k:k,out,depth+1)}
 if(Array.isArray(v)){if(s.minItems&&v.length<s.minItems)out.push(at+': needs at least '+s.minItems+' item(s)');
  if(s.items)v.forEach((x,i)=>__check(s.items,x,(p||'')+'['+i+']',out,depth+1));
  if(s.contains&&!v.some(x=>{const o=[];__check(s.contains,x,p,o,depth+1);return!o.length}))out.push(at+': needs an item with '+JSON.stringify(s.contains.required||[]))}
 if(typeof v==='number'&&s.minimum!==undefined&&v<s.minimum)out.push(at+': must be at least '+s.minimum);
 if(typeof v==='string'&&s.pattern&&!new RegExp(s.pattern).test(v))out.push(at+': does not match '+s.pattern)}
function validate(name,data){const id=ALIASES[name]?name:null;if(!id)return['unknown chart "'+name+'"'];if(!__SCHEMA)return[];const out=[];__check(__SCHEMA['data-'+name],data,'',out,0);return out}
global.ProductCharts={version:'0.1.0',specVersion:'1.0',mount,mountAll,list,sample,setTheme,validate,names:__names};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountAll());else setTimeout(()=>mountAll(),0);
