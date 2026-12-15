// Cada fila define los extremos y el punto de control de una costura del gorro.
// Se comparte la misma curva entre franjas contiguas, incluso en el doblez.
function franjasGorro() {
  const filas=[
    [62,888,370,800,559,821],[63,820,360,618,548,780],
    [70,777,356,569,530,738],[78,719,339,540,519,691],
    [93,659,326,477,507,638],[110,605,310,475,491,568],
    [134,560,291,397,471,501],[155,516,265,354,457,457],
    [164,472,244,337,431,400],[160,427,223,309,413,363],
    [157,391,209,287,384,310],[153,365,190,248,353,264],
    [150,336,177,235,297,211],[144,298,148,214,270,189],
    [143,286,139,199,217,157],[141,286,125,203,176,146],
    [137,286,111,234,103,209],[145,337,90,294,80,257],
    [151,391,109,370,68,310],[142,414,97,397,66,359],
    [122,452,75,435,60,412],[103,493,69,483,53,449],
    [88,519,56,509,44,488],[81,536,53,528,41,508],
    [72,558,46,545,36,525],[65,576,40,569,33,546],
    [58,614,37,610,26,607],[52,646,38,643,22,640]
  ];
  const bordes=filas.map(([x,y,cx,cy,u,v])=>Array.from({length:49},(_,i)=>{
    const t=i/48,s=1-t;
    return [s*s*x+2*s*t*cx+t*t*u,s*s*y+2*s*t*cy+t*t*v];
  }));
  const base=[...bordes[0],...bordes.slice(1,-1).map(b=>b.at(-1)),
    ...bordes.at(-1).slice().reverse(),...bordes.slice(1,-1).reverse().map(b=>b[0])];
  const franjas=bordes.slice(1).map((b,i)=>[...bordes[i],...b.slice().reverse()]);
  return {base,franjas,costuras:bordes.slice(1,-1)};
}

function patronSanta(W,H,suavizar) {
  const piezas=[];
  const escala=Math.min(W/680,H/1380);
  const proyectar=pts=>pts.map(([x,y])=>[W/2+(x-310)*escala,(y-40)*escala]);
  function agregar(nombre,color,cant,puntos,guias=[],lineas=[]){
    piezas.push({nombre,color,cant,capas:[proyectar(puntos)],guias:guias.map(proyectar),lineas:lineas.map(proyectar)});
  }
  function ovalo(x,y,rx,ry,ondas=0){
    return Array.from({length:180},(_,i)=>{
      const t=Math.PI*i/90,r=ondas?1-.045*Math.abs(Math.sin(ondas*t/2)):1;
      return [x+rx*r*Math.cos(t),y+ry*r*Math.sin(t)];
    });
  }
  const {base,franjas,costuras}=franjasGorro();
  agregar('Gorro completo','Dorado',1,base,[],costuras);
  franjas.forEach((p,i)=>agregar('Franja '+(i+1),['Dorado','Rojo','Verde limón'][i%3],1,p));
  agregar('Borla','Marfil',2,ovalo(54,708,78,78,14));
  const bigote=suavizar([[158,960],[171,1001],[254,951],[306,954],[327,978],
    [351,957],[426,962],[462,977],[475,926],[495,1000],[454,1044],[370,1041],
    [327,1002],[285,1041],[196,1054],[154,1014]],true,3);
  const nariz=ovalo(327,965,30,22);
  const boca=[[282,1043],[327,1034],[369,1043],[344,1073],[312,1073]];
  const cara=ovalo(321,932,185,113);
  const barba=suavizar([[123,950],[135,1004],[190,1060],[309,1060],[426,1054],
    [491,1019],[505,938],[595,995],[627,1115],[603,1167],[628,1225],[601,1293],
    [570,1307],[543,1376],[483,1381],[429,1443],[365,1426],[330,1443],[305,1420],
    [266,1442],[220,1410],[167,1424],[132,1365],[71,1343],[55,1270],[19,1235],
    [43,1154],[9,1104],[32,1038],[88,1008]],true,3);
  const rizos=[];
  for(const [x,y,r] of [[78,1101,47],[149,1107,39],[232,1111,36],[410,1110,35],
    [493,1100,43],[552,1115,37],[97,1200,45],[183,1204,39],[271,1209,38],
    [356,1214,42],[446,1201,40],[543,1201,43],[127,1292,44],[232,1296,48],
    [330,1292,48],[422,1295,34],[507,1292,38],[196,1365,34],[277,1379,39],
    [363,1378,38],[445,1360,30]]){
    rizos.push(Array.from({length:88},(_,i)=>{
      const t=i/87,a=t*3.6*Math.PI;
      return [x+r*t*Math.cos(a),y+r*t*Math.sin(a)];
    }));
  }
  agregar('Barba','Marfil',2,barba,[],rizos);
  const detalles=[];
  for(const dir of [-1,1]){
    const lado=dir<0?'izquierdo':'derecho';
    const ojo=suavizar([[0,34],[-35,35],[-33,-5],[-25,-25],[0,-36],[26,-16],[33,13],[30,34]]
      .map(([x,y])=>[321+dir*(70+x),936+y]),true,2);
    const iris=ovalo(321+dir*65,944,22,24);
    const pupila=ovalo(321+dir*61,946,15,18);
    const brillo=ovalo(321+dir*59,937,5,5);
    detalles.push(ojo);
    agregar('Ojo '+lado,'Blanco',1,ojo,[iris]);
    agregar('Iris '+lado,'Azul neón',1,iris,[pupila]);
    agregar('Pupila '+lado,'Negro',1,pupila,[brillo]);
    agregar('Brillo '+lado,'Blanco',1,brillo);
    const ceja=suavizar([[22,852],[55,837],[127,854],[146,887],[107,897],[45,880]]
      .map(([x,y])=>[321+dir*x,y]),true,3);
    detalles.push(ceja);
    agregar('Ceja '+(dir<0?'izquierda':'derecha'),'Marfil',1,ceja);
  }
  const copete=suavizar([[285,836],[350,831],[333,907],[325,887],[291,866]],true,3);
  agregar('Cara','Carne',1,cara,[...detalles,copete,nariz]);
  agregar('Copete','Marfil',2,copete);
  agregar('Bigote','Marfil',2,bigote);
  agregar('Nariz','Carne',2,nariz);
  agregar('Boca','Arándano',1,boca);
  agregar('Lengua','Rosa',1,ovalo(326,1059,17,6));
  return piezas;
}
