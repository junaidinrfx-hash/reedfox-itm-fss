# Pasang draf yang belum disetujui untuk dipasang: python3 _dev/draft/pasang.py _dev/draft/<nama>.json
# Isi draf: {file: [[teks lama, teks baru], ...]}. Berhenti tanpa mengubah apa pun bila ada teks lama yang tidak cocok.
# Sesudahnya: terser report-engine.src.js, build.py, semua e2e (lihat _dev/README.md).
import json,sys
D=json.load(open(sys.argv[1]));H={}
for f,L in D.items():
    s=open(f).read()
    for a,b in L:
        assert s.count(a)==1,(f,a[:80]);s=s.replace(a,b)
    H[f]=s
for f,s in H.items():open(f,'w').write(s)
print('terpasang:',', '.join(H))
