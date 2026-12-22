import json,gzip,zipfile,struct,sys

def patch(source,destination):
    with zipfile.ZipFile(source) as src:
        h=json.loads(src.read('pnj/donnees/corps.json')); b=bytearray(gzip.decompress(src.read('pnj/donnees/corps.bin'))); old=bytes(b)
        key='paupiereReliefBas'; assert not any(r['k']==key for r in h['reglages'])
        p=struct.unpack_from('<'+'f'*(h['nv']*3),b,h['base'])
        support=set()
        for k in ('cernes','yeuxO'):
            for s in '-+':
                _,n,o,_=h['cibles']['r:'+k+':'+s];support.update(struct.unpack_from('<'+'H'*n,b,o))
        def smooth(t):
            t=max(0,min(1,t));return t*t*t*(10+t*(-15+6*t))
        weights=[]
        for i in sorted(support):
            if i>=h['nv']:continue
            x,y,z=p[3*i:3*i+3]
            w=smooth((abs(x)-.17)/.07)*smooth((.48-abs(x))/.08)*smooth((y-7.12)/.05)*smooth((7.24-y)/.045)*smooth((z-1.30)/.07)
            if w>.0001:weights.append((i,w))
        n=len(weights);assert n>0
        for s in (-1,1):
            if len(b)%2:b.append(0)
            oi=len(b);b.extend(struct.pack('<'+'H'*n,*(i for i,w in weights)));od=len(b)
            b.extend(struct.pack('<'+'h'*(3*n),*([0]*(2*n)+[round(s*w*32767) for i,w in weights])))
            h['cibles']['r:'+key+':'+('+' if s>0 else '-')]=[.012,n,oi,od]
        h['reglages'].append(dict(k=key,r='yeux',n='Relief de la paupière inférieure',m=1));assert b[:len(old)]==old
        with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as dst:
            for e in src.infolist():
                dst.writestr(e,gzip.compress(b,mtime=0) if e.filename=='pnj/donnees/corps.bin' else json.dumps(h,ensure_ascii=False,separators=(',',':')).encode() if e.filename=='pnj/donnees/corps.json' else src.read(e))
            dst.writestr('pnj/MICRO_ETAPE_05.txt','Relief de la paupière inférieure, neutre par défaut. Rendu non testé.')
    with zipfile.ZipFile(destination) as dst:assert dst.testzip() is None
    print(n,max(w for i,w in weights))
if __name__=='__main__':patch(*sys.argv[1:])
