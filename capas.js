// Coordenadas absolutas de la foto. Cada capa conserva su propio perímetro de corte.
function capaVectorial(puntos, W, H) {
  if (!Array.isArray(puntos) || puntos.length < 3 || puntos.length > 160) return null;
  if (!puntos.every(p => Array.isArray(p) && p.length === 2 &&
      p.every(x => Number.isFinite(x) && x >= 0 && x <= 100))) return null;
  const pts = puntos.map(([x,y]) => [x*W/100, y*H/100]);
  if (pts[0].every((x,i) => x === pts.at(-1)[i])) pts.pop();
  const lado = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  let area = 0;
  for (let i=0; i<pts.length; i++) {
    const a=pts[i], b=pts[(i+1)%pts.length];
    area += a[0]*b[1]-a[1]*b[0];
    for (let j=i+2; j<pts.length; j++) {
      const c=pts[j], d=pts[(j+1)%pts.length];
      if (lado(a,b,c)*lado(a,b,d)<0 && lado(c,d,a)*lado(c,d,b)<0) return null;
    }
  }
  return Math.abs(area)>4 ? pts : null;
}

function piezaDeCapas(id, loops, rellenar) {
  let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
  for (const loop of loops) for (const [x,y] of loop) {
    left=Math.min(left,x); top=Math.min(top,y);
    right=Math.max(right,x); bottom=Math.max(bottom,y);
  }
  const x0=Math.floor(left), y0=Math.floor(top);
  const bw=Math.ceil(right)-x0, bh=Math.ceil(bottom)-y0;
  return {pid:id,x0,y0,bw,bh,F:rellenar(loops,x0,y0,bw,bh),
    poly:loops.map(loop=>loop.map(([x,y])=>[x-x0,y-y0]))};
}

// Coeficientes ajustados con 339 contornos de papel, por ángulo entre tangentes.
function tensionDeCorte(entrada,salida) {
  const coseno=(entrada[0]*salida[0]+entrada[1]*salida[1])/
    (Math.hypot(...entrada)*Math.hypot(...salida)||1);
  return [.34,.37,.31,.32][Math.max(0,Math.min(3,Math.floor((coseno+1)*2)))];
}

// Familia de cortineros de frente. Ajustar cada figura a su propio pico y a sus patas.
function medirPareja(imagen) {
  const canvas=document.createElement('canvas');
  canvas.width=400;canvas.height=400;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(imagen,0,0,400,400);
  const rgb=ctx.getImageData(0,0,400,400).data;
  const mediana=valores=>valores.sort((a,b)=>a-b)[valores.length>>1];
  const pareja=[];
  for(const inicio of [0,200]){
    const xs=[],ys=[],pies=[];
    let azules=0;
    for(let y=105;y<390;y++)for(let x=inicio+20;x<inicio+180;x++){
      const i=4*(400*y+x),r=rgb[i],g=rgb[i+1],b=rgb[i+2];
      if(y<177&&b>90&&b>r*1.6&&g>r*1.3)azules++;
      if(r<130||g<53||g>.79*r||b>.48*g)continue;
      if(y>=125&&y<213){xs.push(x);ys.push(y)}
      if(y>315) pies.push(y);
    }
    if(xs.length<200||pies.length<150)return null;
    const x=mediana(xs),y=mediana(ys),alto=mediana(pies)-y;
    if(alto<125||alto>245)return null;
    pareja.push({x,y,alto,azules});
  }
  return pareja;
}

