/* Motor por dibujo, como en el taller (Procreate):
   1. La figura se redibuja a línea: contorno negro, fondo blanco.
   2. Cada espacio cerrado del dibujo es un pedazo. La IA sólo dice qué pedazos forman cada pieza, su nombre y color.
      Una pieza que no tiene pedazos en el dibujo no existe, así que no sale.
   3. Cada pieza se completa por debajo de lo que la tapa y se calca con lo que lleva encima.
   4. El molde se acomoda después (igual que antes). */
const _G=Motor.prototype;
class Dibujo{
  constructor({linea,foto,pedir,imagen,aviso,colores,nombre,ejemplos,correcciones,tapado}){this.imagen=imagen||null;this.tapado=tapado||'';
    const w=linea.naturalWidth||linea.width,h=linea.naturalHeight||linea.height,k=1400/Math.max(w,h);
    this.W=Math.round(w*k);this.H=Math.round(h*k);Object.assign(this,{foto,pedir,aviso,colores,nombre,ejemplos,correcciones});this.log=[];this.dudas=[];
    const c=document.createElement('canvas');c.width=this.W;c.height=this.H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,this.W,this.H);g.imageSmoothingQuality='high';g.drawImage(linea,0,0,this.W,this.H);this.lienzoLinea=c;this.px=g.getImageData(0,0,this.W,this.H).data}
  anota(t){this.log.push(t);console.log('[dibujo] '+t)}
  async ia(prompt,blobs,valida){let e;for(let i=0;i<3;i++){try{const r=await this.pedir(prompt+(i&&e&&e.code==='invalid_json'?'\nOJO: tu respuesta anterior no era JSON válido o venía incompleta. Responde sólo el JSON.':''),blobs);if(valida&&!valida(r))throw{code:'invalid_json'};return r}
    catch(x){e=x;if(!['invalid_json','rate_limited','network','openai','upstream_error','empty_completion'].includes(x&&x.code))throw x;this.anota('reintento IA: '+(x.code||x));if(i<2)await new Promise(r=>setTimeout(r,x.code==='rate_limited'?25000:x.code==='invalid_json'?0:4000))}}throw e}

  /* 1. pedazos: lo blanco encerrado por líneas */
  pedazos(){const {W,H,px}=this,N=W*H,lum=new Uint8Array(N);for(let i=0;i<N;i++)lum[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)|0;
    // umbral: a medio camino entre el blanco del fondo y el negro de la línea
    const hist=new Uint32Array(256);for(const v of lum)hist[v]++;let osc=0,n=0;for(let v=0;v<256;v++){n+=hist[v];if(n>N*.04){osc=v;break}}const t=Math.max(90,Math.min(200,(osc+235)/2));
    let L=new Uint8Array(N);for(let i=0;i<N;i++)L[i]=lum[i]<t?1:0;
    // grosor de la línea: sirve para cerrar huequitos y para repartir la línea entre los dos lados
    const cr=new Uint32Array(64);for(let y=0;y<H;y+=2){let r=0;for(let x=0;x<W;x++){if(L[y*W+x])r++;else if(r){cr[Math.min(63,r)]++;r=0}}}for(let x=0;x<W;x+=2){let r=0;for(let y=0;y<H;y++){if(L[y*W+x])r++;else if(r){cr[Math.min(63,r)]++;r=0}}}
    {let t=0,a=0;for(const v of cr)t+=v;let m=2;for(let i=0;i<64;i++){a+=cr[i];if(a>=t*.4){m=i;break}}this.grosor=Math.max(1.5,Math.min(9,m))}
    const g=Math.max(1,Math.round(this.grosor*.45)),D=new Uint8Array(N);// línea engordada: cierra cortes chicos del trazo
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(L[y*W+x])for(let j=-g;j<=g;j++){const Y=y+j;if(Y<0||Y>=H)continue;for(let k=-g;k<=g;k++){const X=x+k;if(X>=0&&X<W&&j*j+k*k<=g*g+1)D[Y*W+X]=1}}
    const lab=new Int32Array(N).fill(-1),tam=[];let id=0;const pila=new Int32Array(N);
    for(let s=0;s<N;s++){if(D[s]||lab[s]>=0)continue;let p=0,n=0,borde=false;pila[p++]=s;lab[s]=id;while(p){const i=pila[--p],x=i%W,y=(i/W)|0;n++;if(!x||!y||x===W-1||y===H-1)borde=true;
        if(x&&!D[i-1]&&lab[i-1]<0){lab[i-1]=id;pila[p++]=i-1}if(x<W-1&&!D[i+1]&&lab[i+1]<0){lab[i+1]=id;pila[p++]=i+1}if(y&&!D[i-W]&&lab[i-W]<0){lab[i-W]=id;pila[p++]=i-W}if(y<H-1&&!D[i+W]&&lab[i+W]<0){lab[i+W]=id;pila[p++]=i+W}}
      tam.push({n,borde});id++}
    // figuritas cerradas chicas (brillo, pupila) que la línea engordada tapó: se sacan con la línea sin engordar
    {const lab2=new Int32Array(N).fill(-1);let p=0;for(let s=0;s<N;s++){if(L[s]||lab2[s]>=0)continue;let q=0,n=0,toca=false;const px=[];pila[q++]=s;lab2[s]=s;while(q){const i=pila[--q],x=i%W;n++;px.push(i);if(lab[i]>=0)toca=true;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||L[j]||lab2[j]>=0)continue;lab2[j]=s;pila[q++]=j}}
        if(!toca&&n>=6){for(const i of px)lab[i]=id;tam.push({n,borde:false});id++}}}
    // rellenos negros (pupila o pestaña pintada de negro): manchas de línea mucho más gruesas que la línea
    {const Dl=Masc.dist(L.map(v=>v?0:1),W,H),gr=this.grosor;const marca=new Uint8Array(N);for(let i=0;i<N;i++)if(L[i]&&Dl[i]>gr*.85)marca[i]=1;
      for(let s=0;s<N;s++){if(!marca[s])continue;let q=0;const px=[];pila[q++]=s;marca[s]=0;while(q){const i=pila[--q],x=i%W;px.push(i);for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||!L[j])continue;if(marca[j]||(Dl[j]>gr*.6&&lab[j]<0&&!px.includes(j)&&px.length<20000)){marca[j]=0;lab[j]=-3;pila[q++]=j}}}
        if(px.length>gr*gr*2){for(const i of px)lab[i]=id;tam.push({n:px.length,borde:false,negro:true});id++}else for(const i of px)if(lab[i]===-3)lab[i]=-1}
      for(let i=0;i<N;i++)if(lab[i]===-3)lab[i]=-1}
    // fondo: lo que toca la orilla de la imagen; migajas: espacios tan chicos que son la línea misma
    const fondo=new Set(),mig=Math.max(8,this.grosor*this.grosor*.6);tam.forEach((q,i)=>{if(q.borde)fondo.add(i)});
    // la línea de afuera a veces trae un cortecito y el fondo se mete a la figura (la orilla de la esfera se iría con el fondo).
    // El fondo de verdad es lo que se alcanza desde la orilla de la imagen sin pasar por un hueco chico de la línea.
    {const rr=Math.max(5,Math.round(this.grosor*(this.cierre||1.6))),Dd=Masc.dist(L,W,H),lejos=new Uint8Array(N);let p=0;
      for(let i=0;i<N;i++){const x=i%W,y=(i/W)|0;if((!x||!y||x===W-1||y===H-1)&&Dd[i]>rr){lejos[i]=1;pila[p++]=i}}
      while(p){const i=pila[--p],x=i%W;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||lejos[j]||Dd[j]<=rr)continue;lejos[j]=1;pila[p++]=j}}
      const Do=Masc.dist(lejos,W,H),ad=new Uint8Array(N);let k=0;for(let i=0;i<N;i++)if(lab[i]>=0&&fondo.has(lab[i])&&Do[i]>rr+1.5){ad[i]=1;k++}
      if(k>N*.0005&&k<N*.5){const vis=new Uint8Array(N);for(let s=0;s<N;s++){if(!ad[s]||vis[s])continue;let q=0;const px=[];pila[q++]=s;vis[s]=1;while(q){const i=pila[--q],x=i%W;px.push(i);for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||!ad[j]||vis[j])continue;vis[j]=1;pila[q++]=j}}
          if(px.length>N*.0008){for(const i of px)lab[i]=id;tam.push({n:px.length,borde:false,fuga:true});id++}}
        this.fugas=tam.filter(q=>q.fuga).length;if(this.fugas)this.anota(`la línea de afuera tenía ${this.fugas} hueco(s): lo de adentro ya no es fondo`)}}
    for(let i=0;i<N;i++){const l=lab[i];if(l>=0&&!fondo.has(l)&&tam[l].n<mig)lab[i]=-1}
    // la línea se reparte entre los pedazos que separa, para que se toquen sin hueco
    let fr=[];for(let i=0;i<N;i++)if(lab[i]>=0)fr.push(i);for(let k=0;k<Math.ceil(this.grosor)+3&&fr.length;k++){const sig=[];for(const i of fr){const l=lab[i],x=i%W;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||lab[j]!==-1)continue;lab[j]=l;sig.push(j)}}fr=sig}
    this.lab=lab;this.fondo=fondo;const caja=new Map();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const l=lab[y*W+x];if(l<0||fondo.has(l))continue;const c=caja.get(l);if(!c)caja.set(l,[x,y,x,y]);else{if(x<c[0])c[0]=x;if(x>c[2])c[2]=x;if(y>c[3])c[3]=y}}
    const R=[];for(const [l,c] of caja){const m=Masc.vacia(c[0],c[1],c[2]-c[0]+1,c[3]-c[1]+1);for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(lab[(y+m.y)*W+x+m.x]===l)m.F[y*m.w+x]=1;Masc.cuenta(m);m.l=l;R.push(m)}
    R.sort((a,b)=>a.y-b.y||a.x-b.x);R.forEach((m,i)=>{m.num=i+1});this.R=R;const porL=new Map(R.map(m=>[m.l,m]));this.porL=porL;
    this.anota(`${R.length} pedazos, línea de ${this.grosor.toFixed(1)} px`);return R}
  centro(m){const b=Masc.pinta(Masc.vacia(m.x-1,m.y-1,m.w+2,m.h+2),m);for(let i=0;i<b.F.length;i++)b.F[i]^=1;const D=Masc.dist(b.F,b.w,b.h);let j=0;for(let i=1;i<D.length;i++)if(D[i]>D[j])j=i;return[b.x+j%b.w+.5,b.y+((j/b.w)|0)+.5,D[j]]}

  /* hojas para la IA: el dibujo con cada pedazo numerado; si son muchos, también por partes y de cerca */
  async hojas(lista){const {W,H}=this,vs=lista.length>140?[0,.33,.66].flatMap(y=>[0,.33,.66].map(x=>[x,y,.36,.36])):lista.length>45?[[0,0,.55,.55],[.45,0,.55,.55],[0,.45,.55,.55],[.45,.45,.55,.55]]:[];const out=[];
    for(const [x,y,w,h] of [[0,0,1,1],...vs]){const X=x*W,Y=y*H,ww=w*W,hh=h*H,k=1300/Math.max(ww,hh),c=document.createElement('canvas');c.width=Math.round(ww*k);c.height=Math.round(hh*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.translate(-X,-Y);g.drawImage(this.lienzoLinea,0,0);
      const full=w===1;for(const m of lista){if(!m.c)m.c=this.centro(m);const [cx,cy,r]=m.c;if(cx<X||cy<Y||cx>X+ww||cy>Y+hh)continue;const tam=Math.max(9,Math.min(16,r*k*1.2))/k;if(full&&lista.length>45&&r*k<9)continue;
        g.fillStyle=`hsla(${(m.num*137)%360},90%,60%,.22)`;g.fillRect(m.x,m.y,0,0);const t=String(m.num);g.font=`800 ${tam}px sans-serif`;g.textAlign='center';g.textBaseline='middle';const tw=g.measureText(t).width+tam*.3;g.fillStyle='rgba(255,255,255,.9)';g.fillRect(cx-tw/2,cy-tam*.6,tw,tam*1.2);g.fillStyle='#c4006a';g.fillText(t,cx,cy+tam*.05)}
      out.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.9)))}return out}
  async fotoBlob(){if(!this.foto)return null;const im=this.foto,k=1300/Math.max(im.naturalWidth,im.naturalHeight),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.88))}

  /* 2. la IA junta pedazos en piezas */
  async nombra(){const R=this.R,foto=await this.fotoBlob(),colores=this.colores.join(', ');
    const pre=`Trabajas en el taller "Moldes y Diseños Gaby's": figuras de fieltro que se arman encimando piezas. Vamos a sacar el molde como lo hace Gaby en Procreate: con el dibujo a línea de la figura separamos pieza por pieza.${this.nombre?` El modelo se llama "${this.nombre}".`:''}
${foto?'Imagen 1: la foto de la figura terminada (para saber colores y qué va encima de qué). Imagen 2: e':'Imagen 1: e'}l dibujo a línea con cada espacio cerrado (pedazo) marcado con su NÚMERO. ${foto?'Las demás':'Las siguientes'}: el mismo dibujo por partes y de cerca, para leer los números chicos.`;
    const r=await this.ia(`${pre}
Junta los pedazos en PIEZAS DE FIELTRO, de ATRÁS hacia ADELANTE (primero bases, al final lo que va hasta encima).
REGLAS
1. Cada número va en UNA sola pieza, o en "bordados", o en "fondo". No dejes números sin poner.
2. Una pieza puede llevar varios pedazos cuando la línea que los separa es sólo dibujo, costura o estampado (pétalos de una flor de un solo color, cuadritos de una canasta, rayas de una tela). Si al armar son fieltros distintos encimados, son piezas distintas.
3. Ojos por capas: el blanco, el iris, la pupila y cada brillo son piezas aparte, igual que pestañas, boca, nariz y cachetes si son de fieltro.
4. Lo que se borda o pinta (cejas, costuras, rayitas) va en "bordados" con su número.
5. NO inventes piezas: cada pieza necesita al menos un número del dibujo.
6. Piezas iguales o en espejo (dos ojos, dos hojas iguales): cada una en su renglón; en la repetida pon "igual_a" con el id de la primera.
CAMPOS: id (1,2,3… de atrás hacia adelante), figura (a qué figura pertenece, corto), nombre (corto, como Gaby: "Cara", "Cabello", "Int. de ojo", "Hoja"), color (uno de: ${colores}), cantidad (2 si lleva frente y respaldo para rellenar; si no 1), nota ("rellenar", "bordar" o ""), pedazos (números), tapada (true si otra pieza le tapa una parte), igual_a (id o 0).
${this.ejemplos?`Así ha nombrado Gaby en moldes anteriores:\n${this.ejemplos}\n`:''}${this.correcciones?`Correcciones de Gaby: ${this.correcciones}\n`:''}Responde SOLO JSON: {"piezas":[{"id":1,"figura":"Muñeca","nombre":"Cara","color":"Carne","cantidad":1,"nota":"","pedazos":[14,15],"tapada":true,"igual_a":0}],"bordados":[{"nombre":"Cejas","pedazos":[40]}],"fondo":[]}`,
      [...(foto?[foto]:[]),...await this.hojas(R)],r=>r&&Array.isArray(r.piezas)&&r.piezas.length>0);
    const porNum=new Map(R.map(m=>[m.num,m])),usado=new Map(),P=[],porId=new Map(),sinNum=[];
    const toma=(l,p)=>[...new Set((Array.isArray(l)?l:[]).map(Number))].filter(n=>porNum.has(n)&&!usado.has(n)).map(n=>{usado.set(n,p);return porNum.get(n)});
    for(const o of r.piezas){if(!o||!o.nombre)continue;const p=this.nueva(o);p.ped=toma(o.pedazos||o.recortes,p);porId.set(+o.id,p);if(!p.ped.length){sinNum.push(p);continue}P.push(p)}
    r.piezas.forEach(o=>{const p=porId.get(+o.id);if(p)p.igual=porId.get(+o.igual_a)||null});
    this.bord=[];for(const b of r.bordados||[])for(const m of toma(b&&b.pedazos,'bordado'))this.bord.push(m);for(const m of toma(r.fondo,'fondo'))this.fondo.add(m.l);
    this.P=P;
    // lo que no quedó en ninguna pieza se vuelve a preguntar, una vez
    let solos=R.filter(m=>!usado.has(m.num));if(solos.length||sinNum.length){this.aviso&&this.aviso(`Revisando ${solos.length} pedazos sin pieza…`);try{const q=await this.ia(`${pre}
Ya tenemos estas piezas, de atrás hacia adelante:
${P.map((p,i)=>`${i+1}. ${p.nombre}${p.figura?' ('+p.figura+')':''} ${p.color}`).join('\n')}
${solos.length?`Estos números del dibujo quedaron sin pieza: ${solos.map(m=>m.num).join(', ')}.`:''}${sinNum.length?`\nEstas piezas que nombraste se quedaron sin ningún número: ${sinNum.map(p=>p.nombre+(p.figura?' ('+p.figura+')':'')).join(', ')}. Para cada una di sus números en "faltan" (aunque ya los hayas puesto en otra pieza), o "no_existe": true si no está en el dibujo.`:''}
Para cada uno di: "de": número de la lista si es parte de esa pieza; "nueva": si es una pieza que falta (con nombre, color, cantidad, tapada y "despues_de": número de la lista de la pieza que queda justo debajo); "bordado"; o "fondo".
Responde SOLO JSON: {"faltan":[{"nombre":"Cara","pedazos":[12]}],"pedazos":[{"n":12,"es":"de","de":3},{"n":30,"es":"nueva","nombre":"Hoja","color":"Verde bandera","cantidad":1,"tapada":false,"despues_de":4},{"n":31,"es":"fondo"}]}`,[...(foto?[foto]:[]),...await this.hojas(R)],r=>r&&(Array.isArray(r.pedazos)||Array.isArray(r.faltan)));
      for(const o of q.faltan||[]){const p=sinNum.find(z=>o&&z.nombre.toLowerCase()===String(o.nombre||'').toLowerCase()&&!z.ped.length);if(!p||o.no_existe)continue;for(const n of [...new Set((o.pedazos||[]).map(Number))]){const m=porNum.get(n);if(!m)continue;const de=usado.get(n);if(de&&typeof de==='object'){de.ped=de.ped.filter(z=>z!==m);if(!de.ped.length)P.splice(P.indexOf(de),1)}p.ped.push(m);usado.set(n,p)}if(p.ped.length){const t=porId.get([...porId].find(([k,v])=>v===p)[0]-1);P.splice(t&&P.includes(t)?P.indexOf(t)+1:P.length,0,p);this.anota('se encontró: '+p.nombre)}}
      const nuevas=new Map();for(const o of q.pedazos||[]){const m=porNum.get(+o.n);if(!m||usado.has(m.num))continue;
        if(o.es==='de'&&P[+o.de-1]){usado.set(m.num,this.agrega(P[+o.de-1],m))}else if(o.es==='fondo'){this.fondo.add(m.l);usado.set(m.num,'fondo')}else if(o.es==='bordado'){this.bord.push(m);usado.set(m.num,'bordado')}
        else if(o.es==='nueva'&&o.nombre){const k=(o.nombre+'|'+o.color+'|'+o.despues_de).toLowerCase();let l=nuevas.get(k)||nuevas.set(k,[]).get(k),p=l.find(q=>this.orillaDe(q)||q.ped.some(z=>Masc.cruce(Masc.engorda(z,this.grosor*2+2),m)>0));if(!p){p=this.nueva(o);p.ped=[];p.tras=P[+o.despues_de-1]||null;p.igual=l[0]||null;l.push(p)}p.ped.push(m);usado.set(m.num,p)}}
      for(const p of [...nuevas.values()].flat()){const i=p.tras?P.indexOf(p.tras)+1:this.sitio(p);P.splice(i,0,p);this.anota('faltaba: '+p.nombre)}}catch(e){if(e&&['cancelled','bad_key','no_ai','not_granted'].includes(e.code))throw e;this.anota('sin segunda revisión: '+(e.code||e))}}
    for(const p of sinNum)if(!p.ped.length){this.dudas.push(`La IA nombró «${p.nombre}» pero no está en el dibujo: no se puso`);this.anota('no existe: '+p.nombre)}
    // lo que siga suelto se queda con la pieza con la que más orilla comparte: nada se pierde
    solos=R.filter(m=>!usado.has(m.num));for(const m of solos){const v=this.vecinos(m);let b=null,bn=0;for(const [l,n] of v){const q=this.porL.get(l),p=q&&usado.get(q.num);if(p&&typeof p==='object'&&n>bn){bn=n;b=p}}
      if(b&&(m.n<this.W*this.H*.004||bn>this.perimetro(m)*.6)){b.ped.push(m);usado.set(m.num,b)}else if(m.n>=this.W*this.H*.0004){const p={nombre:'Pieza sin nombre',figura:'',color:'',cant:1,nota:'',tapada:false,igual:null,ped:[m]};P.push(p);usado.set(m.num,p);this.dudas.push('Hay una pieza que la IA no nombró: revísala')}}
    return P}
  // revisión como la de Gaby: cada pieza pintada de un color con su nombre; la IA dice qué pedazo está en la pieza equivocada
  async revisa(){const P=this.P,foto=await this.fotoBlob(),{W,H}=this,k=1300/Math.max(W,H),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);
    const col=P.map((p,i)=>`hsl(${(i*137.5)%360} 80% 62%)`),img=g.getImageData(0,0,1,1);const lienzo=document.createElement('canvas');lienzo.width=W;lienzo.height=H;const lg=lienzo.getContext('2d');
    P.forEach((p,i)=>{lg.fillStyle=col[i];for(const m of p.ped)for(let y=0;y<m.h;y++){let x0=-1;for(let x=0;x<=m.w;x++){const on=x<m.w&&m.F[y*m.w+x];if(on&&x0<0)x0=x;if(!on&&x0>=0){lg.fillRect(m.x+x0,m.y+y,x-x0,1);x0=-1}}}});
    g.globalAlpha=.55;g.drawImage(lienzo,0,0);g.globalAlpha=1;g.globalCompositeOperation='multiply';g.drawImage(this.lienzoLinea,0,0);g.globalCompositeOperation='source-over';
    g.textAlign='center';g.textBaseline='middle';for(const m of this.R){if(!m.c)m.c=this.centro(m);const t=String(m.num),z=Math.max(8,Math.min(13,m.c[2]*k))/k;g.font=`700 ${z}px sans-serif`;g.fillStyle='#000';g.fillText(t,m.c[0],m.c[1])}
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));
    const r=await this.ia(`Trabajas en el taller "Moldes y Diseños Gaby's". Ya separamos el dibujo de la figura en piezas de fieltro. ${foto?'Imagen 1: la foto. Imagen 2':'Imagen 1'}: el dibujo con cada pieza pintada de un color; los números chicos son los pedazos del dibujo.
Las piezas y su color de pintura:
${P.map((p,i)=>`${i+1}. ${p.nombre}${p.figura?' ('+p.figura+')':''}: pedazos ${p.ped.map(m=>m.num).join(', ')}`).join('\n')}
Revisa como lo haría Gaby: ¿algún pedazo está en la pieza equivocada (por ejemplo la cara metida en la barba, un ojo metido en la cara)? Sólo di los que estén mal. "a" es el número de la lista de la pieza correcta, o 0 si es una pieza que no está en la lista (entonces da nombre y color).
Responde SOLO JSON: {"cambios":[{"n":12,"a":3},{"n":30,"a":0,"nombre":"Cachete","color":"Rosa","despues_de":5}]}`,[...(foto?[foto]:[]),b],r=>r&&Array.isArray(r.cambios));
    const porNum=new Map(this.R.map(m=>[m.num,m])),nuevas=new Map();let n=0;for(const o of r.cambios||[]){const m=porNum.get(+o.n);if(!m)continue;const de=P.find(p=>p.ped.includes(m));let a=P[+o.a-1];
      if(!a&&o.nombre){const key=(o.nombre+'|'+(o.color||'')).toLowerCase();const l=nuevas.get(key)||nuevas.set(key,[]).get(key);a=l.find(q=>this.orillaDe(q)||q.ped.some(z=>Masc.cruce(Masc.engorda(z,this.grosor*2+2),m)>0));if(!a){a=this.nueva(o);a.ped=[];a.tras=P[+o.despues_de-1]||null;a.igual=l[0]||null;l.push(a)}}if(!a||a===de||(de&&de.nombre.toLowerCase()===a.nombre.toLowerCase()&&de.color===a.color))continue;if(de)de.ped=de.ped.filter(z=>z!==m);if(P.includes(a))this.agrega(a,m);else a.ped.push(m);n++}
    for(const a of [...nuevas.values()].flat())if(a.ped.length)P.splice(a.tras&&P.includes(a.tras)?P.indexOf(a.tras)+1:this.sitio(a),0,a);for(let i=P.length-1;i>=0;i--)if(!P[i].ped.length)P.splice(i,1);
    if(n)this.anota(`revisión: ${n} pedazos cambiados de pieza`);return n}
  // una pieza con dos partes sueltas de la misma forma (las dos aletas, los dos cachetes) son dos piezas iguales, no una
  separa(){const P=this.P,g=this.grosor*2+2;for(let i=0;i<P.length;i++){const p=P[i];if(p.ped.length<2)continue;const grupos=[];
      for(const m of p.ped){const e=Masc.engorda(m,g),jun=grupos.filter(G=>G.some(q=>Masc.cruce(e,q)>0));const nuevo=[m,...jun.flat()];for(const G of jun)grupos.splice(grupos.indexOf(G),1);grupos.push(nuevo)}
      if(grupos.length<2)continue;const ms=grupos.map(G=>Masc.une(...G)).map((m,j)=>({m,G:grupos[j]})).sort((a,b)=>b.m.n-a.m.n);const base=ms[0];
      const lejos=o=>{const k=Math.max(this.grosor*3,Math.min(base.m.w,base.m.h,o.m.w,o.m.h)*.45);return!Masc.cruce(Masc.engorda(base.m,k),o.m)},iguales=ms.slice(1).filter(o=>o.m.n>base.m.n*.55&&lejos(o)&&this.parecido(o.m,base.m)>.62);if(!iguales.length)continue;
      p.ped=base.G.concat(ms.slice(1).filter(o=>!iguales.includes(o)).flatMap(o=>o.G));for(const o of iguales){const q={...p,ped:o.G,igual:p,cont:null};P.splice(P.indexOf(p)+1,0,q)}this.anota(`${p.nombre}: eran ${iguales.length+1} piezas iguales`)}}
  parecido(a,b){const ca=this.cen(a),cb=this.cen(b);let mx=0;const A=Masc.curvas(a,1.2)[0];if(!A)return 0;for(const e of [1,-1]){const q=Masc.deCurvas([A.map(([x,y])=>[cb[0]+(x-ca[0])*e,cb[1]+(y-ca[1])])]);mx=Math.max(mx,Masc.iou(q,b))}return mx}
  // agrega un pedazo a una pieza; si está suelto y tiene la misma forma que ella, es otra pieza igual (la otra aleta)
  agrega(a,m){const P=this.P;if(a.ped.length&&!this.orillaDe(a)&&!a.ped.some(z=>Masc.cruce(Masc.engorda(z,this.grosor*2+2),m)>0)){const u=Masc.une(...a.ped);if(m.n>u.n*.55&&m.n<u.n*1.8&&this.parecido(m,u)>.62){const q={...a,ped:[m],igual:a,cont:null};P.splice(P.indexOf(a)+1,0,q);return q}}a.ped.push(m);return a}
  // sin dato de qué va debajo: una orilla va justo atrás de la pieza que rodea; lo demás, hasta adelante
  sitio(p){if(!this.orillaDe(p))return this.P.length;const H=Masc.deCurvas([_G.hull(Masc.une(...p.ped))]);let b=-1,bn=0;this.P.forEach((q,i)=>{if(q===p||!q.ped.length)return;const u=Masc.une(...q.ped),c=Masc.cruce(H,u);if(c>u.n*.8&&u.n>bn){bn=u.n;b=i}});return b<0?this.P.length:b}
  orillaDe(p){return/onda|orilla|ol[aá]n|pico|fleco/i.test(p.nombre)}
  nueva(o){return{nombre:String(o.nombre).trim().slice(0,50),figura:String(o.figura||'').slice(0,30),color:this.colores.includes(o.color)?o.color:'',cant:Math.max(1,Math.min(60,Math.round(+o.cantidad)||1)),nota:String(o.nota||'').slice(0,40),tapada:o.tapada===true,igual:null,ped:[]}}
  vecinos(m){const {W,H,lab}=this,v=new Map();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){if(!m.F[y*m.w+x])continue;const X=x+m.x,Y=y+m.y;for(const [a,b] of [[X+1,Y],[X-1,Y],[X,Y+1],[X,Y-1]]){if(a<0||b<0||a>=W||b>=H)continue;const l=lab[b*W+a];if(l!==m.l&&l>=0)v.set(l,(v.get(l)||0)+1)}}return v}
  perimetro(m){let n=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.F[y*m.w+x]&&(!x||!y||x===m.w-1||y===m.h-1||!m.F[y*m.w+x-1]||!m.F[y*m.w+x+1]||!m.F[(y-1)*m.w+x]||!m.F[(y+1)*m.w+x]))n++;return n}

  /* 3. cada pieza completa */
  prepara(){const P=this.P;for(const p of P){p.vis=Masc.une(...p.ped);if(p.ped.length>1)p.vis=Masc.cierra(p.vis,this.grosor+1)}
    // lo que queda encerrado dentro de otra pieza va encima de ella, diga lo que diga el orden
    for(let k=0;k<3;k++){let cambio=false;for(let i=0;i<P.length&&!cambio;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];if(a.vis.n>=b.vis.n)continue;
        if(Masc.cruce(Masc.rellena(b.vis),a.vis)>a.vis.n*.95&&Masc.cruce(b.vis,a.vis)<a.vis.n*.1){P.splice(i,1);P.splice(P.indexOf(b)+1,0,a);cambio=true;break}}if(!cambio)break}
  }
  arma(){const P=this.P;
    const L=this.grosor;for(let i=0;i<P.length;i++){const p=P[i],V=p.vis;let R=Masc.rellena(V);const enc=P.slice(i+1).filter(q=>Masc.cruce(Masc.engorda(R,L+2),q.vis)>0);
      // lo que la tapa: piezas de adelante pegadas a su orilla
      const T=enc.length?Masc.une(...enc.map(q=>q.vis)):null;p.A=T;
      // una pieza que se ve en dos partes (la cinta que pasa por detrás del moño) se une por debajo de lo que la tapa
      let unida=false;if(T&&!this.orillaDe(p)&&!/pesta|fleco|bigote/i.test(p.nombre)){const del=P.slice(i+1).filter(q=>q.vis.x<R.x+R.w&&q.vis.x+q.vis.w>R.x&&q.vis.y<R.y+R.h&&q.vis.y+q.vis.h>R.y),u0=this.puentes(R,Masc.une(...del.map(q=>q.vis)),L),u=u0&&!this.ovaloTapado(R,T,L)?u0:null;if(u){R=u;unida=true;this.anota(p.nombre+': sus partes se unieron por debajo')}}
      // ojos: el ojo completo es lo blanco más lo que lleva encima adentro (iris, pupila, brillo), y sale como óvalo limpio
      if(this.esOjo(p)){const E=this.ojo(p,R,P.slice(i+1),L);if(E){p.lleno=E;p.ovalo=true;this.anota(p.nombre+': ojo completo en óvalo');continue}}
      if(/iris|pupila/i.test(p.nombre)){const E=this.iris(p,R,P.slice(0,i),L,P.slice(i+1));if(E){p.lleno=E;p.ovalo=true;this.anota(p.nombre+': redondo, recortado con el ojo');continue}}
      let M=R;
      if(T){const E=Masc.engorda(R,L+2);let toca=0,tot=0;const d=Masc.engorda(T,L+2);for(const [x,y] of this.orilla(R)){tot++;if(Masc.ve(d,Math.floor(x),Math.floor(y)))toca++}p.toca=tot?toca/tot:0;
        if(p.toca>.06){const libre=this.orilla(R).filter(([x,y])=>!Masc.ve(d,Math.floor(x),Math.floor(y))),dis=(P,pts)=>{const Q=_G.remuestra(P,2);let e=0;for(const [x,y] of pts){let b=1e9;for(const q of Q){const z=(q[0]-x)**2+(q[1]-y)**2;if(z<b)b=z}e+=Math.sqrt(b)}return pts.length?e/pts.length:1e9},tol=Math.max(2.5,Math.sqrt(R.n)*.035),op=[];
          // 1. si lo que se ve es redondo, se sigue el óvalo (cara, panza, cabeza)
          if(this.redondo(p)&&libre.length>12){const e=_G.conica(libre,true);if(e){const C=Masc.deCurvas([e]);if(Masc.cruce(C,R)>R.n*.85&&C.n<R.n*2.2&&dis(e,libre)<tol*1.5)op.push({C,q:'círculo'})}}
          if(this.orillaDe(p)&&p.ped.length>2){}else if(libre.length>20){const e=_G.conica(libre,false);if(e){const C=Masc.deCurvas([e]);if(C.n<R.n*3&&Masc.cruce(C,R)>R.n*.9&&dis(e,libre)<tol){op.push({C,q:'óvalo'})}}}
          if(p.ia)op.unshift({C:p.ia,q:'dibujo de la IA'});if(!op.length&&!this.orillaDe(p)){const C=this.ovaloTapado(R,T,L);if(C)op.push({C,q:'óvalo'})}
          // 2. el contorno que dibujó la IA, enganchado a la orilla que se ve
          if(p.cont&&!(this.orillaDe(p)&&p.ped.length>2)){const sh={W:this.W,H:this.H,remuestra:_G.remuestra,fueraFoto:()=>0};let P=p.cont;try{P=_G.ancla.call(sh,P,R,T)}catch(e){}const C=Masc.deCurvas([P]);if(Masc.cruce(C,R)>R.n*.75&&C.n<R.n*6)op.push({C,q:'IA'});else this.anota(p.nombre+': el contorno de la IA no cuadra')}
          if(!unida)op.push({C:Masc.deCurvas([_G.hull(R)]),q:'envolvente'});
          const permitido=Masc.une(R,Masc.engorda(T,L*.6+1));const o=op[0]||{C:R,q:'sus partes'},z=Masc.comunes(o.C,permitido);if(z)M=Masc.une(R,z);
          const r=Math.max(2,Math.min(12,Math.sqrt(M.n)*.035));M=Masc.rellena(Masc.une(R,Masc.abre(Masc.cierra(M,r),r)||M));
          // si salió de óvalo y casi todo es óvalo, queda el óvalo limpio
          if((o.q==='óvalo'&&Masc.iou(o.C,M)>.93)||o.q==='círculo')M=Masc.une(o.C,R);this.anota(`${p.nombre}: completada con ${o.q} (${Math.round(p.toca*100)}% tapada)`)}}
      p.lleno=Masc.limpia(M,.02,.01)}
    for(const p of P){if(p.ovalo&&p.lleno.e){p.curvas=[p.lleno.e];continue}const sg=Math.max(1.1,Math.min(3,Math.sqrt(p.lleno.n)/40));let c=Masc.curvas(p.lleno,sg);c=c.filter((q,i)=>!i||Math.abs(_G.area(q))>p.lleno.n*.004);
      // casi un círculo u óvalo: se deja perfecto
      if(c.length===1&&p.lleno.n<this.W*this.H*.03){const red=this.redondo(p)||/ojo\b/i.test(p.nombre),e=_G.conica(c[0],false);if(e){const E=Masc.deCurvas([e]);if(Masc.iou(E,p.lleno)>(red?.84:.95)){c=[e];p.lleno=E}}}
      p.curvas=c}
    return P}
  // partes sueltas de una misma pieza: se unen con un puente por los extremos que se miran, sólo por debajo de lo que la tapa
  puentes(R,T,L){let C=Masc.partes(R).filter(c=>c.n>Math.max(40,R.n*.03));if(C.length<2)return null;C.sort((a,b)=>b.n-a.n);if(C[1].n<C[0].n*.2)return null;// una parte grande con pedacitos: no es una pieza partida
    const mk=c=>{const m=Masc.vacia(R.x,R.y,R.w,R.h);for(const i of c.px)m.F[i]=1;return Masc.cuenta(m)},ms=C.map(mk),rad=m=>{const b=Masc.pinta(Masc.vacia(m.x-1,m.y-1,m.w+2,m.h+2),m);for(let i=0;i<b.F.length;i++)b.F[i]^=1;let r=0;for(const v of Masc.dist(b.F,b.w,b.h))if(v>r)r=v;return r};
    const permitido=Masc.une(R,Masc.engorda(T,L*1.5+2)),lado=Math.max(R.w,R.h);let out=R,n=0;const unido=[0];
    while(unido.length<ms.length){let mejor=null;
      for(const a of unido)for(let b=0;b<ms.length;b++){if(unido.includes(b))continue;const A=ms[a],B=ms[b],DB=Masc.dist(B.F,B.w,B.h);let d=1e9;for(let k=0;k<A.F.length;k++)if(A.F[k]&&DB[k]<d)d=DB[k];if(!mejor||d<mejor.d)mejor={a,b,d}}
      const {a,b,d}=mejor;unido.push(b);if(d>lado*.6)continue;const A=ms[a],B=ms[b],w=1.4*Math.min(rad(A),rad(B))+L,DA=Masc.dist(A.F,A.w,A.h),DB=Masc.dist(B.F,B.w,B.h),Q=Masc.vacia(R.x,R.y,R.w,R.h);
      for(let k=0;k<Q.F.length;k++)if((A.F[k]&&DB[k]<=d+w)||(B.F[k]&&DA[k]<=d+w))Q.F[k]=1;Masc.cuenta(Q);if(!Q.n)continue;
      const H=Masc.deCurvas([_G.hull(Q)]),z=Masc.comunes(H,permitido);if(!z||Masc.cruce(H,permitido)<H.n*.5)continue;
      const antes=Masc.partes(Masc.engorda(out,1)).length;let r=Masc.une(out,z);if(Masc.partes(Masc.engorda(r,1)).length>=antes&&Masc.cruce(H,permitido)>H.n*.6)r=Masc.une(out,H);if(Masc.partes(Masc.engorda(r,1)).length<antes){out=r;n++}}
    return n?out:null}
  redondo(p){return/iris|pupila|brillo|bot[oó]n|esfera|cachete|bola|bolita|fruto|baya|cereza|centro|perla/i.test(p.nombre)}
  // ¿lo que se ve (todas sus partes) sigue un mismo óvalo? (la base de una esfera partida por la figura de enfrente)
  ovaloTapado(R,T,L){const d=Masc.engorda(T,L+2),pts=[];for(const c of Masc.curvas(R,1.2))if(Math.abs(_G.area(c))>R.n*.03)for(const q of _G.remuestra(c,2))if(!Masc.ve(d,Math.floor(q[0]),Math.floor(q[1])))pts.push(q);if(pts.length<40)return null;
    const e=_G.conica(pts,false);if(!e)return null;const C=Masc.deCurvas([e]),Q=_G.remuestra(e,2);if(C.n>R.n*6||Masc.cruce(C,R)<R.n*.9)return null;let s=0,ok=0;for(const [x,y] of pts){let b=1e9;for(const q of Q){const z=(q[0]-x)**2+(q[1]-y)**2;if(z<b)b=z}if(Math.sqrt(b)<Math.max(3,Math.sqrt(R.n)*.03))ok++}return ok>pts.length*.6?C:null}
  esOjo(p){return/^(ojo|blanco del ojo|ojos)\b/i.test(p.nombre.trim())}
  // el óvalo de una máscara: por su orilla, quitándole antes las puntitas (pestañas, párpado)
  ovalo(M,quita){const Mo=quita?Masc.abre(M,quita)||M:M,c=Masc.curvas(Mo,1.5)[0];if(!c)return null;const e=_G.conica(_G.remuestra(c,2),false);if(!e)return null;const E=Masc.deCurvas([e]);E.e=e;return Masc.iou(E,Mo)>.82?E:null}
  ojo(p,R,adelante,L){const cerca=Masc.engorda(Masc.deCurvas([_G.hull(R)]),L*2+2),Q=adelante.filter(q=>/iris|pupila|brillo/i.test(q.nombre)&&Masc.cruce(cerca,q.vis)>q.vis.n*.5);if(!Q.length)return null;
    const M=Masc.rellena(Masc.cierra(Masc.une(R,...Q.map(q=>q.vis)),L+1));return this.ovalo(M,Math.max(L,Math.sqrt(M.n)*.1))}
  iris(p,R,atras,L,adelante){const cerca=Masc.engorda(Masc.deCurvas([_G.hull(R)]),L+2),B=adelante.filter(q=>/brillo|pupila/i.test(q.nombre)&&Masc.cruce(cerca,q.vis)>q.vis.n*.6);if(B.length)R=Masc.rellena(Masc.cierra(Masc.une(R,...B.map(q=>q.vis)),L+1));
    const ojo=atras.filter(q=>this.esOjo(q)&&q.lleno&&Masc.cruce(q.lleno,R)>R.n*.4)[0],Rc=ojo&&Masc.comunes(R,Masc.adelgaza(ojo.lleno,L*.3)||ojo.lleno)||R;let E=null;for(const k of [.08,.14,.22])if(!E)E=this.ovalo(Rc,Math.max(L*.6,Math.sqrt(Rc.n)*k));if(!E)return null;
    if(ojo){const z=Masc.comunes(E,Masc.engorda(ojo.lleno,L*.4));if(z&&z.n<E.n*.97){const c=Masc.curvas(z,1.2)[0];if(c){const F=Masc.deCurvas([c]);F.e=c;return F}}}return E}

  /* Filtro 3, como en Procreate: cada pieza tapada se dibuja sola y la IA de dibujo termina su contorno por donde estaba tapada.
     Lo que sí se ve no cambia: de la respuesta sólo se toma lo que crece por debajo de lo que la tapaba. */
  async completaIA(){if(!this.imagen)return;const P=this.P,L=this.grosor,lista=[];
    for(let i=0;i<P.length;i++){const p=P[i];if(this.orillaDe(p)||this.redondo(p)||this.esOjo(p)||/iris|pupila|brillo|pesta|fleco/i.test(p.nombre))continue;
      const R=Masc.rellena(p.vis),del=P.slice(i+1).filter(q=>Masc.cruce(Masc.engorda(R,L+2),q.vis)>0);if(!del.length)continue;const T=Masc.une(...del.map(q=>q.vis)),d=Masc.engorda(T,L+2),o=this.orilla(R);let t=0;for(const [x,y] of o)if(Masc.ve(d,Math.floor(x),Math.floor(y)))t++;
      if(o.length&&t/o.length>.12&&p.vis.n>this.W*this.H*.0015)lista.push({p,R,T:Masc.une(...P.slice(i+1).map(q=>q.vis))})}
    let hechas=0,fallas=0;
    for(let k=0;k<lista.length;k++){const {p,R,T}=lista[k];this.aviso&&this.aviso(`3 · Completando lo tapado: ${p.nombre} (${k+1} de ${lista.length})…`);
      try{const m=await this.completaUna(p,R,T);if(m){p.ia=m;hechas++;this.anota(p.nombre+': la IA dibujó lo tapado')}else fallas++}
      catch(e){if(e&&['cancelled','bad_key','not_granted'].includes(e.code))throw e;fallas++;this.anota(p.nombre+': sin dibujo de la IA ('+(e.code||e.message||e)+')');if(e&&(e.code==='no_ai'||e.code==='rate_limited'&&fallas>2))break}}
    if(lista.length)this.anota(`filtro 3: ${hechas} de ${lista.length} piezas completadas por la IA de dibujo`)}
  async completaUna(p,R,T){const L=this.grosor,b=R,lado=Math.max(b.w,b.h),m=lado*.45+L*4,x0=b.x-m,y0=b.y-m,w=b.w+2*m,h=b.h+2*m,k=Math.min(4,900/Math.max(w,h)),cw=Math.round(w*k),chh=Math.round(h*k);
    // dibujo de la pieza sola: sus líneas en negro; lo que la tapaba, en gris claro
    const c=document.createElement('canvas');c.width=cw;c.height=chh;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cw,chh);
    const pinta=(M,col)=>{const z=document.createElement('canvas');z.width=this.W;z.height=this.H;const zg=z.getContext('2d'),im=zg.createImageData(M.w,M.h);for(let i=0;i<M.F.length;i++)if(M.F[i]){im.data[i*4]=col[0];im.data[i*4+1]=col[1];im.data[i*4+2]=col[2];im.data[i*4+3]=255}zg.putImageData(im,M.x,M.y);return z};
    const caja=Masc.deCurvas([[[x0,y0],[x0+w,y0],[x0+w,y0+h],[x0,y0+h]]]),zona=Masc.comunes(Masc.engorda(T,L),caja);
    if(zona)g.drawImage(pinta(Masc.quita(zona,R)||zona,[215,215,215]),-x0*k,-y0*k,this.W*k,this.H*k);
    // las líneas del dibujo que son de esta pieza (su orilla y lo de adentro)
    const mia=Masc.engorda(R,L*.7+1),lin=document.createElement('canvas');lin.width=this.W;lin.height=this.H;const lg=lin.getContext('2d'),src=this.px,im=lg.createImageData(mia.w,mia.h);
    for(let y=0;y<mia.h;y++)for(let x=0;x<mia.w;x++){if(!mia.F[y*mia.w+x])continue;const X=x+mia.x,Y=y+mia.y;if(X<0||Y<0||X>=this.W||Y>=this.H)continue;const j=(Y*this.W+X)*4,v=src[j]*.3+src[j+1]*.59+src[j+2]*.11;if(v<150){const o=(y*mia.w+x)*4;im.data[o+3]=255}}
    lg.putImageData(im,mia.x,mia.y);g.drawImage(lin,-x0*k,-y0*k,this.W*k,this.H*k);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));
    const prompt=`Esto es UNA pieza de fieltro (${p.nombre}${p.figura?' de '+p.figura:''}) recortada del dibujo de una figura. Las líneas negras son lo que se ve de la pieza. Lo gris es lo que la tapaba en la figura armada: ahí la pieza sigue por debajo pero su línea falta.
Completa la pieza como la cortaría una costurera antes de armar: continúa el contorno negro por debajo de lo gris con la forma natural de la pieza (una lazada llega hasta el centro del moño, una cabeza sigue redonda, una hoja llega a su base) y ciérralo. NO cambies, muevas ni borres ninguna línea negra que ya está. Quita lo gris.${this.tapado?`\n${this.tapado}`:''}
Devuelve la imagen del MISMO tamaño y encuadre, sólo líneas negras sobre fondo blanco, líneas limpias y parejas.`;
    const out=await this.imagen(prompt,blob);if(!out)return null;
    const ib=await createImageBitmap(out),c2=document.createElement('canvas');c2.width=cw;c2.height=chh;const g2=c2.getContext('2d');g2.fillStyle='#fff';g2.fillRect(0,0,cw,chh);g2.drawImage(ib,0,0,cw,chh);const px=g2.getImageData(0,0,cw,chh).data;
    // lo blanco encerrado por la línea de la respuesta
    const N=cw*chh,lin2=new Uint8Array(N);for(let i=0;i<N;i++)lin2[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)<140?1:0;
    const Dl=Masc.dist(lin2,cw,chh),gr=Math.max(1.5,L*k*.35),cerr=new Uint8Array(N);for(let i=0;i<N;i++)cerr[i]=Dl[i]<=gr?1:0;
    const lab=new Int32Array(N).fill(-1),pila=new Int32Array(N),tam=[];let id=0;
    for(let s=0;s<N;s++){if(cerr[s]||lab[s]>=0)continue;let q=0,n=0,borde=false;pila[q++]=s;lab[s]=id;while(q){const i=pila[--q],x=i%cw,y=(i/cw)|0;n++;if(!x||!y||x===cw-1||y===chh-1)borde=true;for(const j of [x?i-1:-1,x<cw-1?i+1:-1,i-cw,i+cw]){if(j<0||j>=N||cerr[j]||lab[j]>=0)continue;lab[j]=id;pila[q++]=j}}tam.push({n,borde});id++}
    // la pieza vista, en coordenadas de esta imagen (sin su orilla), para escoger el espacio que le toca
    const nucleo=Masc.adelgaza(R,L*.8+1)||R,cuenta=new Map();for(let y=0;y<nucleo.h;y+=2)for(let x=0;x<nucleo.w;x+=2){if(!nucleo.F[y*nucleo.w+x])continue;const X=Math.round((x+nucleo.x-x0)*k),Y=Math.round((y+nucleo.y-y0)*k);if(X<0||Y<0||X>=cw||Y>=chh)continue;const l=lab[Y*cw+X];if(l>=0&&!tam[l].borde)cuenta.set(l,(cuenta.get(l)||0)+1)}
    let tot=0;for(let y=0;y<nucleo.h;y+=2)for(let x=0;x<nucleo.w;x+=2)if(nucleo.F[y*nucleo.w+x])tot++;
    // la pieza puede venir partida por sus líneas de adentro: se juntan los espacios que caen sobre lo que se ve
    const mios=[...cuenta].filter(([l,n])=>n>tot*.03||n>tam[l].n/4*.5).map(([l])=>l);if(!mios.length)return null;let cubre=0;for(const l of mios)cubre+=cuenta.get(l);if(cubre<tot*.7)return null;
    const S=new Uint8Array(N);for(let i=0;i<N;i++)if(lab[i]>=0&&mios.includes(lab[i]))S[i]=1;const Ds=Masc.dist(S,cw,chh);for(let i=0;i<N;i++)if(!S[i]&&Ds[i]<=gr+1.5)S[i]=1;// le regresa su línea
    // de vuelta al tamaño del dibujo
    const M=Masc.vacia(Math.floor(x0),Math.floor(y0),Math.ceil(w)+1,Math.ceil(h)+1);for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++){const X=Math.round((x+M.x-x0)*k),Y=Math.round((y+M.y-y0)*k);if(X>=0&&Y>=0&&X<cw&&Y<chh&&S[Y*cw+X])M.F[y*M.w+x]=1}
    const A=Masc.rellena(Masc.limpia(Masc.ajusta(Masc.cuenta(M)),.05,.05));if(!A)return null;
    // revisión: tiene que contener lo que se ve, y lo que creció tiene que ir debajo de lo que la tapaba
    const dentro=Masc.cruce(A,R)/R.n,nuevo=Masc.quita(A,Masc.engorda(R,L)),bajo=nuevo?Masc.cruce(nuevo,Masc.engorda(T,L*1.5+2))/nuevo.n:1;
    this.anota(`${p.nombre}: IA cubre ${Math.round(dentro*100)}% de lo visto, ${Math.round(bajo*100)}% de lo nuevo va debajo`);
    if(dentro<.85||A.n>R.n*5||bajo<.75)return null;return A}
  // lo tapado lo dibuja la IA, como en Procreate: se le enseña cada pieza con lo que se ve marcado
  async contornos(){const L=this.grosor,pide=[];for(let i=0;i<this.P.length;i++){const p=this.P[i],R=Masc.rellena(p.vis),enc=this.P.slice(i+1).filter(q=>Masc.cruce(Masc.engorda(R,L+2),q.vis)>0);if(!enc.length)continue;const d=Masc.engorda(Masc.une(...enc.map(q=>q.vis)),L+2),o=this.orilla(R);let t=0;for(const [x,y] of o)if(Masc.ve(d,Math.floor(x),Math.floor(y)))t++;if(o.length&&t/o.length>.1&&p.vis.n>this.W*this.H*.0008&&!p.ia)pide.push(p)}
    for(let i=0;i<pide.length;i+=4){const g=pide.slice(i,i+4),im=[],v=[];this.aviso&&this.aviso(`Dibujando lo tapado… ${Math.min(i+4,pide.length)} de ${pide.length}`);
      for(const p of g){const b=p.vis,l=Math.max(b.w,b.h),m=Math.max(30,l*.45),x=b.x-m,y=b.y-m,w=b.w+2*m,h=b.h+2*m,k=900/Math.max(w,h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const G=c.getContext('2d');G.fillStyle='#fff';G.fillRect(0,0,c.width,c.height);G.scale(k,k);G.translate(-x,-y);G.drawImage(this.lienzoLinea,0,0);
        const P=new Path2D();for(const q of Masc.curvas(p.vis,1.2)){q.forEach(([a,b],j)=>j?P.lineTo(a,b):P.moveTo(a,b));P.closePath()}G.fillStyle='rgba(0,200,110,.35)';G.fill(P,'evenodd');G.strokeStyle='#0a8';G.lineWidth=2.5/k;G.stroke(P);
        G.setTransform(1,0,0,1,0,0);G.font='700 13px sans-serif';for(let t=1;t<10;t++){const X=c.width*t/10,Y=c.height*t/10;G.strokeStyle='rgba(220,0,0,.25)';G.beginPath();G.moveTo(X,0);G.lineTo(X,c.height);G.moveTo(0,Y);G.lineTo(c.width,Y);G.stroke();G.fillStyle='#d00';G.fillText(t*100,X+2,13);G.fillText(t*100,2,Y+13)}
        v.push([x,y,w,h]);im.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.88)))}
      this.ultimos=g.map((p,j)=>({nombre:p.nombre,figura:p.figura,v:v[j]}));
      try{const r=await this.ia(`Trabajas en el taller "Moldes y Diseños Gaby's" (figuras de fieltro). Cada imagen es un acercamiento de UNA pieza en el dibujo a línea; en verde está marcada la parte que se ve. Lo demás de esa pieza queda escondido debajo de otras piezas. Dibuja el contorno de la pieza COMPLETA, como se corta en el fieltro antes de armar: sigue exactamente la orilla verde donde se ve y continúa la forma con naturalidad por debajo de lo que la tapa (una cara sigue redonda debajo del pelo, una aleta sigue debajo del cuerpo, una hoja llega a su base).${this.tapado?`
${this.tapado}`:''}
${g.map((p,j)=>`Imagen ${j+1}: ${p.nombre}${p.figura?' de '+p.figura:''}.`).join('\n')}
Cada imagen trae una cuadrícula de 100 en 100. Da de 16 a 48 puntos [y,x] de 0 a 1000 sobre SU imagen, en orden alrededor de la pieza.
Responde SOLO JSON: {"piezas":[{"imagen":1,"contorno":[[y,x],[y,x]]}]}`,im,r=>r&&Array.isArray(r.piezas));
        for(const o of r.piezas){const p=g[+o.imagen-1],b=v[+o.imagen-1];if(!p||!Array.isArray(o.contorno))continue;const q=o.contorno.filter(a=>Array.isArray(a)&&a.length===2&&a.every(z=>isFinite(+z))).map(a=>a.map(Number));if(q.length<5)continue;
          const op=[q.map(([y,x])=>[b[0]+x*b[2]/1000,b[1]+y*b[3]/1000]),q.map(([x,y])=>[b[0]+x*b[2]/1000,b[1]+y*b[3]/1000])].map(P=>({P,s:Masc.iou(Masc.deCurvas([P]),Masc.rellena(p.vis))})).sort((a,b)=>b.s-a.s);p.cont=_G.suaviza.call(_G,op[0].P)}}
      catch(e){if(e&&['cancelled','bad_key','no_ai','not_granted'].includes(e.code))throw e;this.anota('sin contornos: '+(e.code||e))}}}
  orilla(m){const c=Masc.curvas(m,1.2)[0];return c?_G.remuestra(c,2):[]}

  /* piezas iguales: una sola, con su cantidad */
  iguales(){const P=this.P,raiz=p=>{let q=p,k=0;while(q.igual&&k++<30)q=q.igual;return q},forma=(a,b)=>{const ca=this.cen(a.lleno),cb=this.cen(b.lleno);let mx=0;for(const e of [1,-1]){const q=Masc.deCurvas(a.curvas.slice(0,1).map(L=>L.map(([x,y])=>[cb[0]+(x-ca[0])*e,cb[1]+(y-ca[1])])));mx=Math.max(mx,Masc.iou(q,b.lleno))}return mx};
    // bolitas, frutos, botones: como en el taller, las redondas del mismo nombre y color salen una vez aunque varíen un poco de tamaño
    const redonda=p=>{if(p.redonda==null){const e=p.curvas[0]&&_G.conica(p.curvas[0],false);p.redonda=!!e&&p.curvas.length===1&&Masc.iou(Masc.deCurvas([e]),p.lleno)>.9&&p.lleno.n<this.W*this.H*.01;if(p.redonda){const [w,h]=[0,1].map(k=>Math.max(...e.map(q=>q[k]))-Math.min(...e.map(q=>q[k])));p.redonda=Math.max(w,h)<Math.min(w,h)*1.35}}return p.redonda};
    for(const p of P)if(p.igual&&forma(p,raiz(p))<(redonda(p)?.45:.6))p.igual=null;// la IA dijo «igual» pero no se parecen: se vuelve a buscar
    for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const a=P[i],b=P[j];if(a.igual||raiz(b)===a)continue;if(a.nombre.toLowerCase()!==b.nombre.toLowerCase()||a.color!==b.color)continue;
      if(redonda(a)&&redonda(raiz(b))&&Math.abs(a.lleno.n/raiz(b).lleno.n-1)<.45){a.igual=raiz(b);break}
      if(Math.abs(a.lleno.n/b.lleno.n-1)>.18)continue;if(forma(a,b)>.8){a.igual=raiz(b);break}}
    const g=new Map();for(const p of P){if(p.igual&&forma(p,raiz(p))<(redonda(p)?.45:.6)){p.igual=null}const r=raiz(p);(g.get(r)||g.set(r,[]).get(r)).push(p)}
    const out=[];for(const [r,l] of g){const b=redonda(r)?l.slice().sort((x,y)=>y.lleno.n-x.lleno.n)[0]:l.slice().sort((x,y)=>(x.toca||0)-(y.toca||0))[0];b.total=l.reduce((s,p)=>s+p.cant,0);b.grupo=l;b.gemelas=l.filter(p=>p!==b&&p.curvas).map(p=>p.curvas);out.push(b)}return P.filter(p=>out.includes(p))}
  cen(m){let x=0,y=0,n=0;for(let i=0;i<m.F.length;i+=2)if(m.F[i]){x+=i%m.w;y+=(i/m.w)|0;n++}return[m.x+x/n,m.y+y/n]}

  /* dentro de cada pieza va calcado el dibujo de lo que lleva encima (sólo las líneas del dibujo) */
  trazos(){if(this.T)return this.T;const {W,H,lab}=this,T=[];for(const m of this.R){for(const L of Masc.curvas(m,1)){let cur=[];const out=[];for(const q of L){const X=Math.round(q[0]),Y=Math.round(q[1]);let k=false;for(let j=-2;j<=2&&!k;j++)for(let i=-2;i<=2;i++){const a=X+i,b=Y+j;if(a<0||b<0||a>=W||b>=H){k=true;break}const l=lab[b*W+a];if(l!==m.l&&(l<0||l>m.l||this.fondo.has(l))){k=true;break}}if(k)cur.push(q);else{if(cur.length>3)out.push(cur);cur=[]}}if(cur.length>3)out.push(cur);T.push(...out)}}return this.T=T}
  guias(p){const m=p.lleno,den=Masc.adelgaza(m,this.grosor*.8+1)||m,l=[];for(const L of this.trazos()){let cur=[];for(const q of L){if(Masc.ve(den,Math.floor(q[0]),Math.floor(q[1])))cur.push(q);else{if(cur.length>4)l.push(cur);cur=[]}}if(cur.length>4)l.push(cur)}return l}

  async correr(){this.aviso&&this.aviso('Separando el dibujo en pedazos…');await new Promise(r=>setTimeout(r,20));this.pedazos();
    this.aviso&&this.aviso('La IA junta los pedazos en piezas…');await this.nombra();this.aviso&&this.aviso('Revisando el despiece pieza por pieza…');for(let v=0;v<2;v++){let n=0;try{n=await this.revisa()}catch(e){if(e&&['cancelled','bad_key','no_ai','not_granted'].includes(e.code))throw e;this.anota('sin revisión: '+(e.code||e))}if(!n)break}
    this.prepara();await this.completaIA();await this.contornos();this.aviso&&this.aviso('Completando lo tapado de cada pieza…');await new Promise(r=>setTimeout(r,20));this.arma();return this.salida()}
  salida(){const fin=Cambios.ordena(this.iguales(),this.P,p=>p.grupo||[p]),piezas=fin.map(p=>({nombre:p.nombre,figura:p.figura,color:p.color,cant:p.total||p.cant,nota:p.nota||'',capas:p.curvas,guias:[],lineas:this.guias(p),duda:'',...Cambios.iguales(p.curvas,p.gemelas)}));
    let t=1e9,u=-1e9;for(const p of this.P)for(const L of p.curvas)for(const [,y] of L){t=Math.min(t,y);u=Math.max(u,y)}
    return{W:this.W,H:this.H,dx:0,dy:0,foto:[this.W,this.H],alto:u-t,piezas,dudas:this.dudas,log:this.log}}
}
