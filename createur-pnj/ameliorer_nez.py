import json,gzip,zipfile,struct,sys

def patch(source,destination):
    with zipfile.ZipFile(source) as src:
        h=json.loads(src.read('pnj/donnees/corps.json'))
        b=bytearray(gzip.decompress(src.read('pnj/donnees/corps.bin')))
        p=struct.unpack_from('<'+'f'*(h['nv']*3),b,h['base'])
        c=h['cibles']['r:nezP:+']
        support=struct.unpack_from('<'+'H'*c[1],b,c[2])
        def smooth(t):
            t=max(0,min(1,t))
            return t*t*t*(10+t*(-15+6*t))
        weights=[]
        for i in sorted(set(support)):
            x,y,z=p[i*3:i*3+3]
            w=smooth((.15-abs(x))/.09)*smooth((y-6.84)/.10)*smooth((7.13-y)/.13)*smooth((z-1.54)/.10)
            if w>.0001: weights.append((i,w))
        assert weights
        for sign in [-1,1]:
            if len(b)%2: b.append(0)
            oi=len(b)
            b.extend(struct.pack('<'+'H'*len(weights),*(i for i,w in weights)))
            od=len(b)
            b.extend(struct.pack('<'+'h'*(3*len(weights)),*([0]*(2*len(weights))+[round(sign*w*32767) for i,w in weights])))
            h['cibles']['r:nezProjectionPointe:'+('+' if sign>0 else '-')]=[.035,len(weights),oi,od]
        h['reglages']=[r for r in h['reglages'] if r['k']!='nezProjectionPointe']
        h['reglages'].append(dict(k='nezProjectionPointe',r='nez',n='Projection de la pointe',m=1))
        with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as dst:
            for e in src.infolist():
                if e.filename=='pnj/MICRO_ETAPE_01.txt': continue
                dst.writestr(e,gzip.compress(b,mtime=0) if e.filename=='pnj/donnees/corps.bin' else json.dumps(h,ensure_ascii=False,separators=(',',':')).encode() if e.filename=='pnj/donnees/corps.json' else src.read(e))
            dst.writestr('pnj/MICRO_ETAPE_01.txt','Projection de la pointe : support du morph nezP existant, transition quintique, amplitude 0.035. Rendu non teste.')
    with zipfile.ZipFile(destination) as dst: assert dst.testzip() is None

if __name__=='__main__': patch(*sys.argv[1:])
