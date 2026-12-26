/* ===== ReedFOX ITM FSS: login server, simpan ke Drive, antrean offline ===== */
const API=(window.ITM_CONFIG||{}).api||'';
const ROLEMAP={teknisi:'tek',admin:'admin'};
const SES_KEY='itm-session',DIRTY_KEY='itm-dirty',SINCE_KEY='itm-since';
const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

const GAS=typeof google!=='undefined'&&google.script&&google.script.run;
async function gasCall(fn,args){const j=await new Promise((res,rej)=>google.script.run.withSuccessHandler(res).withFailureHandler(e=>rej(new Error('Server tidak merespons. '+(e&&e.message||'')))).a2Rpc({fn,args}));
  if(!j||!j.ok){const e=new Error(String(j&&j.err||'Gagal').replace(/^AUTH:\s*/,''));e.auth=/^AUTH:/.test(j&&j.err||'');throw e}return j.res}
async function api(fn,args){
  if(!API){if(GAS)return gasCall(fn,args);throw new Error('Alamat server belum diatur.')}
  let r;
  try{r=await fetch(API,{method:'POST',body:JSON.stringify({fn,args}),headers:{'Content-Type':'text/plain;charset=utf-8'},redirect:'follow'})}
  catch(x){if(GAS)return gasCall(fn,args);throw new Error('Tidak ada koneksi ke server.')}
  if(!r.ok){if(GAS)return gasCall(fn,args);throw new Error('Server tidak merespons ('+r.status+').')}
  const j=await r.json();
  if(!j.ok){const e=new Error(String(j.err||'Gagal').replace(/^AUTH:\s*/,''));e.auth=/^AUTH:/.test(j.err||'');throw e}
  return j.res;
}

/* ---------- penyimpanan foto di perangkat (IndexedDB) ---------- */
const PH=(()=>{let dbp=null;const mem=new Map();
  const db=()=>dbp||(dbp=new Promise((res,rej)=>{const q=indexedDB.open('itm-photos',1);q.onupgradeneeded=()=>q.result.createObjectStore('ph');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
  const tx=async(mode,fn)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction('ph',mode),st=t.objectStore('ph');const out=fn(st);t.oncomplete=()=>res(out&&out.result);t.onerror=()=>rej(t.error)})};
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  async function put(data){const ref='l:'+uid();mem.set(ref,data);await tx('readwrite',s=>s.put(data,ref));return ref}
  async function setRef(ref,data){mem.set(ref,data);await tx('readwrite',s=>s.put(data,ref))}
  async function get(ref){if(mem.has(ref))return mem.get(ref);const v=await tx('readonly',s=>s.get(ref));if(v)mem.set(ref,v);return v||null}
  async function del(ref){mem.delete(ref);try{await tx('readwrite',s=>s.delete(ref))}catch(e){}}
  let busy=false;
  async function hydrate(){const imgs=[...document.querySelectorAll('img')].filter(i=>/^[ld]:/.test(i.getAttribute('src')||''));if(!imgs.length)return;
    const miss=[];for(const i of imgs){const ref=i.getAttribute('src');const d=await get(ref);if(d)i.src=d;else if(ref.startsWith('d:'))miss.push(ref);else i.removeAttribute('src')}
    if(!miss.length||busy||!AUTH.token()||!navigator.onLine)return;busy=true;
    try{const ids=[...new Set(miss)].map(r=>r.slice(2));for(let k=0;k<ids.length;k+=20){const got=await api('photoGet',[AUTH.token(),ids.slice(k,k+20)]);for(const[id,data]of Object.entries(got||{}))if(data)await setRef('d:'+id,data)}
      document.querySelectorAll('img').forEach(i=>{const r=i.getAttribute('src')||'';if(r.startsWith('d:')&&mem.has(r))i.src=mem.get(r)})}catch(e){}finally{busy=false}}
  return {put,get,del,setRef,hydrate};
})();

/* ---------- login ---------- */
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const AUTH={
  ses:()=>ls.get(SES_KEY,null),
  token(){const s=this.ses();return s&&s.exp>Date.now()?s.token:''},
  async login(pin){
    S.pin='';S.busy=true;render();
    const h=await sha('itm|'+pin);let role=null,err=null;
    if(navigator.onLine&&(API||GAS)){try{const r=await api('login',[pin]);role=ROLEMAP[r.role]||null;const old=this.ses()||{};const hs=Object.assign({},old.hs||{});hs[r.role]=h;ls.set(SES_KEY,{token:r.token,role:r.role,exp:r.exp,hs})}catch(e){err=e}}
    if(!role&&(!err||/Failed to fetch|NetworkError|Load failed|merespons/.test(err.message))){const s=this.ses();if(s&&s.exp>Date.now()&&s.hs&&s.hs[s.role]===h)role=ROLEMAP[s.role]}
    S.busy=false;
    if(!role){render();return toast(err&&!/Failed to fetch|NetworkError|Load failed/.test(err.message)?err.message:'PIN salah atau belum pernah masuk saat online.')}
    S.role=role;go(role==='admin'?'ahome':'home');SYNC.start();
  },
  logout(){const s=this.ses();if(s){s.exp=0;ls.set(SES_KEY,s)}SYNC.stop()}
};

