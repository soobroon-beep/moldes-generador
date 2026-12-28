/* Motor de despiece.
   Filtro 1  recortar():   el recortador (SAM) saca TODAS las siluetas de la foto, en vista completa y en acercamientos.
   Filtro 2  inventario(): la IA ve la foto y las siluetas numeradas y dice qué pieza de fieltro es cada una.
   Filtro 3  faltantes():  lo que ninguna pieza explica se le vuelve a preguntar a la IA, hasta que no sobre nada.
   Filtro 4  completar():  las piezas tapadas se completan, sólo por debajo de lo que las tapa.
   Filtro 5  revisar():    la IA revisa pieza por pieza (foto contra corte) y se corrige lo que señale.
   Las máscaras se guardan recortadas a su caja: {x,y,w,h,F,n}. */
const Masc={
  de(full,W,H){let a=W,b=H,c=-1,d=-1,n=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(full[y*W+x]){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;n++}
    if(!n)return null;const w=c-a+1,h=d-b+1,F=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)F[y*w+x]=full[(y+b)*W+x+a]?1:0;return{x:a,y:b,w,h,F,n}},
  vacia(x,y,w,h){return{x,y,w,h,F:new Uint8Array(w*h),n:0}},
  ajusta(m){if(!m)return null;const r=Masc.de(m.F,m.w,m.h);if(!r)return null;r.x+=m.x;r.y+=m.y;return r},
  marco(...l){l=l.filter(Boolean);const x=Math.min(...l.map(m=>m.x)),y=Math.min(...l.map(m=>m.y));return[x,y,Math.max(...l.map(m=>m.x+m.w))-x,Math.max(...l.map(m=>m.y+m.h))-y]},
  pinta(dst,m,v=1){const x0=Math.max(dst.x,m.x),x1=Math.min(dst.x+dst.w,m.x+m.w),y0=Math.max(dst.y,m.y),y1=Math.min(dst.y+dst.h,m.y+m.h);
    for(let y=y0;y<y1;y++){let i=(y-m.y)*m.w+x0-m.x,j=(y-dst.y)*dst.w+x0-dst.x;for(let x=x0;x<x1;x++,i++,j++)if(m.F[i])dst.F[j]=v}return dst},
  cuenta(m){let n=0;for(const v of m.F)n+=v;m.n=n;return m},
  une(...l){l=l.filter(Boolean);if(!l.length)return null;const r=Masc.vacia(...Masc.marco(...l));for(const m of l)Masc.pinta(r,m);return Masc.cuenta(r)},
  copia(m){return{...m,F:m.F.slice(),sol:null}},
  quita(m,...l){const r=Masc.copia(m);for(const q of l)if(q)Masc.pinta(r,q,0);return Masc.ajusta(r)},
  ve(m,x,y){x-=m.x;y-=m.y;return x>=0&&y>=0&&x<m.w&&y<m.h&&m.F[y*m.w+x]===1},
  cruce(a,b){const x0=Math.max(a.x,b.x),x1=Math.min(a.x+a.w,b.x+b.w),y0=Math.max(a.y,b.y),y1=Math.min(a.y+a.h,b.y+b.h);if(x0>=x1||y0>=y1)return 0;let n=0;
    for(let y=y0;y<y1;y++){let i=(y-a.y)*a.w+x0-a.x,j=(y-b.y)*b.w+x0-b.x;for(let x=x0;x<x1;x++)n+=a.F[i++]&b.F[j++]}return n},
  iou(a,b){const c=Masc.cruce(a,b);return c/(a.n+b.n-c||1)},
  comunes(a,b){const r=Masc.copia(a);for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const i=y*a.w+x;if(r.F[i]&&!Masc.ve(b,x+a.x,y+a.y))r.F[i]=0}return Masc.ajusta(r)},
  // distancia (chaflán) a la máscara; sirve para engordar o adelgazar
  dist(F,w,h){const D=new Float32Array(w*h);for(let i=0;i<w*h;i++)D[i]=F[i]?0:1e9;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=D[i];if(x)v=Math.min(v,D[i-1]+1);if(y){v=Math.min(v,D[i-w]+1);if(x)v=Math.min(v,D[i-w-1]+1.414);if(x<w-1)v=Math.min(v,D[i-w+1]+1.414)}D[i]=v}
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=D[i];if(x<w-1)v=Math.min(v,D[i+1]+1);if(y<h-1){v=Math.min(v,D[i+w]+1);if(x)v=Math.min(v,D[i+w-1]+1.414);if(x<w-1)v=Math.min(v,D[i+w+1]+1.414)}D[i]=v}return D},
  engorda(m,r){const p=Math.ceil(r)+1,q=Masc.pinta(Masc.vacia(m.x-p,m.y-p,m.w+2*p,m.h+2*p),m),D=Masc.dist(q.F,q.w,q.h);for(let i=0;i<D.length;i++)q.F[i]=D[i]<=r?1:0;return Masc.cuenta(q)},
  adelgaza(m,r){const q=Masc.pinta(Masc.vacia(m.x-2,m.y-2,m.w+4,m.h+4),m);for(let i=0;i<q.F.length;i++)q.F[i]^=1;const D=Masc.dist(q.F,q.w,q.h);for(let i=0;i<D.length;i++)q.F[i]=D[i]>r?1:0;return Masc.ajusta(q)},
  cierra(m,r){const a=Masc.adelgaza(Masc.engorda(m,r),r);return a?Masc.une(a,m):m},
  abre(m,r){const a=Masc.adelgaza(m,r);return a?Masc.comunes(Masc.engorda(a,r),m)||m:m},
  partes(m,val=1){const {w,h,F}=m,L=new Int32Array(w*h).fill(-1),out=[],pila=[];
    for(let s=0;s<w*h;s++){if(F[s]!==val||L[s]>=0)continue;const id=out.length,c={n:0,orilla:false,px:[]};pila.push(s);L[s]=id;
      while(pila.length){const i=pila.pop(),x=i%w,y=(i/w)|0;c.n++;c.px.push(i);if(!x||!y||x===w-1||y===h-1)c.orilla=true;
        if(x&&F[i-1]===val&&L[i-1]<0){L[i-1]=id;pila.push(i-1)}if(x<w-1&&F[i+1]===val&&L[i+1]<0){L[i+1]=id;pila.push(i+1)}if(y&&F[i-w]===val&&L[i-w]<0){L[i-w]=id;pila.push(i-w)}if(y<h-1&&F[i+w]===val&&L[i+w]<0){L[i+w]=id;pila.push(i+w)}}
      out.push(c)}return out},
  // sin islitas sueltas ni agujeritos
  limpia(m,isla=.05,hoyo=.03){const r=Masc.copia(m),c=Masc.partes(r),mx=Math.max(0,...c.map(q=>q.n));for(const q of c)if(q.n<mx*isla)for(const i of q.px)r.F[i]=0;
    for(const q of Masc.partes(r,0))if(!q.orilla&&q.n<mx*hoyo)for(const i of q.px)r.F[i]=1;return Masc.ajusta(r)},
  rellena(m){const r=Masc.copia(m);for(const q of Masc.partes(r,0))if(!q.orilla)for(const i of q.px)r.F[i]=1;return Masc.cuenta(r)},
  deCurvas(curvas){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const P of curvas)for(const [x,y] of P){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}
    const m=Masc.vacia(Math.floor(a),Math.floor(b),Math.max(1,Math.ceil(c)-Math.floor(a)),Math.max(1,Math.ceil(d)-Math.floor(b)));
    for(let y=0;y<m.h;y++){const yy=y+m.y+.5,xs=[];for(const P of curvas)for(let i=0;i<P.length;i++){const [ax,ay]=P[i],[bx,by]=P[(i+1)%P.length];if((ay<=yy)!==(by<=yy))xs.push(ax+(yy-ay)/(by-ay)*(bx-ax))}
      xs.sort((u,v)=>u-v);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.max(0,Math.ceil(xs[k]-m.x-.5));x<=Math.min(m.w-1,xs[k+1]-m.x-.5);x++)m.F[y*m.w+x]=1}return Masc.cuenta(m)},
  // orilla limpia: se difumina la máscara y se sigue la curva de nivel 0.5 con posición exacta entre píxeles
  curvas(m,sg){const R=Math.ceil(sg*3),p=R+2,w=m.w+2*p,h=m.h+2*p,A=new Float32Array(w*h),B=new Float32Array(w*h),k=[];let s=0;for(let i=-R;i<=R;i++){const v=Math.exp(-i*i/(2*sg*sg));k.push(v);s+=v}for(let i=0;i<k.length;i++)k[i]/=s;
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]){const o=(y+p)*w+x+p;for(let i=-R;i<=R;i++)B[o+i]+=k[i+R]}
    for(let y=0;y<h;y++)for(let i=-R;i<=R;i++){const yy=y+i;if(yy<0||yy>=h)continue;const f=k[i+R],a=y*w,b=yy*w;for(let x=0;x<w;x++)A[a+x]+=f*B[b+x]}
    const sig=new Map(),V=(x,y)=>A[y*w+x]-.5000001,pt=new Map();// aristas: clave par = horizontal, impar = vertical
    const H_=(x,y)=>{const c=(y*w+x)*2;if(!pt.has(c)){const a=V(x,y),b=V(x+1,y);pt.set(c,[x+a/(a-b),y])}return c},V_=(x,y)=>{const c=(y*w+x)*2+1;if(!pt.has(c)){const a=V(x,y),b=V(x,y+1);pt.set(c,[x,y+a/(a-b)])}return c};
    for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const a=V(x,y)>0,b=V(x+1,y)>0,c=V(x+1,y+1)>0,d=V(x,y+1)>0,t=a|b<<1|c<<2|d<<3;if(!t||t===15)continue;
      const N=()=>H_(x,y),S=()=>H_(x,y+1),O=()=>V_(x,y),E=()=>V_(x+1,y),e=(p,q)=>sig.set(p,q);
      switch(t){case 1:e(O(),N());break;case 2:e(N(),E());break;case 3:e(O(),E());break;case 4:e(E(),S());break;case 5:e(O(),N());e(E(),S());break;case 6:e(N(),S());break;case 7:e(O(),S());break;
        case 8:e(S(),O());break;case 9:e(S(),N());break;case 10:e(N(),E());e(S(),O());break;case 11:e(S(),E());break;case 12:e(E(),O());break;case 13:e(E(),N());break;case 14:e(N(),O());break}}
    const out=[];while(sig.size){const ini=sig.keys().next().value;let c=ini;const L=[];while(sig.has(c)){L.push(pt.get(c));const n=sig.get(c);sig.delete(c);c=n}
      if(c===ini&&L.length>6)out.push(L.map(([x,y])=>[x-p+m.x+.5,y-p+m.y+.5]))}
    return out.sort((a,b)=>b.length-a.length)}
};

/* Segundo par de ojos: el fieltro es de colores lisos, así que cada mancha pareja de color es candidata a pieza.
   Ve lo que al recortador se le escapa: iris, pupilas, brillos, bocas, esferas chicas. */
function regionesDeColor(px,W,H,escalas=[2.2,7,20]){const N=W*H,f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},G=new Float32Array(256).map((_,i)=>f(i)),cb=new Float32Array(4097).map((_,i)=>{const t=i/4096*1.1;return t>.008856?Math.cbrt(t):7.787*t+16/116}),q=t=>cb[Math.min(4096,Math.round(t/1.1*4096))];
  let L=new Float32Array(N*3);for(let i=0;i<N;i++){const r=G[px[i*4]],g=G[px[i*4+1]],b=G[px[i*4+2]],x=q((.4124*r+.3576*g+.1805*b)/.95047),y=q(.2126*r+.7152*g+.0722*b),z=q((.0193*r+.1192*g+.9505*b)/1.08883);L[i*3]=116*y-16;L[i*3+1]=500*(x-y);L[i*3+2]=200*(y-z)}
  // se alisa la textura y las costuras sin borrar las orillas
  for(const R of [10,8]){const S=new Float32Array(N*3),lut=new Float32Array(1025).map((_,i)=>Math.exp(-i/1024*8));for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,a=L[i],b=L[i+1],c=L[i+2];let s=0,A=0,B=0,C=0;for(let j=-3;j<=3;j++){const Y=y+j;if(Y<0||Y>=H)continue;for(let k=-3;k<=3;k++){const X=x+k;if(X<0||X>=W||j*j+k*k>10)continue;const o=(Y*W+X)*3,u=L[o]-a,v=L[o+1]-b,w=L[o+2]-c,d=(u*u+v*v+w*w)/(R*R*2);if(d>=8)continue;const e=lut[(d*128)|0];s+=e;A+=e*L[o];B+=e*L[o+1];C+=e*L[o+2]}}S[i]=A/s;S[i+1]=B/s;S[i+2]=C/s}L=S}
  // aristas ordenadas por diferencia de color
  const dirs=[[1,0],[0,1],[1,1],[-1,1]],M=N*4,w=new Uint16Array(M),cta=new Uint32Array(1026);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;for(let d=0;d<4;d++){const X=x+dirs[d][0],Y=y+dirs[d][1],e=i*4+d;if(X<0||X>=W||Y>=H){w[e]=1025;continue}const o=(Y*W+X)*3,p=i*3,v=Math.hypot(L[p]-L[o],L[p+1]-L[o+1],L[p+2]-L[o+2]);w[e]=Math.min(1024,v*12)|0;cta[w[e]]++}}
  const ini=new Uint32Array(1026);for(let i=1;i<=1025;i++)ini[i]=ini[i-1]+cta[i-1];const ord=new Uint32Array(ini[1025]);for(let e=0;e<M;e++)if(w[e]<1025)ord[ini[w[e]]++]=e;
  const off=[1,W,W+1,W-1],out=[];
  for(const k of escalas){const P=new Int32Array(N).map((_,i)=>i),T=new Uint32Array(N).fill(1),I=new Float32Array(N),raiz=i=>{while(P[i]!==i){P[i]=P[P[i]];i=P[i]}return i},K=k*100;
    for(const e of ord){const a=raiz(e>>2),b=raiz((e>>2)+off[e&3]);if(a===b)continue;const v=w[e]/12;if(v<=Math.min(I[a]+K/T[a],I[b]+K/T[b])){const [g,c]=T[a]>=T[b]?[a,b]:[b,a];P[c]=g;T[g]+=T[c];I[g]=v}}
    for(const e of ord){const a=raiz(e>>2),b=raiz((e>>2)+off[e&3]);if(a!==b&&(T[a]<45||T[b]<45)){const [g,c]=T[a]>=T[b]?[a,b]:[b,a];P[c]=g;T[g]+=T[c]}}
    const Z=new Int32Array(N);for(let i=0;i<N;i++)Z[i]=raiz(i);const caja=new Map();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const r=Z[y*W+x],c=caja.get(r);if(!c)caja.set(r,[x,y,x,y]);else{if(x<c[0])c[0]=x;if(x>c[2])c[2]=x;if(y>c[3])c[3]=y}}
    for(const [r,c] of caja){const n=T[r];if(n<45||n>N*.45)continue;const m=Masc.vacia(c[0],c[1],c[2]-c[0]+1,c[3]-c[1]+1);let dif=0,nb=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(Z[(y+m.y)*W+x+m.x]===r)m.F[y*m.w+x]=1;m.n=n;
      const g=Math.max(1,Math.min(2.5,Math.sqrt(n)/14)),nucleo=Masc.adelgaza(m,g);if(!nucleo||nucleo.n<n*.16)continue;// sombras y orillitas delgadas
      let a=0,b=0,z=0;for(let i=0;i<m.F.length;i+=1+(n>>13))if(m.F[i]){const o=((m.y+((i/m.w)|0))*W+m.x+i%m.w)*3;a+=L[o];b+=L[o+1];z+=L[o+2];nb++}a/=nb;b/=nb;z/=nb;nb=0;
      const en=Masc.engorda(m,3.5);for(let i=0;i<en.F.length;i++)if(en.F[i]){const x=en.x+i%en.w,y=en.y+((i/en.w)|0);if(x<0||y<0||x>=W||y>=H||Masc.ve(m,x,y))continue;const o=(y*W+x)*3;dif+=Math.min(30,Math.hypot(L[o]-a,L[o+1]-b,L[o+2]-z));nb++}
      const s=Masc.cierra(m,1.5);s.q=.9;s.firme=nb?Math.min(1,dif/nb/17):.5;s.nota=s.q*s.firme;s.color=true;if(s.firme>.42)out.push(s)}}
  // sin repetidas entre escalas
  out.sort((a,b)=>b.nota-a.nota);const fin=[];for(const m of out)if(!fin.some(o=>Math.abs(o.x-m.x)<12&&Math.abs(o.y-m.y)<12&&Math.min(o.n,m.n)/Math.max(o.n,m.n)>.8&&Masc.iou(o,m)>.85))fin.push(m);return fin}

