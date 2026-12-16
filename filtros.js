// El mapa fino conserva las costuras. Una segunda lectura a menor resolución
// permite distinguir detalles que persisten de ruido y cambios de iluminación.
function conciliarRegiones(fina,gruesa){
  const {W,H,lab,pcs}=fina,N=W*H;
  const votos=pcs.map(()=>new Map()),vecinas=pcs.map(()=>new Map());
  const borde=new Int32Array(pcs.length);
  function lado(a,b){
    if(a===b)return;
    borde[a]++;
    vecinas[a].set(b,(vecinas[a].get(b)||0)+1);
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,a=lab[i],b=gruesa.lab[Math.floor(y*gruesa.H/H)*gruesa.W+Math.floor(x*gruesa.W/W)];
    votos[a].set(b,(votos[a].get(b)||0)+1);
    if(x){lado(a,lab[i-1]);lado(lab[i-1],a)}
    if(y){lado(a,lab[i-W]);lado(lab[i-W],a)}
  }
  const padre=pcs.map(p=>p.id);
  const base=pcs.map(p=>{
    let id=-1,max=0;
    for(const [k,n] of votos[p.id])if(n>max){id=k;max=n}
    return {id,acuerdo:max/p.area,tam:gruesa.pcs[id]?.area/(gruesa.W*gruesa.H)};
  });
  const dist=(a,b)=>Math.hypot((a.lab[0]-b.lab[0])*.68,a.lab[1]-b.lab[1],a.lab[2]-b.lab[2]);
  for(const p of pcs){
    if(p.fondo||p.dead)continue;
    const id=p.id,r=base[id],area=p.area/N,an=p.x1-p.x0+1,al=p.y1-p.y0+1;
    const comp=4*Math.PI*p.area/Math.max(1,borde[id]**2);
    const estable=r.acuerdo>.65&&r.tam<area*1.7&&r.tam>area*.52;
    const compacto=comp>.34&&Math.min(an,al)>.45*Math.max(an,al)&&p.area>.51*an*al;
    // Las aplicaciones pequeñas redondas dentro de una pieza pueden ser ojos o botones.
    let mejor=-1,puntos=-Infinity,contraste=0,contacto=0;
    for(const [j,n] of vecinas[id]){
      const q=pcs[j];
      if(q.area<=p.area||q.dead)continue;
      const d=dist(p,q),fr=n/borde[id],igual=r.id===base[j].id;
      const pts=fr*60+(igual?25:0)-d*.6;
      if(pts>puntos){mejor=j;puntos=pts;contraste=d;contacto=fr}
    }
    if(mejor<0)continue;
    const detalle=compacto&&area>.00032&&contraste>24&&contacto>.52&&!pcs[mejor].fondo;
    const textura=r.id===base[mejor].id&&contraste<22&&contacto>.14;
    const ruido=area<.00135||area<.003&&(!estable||comp<.12);
    if(!detalle&&(ruido||textura&&!estable&&area<.025||p.linea))padre[id]=mejor;
  }
  for(let i=0;i<padre.length;i++){
    let j=i;
    while(padre[j]!==j)j=padre[j];
    padre[i]=j;
  }
  const out=Int32Array.from(lab,a=>padre[a]);
  return {...fina,lab:out,pcs:pcs.map(p=>({...p,dead:p.dead||padre[p.id]!==p.id}))};
}

// El color se estima en el interior para no muestrear el hilo de la orilla.
function tonosInteriores(st,labColor,nombre){
  const {W,H,lab,pcs,rgba}=st;
  const muestras=pcs.map(()=>[[],[],[]]);
  for(let y=2;y<H-2;y+=2)for(let x=2;x<W-2;x+=2){
    const i=y*W+x,a=lab[i],p=pcs[a];
    if(!p||p.fondo||p.dead||p.manualColor||lab[i+2]!==a||lab[i-2]!==a||lab[i-2*W]!==a||lab[i+2*W]!==a)continue;
    for(let j=0;j<3;j++)muestras[a][j].push(rgba[4*i+j]);
  }
  for(const p of pcs){
    const canales=muestras[p.id];
    if(canales[0].length<6)continue;
    const rgb=canales.map(c=>c.sort((a,b)=>a-b)[c.length>>1]);
    p.color=nombre(labColor(...rgb));
  }
}

