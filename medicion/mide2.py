# mide.py figura nivel semilla -> corre la app real con una IA simulada que se equivoca y califica contra las piezas verdaderas
import sys,json,base64,os,random,math,time,pathlib,numpy as np,cv2
from shapely.geometry import Polygon,box
from shapely import affinity as af
from shapely.ops import unary_union
from playwright.sync_api import sync_playwright
import fig
nom,niv,sem=sys.argv[1],sys.argv[2],int(sys.argv[3]);tag=f'{nom}_{niv}_{sem}';out=pathlib.Path('r');out.mkdir(exist_ok=True)
PORT=os.environ.get('PORT','8123')
# caja: desvío en milésimas · mal: número equivocado · olvida: pieza no listada · warp: deformación del contorno · rev: qué tanto nota los errores
E=dict(perfecta=dict(caja=0,mal=0,olvida=0,warp=0,rev=1),normal=dict(caja=9,mal=.08,olvida=.07,warp=.018,rev=.7),mala=dict(caja=18,mal=.18,olvida=.14,warp=.035,rev=.5),pesima=dict(caja=28,mal=.35,olvida=.22,warp=.07,rev=.35))[niv]
R=random.Random(sem*1000+hash(nom)%1 )
W,H,F=fig.TODAS[nom]();
def limpio(p):return max(p.geoms,key=lambda q:q.area) if p.geom_type=='MultiPolygon' else p
G=[]
for i,(n,f,c,p) in enumerate(F):
    v=p.difference(unary_union([q[3] for q in F[i+1:]])) if i<len(F)-1 else p;v=v.intersection(box(0,0,W,H));G.append(dict(i=i,nombre=n,figura=f,color=c,p=p,v=v,area=p.area))
ESC=1200/max(W,H);assert abs(ESC-1)<1e-6
def ras(p):
    m=np.zeros((H+80,W+80),np.uint8)
    for q in (p.geoms if hasattr(p,'geoms') else [p]):
        if q.geom_type!='Polygon' or q.is_empty:continue
        cv2.fillPoly(m,[np.int32((np.array(q.exterior.coords)+40)*8)],1,shift=3)
        for h in q.interiors:cv2.fillPoly(m,[np.int32((np.array(h.coords)+40)*8)],0,shift=3)
    return m.astype(bool)
for g in G:g['mv']=ras(g['v']);g['mp']=ras(g['p'])
OJO=('Pestaña','Ojo','Iris','Pupila','Brillo')
def iou(a,b):
  return float(_iou(a,b))
def _iou(a,b):
    u=(a|b).sum();return (a&b).sum()/u if u else 0
def mil(p):x0,y0,x1,y1=p.bounds;s=E['caja'];return [round(max(0,min(1000,v+R.gauss(0,s)*k))) for v,k in zip((y0/H*1000,x0/W*1000,y1/H*1000,x1/W*1000),(1,)*4)]
def forma(g):
    if 'ondas' in g['nombre']:return 'ondas'
    a=g['p'];r=a.minimum_rotated_rectangle;return 'ovalo' if abs(a.area/(r.area*math.pi/4)-1)<.02 and len(a.exterior.coords)>60 and g['nombre'] not in('Cabeza','Cuerpo','Panza') and iou(g['mp'],ras(af.rotate(af.scale(fig.el(0,0,1),*[ (a.bounds[2]-a.bounds[0])/2,(a.bounds[3]-a.bounds[1])/2]),0).__class__(af.translate(af.scale(fig.el(0,0,1),(a.bounds[2]-a.bounds[0])/2,(a.bounds[3]-a.bounds[1])/2),(a.bounds[0]+a.bounds[2])/2,(a.bounds[1]+a.bounds[3])/2))))>.97 else 'libre'
