// Regiones relativas a los centros encontrados por el detector. Medimos los
// tonos de cada objeto por separado para admitir combinaciones nuevas.
function reconocerRegalos(im){
  const t=localizarObjetos(im);
  if(!t||!t.figuras.length||t.figuras.length!==t.ojos.length)return null;
  const {w,h,pix,figuras}=t;
  function tono(i){
    const r=pix[i],g=pix[i+1],b=pix[i+2],alto=Math.max(r,g,b),bajo=Math.min(r,g,b);
    if(alto<40)return 'Negro';
    if(alto-bajo<30)return bajo>158?'Marfil':'';
    if(g>r*1.08&&g>b*1.1)return 'Verde bandera';
    if(b>r*1.12&&g>b*1.02)return 'Turquesa';
    if(b>r*1.12&&b>g)return g<r*.84?'Lila':'Azul';
    if(r>g*1.26&&b>g*1.06&&b>r*.69)return 'Lila';
    if(r>g*1.13&&b>g*.83&&b>r*.38)return 'Rosa';
    if(r>g*1.75&&r>b*1.5)return 'Rojo';
    if(g>r*.57&&b<g*.65&&r>105)return 'Amarillo';
    if(b>r&&g>r)return 'Azul';
    return bajo>150?'Marfil':'';
  }
  const medir=(x,y,dx,dy)=>{
    const votos=new Map();
    for(let v=Math.max(0,Math.round(y-dy));v<Math.min(h,y+dy);v++)
    for(let u=Math.max(0,Math.round(x-dx));u<Math.min(w,x+dx);u++){
      const k=tono(4*(v*w+u));
      if(k)votos.set(k,1+(votos.get(k)||0));
    }
    return [...votos].sort((a,b)=>b[1]-a[1]);
  };
  const color=(v,evitar=[],otro='Estampado')=>v.find(([k])=>!evitar.includes(k))?.[0]||otro;
  for(const f of figuras){
    const {cara:c,lazo:l}=f;
    if(c.score<.70||l.score<.56||c.score+l.score<1.51||l.y<h*.49||l.y>h*.79||
       Math.abs(c.x-l.x)>.22*c.d||l.y-c.y<.96*c.d||l.d<.71*c.d||l.d>1.32*c.d||
       l.x-.68*l.d<0||l.x+.68*l.d>=w||l.y+1.04*l.d>h)return null;
    const a=c.d,b=l.d;
    f.personaje=['Pingüino','Reno','Duende'][c.k];
    const dos=(x,y,r,s)=>[-1,1].flatMap(dir=>medir(l.x+dir*x*b,l.y+y*b,r*b,s*b));
    const voto=arr=>{
      const m=new Map();
      for(const [k,n] of arr)m.set(k,(m.get(k)||0)+n);
      return [...m].sort((u,v)=>v[1]-u[1]);
    };
    const alas=voto(dos(.31,0,.119,.115));
    f.moño=color(alas,['Negro','Marfil']);
    f.centro=color(medir(l.x,l.y,b*.07,b*.08),['Negro'],f.moño);
    f.base=color(voto(dos(.48,.46,.09,.22)),['Negro']);
    if(f.base==='Rosa'){
      let crema=0,total=0;
      for(const dir of [-1,1])for(let v=.25;v<.68;v+=.025)for(let u=.39;u<.57;u+=.025){
        const i=(Math.round(l.y+b*v)*w+Math.round(l.x+dir*b*u))*4;
        if(pix[i]>140&&pix[i+1]>pix[i]*.74&&pix[i+2]>100)crema++;
        total++;
      }
      if(crema>total*.51)f.base='Marfil';
    }
    f.gorro=color(medir(c.x,c.y-a*.475,a*.26,a*.105),['Negro','Marfil']);
    f.banda=color(medir(c.x,c.y-a*.32,a*.31,a*.055),['Negro'],f.gorro);
    f.bufanda=color(medir(c.x,c.y+a*.39,a*.3,a*.06),['Negro'],f.gorro);
    const acento=medir(c.x-a*.29,c.y-a*.59,a*.18,a*.14);
    f.lacito=c.k===2&&acento.some(([k,n])=>k==='Rojo'&&n>.018*a*a)&&f.gorro!=='Rojo';
    f.regalos=[];
if(c.k===2&&f.banda==='Verde bandera')f.gorro=f.banda;
    if(c.k===1)f.bufanda=color(medir(c.x,c.y+a*.586,a*.33,a*.079),['Negro','Amarillo'],f.banda);
    // Busca listones oblicuos. Las franjas laterales deben compartir color
    // y contrastar con el centro a lo largo de varias filas consecutivas.
    for(const x of [-.43,0,.43]){
      let mejor=null;
      for(let delta=-.17;delta<=.17;delta+=.03)for(let slope=-.6;slope<.61;slope+=.12){
        const xx=x+delta,yy=c.k===1 ? -.43 : -.365;
        const franjas=[-1,0,1].map(dir=>{
          const v=[];
          for(let dy=-.104;dy<=.105;dy+=.036){
            const X=l.x+(xx+dy*slope+dir*.103)*b,Y=l.y+(yy+dy)*b;
            v.push(...medir(X,Y,b*.025,b*.018));
          }
          return voto(v).filter(([k])=>k!=='Negro');
        });
        const opt=franjas.map(arr=>arr[0]?.[0]);
        if(!opt[0]||!opt[1]||opt[0]!==opt[2]||opt[1]===opt[0])continue;
        const fuerza=franjas.reduce((s,v)=>s+v[0][1]/v.reduce((a,k)=>a+k[1],0),0)
          -.9*Math.abs(delta)-.12*Math.abs(slope+x*.55);
        if(!mejor||fuerza>mejor.fuerza)mejor={tela:opt[0],liston:opt[1],fuerza,xx,slope};
      }
      if(mejor&&mejor.fuerza>1.7)f.regalos.push(mejor);
      else{
        const X=l.x+x*b,Y=l.y-.37*b;
        const tela=color(voto([-.11,.11].flatMap(dir=>medir(X+dir*b,Y,b*.056,b*.11))),['Negro']);
        const liston=color(medir(X,Y,b*.055,b*.12),['Negro',tela]);
        f.regalos.push({tela,liston,xx:x,slope:-x*.55});
      }
    }

    if(f.moño==='Estampado'||f.base==='Estampado'||f.regalos.some(g=>g.tela==='Estampado'))return null;
  }
  if(figuras.length===1&&Math.abs(figuras[0].cara.x-w/2)>w*.16)return null;
  return t;
}
// Construcción en dos sistemas de coordenadas: la cara y el lazo.
// Cada pieza guarda un perímetro propio aunque la siguiente la cubra.
function patronesRegalo(t,W,H,suave){
  const piezas=[],negro='Negro',blanco='Blanco',rojo='Rojo',amarillo='Amarillo',carne='Carne';
  const polar=(n,r)=>Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n-Math.PI/2;
    return [50+50*r(i)*Math.cos(a),50+50*r(i)*Math.sin(a)];
  });
  const oval=polar(64,()=>1),caja=[[0,0],[100,0],[100,100],[0,100]];
  const banda=[[0,0],[52,32],[100,0],[96,80],[51,108],[3,80]];
  const lazo=[[0,4],[25,-6],[50,28],[76,-6],[100,3],[100,96],[77,107],[50,74],[23,107],[0,96]];
  const corazon=[[0,27],[13,2],[35,2],[50,15],[65,2],[87,2],[100,27],[93,51],[50,103],[7,51]];
  const estrella=[[0,28],[34,28],[56,-4],[67,35],[100,52],[73,73],[65,119],[39,98],[5,105],[20,63]];
  const hoja=[[0,51],[16,37],[12,10],[38,16],[49,0],[65,16],[90,9],[84,39],[100,51],[72,69],[63,97],[44,79],[8,87],[18,65]];
  const espejo=p=>p.map(([x,y])=>[100-x,y]);
  for(const [n,f] of t.figuras.entries()){
    const c=f.cara,b=f.lazo,reno=c.k===1,duende=c.k===2,pinguino=c.k===0;
    const rotulo=' '+(n+1);
    const dibujar=o=>(nombre,color,cant,x,y,w,h,forma=oval,it=3,nota='')=>{
      const pts=forma.map(([u,v])=>[(o.x+(x+w*(u/100-.5))*o.d/100)*W/t.w,
        (o.y+(y+h*(v/100-.5))*o.d/100)*H/t.h]);
      const p={nombre:nombre+rotulo,color,cant,nota,guias:[],lineas:[],
        capas:[forma===oval?pts:suave(pts,true,it)]};
      piezas.push(p);
      return p;
    };
    const cara=dibujar(c),bolsa=dibujar(b);
    const guiar=(p,...otras)=>p.guias.push(...otras.map(q=>q.capas[0]));
    const par=(p,q)=>p.guias.push(q.capas[0],q.capas[0].map(([x,y])=>[2*c.x*W/t.w-x,y]));
    const pelaje=reno?'Camello':duende?carne:negro;
    const cuerpoColor=duende?'Verde bandera':pelaje;
    const largo=Math.max(46,Math.min(105,100*(b.y-c.y-.24*b.d)/c.d));
    const cuerpo=cara('Cuerpo',cuerpoColor,2,0,24+largo/2,102,largo,
      [[24,0],[76,0],[95,35],[100,99],[0,99],[4,34]]);
    if(pinguino)guiar(cuerpo,cara('Pancita',blanco,1,0,27+largo/2,66,66,
      [[24,0],[83,0],[100,36],[95,95],[0,93],[8,50]]));
    if(reno){
      const cuerno=[[20,97],[19,63],[-3,37],[9,26],[30,44],[30,0],[53,1],[53,42],[75,11],[94,20],[78,54],[98,50],[100,70],[61,84],[54,100]];
      cara('Cuerno','Café',4,-59,-44,61,78,cuerno,2,'Dos en espejo');
      const oreja=cara('Oreja','Camello',4,-59,5,37,37,[[5,48],[29,9],[54,-10],[92,46],[78,105],[27,100]]);
      guiar(oreja,cara('Interior oreja','Rosa',2,-59,5,34,17));
    }
    const perfil=[[2,49],[9,13],[32,-2],[69,-2],[95,18],[98,56],[105,71],[89,93],[52,105],[13,96],[-4,74]];
    const cabeza=cara(duende?'Cara':'Cabeza',pelaje,1,0,0,102,pinguino?72:97,duende?oval:perfil);
    let rostro=cabeza;
    if(pinguino){
      rostro=cara('Cara',blanco,1,0,21,91,91,[[-3,42],[9,25],[13,1],[36,0],[50,21],[64,0],[87,1],[91,25],[103,42],[96,52],[50,67],[4,52]]);
      guiar(cabeza,rostro);
      const pico=cara('Pico superior','Amarillo girasol',1,0,10,25,11,[[0,75],[18,9],[50,-5],[83,10],[100,75],[50,111]]);
      const inferior=cara('Pico inferior','Amarillo girasol',1,0,15,20,9,[[0,0],[50,31],[100,0],[73,91],[50,105],[22,85]]);
      guiar(rostro,pico,inferior);
    }else if(reno){
      const trompa=cara('Trompa',carne,1,0,25,71,45);
      guiar(cabeza,trompa);
      par(trompa,cara('Fosa nasal','Café',2,-20,17,7,9));
      cara('Copete',carne,2,0,-26,24,20,[[0,90],[0,21],[55,0],[97,31],[100,92],[62,49],[56,100],[36,58]],2);
    }else{
      if(!f.lacito)cara('Oreja',carne,4,-55,9,39,29,[[0,0],[41,4],[100,62],[88,99],[36,77]],2);
      cara('Cabello','Camello',f.lacito?2:1,0,-16,f.lacito?146:102,f.lacito?112:48,
        f.lacito?[[0,88],[8,74],[10,15],[35,-1],[68,-1],[91,13],[93,76],[100,88],[86,103],[67,95],[50,82],[28,97],[10,99]]:
        [[1,97],[5,18],[29,0],[75,0],[100,26],[97,97],[79,42],[71,76],[60,42],[32,72],[46,38],[17,71]],2);
      guiar(cabeza,cara('Nariz',carne,1,0,12,14,10));
      cara('Cuello','Verde bandera',1,0,42,76,26,banda);
    }
    const separacion=reno?16:duende?22:18;
    const ojo=cara('Ojo',blanco,2,-separacion,0,19,21);
    const iris=cara('Iris',duende?negro:'Azul',2,-separacion,0,15,17);
    par(rostro,ojo);guiar(ojo,iris);
    const centro=duende?iris:cara('Pupila',negro,2,-separacion,0,12,14);
    if(!duende)guiar(iris,centro);
    guiar(centro,cara('Brillo',blanco,2,2-separacion,-3,4,4));
    par(rostro,cara('Ceja',negro,2,-separacion,-14,10,4,[[0,100],[16,8],[63,-6],[100,79],[47,46]],2));
    const gorro=cara('Gorro',f.gorro,1,0,-46,duende?137:103,duende?66:41,
      [[0,100],[6,40],[34,0],[67,-1],[95,40],[100,100],[74,76],[33,68]],3);
    const orilla=cara('Orilla gorro',duende?f.gorro:f.banda,1,0,-33,108,30,
      [[0,64],[21,6],[49,-5],[83,12],[100,66],[99,100],[69,49],[32,49],[0,100]]);
    if(duende){
      guiar(gorro,cara('Adorno gorro',amarillo,1,0,-48,92,15,[[0,100],[22,8],[55,0],[81,17],[100,100],[62,41],[24,47]]));
      if(!f.lacito)cara('Estrella',amarillo,1,-12,-58,32,32,estrella,0);
    }
    if(!duende||!f.lacito)cara('Borla',duende?amarillo:'Marfil',2,duende?-59:0,duende?-19:-67,23,23);
    if(f.lacito||pinguino&&f.gorro==='Rosa'){
      const mo=cara('Moño gorro',f.lacito?rojo:'Rosa',2,-29,-51,52,26,lazo);
      guiar(mo,cara('Centro gorro',f.lacito?rojo:'Rosa',2,-29,-51,12,13));
    }
    if(!duende){
      const y=reno?49:36;
      cara('Bufanda',f.bufanda,2,0,y,91,21,banda);
      cara('Caída bufanda',f.bufanda,2,-24,y+24,19,53,[[26,0],[100,0],[68,97],[0,100]],1,'Flecos en el extremo');
    }
    if(reno){
      const pata=cara('Patita',pelaje,4,-49,75,37,32);
      guiar(pata,cara('Pezuña','Café',2,-49,81,31,15,[[0,14],[37,0],[50,38],[62,0],[100,10],[90,100],[6,100]],2));
    }else if(duende){
      cara('Brazo',cuerpoColor,4,-52,52,26,54,[[0,95],[0,40],[36,0],[100,0],[75,54],[66,100]]);
      cara('Mano',carne,2,-57,73,26,22,[[0,17],[60,-5],[105,26],[81,40],[103,61],[77,72],[85,94],[9,99]],2);
    }else cara('Aleta',negro,4,-45,48,26,42,[[0,90],[3,23],[44,0],[100,0],[78,59],[48,103]]);
    for(const [j,g] of f.regalos.entries()){
      const pos=g.xx*100,y=-39;
      const regalo=dibujar({x:b.x+pos*b.d/100,y:b.y+y*b.d/100,d:b.d});
      const nombre='Regalo '+(j+1),pieza=regalo(nombre,g.tela,2,0,0,42,42,[[0,1],[100,0],[94,99],[4,97]],0);
      guiar(pieza,regalo('Listón '+(j+1),g.liston,1,0,0,8,43,caja,0));
      const m=regalo('Moño '+(j+1),g.liston,2,0,-26,31,15,lazo);
      guiar(m,regalo('Nudo '+(j+1),g.liston,1,0,-26,7,7));
    }
    const alto=114;
    const base=bolsa('Base',f.base,2,0,alto/2-11,151,151,
      [[0,-2],[23,7],[50,10],[77,7],[100,-2],[91,63],[89,68],[72,76],[28,76],[11,68]],1);
    const cinta=bolsa('Cinta vertical',f.moño,1,0,alto/2-25,14,alto-10,[[0,0],[79,0],[100,100],[0,100]],0);
    const m=bolsa('Moño grande',f.moño,2,0,28,104,104,[[0,0],[24,-3],[50,18],[76,-3],[100,0],[100,42],[77,46],[50,26],[23,46],[0,42]],3,'Abrir las ranuras del frente');
    const centroMoño=bolsa('Centro moño',f.centro,2,0,0,21,21,f.centro==='Rosa'?corazon:caja,f.centro==='Rosa'?3:2);
    guiar(m,centroMoño);guiar(base,cinta,m);
    for(const signo of [-1,1]){
      const corte=[[12,12],[17,46],[39,69],[48,7],[34,16],[12,12]];
      const cola=bolsa('Lazo '+(signo<0?'izq.':'der.'),f.moño,2,signo*22,34,35,64,
        signo<0?[[56,0],[100,11],[54,100],[35,75],[0,86]]:espejo([[56,0],[100,11],[54,100],[35,75],[0,86]]),0);
      guiar(base,cola);
      m.lineas.push(corte.map(([x,y])=>[(b.x+signo*x*.008*b.d)*W/t.w,(b.y+(y-34)*.002*b.d)*H/t.h]));
    }
    if(f.base==='Rosa'||duende&&f.lacito){
      bolsa('Flor','Rosa brisa',6,-51,34,18,18,polar(40,i=>.77+.23*Math.cos(i*Math.PI/4)),2);
      bolsa('Centro flor',amarillo,6,-51,34,6,6);
      bolsa('Hoja','Verde bandera',8,-46,45,9,14);
    }else if(duende){
      bolsa('Hoja','Verde bandera',6,-53,37,24,24,hoja,1);
      bolsa('Cereza',rojo,6,-43,43,11,11);
    }else if(pinguino)base.nota='Bordar copos';
    else bolsa('Lunar',f.base==='Marfil'?rojo:'Marfil',12,-48,34,6,6);
  }
  return piezas;
}
