// Reconocimiento independiente del personaje, el número de catálogo y la posición.
// La intersección sobre unión se mide en una cuadrícula normalizada de 32 × 32.
function motorFormas({fillPolys,chains,fitConic,ellErr,ellPt,smoothPath,lab,nameColor,chaikin}){
  const N=32;
  function firma(F,w,h){
    const filas=[];
    for(let y=0;y<N;y++){
      let fila=0;
      const i=Math.min(h-1,Math.floor((y+.5)*h/N))*w;
      for(let x=0;x<N;x++)if(F[i+Math.min(w-1,Math.floor((x+.5)*w/N))])fila|=1<<x;
      filas.push(fila>>>0);
    }
    return filas;
  }
  function bits(n){
    n=n-((n>>>1)&0x55555555);
    n=(n&0x33333333)+((n>>>2)&0x33333333);
    return (((n+(n>>>4))&0xf0f0f0f)*0x1010101)>>>24;
  }
  function parecido(a,b){
    if(!a||!b||a.length!==N||b.length!==N)return 0;
    let i=0,u=0;
    for(let y=0;y<N;y++){i+=bits(a[y]&b[y]);u+=bits(a[y]|b[y])}
    return i/(u||1);
  }
  function normalizar(P){
    const x=P.map(p=>p[0]),y=P.map(p=>p[1]),l=Math.min(...x),t=Math.min(...y);
    const w=Math.max(...x)-l,h=Math.max(...y)-t;
    return P.map(([a,b])=>[(a-l)/w,(b-t)/h]);
  }
  const modelos=[];
  function agregar(nombre,p,angulos,umbral){
    for(const ang of angulos){
      const c=Math.cos(ang),s=Math.sin(ang);
      const q=normalizar(p.map(([x,y])=>[x*c-y*s,x*s+y*c]));
      const F=fillPolys([q.map(([x,y])=>[N*x,N*y])],0,0,N,N);
      modelos.push({nombre,q,umbral,hash:firma(F,N,N)});
    }
  }
  const giro=n=>Array.from({length:n},(_,i)=>i*2*Math.PI/n);
  const radial=(n,r)=>giro(n).map((a,i)=>[r(i)*Math.sin(a),-r(i)*Math.cos(a)]);
  for(const radio of [.4,.48,.56,.66])agregar('Estrella',radial(10,i=>i%2?radio:1),giro(90).slice(0,18),.80);
  for(const n of [5,6,7,8])agregar('Flor',radial(n*12,i=>.8+.2*Math.cos(i*Math.PI/6)),giro(n*12).slice(0,12),.84);
  agregar('Corazón',giro(100).map(a=>[16*Math.sin(a)**3,-13*Math.cos(a)+5*Math.cos(2*a)+2*Math.cos(3*a)+Math.cos(4*a)]),giro(24),.90);
  const cardioide=[];
  for(let i=0;i<=48;i++){
    const t=i/48,u=1-t;
    cardioide.push([3*u*u*t*(-225)+3*u*t*t*(-175),3*u*u*t*(-151)+3*u*t*t*(-361)-248*t*t*t]);
  }
  agregar('Corazón',cardioide.concat(cardioide.slice(1,-1).reverse().map(([x,y])=>[-x,y])),giro(24),.87);
  agregar('Moño',chaikin([[-2,-1],[-1,-1],[0,-.35],[1,-1],[2,-1],[2,1],[1,1],[0,.35],[-1,1],[-2,1]],true,3),giro(16).slice(0,8),.9);
  agregar('Rectángulo',[[-1,-1],[1,-1],[1,1],[-1,1]],[0],.955);
  agregar('Rombo',radial(4,()=>1),[0],.93);
  agregar('Triángulo',radial(3,()=>1),giro(12).slice(0,4),.91);
  function clasificar(hash){
    let mejor=null;
    for(const m of modelos){
      const iou=parecido(hash,m.hash);
      if(iou>=m.umbral&&(!mejor||iou>mejor.iou))mejor={...m,iou};
    }
    return mejor;
  }
  // Se ajusta el arco que da al fondo. En la parte tapada se exige evidencia
  // de otra capa: nunca prolongar un óvalo hacia el papel vacío.
  function elipse(puntos){
    if(puntos.length<18)return null;
    let e=fitConic(puntos);
    if(!e||!Number.isFinite(e.a+e.b)||Math.min(e.a,e.b)<3)return null;
    const tol=Math.min(.17,.034+.72/Math.min(e.a,e.b));
    if(puntos.filter(p=>ellErr(e,p)<tol).length<puntos.length*.93)return null;
    const angulos=new Set();
    for(const [x,y] of puntos){
      const dx=x-e.cx,dy=y-e.cy;
      const a=Math.atan2((-dx*e.sn+dy*e.ct)/e.b,(dx*e.ct+dy*e.sn)/e.a);
      angulos.add(Math.floor((a+Math.PI)*24/Math.PI)%48);
    }
    if(angulos.size<24)return null;
    return e;
  }
// Los perfiles se reutilizan por separado, sin exigir reconocer la foto.
  // La máscara de otra tela solo puede explicar un borde interior tapado.
  let patrones=null;
  function prepararPatrones(){
    patrones=modelos.filter(m=>['Corazón','Estrella','Flor'].includes(m.nombre)).slice();
    for(const [clave,nombre,aspecto] of [
      ['191_0','Bigote',1.6],['190_0','Hoja de acebo',2.04],
      ['193_31','Orilla de manga',1.39],['193_28','Nieve de pino',1.11],
      ['193_22','Nieve ondulada',3.1],['193_23','Suela',.68],
      ['193_24','Suela',.62],['193_8','Banda',2.44]
    ]){
      const p=perfilPieza(clave);
      for(const a of giro(48)){
        const c=Math.cos(a),s=Math.sin(a);
        const r=p.map(([x,y])=>[x*aspecto*c-y*s,x*aspecto*s+y*c]);
        const X=r.map(z=>z[0]),Y=r.map(z=>z[1]);
        const ratio=(Math.max(...X)-Math.min(...X))/(Math.max(...Y)-Math.min(...Y));
        const q=normalizar(r);
        const hash=firma(fillPolys([q.map(([x,y])=>[N*x,N*y])],0,0,N,N),N,N);
        patrones.push({nombre,q,hash,ratio});
      }
    }
  }
  function reconocerCapa(l,t,bw,bh,tipo,unir=false){
    let mejor=comparar(l,t,bw,bh,tipo,unir);
    if(!unir||mejor?.nota>.97)return mejor;
    // Cuando la cinta tapa también la punta, la caja visible queda corta.
    // Ampliar únicamente por el lado cubierto y exigir evidencia en la zona nueva.
    for(const [x,y,dx,dy] of [[l+bw/2,t,0,-1],[l+bw/2,t+bh-1,0,1],[l,t+bh/2,-1,0],[l+bw-1,t+bh/2,1,0]]){
      if(tipo(Math.floor(x),Math.floor(y))!==2)continue;
      for(let k=1;k<=8;k++){
        const u=Math.round(k*bw*.05)*dx,v=Math.round(k*bh*.05)*dy;
        if(tipo(Math.floor(x)+u,Math.floor(y)+v)!==2)break;
        const q=comparar(l+Math.min(u,0),t+Math.min(v,0),bw+Math.abs(u),bh+Math.abs(v),tipo,true);
        if(q&&q.nota>(mejor?.nota||0))mejor=q;
      }
    }
    return mejor;
  }
  function comparar(l,t,bw,bh,tipo,unir){
    if(Math.min(bw,bh)<14)return null;
    if(!patrones)prepararPatrones();
    const propio=new Uint32Array(N),otra=new Uint32Array(N);
    let visibles=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const r=tipo(l+Math.floor((i+.5)*bw/N),t+Math.floor((j+.5)*bh/N));
      if(r===1){propio[j]|=1<<i;visibles++}
      if(r===2)otra[j]|=1<<i;
    }
    if(visibles<210)return null;
    let mejor=null;
    for(const m of patrones){
      if(m.ratio&&Math.abs(Math.log(m.ratio*bh/bw))>.23)continue;
      let fuera=0,hueco=0,tapado=0;
      for(let y=0;y<N;y++){
        const p=m.hash[y];
        fuera+=bits(propio[y]&~p);
        hueco+=bits(p&~propio[y]&~otra[y]);
        tapado+=bits(p&otra[y]);
        if(fuera+hueco>visibles*.105)break;
      }
      if(tapado>visibles*.58||unir&&tapado<visibles*.04)continue;
      const nota=(visibles-fuera)/(visibles+hueco+tapado*.07);
      if(nota<(unir ? .915 : .925)||mejor&&nota<=mejor.nota)continue;
      mejor={nombre:m.nombre,nota,q:m.q.map(([x,y])=>[l+x*bw,t+y*bh])};
    }
    return mejor;
  }
  function recuperarAplicaciones(st){
    const {W,pcs,lab}=st;
    const regiones=pcs.filter(p=>!p.dead&&!p.fondo&&!p.capas&&!p.linea&&!p.border&&!p.forma);
    const tipo=(p,q)=>(x,y)=>{
      if(x<0||x>=W||y<0||y>=st.H)return 0;
      const k=lab[y*W+x];
      return k===p.id||k===q?.id?1:pcs[k]?.fondo?0:2;
    };
    let n=0;
    for(const p of regiones){
      if(p.dead)continue;
      let mejor=reconocerCapa(p.x0,p.y0,p.x1-p.x0+1,p.y1-p.y0+1,tipo(p)),otra=null;
      for(const q of regiones){
        if(q===p||q.dead||q.capas||q.color!==p.color||Math.min(q.area,p.area)<.12*Math.max(q.area,p.area))continue;
        const l=Math.min(p.x0,q.x0),t=Math.min(p.y0,q.y0),w=Math.max(p.x1,q.x1)-l+1,h=Math.max(p.y1,q.y1)-t+1;
        if(w*h>4*(p.area+q.area))continue;
        const resultado=reconocerCapa(l,t,w,h,tipo(p,q),true);
        if(resultado&&resultado.nota>(mejor?.nota||0)){mejor=resultado;otra=q}
      }
      if(!mejor)continue;
      if(otra){
        for(let j=0;j<lab.length;j++)if(lab[j]===otra.id)lab[j]=p.id;
        otra.dead=true;
      }
      p.capas=[mejor.q];p.name=mejor.nombre;p.manualColor=true;n++;
    }
    return n;
  }

  function leer(im,manual=false){
    const escala=Math.min(1,800/Math.max(im.naturalWidth,im.naturalHeight));
    const c=document.createElement('canvas'),w=c.width=Math.round(im.naturalWidth*escala),h=c.height=Math.round(im.naturalHeight*escala);
    if(Math.min(w,h)<48)return null;
    const ctx=c.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h);
    const pix=ctx.getImageData(0,0,w,h).data,n=w*h;
    const margen=[];
    for(let x=0;x<w;x++)margen.push(4*x,4*(n-w+x));
    for(let y=1;y<h-1;y++)margen.push(4*y*w,4*(y*w+w-1));
    const fondo=[0,1,2].map(k=>margen.map(i=>pix[i+k]).sort((a,b)=>a-b)[margen.length>>1]);
    const dist=(i,col)=>Math.max(Math.abs(pix[4*i]-col[0]),Math.abs(pix[4*i+1]-col[1]),Math.abs(pix[4*i+2]-col[2]));
    if(margen.filter(i=>dist(i/4,fondo)<30).length<margen.length*(manual ? .70 : .94))return null;
    const etiquetas=new Int32Array(n),cola=new Int32Array(n),min=Math.max(18,n*.00008);
    const regiones=[];
    let id=0,tinta=0,recuperado=0,croma=0;
    for(let i=0;i<n;i++)if(dist(i,fondo)<(manual?31:24))etiquetas[i]=-1;else tinta++;
    if(tinta<n*.006||tinta>n*.89)return null;
    // Semillas interiores por color. Se evita que una sombra una dos telas.
    for(let i=w+1;i<n-w-1;i++){
      if(etiquetas[i])continue;
      const base=[pix[i*4],pix[i*4+1],pix[i*4+2]];
      if(dist(i-1,base)>18||dist(i+1,base)>18||dist(i+w,base)>18||dist(i-w,base)>18)continue;
      etiquetas[i]=++id;cola[0]=i;
      let fin=1,l=w,r=0,t=h,b=0,R=0,G=0,B=0;
      for(let a=0;a<fin;a++){
        const j=cola[a],x=j%w,y=Math.floor(j/w);
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        R+=pix[4*j];G+=pix[4*j+1];B+=pix[4*j+2];
        for(const k of [x?j-1:-1,x<w-1?j+1:-1,j-w,j+w]){
          if(k<0||k>=n||etiquetas[k]||dist(k,base)>(manual?53:38))continue;
          etiquetas[k]=id;cola[fin++]=k;
        }
      }
      if(fin<min||Math.min(r-l,b-t)<4)continue;
      const color=[R/fin,G/fin,B/fin];
      if(Math.max(...color)-Math.min(...color)>38)croma+=fin;
      regiones.push({id,l,r,t,b,color,area:fin});
      recuperado+=fin;
      if(regiones.length>120)return null;
    }
    if(!regiones.length||recuperado<tinta*(manual ? .64 : .94)||(!manual&&croma<tinta*.1))return null;