function evaluarLectura(estado){
  const N=estado.W*estado.H;
  const zonas=estado.pcs.filter(p=>!p.dead&&!p.fondo&&!p.linea);
  const area=zonas.reduce((s,p)=>s+p.area,0)/N;
  const chicas=zonas.filter(p=>p.area<N*.0015).length;
  const utiles=zonas.filter(p=>p.area>=N*.003&&!p.border).length;
  const indice=Math.min(area,.5)*25+Math.min(20,utiles)-chicas*.85-Math.max(0,zonas.length-38)*1.3;
  return {indice,area,n:zonas.length,chicas};
}

// Unir sectores de una base circular solo si el color rodea el centro,
// el interior es de otro color y los radios medidos son consistentes.
function reunirBase(st,suave){
  const {pcs,lab,W,H}=st,grupos=new Map();
  for(const p of pcs){
    if(p.dead||p.fondo||p.linea||p.area<W*H*.0015)continue;
    if(!grupos.has(p.color))grupos.set(p.color,[]);
    grupos.get(p.color).push(p);
  }
  for(const grupo of grupos.values()){
    if(grupo.length<3)continue;
    const x0=Math.min(...grupo.map(p=>p.x0)),x1=Math.max(...grupo.map(p=>p.x1));
    const y0=Math.min(...grupo.map(p=>p.y0)),y1=Math.max(...grupo.map(p=>p.y1));
    const cx=(x0+x1)/2,cy=(y0+y1)/2,a=(x1-x0)/2,b=(y1-y0)/2;
    if(a/b<.76||a/b>1.31||a*b<.064*W*H)continue;
    const ids=new Set(grupo.map(p=>p.id)),radios=Array(120).fill(0);
    let centro=0,anillo=0;
    const sector=t=>(Math.round(t*60/Math.PI)+120)%120;
    for(let i=0;i<lab.length;i++)if(ids.has(lab[i])){
      const u=(i%W-cx)/a,v=(Math.floor(i/W)-cy)/b,r=Math.hypot(u,v);
      if(r<.56)centro++;
      if(r<.65||r>1.1)continue;
      anillo++;
      const j=sector(Math.atan2(v,u));
      radios[j]=Math.max(radios[j],r);
    }
    if(centro>anillo*.08||anillo<.42*a*b||radios.filter(r=>r>.84).length<88)continue;
    const contorno=radios.map((r,i)=>{
      const t=i*Math.PI/60;
      const vec=[-2,-1,0,1,2].map(j=>radios[(i+j+120)%120]).filter(z=>z>.84).sort((a,b)=>a-b);
      const d=vec.length?vec[vec.length>>1]:.97;
      return [cx+a*d*Math.cos(t),cy+b*d*Math.sin(t)];
    });
    const principal=grupo.sort((p,q)=>q.area-p.area)[0];
    for(let i=0;i<lab.length;i++)if(ids.has(lab[i]))lab[i]=principal.id;
    for(const p of grupo.slice(1))p.dead=true;
    principal.capas=[suave(contorno,true,2)];
    principal.name='Base de corona';principal.manualColor=true;
    principal.nota='Verificar centro';
    // Los rótulos separados del contorno no forman parte de la corona.
    for(const p of pcs)if(!p.dead&&!p.fondo&&p!==principal){
      const dx=Math.max(0,p.x0-cx,cx-p.x1)/a,dy=Math.max(0,p.y0-cy,cy-p.y1)/b;
      if(Math.hypot(dx,dy)>1.08)p.fondo=true;
    }
    return true;
  }
  return false;
}

// La matriz de relleno puede incluir filas de protección transparentes.
// Medir el área ocupada para comparar el corte impreso con la máscara.
function extensionReal(S){
  let l=S.bw,r=-1,t=S.bh,b=-1;
  for(let y=0;y<S.bh;y++)for(let x=0;x<S.bw;x++)if(S.F[y*S.bw+x]){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  return r<0?[0,0]:[r-l+1,b-t+1];
}
