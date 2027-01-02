// Server tiruan: meniru App2.gs (login, pull, push, photo, photoGet) + menyajikan out/
const http=require('http'),fs=require('fs'),path=require('path');
const OUT=process.argv[2]||require('path').join(require('os').tmpdir(),'itm-uji');const PORT=+process.argv[3]||8099;
const st={ix:{},docs:{},photos:{},people:[],fail:0,calls:[]};
// aturan gabung saat bentrok diambil langsung dari App2.gs supaya yang diuji kode server sebenarnya
const gs=fs.readFileSync(path.join(__dirname,'../server/App2.gs'),'utf8'),fn=n=>{const i=gs.indexOf('function '+n+'(');return gs.slice(i,gs.indexOf('\n}',i)+2)};
const keepNewer=new Function(fn('a2KeepEq_')+fn('a2KeepNewer_')+'return a2KeepNewer_')();
const tok=r=>'tok-'+r;
function auth(t,need){const r=String(t||'').replace('tok-','');if(!['admin','teknisi'].includes(r))throw new Error('AUTH: sesi tidak valid, silakan masuk lagi.');if(need==='admin'&&r!=='admin')throw new Error('Hanya Admin');return r}
// nomor & arsip BAST: kode App2.gs dijalankan di atas Sheet & Drive tiruan
const KOL=['Nomor Surat','Tanggal Penerbitan Surat','Judul Surat','Ditujukan Kepada','Alamat (Baris 1)','Alamat (Baris 2)','Alamat (Baris 3)','Divisi Penerbitan Surat','Penandatangan Surat','Jabatan','Nama BAST Pekerjaan','ID Judul Surat','ID Dept. Penerbit','MM','YYYY',...['Merged Doc ID','Merged Doc URL','Link to merged Doc','Document Merge Status'].map(x=>x+' - Berita Acara Serah Terima')];
const brs=(no,t)=>KOL.map((k,i)=>[no,t,'SURAT TUGAS','PT LAMA'][i]||'');
const bast={on:true,sheet:[KOL,brs('',''),brs(25207,'2025-12-29'),brs(26208,'2026-03-02'),brs(26359,'2026-12-23'),brs(26359,'2026-12-23'),brs(26361,'2026-12-29')],arsip:{}};
const rng=(r,c,nr=1,nc=1)=>({getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>(bast.sheet[r-1+i]||[])[c-1+j]??'')),getValue:()=>bast.sheet[r-1][c-1],setValue:x=>{bast.sheet[r-1][c-1]=x},copyTo(){},getA1Notation:()=>String.fromCharCode(64+c)+r});
const lembar={getRange:rng,getLastRow:()=>bast.sheet.length,getLastColumn:()=>KOL.length,insertRowAfter:n=>bast.sheet.splice(n,0,KOL.map(()=>''))};
const it=a=>({hasNext:()=>a.length>0,next:()=>a.shift()}),dir=p=>({p,getFoldersByName:n=>it(p+'/'+n in bast.arsip?[dir(p+'/'+n)]:[]),createFolder:n=>{bast.arsip[p+'/'+n]=[];return dir(p+'/'+n)},getFilesByName:n=>it(bast.arsip[p].filter(x=>x===n)),createFile:b=>{const id='P'+Object.keys(st.photos).length;st.photos[id]={data:b.data,arsip:p.replace('Surat Keluar/','')+'/'+b.name};bast.arsip[p].push(b.name);return{getId:()=>id}}});
const ix2=()=>st.ix,G=new Function('PropertiesService','SpreadsheetApp','DriveApp','auth_','lock_','a2ReadIndex_','a2WriteIndex_','sub_','blobFromDataUrl_',['A2_BLN','A2_BAST'].map(n=>/^var .*$/m.exec(gs.slice(gs.indexOf('var '+n+' =')))[0]).join('\n')+['a2BastSheet_','a2BastNext_','a2BastAddr_','a2BastNo_','a2BastDir_','a2BastSimpan_','a2BastLink_'].map(fn).join('\n')+'return{no:a2BastNo_,dir:a2BastDir_,simpan:a2BastSimpan_,link:a2BastLink_,next:a2BastNext_}')(
 {getScriptProperties:()=>({getProperty:()=>bast.on?'ada':null})},{openById:()=>({getSheetByName:()=>lembar}),flush(){},CopyPasteType:{}},{getFolderById:()=>dir('Surat Keluar'),getFileById:id=>({setTrashed(){const p=st.photos[id].arsip,i=p.lastIndexOf('/'),a=bast.arsip['Surat Keluar/'+p.slice(0,i)];a.splice(a.indexOf(p.slice(i+1)),1)},getName:()=>st.photos[id].arsip.split('/').pop(),getUrl:()=>'https://drive.contoh/'+id})},auth,()=>({releaseLock(){}}),ix2,()=>{},(p,n)=>{const i=p.getFoldersByName(n);return i.hasNext()?i.next():p.createFolder(n)},(data,name)=>({data,name}));
