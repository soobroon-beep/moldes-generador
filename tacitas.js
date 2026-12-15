// Ensamble por capas. Las medidas de cada cabeza provienen de su propia ventana.
// Las cantidades de confección son sugerencias. Las partes ocultas son estimadas.
function detectarTacitas(im){
  const t=leerTrio(im);
  if(!t||t.caras.some(a=>a.score<.57||!a.color))return null;
  const [l,m,r]=t.caras;
  if(Math.abs(l.y-r.y)>t.h*.10||m.y>Math.min(l.y,r.y)+4||!m.hojas)return null;
  return t;
}
function trazarTacitas(t,W,H,suave){
  const [ox,oy,sx,sy]=t.marco||[0,0,1,1];
  const piezas=[],negro='Negro',blanco='Blanco',rojo='Rojo',amarillo='Amarillo',cafe='Café',piel='Carne';
  const radial=(n,radio)=>Array.from({length:n},(_,i)=>{
    const ang=i*2*Math.PI/n-Math.PI/2;
    return [50+50*radio(i)*Math.cos(ang),50+50*radio(i)*Math.sin(ang)];
  });
  const ovalo=radial(64,()=>1),estrella=radial(10,i=>i%2 ? .52 : 1);
  const caja=[[0,0],[100,0],[100,100],[0,100]];
  const banda=[[0,0],[50,26],[100,0],[100,70],[50,104],[0,70]];
  const asa=[[0,12],[34,-3],[80,0],[106,23],[95,63],[58,83],[0,100],[0,83],[59,60],[68,24],[22,22],[0,38]];
  const hoja=[[50,0],[63,20],[94,13],[82,42],[100,58],[76,68],[75,95],[50,83],[25,100],[22,69],[0,55],[17,43],[6,13],[39,20]];
  const espejo=p=>p.map(([x,y])=>[100-x,y]);
  for(const [idx,a] of t.caras.entries()){
    const centro=idx===1,reno=a.tipo==='Reno',santa=a.tipo==='Santa',gorro=santa||(!reno&&a.gorro);
    const D=a.d,X=a.x,Y=a.y;
    function pieza(nombre,color,cant,x,y,w,h,perfil=ovalo,iter=3,nota=''){
      const puntos=perfil.map(([u,v])=>[ox*W+(X+(x+w*u/100)*D/100)*W*sx/t.w,oy*H+(Y+(y+h*v/100)*D/100)*H*sy/t.h]);
      const p={nombre:nombre+' '+(idx+1),color,cant,nota,capas:[perfil===ovalo?puntos:suave(puntos,true,iter)],guias:[]};
      piezas.push(p);
      return p;
    }
    const guiar=(base,...partes)=>base.guias.push(...partes.map(p=>p.capas[0]));
    const ancho=(centro?125:101)*100/D,alto=(centro ? .62 : .29)*t.h*100/D;
    const borde=((centro ? .25 : .61)*t.h-Y)*100/D;
    const jarra=[[16,0],[84,0],[81,13],[89,27],[104,62],[98,86],[75,100],[25,100],[2,86],[-4,62],[11,27],[19,13]];
    const taza=[[0,3],[20,0],[80,0],[100,3],[98,52],[85,90],[72,100],[28,100],[15,90],[2,52]];
    const tela=centro&&a.color==='Rosa'?'Rosa brisa':a.color;
    const recipiente=pieza(centro?'Jarra':'Tacita',tela,2,-ancho/2,borde,ancho,alto,centro?jarra:taza,3,'Rellenar');
    const asaColor=centro&&tela==='Amarillo'?rojo:tela;
    if(centro){
      const asaAlta=[[5,32],[14,19],[48,-4],[83,9],[101,61],[88,130],[50,181],[44,140],[39,136],[56,117],[77,70],[64,40],[45,30],[17,54]];
      const asaLarga=[[0,25],[40,-3],[80,15],[101,76],[95,141],[28,243],[44,200],[4,151],[50,132],[70,79],[54,28],[15,42]];
      pieza('Asa jarra',asaColor,2,ancho*.29,borde,ancho*.37,ancho*.37,a.asaEstrecha?asaLarga:asaAlta);
    }else pieza('Asa taza',asaColor,2,idx?ancho*.38:-ancho*.68,borde+alto*.04,ancho*.3,alto*.75,idx?asa:espejo(asa));
    const perfilBase=[[7,0],[26,6],[52,11],[81,6],[96,0],[103,13],[73,20],[57,21],[22,20],[2,13]];
    pieza(centro?'Base jarra':'Base taza',centro&&a.color==='Amarillo'?'Mostaza':tela,2,-ancho*.35,borde+alto*.88,ancho*.7,ancho*.7,perfilBase);
    if(centro&&a.color==='Amarillo'){
      pieza('Pico jarra','Mostaza',2,-ancho*.64,borde,ancho*.3,alto*.64,[[0,6],[40,-6],[91,17],[100,100],[57,80],[48,34]]);
      pieza('Tapa','Mostaza',1,-ancho*.34,borde-19,ancho*.68,22,[[0,100],[12,34],[50,-14],[88,34],[100,100]]);
      pieza('Orilla tapa','Mostaza',1,-ancho*.36,borde-4,ancho*.72,9,caja);
      pieza('Perilla','Mostaza',2,-9,borde-29,18,18);
    }
    if(!centro&&a.estrellas.length){
      const tono={'Verde bandera':rojo,Azul:amarillo,Amarillo:'Lila',Rojo:amarillo}[a.color];
      const nieve=a.color==='Rosa'||(a.color==='Azul'&&!reno);
      if(nieve)recipiente.nota='Copos de lentejuela';
      else if(tono){
        const formas=a.estrellas.map(([x,y,s])=>{
          const p=pieza('Estrella',tono,1,(x-X-s/2)*100/D,(y-Y-s/2)*100/D,s*100/D,s*100/D,estrella,1);
          piezas.pop();guiar(recipiente,p);return p;
        });
        const grupos=new Map();
        formas.forEach((p,i)=>{
          const k=a.estrellas[i][2]<10?0:1;
          if(grupos.has(k))grupos.get(k).cant++;
          else grupos.set(k,p);
        });
        piezas.push(...grupos.values());
      }
    }
    const base=santa?rojo:reno?'Camello':negro;
    const torso=reno&&!centro?pieza('Cuerpo',base,2,-45,19,90,90,[[15,0],[43,8],[95,3],[105,31],[57,37],[0,31]],2):
      pieza('Cuerpo',base,centro&&!reno?1:2,-45,19,90,centro?53:37,[[20,0],[80,0],[96,42],[100,100],[0,100],[4,42]]);
    if(!santa)guiar(torso,pieza(reno?'Pecho':'Pancita',reno?'Marfil':blanco,1,-27,26,54,centro?49:36,[[15,0],[85,0],[100,55],[100,100],[0,100],[0,55]]));
    for(const lado of [-1,1]){
      const x=lado*33;
      const mano=[[0,85],[8,18],[40,-4],[80,10],[100,62],[91,99],[59,100],[61,76],[54,100],[22,99]];
      pieza('Brazo '+(lado<0?'izq.':'der.'),base,santa?1:2,x-17,24,34,29,lado<0?mano:espejo(mano));
      if(santa){
        pieza('Puño',blanco,1,x-15,40,30,12,banda);
        pieza('Guante',rojo,1,x-13,48,26,21);
      }else if(reno)pieza('Pezuña',cafe,1,x-12,36,24,18);
    }
    if(centro&&a.adornosLaterales&&santa)
      pieza('Estrella',amarillo,a.adornosLaterales,-65,19,16,16,estrella,1);
    if(centro&&a.hojas){
      if(a.color==='Rosa'){
        pieza('Regalo',rojo,2,2,65,17,16,caja,1);
        pieza('Regalo','Azul',2,22,65,17,16,caja,1);
        pieza('Listón',amarillo,2,8,65,4,16,caja,1);
        pieza('Moño regalo',amarillo,2,4,60,14,7,[[0,0],[50,39],[100,0],[100,100],[50,61],[0,100]],2);
      }
      pieza('Hoja','Verde bandera',20,-39,53,19,24,hoja,1);
      pieza('Hoja','Verde lima',17,13,61,15,19,hoja,1);
      pieza('Cereza',rojo,24,-22,63,8,8);
    }
    if(reno){
      if(a.lazo){
        const x=34*a.lazo;
        const moño=pieza('Moño',rojo,2,x-17,-58,34,21,[[0,0],[50,36],[100,0],[100,100],[50,64],[0,100]],2);
        guiar(moño,pieza('Centro moño',rojo,1,x-4,-51,8,8));
      }
      if(centro){
        pieza('Bufanda','Verde bandera',2,-43,32,86,19,banda);
        pieza('Caída bufanda','Verde bandera',2,6,45,21,31,caja,1);
        pieza('Esfera',rojo,2,-57,-12,18,18);
      }
      const asta=[[36,100],[30,67],[-7,22],[6,1],[35,43],[44,-5],[61,0],[59,44],[91,16],[103,31],[63,72],[63,100]];
      for(const lado of [-1,1]){
        pieza('Cuerno',cafe,2,lado*32-20,-77,40,51,lado<0?asta:espejo(asta),2);
        const oreja=[[0,0],[100,10],[90,70],[47,100],[5,87]];
        const o=pieza('Oreja',base,2,lado*49-17,-30,34,31,lado>0?espejo(oreja):oreja);
        guiar(o,pieza('Interior oreja',piel,1,lado*49-11,-24,22,20,lado>0?espejo(oreja):oreja));
      }
    }
    const cabeza=reno?[[3,30],[18,12],[37,1],[66,0],[88,15],[99,37],[105,55],[94,73],[55,80],[26,80],[1,68],[-5,45]]:[[6,50],[13,15],[31,1],[67,0],[88,14],[94,54],[105,65],[94,88],[64,100],[36,100],[6,88],[-5,65]];
    const cara=[[0,45],[10,35],[17,1],[42,0],[50,24],[65,-2],[92,4],[91,33],[105,45],[89,61],[51,73],[12,61]];
    const frente=pieza(santa?'Cara':'Cabeza',santa?piel:base,santa?1:2,-50,-48,100,reno?100:87,cabeza);
    let rostro=frente;
    if(!reno&&!santa){
      rostro=pieza('Cara',blanco,1,-44,-32,88,88,cara);
      guiar(frente,rostro);
      if(!gorro)pieza('Copete',negro,2,-24,-66,48,24,[[37,100],[0,14],[40,57],[29,0],[54,52],[79,0],[69,51],[100,29],[64,100]],1);
      const abierto=[[-7,8],[13,17],[48,-5],[63,5],[86,14],[100,12],[72,29],[44,55],[25,29]];
      const corto=[[-5,15],[16,15],[46,0],[57,0],[77,15],[105,15],[66,24],[53,38],[29,24]];
      const pico=pieza('Pico',amarillo,1,-32,4,64,64,a.picoLargo?abierto:corto,2);
      guiar(rostro,pico);
      guiar(pico,pieza('Interior pico','Rosa',1,-21,12,42,42,[[3,0],[53,22],[105,0],[65,32],[48,37]],1));
      pieza('Pico superior','Amarillo girasol',1,-31,4,62,15,[[0,22],[26,20],[50,-8],[74,20],[100,22],[50,111]],2);
      pieza('Pico inferior','Amarillo girasol',1,-31,8,62,25,[[0,0],[50,80],[100,0],[50,114]],2);
    }else if(reno){
      const hocico=pieza('Trompa','Marfil',1,-28,5,56,33);
      guiar(frente,hocico);
      guiar(hocico,pieza('Boca',rojo,1,-10,23,20,10));
      pieza('Nariz',rojo,2,-13,1,26,17);
      pieza('Copete',base,2,-20,-59,40,39,[[0,76],[41,30],[14,0],[82,25],[100,95],[67,72],[58,100],[30,68]],2);
    }else{
      const ondas=radial(96,i=>1+.05*Math.cos(i*Math.PI/3));
      pieza('Barba',blanco,2,-52,-11,104,94,ondas,2,'Sin rellenar');
      pieza('Bigote',blanco,2,-36,10,72,17,[[0,12],[21,23],[38,0],[50,16],[62,0],[79,23],[100,12],[83,100],[56,92],[50,61],[44,92],[17,100]]);
      pieza('Nariz','Rosa',2,-9,5,18,13);
      pieza('Cabello',blanco,2,-51,-34,18,39);
      pieza('Cinturón',negro,1,-32,51,64,11,banda);
      pieza('Hebilla',amarillo,2,-8,48,16,15,caja,1);
    }
    const ojo=pieza('Ojo',santa?negro:blanco,2,-25,-10,santa?11:18,santa?12:22);
    const doble=(p,q)=>q.guias.push(p.capas[0],p.capas[0].map(([x,y])=>[2*(ox*W+X*W*sx/t.w)-x,y]));
    doble(ojo,rostro);
    if(!santa){
      const iris=pieza('Iris',reno?cafe:'Azul',2,-23,-7,14,17);
      const pupila=pieza('Pupila',negro,2,-21,-5,10,13);
      guiar(ojo,iris);guiar(iris,pupila);
      guiar(pupila,pieza('Brillo',blanco,2,-19,-3,4,4));
    }else guiar(ojo,pieza('Brillo',blanco,2,-22,-8,3,3));
    doble(pieza('Ceja',santa?blanco:negro,2,-25,-20,16,6,[[0,100],[16,5],[60,-6],[100,90],[56,52],[25,54]],2),rostro);
    if(gorro){
      pieza('Gorro',rojo,1,-52,-72,120,55,[[0,100],[9,33],[40,-4],[76,7],[100,71],[77,50],[80,91],[39,57]]);
      pieza('Orilla gorro',blanco,1,-53,-52,106,34,[[0,100],[8,25],[50,-6],[92,25],[100,100],[74,54],[50,43],[26,54]]);
      pieza('Borla',blanco,2,53,-47,23,23);
    }
  }
  return piezas;
}