/* ---------- sinkron data visit ---------- */
const SYNC=(()=>{let timer=null,iv=null,running=false,lastErr='';
  const dirty=()=>ls.get(DIRTY_KEY,{});
  function mark(id){if(!id)return;const d=dirty();d[id]=(d[id]||0)+1;ls.set(DIRTY_KEY,d)}
  function touch(){if(S.vid)mark(S.vid);clearTimeout(timer);timer=setTimeout(flush,1500)}
  const walk=(o,f)=>{if(Array.isArray(o)){o.forEach((x,i)=>{if(typeof x==='string')o[i]=f(x);else if(x&&typeof x==='object')walk(x,f)})}else if(o&&typeof o==='object'){for(const k of Object.keys(o)){const x=o[k];if(typeof x==='string')o[k]=f(x);else if(x&&typeof x==='object')walk(x,f)}}};
  function pendingPhotos(){let n=0;DB.visits.forEach(v=>walk(JSON.parse(JSON.stringify(v)),x=>{if(x.startsWith('l:'))n++;return x}));return n}
  function label(){const p=Object.keys(dirty()).length,f=pendingPhotos();if(!navigator.onLine)return {on:false,t:'Offline · '+(p||f?(f?f+' foto ':'')+'menunggu sinyal':'tersimpan di perangkat')};if(p||f)return {on:false,t:'Mengirim'+(f?' '+f+' foto':' data')+'…'};return {on:true,t:'Tersinkron ke server'}}
  const clean=v=>{const o={};for(const k of Object.keys(v))if(k!=='_d')o[k]=v[k];return o};
  async function pushVisit(v){
    const tok=AUTH.token();
    if(v._rev==null){const r=await api('push',[tok,stripLocal(v),null]);v._rev=r.rev}
    for(const a of v.areas||[]){const refs=[];walk(JSON.parse(JSON.stringify(a)),x=>{if(x.startsWith('l:'))refs.push(x);return x});
      for(const ref of refs){const data=await PH.get(ref);if(!data){walk(a,x=>x===ref?'':x);continue}
        const r=await api('photo',[tok,v.id,{area:a.name,caption:capOf(a,ref)},data]);await PH.setRef('d:'+r.id,data);walk(a,x=>x===ref?'d:'+r.id:x);await PH.del(ref);rawSave()}}
    const r=await api('push',[tok,clean(v),v._rev]);v._rev=r.conflict?r.rev-1:r.rev;v._upd=r.upd;if(r.conflict)ls.set(SINCE_KEY,0);
  }
  function stripLocal(v){const c=JSON.parse(JSON.stringify(clean(v)));walk(c,x=>x.startsWith('l:')?'':x);return c}
  function capOf(a,ref){for(const[k,r]of Object.entries(a.res||{})){if(JSON.stringify(r).includes(ref))return k}const w=(a.weigh||[]).findIndex(x=>JSON.stringify(x).includes(ref));if(w>=0)return 'Tabung '+(w+1)+((a.weigh[w].sn)?' '+a.weigh[w].sn:'');return 'Foto Tambahan'}
  async function flush(){if(running||!navigator.onLine||!AUTH.token())return paint();running=true;
    try{const d=dirty();for(const id of Object.keys(d)){const v=DB.visits.find(x=>x.id===id);if(!v){const n=dirty();delete n[id];ls.set(DIRTY_KEY,n);continue}
        const c0=d[id];await pushVisit(v);rawSave();const n=dirty();if(n[id]===c0)delete n[id];ls.set(DIRTY_KEY,n)}lastErr=''}
    catch(e){lastErr=e.message;if(e.auth){toast(e.message);S.role=null;go('login')}}
    finally{running=false;paint()}}
  async function pull(){if(!navigator.onLine||!AUTH.token())return;
    // mundur 2 menit: perubahan yang sedang ditulis server saat tarikan terakhir tidak boleh terlewat (yang sudah ada disaring lewat _rev)
    try{const r=await api('pull',[AUTH.token(),Math.max(0,ls.get(SINCE_KEY,0)-120000)]);const d=dirty();let ch=false;
      for(const doc of r.docs||[]){if(d[doc.id])continue;const i=DB.visits.findIndex(x=>x.id===doc.id);if(i>=0){if((DB.visits[i]._rev||0)>=(doc._rev||0))continue;DB.visits[i]=doc}else DB.visits.unshift(doc);ch=true}
      const ids=new Set(r.ids||[]);const before=DB.visits.length;DB.visits=DB.visits.filter(v=>ids.has(v.id)||v._rev==null||d[v.id]);if(DB.visits.length!==before)ch=true;
      if(r.people&&r.people.length){DB.people=r.people}
      ls.set(SINCE_KEY,r.at);if(ch){rawSave();if(['home','ahome','jadwal','akun','review'].includes(S.view)&&!S.sheet){S._keep=true;render()}}lastErr=''}
    catch(e){lastErr=e.message;if(e.auth){toast(e.message);S.role=null;go('login')}}
    paint()}
  function paint(){document.querySelectorAll('[data-sync]').forEach(e=>{const l=label();e.textContent=l.t;e.classList.toggle('on',l.on)})}
  function start(){stop();flush().then(pull);iv=setInterval(()=>{flush().then(pull)},30000)}
  function stop(){clearInterval(iv);iv=null}
  window.ITM_AI=items=>api('ai',[AUTH.token(),items]);
  window.addEventListener('online',()=>{paint();flush().then(pull)});window.addEventListener('offline',paint);
  return {mark,touch,flush,pull,start,stop,label,paint,dirty,get lastErr(){return lastErr}};
})();
