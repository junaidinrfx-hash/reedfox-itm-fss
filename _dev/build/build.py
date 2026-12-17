#!/usr/bin/env python3
"""Bangun web app ReedFOX ITM FSS dari prototipe (/home/user/proto/index.html).
Hasil: /home/user/web/out/ (index.html, config.js, manifest, sw.js, ikon)."""
import os, re, shutil, sys, json, hashlib
SRC = '/home/user/proto/index.html'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/user/web/out'
API = os.environ.get('ITM_API', '')
s = open(SRC, encoding='utf-8').read()

def R(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (a[:80], c)
    s = s.replace(a, b)

def RX(pat, rep, n=1):
    global s
    s2, c = re.subn(pat, rep, s, flags=re.S)
    assert c == n, (pat[:80], c)
    s = s2

# 1. kunci penyimpanan baru (terpisah dari prototipe)
R("const KEY='pmr-proto-bri-v4';", "const KEY='reedfox-itm-v1';")
# 2. tanpa data demo
RX(r"return \{visits:\[k3,prev\],people:\[", "return {visits:[],people:[")
RX(r"(function schedAll\(\)\{return \[\.\.\.DB\.visits\.map\([^\n]*?\)\),)\n\{site:'Menara.*?st:'sched'\}\]", r"\1]")
# 3. login lewat server
RX(r"if\(S\.pin\.length===4\)\{if\(S\.pin==='0000'\).*?toast\('PIN salah\. Demo: 0000 atau 8888'\)\}", "if(S.pin.length===4){return AUTH.login(S.pin)}")
R("pinok(){if(S.pin.length<4)return toast('Masukkan 4 digit PIN');}", "pinok(){if(S.pin.length<4)return toast('Masukkan 4 digit PIN');AUTH.login(S.pin)}")
R("pinhelp(){toast('Hubungi Admin. Demo: Teknisi 0000 · Admin 8888')}", "pinhelp(){toast('Lupa PIN? Hubungi Admin.')}")
R("logout(){S.role=null;go('login')}", "logout(){AUTH.logout();S.role=null;go('login')}")
# 4. foto disimpan di perangkat (IndexedDB), DB hanya menyimpan referensi
R("res(c.toDataURL('image/jpeg',.7))", "res(PH.put(c.toDataURL('image/jpeg',.8)))")
R("const m=480,k=Math.min(1,m/Math.max(im.width,im.height))", "const m=1024,k=Math.min(1,m/Math.max(im.width,im.height))")
# 5. simpan → antre kirim ke server
R("const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('Memori browser penuh, foto terakhir tidak tersimpan.')}};",
  "const rawSave=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('Memori perangkat penuh, data terakhir tidak tersimpan.')}};const save=()=>{rawSave();SYNC.touch()};")
RX(r"(DB\.visits\.unshift\(\{id,client:p\.client.*?\)\}\);)\nsave\(\);", r"\1\nSYNC.mark(id);save();")
# 6. setelah render: tampilkan foto dari perangkat/server + status sinkron
R("app.innerHTML=(VIEWS[S.view]||VIEWS.home)()+(S.sheet?sheet():'');fitDocs();", "app.innerHTML=(VIEWS[S.view]||VIEWS.home)()+(S.sheet?sheet():'');fitDocs();PH.hydrate().then(()=>fitDocs());SYNC.paint();")
# 7. tanpa panel demo & foto demo
R("demoBox.checked=localStorage.getItem(DEMOK)!=='0';", "demoBox.checked=false;")
k = s.find('</style>'); s = s[:k] + '#sidet,#side{display:none!important}\n#wrap{padding:0!important}#app,#app.wide{width:100%!important;height:100vh!important;height:100dvh!important;border-radius:0!important;box-shadow:none!important}\n#app:not(.wide) main.hb,#app:not(.wide) header.apb{padding-left:max(16px,calc((100% - 1120px)/2))!important;padding-right:max(16px,calc((100% - 1120px)/2))!important}\n#app.wide main,#app.wide>header{padding-left:max(16px,calc((100% - 1280px)/2));padding-right:max(16px,calc((100% - 1280px)/2))}\n.g4{font-size:11px;color:#B8BDD6;margin-top:2px}.g4.on{color:#8FD3B0}\n.lgbusy{font-size:12px;color:var(--muted);margin-top:8px}\n' + s[k:]
# 8. nama & status di header teknisi
R("return apbar('Budiman','Tim Teknisi','B')", "const _ld=(act[0]&&act[0].lead)||'';return apbar(_ld?_ld.split(' ')[0]:'Tim Teknisi','Tim Teknisi',(_ld||'T').charAt(0))")
R("<div class=\"g3\">${fdateL()} · ${role}</div></div></header>`}", "<div class=\"g3\">${fdateL()} · ${role}</div><div class=\"g4\" data-sync></div></div></header>`}")
R("<div class=\"g2\">Atyka Apriliani</div><div class=\"g3\">${fdateL()}</div></div>", "<div class=\"g2\">Atyka Apriliani</div><div class=\"g3\">${fdateL()}</div><div class=\"g4\" data-sync></div></div>")
RX(r'<span class="apav lg">B</span><div><div class="hs" style="margin:0">Budiman Setiansah</div><div class="am" style="font-size:12px">Lead Technician · PT ReedFOX Ultimate Indonesia</div></div>',
   '<span class="apav lg">T</span><div><div class="hs" style="margin:0">Tim Teknisi</div><div class="am" style="font-size:12px">PT ReedFOX Ultimate Indonesia</div></div>')
R('<span class="grow">Penyimpanan data</span><span class="am">Di perangkat${on?\'\':\' · offline\'}</span>', '<span class="grow">Sinkron data</span><span class="am" data-sync></span>')
R("title=\"${on?'Online · data tersimpan di perangkat':'Offline · data tersimpan di perangkat'}\"", "title=\"${on?'Online':'Offline'}\"")
# 9. login: tanda sedang memeriksa
R('<div class="lg3f">Lupa PIN?', '${S.busy?\'<div class="lgbusy">Memeriksa PIN…</div>\':\'\'}<div class="lg3f">Lupa PIN?')
# 10. kepala dokumen: manifest, ikon, service worker
R('<title>Prototipe PM Report System</title>', '<title>ReedFOX ITM FSS</title>');R('<title>', '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#1C2143"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ReedFOX ITM"><link rel="apple-touch-icon" href="icon-192.png"><link rel="icon" href="icon-192.png"><script>window.ITM_CONFIG={api:%s};</script>\n<title>')
s = s.replace('window.ITM_CONFIG={api:%s};', 'window.ITM_CONFIG={api:'+json.dumps(API)+'};', 1)
sync = open('/home/user/web/src/sync.js', encoding='utf-8').read()
R("<script>\n{\nconst FM=", "<script>\n{\n" + sync + "\nconst FM=")
boot = "render();\nwindow.__itm={get S(){return S},get DB(){return DB},SYNC,AUTH,PH};\n(()=>{if(AUTH.token()){const s=AUTH.ses();S.role=ROLEMAP[s.role];go(S.role==='admin'?'ahome':'home');SYNC.start()}})();\nif('serviceWorker' in navigator&&/github\\.io$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});\n}\n\nconst DEMOK="
R("render();\n}\n\nconst DEMOK=", boot)
# sisa kata demo yang terlihat
for bad in ['Demo: ', 'PIN demo']:
    assert bad not in s, bad

os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(s)
open(os.path.join(OUT, 'config.js'), 'w').write('window.ITM_CONFIG={api:%s};\n' % json.dumps(API))
ver = hashlib.md5(s.encode()).hexdigest()[:10]
open(os.path.join(OUT, 'manifest.webmanifest'), 'w').write(json.dumps({
    "name": "ReedFOX ITM FSS", "short_name": "ReedFOX ITM", "start_url": "./", "scope": "./", "display": "standalone",
    "background_color": "#FFFFFF", "theme_color": "#1C2143", "orientation": "any",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1))
open(os.path.join(OUT, 'sw.js'), 'w').write("""const C='itm-%s',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
""" % ver)
for n in ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
    shutil.copy('/home/user/web/icons/' + n, os.path.join(OUT, n))
open(os.path.join(OUT, '.nojekyll'), 'w').write('')
print('OK', OUT, len(s), ver)
