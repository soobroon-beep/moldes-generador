/* Método para Claude: no genera imágenes, pero sí traza.
   1. Claude ve la foto y calca cada pieza COMPLETA (también lo tapado) como un trazo cerrado de curvas, de atrás hacia adelante.
   2. La app arma con eso el dibujo a línea, lo encima en la foto y Claude corrige lo chueco, agrega lo que falte y quita lo que sobre.
   3. El molde se acomoda después, igual que con los otros métodos. */
const _M=Motor.prototype;
// trazo SVG (M L H V C S Q T Z) -> lista de contornos con sus puntos; las esquinas quedan exactas
function trazoAPuntos(d){
  const t=String(d||'').match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g)||[],out=[];let i=0,c='',x=0,y=0,x0=0,y0=0,px=0,py=0,ant='',L=null;
  const num=()=>{const v=+t[i++];if(!isFinite(v))throw new Error('trazo incompleto');return v},es=()=>i<t.length&&!/[a-zA-Z]/.test(t[i]);
  const curva=(a,b,e,f,X,Y)=>{const l=Math.hypot(a-x,b-y)+Math.hypot(e-a,f-b)+Math.hypot(X-e,Y-f),n=Math.max(4,Math.min(48,Math.ceil(l/4)));for(let k=1;k<=n;k++){const s=k/n,r=1-s;L.push([r*r*r*x+3*r*r*s*a+3*r*s*s*e+s*s*s*X,r*r*r*y+3*r*r*s*b+3*r*s*s*f+s*s*s*Y])}x=X;y=Y};
  while(i<t.length){if(!es())c=t[i++];const C=c.toUpperCase(),r=c!==C,ox=r?x:0,oy=r?y:0;
    if(C==='Z'){if(L)L.cerrado=true;x=x0;y=y0;L=null;ant='Z';if(es())throw new Error('trazo inválido');continue}
    if(C==='M'){x=ox+num();y=oy+num();x0=x;y0=y;L=[[x,y]];out.push(L);c=r?'l':'L';ant='M';continue}
    if(!L){L=[[x,y]];out.push(L)}
    if(C==='L'){x=ox+num();y=oy+num();L.push([x,y])}else if(C==='H'){x=ox+num();L.push([x,y])}else if(C==='V'){y=oy+num();L.push([x,y])}
    else if(C==='C'){const a=ox+num(),b=oy+num(),e=ox+num(),f=oy+num(),X=ox+num(),Y=oy+num();px=e;py=f;curva(a,b,e,f,X,Y)}
    else if(C==='S'){const a='CS'.includes(ant)?2*x-px:x,b='CS'.includes(ant)?2*y-py:y,e=ox+num(),f=oy+num(),X=ox+num(),Y=oy+num();px=e;py=f;curva(a,b,e,f,X,Y)}
    else if(C==='Q'||C==='T'){const a=C==='Q'?ox+num():'QT'.includes(ant)?2*x-px:x,b=C==='Q'?oy+num():'QT'.includes(ant)?2*y-py:y,X=ox+num(),Y=oy+num();px=a;py=b;curva(x+(a-x)*2/3,y+(b-y)*2/3,X+(a-X)*2/3,Y+(b-Y)*2/3,X,Y)}
    else throw new Error('comando '+c);ant=C}
  return out}
