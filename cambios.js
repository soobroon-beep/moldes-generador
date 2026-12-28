/* Cambios pequeños sobre un molde ya hecho, y lo que la app aprende de las opiniones de Gaby.
   La IA no vuelve a dibujar la figura: sólo dice qué pieza cambia y cómo (mover, agrandar, girar, volver a trazar una orilla…).
   Aquí se aplica eso a esa pieza y se corrige su calco en las piezas que van debajo. Todo lo demás queda idéntico. */
const Cambios={
  /* ---------- geometría ---------- */
  densa(L,paso=4){const o=[L[0]];for(let i=1;i<L.length;i++){const [a,b]=L[i-1],[c,d]=L[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/paso));for(let k=1;k<=n;k++)o.push([a+(c-a)*k/n,b+(d-b)*k/n])}return o},
  largo(L){let n=0;for(let i=1;i<L.length;i++)n+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);return n},
  cierra(P){return P.map(q=>[...q,q[0]])},
  mascara(curvas){const M=this._m||(this._m=new WeakMap());if(!M.has(curvas))M.set(curvas,Masc.deCurvas(curvas));return M.get(curvas)},
  flaca(curvas,r){const M=this._f||(this._f=new WeakMap()),c=M.get(curvas)||M.set(curvas,{}).get(curvas);return c[r]||(c[r]=Masc.adelgaza(this.mascara(curvas),r)||this.mascara(curvas))},
  // franja de radio r alrededor de unas líneas
  franja(lineas,r){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const L of lineas)for(const [x,y] of L){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}if(a>c)return null;
    const R=Math.ceil(r),m=Masc.vacia(Math.floor(a)-R-1,Math.floor(b)-R-1,Math.ceil(c-a)+2*R+4,Math.ceil(d-b)+2*R+4),disco=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=r*r)disco.push([i,j]);
    for(const L of lineas)for(const [x,y] of this.densa(L,1.5)){const X=Math.floor(x)-m.x,Y=Math.floor(y)-m.y;for(const [i,j] of disco){const u=X+i,v=Y+j;if(u>=0&&v>=0&&u<m.w&&v<m.h)m.F[v*m.w+u]=1}}return Masc.cuenta(m)},
  ve(m,[x,y]){return!!m&&Masc.ve(m,Math.floor(x),Math.floor(y))},
  // se queda con los tramos de una línea que cumplen la condición; si toda cumple, regresa la misma línea
  tramos(L,si,min=8){const D=this.densa(L),v=D.map(si);if(v.every(Boolean))return[L];const out=[];let cur=[];D.forEach((q,i)=>{if(v[i])cur.push(q);else{if(cur.length>1)out.push(cur);cur=[]}});if(cur.length>1)out.push(cur);return out.filter(q=>this.largo(q)>min)},
  lineasDe(p){return[...(p.lineas||[]),...this.cierra(p.guias||[])]},
  // lo bordado o dibujado que es de la propia pieza: las líneas que no son el calco de algo que lleva encima
  propias(p,arriba,tol){const m=this.mascara(p.capas),z=this.franja(arriba.flatMap(q=>[...this.cuerpos(q).filter(c=>Masc.cruce(this.mascara(c),m)>0).flatMap(c=>this.cierra(c)),...this.lineasDe(q)]),tol);
    const mias=[],calco=[];for(const L of this.lineasDe(p)){if(!z){mias.push(L);continue}mias.push(...this.tramos(L,q=>!this.ve(z,q),4));calco.push(...this.tramos(L,q=>this.ve(z,q),4))}return{mias,calco}},

  /* cambia una pieza de la lista L (de atrás hacia adelante). vieja=null: se agrega en pos. nueva=null: se quita.
     nueva.mias son sus propias líneas; el calco de las piezas de abajo se rehace sólo alrededor de lo que cambió. */
  cambia(L,vieja,nueva,pos,tol=5){const i=vieja?L.indexOf(vieja):Math.max(0,Math.min(L.length,pos)),arriba=L.slice(vieja?i+1:i),abajo=L.slice(0,i);
    if(nueva&&vieja&&nueva.capas!==vieja.capas)delete nueva.gemelas;
    const mv=vieja?this.cuerpos(vieja).map(c=>this.mascara(c)):[],mn=nueva?this.cuerpos(nueva).map(c=>this.mascara(c)):[],en=(l,q)=>l.some(m=>this.ve(m,q)),sv=vieja?this.propias(vieja,arriba,tol):{mias:[],calco:[]};
    const conCopias=(p,mias)=>[...this.cierra(p.capas),...mias,...this.otras(p).flatMap(c=>this.cierra(c)),...(p.cc?(p.copias||[]).flatMap(c=>this.mueve(p,c)(mias)):[])];
    const tapado=(q,l)=>l.some(z=>this.cuerpos(z).some(c=>this.ve(this.flaca(c,1.2),q)));
    // agrega a la pieza p el contorno a la vista de lo que lleva encima, sólo dentro de la zona y donde todavía no hay línea
    const rellena=(p,encima,zona)=>{const den=this.flaca(p.capas,1.5),m=this.mascara(p.capas);encima.forEach((r,k)=>{const c=this.cuerpos(r).filter(c=>Masc.cruce(this.mascara(c),m));if(!c.length)return;const sobre=encima.slice(k+1),falta=l=>{const hay=this.franja(p.lineas,2);for(const t of l)p.lineas.push(...this.tramos(t,q=>zona(q)&&this.ve(den,q)&&!tapado(q,sobre)&&!this.ve(hay,q),3))};falta(c.flatMap(x=>this.cierra(x)));falta(this.lineasDe(r))})};
    let suyas=[];
    if(nueva){const den=this.flaca(nueva.capas,1.5),mias=nueva.mias||sv.mias;delete nueva.mias;nueva.guias=[];nueva.lineas=[...mias,...sv.calco].flatMap(l=>this.tramos(l,q=>this.ve(den,q)));suyas=conCopias(nueva,mias.flatMap(l=>this.tramos(l,q=>this.ve(den,q))));
      rellena(nueva,arriba,q=>this.ve(mn[0],q)&&!this.ve(mv[0],q))}
    const borra=vieja&&this.franja(conCopias(vieja,sv.mias),tol),deArriba=this.franja(arriba.flatMap(q=>this.cuerpos(q).flatMap(c=>this.cierra(c))),tol),hechas=[];
    // donde la línea vieja cruza o comparte orilla con otra pieza, esa línea se queda
    const ajena=vieja&&this.franja([...abajo,...arriba].flatMap(q=>this.cuerpos(q).flatMap(c=>this.cierra(c))),2.2),vieja_=q=>this.ve(borra,q)&&!this.ve(ajena,q);
    for(let k=abajo.length-1;k>=0;k--){const p0=abajo[k],m=this.mascara(p0.capas);if(![...mv,...mn].some(z=>Masc.cruce(m,z))){hechas.unshift(p0);continue}
      const p={...p0,guias:[],lineas:this.lineasDe(p0).flatMap(l=>this.tramos(l,q=>!vieja_(q)&&!(en(mn,q)&&!en(mv,q)&&!this.ve(deArriba,q)),8))},den=this.flaca(p.capas,1.5);
      for(const l of suyas)p.lineas.push(...this.tramos(l,q=>this.ve(den,q)&&!tapado(q,arriba)));
      if(vieja)rellena(p,[...hechas,...(nueva?[nueva]:[]),...arriba],q=>this.ve(borra,q)||(en(mv,q)&&!en(mn,q)));
      hechas.unshift(p)}
    L.splice(0,L.length,...hechas,...(nueva?[nueva]:[]),...arriba);return L},

  // mover, agrandar y girar alrededor de su centro
  transforma({mover,escala,giro},curvas){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of curvas)for(const [x,y] of q){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}const cx=(a+c)/2,cy=(b+d)/2,num=(v,u)=>isFinite(+v)?+v:u;
    const [dx,dy]=Array.isArray(mover)?[num(mover[0],0),num(mover[1],0)]:[0,0],e=Array.isArray(escala)?escala:[escala,escala],lim=v=>Math.max(.2,Math.min(5,num(v??1,1)||1)),sx=lim(e[0]),sy=lim(e[1]),t=num(giro??0,0)*Math.PI/180,C=Math.cos(t),S=Math.sin(t);
    if(!dx&&!dy&&sx===1&&sy===1&&!t)return null;return l=>l.map(q=>q.map(([x,y])=>{const u=(x-cx)*sx,v=(y-cy)*sy;return[cx+u*C-v*S+dx,cy+u*S+v*C+dy]}))},
  /* las otras piezas iguales (el otro ojo, la otra oreja) sólo existen como calco en las de abajo. copias: [centro x, centro y, giro, espejo] de cada una,
     cc: el centro de la que sí se dibuja, y gemelas: su contorno de verdad mientras nadie la cambie. Si cambia la que se dibuja, sus iguales cambian con ella. */
  mueve(p,[X,Y,g=0,e=0]){const t=g*Math.PI/180,c=Math.cos(t),s=Math.sin(t),k=e?-1:1,[cx,cy]=p.cc;return l=>l.map(q=>q.map(([x,y])=>{const u=(x-cx)*k,v=y-cy;return[X+u*c-v*s,Y+u*s+v*c]}))},
  otras(p){const M=this._o||(this._o=new WeakMap());if(!p.copias||!p.copias.length||!p.cc)return[];if(p.gemelas)return p.gemelas;if(!M.has(p.capas))M.set(p.capas,p.copias.map(c=>this.mueve(p,c)(p.capas)));return M.get(p.capas)},
  cuerpos(p){return[p.capas,...this.otras(p)]},
  centro(curvas){const m=this.mascara(curvas);return[m.x+m.w/2,m.y+m.h/2]},
  // de dos contornos iguales, cómo se pasa del primero al segundo
  copiaDe(a,b){const cc=this.centro(a),c=this.centro(b),m=this.mascara(b),f=e=>Masc.iou(Masc.deCurvas(this.mueve({cc},[...c,0,e])(a)),m);return[...c,0,f(1)>f(0)+.005?1:0]},
  iguales(capas,gemelas){if(!gemelas||!gemelas.length)return{};const g=gemelas.slice(0,30);return{gemelas:g,cc:this.centro(capas),copias:g.map(b=>this.copiaDe(capas,b))}},
  /* de cada grupo de iguales queda una sola pieza y con eso se puede perder qué va encima de qué: se ordena según todas las del grupo.
     fin: las que quedan; todas: la lista completa de atrás hacia adelante; grupo(p): p y sus iguales */
  ordena(fin,todas,grupo){const lug=new Map(todas.map((p,i)=>[p,i])),G=fin.map(p=>grupo(p).filter(q=>q.lleno&&lug.has(q))),debajo=G.map(()=>new Set());
    for(let i=0;i<fin.length;i++)for(let j=i+1;j<fin.length;j++){let v=0;for(const a of G[i])for(const b of G[j])if(Masc.cruce(a.lleno,b.lleno)>.15*Math.min(a.lleno.n,b.lleno.n))v+=lug.get(a)<lug.get(b)?1:-1;if(v>0)debajo[j].add(i);if(v<0)debajo[i].add(j)}
    const out=[],falta=fin.map((_,i)=>i);while(falta.length){let k=falta.findIndex(i=>!falta.some(j=>debajo[i].has(j)));if(k<0)k=0;out.push(fin[falta.splice(k,1)[0]])}return out},
  // quita lo tembloroso sin comerse las puntas
  suaviza(P,fuerza=1){const D=this.densa([...P,P[0]],1.5).slice(0,-1),n=D.length;if(n<24)return P;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,y] of P){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}
    const s=Math.max(2,Math.min(n/16,Math.max(c-a,d-b)*.012*Math.max(1,Math.min(3,fuerza)))),R=Math.ceil(s*2.5),k=Math.ceil(s*2),en=i=>D[(i%n+n)%n];
    const punta=D.map((q,i)=>{const u=en(i-k),v=en(i+k),g=Math.abs(Math.atan2(v[1]-q[1],v[0]-q[0])-Math.atan2(q[1]-u[1],q[0]-u[0])),t=Math.min(g,2*Math.PI-g);return Math.max(0,Math.min(1,(t-.7)/.5))});
    return D.map((q,i)=>{let x=0,y=0,w=0;for(let j=-R;j<=R;j++){const g=Math.exp(-j*j/(2*s*s)),p=en(i+j);x+=g*p[0];y+=g*p[1];w+=g}const f=punta[i];return[x/w*(1-f)+q[0]*f,y/w*(1-f)+q[1]*f]})},
  // contorno con pocos puntos, para contárselo a la IA
  simple(P,eps=2.5){const f=(a,b)=>{const [x,y]=P[a],[u,v]=P[b%P.length],l=Math.hypot(u-x,v-y)||1;let m=0,k=-1;for(let i=a+1;i<b;i++){const p=P[i],d=l>1?Math.abs((v-y)*(p[0]-x)-(u-x)*(p[1]-y))/l:Math.hypot(p[0]-x,p[1]-y);if(d>m){m=d;k=i}}return m>eps?[...f(a,k),...f(k,b)]:[P[a]]};const h=P.length>>1;return[...f(0,h),...f(h,P.length)].map(p=>p.map(Math.round))},

  /* ---------- la respuesta de la IA sobre las piezas ---------- */
  // P: piezas del molde {num,name,figura,color,qty,nota,capas,lineas,guias} de atrás hacia adelante. Regresa la lista nueva y qué pasó con cada cosa.
  aplica(P,r,{colores=[],tol=5}={}){const V=Object.create(Vectorial.prototype);V.colores=colores;V.log=[];V.anota=()=>{};
    const L=P.slice(),de=new Map(P.map(p=>[p.num,p])),tocadas=[],fallos=[],lista=v=>Array.isArray(v)?v.filter(o=>o&&typeof o==='object'):[];
    const ultima=n=>de.get(+n),pon=(n,v,q,pos)=>{const copia=L.slice();this.cambia(L,v,q,pos,tol);// las de abajo son objetos nuevos: se vuelven a enlazar por su número
      for(const [k,p] of de)if(copia.includes(p)&&!L.includes(p)){const z=L.find(x=>x.num===k);z?de.set(k,z):de.delete(k)}};
    const sirve=(p,nom)=>{if(!p||!p.lleno||p.lleno.n<30){fallos.push(`${nom}: el trazo no sirvió`);return false}if(V.cruza(p)){fallos.push(`${nom}: la línea nueva se cruzaba`);return false}return true};
    for(const o of lista(r.cambios)){const p=ultima(o.n);if(!p)continue;const nom=p.name,que=[];let q={...p},mias=null,geo=false;const mio=()=>mias||(mias=this.propias(p,L.slice(L.indexOf(p)+1),tol).mias);
      if(o.d||Array.isArray(o.ovalo)){const z=V.pieza({nombre:nom,d:o.d,ovalo:o.ovalo,hueco:o.hueco});if(!sirve(z,nom))continue;if(Masc.iou(z.lleno,this.mascara(p.capas))<.2){fallos.push(`${nom}: la forma nueva quedaba en otro lado`);continue}q.capas=z.curvas;geo=true;que.push('forma')}
      const T=this.transforma(o,q.capas);if(T){mias=T(mio());q.capas=T(q.capas);geo=true;if(o.escala!=null)que.push('tamaño');if(o.mover)que.push('lugar');if(o.giro)que.push('giro')}
      if(+o.suavizar>0){const s=q.capas.map(c=>this.suaviza(c,+o.suavizar));if(!V.cruza({curvas:s})){q.capas=s;geo=true;que.push('línea más limpia')}}
      if(o.quita_lineas){const z=o.quita_lineas;mias=Array.isArray(z)&&z.length===4?mio().flatMap(l=>this.tramos(l,([x,y])=>!(x>=+z[0]&&y>=+z[1]&&x<=+z[2]&&y<=+z[3]),4)):[];geo=true;que.push('líneas de adentro')}
      if(Array.isArray(o.agrega_lineas)&&o.agrega_lineas.length){const z=o.agrega_lineas.flatMap(d=>{try{return trazoAPuntos(d).map(c=>c.cerrado?[...c,c[0]]:[...c]).filter(c=>c.length>1)}catch(e){return[]}});if(z.length){mias=[...mio(),...z];geo=true;que.push('líneas de adentro')}else fallos.push(`${nom}: las líneas no sirvieron`)}
      for(const [k,c,t] of [['nombre','name','nombre'],['nota','nota','nota']])if(typeof o[k]==='string'&&(o[k].trim()||k==='nota')&&o[k].trim()!==p[c]){q[c]=o[k].trim().slice(0,60);que.push(t)}
      if(o.color&&o.color!==p.color){if(colores.includes(o.color)){q.color=o.color;que.push('color')}else fallos.push(`${nom}: no tengo el color «${String(o.color).slice(0,30)}»`)}
      if(o.cantidad!=null&&+o.cantidad>0&&Math.round(+o.cantidad)!==p.qty){q.qty=Math.min(200,Math.max(1,Math.round(+o.cantidad)));if(q.copias&&q.copias.length>q.qty-1){q.copias=q.copias.slice(0,q.qty-1);if(q.gemelas)q.gemelas=q.gemelas.slice(0,q.qty-1);geo=true}que.push('cantidad')}
      if(geo){if(mias)q.mias=mias;pon(p.num,p,q)}else L[L.indexOf(p)]=q;
      de.set(p.num,q);
      if(o.despues_de!=null){const z=+o.despues_de===0?null:ultima(o.despues_de);if(z!==q&&(z||+o.despues_de===0)){const bordado=this.propias(q,L.slice(L.indexOf(q)+1),tol).mias;pon(p.num,q,null);const w={...q,mias:bordado};pon(p.num,null,w,z?L.findIndex(x=>x.num===z.num)+1:0);de.set(p.num,w);que.push('orden');q=w}}
      if(que.length)tocadas.push({num:p.num,nombre:q.name,que,antes:p.capas,geo})}
    for(const o of lista(r.unir)){const l=(Array.isArray(o.piezas)?o.piezas:[]).map(ultima).filter(Boolean).filter((p,i,a)=>a.indexOf(p)===i);if(l.length<2)continue;l.sort((a,b)=>L.indexOf(a)-L.indexOf(b));
      const m=Masc.une(...l.map(p=>this.mascara(p.capas))),c=Masc.curvas(Masc.cierra(m,3),1.4).sort((a,b)=>Math.abs(this.area(b))-Math.abs(this.area(a)));if(!c.length||Masc.partes(m).filter(z=>z.n>m.n*.02).length>1){fallos.push(`${l.map(p=>p.name).join(' y ')}: no se tocan, no se pueden unir`);continue}
      const base=l[0],antes=l.flatMap(p=>p.capas),q={...base,copias:[],gemelas:null,capas:c.filter(z=>Math.abs(this.area(z))>30),name:String(o.nombre||base.name).trim().slice(0,60)};q.color=colores.includes(o.color)?o.color:base.color;
      for(const p of l.slice(1)){pon(p.num,p,null);de.delete(p.num)}pon(base.num,de.get(base.num),q);de.set(base.num,q);tocadas.push({num:q.num,nombre:q.name,que:['unida'],antes,geo:true})}
    let sig=Math.max(0,...P.map(p=>p.num));
    for(const o of lista(r.nuevas)){const z=V.pieza(o);if(!sirve(z,String(o.nombre||'Pieza nueva').slice(0,50)))continue;const q={num:++sig,nueva:true,name:z.nombre,figura:z.figura,color:z.color||'Blanco',qty:z.cant,nota:z.nota,capas:z.curvas,lineas:[],guias:[],mias:z.lineas,copias:z.copias,cc:this.centro(z.curvas)},b=+o.despues_de===0?null:ultima(o.despues_de);
      pon(q.num,null,q,+o.despues_de===0?0:b?L.findIndex(x=>x.num===b.num)+1:L.length);de.set(q.num,q);tocadas.push({num:q.num,nombre:q.name,que:['nueva'],antes:null,geo:true})}
    for(const n of Array.isArray(r.quitar)?r.quitar:[]){const p=ultima(n);if(!p)continue;if(L.length<2){fallos.push('El molde no se puede quedar sin piezas');continue}pon(p.num,p,null);de.delete(p.num);tocadas.push({num:p.num,nombre:p.name,que:['quitada'],antes:p.capas,geo:true,fuera:true})}
    return{piezas:L,tocadas,fallos}},
  area(P){let a=0;for(let i=0;i<P.length;i++){const [x,y]=P[i],[u,v]=P[(i+1)%P.length];a+=x*v-u*y}return a/2},

  /* ---------- lo que se le pregunta a la IA ---------- */
  pide({P,W,H,pxcm,pedido,antes=[],elegida,colores,nombre,alto}){return`Trabajas en el taller "Moldes y Diseños Gaby's": figuras de fieltro que se arman encimando piezas cortadas. El molde de esta figura ya está hecho y Gaby lo está revisando. Te pide un cambio y tú lo haces.
REGLA PRINCIPAL: haz SÓLO lo que pide, con el cambio más chico que lo cumpla. No vuelvas a dibujar la figura. Lo que no menciona se queda idéntico: no lo pongas en la respuesta aunque creas que se puede mejorar.
Imagen 1: la foto de la figura. Imagen 2: las piezas del molde en su lugar, cada una con su contorno de color y su número, con cuadrícula en píxeles (${W} de ancho × ${H} de alto).${elegida?` Imagen 3: de cerca, la pieza que Gaby señaló.`:''} Todas las medidas de tu respuesta van en esos píxeles. 1 cm del molde real = ${pxcm.toFixed(1)} px.${nombre?` El modelo se llama "${nombre}".`:''} La figura mide ${alto} cm de alto.
Los números son sólo para ti: Gaby no los ve, llama a las piezas por su nombre.
PIEZAS, de atrás hacia adelante (izquierda y derecha son como se ven en la foto):
${P.map(p=>{const m=this.mascara(p.capas);return`${p.num}. ${p.name}${p.figura?` (${p.figura})`:''}, ${p.color||'sin color'}, ${p.qty} pzas${p.nota?', '+p.nota:''} · x ${m.x}–${m.x+m.w}, y ${m.y}–${m.y+m.h} · contorno ${this.simple(p.capas.reduce((a,b)=>a.length>b.length?a:b),Math.max(2,Math.max(m.w,m.h)*.012)).map(q=>q.join()).join(' ')}`}).join('\n')}
Las piezas iguales van una sola vez, con su cantidad total: la otra oreja o el otro ojo no están en la lista a propósito; en la imagen 2 van con contorno punteado y sin número. Lo que le hagas a la que tiene número se le hace sola a su igual, en espejo.
${antes.length?`Lo que ya pidió en este molde (ya está hecho):\n${antes.map(t=>`- ${t}`).join('\n')}\n`:''}${elegida?`Gaby señaló la pieza ${elegida.num} (${elegida.name}): si dice "esta" o no nombra otra, habla de ella.\n`:''}LO QUE PIDE GABY AHORA (lo escribió o lo dictó, puede traer errores de dictado): «${pedido}»

QUÉ PUEDES HACER
"cambios": una entrada por pieza que cambia, con "n" y sólo los campos que cambian:
- mover: [dx, dy]. escala: [ancho, alto], 1 es igual y 1.2 es 20 % más grande. giro: grados, positivo como el reloj. Se hacen sobre el centro de la pieza. Úsalos siempre que alcancen, así la forma no cambia.
- suavizar: 1, 2 o 3, si la línea salió temblorosa o chueca pero la forma está bien.
- d: el contorno COMPLETO de la pieza en un trazo SVG cerrado (M, L, C, Z absolutos), sólo si de verdad cambia la forma. Pasa por los mismos puntos donde no hay que cambiar nada. ovalo: [centro x, centro y, radio x, radio y, giro] en lugar de "d" si debe ser círculo u óvalo; hueco: otro igual si lleva hoyo.
- agrega_lineas: trazos SVG de lo que va dibujado o bordado adentro (boca, cejas, puntadas). quita_lineas: true, o [x0, y0, x1, y1] para borrar sólo las de ese recuadro.
- nombre, cantidad (el total), nota ("rellenar", "bordar" o ""), color (uno de: ${colores.join(', ')}).
- despues_de: el número de la pieza que debe quedar justo debajo de ella (0 si va hasta atrás), sólo si cambia el orden.
"nuevas": piezas que faltan, completas también en lo tapado, con nombre, color, cantidad, nota, figura, "d" u "ovalo", lineas, despues_de y copias ([centro x, centro y, giro, 1 si va en espejo o 0] de cada otra igual que se ve en la figura).
"quitar": números de las piezas que sobran. "unir": [{"piezas":[3,4],"nombre":"Bufanda"}].
"altura_cm": sólo si pide cambiar la medida de TODA la figura.
Si agrandas o mueves una pieza que lleva otras encima (la cabeza con sus ojos), piensa si las de encima también deben moverse e inclúyelas.
"respuesta": una o dos frases cortas para Gaby, en español sencillo, diciendo qué cambiaste. Sin números de pieza ni palabras técnicas.
"pregunta": si no se entiende qué quiere o cuál pieza es, pregúntaselo aquí en una frase y deja todo lo demás vacío. Si pide algo que no se puede con esto (volver a acomodar el molde, cambiar los textos fijos), dilo en "respuesta" y no cambies nada.
"regla": si este cambio enseña algo que sirve para OTROS moldes ("las narices van en óvalo completo"), una frase corta que empiece con lo que hay que hacer; si sólo aplica a esta figura, "".
Responde SOLO JSON: {"respuesta":"Hice la nariz más grande.","pregunta":"","cambios":[{"n":7,"escala":[1.2,1.2]}],"nuevas":[],"quitar":[],"unir":[],"altura_cm":0,"regla":""}`},
  sirve(r){return!!r&&typeof r==='object'&&!Array.isArray(r)&&(typeof r.respuesta==='string'||typeof r.pregunta==='string'||Array.isArray(r.cambios))}
};

