// Server tiruan: meniru App2.gs (login, pull, push, photo, photoGet) + menyajikan out/
const http=require('http'),fs=require('fs'),path=require('path');
const OUT=process.argv[2]||require('path').join(require('os').tmpdir(),'itm-uji');const PORT=+process.argv[3]||8099;
const st={ix:{},docs:{},photos:{},people:[],fail:0,calls:[]};
// aturan gabung saat bentrok diambil langsung dari App2.gs supaya yang diuji kode server sebenarnya
const gs=fs.readFileSync(path.join(__dirname,'../server/App2.gs'),'utf8'),fn=n=>{const i=gs.indexOf('function '+n+'(');return gs.slice(i,gs.indexOf('\n}',i)+2)};
const keepNewer=new Function(fn('a2KeepEq_')+fn('a2KeepNewer_')+'return a2KeepNewer_')();
const tok=r=>'tok-'+r;
function auth(t,need){const r=String(t||'').replace('tok-','');if(!['admin','teknisi'].includes(r))throw new Error('AUTH: sesi tidak valid, silakan masuk lagi.');if(need==='admin'&&r!=='admin')throw new Error('Hanya Admin');return r}
const API={
 login(pin){if(pin==='8888')return{token:tok('admin'),role:'admin',exp:Date.now()+864e5};if(pin==='0000')return{token:tok('teknisi'),role:'teknisi',exp:Date.now()+864e5};throw new Error('PIN salah. Periksa lagi PIN dari Admin.')},
 pull(t,since){const role=auth(t);const docs=Object.keys(st.ix).filter(id=>!st.ix[id].del&&st.ix[id].upd>(+since||0)).map(id=>JSON.parse(st.docs[id]));return{role,at:Date.now(),docs,ids:Object.keys(st.ix).filter(id=>!st.ix[id].del),people:st.people}},
 push(t,doc,base){const role=auth(t);let e=st.ix[doc.id];if(!e){if(role!=='admin')throw new Error('Visit ini belum dibuat Admin di server.');e=st.ix[doc.id]={rev:0}}
  const old=st.docs[doc.id]?JSON.parse(st.docs[doc.id]):null,conflict=!!(old&&old._rev&&base!=null&&+base!==+old._rev);if(conflict)keepNewer(old,doc);
  if(role!=='admin'&&st.docs[doc.id]){const cur=JSON.parse(st.docs[doc.id]);['lamp','formSrc','esign','repDate', 'aprN', 'aprJ','hid', 'bastNo', 'bastTgl', 'bastN', 'bastJ', 'bastAl'].forEach(f=>{if(cur[f]!==undefined)doc[f]=cur[f];else delete doc[f]})}
  e.rev++;e.upd=Date.now();doc._rev=e.rev;doc._upd=e.upd;st.docs[doc.id]=JSON.stringify(doc);return{rev:e.rev,upd:e.upd,conflict}},
 photo(t,vid,meta,data){auth(t);if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');const id='F'+Object.keys(st.photos).length;st.photos[id]={data,meta,vid};return{id}},
 fileAdd(t,vid,meta,data){auth(t,'admin');if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');if(!/^data:application\/pdf/.test(data))throw new Error('Lampiran harus PDF.');const id='P'+Object.keys(st.photos).length;st.photos[id]={data,meta,vid};return{id}},
 // file besar per bagian, seperti App2.gs + uploadChunk/uploadFinish di Kode.gs
 fileStart(t,vid,meta){auth(t,'admin');if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');if(!(meta.size>0&&meta.size<=100*1048576))throw new Error('File lebih dari 100 MB.');const qid='U'+(++upn);up[qid]={vid,meta,total:meta.size,b:[],n:0};return{qid,part:PART}},
 filePart(t,qid,at,b64){auth(t,'admin');const u=up[qid];if(!u)throw new Error('Sesi upload berakhir. Ulangi penyimpanan.');if(gagal>0){gagal--;throw new Error('Pengiriman file terputus (503). Coba lagi.')}const b=Buffer.from(b64,'base64');if(at!==u.n)return{next:u.n};if(at+b.length<u.total&&b.length%262144)throw new Error('Potongan file tidak sesuai ukuran.');u.b.push(b);u.n+=b.length;return u.n>=u.total?{next:u.total,done:true}:{next:u.n}},
 fileEnd(t,qid){auth(t,'admin');const u=up[qid];if(!u||u.n<u.total)throw new Error('File belum lengkap diterima Google Drive.');const id='P'+Object.keys(st.photos).length;st.photos[id]={data:'',bin:Buffer.concat(u.b),meta:u.meta,vid:u.vid};delete up[qid];return{id}},
 fileGet(t,id,from){auth(t);const x=st.photos[id];if(x&&x.bin)return{b64:x.bin.subarray(from||0,(from||0)+PART).toString('base64'),total:x.bin.length};return{data:x?x.data:''}},
 photoGet(t,ids){auth(t);const o={};ids.forEach(i=>o[i]=st.photos[i]?st.photos[i].data:'');return o},
};
const PART=8*1048576,up={};let upn=0,gagal=0;
http.createServer((q,r)=>{
 if(q.url.startsWith('/__gagal')){gagal=+q.url.split('=')[1]||0;r.end('ok');return}
 if(q.url.startsWith('/__state')){r.end(JSON.stringify({ix:st.ix,docs:Object.fromEntries(Object.entries(st.docs).map(([k,v])=>[k,JSON.parse(v)])),photos:Object.fromEntries(Object.entries(st.photos).map(([k,v])=>[k,{meta:v.meta,vid:v.vid,len:(v.bin||v.data).length,sha:v.bin&&require('crypto').createHash('sha256').update(v.bin).digest('hex')}])),calls:st.calls}));return}
 if(q.method==='POST'&&q.url.startsWith('/api')){let b='';q.on('data',d=>b+=d);q.on('end',()=>{let out;try{const j=JSON.parse(b);st.calls.push(j.fn);out={ok:true,res:API[j.fn](...(j.args||[]))}}catch(e){out={ok:false,err:e.message}}
   r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Content-Type','application/json');r.end(JSON.stringify(out))});return}
 let f=path.join(OUT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream');r.end(d)})
}).listen(PORT,()=>console.log('mock on',PORT));