class Vectorial{
  constructor({img,pedir,aviso,colores,nombre,ejemplos,correcciones}){Object.assign(this,{img,pedir,aviso,colores,nombre,ejemplos,correcciones});this.log=[];this.dudas=[];this.P=[];
    const k=1400/Math.max(img.naturalWidth,img.naturalHeight);this.W=Math.round(img.naturalWidth*k);this.H=Math.round(img.naturalHeight*k)}
  anota(t){this.log.push(t);console.log('[vectorial] '+t)}
  async ia(...a){return Dibujo.prototype.ia.apply(this,a)}
  lienzo(x=0,y=0,w=this.W,h=this.H,lado=Math.max(this.W,this.H)){const k=lado/Math.max(w,h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.translate(-x,-y);g.k=k;return g}
  blob(g,q=.9){return new Promise(r=>g.canvas.toBlob(r,'image/jpeg',q))}
  foto(g){g.drawImage(this.img,0,0,this.W,this.H);return g}
  // cuadrícula con los píxeles escritos, para que las medidas salgan bien
  regla(g,x,y,w,h){const k=g.k,p=w>900?100:50;g.save();g.lineWidth=1/k;g.font=`700 ${12/k}px sans-serif`;g.textBaseline='top';for(let X=Math.ceil(x/p)*p;X<x+w;X+=p){g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(X,y);g.lineTo(X,y+h);g.stroke();this.letra(g,X,X+2/k,y+2/k)}for(let Y=Math.ceil(y/p)*p;Y<y+h;Y+=p){g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(x,Y);g.lineTo(x+w,Y);g.stroke();this.letra(g,Y,x+2/k,Y+2/k)}g.restore()}
  letra(g,t,x,y){const k=g.k,w=g.measureText(t).width;g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x-1/k,y-1/k,w+2/k,13/k);g.fillStyle='#d00';g.fillText(t,x,y)}
  camino(L,cierra=true){const P=new Path2D();for(const q of L){q.forEach(([x,y],i)=>i?P.lineTo(x,y):P.moveTo(x,y));if(cierra)P.closePath()}return P}