// Coordenadas de taller relativas al pico. Las capas superpuestas se cortan enteras.
function patronesPareja(medidas,W,H,suavizar) {
  const piezas=[];
  const festivo=medidas.every(m=>m.azules<160);
  const ovalo=Array.from({length:64},(_,i)=>[.5+.5*Math.cos(i*Math.PI/32),.5+.5*Math.sin(i*Math.PI/32)]);
  const caja=[[0,0],[1,0],[1,1],[0,1]];
  const ala=[[.6,0],[1,.2],[.85,.45],[1,.83],[.74,1],[.3,.97],[0,.74],[.05,.32]];
  const pie=[[.1,0],[.9,.04],[1,.7],[.78,1],[.67,.73],[.5,1.12],[.32,1],[.28,.72],[.12,.95],[0,.76]];
  const lazo=[[.46,.36],[.1,-.1],[0,.18],[0,.9],[.16,1],[.5,.66],[.85,1],[1,.9],[1,.12],[.86,0]];
  const cara=[[.5,.47],[.4,.04],[.23,-.04],[.07,.1],[.1,.59],[-.04,.6],[.02,.88],[.5,1.07],[.98,.88],[1.04,.6],[.9,.59],[.93,.1],[.77,-.04],[.6,.04]];
  const gorro=[[0,1],[.04,.35],[.45,-.08],[.82,.08],[1,.5],[1,1],[.52,.73]];
  const banda=[[0,.54],[.45,-.14],[1,.45],[1,1],[.5,.51],[0,1]];
  for(const [index,m] of medidas.entries()){
    const lado=index===0?-1:1;
    const escala=m.alto/170;
    const ancho=Math.min(escala,1.02);
    const centro=m.x+lado*7;
    const inicio=piezas.length;
    const agregar=(nombre,color,cant,x,y,w,h,perfil=ovalo,nota='')=>{
      const puntos=perfil.map(([u,v])=>[
        (centro+(x+w*u)*ancho)*W/400,(m.y+(y+h*v)*escala)*H/400
      ]);
      const borde=perfil===caja||perfil===ovalo?puntos:suavizar(puntos,true,3);
      piezas.push({nombre:nombre+' '+(index+1),color,cant,nota,capas:[borde]});
    };
    const claro=festivo?'Blanco':'Marfil';
    agregar('Cuerpo','Negro',2,-72,19,144,148,[[.25,0],[.75,0],[1,.44],[1,1],[.5,1],[0,1],[0,.42]]);
    agregar('Pancita',claro,1,-53,27,106,133);
    agregar('Cabeza','Negro',festivo?1:2,-74,-99,148,137);
    agregar('Cara',claro,1,-63,-65,126,99,cara);
    for(const dir of [-1,1]){
      const ladoOjo=dir<0?'izq.':'der.';
      const x=dir*30;
      if(!festivo)agregar('Ojo '+ladoOjo,'Blanco',1,x-16,-40,32,39);
      agregar('Iris '+ladoOjo,festivo?'Negro':'Azul',1,x-12,-31,24,26);
      if(!festivo)agregar('Pupila '+ladoOjo,'Negro',1,x-9,-28,18,21);
      agregar('Brillo '+ladoOjo,'Blanco',1,x-2,-26,5,5);
      agregar('Ceja '+ladoOjo,'Negro',1,x-8,-49,16,7,banda);
      const espejo=perfil=>dir<0?perfil:perfil.map(([x,y])=>[1-x,y]);
      agregar('Patita '+ladoOjo,'Amarillo girasol',2,dir*36-25,157,50,21,espejo(pie));
      agregar('Alita '+ladoOjo,'Negro',2,dir*62-24,36,48,78,espejo(ala));
    }
    const pico=[[0,.45],[.32,0],[.64,0],[1,.45],[.57,1],[.41,1]];
    agregar('Pico','Amarillo girasol',2,festivo?-19:-43,-15,festivo?38:86,32,pico);
    agregar('Interior del pico',festivo?'Naranja':'Negro',1,festivo?-12:-33,0,festivo?24:66,14,[[0,0],[.5,.36],[1,0],[.5,1.4]]);
    if(festivo){
      const color=index?'Verde bandera':'Rojo';
      agregar('Gorrito',color,1,-74,-125,148,74,gorro);
      agregar('Orilla de gorro',index?'Rojo':'Blanco',1,-75,-96,150,41,banda);
      agregar('Borla',index?'Rojo':'Blanco',2,index?18:-99,index?-149:-39,38,38);
      agregar('Bufanda',color==='Rojo'?'Verde bandera':'Rojo',2,-60,22,120,34,[[0,0],[.5,.38],[1,0],[1,.71],[.5,1.1],[0,.71]]);
      agregar('Caída de bufanda',index?'Rojo':'Verde bandera',2,index?17:-56,30,31,83,
        [[0,0],[.8,0],[1,1],[.84,1],[.75,.75],[.67,1],[.5,1],[.44,.75],[.32,1],[.14,1],[.13,.75],[0,1]]);
      if(!index){
        agregar('Franja de bufanda','Rojo',8,-55,43,30,11,caja);
        agregar('Hoja','Verde bandera',2,-88,-93,24,34,[[0,0],[.55,.22],[.5,0],[1,.58],[.91,1],[.28,.86],[0,.4],[.28,.47]]);
        agregar('Cereza','Rojo',3,-75,-78,17,17);
      }
    }else{
      agregar('Lengua','Rosa',1,-10,6,20,8);
      agregar('Copete','Negro',2,-32,-119,64,31,[[.4,1],[0,.13],[.43,.51],[.24,0],[.56,.48],[.9,0],[.68,.5],[1,.22],[.61,1]]);
      if(!index){
        agregar('Moño de cabeza','Rosa',2,-84,-99,87,46,lazo);
        agregar('Centro del moño','Rosa',1,-50,-83,18,18);
      }
    }
    const regalo=festivo?(index?'Rojo':'Verde bandera'):(index?'Azul':'Rosa');
    const liston=index?'Rojo':festivo?'Verde bandera':'Amarillo';
    agregar('Regalo',regalo,2,-36,90,72,48,caja);
    agregar('Tapa',festivo?(index?'Verde bandera':'Rojo'):regalo,1,-39,79,78,18,caja);
    agregar('Listón',liston,2,-8,79,16,59,caja);
    agregar('Moño de regalo',liston,2,-29,56,58,24,lazo);
    agregar('Nudo',liston,1,-7,68,14,12);
    const grupo=piezas.slice(inicio);
    const relaciones=[
      ['Cuerpo',['Pancita']],['Cabeza',['Cara']],['Cara',['Ceja','Pico',festivo?'Iris':'Ojo']],
      ['Pico',['Interior del pico']],['Moño de regalo',['Nudo']],['Moño de cabeza',['Centro del moño']]
    ];
    for(const [base,detalles] of relaciones){
      const pieza=grupo.find(p=>p.nombre===base+' '+(index+1));
      if(pieza)pieza.guias=grupo.filter(p=>detalles.some(d=>p.nombre.startsWith(d+' '))).map(p=>p.capas[0]);
    }
    for(const lado of ['izq.','der.']){
      const orden=festivo?['Iris','Brillo']:['Ojo','Iris','Pupila','Brillo'];
      const ojos=orden.map(n=>grupo.find(p=>p.nombre.startsWith(n+' '+lado)));
      ojos.slice(0,-1).forEach((p,i)=>p.guias=ojos[i+1].capas);
    }
  }
  return piezas;
}
