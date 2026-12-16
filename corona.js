// Registro por ojos, cara, moño, vela y fondo de la corona. Sin leer metadatos.
function localizarGalleta(im){
  const c=document.createElement('canvas'),s=320/Math.max(im.naturalWidth,im.naturalHeight);
  const w=c.width=Math.max(1,Math.round(im.naturalWidth*s)),h=c.height=Math.max(1,Math.round(im.naturalHeight*s));
  const ctx=c.getContext('2d');ctx.drawImage(im,0,0,w,h);
  const d=ctx.getImageData(0,0,w,h).data,m=new Uint8Array(w*h);
  let azules=0;
  for(let i=0;i<m.length;i++){
    const [r,g,b]=[d[4*i],d[4*i+1],d[4*i+2]];
    if(b>85&&b>r*1.38&&b>g*1.14){m[i]=1;azules++}
    else if(r>150&&g>112&&b>75&&r>b+19&&g>.69*r&&b>.48*r)m[i]=2;
    else if(r>155&&g>119&&b<.69*g)m[i]=3;
    else if(r>55&&r>1.65*g&&r>1.45*b)m[i]=4;
  }
  if(azules<12)return null;
  const grupos=[
    [1,[[199,370],[203,383],[226,389],[310,399],[316,386],[291,400]]],
    [2,[[254,205],[248,301],[275,307],[153,365],[156,394],[215,422],[286,434],[350,348],[264,373],[192,462]]],
    [3,[[369,328],[385,315],[396,339],[409,319],[412,345]]],
    [4,[[135,296],[184,262],[168,297],[202,283],[126,320]]],
    [4,[[92,371],[68,397],[124,218],[272,150],[329,166],[433,271],[427,382],[201,484],[301,485]]]
  ];
  let mejor=null,max=0;
  for(let D=Math.min(w,h)*1.04;D>=Math.min(w,h)*.38;D*=.966){
    const paso=Math.max(1,Math.round(D*.009));
    for(let y=0;y<h;y+=paso)for(let x=0;x<w;x+=paso){
      if(m[y*w+x]!==1)continue;
      for(const a of [0,-.055,.055,-.11,.11]){
        const u=Math.cos(a)*D/465,v=Math.sin(a)*D/465;
        const X=x-u*201+v*376,Y=y-v*201-u*376;
        const hit=([i,j],k)=>{
          const l=Math.round(X+u*i-v*j),t=Math.round(Y+v*i+u*j);
          return l>=0&&l<w&&t>=0&&t<h&&m[t*w+l]===k;
        };
        if(!hit([312,396],1))continue;
        let score=0;
        for(const [k,pts] of grupos){
          let n=0;for(const p of pts)if(hit(p,k))n++;
          if(n<pts.length*.54){score=0;break}
          score+=n/pts.length;
        }
        if(score>max){max=score;mejor={X,Y,u,v,w,h}}
      }
    }
  }
  return max>=3.96?mejor:null;
}

