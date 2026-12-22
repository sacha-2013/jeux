import gzip,json,zipfile,struct,sys,math

def patch(source,destination):
    with zipfile.ZipFile(source) as src:
        h=json.loads(src.read('pnj/donnees/corps.json')); b=bytearray(gzip.decompress(src.read('pnj/donnees/corps.bin'))); old=bytes(b)
        n=h['nv']; p=list(struct.iter_unpack('<fff',b[h['base']:h['base']+12*n])); rv=struct.unpack_from('<'+'H'*h['nr'],b,h['rv']); o,k=h['parts']['corps']; t=struct.unpack_from('<'+'H'*k,b,o)
        adj=[set() for _ in p]
        for a,c,d in zip(t[::3],t[1::3],t[2::3]):
            a,c,d=rv[a],rv[c],rv[d]
            for i,j in ((a,c),(c,d),(d,a)):
                if i!=j: adj[i].add(j);adj[j].add(i)
        c=h['cibles']['r:narinesHauteur:+']; m=c[1]; ix=struct.unpack_from('<'+'H'*m,b,c[2]); dy=struct.unpack_from('<'+'h'*m,b,c[3]+2*m)
        w={i:v/32767 for i,v in zip(ix,dy)}
        def zone(i):
            x,y,z=p[i];return .04<abs(x)<.19 and 6.82<y<6.95 and 1.48<z<1.66
        for _ in range(3):
            w={i:.55*v+.45*sum(w.get(j,0) for j in adj[i])/max(1,len(adj[i])) for i,v in w.items() if zone(i)}
        for _ in range(8):
            w={i:min(v,min((w.get(j,0)+.20*math.dist(p[i],p[j])/.022 for j in adj[i]),default=v)) for i,v in w.items()}
        ix=sorted(w); m=len(ix)
        for sign in (-1,1):
            if len(b)%2:b.append(0)
            oi=len(b);b.extend(struct.pack('<'+'H'*m,*ix));od=len(b)
            b.extend(struct.pack('<'+'h'*(3*m),*([0]*m+[round(sign*w[i]*32767) for i in ix]+[0]*m)))
            h['cibles']['r:narinesHauteur:'+('+' if sign>0 else '-')]=[.022,m,oi,od]
        assert b[:len(old)]==old
        with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as dst:
            for e in src.infolist():
                if e.filename=='pnj/MICRO_ETAPE_02.txt':continue
                dst.writestr(e,gzip.compress(b,mtime=0) if e.filename=='pnj/donnees/corps.bin' else json.dumps(h,ensure_ascii=False,separators=(',',':')).encode() if e.filename=='pnj/donnees/corps.json' else src.read(e))
            dst.writestr('pnj/MICRO_ETAPE_02.txt','Lissage topologique des ailes du nez, limitation des gradients locaux. Rendu non teste.')
    with zipfile.ZipFile(destination) as dst:assert dst.testzip() is None
    print(m, max(w.values()), max(abs(v-w.get(j,0))*.022/max(math.dist(p[i],p[j]),1e-9) for i,v in w.items() for j in adj[i]))
if __name__=='__main__':patch(*sys.argv[1:])
