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

// Longitudes de los dos controles de Bézier relativas a la cuerda.
// Ajuste robusto sobre 23 355 tramos ocultos de 339 contornos de taller.
const longitudesCurva=[
  [0.554, 0.554], [0.584, 0.584], [0.451, 0.603], [0.434, 0.523], [0.51, 0.477], [0.272, 0.409],
  [0.514, 0.331], [0.268, 0.305], [0.362, 0.255], [0.265, 0.244], [0.218, 0.213], [0.188, 0.218],
  [0.603, 0.451], [0.523, 0.434], [0.509, 0.509], [0.566, 0.566], [0.479, 0.405], [0.47, 0.424],
  [0.492, 0.39], [0.485, 0.336], [0.395, 0.326], [0.211, 0.24], [0.202, 0.206], [0.17, 0.199],
  [0.477, 0.51], [0.409, 0.272], [0.405, 0.479], [0.424, 0.47], [0.397, 0.397], [0.443, 0.443],
  [0.414, 0.367], [0.449, 0.341], [0.366, 0.336], [0.311, 0.301], [0.274, 0.259], [0.25, 0.234],
  [0.331, 0.514], [0.305, 0.268], [0.39, 0.492], [0.336, 0.485], [0.367, 0.414], [0.341, 0.449],
  [0.343, 0.343], [0.438, 0.438], [0.342, 0.315], [0.368, 0.345], [0.306, 0.295], [0.307, 0.3],
  [0.255, 0.362], [0.244, 0.265], [0.326, 0.395], [0.24, 0.211], [0.336, 0.366], [0.301, 0.311],
  [0.315, 0.342], [0.345, 0.368], [0.327, 0.327], [0.349, 0.349], [0.328, 0.328], [0.325, 0.32],
  [0.213, 0.218], [0.218, 0.188], [0.206, 0.202], [0.199, 0.17], [0.259, 0.274], [0.234, 0.25],
  [0.295, 0.306], [0.3, 0.307], [0.328, 0.328], [0.32, 0.325], [0.33, 0.33], [0.334, 0.334]
];
function controlesDeCorte(entrada,salida,cuerda) {
  const coseno=(a,b)=>(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b)||1);
  const grupo=x=>[0,.45,.75,.92,.98].filter(limite=>x>limite).length;
  const a=coseno(entrada,cuerda),b=coseno(salida,cuerda);
  const mismoLado=coseno(entrada,salida)>a*b;
  return longitudesCurva[(grupo(a)*6+grupo(b))*2+Number(mismoLado)];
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
    const cuerpo=festivo?[[.25,0],[.75,0],[1,.44],[1,1],[.5,1],[0,1],[0,.42]]:
      [[.23,0],[.77,0],[.95,.46],[.94,.72],[1.08,.69],[1,.88],[.83,.89],
        [.73,1],[.22,1],[.03,.82],[.05,.4]].map(([x,y])=>[index?x:1-x,y]);
    const panza=festivo?ovalo:[[.2,0],[.78,0],[1,.53],[1,.93],[.76,1],[.25,1],[0,.93],[0,.47]];
    const cabeza=festivo?ovalo:[[.06,.55],[.08,.27],[.21,.03],[.54,-.04],[.86,.09],
      [.95,.35],[.94,.58],[1.04,.67],[.92,.94],[.52,1.04],[.06,.91],[-.03,.66]];
    agregar('Cuerpo','Negro',2,-72,19,144,148,cuerpo);
    agregar('Pancita',claro,1,-53,27,106,133,panza);
    agregar('Cabeza','Negro',festivo?1:2,-74,-99,148,137,cabeza);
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
      const doblada=[[.26,0],[.85,.03],[.48,.48],[1,.55],[1.06,.79],[.72,1],[.14,.92],[-.04,.57]];
      agregar('Alita '+ladoOjo,'Negro',2,dir*62-24,36,48,78,espejo(dir===lado?doblada:ala));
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
    if(festivo){
      agregar('Regalo',regalo,2,-36,90,72,48,caja);
      agregar('Tapa',index?'Verde bandera':'Rojo',1,-39,79,78,18,caja);
      agregar('Listón',liston,2,-8,79,16,59,caja);
    }else{
      const regalo3D=[[0,.12],[.5,0],[1,.12],[1,.85],[.5,1],[0,.85]];
      const cinta=[[.17,.08],[.5,0],[.83,.08],[.83,.91],[.66,.96],[.66,.17],[.5,.12],[.34,.17],[.34,.96],[.17,.91]];
      for(const [nombre,color,cantidad,perfil] of [['Regalo',regalo,2,regalo3D],['Adorno de regalo',liston,1,cinta]]){
        agregar(nombre,color,cantidad,-39,75,78,63,caja);
        const pieza=piezas.at(-1);
        const punto=([x,y])=>[(centro+(-39+78*x)*ancho)*W/400,(m.y+(75+63*y)*escala)*H/400];
        pieza.capas=[perfil.map(punto)];
        if(nombre==='Regalo')pieza.lineas=[[[0,.12],[.5,.25],[1,.12]],[[.5,.25],[.5,1]],[[0,.4],[.5,.53],[1,.4]],cinta.concat([cinta[0]])].map(linea=>linea.map(punto));
      }
    }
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