def chueco(p,n):
    p=limpio(p);L=p.exterior.length;x0,y0,x1,y1=p.bounds;t=max(x1-x0,y1-y0);s=E['warp']*t;cx,cy=(x0+x1)/2,(y0+y1)/2;dx,dy=R.gauss(0,s*.6),R.gauss(0,s*.6);k=1+R.gauss(0,E['warp'])
    am=[(R.gauss(0,s*.55),R.random()*6.28,m) for m in (2,3,5,7)];o=[]
    q=p.simplify(t*.006).exterior.coords[:-1] if len(p.simplify(t*.006).exterior.coords)<=n else [p.exterior.interpolate(L*i/n).coords[0] for i in range(n)]
    if len(q)<12:q=[p.exterior.interpolate(L*i/24).coords[0] for i in range(24)]
    for x,y in q:
        a=math.atan2(y-cy,x-cx);r=sum(A*math.sin(m*a+f) for A,f,m in am);o.append((cx+(x-cx)*k+dx+r*math.cos(a)+R.gauss(0,s*.12),cy+(y-cy)*k+dy+r*math.sin(a)+R.gauss(0,s*.12)))
    return o
def en(P,v):x,y,w,h=v;return [[round((b-y)*1000/h),round((a-x)*1000/w)] for a,b in P]
def datos(g):return dict(figura=g['figura'],nombre=g['nombre'],color=(g['color'] if R.random()>E['mal']*.5 else R.choice(sorted(COL))) if g['color'] in COL else '',cantidad=1,nota='',caja=mil(g['v']),forma=forma(g),tapada=g['v'].area<g['p'].area*.97)
S=[];COL=set();omit=set();log=[]
def sil(pg):
    for m in pg.evaluate('''()=>__motor.S.map(m=>{const b=new Uint8Array(Math.ceil(m.F.length/8));for(let i=0;i<m.F.length;i++)if(m.F[i])b[i>>3]|=1<<(i&7);let t='';for(const v of b)t+=String.fromCharCode(v);return{num:m.num,x:m.x,y:m.y,w:m.w,h:m.h,q:m.q,firme:m.firme,n:m.n,nota:m.nota,c:m.c,c2:m.c2,color:m.color,F:btoa(t)}})''')[len(S):]:
        a=np.unpackbits(np.frombuffer(base64.b64decode(m['F']),np.uint8),bitorder='little')[:m['w']*m['h']].reshape(m['h'],m['w']).astype(bool);M=np.zeros((H+80,W+80),bool);M[m['y']+40:m['y']+40+m['h'],m['x']+40:m['x']+40+m['w']]=a;S.append((m,M))
def elige(g):
    b=[];tot=g['mv'].sum();k=sorted(((iou(M,g['mv']),m['num']) for m,M in S),reverse=True)
    if k and k[0][0]>.55:b=[k[0][1]]
    else:  # pedazos
        for m,M in S:
            z=(M&g['mv']).sum()
            if z>M.sum()*.85 and z>tot*.08:b.append(m['num'])
    if R.random()<E['mal']:b=[] if R.random()<.4 else ([k[1][1]] if len(k)>1 and k[1][0]>.05 else [])
    return b
def piezas(pg):
    L=pg.evaluate('()=>{const k=__dibujo.W/'+str(W)+';return __dibujo.P.map((p,i)=>({i,nombre:p.nombre,figura:p.figura,c:p.curvas?p.curvas.map(L=>L.map(([x,y])=>[x/k,y/k])):null,igual:p.igual?__dibujo.P.indexOf(p.igual):-1}))}')
    for p in L:
        if p['c']:
            q=Polygon(p['c'][0]).buffer(0)
            for h in p['c'][1:]:
                z=Polygon(h).buffer(0);q=q.difference(z) if q.contains(z.representative_point()) else q.union(z)
            p['p']=q;p['m']=ras(q)
        else:p['p']=p['m']=None
    return L
def casa(L,key='mp',min_=.12):
    q=sorted(((iou(p['m'],g[key]),p['i'],g['i']) for p in L if p['m'] is not None for g in G),reverse=True);a={};b={}
    for s,i,j in q:
        if s<min_:break
        if i in a or j in b:continue
        a[i]=(j,s);b[j]=(i,s)
    return a,b