/* ---------- Filtro 1: recortador ---------- */
class Recortador{
  constructor(img,W,H,ses,aviso){Object.assign(this,{img,W,H,ses,aviso,vistas:[]});this.grises=new Map()}
  // vista: [x,y,w,h] en el lienzo de trabajo; se amplía a 1024 para ver bien lo chiquito
  async vista(v){const clave=v.map(Math.round).join();let o=this.vistas.find(q=>q.clave===clave);if(o)return o;
    const [x,y,w,h]=v,k=1024/Math.max(w,h),nw=Math.round(w*k),nh=Math.round(h*k),c=document.createElement('canvas');c.width=nw;c.height=nh;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
    const ex=this.img.naturalWidth/this.W,ey=this.img.naturalHeight/this.H;g.drawImage(this.img,x*ex,y*ey,w*ex,h*ey,0,0,nw,nh);const d=g.getImageData(0,0,nw,nh).data,t=new Float32Array(3*1048576),M=[123.675,116.28,103.53],S=[58.395,57.12,57.375];
    for(let j=0;j<nh;j++)for(let i=0;i<nw;i++){const a=(j*nw+i)*4;for(let q=0;q<3;q++)t[q*1048576+j*1024+i]=(d[a+q]-M[q])/S[q]}
    const r=await this.ses.enc.run({x:new ort.Tensor('float32',t,[1,3,1024,1024])});
    o={clave,x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),k,emb:r.image_embeddings};this.vistas.push(o);if(this.vistas.length>9)this.vistas.shift();return o}
  // puntos [x,y,signo] y caja en el lienzo; regresa hasta 4 recortes con su calidad. filtro descarta antes de ampliar
  async corta(v,puntos,caja,filtro){const pts=[],lab=[];for(const [x,y,s=1] of puntos){pts.push((x-v.x)*v.k,(y-v.y)*v.k);lab.push(s)}if(caja){pts.push((caja[0]-v.x)*v.k,(caja[1]-v.y)*v.k,(caja[2]-v.x)*v.k,(caja[3]-v.y)*v.k);lab.push(2,3)}else{pts.push(0,0);lab.push(-1)}
    const T=(a,s)=>new ort.Tensor('float32',new Float32Array(a),s);
    const r=await this.ses.dec.run({image_embeddings:v.emb,point_coords:T(pts,[1,lab.length,2]),point_labels:T(lab,[1,lab.length]),mask_input:T(65536,[1,1,256,256]),has_mask_input:T([0],[1])});
    const D=r.low_res_masks.data,Q=r.iou_predictions.data,n=r.low_res_masks.dims[1],e=v.k/4,LW=Math.min(256,Math.ceil(v.w*e)),LH=Math.min(256,Math.ceil(v.h*e)),out=[];
    for(let i=0;i<n;i++){const o=i*65536;let a=0,b=0,q=0,x0=256,x1=-1,y0=256,y1=-1;for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const z=D[o+y*256+x];if(z>-1)b++;if(z>0){q++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(z>1)a++}
      if(q<3)continue;const m={q:Q[i],firme:a/Math.max(1,b),n:q/(e*e)};m.borde=(x0<2&&v.x>1)||(y0<2&&v.y>1)||(x1>=LW-3&&v.x+v.w<this.W-1)||(y1>=LH-3&&v.y+v.h<this.H-1);if(filtro&&!filtro(m))continue;
      const X0=Math.max(0,Math.floor((x0-1)/e)),Y0=Math.max(0,Math.floor((y0-1)/e)),X1=Math.min(v.w,Math.ceil((x1+2)/e)),Y1=Math.min(v.h,Math.ceil((y1+2)/e)),g=Masc.vacia(X0,Y0,X1-X0,Y1-Y0);
      for(let y=Y0;y<Y1;y++){const fy=Math.max(0,Math.min(LH-1.001,(y+.5)*e-.5)),iy=fy|0,ty=fy-iy;for(let x=X0;x<X1;x++){const fx=Math.max(0,Math.min(LW-1.001,(x+.5)*e-.5)),ix=fx|0,tx=fx-ix,j=o+iy*256+ix;
        if((D[j]*(1-tx)+D[j+1]*tx)*(1-ty)+(D[j+256]*(1-tx)+D[j+257]*tx)*ty>0)g.F[(y-Y0)*g.w+x-X0]=1}}
      const f=Masc.ajusta(g);if(!f)continue;f.x+=v.x;f.y+=v.y;out.push(Object.assign(f,{q:m.q,firme:m.firme,borde:m.borde}))}
    for(const k in r)r[k].dispose&&r[k].dispose();return out}
  // color promedio alrededor de un punto
  suave(){const w=Math.round(this.W/4),h=Math.round(this.H/4),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(this.img,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
    return(x,y)=>{const i=(Math.min(h-1,y>>2)*w+Math.min(w-1,x>>2))*4;return[d[i],d[i+1],d[i+2]]}}
  async todo(){const {W,H}=this,S=[],tot=W*H;
    const mete=m=>{m=Object.assign(Masc.limpia(m),{q:m.q,firme:m.firme,c:m.c});m.nota=m.q*m.firme;for(let i=0;i<S.length;i++){const o=S[i];if(Math.min(o.n,m.n)/Math.max(o.n,m.n)<.8)continue;if(Masc.iou(o,m)>.82){if(m.nota>o.nota)S[i]=m;return}}S.push(m)};
    const buena=m=>!m.borde&&m.q>.82&&m.firme>.85&&m.n>tot*.00005&&m.n<tot*.5,a=.58,vs=[[0,0,W,H]];for(const y of [0,1-a])for(const x of [0,1-a])vs.push([x*W,y*H,a*W,a*H]);
    const color=this.suave();
    for(const [k,v] of vs.entries()){const o=await this.vista(v),g=k?11:16,nx=Math.round(g*Math.sqrt(v[2]/v[3])),ny=Math.round(g*Math.sqrt(v[3]/v[2]));
      for(let j=0;j<ny;j++){this.aviso('Filtro 1 · Buscando todas las siluetas… '+Math.round(100*(k+j/ny)/vs.length)+'%');await new Promise(r=>setTimeout(r,0));for(let i=0;i<nx;i++){const x=v[0]+(i+.5)*v[2]/nx,y=v[1]+(j+.5)*v[3]/ny,X=Math.round(x),Y=Math.round(y);
        // no repetir puntos que ya caen en una pieza bien recortada del mismo color
        const c=color(X,Y);if(S.some(m=>m.nota>.8&&m.n<tot*(k?.02:.004)&&Masc.ve(m,X,Y)&&m.c&&Math.hypot(c[0]-m.c[0],c[1]-m.c[1],c[2]-m.c[2])<38))continue;
        for(const m of await this.corta(o,[[x,y]],null,buena)){m.c=c;mete(m)}}}}
    return S.sort((a,b)=>b.n-a.n)}
}

