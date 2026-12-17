# Figuras de fieltro inventadas, con cada pieza COMPLETA conocida. Coordenadas = lienzo de 1200 px del motor.
import numpy as np, cv2, json, math, sys
from shapely.geometry import Polygon, Point, LineString, box
from shapely import affinity as af
from shapely.ops import unary_union
HEX=dict(Negro='#1b1b1e',Blanco='#f4f2ec',Rojo='#c3151d',Carne='#f0bd98',Morado='#6a2c91',Verde='#2f8f3a',Café='#6b3f22',Camello='#b98350',Naranja='#ee7a1d',Amarillo='#f5c81e',Rosa='#ef7fa8',Azul='#1f55a8',Beige='#e6d2ae',Gris='#9a9ea3')
HEX['Verde limón']='#8cc63f';HEX['Azul cielo']='#86c5e8';HEX['Vino']='#7a1626'
def sm(pts,n=14,t=.5):  # curva suave cerrada por puntos; un punto con 3er valor 1 es pico
    P=[(p[0],p[1]) for p in pts];K=[len(p)>2 and p[2] for p in pts];m=len(P);o=[]
    for i in range(m):
        a,b,c,d=P[i-1],P[i],P[(i+1)%m],P[(i+2)%m]
        if K[i]:a=b
        if K[(i+1)%m]:d=c
        for k in range(n):
            u=k/n;o.append(tuple(.5*((2*b[j])+(-a[j]+c[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(-a[j]+3*b[j]-3*c[j]+d[j])*u**3) for j in (0,1)))
    return Polygon(o).buffer(0)
def el(x,y,a,b=None,r=0):return af.rotate(af.scale(Point(x,y).buffer(1,64),a,b or a),r)
def esp(p,x):return af.scale(p,-1,1,origin=(x,0))
def ondas(p,r,n):
    L=p.exterior.length;k=[p.exterior.interpolate(i*L/n) for i in range(n)];return unary_union([p]+[Point(q).buffer(r,32) for q in k]).buffer(0)
def estrella(x,y,R,r=None,n=5):
    r=r or R*.5;return Polygon([(x+(R if i%2==0 else r)*math.sin(i*math.pi/n),y-(R if i%2==0 else r)*math.cos(i*math.pi/n)) for i in range(2*n)]).buffer(R*.06)
def hoja(x,y,l,w,ang):return af.rotate(sm([(x,y,1),(x+l*.35,y-w*.5),(x+l*.7,y-w*.4),(x+l,y,1),(x+l*.7,y+w*.4),(x+l*.35,y+w*.5)]),ang,origin=(x,y))
def ojo(F,fig,x,y,s,lado,iris='Café',pest=True):  # lado=1 mira a la derecha
    b=sm([(x-.5*s,y+.45*s),(x-.55*s,y-.1*s),(x-.3*s,y-.55*s),(x+.05*s,y-.68*s),(x+.38*s,y-.5*s),(x+.55*s,y-.05*s),(x+.5*s,y+.45*s),(x,y+.6*s)])
    if pest:
        t=b.buffer(.1*s).intersection(box(x-s,y-s*2,x+s,y+.3*s));u=[]
        for a in (-62,-42,-22):
            a=a if lado<0 else -a
            cx,cy=x+.55*s*math.sin(math.radians(a)),y-.1*s-.6*s*math.cos(math.radians(a));u.append(Polygon([(cx-.09*s,cy+.06*s),(cx+.09*s,cy+.06*s),(cx+.38*s*math.sin(math.radians(a)),cy-.34*s*math.cos(math.radians(a)))]))
        F.append(('Pestaña',fig,'Negro',unary_union([t,b]+u).buffer(.02*s)))
    F.append(('Ojo',fig,'Blanco',b));i=el(x+.12*s*lado,y+.02*s,.42*s,.5*s).intersection(b);F.append(('Iris',fig,iris,i))
    q=el(x+.16*s*lado,y-.02*s,.27*s,.35*s).intersection(b);F.append(('Pupila',fig,'Negro',q));F.append(('Brillo',fig,'Blanco',el(x+.05*s*lado,y-.18*s,.09*s)))
def pinguino():
    F=[];a=F.append;g='Pingüino'
    for s in (0,1):
        p=af.translate(sm([(395,1060),(420,1010),(500,1015),(540,1060),(520,1120),(470,1105),(430,1130),(390,1110)]),-95,0);a(("Pata",g,"Naranja",esp(p,450) if s else p))
    al=sm([(285,620),(230,700),(170,820),(175,880),(230,870),(300,800),(340,700)]);a(('Aleta',g,'Negro',al));a(('Aleta',g,'Negro',esp(al,450)))
    a(('Cuerpo',g,'Negro',sm([(450,540),(290,600),(235,780),(260,960),(350,1060),(450,1080),(550,1060),(640,960),(665,780),(610,600)])))
    a(('Panza',g,'Blanco',sm([(450,640),(350,690),(310,830),(340,980),(450,1035),(560,980),(590,830),(550,690)])))
    a(('Tira de bufanda',g,'Verde limón',sm([(540,560),(600,570),(625,700),(630,800,1),(560,815,1),(550,700)])))
    a(('Cabeza',g,'Negro',sm([(450,170),(290,215),(210,350),(235,500),(340,590),(450,610),(560,590),(665,500),(690,350),(610,215)])))
    a(('Cara',g,'Blanco',sm([(450,360),(400,310),(330,300),(265,360),(265,460),(330,540),(450,575),(570,540),(635,460),(635,360),(570,300),(500,310)])))
    a(('Bufanda',g,'Verde limón',sm([(270,560),(450,625),(630,560),(660,610),(600,665),(450,690),(300,665),(240,610)])))
    a(('Gorro',g,'Morado',sm([(225,300,1),(240,180),(330,80),(450,50),(570,80),(660,180),(675,300,1),(450,260)])))
    a(('Orilla de gorro',g,'Verde',sm([(205,300),(300,240),(450,215),(600,240),(695,300),(680,345),(600,305),(450,285),(300,305),(220,345)])))
    a(('Pompón',g,'Verde',el(450,55,48)))
    a(('Estrella',g,'Amarillo',estrella(360,165,34)));a(('Estrella',g,'Amarillo',estrella(545,160,34)))
    ojo(F,g,365,420,78,1,'Azul');ojo(F,g,535,420,78,-1,'Azul')
    a(('Pico',g,'Naranja',sm([(450,465),(410,480),(400,500),(450,545,1),(500,500),(490,480)])));a(('Cachete',g,'Rosa',el(300,495,28,20)));a(('Cachete',g,'Rosa',el(600,495,28,20)))
    return 900,1200,F
def santa():
    F=[];a=F.append;g='Santa'
    a(('Gorro',g,'Rojo',sm([(250,420,1),(270,250),(380,120),(560,80),(720,150),(820,300),(850,480),(800,520),(740,400),(700,360),(690,430,1),(450,380)])))
    a(('Bola de gorro',g,'Blanco',ondas(el(825,540,55),14,12)))
    a(('Oreja',g,'Carne',el(255,560,38,52)));a(('Oreja',g,'Carne',el(715,560,38,52)))
    a(('Barba',g,'Blanco',sm([(250,560),(210,700),(240,830),(320,900),(330,980),(400,990),(480,1090),(560,990),(640,980),(650,900),(730,830),(760,700),(720,560),(485,620)])))
    a(('Cara',g,'Carne',el(485,540,232,205)))
    a(('Cachete',g,'Rosa',el(345,620,42,32)));a(('Cachete',g,'Rosa',el(625,620,42,32)))
    a(('Orilla de gorro',g,'Blanco',sm([(225,430),(260,370),(485,320),(710,370),(745,430),(720,480),(485,425),(250,480)])))
    ojo(F,g,400,540,70,1,'Café',False);ojo(F,g,570,540,70,-1,'Café',False)
    a(('Boca',g,'Vino',sm([(425,715),(485,700),(545,715),(530,765),(485,785),(440,765)])))
    b=sm([(485,650),(400,640),(310,680),(250,670),(280,740),(360,765),(440,745),(485,705)]);a(('Bigote',g,'Blanco',b));a(('Bigote',g,'Blanco',esp(b,485)))
    a(('Nariz',g,'Rosa',el(485,640,46,36)))
    for x,y,an in ((335,365,200),(340,360,-60),(350,372,-10)):a(('Hoja',g,'Verde',hoja(x,y,110,62,an)))
    for x,y in ((325,372),(360,350),(352,390)):a(('Esfera',g,'Vino',el(x,y,19)))
    return 970,1200,F
def reno():
    F=[];a=F.append;b='Base';g='Reno'
    base=sm([(100,90),(450,60),(800,90),(845,500),(720,950),(450,1110),(180,950),(55,500)]);a(('Orilla de ondas',b,'Rojo',ondas(base,42,34)));a(('Base',b,'Beige',base))
    for k,(y,w) in enumerate(((720,175),(600,150),(490,120))):a((f'Pino {k+1}',b,'Verde',sm([(650,y-170,1),(650+w*.45,y-70),(650+w,y+30,1),(650+w*.5,y+20),(650,y+45),(650-w*.5,y+20),(650-w,y+30,1),(650-w*.45,y-70)])))
    a(('Estrella',b,'Amarillo',estrella(650,315,48)))
    for X,c in ((600,'Azul'),(690,'Rosa'),(645,'Rojo')):a(('Esfera',b,c,el(X,{600:560,690:610,645:700}[X],22)))
    cu=sm([(285,330),(270,250),(225,215),(215,160),(245,165),(265,200),(275,130),(305,130),(305,200),(335,180),(355,200),(320,250),(325,330)]);a(('Cuerno',g,'Café',cu));a(('Cuerno',g,'Café',esp(cu,370)))
    o=sm([(235,400),(160,350),(95,370),(110,430),(180,465),(245,460)]);a(('Oreja',g,'Camello',o));a(('Int. de oreja',g,'Rosa',af.scale(o,.6,.55,origin=(190,420))));a(('Oreja',g,'Camello',esp(o,370)));a(('Int. de oreja',g,'Rosa',esp(af.scale(o,.6,.55,origin=(190,420)),370)))
    a(('Cuerpo',g,'Camello',sm([(370,600),(260,660),(210,800),(230,930),(370,970),(510,930),(530,800),(480,660)])));a(('Pecho',g,'Beige',el(370,800,85,115)))
    pa=sm([(215,860),(190,930),(230,985),(320,985),(345,930),(310,870),(260,845)]);a(('Pierna',g,'Camello',pa));a(('Pierna',g,'Camello',esp(pa,370)));pz=el(232,955,42,36);a(('Pezuña',g,'Café',pz));a(('Pezuña',g,'Café',esp(pz,370)))
    a(('Regalo',b,'Azul',box(330,840,470,960).buffer(5)));a(('Listón de regalo',b,'Amarillo',box(385,835,415,965)))
    a(('Cabeza',g,'Camello',sm([(370,290),(250,330),(205,450),(240,580),(370,640),(500,580),(535,450),(490,330)])))
    a(('Trompa',g,'Beige',el(370,565,100,72)));ojo(F,g,300,465,66,1);ojo(F,g,440,465,66,-1)
    a(('Nariz',g,'Rojo',el(370,530,36,27)));a(('Boca',g,'Vino',sm([(340,590),(370,600),(400,590),(370,618)])))
    m=sm([(370,690),(300,650),(250,660),(245,730),(300,740)]);a(('Moño',g,'Rojo',m));a(('Moño',g,'Rojo',esp(m,370)));a(('Nudo de moño',g,'Rojo',el(370,695,24,28)))
    return 900,1200,F
def muneca():  # no se usa para ajustar: sólo para la calificación final
    F=[];a=F.append;g='Muñeca';b='Base'
    ba=sm([(90,80),(450,50),(810,80),(850,600),(780,1050),(450,1140),(120,1050),(50,600)]);a(('Orilla de ondas',b,'Blanco',ondas(ba,38,40)));a(('Base',b,'Azul cielo',ba))
    for x,y,an in ((170,1000,-95),(175,1000,-60),(175,1000,-130)):a(('Hoja',b,'Verde',hoja(x,y,210,80,an)))
    a(('Cabello',g,'Café',sm([(450,130),(270,180),(195,330),(200,520),(170,650),(240,720),(330,690),(570,690),(660,720),(730,650),(700,520),(705,330),(630,180)])))
    br=sm([(350,740),(270,800),(225,900),(260,945),(320,900),(390,820)]);a(('Vestido',g,'Rosa',sm([(380,690),(520,690),(560,800),(640,1030,1),(450,1065),(260,1030,1),(340,800)])));a(('Orilla de vestido',g,'Blanco',sm([(262,1000),(450,1035),(638,1000),(660,1040),(450,1085),(240,1040)])))
    a(('Brazo',g,'Carne',br));a(('Brazo',g,'Carne',esp(br,450)));mn=sm([(395,690),(330,710),(290,780),(340,830),(400,800)]);a(('Manga',g,'Morado',mn));a(('Manga',g,'Morado',esp(mn,450)))
    a(('Cara',g,'Carne',sm([(450,210),(300,260),(250,420),(290,580),(450,670),(610,580),(650,420),(600,260)])))
    a(('Fleco',g,'Café',sm([(450,150),(290,200),(235,400,1),(330,330),(480,290),(590,320),(665,400,1),(610,200)])))
    ojo(F,g,360,465,80,1,'Verde');ojo(F,g,540,465,80,-1,'Verde')
    a(('Nariz',g,'Naranja',el(450,535,16,11)));a(('Boca',g,'Rojo',sm([(410,580),(450,590),(490,580),(450,625)])));a(('Cachete',g,'Rosa',el(310,560,32,24)));a(('Cachete',g,'Rosa',el(590,560,32,24)))
    fl=unary_union([el(640+46*math.cos(k*1.2566),230+46*math.sin(k*1.2566),36) for k in range(5)]+[el(640,230,40)]);a(('Flor',g,'Amarillo',fl));a(('Centro de flor',g,'Naranja',el(640,230,24)))
    a(('Cuello',g,'Blanco',sm([(370,690),(450,720),(530,690),(550,730),(450,770),(350,730)])));a(('Corazón',g,'Rojo',sm([(450,830),(425,800),(390,815),(400,860),(450,905,1),(500,860),(510,815),(475,800)])))
    return 900,1200,F
TODAS=dict(pinguino=pinguino,santa=santa,reno=reno,muneca=muneca)
def pinta(nom,esc=1):
    W,H,F=TODAS[nom]();rng=np.random.default_rng(7);img=np.zeros((H,W,3),np.float32)
    x=np.arange(W)[None,:].repeat(H,0);y=np.arange(H)[:,None].repeat(W,1);v=cv2.GaussianBlur(rng.random((H,W)).astype(np.float32),(0,0),sigmaX=1.2,sigmaY=60);v=(v-v.mean())/v.std()
    img[:]=np.array([45,88,150])[None,None];img+=v[...,None]*9;img[np.abs(x%300-2)<3]*=.5
    cob=np.zeros((H,W),np.uint8)
    for n,f,c,p in F:
        m=np.zeros((H*4,W*4),np.uint8)
        for q in (p.geoms if p.geom_type=='MultiPolygon' else [p]):cv2.fillPoly(m,[np.int32(np.array(q.exterior.coords)*4)],255)
        al=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255;g=min(1,p.area/4000)
        s=cv2.GaussianBlur(al,(0,0),5);s=np.roll(np.roll(s,5,0),3,1);img*=(1-.42*g*np.clip(s-al,0,1))[...,None]   # sombra
        h=HEX[c];col=np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32);tx=cv2.GaussianBlur(rng.standard_normal((H,W)).astype(np.float32),(0,0),1.3)*9;T=col[None,None]+tx[...,None]*(.5+col.mean()/255)
        vol=cv2.GaussianBlur(al,(0,0),9);T=T*(.78+.25*np.clip(vol*1.2-.1,0,1))[...,None]
        if p.area>6000:
            T=T.astype(np.float32);ins=p.buffer(-6)
            for q in (ins.geoms if ins.geom_type=='MultiPolygon' else [ins]):
                L=q.exterior.length;k=int(L/15);cc=(235,235,235) if col.mean()<150 else tuple(float(z)*.55 for z in col)
                for i in range(k):
                    u=q.exterior.interpolate(i*15);w=q.exterior.interpolate(min(L,i*15+7));T=cv2.line(np.ascontiguousarray(T),(int(u.x*8),int(u.y*8)),(int(w.x*8),int(w.y*8)),cc,1,cv2.LINE_AA,3)
        img=img*(1-al[...,None])+T*al[...,None]
    lx=1.06-.16*(x/W)-.06*(y/H);img*=lx[...,None];img=cv2.GaussianBlur(img,(0,0),.8)+rng.standard_normal((H,W,1))*3
    return np.clip(img,0,255).astype(np.uint8),F,W,H
if __name__=='__main__':
    ims=[]
    for n in TODAS:
        i,F,W,H=pinta(n);cv2.imwrite(f'{n}.jpg',i,[1,93]);print(n,len(F));ims.append(cv2.resize(i,(int(W*.6),int(H*.6)),interpolation=3))
    cv2.imwrite('todas.jpg',np.hstack(ims))
