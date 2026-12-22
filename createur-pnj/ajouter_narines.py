import json,gzip,zipfile,struct,sys

def patch(source,destination):
    with zipfile.ZipFile(source) as src:
        h=json.loads(src.read('pnj/donnees/corps.json'))
        b=bytearray(gzip.decompress(src.read('pnj/donnees/corps.bin')))
        assert 'r:narinesHauteur:+' not in h['cibles']
        p=struct.unpack_from('<'+'f'*(h['nv']*3),b,h['base'])
        support=set()
        for sign in '-+':
            c=h['cibles']['r:narines:'+sign]
            support.update(struct.unpack_from('<'+'H'*c[1],b,c[2]))
        def smooth(t):
            t=max(0,min(1,t));return t*t*t*(10+t*(-15+6*t))
        weights=[]
        for i in sorted(support):
            x,y,z=p[3*i:3*i+3]
            w=smooth((abs(x)-.045)/.055)*smooth((.18-abs(x))/.04)*smooth((y-6.823)/.035)*smooth((6.95-y)/.05)*smooth((z-1.48)/.045)*smooth((1.65-z)/.045)
            if w>.0001: weights.append((i,w))
        assert weights
        for sign in [-1,1]:
            if len(b)%2:b.append(0)
            oi=len(b); n=len(weights)
            b.extend(struct.pack('<'+'H'*n,*(i for i,w in weights)))
            od=len(b)
            b.extend(struct.pack('<'+'h'*(3*n),*([0]*n+[round(sign*w*32767) for i,w in weights]+[0]*n)))
            h['cibles']['r:narinesHauteur:'+('+' if sign>0 else '-')]=[.022,n,oi,od]
        h['reglages'].append(dict(k='narinesHauteur',r='nez',n='Hauteur des ailes du nez',m=1))
        with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as dst:
            for e in src.infolist():
                dst.writestr(e,gzip.compress(b,mtime=0) if e.filename=='pnj/donnees/corps.bin' else json.dumps(h,ensure_ascii=False,separators=(',',':')).encode() if e.filename=='pnj/donnees/corps.json' else src.read(e))
            dst.writestr('pnj/MICRO_ETAPE_02.txt','Hauteur des ailes du nez : morph local, neutre par defaut. Largeur existante conservee. Rendu non teste.')
    with zipfile.ZipFile(destination) as dst: assert dst.testzip() is None
    print(len(weights),max(w for i,w in weights))
if __name__=='__main__':patch(*sys.argv[1:])