/* ---------- Motor completo ---------- */
const PROMPT_ESTILO=`Trabajas en el taller "Moldes y Diseños Gaby's": figuras de fieltro que se arman encimando piezas cortadas. De la foto de una figura terminada sacas el DESPIECE: la lista de piezas de fieltro que hay que cortar.`;
class Motor{
  constructor({img,ses,pedir,aviso,colores,ejemplos,correcciones,nombre,colorDe,silutas,banco}){Object.assign(this,{img,pedir,aviso,colores,ejemplos,correcciones,nombre,colorDe,banco});this.refs=[];
    const k=1200/Math.max(img.naturalWidth,img.naturalHeight);this.W=Math.round(img.naturalWidth*k);this.H=Math.round(img.naturalHeight*k);this.R=new Recortador(img,this.W,this.H,ses,aviso);this.S=silutas||null;this.log=[];this.dudas=[]}
  anota(t){this.log.push(t);console.log('[motor] '+t)}
  async ia(prompt,blobs,valida){let e;for(let i=0;i<3;i++){try{const r=await this.pedir(prompt+(i&&e&&e.code==='invalid_json'?'\nOJO: tu respuesta anterior no era JSON válido o venía incompleta. Responde sólo el JSON.':''),blobs);if(valida&&!valida(r))throw{code:'invalid_json'};return r}
      catch(x){e=x;if(!['invalid_json','rate_limited','network','openai','upstream_error','empty_completion'].includes(x&&x.code))throw x;this.anota('reintento IA: '+(x.code||x));if(i<2)await new Promise(r=>setTimeout(r,x.code==='rate_limited'?25000:x.code==='invalid_json'?0:4000))}}throw e}
  lienzo(x,y,w,h,lado=1200){const k=lado/Math.max(w,h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.translate(-x,-y);g.drawImage(this.img,0,0,this.W,this.H);g.k=k;return g}
  blob(g,q=.88){return new Promise(r=>g.canvas.toBlob(r,'image/jpeg',q))}
  camino(m,sg=1.2){const P=new Path2D();for(const L of m.curvas||Masc.curvas(m,sg)){L.forEach(([x,y],i)=>i?P.lineTo(x,y):P.moveTo(x,y));P.closePath()}return P}
  // punto más metido de una silueta, para poner su número
  centro(m,encima=[]){const q=Masc.copia(m);for(const o of encima)Masc.pinta(q,o,0);const b=Masc.pinta(Masc.vacia(q.x-1,q.y-1,q.w+2,q.h+2),q);for(let i=0;i<b.F.length;i++)b.F[i]^=1;const D=Masc.dist(b.F,b.w,b.h);let j=0;for(let i=1;i<D.length;i++)if(D[i]>D[j])j=i;return[b.x+j%b.w+.5,b.y+((j/b.w)|0)+.5,D[j]]}
  marca(g,marcas,tam=13){const k=g.k,usados=[];marcas.forEach(({m,n},i)=>{const col=`hsl(${(n*137)%360} 100% ${n%2?45:62}%)`,P=this.camino(m);g.lineJoin='round';g.strokeStyle='rgba(0,0,0,.65)';g.lineWidth=3.4/k;g.stroke(P);g.strokeStyle=col;g.lineWidth=1.8/k;g.stroke(P)});
    g.textAlign='center';g.textBaseline='middle';marcas.forEach(({m,n,c})=>{const s=tam/k;let [x,y]=c;for(const u of usados)if(Math.abs(u[0]-x)<s*1.7&&Math.abs(u[1]-y)<s*1.05)y=u[1]+s*1.1;usados.push([x,y]);const col=`hsl(${(n*137)%360} 100% ${n%2?45:62}%)`;g.font=`800 ${s}px sans-serif`;const w=g.measureText(n).width+s*.35;g.fillStyle='#000';g.fillRect(x-w/2-.8/k,y-s*.6-.8/k,w+1.6/k,s*1.2+1.6/k);g.fillStyle='#fff';g.fillRect(x-w/2,y-s*.6,w,s*1.2);g.fillStyle='#000';g.fillText(n,x,y+s*.05);g.fillStyle=col;g.fillRect(x-w/2,y+s*.5,w,s*.12)})}

  regla(g){const c=g.canvas;g.save();g.setTransform(1,0,0,1,0,0);g.font='700 13px sans-serif';g.textAlign='left';g.textBaseline='top';for(let t=1;t<10;t++){const x=c.width*t/10,y=c.height*t/10;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(x,0);g.lineTo(x,c.height);g.moveTo(0,y);g.lineTo(c.width,y);g.stroke();for(const [a,b] of [[x+2,2],[2,y+2]]){g.fillStyle='rgba(255,255,255,.8)';g.fillRect(a-1,b-1,26,14);g.fillStyle='#d00';g.fillText(t*100,a,b)}}g.restore()}
  async recortar(){if(!this.S)this.S=await this.R.todo();
    if(!this.C){this.aviso('Filtro 1 · Buscando piezas por color…');await new Promise(r=>setTimeout(r,20));const g=this.lienzo(0,0,this.W,this.H,Math.max(this.W,this.H)),tot=this.W*this.H;let C=this.S.C;if(!C){C=regionesDeColor(g.getImageData(0,0,this.W,this.H).data,this.W,this.H).filter(m=>!(m.x<2||m.y<2||m.x+m.w>this.W-2||m.y+m.h>this.H-2)||m.n<tot*.02);
        // las firmes que el recortador no vio se numeran para que la IA las pueda nombrar; las demás quedan de repuesto
        const ver=C.filter(m=>m.nota>.6&&m.n>tot*.00012&&!this.S.some(o=>Masc.iou(o,m)>.65)).slice(0,60);this.S.push(...ver);this.S.sort((a,b)=>b.n-a.n);C=C.filter(m=>!ver.includes(m));this.S.C=C}this.C=C}
    this.S.forEach((m,i)=>{m.num=i+1;if(!m.c2)m.c2=this.centro(m,this.S.filter((o,j)=>j>i&&o.n<m.n*.8&&Masc.cruce(o,m)>o.n*.8))});this.anota(this.S.length+' siluetas');return this.S}
  async hojas(marcas,lado=1250){// foto completa marcada + 4 acercamientos
    const {W,H}=this,out=[];const vs=marcas.length>25?[[0,0,.55,.55],[.45,0,.55,.55],[0,.45,.55,.55],[.45,.45,.55,.55]]:[[0,0,1,1]];
    for(const [x,y,w,h] of vs){const v=[x*W,y*H,w*W,h*H],g=this.lienzo(...v,lado),dentro=marcas.filter(q=>q.c[0]>v[0]-4&&q.c[0]<v[0]+v[2]+4&&q.c[1]>v[1]-4&&q.c[1]<v[1]+v[3]+4);this.marca(g,dentro,vs.length>1?15:14);out.push(await this.blob(g))}return out}

  /* Filtro 2 */
  async inventario(){const tot=this.W*this.H,colores=this.colores.join(', '),marcas=this.S.filter(m=>m.n<tot*.45).map(m=>({m,n:m.num,c:m.c2}));
    const prompt=`${PROMPT_ESTILO}${this.nombre?` El modelo se llama "${this.nombre}".`:''}
Imagen 1: la foto limpia. Las demás imágenes: la misma foto por partes (acercamientos que se enciman un poco), con cada silueta que encontró el recortador marcada con un contorno y su NÚMERO. Las siluetas pueden ser una pieza completa, sólo un pedazo de una pieza, o algo que no es pieza.
Haz la lista de TODAS las piezas de fieltro, de ATRÁS hacia ADELANTE (primero las bases, al final lo que va hasta encima).
Caja [ymin,xmin,ymax,xmax] de 0 a 1000 y tamaño de cada silueta, para que no confundas a qué contorno pertenece cada número:
${marcas.map(q=>`${q.n}:[${[q.m.y/this.H,q.m.x/this.W,(q.m.y+q.m.h)/this.H,(q.m.x+q.m.w)/this.W].map(v=>Math.round(v*1000))}] ${(100*q.m.n/tot).toFixed(2)}%`).join(' · ')}
REGLAS
1. Cada pieza real va una vez. Una pieza partida por algo que la tapa (el rebozo que se ve a los dos lados del pelo) es UNA pieza: pon todos sus pedazos en "recortes".
2. No partas una pieza por sus sombras, costuras, brillos, bordados o estampado. Una flor de pétalos de un color es una sola pieza; una tela de rayas es una sola pieza color Estampado; una orilla de ondas es una sola pieza.
3. Que no falte nada. Recorre cada figura parte por parte: bases y orillas; pelo, trenzas, sombreros; cara; OJOS por capas (ojo blanco, iris, pupila, brillos); boca, lengua, nariz; orejas, aretes; cuello, ropa, mangas, olanes; brazos, manos, piernas; y cada objeto con sus partes (canasta y su orilla, cada fruta, cada hoja, flor y su centro, moño con sus dos lóbulos y su nudo).
4. Piezas iguales o en espejo (dos ojos, hojas iguales): pon cada una en su renglón y en las repetidas escribe "igual_a" con el id de la primera. Si el tamaño o la forma son claramente distintos, no son iguales.
5. Lo que es muy delgado o va pintado, bordado o cosido (pestañas, cejas, rubor, costuras, flores bordadas en la blusa) NO es pieza: va en "bordados", con el id de la pieza que lo lleva.
6. El fondo (mesa, pared, sombras, letras, logos) va en "fondo" con sus números.
CAMPOS de cada pieza
- id: 1,2,3… en el orden de atrás hacia adelante. figura: a qué figura o personaje pertenece (corto), por si hay varias.
- nombre: corto, en español con acentos, como los de Gaby ("Cara", "Cabello", "Manga", "Hoja", "Orilla de canasta", "Int. de ojo").
- color: uno de: ${colores}.
- cantidad: cuántas se cortan (2 si lleva frente y respaldo para rellenar; si no, 1). nota: "rellenar", "bordar" o "".
- recortes: números de las siluetas que forman la parte visible de ESTA pieza. Usa la silueta que abarca la pieza completa si existe. [] si ninguna sirve.
- caja: [ymin,xmin,ymax,xmax] de la parte visible, de 0 a 1000 sobre la imagen 1 (la cuadrícula va de 100 en 100).
- forma: "circulo", "ovalo", "aro" (dona), "ondas" (orilla de ondas o picos parejos alrededor de una base) o "libre". Sólo pon circulo u ovalo si de verdad se cortaría así.
- orilla_de: sólo para "ondas": id de la base que rodea; si no, 0.
- tapada: true si otra pieza le tapa una parte o la foto la corta.
- igual_a: id de la pieza igual que ya pusiste, o 0.
${this.refTexto(3,'Úsalos para saber en qué piezas partimos este tipo de figura, cómo se llaman y cuántas se cortan.')}${this.ejemplos?`Así ha nombrado Gaby en moldes anteriores:\n${this.ejemplos}\n`:''}${this.correcciones?`Correcciones de Gaby: ${this.correcciones}\n`:''}Responde SOLO JSON:
{"piezas":[{"id":1,"figura":"Muñeca","nombre":"Cara","color":"Carne","cantidad":1,"nota":"","recortes":[14],"caja":[120,300,410,620],"forma":"libre","orilla_de":0,"tapada":true,"igual_a":0}],"bordados":[{"nombre":"Cejas","sobre":1,"recortes":[40,41]}],"fondo":[1,2]}`;
    this.aviso('Filtro 2 · La IA está reconociendo cada pieza…');const gl=this.lienzo(0,0,this.W,this.H,1400);this.regla(gl);const limpia=await this.blob(gl,.9);
    const r=await this.ia(prompt,[limpia,...await this.hojas(marcas),...this.refIm(3)],r=>r&&Array.isArray(r.piezas)&&r.piezas.length>1);
    this.P=[];this.bord=[];this.fondo=new Set((r.fondo||[]).map(Number));const porId=new Map();
    for(const p of r.piezas)if(p&&p.nombre){const q=this.nueva(p);porId.set(+p.id,q);this.P.push(q)}
    r.piezas.forEach(p=>{const q=porId.get(+p.id);if(!q)return;q.igual=porId.get(+p.igual_a)||null;if(q.igual===q)q.igual=null;q.base=porId.get(+p.orilla_de)||null});
    for(const b of r.bordados||[])if(b&&b.nombre)this.bord.push({nombre:String(b.nombre).slice(0,40),sobre:porId.get(+b.sobre)||null,rec:this.nums(b.recortes)});
    this.anota(this.P.length+' piezas, '+this.bord.length+' bordados');await this.asigna()}
  // de éstas sólo hay una por figura: si la IA la vuelve a nombrar es la misma, no otra
  junta(p){if(!/^(cara|cabeza|cuerpo|barba|gorro|base|panza|pecho|boca|nariz|pico|cabello|pelo|sombrero|trompa|vestido)$/i.test(p.nombre))return false;const q=this.P.find(q=>q!==p&&q.vis&&q.nombre.toLowerCase()===p.nombre.toLowerCase()&&q.figura===p.figura);if(!q)return false;if(p.color===q.color){const u=Masc.une(q.vis,p.vis),c=p.caja||q.caja,op=[q.vis,p.vis,Masc.cierra(u,3)].map(m=>[this.cuadra({...m,q:.85,firme:.85},{...q,caja:c}),m]).sort((a,b)=>b[0]-a[0]);q.vis=op[0][1];q.caja=c}this.anota('ya estaba: '+p.nombre);return true}
  // sin dato de qué lleva debajo: si algo la tapa va hasta atrás de sus vecinas, si no, hasta adelante
  lugar(p){if(p.forma==='ondas'&&this.P.includes(p.base))return this.P.indexOf(p.base);const g=p.igual||this.P.find(q=>q!==p&&q.nombre===p.nombre&&q.figura===p.figura&&q.color===p.color);if(g&&this.P.includes(g))return this.P.indexOf(g)+1;if(!p.tapada||!p.vis)return this.P.length;const e=Masc.engorda(p.vis,15),i=this.P.findIndex(q=>q.vis&&Masc.cruce(e,q.vis)>12&&Masc.cruce(q.vis,p.vis)<p.vis.n*.6);return i<0?this.P.length:i}
  nums(l){return[...new Set((Array.isArray(l)?l:[]).map(Number))].filter(n=>this.S[n-1])}
  nueva(p){return{nombre:String(p.nombre).trim().slice(0,50),figura:String(p.figura||'').slice(0,30),color:this.colores.includes(p.color)?p.color:'',cant:Math.max(1,Math.min(60,Math.round(+p.cantidad)||1)),nota:String(p.nota||'').slice(0,40),rec:this.nums(p.recortes),caja:this.caja(p.caja),forma:['circulo','ovalo','aro','ondas'].includes(p.forma)?p.forma:'libre',tapada:p.tapada===true,igual:null,base:null}}
  caja(c){if(!Array.isArray(c)||c.length!==4||!c.every(v=>isFinite(+v)))return null;c=c.map(Number);const y=[c[0],c[2]].sort((a,b)=>a-b),x=[c[1],c[3]].sort((a,b)=>a-b);const r=[x[0]*this.W/1000,y[0]*this.H/1000,x[1]*this.W/1000,y[1]*this.H/1000].map((v,i)=>Math.max(0,Math.min(i%2?this.H:this.W,v)));return r[2]-r[0]>2&&r[3]-r[1]>2?r:null}
  cajaIou(m,c){const a=[m.x,m.y,m.x+m.w,m.y+m.h],i=Math.max(0,Math.min(a[2],c[2])-Math.max(a[0],c[0]))*Math.max(0,Math.min(a[3],c[3])-Math.max(a[1],c[1]));return i/(m.w*m.h+(c[2]-c[0])*(c[3]-c[1])-i)}
  // qué tan bien queda un recorte con lo que dijo la IA de la pieza: lugar, tamaño, color y número. Ninguno manda solo, porque la IA se equivoca en cualquiera
  cuadra(m,p,a){const c=p.caja;let k=0;if(c){const w=c[2]-c[0],h=c[3]-c[1],d=Math.hypot(m.x+m.w/2-(c[0]+c[2])/2,m.y+m.h/2-(c[1]+c[3])/2),t=Math.min(m.w,w)/Math.max(m.w,w)*Math.min(m.h,h)/Math.max(m.h,h);k=.5*this.cajaIou(m,c)+.5*t*Math.exp(-((d/(Math.max(w,h)*.35+16))**2))}
    return 1.5*k+.6*this.tinte(a||this.colorDeMasc(m),p)+.12*(m.q||.8)*(m.firme||.8)+.5*(this.solidez(m)-.8)}
  // 1 = silueta llena; bajo = puro filito o pedazos sueltos
  solidez(m){if(m.sol==null){let h=1;try{h=this.area(this.hull(m))}catch(e){}m.sol=Math.min(1,m.n/Math.max(1,h))}return m.sol}
  matiz([r,g,b]){const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},R=f(r),G=f(g),B=f(b),q=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=q((.4124*R+.3576*G+.1805*B)/.95047),y=q(.2126*R+.7152*G+.0722*B),z=q((.0193*R+.1192*G+.9505*B)/1.08883);return[(116*y-16)*.6,500*(x-y),200*(y-z)]}
  // reparto de siluetas entre todas las piezas a la vez: cada silueta se queda con la pieza a la que mejor le va
  async asigna(){const op=[],fija=new Map(),usada=new Set(),col=new Map(),tot=this.W*this.H,color=m=>{if(!col.has(m))col.set(m,this.colorDeMasc(m));return col.get(m)};
    // primero la lectura directa: los números que dio la IA y, si no hay, un recorte de cerca en su caja
    for(const p of this.P)if(p.rec.length)await this.silueta(p);for(const p of this.P)if(!p.rec.length)await this.silueta(p);
    const L=this.P.filter(p=>p.caja&&p.forma!=='ondas');for(const p of L){const c=p.caja;
      if(p.vis){const t=p.color&&p.color!=='Estampado'?this.tinte(color(p.vis),p):0;op.push({p,m:p.vis,s:this.cuadra(p.vis,p,color(p.vis))+(p.rec.length?.5:.4)-(t<-.6?.35:0),base:true})}
      for(const m of [...this.S,...this.C]){if(m.n>tot*.45||this.fondo.has(m.num)||m.x>c[2]||m.y>c[3]||m.x+m.w<c[0]||m.y+m.h<c[1]||this.cajaIou(m,c)<.15||(p.color&&p.color!=='Estampado'&&this.tinte(color(m),p)<-.25))continue;op.push({p,m,ms:[m],s:this.cuadra(m,p,color(m))-(p.color==='Estampado'?.3:0)})}}
    op.sort((a,b)=>b.s-a.s);for(const o of op){if((o.s<.75&&!o.base)||fija.has(o.p)||(o.ms&&usada.has(o.m))||[...fija.values()].some(f=>Masc.iou(f.m,o.m)>.72))continue;fija.set(o.p,o);if(o.ms)usada.add(o.m)}
    for(const p of L){const o=fija.get(p);if(o&&!o.base){this.anota(`${p.nombre}: en lugar de ${p.rec.join('+')||'la de su caja'} le va mejor ${o.m.num||'una por color'} (${o.s.toFixed(2)})`);p.rec=o.m.num?[o.m.num]:[];p.vis=Masc.limpia(o.m,.03,.02);p.seguro=o.s}
      else if(!o&&p.vis){/* su silueta ya es de otra pieza y nada más le queda: se busca de cerca sin lo que ya tiene dueño */const z=await this.deCerca(p.caja,null,p);if(z&&![...fija.values()].some(f=>Masc.iou(f.m,z)>.72)){p.vis=z;p.rec=[]}}
      p.suelta=!!p.vis&&this.solidez(p.vis)<.5&&p.color!=='Estampado'}}
  dentroDe(m,c){const a=Math.max(0,Math.min(m.x+m.w,c[2]+6)-Math.max(m.x,c[0]-6))*Math.max(0,Math.min(m.y+m.h,c[3]+6)-Math.max(m.y,c[1]-6));return a/(m.w*m.h)}
  // de 1 (es su color) a -1 (nada que ver); 0 si no se sabe
  tinte(a,p){if(!p.color||p.color==='Estampado'||!a)return 0;const h=this.tono(p.color),b=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=this.matiz(a),y=this.matiz(b);return 1-Math.min(2,Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])/38)}
  // qué tanto la orilla de la pieza cae donde la foto de veras cambia de color (sólo donde se ve)
  calidad(p,A=p.A){if(!p.curvas||!p.lleno)return 0;const t=this.tonoDe=this.tonoDe||this.R.suave(),a=A&&Masc.engorda(A,4);let s=0,n=0;for(const L of p.curvas){const Q=this.remuestra(L,4),k=Q.length;if(k<6)continue;for(let i=0;i<k;i++){const [x,y]=Q[i];if(x<9||y<9||x>this.W-9||y>this.H-9||(a&&Masc.ve(a,Math.floor(x),Math.floor(y))))continue;const u=Q[(i-1+k)%k],v=Q[(i+1)%k],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1,X=(v[1]-u[1])/l*7,Y=-(v[0]-u[0])/l*7,c=t(Math.round(x+X),Math.round(y+Y)),d=t(Math.round(x-X),Math.round(y-Y));s+=Math.min(1,Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])/55);n++}}return n>5?s/n:.5}
  // parte visible de la pieza: las siluetas que dijo la IA; si no hay o no cuadran con la caja, se recorta de cerca
  async mejor(p){if(p.caja&&!p.base&&(p.forma==='ondas'||/\bondas?\b|ol[aá]n/i.test(p.nombre))){// orilla que se agrega después: se le busca su base
      const c=p.caja,q=this.P.filter(q=>q!==p&&q.vis&&q.forma!=='ondas').map(q=>[this.cajaIou(q.vis,c),q]).sort((a,b)=>b[0]-a[0])[0];if(q&&q[0]>.6&&q[1].vis.w>this.W*.3){p.forma='ondas';p.base=q[1];this.buscaOrilla(p);if(p.vis)return p.vis}}
    if(!p.caja||p.forma==='ondas')return this.silueta(p);const dic=p.rec.map(n=>this.S[n-1]);let b=.75,m=null;for(const q of [...this.S,...this.C]){if(q.n>this.W*this.H*.5||!(dic.includes(q)||this.cajaIou(q,p.caja)>.15))continue;if(this.P.some(z=>z!==p&&z.vis&&Masc.iou(z.vis,q)>.7))continue;const t=this.cuadra(q,p)+(dic.includes(q)?.4:0);if(t>b){b=t;m=q}}if(b<1.35){const z=await this.deCerca(p.caja,null,p);if(z&&!this.P.some(q=>q!==p&&q.vis&&Masc.iou(q.vis,z)>.7)&&this.cuadra(z,p)-.15>b)m=z}if(!m)return this.silueta(p);p.rec=m.num?[m.num]:[];p.seguro=b;return p.vis=Masc.limpia(m,.03,.02)}
  async silueta(p){let m=p.rec.length?Masc.une(...p.rec.map(n=>this.S[n-1])):null;
    if(p.caja&&p.forma!=='ondas'){const c=p.caja,i=m?this.cajaIou(m,c):0;
      if(!m)m=await this.deCerca(c,null,p);
      else if(i<.3){const z=await this.deCerca(c,null,p),caja=Masc.deCurvas([[[c[0],c[1]],[c[2],c[1]],[c[2],c[3]],[c[0],c[3]]]]),den=Masc.cruce(m,caja)/m.n;
        // pedazo correcto pero incompleto: se junta con lo que se ve de cerca; número equivocado: manda la caja
        if(z&&den>.75&&this.ajena(z,p)<.35&&Masc.cruce(z,m)>m.n*.7&&this.cajaIou(z,c)>Math.max(.55,i*1.5))m=Masc.une(m,z);
        else if(z&&i<.08&&den<.3&&this.cajaIou(z,c)>.5){this.anota(`${p.nombre}: la silueta ${p.rec} no cuadraba con la caja`);m=z}}}
    if(!m&&p.caja&&['circulo','ovalo'].includes(p.forma)){const c=p.caja;m=Masc.deCurvas([Array.from({length:40},(_,i)=>[(c[0]+c[2])/2+(c[2]-c[0])/2*Math.cos(i*Math.PI/20),(c[1]+c[3])/2+(c[3]-c[1])/2*Math.sin(i*Math.PI/20)])])}if(m&&p.rec.length>1)m=Masc.cierra(m,4);p.vis=m?Masc.limpia(m,.03,.02):null;if(!p.vis)this.anota('sin silueta: '+p.nombre);return p.vis}
  async deCerca(c,guia,p){const {W,H}=this,w=c[2]-c[0],h=c[3]-c[1],l=Math.max(Math.max(w,h)*1.9,170),vw=Math.min(W,l),vh=Math.min(H,l),vx=Math.max(0,Math.min(W-vw,(c[0]+c[2]-vw)/2)),vy=Math.max(0,Math.min(H-vh,(c[1]+c[3]-vh)/2));
    const v=await this.R.vista([vx,vy,vw,vh]),op=[...await this.R.corta(v,[],c),...await this.R.corta(v,[[(c[0]+c[2])/2,(c[1]+c[3])/2]],c)];let b=null,bs=0;for(const m of op){const s=(guia?Masc.iou(m,guia)*2:this.cajaIou(m,c)*1.3)+m.q*.5+m.firme*.4-(p?this.ajena(m,p):0);if(s>bs){bs=s;b=m}}return b&&bs>.4?Masc.limpia(b):null}
  // qué tanto un recorte agarra piezas que ya tienen dueño o no tiene el color que dijo la IA
  ajena(m,p){let n=0;for(const q of this.P||[])if(q!==p&&q.vis&&q.vis.n<m.n*1.6&&q.vis.n>m.n*.08)n=Math.max(n,Masc.cruce(q.vis,m)/Math.min(m.n,q.vis.n));let c=0;if(p.color&&p.color!=='Estampado'){const a=this.colorDeMasc(m),h=this.tono(p.color),b=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));if(a)c=Math.max(0,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])-70)/160}
    const hijo=/iris|pupila|brillo|centro|int\.|interior/i.test(p.nombre);return(hijo?0:n*1.1)+Math.min(1,c)}

  /* Filtro 3: todo lo que nadie explicó se vuelve a preguntar */
  async faltantes(vuelta){const {W,H}=this,tot=W*H,exp=Masc.vacia(0,0,W,H);for(const p of this.P)if(p.vis)Masc.pinta(exp,p.vis);for(const n of this.fondo)if(this.S[n-1])Masc.pinta(exp,this.S[n-1]);for(const b of this.bord)for(const n of b.rec)Masc.pinta(exp,this.S[n-1]);
    const usados=new Set([...this.fondo,...this.bord.flatMap(b=>b.rec),...this.P.flatMap(p=>p.rec),...(vuelta>1?[]:this.vistas||[])]),q=[];
    for(const m of this.S){if(usados.has(m.num)||m.n<tot*.00012||m.n>tot*.45)continue;if(this.P.some(p=>p.vis&&Masc.iou(p.vis,m)>.7))continue;let libre=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]&&!Masc.ve(exp,x+m.x,y+m.y))libre++;
      m.libre=libre/m.n;if([...usados].some(n=>this.S[n-1]&&Masc.iou(this.S[n-1],m)>.6))continue;if(vuelta>1&&(this.vistas||[]).includes(m.num)){/* ya dijo que no era nada: sólo se insiste si es una forma firme y de otro color que la pieza donde cae */const cm=this.colorDeMasc(m),b=this.P.filter(p=>p.vis&&Masc.cruce(p.vis,m)>m.n*.6).sort((a,b)=>a.vis.n-b.vis.n)[0],cb=b&&this.colorDeMasc(b.vis);if((m.nota||0)<.7||!cm||(cb&&Math.hypot(cm[0]-cb[0],cm[1]-cb[1],cm[2]-cb[2])<34))continue}q.push({m,n:m.num,c:m.c2})}
    // manchas que no están en ninguna silueta
    if(vuelta===1){const r=Masc.copia(exp);for(const m of this.S)Masc.pinta(r,m);for(let i=0;i<r.F.length;i++)r.F[i]^=1;Masc.cuenta(r);const a=Masc.adelgaza(r,5);if(a)for(const c of Masc.partes(a))if(c.n>tot*.0006){const F=new Uint8Array(a.w*a.h);for(const i of c.px)F[i]=1;const m=Masc.engorda({...a,F},5);const mm=Masc.ajusta(m);mm.num=this.S.length+1;mm.c2=this.centro(mm);mm.libre=1;this.S.push(mm);q.push({m:mm,n:mm.num,c:mm.c2})}}
    this.anota(`filtro 3 vuelta ${vuelta}: ${q.length} siluetas sin explicar`);this.pregunta=q.map(a=>a.n);if(!q.length)return 0;this.aviso(`Filtro 3 · Buscando piezas que falten (${q.length} por aclarar)…`);
    const lista=this.P.map((p,i)=>`${i+1}. ${p.nombre}${p.figura?' ('+p.figura+')':''} ${p.color}`).join('\n');
    const r=await this.ia(`${PROMPT_ESTILO}
Ya tenemos esta lista de piezas, de atrás hacia adelante:\n${lista}
Imagen 1: foto limpia. Las demás: la foto con las siluetas que NO están en la lista, con su número. Revisa una por una y di qué es cada número:
- "pieza": es una pieza de fieltro que FALTA en la lista. Da nombre, color, cantidad, caja, forma, tapada, y "despues_de": número de la lista de la pieza que queda justo debajo de ella.
- "parte": es un pedazo de una pieza que ya está en la lista y que le falta a su silueta ("de": su número en la lista).
- "bordado": va pintado, bordado o cosido sobre una pieza ("de": su número).
- "fondo": es la mesa, la pared o un hueco por donde se ve el fondo.
- "nada": sombra, brillo, estampado, o junta varias piezas que ya están en la lista.
Revisa además si en la foto hay otra pieza de fieltro que no esté en la lista ni tenga número: ponla en "otras" con los mismos datos de una pieza.
Colores: ${this.colores.join(', ')}. caja: [ymin,xmin,ymax,xmax] de 0 a 1000 sobre la imagen 1. forma: circulo, ovalo, aro o libre.
Responde SOLO JSON: {"numeros":[{"n":12,"es":"parte","de":3},{"n":30,"es":"pieza","nombre":"Hoja","color":"Verde bandera","cantidad":1,"caja":[1,2,3,4],"forma":"libre","tapada":true,"despues_de":4,"igual_a":0}],"otras":[]}`,[await this.blob(this.lienzo(0,0,W,H,1400),.9),...await this.hojas(q)],r=>r&&Array.isArray(r.numeros));
    const base=this.P.slice(),nuevas=[];let k=0;this.vistas=[...(this.vistas||[]),...q.map(a=>a.n)];
    for(const o of r.numeros){const m=this.S[+o.n-1];if(!m)continue;const p=base[+o.de-1];if(o.es==='fondo')this.fondo.add(m.num);else if(o.es==='parte'&&p){p.rec.push(m.num);p.vis=Masc.cierra(Masc.une(p.vis,m),3);k++}else if(o.es==='bordado'&&p){this.bord.push({nombre:String(o.nombre||'Bordado').slice(0,40),sobre:p,rec:[m.num]})}else if(o.es==='pieza'&&o.nombre){nuevas.push([{...o,recortes:[+o.n]},+o.despues_de])}}
    for(const o of r.otras||[])if(o&&o.nombre&&o.caja)nuevas.push([o,+o.despues_de]);
    for(const [o,d] of nuevas){const p=this.nueva(o);if(!p.figura)p.figura=base[d-1]?.figura||'';p.igual=base[+o.igual_a-1]||null;await this.mejor(p);if(!p.vis)continue;if(this.P.some(q=>q.vis&&Masc.iou(q.vis,p.vis)>.75))continue;if(this.junta(p))continue;const i=base[d-1]?this.P.indexOf(base[d-1])+1:this.lugar(p);this.P.splice(i,0,p);k++;this.anota('faltaba: '+p.nombre)}
    return k}

  /* Orden y parte visible: lo de adelante le gana a lo de atrás */
  colorDeMasc(m){if(!this.px){const g=this.lienzo(0,0,this.W,this.H,this.W>this.H?this.W:this.H);this.px=g.getImageData(0,0,this.W,this.H).data}const c=[[],[],[]],paso=Math.max(1,Math.floor(m.F.length/3000));for(let i=0;i<m.F.length;i+=paso)if(m.F[i]){const X=i%m.w+m.x,Y=((i/m.w)|0)+m.y;if(X<0||Y<0||X>=this.W||Y>=this.H)continue;const j=(Y*this.W+X)*4;for(let k=0;k<3;k++)c[k].push(this.px[j+k])}return c[0].length?c.map(a=>a.sort((x,y)=>x-y)[a.length>>1]):null}
  // un punto de la foto sólo puede ser de una pieza: si dos se lo pelean, gana la del color que corresponde
  reparte(l=this.P){const dif=(a,b)=>a&&b?Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]):0;
    for(let j=0;j<this.P.length;j++){const q=this.P[j];if(!q.vis||q.fija||!l.includes(q))continue;
      for(let i=0;i<j;i++){const p=this.P[i];if(!p.vis||p.fija||p===q)continue;const n=Masc.cruce(p.vis,q.vis);if(n<120||n<Math.min(p.vis.n,q.vis.n)*.04)continue;const sp=Masc.quita(p.vis,q.vis),sq=Masc.quita(q.vis,p.vis);if(!sq||sq.n<q.vis.n*.15)continue;
        // p va detrás de q: lo compartido se reparte por color
        const cp=sp&&sp.n>p.vis.n*.1?this.colorDeMasc(sp):this.colorDeMasc(p.vis),cq=this.colorDeMasc(sq),com=Masc.comunes(q.vis,p.vis);let suyo;
        // toda la parte visible de p cae dentro de q, que va encima: si q la tapara no se vería, así que es de p
        if(com.n>p.vis.n*.8&&p.vis.n<q.vis.n*.92)suyo=com;else if(dif(cp,cq)<90)continue;
        else if(p.color==='Estampado'||q.color==='Estampado'){const cc=this.colorDeMasc(com);suyo=dif(cc,cp)+18<dif(cc,cq)&&p.color!=='Estampado'?com:null}
        else{const c=this.tonoDe=this.tonoDe||this.R.suave();suyo=Masc.copia(com);for(let y=0;y<com.h;y++)for(let x=0;x<com.w;x++)if(com.F[y*com.w+x]){const t=c(x+com.x,y+com.y);if(dif(t,cp)>=dif(t,cq))suyo.F[y*com.w+x]=0}suyo=Masc.ajusta(suyo);suyo=suyo&&Masc.abre(suyo,3)}
        if(!suyo||suyo.n<150)continue;const v=Masc.quita(q.vis,Masc.engorda(suyo,3));if(v&&v.n>q.vis.n*.06&&v.n>60){q.vis=Masc.limpia(Masc.abre(v,2.5),.06,.02);this.anota(`${q.nombre}: se le quitó un pedazo de ${p.nombre}`)}
        const ajeno=Masc.quita(com,suyo),w=ajeno&&Masc.quita(p.vis,Masc.engorda(ajeno,2));if(w&&w.n>p.vis.n*.2&&ajeno.n>400)p.vis=Masc.limpia(Masc.abre(w,2),.03,.02)}}
    for(let j=0;j<this.P.length;j++){const q=this.P[j];if(!q.vis||!l.includes(q))continue;
      // lo que tiene encima casi la cubre toda: su silueta era la del grupo, queda sólo lo que se ve de ella
      const enc=this.P.slice(j+1).filter(z=>z.vis&&z.vis.n<q.vis.n*.8&&Masc.cruce(z.vis,q.vis)>z.vis.n*.7).map(z=>z.vis);if(enc.length){const r=Masc.quita(q.vis,...enc.map(z=>Masc.engorda(z,2)));if(r&&r.n<q.vis.n*.3&&!['circulo','ovalo'].includes(q.forma)&&!/cara|ojo|iris|pupila|cabeza|centro/i.test(q.nombre)){const o=Masc.abre(r,2);if(o&&o.n>60)q.vis=Masc.limpia(o,.12,.02)}}}}
  // los huequitos sin dueño entre piezas (sombra, costura) se le dan a la pieza vecina de ese color, para que las orillas se toquen
  tapaHuecos(alc=130){const {W,H}=this,L=new Int16Array(W*H).fill(-1);this.P.forEach((p,i)=>{if(p.vis)for(let y=0;y<p.vis.h;y++)for(let x=0;x<p.vis.w;x++)if(p.vis.F[y*p.vis.w+x]){const X=x+p.vis.x,Y=y+p.vis.y;if(X>=0&&Y>=0&&X<W&&Y<H)L[Y*W+X]=i}});for(const n of this.fondo){const m=this.S[n-1];if(m)for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]){const i=(y+m.y)*W+x+m.x;if(L[i]<0)L[i]=-2}}
    const col=this.P.map(p=>p.vis&&!p.fija&&p.forma!=='ondas'&&p.color!=='Estampado'?this.colorDeMasc(p.vis):null),t=this.tonoDe=this.tonoDe||this.R.suave();this.colorDeMasc(this.P.find(p=>p.vis)?.vis||Masc.vacia(0,0,2,2));
    // relieve: qué tanto cambia el color en cada punto. El relleno avanza primero por lo liso, así dos piezas del mismo color se topan justo en la costura
    const px=this.px,gr=new Uint8Array(W*H),b1=new Float32Array(W*H);for(let i=0;i<W*H;i++)b1[i]=px[i*4]*.35+px[i*4+1]*.45+px[i*4+2]*.2;const b2=new Float32Array(W*H);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){let s=0;for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)s+=b1[(y+j)*W+x+k];b2[y*W+x]=s/25}
    for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){const i=y*W+x;gr[i]=Math.min(63,Math.hypot(b2[i+2]-b2[i-2],b2[i+2*W]-b2[i-2*W])*1.6)}
    const cola=Array.from({length:64},()=>[]),paso=new Uint16Array(W*H),gan=new Map();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(L[i]>=0&&col[L[i]]&&(L[i-1]===-1||L[i+1]===-1||L[i-W]===-1||L[i+W]===-1))cola[gr[i]].push(i)}
    for(let n=0;n<64;n++){const Q=cola[n];while(Q.length){const tanda=Q.splice(0);for(const i of tanda){const q=L[i],c=col[q];if(paso[i]>=(this.P[q].suelta?alc:9))continue;for(const j of [i-1,i+1,i-W,i+W]){const x=j%W,y=(j/W)|0;if(L[j]!==-1||x<1||y<1||x>=W-1||y>=H-1)continue;const z=t(x,y);if(Math.hypot(z[0]-c[0],z[1]-c[1],z[2]-c[2])>(paso[i]<13?62:42))continue;L[j]=q;paso[j]=paso[i]+1;cola[Math.max(n,gr[j])].push(j);(gan.get(q)||gan.set(q,[]).get(q)).push(j)}}}}
    for(const [q,l] of gan){const p=this.P[q];if(l.length<8)continue;let a=W,b=H,c=0,d=0;for(const i of l){const x=i%W,y=(i/W)|0;a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}const m=Masc.vacia(a,b,c-a+1,d-b+1);for(const i of l)m.F[(((i/W)|0)-b)*m.w+i%W-a]=1;m.n=l.length;const u=Masc.une(p.vis,m),g=Masc.abre(u,1.5);if(g){if(!p.suelta){p.tm=g;continue}let z=Masc.limpia(Masc.cierra(Masc.une(g,p.vis),2.5),.03,.004);const rr=Math.min(8,Math.sqrt(z.n)/45),w=Masc.abre(Masc.cierra(z,rr),rr);if(w&&w.n>z.n*.93)z=Masc.limpia(w,.03,.004);p.vis=z}}}
  capasVisibles(){this.P=this.P.filter(p=>p.vis||p.forma==='ondas');
    for(let i=0;i<this.P.length;i++){const p=this.P[i];if(!p.vis)continue;p.bruto=p.bruto||p.vis;p.frente=[];for(let j=i+1;j<this.P.length;j++){const q=this.P[j];if(!q.vis)continue;const dentro=Masc.cruce(p.vis,q.vis);if(dentro>q.vis.n*.9&&q.vis.n>p.vis.n*.97)continue;p.frente.push(q)}}}
  tapa(p){const l=p.frente.flatMap(q=>[q.vis,q.vis&&q.tm]).filter(Boolean);return l.length?Masc.une(...l):null}

  /* Filtro 4 */
  // qué tanto de la orilla visible toca algo que va encima (o la orilla de la foto)
  contacto(p){const V=p.vis,A=this.tapa(p);p.A=A;if(!A&&V.x>2&&V.y>2&&V.x+V.w<this.W-2&&V.y+V.h<this.H-2)return 0;const E=Masc.engorda(V,5);let t=0,n=0;for(let y=0;y<E.h;y++)for(let x=0;x<E.w;x++){if(!E.F[y*E.w+x]||Masc.ve(V,x+E.x,y+E.y))continue;n++;const X=x+E.x,Y=y+E.y;if(X<1||Y<1||X>=this.W-1||Y>=this.H-1||(A&&Masc.ve(A,X,Y)))t++}return t/Math.max(1,n)}
  async completar(){for(const p of this.P)if(p.forma==='ondas'&&!p.vis)this.buscaOrilla(p);this.reparte();this.tapaHuecos();this.capasVisibles();const pedir=[];
    for(const p of this.P)if(p.vis&&!p.fija&&p.forma!=='ondas')p.toca=this.contacto(p);
    // de cada grupo de piezas iguales manda la que se ve más completa: ésa se completa, se revisa y se dibuja
    {const raiz=p=>{let q=p,k=0;while(q.igual&&k++<50)q=q.igual;return q},g=new Map();for(const p of this.P){const r=raiz(p);(g.get(r)||g.set(r,[]).get(r)).push(p)}for(const l of g.values()){if(l.length<2)continue;const v=l.filter(p=>p.vis);if(!v.length)continue;const mx=Math.max(...v.map(p=>p.vis.n)),b=v.slice().sort((a,b)=>((a.toca||0)-a.vis.n/mx*.3)-((b.toca||0)-b.vis.n/mx*.3))[0];for(const p of l)p.igual=p===b?null:b}}
    for(const p of this.P){if(!p.vis||p.fija||p.forma==='ondas'||p.igual)continue;if(p.toca>.08||(p.tapada&&p.toca>.03))if(!['circulo','ovalo','aro'].includes(p.forma)||(p.toca>.22&&p.forma!=='aro'))pedir.push(p)}
    this.anota('por completar: '+pedir.map(p=>p.nombre+' '+Math.round(p.toca*100)+'%').join(', '));
    for(let i=0;i<pedir.length;i+=4){this.aviso(`Filtro 4 · Completando las piezas tapadas… ${Math.min(i+4,pedir.length)} de ${pedir.length}`);try{await this.contornos(pedir.slice(i,i+4))}catch(e){if(e&&e.code==='cancelled')throw e;this.anota('sin contornos de la IA: '+(e.code||e))}}
    this.sinDueno();for(const p of this.P)if(p.vis&&!p.fija&&p.forma!=='ondas')this.cierraForma(p);
    for(const p of this.P)if(p.forma==='ondas')this.ondas(p)}
  // lo que se ve de la figura y ninguna pieza reclamó: una pieza puede crecer hacia ahí si la IA lo dice
  sinDueno(){const r=Masc.vacia(0,0,this.W,this.H);for(const p of this.P)if(p.vis)Masc.pinta(r,p.vis);for(const n of this.fondo)if(this.S[n-1])Masc.pinta(r,this.S[n-1]);for(let i=0;i<r.F.length;i++)r.F[i]^=1;this.libre=Masc.cuenta(r)}
  // lo que nadie reclamó cerca de la pieza y además es de su color; la mesa y la pared nunca
  suelto(p,V,P){if(p.color==='Estampado')return this.libre;const k=Masc.comunes(Masc.engorda(Masc.deCurvas([P]),8),this.libre),m=this.colorDeMasc(V),t=this.tonoDe=this.tonoDe||this.R.suave();if(!k||!m)return null;for(let i=0;i<k.F.length;i++)if(k.F[i]){const c=t(Math.max(0,k.x+i%k.w),Math.max(0,k.y+((i/k.w)|0)));if(Math.hypot(c[0]-m[0],c[1]-m[1],c[2]-m[2])>48)k.F[i]=0}const z=Masc.ajusta(k);return z&&z.n>30?Masc.abre(z,2):null}
  async contornos(g,motivo){const im=[],v=[];for(const p of g){let b=p.vis;if(p.caja){const c=p.caja,x=Math.min(b.x,c[0]),y=Math.min(b.y,c[1]);b={x,y,w:Math.max(b.x+b.w,c[2])-x,h:Math.max(b.y+b.h,c[3])-y}}const l=Math.max(b.w,b.h),m=Math.max(30,l*.35),x=b.x-m,y=b.y-m,w=b.w+2*m,h=b.h+2*m,c=this.lienzo(x,y,w,h,900),P=this.camino(p.vis);c.fillStyle='rgba(0,255,120,.28)';c.fill(P,'evenodd');c.strokeStyle='#000';c.lineWidth=4/c.k;c.stroke(P);c.strokeStyle='#0f8';c.lineWidth=2.2/c.k;c.stroke(P);v.push([x,y,w,h]);this.regla(c);im.push(await this.blob(c))}
    this.ultimos=g.map((p,i)=>({nombre:p.nombre,figura:p.figura,v:v[i]}));
    const r=await this.ia(`${PROMPT_ESTILO}
Cada imagen es un acercamiento de UNA pieza; en verde está marcada la parte que se ve. Lo demás de esa pieza queda escondido debajo de otras piezas o la foto lo cortó. Dibuja el contorno de la pieza COMPLETA, como se corta en el fieltro ANTES de armar: sigue la orilla real donde se ve y continúa la forma con naturalidad por debajo de lo que la tapa (una cara sigue redonda debajo del pelo, una hoja llega hasta su punta o su base, una canasta sigue debajo de la mano, un cabello sigue como casco por detrás de la cara). No dibujes muescas donde otra pieza la tapa.${this.refTexto(2,'Si dudas cómo va completa una pieza (nariz, gorro, barba, ropa, base), dibújala como la cortamos ahí.')} Lo blanco alrededor es fuera de la foto: ahí también puede seguir la pieza.
${g.map((p,i)=>`Imagen ${i+1}: ${p.nombre}${p.figura?' de '+p.figura:''}, ${p.color.toLowerCase()}.${p.motivo?' Antes salió mal: '+p.motivo+'.':''}${p.frente?.length?' Encima lleva: '+[...new Set(p.frente.filter(q=>q.vis&&Masc.cruce(Masc.engorda(p.vis,6),q.vis)>0).map(q=>q.nombre))].slice(0,10).join(', ')+'.':''}`).join('\n')}
Cada imagen trae una cuadrícula con números de 100 en 100 para ubicar los puntos. Da de 16 a 48 puntos [y,x] de 0 a 1000 sobre SU imagen, en orden alrededor de la pieza; más puntos en curvas y puntas. "forma": "circulo" u "ovalo" si la pieza completa es eso; si no, "libre".
Responde SOLO JSON: {"piezas":[{"imagen":1,"forma":"libre","contorno":[[y,x],[y,x]]}]}`,[...im,...this.refIm(2)],r=>r&&Array.isArray(r.piezas));
    for(const o of r.piezas){const p=g[+o.imagen-1],b=v[+o.imagen-1];if(!p||!Array.isArray(o.contorno))continue;const q=o.contorno.filter(a=>Array.isArray(a)&&a.length===2&&a.every(z=>isFinite(+z))).map(a=>a.map(Number));if(q.length<5)continue;
      // cada IA da los puntos en su orden (y,x o x,y): se usa el que sí cae sobre la pieza
      const op=[q.map(([y,x])=>[b[0]+x*b[2]/1000,b[1]+y*b[3]/1000]),q.map(([x,y])=>[b[0]+x*b[2]/1000,b[1]+y*b[3]/1000])].map(P=>({P,s:Masc.iou(Masc.deCurvas([P]),p.vis)})).sort((a,b)=>b.s-a.s);
      p.contorno=op[0].P;if(['circulo','ovalo'].includes(o.forma))p.forma=o.forma}}
  // acomoda el contorno de la IA para que su orilla caiga sobre la orilla real
  encaja(P,V,A){const cx=V.x+V.w/2,cy=V.y+V.h/2,l=Math.max(V.w,V.h),nota=([dx,dy,sx,sy])=>{const C=Masc.deCurvas([P.map(([x,y])=>[cx+(x-cx)*sx+dx,cy+(y-cy)*sy+dy])]),en=Masc.cruce(C,V);let mal=C.n-en;if(A){const f=Masc.quita(C,V);mal=f?f.n-Masc.cruce(f,A):0}for(const[k,z] of [[0,0]]){}
      const fuera=Math.max(0,this.fueraFoto(C));return en-(V.n-en)-.8*Math.max(0,mal-fuera)};
    let t=[0,0,1,1],n=nota(t);for(const paso of [.05,.025,.012,.006])for(let vuelta=0;vuelta<4;vuelta++){let mejora=false;for(const d of [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]]){const u=[t[0]+d[0]*paso*l,t[1]+d[1]*paso*l,t[2]+d[2]*paso,t[3]+d[3]*paso];if(Math.abs(u[0])>.12*l||Math.abs(u[1])>.12*l||Math.abs(u[2]-1)>.16||Math.abs(u[3]-1)>.16)continue;const z=nota(u);if(z>n){n=z;t=u;mejora=true}}if(!mejora)break}
    return{P:P.map(([x,y])=>[cx+(x-cx)*t[2]+t[0],cy+(y-cy)*t[3]+t[1]]),nota:n/V.n}}
  fueraFoto(C){let n=0;for(let y=0;y<C.h;y++)for(let x=0;x<C.w;x++)if(C.F[y*C.w+x]&&(x+C.x<0||y+C.y<0||x+C.x>=this.W||y+C.y>=this.H))n++;return n}
  permitido(C,V,A,r=3){const q=Masc.copia(C),a=A&&Masc.engorda(A,r),b=Masc.engorda(V,1.5);for(let y=0;y<q.h;y++)for(let x=0;x<q.w;x++){const X=x+q.x,Y=y+q.y;if(q.F[y*q.w+x]&&!Masc.ve(b,X,Y)&&!(a&&Masc.ve(a,X,Y))&&X>=0&&Y>=0&&X<this.W&&Y<this.H)q.F[y*q.w+x]=0}return Masc.ajusta(q)}
  // pedazos que se apuntó una pieza de atrás pero que no tienen su color: si la IA dice que son de p, son de p
  robado(p,C){const t=this.tonoDe=this.tonoDe||this.R.suave(),out=[];for(const b of this.P.slice(0,Math.max(0,this.P.indexOf(p))))if(b.vis&&Masc.cruce(b.vis,C)>80){const m=b.color==='Estampado'?null:this.colorDeMasc(b.vis);if(!m)continue;const k=Masc.comunes(b.vis,C);for(let i=0;i<k.F.length;i++)if(k.F[i]){const c=t(k.x+i%k.w,k.y+((i/k.w)|0));if(Math.hypot(c[0]-m[0],c[1]-m[1],c[2]-m[2])<70)k.F[i]=0}const z=Masc.ajusta(k);if(z)out.push(Masc.cierra(z,7))}return out.length?Masc.une(...out):null}
  // curva suave por los puntos de la IA, sin redondear las puntas
  suaviza(P){for(let k=0;k<4;k++){const q=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],co=(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1);if(co>-.2)q.push(b);else q.push([b[0]+u[0]*.25,b[1]+u[1]*.25],[b[0]+v[0]*.25,b[1]+v[1]*.25])}P=q}return P}
  hull(m){const p=[];for(let y=0;y<m.h;y++){let a=-1,b=-1;for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]){if(a<0)a=x;b=x}if(a>=0)for(const yy of [y,y+1])p.push([a+m.x,yy+m.y],[b+1+m.x,yy+m.y])}p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const g=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),mitad=l=>{const r=[];for(const q of l){while(r.length>1&&g(r.at(-2),r.at(-1),q)<=0)r.pop();r.push(q)}r.pop();return r};return[...mitad(p),...mitad(p.reverse())]}
  elipse(pts){// ajuste por momentos del contorno visible; con arcos, mínimos cuadrados de cónica
    return this.conica?this.conica(pts):null}
  cierraForma(p){let V=p.vis;const A=p.A;let M=V;
    // círculos y óvalos: curva exacta con la orilla que sí se ve
    if(['circulo','ovalo'].includes(p.forma)){let e=p.contorno&&p.toca>.22?this.arco(p):null;e=e||this.ovalo(p);if(!e||(!p.rec.length&&!p.seguro)){const c=this.redondo(p,e);if(c)e=c}if(e){p.curvas=[e];p.lleno=Masc.deCurvas([e]);return}}
    // aro: círculo de afuera y hueco, medidos en la foto (el hueco es lo de adentro que no tiene el color de la pieza)
    if(p.forma==='aro'){const R=Masc.rellena(V),cc=this.colorDeMasc(Masc.adelgaza(R,R.w*.06)&&Masc.quita(R,Masc.adelgaza(R,R.w*.16))||R);const h=Masc.copia(R),t=this.R.suave();for(let y=0;y<R.h;y++)for(let x=0;x<R.w;x++){const i=y*R.w+x;if(!R.F[i])continue;const X=Math.min(this.W-1,x+R.x),Y=Math.min(this.H-1,y+R.y),j=(Y*this.W+X)*4;if(X<0||Y<0||Math.hypot(this.px[j]-cc[0],this.px[j+1]-cc[1],this.px[j+2]-cc[2])<95)h.F[i]=0}
      let H=Masc.adelgaza(R,R.w*.12)&&Masc.ajusta(h)&&Masc.comunes(h,Masc.adelgaza(R,R.w*.12));H=H&&Masc.limpia(Masc.abre(H,1.5),.5,.5);const f=q=>Math.sqrt(q.n/Math.PI);const ov=this.ovalo({...p,vis:R,forma:'ovalo'});const E=ov||this.conica(Masc.curvas(R,1.2)[0]);
      if(E){const M=Masc.deCurvas([E]),cx=E.reduce((a,q)=>a+q[0],0)/E.length,cy=E.reduce((a,q)=>a+q[1],0)/E.length,k=H&&f(H)>f(M)*.2&&f(H)<f(M)*.85?f(H)/f(M):.42;p.curvas=[E,E.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]).reverse()];p.lleno=Masc.deCurvas(p.curvas);return}}
    if(p.toca>.03){let C=null;
      let A3=A;if(p.contorno){this.sinDueno();const P0=this.suaviza(p.contorno),rb=this.robado(p,Masc.engorda(Masc.deCurvas([P0]),8));A3=Masc.une(A,this.suelto(p,V,P0),rb);let z=this.encaja(P0,V,A3);{const o=this.otras(V,A);for(const k of z.nota<.5?o:[]){const q=this.encaja(k,V,A3);if(q.nota>z.nota+.4){z=q;this.anota(p.nombre+': lo tapado se completa por su propia forma')}}}z.P=this.ancla(z.P,V,A);p.encaje=z.nota;C=Masc.deCurvas([z.P]);{const A2=A3,en=Masc.cruce(C,V),f=Masc.quita(C,V),malo=f?f.n-Masc.cruce(f,A2)-this.fueraFoto(f):0;this.anota(`${p.nombre}: encaje ${z.nota.toFixed(2)}, fuera ${(malo/C.n).toFixed(2)}, visible ${(en/V.n).toFixed(2)}`);if(malo>C.n*.36||en<V.n*.35||en<C.n*.05)C=null}
        if(C){// la silueta traía pegado otro pedazo grande que la IA dice que no es de esta pieza
          const s=Masc.quita(V,Masc.engorda(C,Math.max(V.w,V.h)*.02)),x=s&&Masc.abre(s,Math.max(3,Math.max(V.w,V.h)*.025));const cx=x&&x!==s&&this.colorDeMasc(x),cv=cx&&this.colorDeMasc(V),lejos=cx&&Math.hypot(cx[0]-cv[0],cx[1]-cv[1],cx[2]-cv[2])>80;if(x&&x!==s&&x.n>V.n*(lejos?.012:.06)){const w=Masc.quita(V,Masc.engorda(x,3));if(w&&w.n>V.n*.3){V=Masc.limpia(Masc.abre(Masc.une(Masc.comunes(w,Masc.engorda(C,Math.max(V.w,V.h)*.02))||w),2),.1);M=V}}}else this.anota(`${p.nombre}: contorno de la IA no cuadra (${z.nota.toFixed(2)})`)}
      if(!C&&p.toca>.03){const o=this.otras(V,A).map(k=>this.encaja(k,V,A)).sort((a,b)=>b.nota-a.nota)[0];C=Masc.deCurvas([o&&o.nota>.6?this.ancla(o.P,V,A):this.hull(V)])}
      if(C){const L=Math.max(V.w,V.h),B=this.permitido(C,V,p.contorno?A3:A,Math.min(5,L*.02));if(B){M=Masc.une(V,B);const r=Math.max(2,Math.min(9,L*.03));M=Masc.abre(Masc.cierra(M,r),Math.min(r,4));M=Masc.une(M,Masc.abre(V,Math.max(1.5,Math.min(6,L*.018))));if(p.contorno&&C){p.vis=V;M=Masc.une(M,Masc.comunes(Masc.cierra(M,Math.min(26,L*.06)),C))}
          // sólo lo que sigue pegado a lo visible
          const c=Masc.partes(M).filter(c=>c.px.some(i=>Masc.ve(V,i%M.w+M.x,(i/M.w|0)+M.y)));const F=new Uint8Array(M.w*M.h);for(const q of c)for(const i of q.px)F[i]=1;M=Masc.ajusta({...M,F})}}}
    else M=Masc.abre(Masc.cierra(V,2),Math.max(1.2,Math.min(5,Math.max(V.w,V.h)*.018)));
    // colitas y picos angostos: fuera si están en lo escondido, o si son una lengüita suelta en una pieza redonda (cara, cabello, cabeza…)
    if(p.toca>.03&&p.forma!=='aro'){const L=Math.max(M.w,M.h),red=/^(cara|cabello|pelo|cabeza|base|panza)\b/i.test(p.nombre),w=Masc.abre(M,L*(red?.075:.04));if(w&&w.n>M.n*.9){const so=Masc.quita(M,Masc.engorda(w,2));if(so){const van=Masc.partes(so).filter(c=>c.n>L*L*.0006&&(red&&!/cabello|pelo/i.test(p.nombre)?true:c.px.filter(i=>Masc.ve(V,i%so.w+so.x,((i/so.w)|0)+so.y)).length<c.n*.35));if(van.length){const F=new Uint8Array(so.F.length);for(const c of van)for(const i of c.px)F[i]=1;const q=Masc.quita(M,Masc.engorda(Masc.ajusta({...so,F}),2.5));if(q)M=Masc.limpia(Masc.une(q,w),.05)}}}}
    // agujeros: sólo se respetan los de un aro (o donde de verdad se ve el fondo)
    if(p.forma!=='aro')M=Masc.rellena(M);
    const area=M.n,sg=Math.max(1.1,Math.min(4.6,Math.sqrt(area)/26));p.lleno=M;p.curvas=Masc.curvas(M,sg).filter((c,i)=>!i||this.area(c)>area*.004);
    if(p.forma==='aro'){const l=p.curvas.map(c=>this.conica(c)).filter(Boolean);if(l.length>=2&&l.length<=p.curvas.length){p.curvas=l.slice(0,2)}}
    // casi círculo u óvalo perfecto: se deja perfecto
    else if(area<this.W*this.H*.012){const e=this.conica(p.curvas[0]);if(e){const E=Masc.deCurvas([e]);if(Masc.iou(E,M)>.945){p.curvas=[e];p.lleno=E}}}}
  // círculo chico (iris, pupila, brillo, botón) que el recortador no separó: se busca cerca de la caja dónde adentro tiene su color y afuera no
  redondo(p,e){const c=p.caja;if(!c)return e;this.colorDeMasc(p.vis);const L=Math.max(c[2]-c[0],c[3]-c[1]);if(L>this.W*.09)return e;const h=this.tono(p.color),b=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),d=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.W||y>=this.H)return 120;const j=(y*this.W+x)*4;return Math.min(160,Math.hypot(this.px[j]-b[0],this.px[j+1]-b[1],this.px[j+2]-b[2]))};
    const nota=(x,y,a,z)=>{let n=0,f=0,k=0;for(let i=0;i<24;i++){const t=i*Math.PI/12,u=Math.cos(t),v=Math.sin(t);for(const q of [.3,.62,.88])n+=d(x+a*q*u,y+z*q*v);f+=d(x+a*1.16*u,y+z*1.16*v)+d(x+a*1.32*u,y+z*1.32*v);k++}return f/(k*2)-n/(k*3)};
    const cx=(c[0]+c[2])/2,cy=(c[1]+c[3])/2,rx=(c[2]-c[0])/2,ry=(c[3]-c[1])/2,fx=p.forma==='circulo'?(rx+ry)/2:rx,fy=p.forma==='circulo'?fx:ry;let m=null,best=-1e9;
    for(const k of [.65,.75,.85,.95,1.05,1.18,1.3])for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=cx+i*L*.07,y=cy+j*L*.07,n=nota(x,y,fx*k,fy*k)-4*Math.hypot(i,j)*.5-12*Math.abs(Math.log(k));if(n>best){best=n;m=[x,y,fx*k,fy*k]}}
    if(e){const x=e.reduce((a,q)=>a+q[0],0)/e.length,y=e.reduce((a,q)=>a+q[1],0)/e.length,M=Masc.deCurvas([e]);if(nota(x,y,M.w/2,M.h/2)>best*.75)return e}
    if(best<14&&e)return e;const [x,y,a,z]=best<14?[cx,cy,fx,fy]:m;return Array.from({length:72},(_,i)=>[x+a*Math.cos(i*Math.PI/36),y+z*Math.sin(i*Math.PI/36)])}
  area(c){let a=0;for(let i=0;i<c.length;i++){const [x,y]=c[i],[u,v]=c[(i+1)%c.length];a+=x*v-u*y}return Math.abs(a/2)}
  ovalo(p){const V=p.vis,A=p.A,c=Masc.curvas(Masc.rellena(V),1.2)[0];if(!c)return null;const d=A&&Masc.engorda(A,4);
    const real=c.filter(([x,y])=>!(d&&Masc.ve(d,Math.floor(x),Math.floor(y)))&&x>2&&y>2&&x<this.W-2&&y<this.H-2);let e=null;
    if(real.length>c.length*.3)e=this.conica(real,p.forma==='circulo');
    const vale=e=>{if(!e)return false;const E=Masc.deCurvas([e]),en=Masc.cruce(E,V);if(en<V.n*.92||E.n>V.n*3)return false;const f=Masc.quita(E,V);return!f||f.n-(A?Masc.cruce(f,Masc.engorda(A,4)):0)-this.fueraFoto(f)<V.n*.07};
    if(vale(e))return e;e=this.conica(c,p.forma==='circulo');return vale(e)?e:null}
  // orilla de la pieza que de veras se ve (no la que hace lo que tiene encima)
  orillaReal(V,A,paso=2){const c=Masc.curvas(Masc.rellena(V),1.3)[0];if(!c)return[];const d=A&&Masc.engorda(A,4);return this.remuestra(c,paso).filter(([x,y])=>!(d&&Masc.ve(d,Math.floor(x),Math.floor(y)))&&x>2&&y>2&&x<this.W-2&&y<this.H-2)}
  // otras maneras de completar sin la IA: seguir el óvalo que marca la orilla, o la pieza en espejo
  otras(V,A){const out=[],o=this.orillaReal(V,A);if(o.length>24){const e=this.conica(o);if(e){const E=Masc.deCurvas([e]);if(E.n<V.n*4&&E.n>V.n*.8)out.push(e)}}
    const a=Masc.cierra(V,3);if(a.n>200&&a.n<this.W*this.H*.2){let sx=0,n=0;for(let i=0;i<a.F.length;i++)if(a.F[i]){sx+=i%a.w;n++}for(const cx of [a.x+a.w/2,a.x+sx/n]){const m={...a,F:new Uint8Array(a.F.length)};for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)if(a.F[y*a.w+x])m.F[y*a.w+a.w-1-x]=1;m.x=Math.round(2*cx-a.x-a.w);const u=Masc.une(a,m);out.push(this.remuestra(Masc.curvas(Masc.rellena(Masc.cierra(u,5)),3)[0],4))}}return out}
  // engancha el contorno completo a la orilla que se ve: ahí manda la foto, y lo escondido se acomoda suave entre un enganche y otro
  ancla(P,V,A){const L=Math.max(V.w,V.h),c=Masc.curvas(Masc.rellena(V),1.3)[0];if(!c)return P;const z=A&&Masc.engorda(A,6),R=this.remuestra(c,1.5),m=R.length,o=[];for(let i=0;i<m;i++){const [x,y]=R[i];if((z&&Masc.ve(z,Math.floor(x),Math.floor(y)))||x<3||y<3||x>this.W-3||y>this.H-3)continue;const a=R[(i-4+m)%m],b=R[(i+4)%m],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;o.push([x,y,(b[0]-a[0])/l,(b[1]-a[1])/l])}if(o.length<10)return P;
    const Q=this.remuestra(P,Math.max(1.5,L/160)),n=Q.length;if(n<12)return P;const tol=Math.max(5,Math.min(45,L*.07)),T=Q.map((_,i)=>{const a=Q[(i-2+n)%n],b=Q[(i+2)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]});
    // sólo se engancha a una orilla cercana que además va en la misma dirección
    const d=Q.map(([x,y],i)=>{let b=tol*tol,k=null;for(const q of o){const e=(q[0]-x)**2+(q[1]-y)**2;if(e<b&&Math.abs(q[2]*T[i][0]+q[3]*T[i][1])>.75){b=e;k=q}}return k&&[k[0]-x,k[1]-y]});const ok=d.map((v,i)=>v?i:-1).filter(i=>i>=0);if(ok.length<n*.06)return P;
    const D=d.slice(),lej=Math.max(6,n*.12);for(let j=0;j<ok.length;j++){const a=ok[j],b=ok[(j+1)%ok.length],h=(b-a+n)%n||n;for(let t=1;t<h;t++){const u=Math.max(0,1-t/lej),v=Math.max(0,1-(h-t)/lej),f=t/h,k=h<lej?1:Math.max(u,v);D[(a+t)%n]=h<lej?[d[a][0]*(1-f)+d[b][0]*f,d[a][1]*(1-f)+d[b][1]*f]:[d[a][0]*u+d[b][0]*v,d[a][1]*u+d[b][1]*v]}}
    const S=Math.max(1,Math.round(n*.012)),F=Q.map(([x,y],i)=>{let a=0,b=0;for(let j=-S;j<=S;j++){const v=D[(i+j+n)%n];a+=v[0];b+=v[1]}return[x+a/(2*S+1),y+b/(2*S+1)]});
    const M=Masc.deCurvas([P]),N=Masc.deCurvas([F]),mal=C=>{const f=Masc.quita(C,V);return f?f.n-(A?Masc.cruce(f,A):0)-this.fueraFoto(f):0};return Masc.cruce(N,V)>=Masc.cruce(M,V)*.995&&mal(N)<=mal(M)+V.n*.01?F:P}
  arco(p){const V=p.vis,A=p.A;if(!A)return null;const z=this.encaja(this.suaviza(p.contorno),V,A),d=Masc.engorda(A,4),c=Masc.curvas(Masc.rellena(V),1.2)[0];if(!c||z.nota<-1.5)return null;const fuera=([x,y])=>!Masc.ve(d,Math.floor(x),Math.floor(y))&&x>2&&y>2&&x<this.W-2&&y<this.H-2,v=this.remuestra(c,2).filter(fuera),h=this.remuestra(z.P,4).filter(q=>!fuera(q));const vale=(e,k)=>{if(!e)return null;const E=Masc.deCurvas([e]),C=Masc.deCurvas([z.P]);return Masc.cruce(E,V)>V.n*k&&E.n<V.n*14&&E.n>C.n*.6&&E.n<C.n*1.6?e:null};return vale(this.conica([...v,...v,...h],p.forma==='circulo'),.86)||vale(this.conica([...v,...this.remuestra(z.P,3)],p.forma==='circulo'),.75)}
  // elipse por mínimos cuadrados (Fitzgibbon simplificado con iteración de pesos)
  conica(P,circ){if(P.length<8)return null;let mx=0,my=0;for(const [x,y] of P){mx+=x;my+=y}mx/=P.length;my/=P.length;let s=0;for(const [x,y] of P)s+=Math.hypot(x-mx,y-my);s/=P.length;if(!s)return null;
    const res=(M,b)=>{const n=b.length;for(let c=0;c<n;c++){let k=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[k][c]))k=r;if(Math.abs(M[k][c])<1e-12)return null;[M[c],M[k]]=[M[k],M[c]];[b[c],b[k]]=[b[k],b[c]];for(let r=0;r<n;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let j=c;j<n;j++)M[r][j]-=f*M[c][j];b[r]-=f*b[c]}}return b.map((v,i)=>v/M[i][i])};
    const f=circ?(x,y)=>[[x,y,1],-(x*x+y*y)]:(x,y)=>[[x*x-y*y,x*y,x,y,1],-(x*x+y*y)],n=circ?3:5,M=Array.from({length:n},()=>new Array(n).fill(0)),b=new Array(n).fill(0);
    for(const [X,Y] of P){const [v,t]=f((X-mx)/s,(Y-my)/s);for(let i=0;i<n;i++){b[i]+=v[i]*t;for(let j=0;j<n;j++)M[i][j]+=v[i]*v[j]}}
    for(let i=0;i<n;i++)M[i][i]+=1e-9;const z=res(M,b);if(!z)return null;let a,B,c,d,e,g;if(circ){a=c=1;B=0;[d,e,g]=z}else{a=1+z[0];c=1-z[0];B=z[1];[,,d,e,g]=z}
    const D=4*a*c-B*B;if(D<=1e-6)return null;const x0=(B*e-2*c*d)/D,y0=(B*d-2*a*e)/D,k=-(a*x0*x0+B*x0*y0+c*y0*y0+d*x0+e*y0+g),t=.5*Math.atan2(B,a-c),C=Math.cos(t),S=Math.sin(t),l1=a*C*C+B*C*S+c*S*S,l2=a*S*S-B*C*S+c*C*C;if(k/l1<=0||k/l2<=0)return null;const ra=Math.sqrt(k/l1)*s,rb=Math.sqrt(k/l2)*s;if(!(ra>1&&rb>1)||Math.max(ra,rb)/Math.min(ra,rb)>4)return null;
    const m=Math.max(40,Math.min(400,Math.round(Math.max(ra,rb)*2.5)));return Array.from({length:m},(_,i)=>{const w=2*Math.PI*i/m,u=ra*Math.cos(w),v=rb*Math.sin(w);return[x0*s+mx+u*C-v*S,y0*s+my+u*S+v*C]})}
  remuestra(P,paso){const q=[],n=P.length;let r=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=r;while(t<L){q.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L]);t+=paso}r=t-L}return q}
  /* Orilla de ondas: se mide la onda donde se ve y se repite pareja donde queda tapada o cortada */
  // si nadie dijo cuál es la silueta de la orilla, se junta todo lo de su color que asoma alrededor de la base
  buscaOrilla(p){const b=p.base&&p.base.vis;if(!b||p.vis)return;const L=Math.max(b.w,b.h),R=Masc.deCurvas([this.hull(b)]),E=Masc.engorda(R,L*.14),cerca=[...this.S,...this.C].filter(m=>m.n<b.n*.5&&Masc.cruce(m,E)>m.n*.85&&Masc.cruce(m,R)<m.n*.35&&!(m.x<2||m.y<2||m.x+m.w>this.W-2||m.y+m.h>this.H-2)&&!this.P.some(q=>q!==p&&q.vis&&Masc.iou(q.vis,m)>.6)).map(m=>({m,c:this.colorDeMasc(m)})).filter(q=>q.c);let l=cerca.filter(q=>this.tinte(q.c,p)>.4).map(q=>q.m);
    // ¿color mal dicho? la orilla se delata sola: muchos pedazos parecidos del mismo color, todo alrededor
    if(l.length<3){const d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);let g=[];for(const q of cerca){const z=cerca.filter(o=>d(o.c,q.c)<32);if(z.length>g.length)g=z}if(g.length>7){l=g.map(q=>q.m);const c=this.matiz(g[0].c);let mj=1e9;for(const n of this.colores){if(n==='Estampado')continue;const h=this.tono(n),e=d(c,this.matiz([1,3,5].map(i=>parseInt(h.slice(i,i+2),16))));if(e<mj){mj=e;p.color=n}}}}
    if(l.length>2){p.vis=Masc.cierra(Masc.une(...l),3);this.anota(`${p.nombre}: se armó con ${l.length} ondas de su color`)}}
  ondas(p){const b=p.base&&(p.base.lleno||p.base.vis);if(!b||!p.vis){if(p.vis)this.cierraForma(Object.assign(p,{forma:'libre',A:this.tapa(p),toca:1}));return}
    const prev=this.P.slice(this.P.indexOf(p)+1).filter(q=>q!==p.base&&q.vis).map(q=>q.vis),tapa=prev.length?Masc.une(...prev):null;
    const C=this.remuestra(Masc.curvas(Masc.abre(Masc.cierra(b,14),10),9)[0],2),n=C.length,N=C.map((_,i)=>{const u=C[(i-6+n)%n],v=C[(i+6)%n],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[(v[1]-u[1])/l,-(v[0]-u[0])/l]});
    {const [x,y]=C[0],[a,c]=N[0];if(Masc.ve(b,Math.floor(x+a*12),Math.floor(y+c*12)))for(const v of N){v[0]*=-1;v[1]*=-1}}
    const lim=Math.max(b.w,b.h)*.2,d=new Array(n).fill(null);
    for(let i=0;i<n;i++){let ult=0,ok=true,hueco=0;for(let t=0;t<lim;t++){const x=Math.floor(C[i][0]+N[i][0]*t),y=Math.floor(C[i][1]+N[i][1]*t);if(x<1||y<1||x>=this.W-1||y>=this.H-1||(tapa&&Masc.ve(tapa,x,y)&&!Masc.ve(p.vis,x,y))){if(hueco<5)ok=false;break}if(Masc.ve(p.vis,x,y)){ult=t+1;hueco=0}else if(++hueco>14)break}if(ok&&ult>2)d[i]=ult}
    const vis=d.filter(v=>v!=null).sort((a,b)=>a-b);if(vis.length<n*.12){this.cierraForma(Object.assign(p,{forma:'libre',A:this.tapa(p),toca:1}));return}
    const alto=vis[Math.floor(vis.length*.9)],bajo=vis[Math.floor(vis.length*.06)],sua=d.map((v,i)=>{let s=0,k=0;for(let j=-3;j<=3;j++){const z=d[(i+j+n)%n];if(z!=null){s+=z;k++}}return v==null?null:s/k});
    // valles de la onda
    const val=[],um=bajo+(alto-bajo)*.5;for(let i=0;i<n;i++){const v=sua[i];if(v==null||v>um)continue;let min=true;for(let j=-9;j<=9&&min;j++){const z=sua[(i+j+n)%n];if(z!=null&&(z<v||(z===v&&j<0)))min=false}if(min&&sua[(i+9)%n]!=null&&sua[(i-9+n)%n]!=null)val.push(i)}
    if(val.length<3||alto-bajo<4){this.cierraForma(Object.assign(p,{forma:'libre',A:this.tapa(p),toca:1}));return}
    const sep=val.map((v,i)=>(val[(i+1)%val.length]-v+n)%n||n),ord=sep.slice().sort((a,b)=>a-b),lam=ord[Math.floor(ord.length*.35)],cortes=[];
    val.forEach((v,i)=>{const L=sep[i],k=Math.max(1,Math.round(L/lam));for(let j=0;j<k;j++)cortes.push([v+L*j/k,L/k,k>1])});
    const D=new Array(n).fill(bajo),vb=val.map(i=>sua[i]).sort((a,b)=>a-b)[val.length>>1];for(const [a,L] of cortes)for(let t=0;t<=L;t++){const i=Math.round(a+t)%n,u=2*t/L-1,ideal=vb+(alto-vb)*Math.sqrt(Math.max(0,1-u*u*.97));D[i]=ideal}
    // donde sí se ve se respeta la onda real
    const R=D;const Q=C.map(([x,y],i)=>[x+N[i][0]*R[i],y+N[i][1]*R[i]]);
    const M=Masc.rellena(Masc.une(Masc.deCurvas([Q]),Masc.deCurvas([C])));p.lleno=M;p.curvas=Masc.curvas(M,1.6).slice(0,1);p.onda={n:cortes.length,lam:lam*2,alto,bajo};this.anota(`${p.nombre}: ${cortes.length} ondas (${val.length} valles vistos)`)}

  /* Filtro 5: foto contra corte, pieza por pieza */
  tono(n){return this.colorDe?this.colorDe(n):'#bbb'}
  celda(g,X,Y,w,h,p,n){const m=p.lleno,l=Math.max(m.w,m.h)*1.5+16,lado=(w-12)/2,al=h-40,k=Math.min(lado,al)/l,cx=m.x+m.w/2,cy=m.y+m.h/2;g.save();g.beginPath();g.rect(X,Y+34,lado,al);g.clip();g.fillStyle='#fff';g.fillRect(X,Y+34,lado,al);g.translate(X+lado/2,Y+34+al/2);g.scale(k,k);g.translate(-cx,-cy);g.drawImage(this.img,0,0,this.W,this.H);const P=this.camino(p);g.lineJoin='round';g.strokeStyle='#000';g.lineWidth=4.5/k;g.stroke(P);g.strokeStyle='#0f8';g.lineWidth=2.4/k;g.stroke(P);g.restore();
    g.save();g.beginPath();g.rect(X+lado+6,Y+34,lado,al);g.clip();g.fillStyle='#dfe7ee';g.fillRect(X+lado+6,Y+34,lado,al);g.translate(X+lado+6+lado/2,Y+34+al/2);g.scale(k,k);g.translate(-cx,-cy);g.fillStyle=this.tono(p.color);g.fill(P,'evenodd');g.strokeStyle='#222';g.lineWidth=1.6/k;g.stroke(P);g.restore();
    g.fillStyle='#000';g.font='700 17px sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText(`${n}. ${p.nombre}${p.figura?' · '+p.figura:''} · ${p.cant} pza ${p.color}`.slice(0,74),X+2,Y+16)}
  async revisar(){for(let vuelta=1;vuelta<=3;vuelta++){const l=this.P.filter(p=>p.curvas&&!p.igual&&!p.okIA),malas=[];if(!l.length)break;
      for(let i=0;i<l.length;i+=18){this.aviso(`Filtro 5 · Revisando pieza por pieza… ${Math.min(i+18,l.length)} de ${l.length}${vuelta>1?' (otra vez las corregidas)':''}`);const grupo=l.slice(i,i+18),im=[await this.blob(this.lienzo(0,0,this.W,this.H,1100),.88)];
        for(let j=0;j<grupo.length;j+=6){const c=document.createElement('canvas');c.width=1320;c.height=Math.ceil(Math.min(6,grupo.length-j)/2)*350;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);grupo.slice(j,j+6).forEach((p,q)=>this.celda(g,(q%2)*665+5,Math.floor(q/2)*350,650,342,p,i+j+q+1));im.push(await this.blob(g,.85))}
        this.fichas=grupo.map((p,j)=>({n:i+j+1,nombre:p.nombre,figura:p.figura,i:this.P.indexOf(p)}));
        let r;try{r=await this.ia(`${PROMPT_ESTILO}
Eres la revisora final. Imagen 1: foto de la figura. Las demás son fichas: a la izquierda la foto de cerca con el contorno verde del corte, a la derecha la pieza ya cortada en su color. Arriba, su número, nombre, cantidad y color.
Revisa UNA POR UNA contra la foto. Una pieza está BIEN si su orilla sigue la orilla real donde se ve, si por debajo de lo que la tapa continúa completa y natural, y si el nombre y el color son correctos. Es normal que el contorno verde pase por debajo de otras piezas. No marques detalles que no cambiarían el corte.
Problemas posibles ("problema"):
- "recorte": agarra un pedazo de otra pieza, le falta un pedazo visible o no sigue la orilla.
- "completar": la parte escondida quedó mal, con muescas, picos o cortada como rompecabezas.
- "no_existe": eso no es una pieza de fieltro de la figura.
- "repetida": es la misma pieza que otra ("de": su número).
- "datos": el nombre, la cantidad o el color están mal: da los correctos en "nombre", "cantidad", "color" (${this.colores.join(', ')}).
En "recorte" da además "caja": [ymin,xmin,ymax,xmax] de 0 a 1000 sobre la imagen 1, de la parte visible correcta. En "explica" di en pocas palabras qué está mal.
Responde SOLO JSON con las que están MAL: {"malas":[{"n":3,"problema":"completar","explica":"la cara quedó con una muesca donde va el pelo"}]}. Si todas están bien: {"malas":[]}`,im,r=>r&&Array.isArray(r.malas))}catch(e){if(e&&e.code==='cancelled')throw e;this.anota('sin revisión: '+(e.code||e));this.dudas.push('La IA no alcanzó a revisar todas las piezas.');return}
        for(const p of grupo)p.okIA=true;for(const o of r.malas){const p=l[+o.n-1];if(!p||!grupo.includes(p))continue;malas.push([p,o,l[+o.de-1]])}}
      this.anota(`revisión ${vuelta}: ${malas.length} malas: `+malas.map(([p,o])=>p.nombre+' '+o.problema+' '+(o.explica||'')).join(' | '));if(!malas.length)break;
      if(vuelta===3){for(const [p,o] of malas)if(['recorte','completar'].includes(o.problema)){p.duda=String(o.explica||o.problema).slice(0,120);this.dudas.push(`${p.nombre}: ${p.duda}`)}break}
      const otra=[],ojosMal=new Map();for(const [p,o,q] of malas){if(o.problema==='no_existe'&&!(p.negada=(p.negada||0)+1,p.negada>1||this.calidad(p)<.5)){this.anota(p.nombre+': la IA dice que no existe, pero la foto sí la muestra');p.okIA=false;continue}
        if(o.problema==='repetida'&&q&&q!==p&&p.lleno&&q.lleno&&Masc.iou(p.lleno,q.lleno)<.3){if(!p.igual&&p.color===q.color&&!q.igual)p.igual=q;continue}
        if(o.problema==='no_existe'||(o.problema==='repetida'&&q&&q!==p)){this.P=this.P.filter(z=>z!==p);for(const z of this.P){if(z.igual===p)z.igual=null;if(z.base===p)z.base=null}for(const b of this.bord)if(b.sobre===p)b.sobre=null;continue}
        if(o.problema==='datos'){if(o.nombre)p.nombre=String(o.nombre).trim().slice(0,50);if(this.colores.includes(o.color))p.color=o.color;if(+o.cantidad>0)p.cant=Math.min(60,Math.round(+o.cantidad));continue}
        p.okIA=false;p.previa={q:this.calidad(p),v:{vis:p.vis,curvas:p.curvas,lleno:p.lleno,forma:p.forma,contorno:p.contorno,rec:p.rec}};p.motivo=String(o.explica||'').slice(0,160);if(p.fija){if(!ojosMal.has(p.ojo))ojosMal.set(p.ojo,[]);ojosMal.get(p.ojo).push(p.nombre+': '+p.motivo);continue}if(o.problema==='recorte'){const c=this.caja(o.caja)||p.caja;if(c){const pr={...p,caja:c},op=[...this.S,...this.C].filter(m=>m.n<this.W*this.H*.5&&this.cajaIou(m,c)>.3),z=await this.deCerca(c,null,pr);if(z)op.push(z);let m=null,b=this.cuadra(p.vis,pr)+.08;for(const q of op){const t=this.cuadra(q,pr)-.5*this.ajena(q,pr);if(t>b){b=t;m=q}}if(m){p.vis=Masc.limpia(m,.03,.02);p.contorno=null;p.forma=p.forma==='ondas'?p.forma:'libre'}}}otra.push(p)}
      for(const [o,m] of ojosMal)try{if(!await this.otraVezOjo(o,m.join('; ')))for(const p of o.p)p.okIA=true}catch(e){if(e&&e.code==='cancelled')throw e}
      if(otra.length){const antes=new Map(otra.map(p=>[p,p.previa]));this.capasVisibles();for(const p of otra)if(p.vis)p.toca=this.contacto(p);const t=otra.filter(p=>p.vis&&p.forma!=='ondas');for(let i=0;i<t.length;i+=4){this.aviso('Corrigiendo lo que señaló la revisión…');try{await this.contornos(t.slice(i,i+4))}catch(e){if(e&&e.code==='cancelled')throw e}}this.sinDueno();for(const p of t){p.toca=Math.max(p.toca,.1);this.cierraForma(p)}for(const p of otra)if(p.forma==='ondas')this.ondas(p);
        // la corrección sólo se queda si su orilla cae igual o mejor sobre la foto que la de antes
        for(const p of otra){const a=antes.get(p);if(!a)continue;const q=this.calidad(p);if(!p.curvas||q<a.q-.03){this.anota(`${p.nombre}: se queda como estaba (${a.q.toFixed(2)} contra ${q.toFixed(2)})`);Object.assign(p,a.v);p.okIA=true}}}}}

  /* Piezas iguales: se dibuja una sola vez la que se ve más completa, con la cantidad total */
  firma(p){const m=p.lleno,g=new Uint8Array(1024);for(let j=0;j<32;j++)for(let i=0;i<32;i++)g[j*32+i]=m.F[Math.min(m.h-1,Math.floor((j+.5)*m.h/32))*m.w+Math.min(m.w-1,Math.floor((i+.5)*m.w/32))];return g}
  parecido(a,b){const A=this.firma(a),B=this.firma(b),c=f=>{let i=0,u=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const p=A[y*32+x],q=B[f(x,y)];i+=p&q;u+=p|q}return i/u};return Math.max(c((x,y)=>y*32+x),c((x,y)=>y*32+31-x))*Math.min(a.lleno.n,b.lleno.n)/Math.max(a.lleno.n,b.lleno.n)}
  iguales(){const raiz=p=>{let q=p,k=0;while(q.igual&&k++<50)q=q.igual;return q},base=t=>t.toLowerCase().replace(/\b(izq\w*|der\w*|\d+)\b\.?/g,'').replace(/\s+/g,' ').trim(),v=this.P.filter(p=>p.curvas),g=new Map();for(const p of v){const r=raiz(p);(g.get(r)||g.set(r,[]).get(r)).push(p)}
    // las que la IA no emparejó pero son idénticas
    const R=[...g.keys()];for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(!g.has(a)||!g.has(b)||a.color!==b.color||base(a.nombre)!==base(b.nombre))continue;const gr=Math.max(a.lleno.n,b.lleno.n)>this.W*this.H*.004,k=this.parecido(a,b);if(a.figura!==b.figura&&gr?k>.95:k>(gr||a.fija?.9:.83)){g.get(a).push(...g.get(b));g.delete(b)}}
    const sale=[];for(const l of g.values()){l.sort((a,b)=>(a.igual?1:0)-(b.igual?1:0)||(a.toca||0)-(b.toca||0)||b.lleno.n-a.lleno.n);
      // si una "igual" en realidad es de otro tamaño, va aparte
      const p=l[0],otras=[];let n=p.cant;for(const q of l.slice(1)){const r=q.lleno.n/p.lleno.n,vis=q.vis?q.vis.n/p.lleno.n:0;if(vis>1.3||(q.toca<.12&&(r<.62||r>1.6)))otras.push(q);else n+=q.cant}
      p.grupo=l.filter(q=>!otras.includes(q));p.gemelas=p.grupo.slice(1).map(q=>q.curvas);p.total=n;p.cada=l.length-otras.length>1?l.length-otras.length:0;sale.push(p);for(const q of otras){q.gemelas=[];q.grupo=[q];q.total=q.cant;sale.push(q)}}
    return this.P.filter(p=>sale.includes(p))}
  // marcas internas: dónde va cada pieza que queda encima, y los bordados
  // como en el taller: dentro de cada pieza va calcado todo lo que lleva encima (la base lleva la figura completa, la cara sus ojos, nariz y boca)
  guias(p,todas){const m=p.lleno,g=[],l=[];if(!m)return{g,l};const den=Masc.adelgaza(m,1.5)||m,yo=this.P.indexOf(p),mx=Math.max(m.w,m.h);
    const encima=todas.filter(q=>q!==p&&q.curvas&&q.lleno&&this.P.indexOf(q)>yo&&Masc.cruce(m,q.lleno)>Math.min(q.lleno.n*.2,mx*mx*.01));
    const pon=(L,tapa=[])=>{if(!L||L.length<4)return;const dentro=L.map(([x,y])=>{const X=Math.floor(x),Y=Math.floor(y);return Masc.ve(den,X,Y)&&!tapa.some(t=>Masc.ve(t,X,Y))});if(dentro.every(Boolean)){g.push(L);return}let cur=[];const sale=[];L.forEach((q,i)=>{if(dentro[i])cur.push(q);else{if(cur.length)sale.push(cur);cur=[]}});if(cur.length){if(dentro[0]&&sale.length&&dentro[L.length-1])sale[0]=cur.concat(sale[0]);else sale.push(cur)}for(const z of sale){let n=0;for(let i=1;i<z.length;i++)n+=Math.hypot(z[i][0]-z[i-1][0],z[i][1]-z[i-1][1]);if(n>Math.max(4,mx*.015))l.push(z)}};
    for(const q of encima){const i=this.P.indexOf(q),tapa=todas.filter(z=>this.P.indexOf(z)>i&&z.lleno&&Masc.cruce(z.lleno,q.lleno)>0).map(z=>Masc.adelgaza(z.lleno,1.2)||z.lleno);for(const L of q.curvas)pon(L,tapa)}
    for(const b of this.bord)if(b.sobre===p||encima.includes(b.sobre))for(const n of b.rec){const s=this.S[n-1];if(!s)continue;const z=Masc.comunes(s,m);if(z&&z.n>s.n*.6)for(const L of Masc.curvas(z,1).slice(0,3))pon(L)}
    return{g,l}}

  async correr(){const {W,H}=this;await this.recortar();await this.buscarReferencias();await this.inventario();for(let v=1;v<=3;v++){let n=0;try{n=await this.faltantes(v)}catch(e){if(e&&['cancelled','bad_key','no_ai','not_granted'].includes(e.code))throw e;this.anota('filtro 3 sin respuesta: '+(e&&e.code||e))}if(!n&&!(this.pregunta||[]).length)break}
    await this.ojos();await this.completar();for(let v=0;v<2;v++)if(!await this.comparaDibujo())break;await this.revisar();return this.salida()}
  salida(){const todas=this.P.filter(p=>p.curvas),finales=Cambios.ordena(this.iguales(),todas,p=>p.grupo||[p]),capa=[];
    for(const p of finales){const b=[...new Set(this.bord.filter(b=>b.sobre===p).map(b=>b.nombre.toLowerCase()))];
      capa.push({nombre:p.nombre,figura:p.figura,color:p.color,cant:p.total,nota:p.nota||(b.length?'bordar '+b.join(', '):''),capas:p.curvas,...(z=>({guias:z.g,lineas:z.l}))(this.guias(p,todas)),duda:p.duda||'',gemelas:p.gemelas||[]})}
    // si algo sigue por fuera de la foto, se agranda el lienzo para que quepa
    let a=0,b=0,c=this.W,d=this.H;for(const p of capa)for(const L of p.capas)for(const [x,y] of L){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}a=Math.floor(a);b=Math.floor(b);const mv=L=>L.map(([x,y])=>[x-a,y-b]);if(a||b)for(const p of capa){p.capas=p.capas.map(mv);p.guias=p.guias.map(mv);p.lineas=p.lineas.map(mv);p.gemelas=p.gemelas.map(g=>g.map(mv))}
    for(const p of capa)Object.assign(p,{gemelas:null},Cambios.iguales(p.capas,p.gemelas));
    let t=1e9,u=-1e9;for(const p of todas)for(const L of p.curvas)for(const [,y] of L){t=Math.min(t,y);u=Math.max(u,y)}
    return{W:Math.ceil(c)-a,H:Math.ceil(d)-b,dx:-a,dy:-b,foto:[this.W,this.H],alto:u-t,piezas:capa,dudas:this.dudas,log:this.log}}

  /* Sin IA: borrador con las siluetas enteras, sin nombres. No inventa nada, pero hay que conectar la IA para el molde final */
  async local(color){await this.recortar();const {W,H}=this,tot=W*H;const orilla=m=>{let n=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]&&(x+m.x<2||y+m.y<2||x+m.x>W-3||y+m.y>H-3))n++;return n};
    let l=this.S.filter(m=>m.n>tot*.0002&&!(orilla(m)>(W+H)*.16&&m.n>tot*.04));
    // fuera los grupos que sólo juntan otras siluetas, y los pedacitos de textura
    l=l.filter((m,i)=>{const h=l.filter((o,j)=>j!==i&&o.n<m.n*.85&&Masc.cruce(o,m)>o.n*.92&&!l.some((z,k)=>k!==i&&k!==j&&z.n<m.n*.85&&z.n>o.n*1.05&&Masc.cruce(z,o)>o.n*.92));if(h.length<2)return true;return Masc.cruce(Masc.une(...h),m)<m.n*.8});
    l.sort((a,b)=>b.n-a.n);this.P=l.map((m,i)=>({nombre:'Pieza '+(i+1),figura:'',color:color(m),cant:1,nota:'',rec:[m.num],vis:m,forma:'libre',tapada:false,igual:null,base:null}));this.bord=[];this.fondo=new Set();this.capasVisibles();
    for(const p of this.P){p.toca=0;p.A=null;this.cierraForma(p)}return this.salida()}

  /* Banco de referencias: moldes de Gaby parecidos a esta figura. La IA dice qué es la figura y se traen los que más se parecen */
  async buscarReferencias(){if(!this.banco)return;const tags=await this.banco.etiquetas();if(!tags.length)return;this.aviso('Buscando moldes parecidos en el banco de referencias…');
    try{const r=await this.ia(`${PROMPT_ESTILO}${this.nombre?` El modelo se llama "${this.nombre}".`:''}
Mira la foto y di qué es. Etiquetas que existen en nuestro banco de moldes: ${tags.slice(0,220).join(', ')}.
Escoge las que describen esta figura: primero el tipo de producto (juego de baño, corona, cortinero, letrero…) y luego cada personaje u objeto. No pongas las que no se ven.
Responde SOLO JSON: {"etiquetas":["juego de baño","santa"]}`,[await this.blob(this.lienzo(0,0,this.W,this.H,700),.8)],r=>r&&Array.isArray(r.etiquetas));
      this.refs=await this.banco.parecidos([...r.etiquetas.map(String),this.nombre||'']);this.anota('referencias: '+(this.refs.map(q=>q.nombre).join(' | ')||'ninguna'))}catch(e){if(e&&e.code==='cancelled')throw e;this.anota('sin referencias: '+(e.code||e))}}
  refTexto(n,que){const l=this.refs.slice(0,n);return l.length?`\nLas últimas ${l.length} imágenes son MOLDES NUESTROS de modelos parecidos (${l.map(q=>q.nombre).join('; ')}). ${que} No copies piezas que no estén en la foto: la foto manda.${l.some(q=>q.piezas)?'\nPiezas que llevaron: '+l.filter(q=>q.piezas).map(q=>q.nombre+': '+q.piezas.slice(0,700)).join(' || '):''}\n`:''}
  refIm(n){return this.refs.slice(0,n).map(q=>q.molde)}

  /* Ojos: son lo más chico y lo que más se nota, así que se dibujan aparte, muy de cerca y por capas */
  // pega la curva a la orilla real: cada punto busca el cambio de color más fuerte cerca de él y el ajuste se suaviza para que no tiemble
  iman(P,g,x0,y0,alc){const k=g.k,c=g.canvas,d=g.px=g.px||g.getImageData(0,0,c.width,c.height).data,Q=this.remuestra(P,Math.max(.25,alc/12)),n=Q.length;if(n<16)return P;const R=alc*k,px=(x,y)=>{x=Math.max(0,Math.min(c.width-1,Math.round(x)));y=Math.max(0,Math.min(c.height-1,Math.round(y)));const i=(y*c.width+x)*4;return[d[i],d[i+1],d[i+2]]};
    const N=Q.map((_,i)=>{const a=Q[(i-3+n)%n],b=Q[(i+3)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]}),of=new Float64Array(n),w=new Float64Array(n),h=Math.max(1.5,R*.22);
    Q.forEach(([x,y],i)=>{const X=(x-x0)*k,Y=(y-y0)*k;let m=0,t0=0;for(let t=-R;t<=R;t+=Math.max(.5,R/14)){const a=px(X+N[i][0]*(t-h),Y+N[i][1]*(t-h)),b=px(X+N[i][0]*(t+h),Y+N[i][1]*(t+h)),v=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*(1-.6*Math.abs(t)/R);if(v>m){m=v;t0=t}}of[i]=t0/k;w[i]=Math.min(90,Math.max(0,m-30))*(Math.abs(t0)>R*.93?.15:1)});
    const sg=Math.max(4,n*.04),r=Math.ceil(sg*2.5);return Q.map(([x,y],i)=>{let s=0,q=40;for(let j=-r;j<=r;j++){const z=(i+j+n)%n,f=Math.exp(-j*j/(2*sg*sg))*w[z];s+=f*of[z];q+=f}const t=s/q;return[x+N[i][0]*t,y+N[i][1]*t]})}
  // acomoda la capa completa (mover y estirar parejo) hasta que adentro quede su color y afuera no; así el temblor de la IA no decide el lugar
  asienta(P,g,x0,y0,l,enc){const k=g.k,c=g.canvas,d=g.px=g.px||g.getImageData(0,0,c.width,c.height).data,px=(x,y)=>{x=Math.max(0,Math.min(c.width-1,Math.round((x-x0)*k)));y=Math.max(0,Math.min(c.height-1,Math.round((y-y0)*k)));const i=(y*c.width+x)*4;return[d[i],d[i+1],d[i+2]]};
    const M=Masc.deCurvas([P]),E=enc.length?Masc.une(...enc.map(q=>Masc.deCurvas([q]))):null,v=[[],[],[]];for(let i=0;i<M.F.length;i++)if(M.F[i]){const x=M.x+i%M.w,y=M.y+((i/M.w)|0);if(E&&Masc.ve(E,x,y))continue;const z=px(x+.5,y+.5);for(let j=0;j<3;j++)v[j].push(z[j])}if(v[0].length<5)return P;const col=v.map(a=>a.sort((a,b)=>a-b)[a.length>>1]),dc=z=>Math.min(130,Math.hypot(z[0]-col[0],z[1]-col[1],z[2]-col[2]));
    const cx=M.x+M.w/2,cy=M.y+M.h/2,Q=this.remuestra(P,Math.max(.4,(M.w+M.h)/60)),n=Q.length,h=Math.max(.8,l*.016),N=Q.map((_,i)=>{const a=Q[(i-2+n)%n],b=Q[(i+2)%n],t=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/t,-(b[0]-a[0])/t]});let sg=0;for(let i=0;i<n;i++)sg+=(Q[i][0]-cx)*N[i][0]+(Q[i][1]-cy)*N[i][1];const u=sg<0?-1:1;
    const nota=([a,b,e,f])=>{let s=0;for(let i=0;i<n;i++){const x=cx+(Q[i][0]-cx)*e+a,y=cy+(Q[i][1]-cy)*f+b,X=N[i][0]*u*h,Y=N[i][1]*u*h;const o=px(x+X,y+Y),d=px(x-X,y-Y);s+=dc(o)-dc(d)+.6*Math.min(80,Math.hypot(o[0]-d[0],o[1]-d[1],o[2]-d[2]))}return s/n-160*(Math.hypot(a,b)/l)-34*(Math.abs(Math.log(e))+Math.abs(Math.log(f)))};
    let t=[0,0,1,1],b=nota(t);for(const q of [.05,.025,.012,.006])for(let w=0;w<5;w++){let si=false;for(const z of [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1],[1,0,1,0],[-1,0,1,0],[0,1,0,1],[0,-1,0,1]]){const r=[t[0]+z[0]*q*l,t[1]+z[1]*q*l,t[2]+z[2]*q*2,t[3]+z[3]*q*2];if(Math.abs(r[0])>l*.12||Math.abs(r[1])>l*.12||Math.abs(r[2]-1)>.3||Math.abs(r[3]-1)>.3)continue;const m=nota(r);if(m>b+.05){b=m;t=r;si=true}}if(!si)break}
    return P.map(([x,y])=>[cx+(x-cx)*t[2]+t[0],cy+(y-cy)*t[3]+t[1]])}
  // iris y pupila: círculo u óvalo limpio, ajustado sólo con la orilla que no topa con el ojo; lo demás lo recorta el ojo
  redondea(P,Q,l){const q=this.remuestra(Q,Math.max(.5,l*.01)),t=l*.03,p=this.remuestra(P,Math.max(.4,l*.008)),M=Masc.deCurvas([Q]),lib=p.filter(([x,y])=>Masc.ve(M,Math.floor(x),Math.floor(y))&&!q.some(([a,b])=>Math.abs(a-x)<t&&Math.hypot(a-x,b-y)<t));if(lib.length<p.length*.3)return P;const e=this.conica(lib);if(!e)return P;const a=this.recortaCurva(e,Q),b=this.recortaCurva(P,Q);if(!a||!b)return P;const k=8,E=L=>Masc.deCurvas([L.map(([x,y])=>[x*k,y*k])]);return Masc.iou(E(a),E(b))>.74?e:P}
  esOjo(p){return/\b(ojos?|iris|pupilas?|brillos?|pesta[nñ]as?|p[aá]rpados?|int\.? de ojos?)\b/i.test(p.nombre)}
  async ojos(){const l=this.P.filter(p=>this.esOjo(p)&&(p.vis||p.caja)),g=[];const caja=p=>p.caja||[p.vis.x,p.vis.y,p.vis.x+p.vis.w,p.vis.y+p.vis.h];
    // cada ojo: lo blanco (o lo más grande) y todo lo que le queda adentro
    for(const p of l.slice().sort((a,b)=>{const t=p=>{const c=caja(p);return(c[2]-c[0])*(c[3]-c[1])};return t(b)-t(a)})){const c=caja(p),m=[(c[0]+c[2])/2,(c[1]+c[3])/2],q=g.find(q=>{const w=(q.c[2]-q.c[0])*.22+4,h=(q.c[3]-q.c[1])*.22+4;return m[0]>q.c[0]-w&&m[0]<q.c[2]+w&&m[1]>q.c[1]-h&&m[1]<q.c[3]+h});if(q)q.p.push(p);else g.push({c:c.slice(),p:[p]})}
    // sólo los que de veras son ojos (lo demás se queda como estaba)
    const o=g.filter(q=>q.p.some(p=>/ojo|iris|pupila/i.test(p.nombre)));if(!o.length)return;this.anota(o.length+' ojos');
    for(let i=0;i<o.length;i+=4){this.aviso('Dibujando los ojos de cerca, capa por capa…');try{await this.dibujaOjos(o.slice(i,i+4))}catch(e){if(e&&e.code==='cancelled')throw e;this.anota('ojos sin acercamiento: '+(e.code||e))}}
    // si el ojo no quedó al centro del acercamiento, la IA lo vio mal encuadrado: se repite ya centrado
    const mal=o.filter(q=>{const p=q.p.find(p=>p.fija&&!/brillo|pupila|iris/i.test(p.nombre))||q.p.find(p=>p.fija);if(!p)return false;const m=p.lleno,l=q.v[2];if(Math.hypot(m.x+m.w/2-q.v[0]-l/2,m.y+m.h/2-q.v[1]-l/2)<l*.16&&Math.max(m.w,m.h)<l*.95)return false;q.c=[m.x,m.y,m.x+m.w,m.y+m.h];return true});
    for(let i=0;i<mal.length;i+=4)try{await this.dibujaOjos(mal.slice(i,i+4))}catch(e){if(e&&e.code==='cancelled')throw e}
    // el mismo ojo dibujado dos veces: se queda el más completo
    const hechos=o.filter(q=>q.p.length&&q.p[0].fija).map(q=>({q,m:Masc.une(...q.p.filter(p=>!/pesta/i.test(p.nombre)).map(p=>p.lleno))})).filter(z=>z.m).sort((a,b)=>b.q.p.length-a.q.p.length||b.m.n-a.m.n),van=[];for(const z of hechos){if(van.some(v=>Masc.cruce(v.m,z.m)>Math.min(v.m.n,z.m.n)*.4)){this.P=this.P.filter(p=>!z.q.p.includes(p));this.anota('ojo repetido, se quita')}else van.push(z)}}
  // se le piden puntos (y,x), pero alguna IA los da (x,y). Se decide UNA vez para toda la respuesta, viendo con cuál la orilla cae sobre la foto
  ejeXY(ojos,G){if(ojos.xy!=null)return ojos.xy;let a=0,b=0,n=0;for(const q of ojos){const o=G[+q.imagen-1];if(!o||!Array.isArray(q.capas))continue;const [x0,y0,l]=o.v;for(const c of q.capas){if(!c||!Array.isArray(c.contorno)||/brillo/i.test(c.nombre))continue;const t=c.contorno.filter(z=>Array.isArray(z)&&z.length===2&&z.every(v=>isFinite(+v))).map(z=>z.map(Number));if(t.length<5)continue;const f=P=>{const m=Masc.deCurvas([P]);return m.n>8?this.calidad({curvas:[P],lleno:m},null):0};a+=f(t.map(([y,x])=>[x0+x*l/1000,y0+y*l/1000]));b+=f(t.map(([x,y])=>[x0+x*l/1000,y0+y*l/1000]));n++}}
    ojos.xy=n>0&&b/n>a/n+.12;if(ojos.xy)this.anota('la IA dio los puntos del ojo al revés, se enderezan');return ojos.xy}
  // volver a dibujar un ojo: el nuevo sólo se queda si sus orillas caen mejor sobre la foto y no se fue de su lugar
  async otraVezOjo(o,motivo){const nota=l=>{const q=l.filter(p=>p.fija&&p.lleno&&!/brillo/i.test(p.nombre));return q.length?q.reduce((a,p)=>a+this.calidad(p,null),0)/q.length+Math.min(4,q.length)*.04:0},cen=l=>{const m=Masc.une(...l.map(p=>p.lleno||p.vis));return m?[m.x+m.w/2,m.y+m.h/2,Math.max(m.w,m.h)]:null};
    const P=this.P.slice(),p=o.p,v=o.v,bord=this.bord.slice(),a=nota(p),c=cen(p);await this.dibujaOjos([o],motivo);const d=cen(o.p);if(o.p!==p&&(nota(o.p)<a-.02||(a>.5&&c&&d&&Math.hypot(c[0]-d[0],c[1]-d[1])>c[2]*.3))){this.P=P;o.p=p;o.v=v;this.bord=bord;this.anota('ojo: se queda como estaba');return false}return true}
  async dibujaOjos(G,motivo){const im=[];for(const o of G){const c=o.c,w=c[2]-c[0],h=c[3]-c[1],l=Math.max(w,h)*1.75;o.v=[(c[0]+c[2]-l)/2,(c[1]+c[3]-l)/2,l,l];o.g=this.lienzo(...o.v,800);const m=document.createElement('canvas').getContext('2d');m.canvas.width=m.canvas.height=800;m.drawImage(o.g.canvas,0,0);this.regla(m);im.push(await this.blob(m,.92))}
    this.ultimos=G.map(o=>({nombre:'OJO',figura:o.p[0].figura,v:o.v}));
    const r=await this.ia(`${PROMPT_ESTILO}
Cada imagen es UN ojo de la figura visto muy de cerca (puede verse borroso). Redibújalo por capas con línea limpia, como se corta en fieltro, de ATRÁS hacia ADELANTE.
CÓMO LOS HACE GABY
- "Pestaña": lo negro que rodea el ojo por arriba con sus picos, si lo lleva (va hasta atrás). Su contorno encierra también el ojo.
- "Ojo": lo BLANCO. Es la abertura completa del ojo, también debajo del iris. Casi siempre es como una U al revés: redondo arriba y casi recto o en pico abajo. No es un círculo si en la foto no lo es.
- "Iris": lo de color. Se CORTA donde termina el ojo: si toca la orilla de arriba, de abajo o de un lado, ahí va recortado con la misma forma del ojo, como medio círculo. Incluye lo que queda debajo de la pupila.
- "Pupila": lo negro de adentro, igual, más chica, recortada donde toca la orilla del ojo. No la confundas con la pestaña negra aunque se toquen.
- "Brillo": circulitos u ovalitos blancos, uno por cada uno.
Pon sólo las capas que de verdad se ven en esa imagen; un ojo sencillo puede ser una sola pieza negra con su brillo. Nada de formas raras: sombras y reflejos borrosos no son piezas.${motivo?'\nANTES SALIÓ MAL: '+motivo:''}${this.refTexto(2,'Fíjate cómo cortamos los ojos ahí: la forma del blanco, del iris y de la pupila.')}
Cada imagen trae cuadrícula de 100 en 100. "contorno": de 10 a 40 puntos [y,x] de 0 a 1000 sobre SU imagen, en orden, sobre la orilla real. Para un círculo u óvalo perfecto pon "forma":"ovalo" y su contorno; si está recortado, "libre". Colores: ${this.colores.join(', ')}.
Responde SOLO JSON: {"ojos":[{"imagen":1,"capas":[{"nombre":"Ojo","color":"Blanco","forma":"libre","contorno":[[y,x],[y,x]]}]}]}`,[...im,...this.refIm(2)],r=>r&&Array.isArray(r.ojos)&&r.ojos.length>0);
    for(const q of r.ojos){const o=G[+q.imagen-1];if(!o||!Array.isArray(q.capas))continue;const [x0,y0,l]=o.v,capas=[];let dentro=null;
      const total=q.capas.map(c=>(Array.isArray(c.contorno)?c.contorno:[]).filter(a=>Array.isArray(a)&&a.length===2&&a.every(z=>isFinite(+z))).map(a=>a.map(Number)));
      // orden de los puntos (y,x) o (x,y): el que deja el conjunto más centrado en lo que ya se sabía del ojo
      const cen=f=>{let n=0,e=0;for(const t of total)for(const a of t){const [x,y]=f(a);n++;e+=Math.max(0,o.c[0]-x,x-o.c[2])+Math.max(0,o.c[1]-y,y-o.c[3])}return e/Math.max(1,n)},yx=([y,x])=>[x0+x*l/1000,y0+y*l/1000],xy=([x,y])=>[x0+x*l/1000,y0+y*l/1000],f=this.ejeXY(r.ojos,G)?xy:yx;
      q.capas.forEach((c,i)=>{if(!c||total[i].length<5||!c.nombre)return;const nom=String(c.nombre).trim().slice(0,30),tam=.016;let P=this.asienta(this.suaviza(total[i].map(f)),o.g,x0,y0,l,q.capas.map((z,j)=>j>i&&total[j].length>4?total[j].map(f):null).filter(Boolean));P=this.iman(P,o.g,x0,y0,l*tam);if(/iris|color/i.test(nom)){const A=Masc.deCurvas([P]);let b=.7,w=null;for(const m of [...this.S,...(this.C||[])])if(m.color&&m.n<A.n*1.7&&m.n>A.n*.5){const R=Masc.rellena(m),i=Masc.iou(R,A);if(i>b){b=i;w=R}}if(w&&w.n>60)P=Masc.curvas(w,Math.max(1,Math.min(2.2,Math.sqrt(w.n)/18)))[0]}let M=Masc.deCurvas([P]);if(M.n<6)return;
        if(c.forma==='ovalo'||/brillo/i.test(nom)){const e=this.conica(P);if(e&&Masc.iou(Masc.deCurvas([e]),M)>.8)P=e}
        // iris, pupila y brillo nunca se salen del ojo: se recortan con su misma orilla
        if(dentro&&/iris|pupila|color/i.test(nom))P=this.redondea(P,dentro,l);
        if(dentro&&!/pesta/i.test(nom)){P=this.recortaCurva(P,dentro);if(!P)return;M=Masc.deCurvas([P])}
        if(!/pesta/i.test(nom)&&!/brillo/i.test(nom))dentro=P;
        capas.push(Object.assign(this.nueva({nombre:nom,figura:o.p[0].figura,color:c.color,cantidad:1}),{curvas:[P],lleno:M,vis:M,fija:true,toca:0,ojo:o,caja:[M.x,M.y,M.x+M.w,M.y+M.h]}))});
      if(!capas.length)continue;const idx=Math.min(...o.p.map(p=>this.P.indexOf(p)).filter(i=>i>=0)),pon=idx<0?this.P.length:idx;
      // bordados que la IA había apuntado encima del ojo (pestañas) ya no hacen falta si salieron como pieza
      if(capas.some(c=>/pesta/i.test(c.nombre)))this.bord=this.bord.filter(b=>!/pesta/i.test(b.nombre));
      for(const b of this.bord)if(o.p.includes(b.sobre))b.sobre=null;this.P=this.P.filter(p=>!o.p.includes(p));for(const p of this.P){if(o.p.includes(p.igual))p.igual=null}this.P.splice(Math.min(pon,this.P.length),0,...capas);o.p=capas}}
  // lo de P que cae dentro de Q, en curva exacta (se trabaja a 8 veces la escala para no perder forma en piezas chicas)
  recortaCurva(P,Q){const k=8,E=L=>L.map(([x,y])=>[x*k,y*k]),a=Masc.deCurvas([E(P)]),b=Masc.deCurvas([E(Q)]),m=Masc.comunes(a,b);if(!m||m.n<a.n*.25)return null;if(m.n>a.n*.995)return P;const c=Masc.curvas(Masc.limpia(m,.2),3)[0];return c&&c.filter((_,i)=>i%3===0).map(([x,y])=>[x/k,y/k])}

  /* Redibujo: la figura completa a línea negra sobre fondo blanco, encimando las piezas de atrás hacia adelante */
  redibujo(g,num){const k=g.k;g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore();g.lineJoin='round';for(const p of this.P){if(!p.curvas)continue;const P=this.camino(p);g.fillStyle='#fff';g.fill(P,'evenodd');g.strokeStyle='#000';g.lineWidth=1.5/k;g.stroke(P);
      for(const b of this.bord)if(b.sobre===p)for(const n of b.rec)if(this.S[n-1]){g.lineWidth=.9/k;g.stroke(this.camino(this.S[n-1],1))}}
    if(num){g.textAlign='center';g.textBaseline='middle';const us=[];this.P.forEach((p,i)=>{if(!p.curvas)return;const s=13/k,enc=this.P.slice(i+1).filter(q=>q.lleno&&Masc.cruce(q.lleno,p.lleno)>0).map(q=>q.lleno);let [x,y]=this.centro(p.lleno,enc);for(const u of us)if(Math.abs(u[0]-x)<s*1.6&&Math.abs(u[1]-y)<s)y=u[1]+s;us.push([x,y]);g.font=`700 ${s}px sans-serif`;g.lineWidth=3/k;g.strokeStyle='#fff';g.strokeText(i+1,x,y);g.fillStyle='#d00';g.fillText(i+1,x,y)})}return g}
  async comparaDibujo(){const {W,H}=this;this.aviso('Comparando el dibujo a línea con la foto…');const l=this.P.map((p,i)=>`${i+1}. ${p.nombre}${p.figura?' ('+p.figura+')':''} ${p.color}`).join('\n'),foto=this.lienzo(0,0,W,H,1400);this.regla(foto);
    let r;try{r=await this.ia(`${PROMPT_ESTILO}
Imagen 1: la foto. Imagen 2: nuestro REDIBUJO a línea de esa misma figura, con cada pieza numerada en rojo. El redibujo debe verse igual que la foto calcada: las mismas piezas, con la misma forma y en el mismo lugar.
Piezas, de atrás hacia adelante:\n${l}
Compara parte por parte (bases, pelo, cara, ojos, boca, orejas, ropa, manos, cada objeto) y di:
- "faltan": piezas de fieltro que se ven en la foto y no están en el dibujo. Da nombre, color, cantidad, caja [ymin,xmin,ymax,xmax] de 0 a 1000 sobre la imagen 1, forma (circulo, ovalo, aro o libre), tapada y "despues_de" (número de la pieza que le queda justo debajo).
- "sobran": números que no son una pieza de la foto: formas raras, sombras, reflejos, pedazos sueltos o piezas repetidas.
- "orden": piezas que en el dibujo tapan a otra y en la foto es al revés: {"n":5,"despues_de":9}.
Sé estricta con las formas raras y no inventes piezas. No cuentes pestañas, costuras ni bordados.
Responde SOLO JSON: {"faltan":[],"sobran":[{"n":7,"explica":"es una sombra"}],"orden":[]}`,[await this.blob(foto,.9),await this.blob(this.redibujo(this.lienzo(0,0,W,H,1400),true),.92)],r=>r&&(Array.isArray(r.faltan)||Array.isArray(r.sobran)))}catch(e){if(e&&e.code==='cancelled')throw e;this.anota('sin comparar dibujo: '+(e.code||e));return}
    const base=this.P.slice(),quitar=new Set();let n=0;for(const o of r.sobran||[]){const p=base[+(o.n??o)-1];
        // una pieza grande no se tira por una sola opinión: la confirma la revisión de una por una
        if(p&&p.lleno&&p.lleno.n<W*H*.02&&quitar.size<base.length*.2){const doble=base.some(q=>q!==p&&!quitar.has(q)&&q.lleno&&q.color===p.color&&Masc.iou(q.lleno,p.lleno)>.55);if(!doble&&this.calidad(p)>=.5){this.anota('la IA dice que sobra, pero la foto la muestra: '+p.nombre);continue}quitar.add(p);this.anota('sobraba: '+p.nombre+' '+(o.explica||''))}}
    this.P=this.P.filter(p=>!quitar.has(p));for(const p of this.P){if(quitar.has(p.igual))p.igual=null;if(quitar.has(p.base))p.base=null}for(const b of this.bord)if(quitar.has(b.sobre))b.sobre=null;
    for(const o of r.orden||[]){const p=base[+o.n-1],q=base[+o.despues_de-1];if(!p||!q||p===q||quitar.has(p)||quitar.has(q))continue;this.P.splice(this.P.indexOf(p),1);this.P.splice(this.P.indexOf(q)+1,0,p);n++}
    const nuevas=[],ojosOtra=new Map(),ojosYa=[...new Set(this.P.filter(p=>p.fija&&p.ojo).map(p=>p.ojo))];for(const o of r.faltan||[]){if(!o||!o.nombre||!o.caja)continue;const p=this.nueva(o),q=base[+o.despues_de-1];
      // algo de un ojo que ya está dibujado: si de veras le falta esa capa se redibuja el ojo completo, nunca se encima un pedazo
      if(this.esOjo(p)&&p.caja){const c=p.caja,x=(c[0]+c[2])/2,y=(c[1]+c[3])/2,e=ojosYa.find(e=>{const k=e.c,w=(k[2]-k[0])*.45,h=(k[3]-k[1])*.45;return x>k[0]-w&&x<k[2]+w&&y>k[1]-h&&y<k[3]+h});if(e){if(!e.otra&&!e.p.some(z=>z.nombre.toLowerCase()===p.nombre.toLowerCase())){e.otra=true;ojosOtra.set(e,'le faltaba '+p.nombre)}continue}}if(!p.figura&&q)p.figura=q.figura;await this.mejor(p);if(!p.vis||this.P.some(z=>z.lleno&&Masc.iou(z.vis||z.lleno,p.vis)>.6))continue;if(this.junta(p)){n++;continue}this.P.splice(q&&this.P.includes(q)?this.P.indexOf(q)+1:this.lugar(p),0,p);nuevas.push(p);this.anota('faltaba en el dibujo: '+p.nombre)}
    for(const [e,m] of ojosOtra){try{if(await this.otraVezOjo(e,m))n++}catch(x){if(x&&x.code==='cancelled')throw x}}
    if(nuevas.length||n){this.capasVisibles();for(const p of nuevas)p.toca=this.contacto(p);const t=nuevas.filter(p=>p.toca>.1&&p.forma==='libre');for(let i=0;i<t.length;i+=4)try{await this.contornos(t.slice(i,i+4))}catch(e){if(e&&e.code==='cancelled')throw e}this.sinDueno();for(const p of nuevas)p.forma==='ondas'?this.ondas(p):this.cierraForma(p)}return nuevas.length+quitar.size+n}
}