  /* una pieza de la respuesta -> pieza con sus curvas; null si el trazo no sirve */
  pieza(o,p={}){if(!o)return null;let curvas=p.curvas,lineas=p.lineas||[];
    try{if(Array.isArray(o.ovalo)&&o.ovalo.length>=4){const [cx,cy,a,b,g=0]=o.ovalo.map(Number),t=g*Math.PI/180;if(![cx,cy,a,b,t].every(isFinite)||a<=0||b<=0)throw new Error('óvalo');const n=Math.max(40,Math.min(240,Math.round((a+b)*.9)));curvas=[Array.from({length:n},(_,i)=>{const z=i*2*Math.PI/n,u=a*Math.cos(z),v=b*Math.sin(z);return[cx+u*Math.cos(t)-v*Math.sin(t),cy+u*Math.sin(t)+v*Math.cos(t)]})]}
      else if(o.d){curvas=trazoAPuntos(o.d).filter(q=>q.length>2&&Math.abs(_M.area(q))>12)}
      if(Array.isArray(o.hueco)&&o.hueco.length>=4&&curvas){const h=this.pieza({nombre:'x',ovalo:o.hueco});if(h)curvas=[curvas[0],h.curvas[0]]}
    }catch(e){this.anota(`${o.nombre||p.nombre}: trazo que no sirve (${e.message})`);curvas=p.curvas}
    if(Array.isArray(o.lineas))lineas=o.lineas.flatMap(d=>{try{return trazoAPuntos(d).map(q=>q.cerrado?[...q,q[0]]:q).filter(q=>q.length>1)}catch(e){return[]}});
    if(!curvas||!curvas.length||!(o.nombre||p.nombre))return null;const lleno=Masc.deCurvas(curvas);if(!lleno||lleno.n<12)return null;
    const copias=Array.isArray(o.copias)?o.copias.filter(c=>Array.isArray(c)&&c.length>1&&c.every(v=>isFinite(+v))).slice(0,30).map(c=>c.map(Number)):p.copias||[];
    return{copias,nombre:String(o.nombre||p.nombre).trim().slice(0,50),figura:String(o.figura??p.figura??'').slice(0,30),color:this.colores.includes(o.color)?o.color:p.color||'',cant:Math.max(1,Math.min(200,Math.round(+(o.cantidad??p.cant))||1)),nota:String(o.nota??p.nota??'').slice(0,40),curvas,lineas,lleno,id:p.id}}
  // ¿el contorno se cruza consigo mismo? así no se puede cortar
  cruza(p){const lado=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);return p.curvas.some(C=>{const L=C.filter((q,i)=>!i||Math.hypot(q[0]-C[i-1][0],q[1]-C[i-1][1])>.5),n=L.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(!i&&j===n-1)continue;const a=L[i],b=L[i+1],c=L[j],d=L[(j+1)%n];if(j-i>4&&n-j+i>4&&Math.hypot(a[0]-c[0],a[1]-c[1])<1)return true;if(lado(a,b,c)*lado(a,b,d)<0&&lado(c,d,a)*lado(c,d,b)<0)return true}return false})}
  meta(){for(const p of this.P)if(!p.id)p.id=this.sig=(this.sig||0)+1}

  get campos(){return`- figura: a qué personaje u objeto pertenece (corto). nombre: corto, con acentos, como los de Gaby ("Cabeza", "Orilla de gorro", "Int. de oreja", "Copete", "Hoja"). color: uno de: ${this.colores.join(', ')}.
- cantidad: el TOTAL de piezas que se cortan de esa forma en toda la figura (dos orejas iguales con frente y respaldo = 4). Lo que va relleno (cabeza no; cuerpo, orejas, cuernos, esferas, coronas, adornos sí) lleva frente y respaldo.
- nota: "rellenar", "bordar" o "".
- d: el contorno de la pieza COMPLETA en un solo trazo SVG cerrado, con comandos absolutos M, L, C y Z y coordenadas en píxeles de la imagen 1 (${this.W} de ancho × ${this.H} de alto; la cuadrícula trae los números). Pocas curvas C largas y suaves, como línea de tinta; L sólo para rectas de verdad; esquinas sólo donde la tela las tiene.
- ovalo: [centro x, centro y, radio x, radio y, giro en grados] EN LUGAR de "d" si la pieza es un círculo u óvalo (ojos, esferas, bolitas, planta de la patita). hueco: otro óvalo igual, sólo si la pieza trae un hoyo (la corona).
- lineas: trazos SVG abiertos con lo que va dibujado o bordado DENTRO de la pieza (boca, cejas, pestañas bordadas, rayas, vetas, costuras de adorno). [] si no lleva.
- copias: dónde van en la figura las OTRAS piezas iguales que no dibujaste (el otro ojo, la otra oreja, los demás copos): [centro x, centro y, giro en grados, 1 si va en espejo o 0] de cada una, para calcarlas en la pieza de abajo. [] si no hay otra o si son hojas de follaje.`}

  /* 1. calcar todas las piezas */
  async traza(){this.aviso&&this.aviso('1 · Claude está dibujando cada pieza completa. Tarda unos minutos…');const g=this.foto(this.lienzo()),limpia=await this.blob(g);this.regla(g,0,0,this.W,this.H);
    const r=await this.ia(`Trabajas en el taller "Moldes y Diseños Gaby's": figuras de fieltro que se arman encimando piezas cortadas. De la foto de una figura terminada vas a sacar el MOLDE: el despiece, como lo hace Gaby en Procreate. Calcas la figura a línea y dibujas cada pieza suelta y completa.${this.nombre?` El modelo se llama "${this.nombre}".`:''}
Imagen 1: la foto con cuadrícula en píxeles. Imagen 2: la misma foto limpia.
Dibuja TODAS las piezas de fieltro, de ATRÁS hacia ADELANTE (primero las bases, al final lo que va hasta encima).
REGLAS
1. Donde la orilla se ve, cálcala sobre la foto: mismo lugar, mismo tamaño, misma forma. Mide con la cuadrícula.
2. Donde otra pieza la tapa, continúa el contorno por debajo como se corta la tela antes de armar: la cabeza sigue redonda bajo el gorro, el cuerpo llega hasta debajo de la cabeza, la oreja y el cuerno entran un poco bajo lo que los tapa. Nunca dejes una muesca con la forma de lo que va encima.
3. Pocas piezas, las que de verdad se cortan. No partas una pieza por sombras, costuras, brillos, bordados ni estampado: eso va en "lineas". Una bufanda de tela estampada es una pieza por cada tramo, color Estampado.
4. Piezas iguales o en espejo (dos orejas, dos patas, dos cuernos, hojas, copos): se dibujan UNA vez, la que mejor se vea, con la cantidad total. Si son claramente de otro tamaño o forma, van aparte. Un follaje de muchas hojas es la base lisa más UNA hoja por cada forma y color, con cantidad aproximada.
5. Ojos por capas, cada una su pieza: blanco del ojo, iris o "int. de ojo", pupila y brillo, según se vean. Pestañas de fieltro, pieza aparte; bordadas, en "lineas".
6. Que no falte nada. Recorre parte por parte: base; cuerpo, patas, plantas; cabeza, orejas y su interior, cuernos, pelo o copete; gorro, su orilla y su borla; ojos, trompa o pico, nariz, boca, cachetes; ropa, bufanda, moños; y cada adorno con sus partes.
7. Los letreros, logos, colibríes, flores de colores y números que estén encimados en la foto son marca de agua: no son piezas. Imagina lo que tapan. Tampoco el fondo, las cuentas, las perlas ni los hilos.
CAMPOS de cada pieza
- id: 1, 2, 3… de atrás hacia adelante.
${this.campos}
${this.ejemplos?`Así ha nombrado Gaby en moldes anteriores:\n${this.ejemplos}\n`:''}${this.correcciones?`Correcciones de Gaby: ${this.correcciones}\n`:''}Responde SOLO JSON:
{"piezas":[{"id":1,"figura":"Corona","nombre":"Corona","color":"Verde bandera","cantidad":2,"nota":"rellenar","ovalo":[700,700,600,600,0],"hueco":[700,700,350,350,0],"lineas":[],"copias":[]},{"id":2,"figura":"Reno","nombre":"Cabeza","color":"Camello","cantidad":1,"nota":"","d":"M500 400 C520 300 700 300 720 400 C740 520 480 520 500 400 Z","lineas":["M560 450 C600 480 640 480 660 450"],"copias":[]},{"id":3,"figura":"Reno","nombre":"Ojo","color":"Blanco","cantidad":2,"nota":"","ovalo":[570,430,20,24,0],"lineas":[],"copias":[[650,430,0,1]]}]}`,[await this.blob(g),limpia],r=>r&&Array.isArray(r.piezas)&&r.piezas.length>1);
    for(const o of r.piezas){const p=this.pieza(o);if(p)this.P.push(p);else if(o&&o.nombre)this.dudas.push(`«${String(o.nombre).slice(0,50)}» no se pudo trazar: revísala`)}
    if(!this.P.length)throw{code:'invalid_json'};this.meta();this.anota(this.P.length+' piezas trazadas')}

  // todas las piezas en su lugar: cada una y, enseguida, sus copias
  armada(){return this.P.flatMap(p=>[p,...p.copias.map(([X,Y,g=0,e=0])=>{const m=p.lleno,cx=m.x+m.w/2,cy=m.y+m.h/2,t=g*Math.PI/180,c=Math.cos(t),s=Math.sin(t),k=e?-1:1,mv=l=>l.map(q=>q.map(([x,y])=>{const u=(x-cx)*k,v=y-cy;return[X+u*c-v*s,Y+u*s+v*c]})),curvas=mv(p.curvas);return{...p,curvas,lineas:mv(p.lineas),lleno:Masc.deCurvas(curvas),copia:true}})])}
  // lo que se calca adentro de una pieza: las líneas a la vista de todo lo que lleva encima
  calco(p,A){const yo=A.indexOf(p),den=Masc.adelgaza(p.lleno,1.5)||p.lleno,enc=A.slice(yo+1).filter(q=>Masc.cruce(p.lleno,q.lleno)>0),out=[];
    enc.forEach((q,i)=>{const tapa=enc.slice(i+1).filter(z=>Masc.cruce(z.lleno,q.lleno)>0).map(z=>Masc.adelgaza(z.lleno,1.2)||z.lleno);
      for(const L of [...q.curvas.map(c=>[...c,c[0]]),...q.lineas]){let cur=[];const fin=()=>{if(cur.length>1)out.push(cur);cur=[]};for(const z of this.densa(L)){const X=Math.floor(z[0]),Y=Math.floor(z[1]);if(Masc.ve(den,X,Y)&&!tapa.some(t=>Masc.ve(t,X,Y)))cur.push(z);else fin()}fin()}});
    return out.filter(L=>{let n=0;for(let i=1;i<L.length;i++)n+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);return n>8})}
  // puntos cada 4 px a lo más, para cortar la línea justo donde algo la tapa
  densa(L){const o=[L[0]];for(let i=1;i<L.length;i++){const [a,b]=L[i-1],[c,d]=L[i],n=Math.ceil(Math.hypot(c-a,d-b)/4);for(let k=1;k<=n;k++)o.push([a+(c-a)*k/n,b+(d-b)*k/n])}return o}

  /* la figura armada con las piezas: lo de adelante tapa lo de atrás, así sale el dibujo a línea limpio */
  dibujo(g,grosor=2.4){g.lineJoin=g.lineCap='round';for(const p of this.armada()){const c=this.camino(p.curvas);g.fillStyle='#fff';g.fill(c,'evenodd');g.strokeStyle='#111';g.lineWidth=grosor;g.stroke(c);g.lineWidth=grosor*.6;g.stroke(this.camino(p.lineas,false))}return g}
  // la foto con el contorno de cada pieza encima y su número
  encima(x,y,w,h,lado){const g=this.foto(this.lienzo(x,y,w,h,lado)),k=g.k;g.lineJoin='round';this.armada().forEach(p=>{g.setLineDash(p.copia?[7/k,5/k]:[]);const c=this.camino(p.curvas),col=`hsl(${(p.id*137)%360} 100% 55%)`;g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3.6/k;g.stroke(c);g.strokeStyle=col;g.lineWidth=2/k;g.stroke(c)});g.setLineDash([]);
    this.regla(g,x,y,w,h);g.textAlign='center';g.textBaseline='middle';g.font=`800 ${14/k}px sans-serif`;for(const p of this.P){const v=this.P.slice(this.P.indexOf(p)+1).filter(q=>q.lleno.n<p.lleno.n&&Masc.cruce(q.lleno,p.lleno)>0).map(q=>q.lleno);const m=_M.centro(p.lleno,v);if(m[0]<x||m[1]<y||m[0]>x+w||m[1]>y+h)continue;const t=g.measureText(p.id).width+6/k;g.fillStyle='#000';g.fillRect(m[0]-t/2,m[1]-9/k,t,18/k);g.fillStyle='#fff';g.fillText(p.id,m[0],m[1])}return g}

  /* 2. comparar contra la foto y corregir; regresa cuántos cambios hubo */
  async corrige(v){const {W,H}=this;this.aviso&&this.aviso(`2 · Comparando el dibujo con la foto (vuelta ${v})…`);
    const im=[await this.blob(this.foto(this.lienzo())),await this.blob(this.dibujo(this.lienzo()))];for(const [x,y] of [[0,0],[.45,0],[0,.45],[.45,.45]])im.push(await this.blob(this.encima(x*W,y*H,.55*W,.55*H,1300)));
    const r=await this.ia(`Trabajas en el taller "Moldes y Diseños Gaby's". Ya calcamos las piezas de fieltro de esta figura. Eres la revisora: a un molde le puede faltar una sola pieza y ya está MAL.
Imagen 1: la foto. Imagen 2: el dibujo a línea que sale al armar nuestras piezas. Imágenes 3 a 6: la foto por partes y de cerca, con el contorno de cada pieza encima, su número y la cuadrícula en píxeles de la foto completa (${W} × ${H}).
Piezas, de atrás hacia adelante:
${this.P.map(p=>`${p.id}. ${p.nombre}${p.figura?' ('+p.figura+')':''}, ${p.color||'sin color'}, ${p.cant} pzas · caja x ${p.lleno.x}–${p.lleno.x+p.lleno.w}, y ${p.lleno.y}–${p.lleno.y+p.lleno.h}${this.cruza(p)?' · OJO: su contorno se cruza consigo mismo y no se puede cortar, vuelve a trazarlo':''}`).join('\n')}
Revisa pieza por pieza:
- Donde la orilla se ve en la foto, ¿el contorno cae encima de ella? Si se separa a simple vista, vuelve a trazar la pieza completa midiendo con la cuadrícula.
- ¿Lo tapado sigue con naturalidad, sin muescas? ¿La forma es la que se cortaría?
- ¿Falta alguna pieza de la foto? ¿Sobra alguna, está repetida o en realidad es bordado, brillo, letrero o marca de agua? ¿Nombre, color y cantidad están bien?
Las piezas iguales van una sola vez en la lista a propósito y las demás están en "copias" (contorno punteado, sin número): no las agregues otra vez, sólo cuida su cantidad y su lugar. Lo que ya está bien no lo menciones.${this.correcciones?`
Correcciones de Gaby: ${this.correcciones}`:''}
CAMPOS
${this.campos}
En "cambios" pon el id y sólo los campos que cambian. En "nuevas", todos los campos y "despues_de": id de la pieza que queda justo debajo (0 si va hasta atrás). En "quitar", los id que sobran.
Responde SOLO JSON: {"cambios":[{"id":4,"d":"M… Z"}],"nuevas":[{"figura":"Reno","nombre":"Copete","color":"Café","cantidad":1,"nota":"","d":"M… Z","lineas":[],"copias":[],"despues_de":7}],"quitar":[]}`,im,r=>r&&(Array.isArray(r.cambios)||Array.isArray(r.nuevas)||Array.isArray(r.quitar)));
    let n=0;for(const o of r.cambios||[]){const i=this.P.findIndex(p=>p.id===+(o&&o.id));if(i<0)continue;const q=this.pieza(o,this.P[i]);if(q){this.P[i]=q;n++}}
    for(const o of r.nuevas||[]){const q=this.pieza(o);if(!q)continue;const i=+o.despues_de===0?-1:this.P.findIndex(p=>p.id===+o.despues_de);this.P.splice(+o.despues_de===0?0:i<0?this.P.length:i+1,0,q);this.meta();n++;this.anota('faltaba: '+q.nombre)}
    for(const id of r.quitar||[]){const i=this.P.findIndex(p=>p.id===+id);if(i>=0&&this.P.length>2){this.anota('sobraba: '+this.P[i].nombre);this.P.splice(i,1);n++}}
    this.anota(`vuelta ${v}: ${n} correcciones`);return n}

  async correr(){await this.traza();let n=0;for(let v=1;v<=2;v++){try{n=await this.corrige(v)}catch(e){if(e&&['cancelled','bad_key','sin_saldo','no_ai','not_granted'].includes(e.code))throw e;this.anota('sin revisión: '+(e&&e.code||e));this.dudas.push('La última revisión no terminó: compara el molde con la foto');n=0}if(!n)break}
    if(n>6)this.dudas.push('La IA todavía corrigió varias piezas en la última vuelta: compara el molde con la foto');
    for(const p of this.P)if(this.cruza(p))this.dudas.push(`${p.nombre}: su línea se cruza, arréglala antes de cortar`);
    return this.salida()}
  salida(){const {W,H}=this;let x0=0,y0=0,x1=W,y1=H,t=1e9,u=-1e9;for(const p of this.P)for(const L of p.curvas)for(const [x,y] of L){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);t=Math.min(t,y);u=Math.max(u,y)}
    const dx=Math.ceil(-x0),dy=Math.ceil(-y0),m=l=>l.map(q=>q.map(([x,y])=>[x+dx,y+dy]));
    const A=this.armada(),piezas=this.P.map(p=>({nombre:p.nombre,figura:p.figura,color:p.color,cant:p.cant,nota:p.nota,capas:m(p.curvas),guias:[],lineas:m([...p.lineas,...this.calco(p,A)]),duda:'',copias:p.copias.map(([x,y,...z])=>[x+dx,y+dy,...z]),cc:[p.lleno.x+p.lleno.w/2+dx,p.lleno.y+p.lleno.h/2+dy]}));
    return{W:Math.ceil(x1)+dx,H:Math.ceil(y1)+dy,dx,dy,foto:[W,H],alto:u-t,piezas,dudas:this.dudas,log:this.log}}
}