const arsip=(m,vid)=>{if(m.kind!=='bast')return'';try{const t=G.dir(m,vid);bast.arsip[t.dir.p].push(t.name);return t.arsip}catch(e){return''}};
const API={
 bastNo(t,vid,d){return G.no(t,vid,d)},
 bastSimpan(t,vid,m,data){return G.simpan(t,vid,m,data)},
 login(pin){if(pin==='8888')return{token:tok('admin'),role:'admin',exp:Date.now()+864e5};if(pin==='0000')return{token:tok('teknisi'),role:'teknisi',exp:Date.now()+864e5};throw new Error('PIN salah. Periksa lagi PIN dari Admin.')},
 pull(t,since){const role=auth(t);const docs=Object.keys(st.ix).filter(id=>!st.ix[id].del&&st.ix[id].upd>(+since||0)).map(id=>JSON.parse(st.docs[id]));return{role,at:Date.now(),docs,ids:Object.keys(st.ix).filter(id=>!st.ix[id].del),people:st.people}},
 remove(t,id){auth(t,'admin');if(st.ix[id]){st.ix[id].del=true;st.ix[id].upd=Date.now()}return{ok:true}},
 push(t,doc,base){const role=auth(t);let e=st.ix[doc.id];if(!e){if(role!=='admin')throw new Error('Visit ini belum dibuat Admin di server.');e=st.ix[doc.id]={rev:0}}
  const old=st.docs[doc.id]?JSON.parse(st.docs[doc.id]):null,conflict=!!(old&&old._rev&&base!=null&&+base!==+old._rev);if(conflict)keepNewer(old,doc);
  if(role!=='admin'&&st.docs[doc.id]){const cur=JSON.parse(st.docs[doc.id]);['lamp','formSrc','esign','repDate', 'aprN', 'aprJ','hid', 'bastNo', 'bastTgl', 'bastPub', 'bastN', 'bastJ', 'bastAl', 'bastArs', 'jad', 'prev'].forEach(f=>{if(cur[f]!==undefined)doc[f]=cur[f];else delete doc[f]})}
  e.rev++;e.upd=Date.now();doc._rev=e.rev;doc._upd=e.upd;st.docs[doc.id]=JSON.stringify(doc);return{rev:e.rev,upd:e.upd,conflict}},
 photo(t,vid,meta,data){auth(t);if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');const id='F'+Object.keys(st.photos).length;st.photos[id]={data,meta,vid};return{id}},
 fileAdd(t,vid,meta,data){auth(t,'admin');if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');if(!/^data:application\/pdf/.test(data))throw new Error('Lampiran harus PDF.');const id='P'+Object.keys(st.photos).length,a=arsip(meta,vid);st.photos[id]={data,meta,vid,arsip:a};if(a)G.link(id);return{id,arsip:a}},
 // file besar per bagian, seperti App2.gs + uploadChunk/uploadFinish di Kode.gs
 fileStart(t,vid,meta){auth(t,'admin');if(!st.ix[vid])throw new Error('Visit belum tersimpan di server.');if(!(meta.size>0&&meta.size<=100*1048576))throw new Error('File lebih dari 100 MB.');const qid='U'+(++upn);const a=arsip(meta,vid);up[qid]={vid,meta,total:meta.size,b:[],n:0,arsip:a};return{qid,part:PART,arsip:a}},
 filePart(t,qid,at,b64){auth(t,'admin');const u=up[qid];if(!u)throw new Error('Sesi upload berakhir. Ulangi penyimpanan.');if(gagal>0){gagal--;throw new Error('Pengiriman file terputus (503). Coba lagi.')}const b=Buffer.from(b64,'base64');if(at!==u.n)return{next:u.n};if(at+b.length<u.total&&b.length%262144)throw new Error('Potongan file tidak sesuai ukuran.');u.b.push(b);u.n+=b.length;return u.n>=u.total?{next:u.total,done:true}:{next:u.n}},
 fileEnd(t,qid){auth(t,'admin');const u=up[qid];if(!u||u.n<u.total)throw new Error('File belum lengkap diterima Google Drive.');const id='P'+Object.keys(st.photos).length;st.photos[id]={data:'',bin:Buffer.concat(u.b),meta:u.meta,vid:u.vid,arsip:u.arsip};if(u.arsip)G.link(id);delete up[qid];return{id}},
 fileGet(t,id,from){auth(t);const x=st.photos[id];if(x&&x.bin)return{b64:x.bin.subarray(from||0,(from||0)+PART).toString('base64'),total:x.bin.length};return{data:x?x.data:''}},
 photoGet(t,ids){auth(t);const o={};ids.forEach(i=>o[i]=st.photos[i]?st.photos[i].data:'');return o},
};
const PART=8*1048576,up={};let upn=0,gagal=0;
http.createServer((q,r)=>{
 if(q.url.startsWith('/__gagal')){gagal=+q.url.split('=')[1]||0;r.end('ok');return}
 if(q.url.startsWith('/__state')){r.end(JSON.stringify({ix:st.ix,docs:Object.fromEntries(Object.entries(st.docs).map(([k,v])=>[k,JSON.parse(v)])),photos:Object.fromEntries(Object.entries(st.photos).map(([k,v])=>[k,{meta:v.meta,vid:v.vid,len:(v.bin||v.data).length,sha:v.bin&&require('crypto').createHash('sha256').update(v.bin).digest('hex')}])),calls:st.calls,bast:{sheet:bast.sheet,arsip:bast.arsip}}));return}
 if(q.url.startsWith('/__hapusbaris')){bast.sheet.pop();r.end('ok');return}
 if(q.url.startsWith('/__arsip')){bast.on=q.url.endsWith('=1');r.end('ok');return}
 if(q.url.startsWith('/__nomor')){const u=new URL(q.url,'http://x').searchParams;r.end(String(G.next(u.get('n').split(','),u.get('t'))));return}
 if(q.method==='POST'&&q.url.startsWith('/api')){let b='';q.on('data',d=>b+=d);q.on('end',()=>{let out;try{const j=JSON.parse(b);st.calls.push(j.fn);out={ok:true,res:API[j.fn](...(j.args||[]))}}catch(e){out={ok:false,err:e.message}}
   r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Content-Type','application/json');r.end(JSON.stringify(out))});return}
 let f=path.join(OUT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream');r.end(d)})
}).listen(PORT,()=>console.log('mock on',PORT));