// Si una cinta divide una cara por completo, evaluar ambas mitades
    // juntas. Exigir arcos compatibles, continuidad y otra tela en el hueco.
    function arcos(reg){
      if(reg.arcos)return reg.arcos;
      const ar=[];
      for(let y=reg.t;y<=reg.b;y++)for(let x=reg.l;x<=reg.r;x++){
        const i=y*w+x;
        if(etiquetas[i]!==reg.id)continue;
        if([1,-1,w,-w].some(d=>etiquetas[i+d]===-1||etiquetas[i+2*d]===-1))ar.push([x+.5,y+.5]);
      }
      reg.arcos=ar;
      return ar;
    }
    for(let a=0;a<regiones.length;a++){
      const u=regiones[a];
      if(!u.area)continue;
      for(let b=a+1;b<regiones.length;b++){
        const v=regiones[b];
        if(!v.area||u.color.some((q,i)=>Math.abs(q-v.color[i])>23))continue;
        if(Math.min(u.area,v.area)<.09*Math.max(u.area,v.area))continue;
        const au=arcos(u),av=arcos(v);
        if(au.length<18||av.length<18)continue;
        const e=elipse(au.concat(av));
        if(!e||e.a*e.b*Math.PI>(u.area+v.area)*1.9||e.a*e.b*Math.PI<(u.area+v.area)*.97)continue;
        let papel=0,intermedia=0,comunes=0;
        for(let y=Math.min(u.t,v.t);y<=Math.max(u.b,v.b);y+=2)
        for(let x=Math.min(u.l,v.l);x<=Math.max(u.r,v.r);x+=2){
          const dx=x-e.cx,dy=y-e.cy;
          if(Math.hypot((dx*e.ct+dy*e.sn)/e.a,(-dx*e.sn+dy*e.ct)/e.b)>.98)continue;
          const k=etiquetas[y*w+x];
          if(k===-1)papel++;
          else if(k===u.id||k===v.id)comunes++;
          else if(k>0)intermedia++;
        }
        if(papel>comunes*.012||intermedia<min/4||comunes<(u.area+v.area)*.21)continue;
        for(let y=v.t;y<=v.b;y++)for(let x=v.l;x<=v.r;x++){
          const j=y*w+x;
          if(etiquetas[j]===v.id)etiquetas[j]=u.id;
        }
        Object.assign(u,{l:Math.min(u.l,v.l),r:Math.max(u.r,v.r),t:Math.min(u.t,v.t),b:Math.max(u.b,v.b),
          area:u.area+v.area,arcos:au.concat(av),ajuste:e});
        v.area=0;
      }
    }

    const tipo=(u,v)=>(x,y)=>{
      if(x<0||x>=w||y<0||y>=h)return 0;
      const id=etiquetas[y*w+x];
      return id===u.id||id===v?.id?1:id>0?2:0;
    };
    for(const u of regiones){
      if(!u.area||u.ajuste||u.perfil)continue;
      for(const v of regiones){
        if(!v.area||v.ajuste||v.perfil||v.id<=u.id||u.color.some((a,i)=>Math.abs(a-v.color[i])>21))continue;
        const l=Math.min(u.l,v.l),r=Math.max(u.r,v.r),t=Math.min(u.t,v.t),b=Math.max(u.b,v.b);
        if((r-l)*(b-t)>4*(u.area+v.area)||Math.min(u.area,v.area)<.12*Math.max(u.area,v.area))continue;
        const perfil=reconocerCapa(l,t,r-l+1,b-t+1,tipo(u,v),true);
        if(!perfil)continue;
        for(let y=v.t;y<=v.b;y++)for(let x=v.l;x<=v.r;x++)if(etiquetas[y*w+x]===v.id)etiquetas[y*w+x]=u.id;
        Object.assign(u,{l,r,t,b,perfil,area:u.area+v.area});v.area=0;break;
      }
    }
    const piezas=[];
    let reconocidas=0;
    for(const reg of regiones.sort((a,b)=>b.area-a.area)){
      if(!reg.area)continue;
      const {l,r,t,b,id,color,area}=reg,bw=r-l+1,bh=b-t+1;
      if(l===0||t===0||r===w-1||b===h-1){if(!manual)return null;continue}
      const F=new Uint8Array(bw*bh),bordes=[],libres=[];
      for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
        const j=y*w+x;
        if(etiquetas[j]!==id)continue;
        F[(y-t)*bw+x-l]=1;
        for(const k of [j-1,j+1,j-w,j+w])if(etiquetas[k]!==id){
          const q=[x+.5+Math.sign(k-j)*(Math.abs(k-j)===1 ? .5 : 0),y+.5+Math.sign(k-j)*(Math.abs(k-j)===w ? .5 : 0)];
          bordes.push(q);
          if(etiquetas[k]===-1||etiquetas[2*k-j]===-1)libres.push(q);
        }
      }
      const loops=chains(bw,bh,(x,y)=>F[y*bw+x]?1:-1,l,t,true,true).filter(o=>o.closed&&o.pts.length>=14).sort((a,b)=>b.pts.length-a.pts.length);
      if(!loops.length)continue;
      const fondoEn=([x,y])=>etiquetas[Math.floor(y)*w+Math.floor(x)]===-1;
      const huecos=reg.ajuste?[]:loops.slice(1).filter(o=>o.pts.some(([x,y])=>[[x,y],[x-1,y],[x,y-1],[x-1,y-1]].some(fondoEn)));
      let nombre='',capas=[];
      const perfil=reg.perfil||(!huecos.length&&!reg.ajuste&&reconocerCapa(l,t,bw,bh,tipo(reg)));
      if(perfil){
        piezas.push({nombre:perfil.nombre,color:nameColor(lab(...color.map(Math.round))),cant:1,nota:'',capas:[perfil.q],guias:[],area});
        reconocidas+=area;continue;
      }
      const exterior=loops[0].pts;
      let e=reg.ajuste||elipse(exterior);
      if(!e&&libres.length>bordes.length*.34)e=elipse(libres);
      if(e&&e.a*e.b*Math.PI<area*3.3&&e.a*e.b*Math.PI>area*.94){
        const contorno=giro(120).map(a=>ellPt(e,a));
        const dentro=contorno.every(([x,y])=>x>=0&&y>=0&&x<w&&y<h);
        const vacios=contorno.filter(([x,y])=>fondoEn([e.cx+.94*(x-e.cx),e.cy+.94*(y-e.cy)])).length;
        if(dentro&&vacios<9){
          nombre=Math.min(e.a,e.b)/Math.max(e.a,e.b)>.955?'Círculo':'Óvalo';
          capas=[contorno];
        }
      }
      if(!nombre){
        const clase=clasificar(firma(F,bw,bh));
        if(clase){
          nombre=clase.nombre;
          capas=[clase.q.map(([x,y])=>[l+x*bw,t+y*bh])];
        }
      }
      if(!nombre){
        const curva=smoothPath(exterior,true,Math.max(1.1,Math.min(bw,bh)*.009));
        if(curva.length<3)continue;
        capas=[chaikin(curva,true,1)];
      }else reconocidas+=area;
      for(const o of huecos){
        const interior=elipse(o.pts);
        const Q=interior?giro(96).map(a=>ellPt(interior,a)):smoothPath(o.pts,true,1.2);
        if(Q.length<3)continue;
        // Una pequeña zona clara dentro de otro color puede ser un brillo.
        // Distinguir blanco puro de la mesa mediante el color de su centro.
        if(interior&&interior.a*interior.b*Math.PI<area*.14){
          const j=4*(Math.floor(interior.cy)*w+Math.floor(interior.cx));
          if([0,1,2].every(k=>pix[j+k]>249)&&Math.min(...fondo)<248){
            piezas.push({nombre:'Brillo',color:'Blanco',cant:1,nota:'Revisar',capas:[Q],guias:[],area:Math.PI*interior.a*interior.b});
            continue;
          }
        }
        capas.push(Q);
      }
      if(capas.length>1)nombre=nombre==='Círculo'&&capas.length===2?'Aro':'Base calada';
      piezas.push({nombre:nombre||'Silueta '+(piezas.length+1),color:nameColor(lab(...color.map(Math.round))),cant:1,
        nota:nombre?'':'Revisar contorno',capas,guias:[],area});
    }
    if(!piezas.length||(!manual&&reconocidas<tinta*.78))return null;
    piezas.sort((a,b)=>b.area-a.area);
    // Solo se añaden guías de figuras realmente contenidas en una capa.
    for(let i=1;i<piezas.length;i++){
      const p=piezas[i],contorno=p.capas[0];
      const contiene=(x,y,Q)=>{
        let dentro=false;
        for(let k=0,j=Q.length-1;k<Q.length;j=k++){
          const [a,b]=Q[j],[u,v]=Q[k];
          if((b>y)!==(v>y)&&x<a+(u-a)*(y-b)/(v-b))dentro=!dentro;
        }
        return dentro;
      };
      for(let j=i-1;j>=0;j--){
        const base=piezas[j];
        if(contorno.every(([x,y])=>contiene(x,y,base.capas[0]))){
          base.guias.push(contorno);break;
        }
      }
    }
    return {w,h,piezas};
  }
  return {leer,firma,parecido,clasificar,recuperarAplicaciones};
}