def regs(pg):
    k=W/pg.evaluate('()=>__dibujo.W');out=[]
    for m in pg.evaluate('''()=>__dibujo.R.map(m=>{let t='';for(let i=0;i<m.F.length;i+=30000)t+=String.fromCharCode.apply(null,m.F.subarray(i,i+30000));return{num:m.num,x:m.x,y:m.y,w:m.w,h:m.h,F:btoa(t)}})'''):
        a=np.frombuffer(base64.b64decode(m['F']),np.uint8).reshape(m['h'],m['w']);a=cv2.resize(a,(max(1,round(m['w']*k)),max(1,round(m['h']*k))),interpolation=cv2.INTER_NEAREST).astype(bool);Z=np.zeros((H+80,W+80),bool);x0,y0=round(m['x']*k)+40,round(m['y']*k)+40;h_,w_=min(a.shape[0],H+80-y0),min(a.shape[1],W+80-x0);Z[y0:y0+h_,x0:x0+w_]=a[:h_,:w_];out.append((m['num'],Z))
    return out
DUE={}
def resp(pg,t,n):
    global COL
    if 'Junta los pedazos' in t:
        COL.update(pg.evaluate('()=>__dibujo.colores'));R=regs(pg);ids={};P=[];bo=[];fo=[]
        for g in G:
            if R_.random()<E['olvida'] and g['nombre'] not in('Cara','Cuerpo','Cabeza','Base'):omit.add(g['i'])
        for num,Z in R:
            n=Z.sum();best=max(G,key=lambda g:(Z&g['mv']).sum());f=(Z&best['mv']).sum()/max(1,n)
            if f<.5:fo.append(num);continue
            DUE[num]=best['i']
            if R_.random()<E['mal']*.5:  # pedazo puesto en otra pieza vecina
                vec=[g for g in G if g is not best and (np.roll(Z,6,0)&g['mv']).sum()+(np.roll(Z,-6,1)&g['mv']).sum()>0]
                if vec:best=R_.choice(vec)
            if best['i'] in omit:continue
            if best['i'] not in ids:
                d=datos(best);d['id']=len(P)+1;d['pedazos']=[];d['igual_a']=0;ids[best['i']]=d;P.append(d)
            ids[best['i']]['pedazos'].append(num)
        P.sort(key=lambda d:[g['i'] for g in G if ids.get(g['i']) is d][0])
        for k_,d in enumerate(P):d['id']=k_+1
        for gi,d in ids.items():
            g=G[gi]
            for q in G[:gi]:
                if q['i'] in ids and q['nombre']==g['nombre'] and q['figura']==g['figura'] and abs(q['area']/g['area']-1)<.02:d['igual_a']=ids[q['i']]['id'];break
        if R_.random()<E['mal']:P.append(dict(datos(R_.choice(G)),nombre='Pieza inventada',id=len(P)+1,pedazos=[],igual_a=0))
        log.append('SIMV inventario %d piezas, %d pedazos, olvidadas %s'%(len(P),len(R),[G[i]['nombre'] for i in omit]));return dict(piezas=P,bordados=[],fondo=fo)
    if 'Revisa como lo haría Gaby' in t:
        cur=pg.evaluate('()=>__dibujo.P.map(p=>({k:p.nombre+"|"+p.figura,ped:p.ped.map(m=>m.num)}))');o=[]
        keys=[c['k'] for c in cur]
        for i,c in enumerate(cur):
            for num in c['ped']:
                gi=DUE.get(num)
                if gi is None:continue
                g=G[gi];k_=g['nombre']+'|'+g['figura']
                if k_==c['k'] or R_.random()>E['rev']:continue
                if k_ in keys:
                    j=keys.index(k_)
                    if j!=i:o.append(dict(n=num,a=j+1))
                else:o.append(dict(datos(g),n=num,a=0,despues_de=i))
        return dict(cambios=o)
    if 'quedaron sin pieza' in t:
        L=pg.evaluate('()=>__dibujo.P.map(p=>p.nombre+"|"+p.figura)');nums=[int(x) for x in t.split('quedaron sin pieza:')[1].split('.')[0].split(',') if x.strip()];o=[];hechos={}
        for num in nums:
            gi=DUE.get(num)
            if gi is None or R_.random()>E['rev']:o.append(dict(n=num,es='fondo') if gi is None else dict(n=num,es='nada'));continue
            g=G[gi];k_=g['nombre']+'|'+g['figura']
            if k_ in L and gi not in omit:o.append(dict(n=num,es='de',de=L.index(k_)+1))
            else:
                prev=[L.index(G[j]['nombre']+'|'+G[j]['figura'])+1 for j in range(gi) if G[j]['nombre']+'|'+G[j]['figura'] in L and G[j]['p'].intersects(g['p'])];o.append(dict(datos(g),n=num,es='nueva',despues_de=max(prev or [0])))
        fa=[]
        if 'se quedaron sin ningún número' in t:
            for nm in t.split('se quedaron sin ningún número:')[1].split('. Para')[0].split(', '):
                nombre=nm.split(' (')[0].strip();fg=nm.split(' (')[1].rstrip(')') if ' (' in nm else ''
                gs=[g for g in G if g['nombre']==nombre and g['figura']==fg]
                if not gs or R_.random()>E['rev']*1.2:continue
                for g in gs:
                    ns=[k_ for k_,gi in DUE.items() if gi==g['i']]
                    if ns:fa.append(dict(nombre=nombre,pedazos=ns));break
        return dict(pedazos=o,faltan=fa)
    if 'Haz la lista de TODAS' in t:
        COL=set(pg.evaluate('()=>__motor.colores'));sil(pg);P=[];ids={}
        for g in G:
            if R.random()<E['olvida'] and g['nombre'] not in('Cara','Cuerpo','Cabeza','Base'):omit.add(g['i']);continue
            d=datos(g);d['id']=ids[g['i']]=len(P)+1;d['recortes']=elige(g);d['orilla_de']=0;d['igual_a']=0;P.append(d)
            for q in G[:g['i']]:
                if q['i'] in ids and q['nombre']==g['nombre'] and q['figura']==g['figura'] and abs(q['area']/g['area']-1)<.02 :d['igual_a']=ids[q['i']];break
        for g in G:
            if 'ondas' in g['nombre'] and g['i'] in ids:
                b=[q for q in G if q['nombre']=='Base'][0];P[ids[g['i']]-1]['orilla_de']=ids.get(b['i'],0)
        todo=np.any([g['mp'] for g in G],0);fo=[m['num'] for m,M in S if (M&~todo).sum()>M.sum()*.8];return dict(piezas=P,bordados=[],fondo=fo)
    if 'Ya tenemos esta lista' in t:
        sil(pg);nums=pg.evaluate('()=>__motor.pregunta');L=pg.evaluate('()=>__motor.P.map(p=>({nombre:p.nombre,figura:p.figura,caja:p.vis?[p.vis.x,p.vis.y,p.vis.x+p.vis.w,p.vis.y+p.vis.h]:p.caja}))')
        def idx(g):
            c=g['v'].bounds;b=[(abs((q['caja'][0]+q['caja'][2]-c[0]-c[2])/2)+abs((q['caja'][1]+q['caja'][3]-c[1]-c[3])/2),i+1) for i,q in enumerate(L) if q['nombre']==g['nombre'] and q['figura']==g['figura'] and q['caja']];return min(b)[1] if b and min(b)[0]<60 else 0
        o=[];todo=np.any([g['mp'] for g in G],0)
        for k in nums:
            M=S[k-1][1];z=max(G,key=lambda g:iou(M,g['mv']));s=iou(M,z['mv']);den=max(G,key=lambda g:(M&g['mv']).sum())
            if (M&~todo).sum()>M.sum()*.7:o.append(dict(n=k,es='fondo'))
            elif s>.5 and z['i'] in omit and R.random()>E['olvida']*1.5:
                omit.discard(z['i']);prev=[idx(G[j]) for j in range(z['i']) if G[j]['p'].intersects(z['p'])];o.append(dict(datos(z),n=k,es='pieza',despues_de=max(prev or [0]),igual_a=next((idx(q) for q in G if q['i']!=z['i'] and q['nombre']==z['nombre'] and q['figura']==z['figura'] and abs(q['area']/z['area']-1)<.02 and idx(q)),0)))
            elif s<=.5 and (M&den['mv']).sum()>M.sum()*.9 and idx(den) and R.random()<.5:o.append(dict(n=k,es='parte',de=idx(den)))
            else:o.append(dict(n=k,es='nada'))
        return dict(numeros=o,otras=[])
    if 'es UN ojo de la figura' in t:
        r=[]
        for k,u in enumerate(pg.evaluate('()=>__motor.ultimos')):
            x,y,w,h=u['v'];c=[]
            ojos=[g for g in G if g['nombre']=='Ojo'];o=min(ojos,key=lambda g:abs(g['p'].centroid.x-x-w/2)+abs(g['p'].centroid.y-y-h/2))
            for g in G:
                if g['nombre'] in OJO and (g is o or o['p'].buffer(3).contains(g['p'].centroid)):c.append(dict(nombre=g['nombre'],color=g['color'],forma='ovalo' if g['nombre']=='Brillo' else 'libre',contorno=en(chueco(g['p'],36),u['v'])))
            r.append(dict(imagen=k+1,capas=c))
        return dict(ojos=r)
    if 'Cada imagen es un acercamiento' in t:
        r=[]
        for k,u in enumerate(pg.evaluate('()=>{const k=__dibujo.W/'+str(W)+';return __dibujo.ultimos.map(u=>({...u,v:u.v.map(z=>z/k)}))}')):
            x,y,w,h=u['v'];c=[(abs((g['v'].bounds[0]+g['v'].bounds[2])/2-x-w/2)/w+abs((g['v'].bounds[1]+g['v'].bounds[3])/2-y-h/2)/h,g['i']) for g in G if g['nombre']==u['nombre'] and g['figura']==u['figura']]
            if c:r.append(dict(imagen=k+1,forma='libre',contorno=en(chueco(G[min(c)[1]]['p'],44),u['v'])))
        return dict(piezas=r)
    if os.environ.get('VER'):log.append('SIMV '+t[:0]+str(len(t)))
    if 'nuestro REDIBUJO' in t:
        L=piezas(pg);a,b=casa(L,'mp',.3);f=[]
        for g in G:
            if g['i'] not in b and R.random()<E['rev']:
                prev=[b[j][0]+1 for j in range(g['i']) if j in b and G[j]['p'].intersects(g['p'])];f.append(dict(datos(g),despues_de=max(prev or [0])))
        so=[dict(n=p['i']+1) for p in L if p['m'] is not None and p['i'] not in a and p['igual']<0 and R.random()<E['rev']*.7]
        log.append('SIMV '+json.dumps([(x['nombre'],x['forma'],x['caja'],x['tapada']) for x in f],ensure_ascii=False)[:500]);return dict(faltan=f,sobran=so,orden=[])
    if 'revisora final' in t:
        L=piezas(pg);a,b=casa(L,'mp',.1);o=[]
        for q in pg.evaluate('()=>__motor.fichas'):
            p=L[q['i']];s=a.get(q['i'])
            if not s:
                if R.random()<E['rev']:o.append(dict(n=q['n'],problema='no_existe'))
                continue
            g=G[s[0]];mal=s[1]<.86
            if mal and R.random()<E['rev'] or not mal and R.random()<(1-E['rev'])*.07:
                vis=iou(p['m']&~np.any([z['mp'] for z in G[g['i']+1:]] or [np.zeros_like(p['m'])],0),g['mv']);o.append(dict(n=q['n'],problema='recorte' if vis<.85 else 'completar',explica='no sigue la forma',caja=mil(g['v'])))
        return dict(malas=o)
    raise Exception('prompt desconocido '+t[:200])
