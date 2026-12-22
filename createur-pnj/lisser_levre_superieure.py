import gzip,json,zipfile,struct,sys

def patch(source,destination):
    with zipfile.ZipFile(source) as src:
        h=json.loads(src.read('pnj/donnees/corps.json')); b=bytearray(gzip.decompress(src.read('pnj/donnees/corps.bin'))); old=bytes(b)
        rv=struct.unpack_from('<'+'H'*h['nr'],b,h['rv']); o,k=h['parts']['corps']; t=struct.unpack_from('<'+'H'*k,b,o)
        adj=[set() for _ in range(h['nv'])]
        for a,c,d in zip(t[::3],t[1::3],t[2::3]):
            a,c,d=rv[a],rv[c],rv[d]
            for i,j in ((a,c),(c,d),(d,a)):
                if i!=j: adj[i].add(j);adj[j].add(i)
        for key in ('levreH','cupidon'):
            for sign in '-+':
                name='r:'+key+':'+sign; amp,n,oi,od=h['cibles'][name]; assert n>0
                ix=struct.unpack_from('<'+'H'*n,b,oi); raw=struct.unpack_from('<'+'h'*(3*n),b,od)
                w={i:tuple(raw[a*n+j] for a in range(3)) for j,i in enumerate(ix)}
                v={i:tuple(round(.8*u[a]+.2*sum(w.get(j,(0,0,0))[a] for j in adj[i])/max(1,len(adj[i]))) for a in range(3)) for i,u in w.items()}
                if len(b)%2:b.append(0)
                newoi=len(b);b.extend(struct.pack('<'+'H'*n,*ix));newod=len(b);b.extend(struct.pack('<'+'h'*(3*n),*(v[i][a] for a in range(3) for i in ix)))
                h['cibles'][name]=[amp,n,newoi,newod]
                assert any(v[i]!=w[i] for i in ix)
        assert b[:len(old)]==old
        with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as dst:
            for e in src.infolist():
                dst.writestr(e,gzip.compress(b,mtime=0) if e.filename=='pnj/donnees/corps.bin' else json.dumps(h,ensure_ascii=False,separators=(',',':')).encode() if e.filename=='pnj/donnees/corps.json' else src.read(e))
            dst.writestr('pnj/MICRO_ETAPE_08.txt','Lissage local des deux réglages existants des lèvre supérieure et de l’arc de Cupidon. Rendu non testé.')
    with zipfile.ZipFile(destination) as dst:assert dst.testzip() is None
if __name__=='__main__':patch(*sys.argv[1:])