/* ---------- Lo aprendido de las opiniones: reglas cortas que lee la IA en cada molde nuevo ---------- */
const ETAPAS={dibujo:'el dibujo a línea',piezas:'qué piezas salen',tapado:'lo que queda tapado',nombres:'nombres, colores y cantidades'};
const Aprende={
  TOPE:60,
  // las del mismo tipo de figura primero y luego las más nuevas
  elige(l,nombre='',etapas=null,n=14){const pal=String(nombre).toLowerCase().split(/[^a-zñáéíóúü]+/).filter(w=>w.length>3).map(w=>w.replace(/(es|s)$/,'')),de=x=>pal.filter(w=>String(x.nom||'').toLowerCase().includes(w)).length;
    return l.filter(x=>x&&x.t&&(!etapas||etapas.includes(x.etapa))).map((x,i)=>({x,s:de(x)*1000+i})).sort((a,b)=>b.s-a.s).slice(0,n).map(({x})=>x)},
  texto(l){return l.length?l.map(x=>`- ${x.gusto?'Le gustó: ':''}${x.t}`).join('\n'):''},
  agrega(l,x){const t=String(x.t||'').replace(/\s+/g,' ').trim().slice(0,180);if(t.length<4)return null;const k=t.toLowerCase(),ya=l.find(y=>y.t.toLowerCase()===k);if(ya)return ya;
    const y={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t,etapa:ETAPAS[x.etapa]?x.etapa:'piezas',gusto:!!x.gusto,num:x.num||'',nom:x.nom||'',fecha:x.fecha||''};l.push(y);while(l.length>this.TOPE)l.shift();return y},
  junta(l,otras){let n=0;for(const x of Array.isArray(otras)?otras:[])if(x&&typeof x.t==='string'){const a=l.length;this.agrega(l,x);if(l.length>a)n++}return n},
  pide({voto,texto,fallas,nombre,reglas,pedidos}){return`Gaby, del taller de moldes de fieltro "Moldes y Diseños Gaby's", acaba de calificar el molde que hizo la app a partir de la foto de una figura${nombre?` ("${nombre}")`:''}. Convierte su opinión en reglas cortas para que los próximos moldes salgan mejor desde el principio.
Calificación: ${{bien:'le gustó',regular:'más o menos',mal:'no le gustó'}[voto]}.
${fallas.length?`Marcó como mal: ${fallas.join(', ')}.\n`:''}${texto?`Dijo: «${texto}»\n`:''}${pedidos.length?`Cambios que tuvo que pedir en este molde:\n${pedidos.map(p=>'- '+p).join('\n')}\n`:''}Reglas que la app ya sigue:
${reglas.length?reglas.map(x=>`${x.id}: ${x.t}`).join('\n'):'(ninguna)'}
Saca de 0 a 4 reglas NUEVAS. Cada una: una frase de menos de 20 palabras que diga qué hacer, que sirva para otras figuras y que salga de lo que ella dijo; no inventes ni repitas las que ya están. Si contradice o mejora una que ya está, pon el id de esa en "reemplaza". gusto: true si es algo que salió bien y hay que seguir haciendo.
etapa: "dibujo" (cómo se pasa la foto a líneas), "piezas" (qué piezas salen, sobran o faltan, tamaños y formas), "tapado" (lo que queda debajo de otra pieza) o "nombres" (nombres, colores, cantidades).
Responde SOLO JSON: {"reglas":[{"t":"Dibuja las orejas completas aunque las tape el gorro.","etapa":"tapado","gusto":false,"reemplaza":[]}]}`}
};
if(typeof module!=='undefined')module.exports={Cambios,Aprende};