img,_,_,_=fig.pinta(nom);cv2.imwrite(f'{nom}.jpg',img,[1,93])
R_=random.Random(sem*7+11)
la=np.full((H*2,W*2),255,np.uint8);gr=float(os.environ.get('GROSOR','3'))
for g in G:
    for q in (g['v'].geoms if hasattr(g['v'],'geoms') else [g['v']]):
        if q.geom_type!='Polygon' or q.area<20:continue
        for ring in [q.exterior,*q.interiors]:
            P=np.array(ring.coords)
            P=P+np.array([[R_.gauss(0,E['warp']*30)]*2])*0
            cv2.polylines(la,[np.int32(P*2*8)],True,0,int(gr*2),cv2.LINE_AA,3)
rng=np.random.default_rng(sem)
for _ in range(int(E['caja']*2)):  # cortes en la línea, como los deja una IA
    x,y=rng.integers(0,W*2),rng.integers(0,H*2);cv2.circle(la,(int(x),int(y)),int(rng.integers(2,5)),255,-1)
for _ in range(int(E['caja']*3)):  # rayitas de textura que no son piezas
    x,y=rng.integers(0,W*2),rng.integers(0,H*2);a=rng.random()*6.28;l=rng.integers(6,26);cv2.line(la,(int(x),int(y)),(int(x+l*np.cos(a)),int(y+l*np.sin(a))),0,2,cv2.LINE_AA)