// Cada patrón se traza entero, incluso debajo de las aplicaciones superiores.
// Coordenadas de trabajo en el marco de la referencia, con guías aparte.
function coronaGalleta(reg,W,H,suave){
  const {X,Y,u,v,w,h}=reg, piezas=[];
  const map=arr=>arr.map(([x,y])=>[(X+u*x-v*y)*W/w,(Y+v*x+u*y)*H/h]);
  const curva=(...a)=>suave(a,true,3),linea=(...a)=>suave(a,false,3);
  const oval=(x,y,a,b,t=0)=>Array.from({length:112},(_,i)=>{
    const A=i*Math.PI/56,l=a*Math.cos(A),r=b*Math.sin(A);
    return [x+l*Math.cos(t)-r*Math.sin(t),y+l*Math.sin(t)+r*Math.cos(t)];
  });
  function pieza(nombre,color,cant,q,guias=[],lineas=[],huecos=[],nota=''){
    piezas.push({nombre,color,cant,capas:[q,...huecos].map(map),guias:guias.map(map),lineas:lineas.map(map),nota});
  }
  const rojo='Rojo',pan='Camello',bl='Blanco';
  const borde=Array.from({length:320},(_,j)=>{
    const a=j*Math.PI/160,r=1+.037*Math.cos(10*a+Math.PI);
    return [254+211*r*Math.cos(a),337+213*r*Math.sin(a)];
  });
  const cabeza=oval(255,327,151,149),buf=curva([139,421],[205,460],[302,458],[355,424],[337,501],[253,524],[158,501]);
  pieza('Corona','Vino',2,borde,[cabeza]);
  pieza('Cuerpo',pan,2,curva([116,462],[195,431],[324,430],[402,500],[340,548],[192,536],[106,499]));
  pieza('Brazo izq.',pan,2,curva([87,461],[135,427],[204,510],[142,517],[118,540]));
  pieza('Brazo der.',pan,2,curva([404,462],[362,446],[304,505],[361,537],[390,505]));
  pieza('Bufanda',rojo,2,buf,[],[180,205,233,263,290,316].map(x=>linea([x,470],[x+6,482],[x,494])));
  const nariz=oval(253,409,9,6,.24),boca=curva([238,430],[251,440],[265,430],[255,450],[246,450]);
  const ojos=[[[171,393],[177,351],[208,350],[232,333],[239,369],[233,398],[199,389]],
    [[273,409],[292,353],[307,353],[325,375],[346,377],[338,420],[313,409]]];
  const blancos=ojos.map(q=>curva(...q));
  const glaseado=linea([109,334],[169,318],[225,280],[284,235],[333,304],[392,342]);
  const bordado=[linea([236,424],[246,441],[267,432],[270,424]),linea([308,302],[309,315],[322,319],[318,333],[343,354]),linea([183,318],[212,307],[237,290])];
  for(const [x,y,k] of [[222,344,1],[307,357,-1]])for(let j=0;j<3;j++)
    bordado.push(linea([x+j*k*4,y],[x+(j*6-4)*k,y-7],[x+(j*8-5)*k,y-20]));
  pieza('Cabeza',pan,2,cabeza,[...blancos,nariz,boca],[glaseado,...bordado]);
  pieza('Glaseado',bl,1,curva(...glaseado.map(([x,y])=>[x,y-5]),...glaseado.slice().reverse().map(([x,y])=>[x,y+5])));
  for(let j=0;j<2;j++){
    const lado=j?' der.':' izq.',x=j?301:222,y=j?375:365;
    const pup=oval(x,y,13,20,j?.54:-.2);
    const iris=j?curva([274,409],[293,353],[308,353],[326,374],[321,414],[296,408]):
      curva([192,390],[190,356],[227,337],[240,359],[233,398]);
    const brillos=[oval(x,y-9,4,4),oval(x+5,y,2,2),oval(x+4,y+8,2,2),oval(x-7,y+5,2,6,j?.6:-.15)];
    pieza('Ojo'+lado,bl,1,blancos[j],[iris]);
    pieza('Iris'+lado,'Azul eléctrico',1,iris,[pup]);
    pieza('Pupila'+lado,'Negro',1,pup,brillos);
    if(!j)brillos.forEach((q,i)=>pieza('Brillo '+(i+1),bl,2,q));
  }
  pieza('Nariz',rojo,2,nariz);
  pieza('Boca',rojo,1,boca);
  pieza('Lengua','Rosa',1,oval(251,446,6,3));
  const nudo=oval(165,297,21,23,-.45);
  pieza('Moño',rojo,2,curva([167,279],[181,222],[211,237],[241,306],[184,300],[151,358],[83,327],[92,258],[128,268]),[nudo],
    [linea([106,292],[124,284],[148,300]),linea([180,287],[189,260],[204,257])]);
  pieza('Nudo',rojo,2,nudo);
  pieza('Vela',bl,2,curva([379,362],[412,361],[408,456],[378,456]),[],[380,395,410,425].map(y=>linea([381,y],[391,y+9],[406,y+9])));
  const llama=curva([389,295],[390,306],[414,345],[390,369],[365,344],[387,306]);
  pieza('Resplandor','Amarillo pálido',2,oval(391,331,36,37),[llama]);
  pieza('Flama','Amarillo',1,llama);
  pieza('Luz','Amarillo pálido',1,curva([389,317],[401,349],[390,366],[379,350]));
  for(const [x,y,t,l] of [[109,455,-.8,'izq.'],[390,472,-.14,'der.']]){
    const g=linea([-3,-45],[-7,-27],[4,-12],[-2,13],[6,33],[4,45]).map(([a,b])=>[x+a*Math.cos(t)-b*Math.sin(t),y+b*Math.cos(t)+a*Math.sin(t)]);
    pieza('Manita '+l,pan,2,oval(x,y,41,51,t),[],[g]);
  }
  // Un patrón por letra distinta. Las repetidas llevan la cantidad acumulada.
  const letras={
    F:[[0,0],[35,0],[35,12],[12,12],[12,24],[31,24],[31,36],[12,36],[12,60],[0,60]],
    e:[[36,30],[10,32],[14,44],[32,37],[37,46],[21,55],[1,49],[-1,15],[14,1],[36,4]],
    l:[[0,0],[13,0],[13,58],[0,58]],
    i:[[0,0],[13,0],[13,42],[0,42]],
    z:[[0,0],[39,0],[39,10],[15,33],[39,33],[39,46],[0,46],[0,34],[22,12],[0,12]],
    N:[[0,0],[13,0],[27,37],[27,0],[39,0],[39,60],[26,60],[12,24],[12,60],[0,60]],
    a:[[29,5],[40,0],[39,49],[28,50],[26,43],[14,53],[-1,44],[0,12],[14,0]],
    v:[[0,0],[13,0],[21,33],[28,0],[40,0],[28,50],[13,50]],
    d:[[27,0],[39,0],[39,61],[27,61],[26,55],[12,64],[0,54],[0,25],[14,14],[27,19]]
  };
  for(const [j,[ch,q]] of Object.entries(letras).entries()){
    const a=3.25+j*.32,rot=p=>p.map(([x,y])=>[257+(213-y)*Math.cos(a)-(x-17)*Math.sin(a),342+(213-y)*Math.sin(a)+(x-17)*Math.cos(a)]);
    const huecos=ch==='e'?[oval(18,18,6,6)]:ch==='a'?[oval(18,25,7,13)]:ch==='d'?[oval(18,38,7,12)]:[];
    pieza('Letra '+ch,rojo,'iad'.includes(ch)?4:2,rot(suave(q,true,2)),[],[],huecos.map(rot));
  }
  return piezas;
}