cv2.imwrite(f'{nom}_linea.png',la)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':1200,'height':900},service_workers='block');pg=c.new_page()
    pg.on('console',lambda m:log.append(m.text[:600]) if '[motor]' in m.text or '[dibujo]' in m.text or m.type=='error' and 'ERR_' not in m.text else None);pg.on('pageerror',lambda e:log.append('PE '+str(e)[:400]));cta=[0]
    def rt(r):
        u=r.request.url
        if 'generativelanguage' in u:
            bd=json.loads(r.request.post_data)
            if 'UNA pieza de fieltro' in bd['contents'][0]['parts'][0]['text']:return r.abort()  # el filtro 3 (dibujo de lo tapado) no se simula
            if 'responseModalities' in json.dumps(bd.get('generationConfig',{})):return r.fulfill(json={'candidates':[{'content':{'parts':[{'inlineData':{'mimeType':'image/png','data':base64.b64encode(open(f'{nom}_linea.png','rb').read()).decode()}}]}}]})
            t=bd['contents'][0]['parts'][0]['text'];cta[0]+=1
            try:return r.fulfill(json={'candidates':[{'content':{'parts':[{'text':json.dumps(resp(pg,t,cta[0]))}]}}]})
            except Exception as e:
                import traceback;log.append('SIM '+traceback.format_exc()[-700:]);return r.abort()
        if 'jspdf' in u:return r.fulfill(path='jspdf.js',content_type='text/javascript')
        if 'localhost' in u or u.startswith(('blob:','data:')):return r.continue_()
        r.abort()
    c.route('**/*',rt);pg.add_init_script("localStorage.setItem('gabys_ia',JSON.stringify({prov:'auto',gkey:'PRUEBA',gmodel:'x'}))")
    pg.goto(f'http://localhost:{PORT}/index.html');pg.wait_for_timeout(400);pg.fill('#mNum','1');pg.fill('#mNom',nom);pg.fill('#mAlto','45');pg.set_input_files('#fileIn',f'{nom}.jpg');pg.wait_for_timeout(600)
    cs=pathlib.Path(f'/nonexist/sil_{nom}.json')
    if cs.exists():pg.evaluate('''s=>{__st.silutas=s.map(m=>{const b=atob(m.F),F=new Uint8Array(m.w*m.h);for(let i=0;i<F.length;i++)F[i]=b.charCodeAt(i>>3)>>(i&7)&1;return{...m,F}})}''',json.loads(cs.read_text()))
    t0=time.time();pg.evaluate("window.setTimeout(()=>document.querySelector('#goPiezas').click(),0)");pg.wait_for_timeout(1500)
    while pg.evaluate("document.querySelector('#busy').classList.contains('on')"):pg.wait_for_timeout(500)
    if False:cs.write_text(json.dumps([m for m,_ in S]))
    if os.environ.get('JS'):print('JS',json.dumps(pg.evaluate(os.environ['JS']),ensure_ascii=False)[:3000])
    if os.environ.get('MOLDE'):
        pg.wait_for_timeout(800);(out/f'{tag}.pdf').write_bytes(base64.b64decode(pg.evaluate("async()=>{const b=await __pdf();const u=new Uint8Array(await b.arrayBuffer());let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(t)}")))
        print('sinMolde:',pg.evaluate("document.querySelector('#sinMolde').hidden?'':document.querySelector('#sinMolde').textContent"))
    L=piezas(pg);a,bb=casa(L,'mp',.1);tot=0;det=[]
    def igualada(p,g):
        z=p['p'];w=g['p'];z=af.translate(z,w.centroid.x-z.centroid.x,w.centroid.y-z.centroid.y);mx=0
        for e in (1,-1):
            for an in range(-180,180,12):
                q=af.rotate(af.scale(z,e,1,origin=w.centroid),an,origin=w.centroid);u=q.union(w).area;mx=max(mx,q.intersection(w).area/u)
        return mx
    for g in G:
        s=bb.get(g['i']);v=s[1] if s else 0
        if s and L[s[0]]['igual']>=0:
            k=s[0]
            while L[k]['igual']>=0:k=L[k]['igual']
            if L[k]['p'] is not None:v=max(v,igualada(L[k],g))
        elif not s:
            # repetida que no tiene corte propio pero sí su igual
            for p in L:
                if p['nombre']==g['nombre'] and p['figura']==g['figura'] and p['igual']>=0 and p['p'] is None:
                    k=p['igual']
                    if L[k]['p'] is not None:v=max(v,igualada(L[k],g))
        tot+=v;det.append((g['nombre'],round(v,2)))
    so=len([p for p in L if p['p'] is not None and p['i'] not in a]);nota=2*tot/(2*len(G)+so)
    v=[d[1] for d in det]
    tot=float(tot);res=dict(tag=tag,nota=round(nota,3),prom=round(tot/len(G),3),ok80=sum(x>=.8 for x in v),n=len(G),sobran=so,nulas=[d for d in det if d[1]<.8],seg=round(time.time()-t0),ia=cta[0])
    print(json.dumps(res,default=float,ensure_ascii=False));(out/f'{tag}.json').write_text(json.dumps(dict(res,det=det),default=float,ensure_ascii=False));(out/f'{tag}.log').write_text('\n'.join(log))
    try:(out/f'{tag}.png').write_bytes(base64.b64decode(pg.evaluate("document.querySelector('#dibujoC').toDataURL()").split(',')[1]))
    except Exception:pass
    if os.environ.get('RX'):
        celdas=[]
        for q in pg.evaluate('''noms=>{const f=m=>{if(!m)return null;let t='';for(let i=0;i<m.F.length;i+=30000)t+=String.fromCharCode.apply(null,m.F.subarray(i,i+30000));return{x:m.x,y:m.y,w:m.w,h:m.h,F:btoa(t)}};return __motor.P.filter(p=>noms.includes(p.nombre)&&!p.igual).map(p=>({n:p.nombre,V:f(p.vis),A:f(p.A),C:p.contorno||null,Z:p.curvas&&p.curvas[0],fr:(p.frente||[]).map(q=>q.nombre).join()}))}''',os.environ['RX'].split(',')):
            c=np.full((H,W,3),255,np.uint8)
            for k,col in (('A',(200,200,200)),('V',(255,190,90))):
                m=q[k]
                if not m:continue
                a=np.frombuffer(base64.b64decode(m['F']),np.uint8).reshape(m['h'],m['w']).astype(bool);x0,y0=max(0,m['x']),max(0,m['y']);a=a[y0-m['y']:H-m['y'],x0-m['x']:W-m['x']];s1=c[y0:y0+a.shape[0],x0:x0+a.shape[1]];s1[a]=(np.array(col)*.5+s1[a]*.5)
            for k,col in (('C',(0,160,0)),('Z',(0,0,230))):
                if q[k]:cv2.polylines(c,[np.int32(q[k])],True,col,3,cv2.LINE_AA)
            cv2.putText(c,q['n'],(20,40),0,1.2,(0,0,0),3);print(q['n'],'frente:',q['fr']);celdas.append(cv2.resize(c,(W//2,H//2),interpolation=3))
        cv2.imwrite('rx.jpg',np.hstack(celdas[:5]))
    # lámina: verdad (verde) y app (rojo)
    lam=cv2.addWeighted(img,.35,np.full_like(img,255),.65,0)
    for g in G:
        for q in (g['p'].geoms if hasattr(g['p'],'geoms') else [g['p']]):cv2.polylines(lam,[np.int32(np.array(q.exterior.coords))],True,(60,160,0),2,cv2.LINE_AA)
    for p in L:
        if p['p'] is not None:
            for q in (p['p'].geoms if hasattr(p['p'],'geoms') else [p['p']]):cv2.polylines(lam,[np.int32(np.array(q.exterior.coords))],True,(30,30,220) if p['igual']<0 else (220,160,60),1,cv2.LINE_AA)
    cv2.imwrite(str(out/f'{tag}_cmp.jpg'),lam);b.close()
