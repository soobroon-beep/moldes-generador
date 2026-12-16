// Registro de un conjunto por su distribución de colores. Sin números, texto ni nombres de archivo.
function ubicarConjunto(im){
  const c=document.createElement('canvas'),k=360/Math.max(im.naturalWidth,im.naturalHeight);
  const W=c.width=Math.max(1,Math.round(im.naturalWidth*k)),H=c.height=Math.max(1,Math.round(im.naturalHeight*k));
  const g=c.getContext('2d');g.drawImage(im,0,0,W,H);
  const d=g.getImageData(0,0,W,H).data;
  let mejor=null;
  for(const [id,[ancho,cx,cy,m]] of muestrasFieltro.entries()){
    const base=Math.min(W/ancho,H/520);
    function probar(x,y,s,ang){
      const a=Math.cos(ang)*s,b=Math.sin(ang)*s;
      let aciertos=0,total=0;
      for(let i=0;i<m.length;i+=5){
        const u=m[i]-cx,v=m[i+1]-cy;
        const l=Math.round(x+a*u-b*v),t=Math.round(y+b*u+a*v);
        if(l<0||l>=W||t<0||t>=H)continue;
        const j=4*(t*W+l),r=d[j]-m[i+2],verde=d[j+1]-m[i+3],azul=d[j+2]-m[i+4];
        const luz=(r+verde+azul)/3;
        const e=(r-luz)**2+(verde-luz)**2+(azul-luz)**2+.27*luz*luz;
        total+=Math.max(0,1-e/4100);
        if(e<2900)aciertos++;
      }
      const score=(total+aciertos)*2.5/m.length;
      if(!mejor||score>mejor.score)mejor={id,a,b,x,y,cx,cy,W,H,score};
    }
    for(const z of [1,1.08,1.18,1.3,1.44,.93,.84,.74]){
      const s=base*z;
      for(let dx=-4;dx<=4;dx++)for(let dy=-6;dy<=6;dy++)
        probar(W/2+(cx-ancho/2+dx*13)*s,H/2+(cy-260+dy*14)*s,s,0);
    }
    if(mejor?.id===id&&mejor.score>.43){
      for(const paso of [6,2]){
        const {x,y,a,b}=mejor;
        for(const giro of [-.08,-.04,0,.04,.08])for(const z of [-1,0,1])
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)
          probar(x+dx*paso*base,y+dy*paso*base,Math.hypot(a,b)*(1+z*paso/150),Math.atan2(b,a)+giro*paso/6);
      }
    }
  }
  return mejor?.score>.695?mejor:null;
}
function perfilPieza(clave){
  const p=perfilesFieltro[clave];
  return Array.from({length:p.length/2},(_,j)=>[p[j*2]/1000,p[j*2+1]/1000]);
}
function piezasTaller(reg,W,H){
  const piezas=[];
  const {x,y,cx,cy,a,b}=reg;
  function transformar(q){
    return q.map(([i,j])=>[(x+(i-cx)*a-(j-cy)*b)*W/reg.W,(y+(i-cx)*b+(j-cy)*a)*H/reg.H]);
  }
  function curva(d,abierta=false){
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d','M'+d+(abierta?'':'Z'));
    const l=p.getTotalLength(),n=Math.min(380,Math.max(48,Math.ceil(l*1.8)));
    return Array.from({length:n},(_,j)=>{const q=p.getPointAtLength(l*j/(abierta?n-1:n));return [q.x,q.y]});
  }
  function forma(id,u,v,w,h,grados=0){
    const t=grados*Math.PI/180;
    // Escala uniforme: una rotación o una oclusión no debe ensanchar la pieza.
    if(id){
      const razon=proporcionFieltro[id],largo=Math.max(w,h);
      w=largo*Math.min(1,razon);h=largo/Math.max(1,razon);
    }
    const q=id?perfilPieza(id):Array.from({length:96},(_,i)=>[.5+.5*Math.cos(i*Math.PI/48),.5+.5*Math.sin(i*Math.PI/48)]);
    return q.map(([x,y])=>[u+(x-.5)*w*Math.cos(t)-(y-.5)*h*Math.sin(t),v+(x-.5)*w*Math.sin(t)+(y-.5)*h*Math.cos(t)]);
  }
  const oval=(...a)=>forma(null,...a);
  function pieza(nombre,color,cant,q,guias=[],lineas=[],nota='',huecos=[]){
    if(typeof q==='string')q=curva(q);
    piezas.push({nombre,color,cant,nota,capas:[q,...huecos].map(transformar),guias:guias.map(transformar),
      lineas:lineas.map(d=>transformar(typeof d==='string'?curva(d,true):d))});
    return q;
  }
  const B='Blanco',R='Rojo',A='Azul eléctrico',N='Negro',C='Camello',P='Carne',Y='Amarillo girasol';
  if(!reg.id){
    const base=Array.from({length:360},(_,i)=>{
      const t=i*Math.PI/180,r=1+.037*Math.cos(12*t);
      return [173+159*r*Math.cos(t),216+158*r*Math.sin(t)];
    });
    // Silueta de la primera hoja. La línea inferior continúa debajo del bigote.
    const cara=curva('192 158 C183 57 219 31 280 19 C384 -10 472 36 516 142 C561 252 571 471 426 628 Q410 649 393 635 Q359 608 313 650 Q264 684 223 626 Q194 573 197 414')
      .map(([u,v])=>[98+v*.19,247-(u-192)*.19]);
    const ojos=curva('174 233 C172 206 192 202 198 216 Q201 224 197 236 Q185 232 174 233'),iris=forma('192_7',185,223,20,18,-90);
    const pup=forma('192_4',182,225,14,14,-90),nariz=oval(161,237,17,12);
    const bigote=forma('191_0',157,251,76,47,-14);
    const barba=curva('61 202 Q53 182 81 161 Q134 127 205 151 Q261 163 269 212 L266 217 L276 216 L271 226 Q288 247 266 265 Q284 301 257 324 L249 321 Q246 339 220 338 Q182 369 147 345 Q122 358 104 335 Q70 327 75 301 Q44 288 57 262 L48 263 Q45 242 58 231 Q46 217 61 202');
    pieza('Corona','Verde lima',1,base,[barba],['173 54 V378','15 216 H331'],'Base completa');
    pieza('Barba',B,1,barba,[cara],['74 245 C88 264 101 283 136 276','197 269 C236 278 257 246 250 220']);
    pieza('Cara de Santa',P,1,cara,[ojos,nariz],['130 228 Q140 214 154 229','133 229 Q141 221 151 230','131 227 L124 225','130 229 L122 230','192 215 L196 207','196 217 L203 210','197 222 L204 218','125 211 Q134 202 145 208','178 203 Q190 198 201 209','122 239 Q130 229 152 238','169 238 Q188 231 203 242']);
    pieza('Gorro',R,1,'78 157 Q112 78 193 89 C250 92 279 123 265 192 Q260 217 280 219 C281 242 248 230 233 215 Q177 141 78 157');
    pieza('Orilla del gorro',B,1,'60 204 C63 140 135 117 182 125 C182 168 243 178 252 227 Q249 239 228 240 C199 205 165 188 123 202 Q94 204 78 220 Q62 219 60 204');
    const pom=Array.from({length:176},(_,j)=>{const t=j*Math.PI/88,k=1+.047*Math.cos(11*t);return [282+26*k*Math.cos(t),225+28*k*Math.sin(t)]});
    pieza('Borla',B,2,pom);
    pieza('Copete',B,2,forma('189_1',159,192,26,22,45));
    pieza('Ceja',B,4,forma('189_0',133,195,24,36,51));
    pieza('Ojo',B,1,ojos);pieza('Iris','Verde lima',1,iris);
    const destellos=[oval(185,220,4.3,4.3),oval(180,227,2.6,2.6),oval(185,228,2.3,2.3),forma('192_11',179,222,5,2.5,65)];
    pieza('Pupila',N,1,pup,destellos);
    destellos.forEach((q,i)=>pieza('Brillo '+(i+1),B,2,q));
    pieza('Boca',P,1,'142 248 Q158 232 172 247 L164 260 Q148 264 142 248');
    pieza('Interior de boca',R,1,'146 248 Q155 239 166 247 L161 256 Q151 256 146 248');
    pieza('Lengua','Rosa',1,forma('184_10',155,252,8,4));
    pieza('Bigote',B,2,bigote);
    pieza('Manga',R,1,'51 307 Q58 276 83 265 Q111 274 129 306 Q119 328 102 340 Q74 334 51 307');
    pieza('Puño',B,1,'73 261 C83 244 101 261 108 278 C119 293 146 288 134 307 C114 336 57 289 73 261');
    const baston=curva('51 225 C54 208 68 199 83 210 L220 320 C234 332 216 353 201 341 L74 232 C68 227 65 232 73 241 C84 256 56 263 51 241 Q48 233 51 225');
    const franjas=[2,3,2,3,2,3,2,3].map((v,i)=>forma('184_'+v,81+i*16.7,224+i*13.4,15,28,10));
    pieza('Bastón',B,2,baston,[],franjas.map(q=>q.concat([q[0]])));
    franjas.forEach((q,i)=>pieza('Franja '+(i+1),R,1,q));
    pieza('Curva del bastón',R,1,'53 225 Q67 235 74 231 L76 241 Q65 248 53 238');
    pieza('Guante',A,2,'92 288 C75 270 91 247 111 243 C129 241 146 253 143 269 Q140 274 135 271 Q138 284 130 284 Q128 295 114 296 Q100 297 92 288',[],['117 259 Q128 251 135 255','125 267 Q131 261 140 264']);
    const dedos=curva('206 333 Q207 315 220 317 Q225 308 239 313 C254 296 271 308 264 331 Q266 350 247 348 Q243 361 227 354 Q202 358 206 333');
    pieza('Dedos',A,2,dedos,[],['220 317 Q216 336 227 354','239 313 C233 323 248 333 247 348']);
    const nudo=oval(169,312,19,21,-.45);
    pieza('Moño',R,2,'160 309 C123 268 95 306 137 331 Q162 348 170 324 Q196 317 196 286 C188 246 149 255 160 309',[nudo],['129 321 C119 298 141 293 163 319 Q158 341 135 321','168 305 Q160 261 181 271 C192 280 189 304 177 312']);
    pieza('Nudo',R,2,nudo);
    pieza('Lazo corto',R,2,'177 313 C202 298 228 288 252 298 L245 305 L246 317 C218 308 212 334 182 323');
    pieza('Lazo largo',R,2,'169 316 Q179 358 194 363 L200 354 L209 357 Q186 332 183 315');
    pieza('Hoja','Verde',25,forma('190_0',91,167,29,14,-80));
    pieza('Cereza',R,28,oval(84,181,13,13));
  }else{
    (reg.id===2?pinoMusical:patronPino)({pieza,forma,curva,oval,B,R,N,P,C,A,Y});
  }
  return piezas;
}

function patronPino({pieza,forma,curva,oval,B,R,N,P,C,A,Y}){
  const pi='Verde pino',az='Azul neón',ar='Arena',rosa='Rosa brisa';
  const perf=(n,...a)=>forma('193_'+n,...a);
  const estrella=curva('185 70 Q188 63 191 71 L194 77 Q211 76 203 84 L198 88 Q202 103 193 98 L187 94 Q168 107 176 88 Q159 74 181 77');
  const mitad='188 85 Q152 108 151 131 Q146 144 160 148 Q121 162 120 196 Q117 206 127 211 Q90 224 96 253 Q96 261 108 263 Q73 281 69 303 Q56 350 89 363 Q81 406 106 436 Q148 457 188 455';
  const lado=curva(mitad,true);
  const arbol=lado.concat(lado.slice(1,-1).reverse().map(([x,y])=>[376-x,y]));
  pieza('Pino',pi,2,arbol,[],['188 91 L188 450'],'Unir frente y respaldo');
  pieza('Estrella',Y,2,estrella,[],['188 70 L188 84 L177 96','174 80 L188 84 L202 80','188 84 L199 95']);
  const nieve=[
    perf(28,189,109,27,18),curva('160 156 Q166 145 176 149 Q190 141 201 148 Q213 145 221 156 Q211 163 204 159 Q195 166 188 160 Q175 165 172 159 Q164 161 160 156'),perf(11,191,200,22,119,-90),
    perf(3,190,247,24,162,-90),curva('83 301 Q105 287 125 296 Q146 290 167 297 Q175 303 168 310 Q196 316 183 331 C174 341 160 330 143 319 Q130 313 125 321 Q114 328 104 315 Q85 318 83 301'),
    perf(38,274,332,36,101,15),perf(25,252,430,91,41),
    perf(14,175,432,98,37),perf(22,131,439,72,25)
  ];
  nieve.forEach((q,i)=>pieza('Nieve de pino '+(i+1),B,1,q));
  pieza('Galleta',C,12,perf(33,188,139,18,29,-84),[],['179 138 l2 1','187 136 l2 2','195 138 l2 2','187 142 l2 1']);
  pieza('Cereza',R,48,oval(171,170,9,9));
  pieza('Capacillo','Estampado',12,perf(26,137,248,23,17,20),[],[],'Combinar colores');
  pieza('Cubierta de cupcake',B,6,'124 245 Q120 240 126 238 Q126 233 132 234 Q140 227 144 235 Q152 237 148 244 Q147 249 138 247 Q131 250 124 245');
  pieza('Cubierta de cupcake',Y,3,curva('102 428 Q105 413 116 417 Q126 415 128 426 Q119 433 102 428'));
  pieza('Cubierta de cupcake','Café',3,curva('252 431 Q255 416 266 420 Q276 418 278 429 Q269 436 252 431'));
  pieza('Cuerpo de galleta',R,1,'155 344 L177 331 Q185 346 197 331 L223 343 C209 362 239 382 213 397 Q187 421 155 397 Q141 384 155 344');
  pieza('Adorno del cuerpo',B,1,perf(8,185,362,44,16,87));
  pieza('Brazo derecho',R,1,curva('137 341 Q153 350 168 343 Q170 365 153 367 Q134 365 137 341'));
  pieza('Manga izquierda',R,1,perf(35,221,346,25,36,38));
  pieza('Orilla manga der.',B,1,perf(31,151,339,27,19,41));
  pieza('Orilla manga izq.',B,1,perf(31,232,330,28,19,40));
  pieza('Manita derecha',C,1,'140 338 C140 312 161 316 164 330 Q153 327 140 338',[],['142 328 Q155 322 161 327']);
  pieza('Manita izquierda',C,1,curva('222 323 Q227 310 239 314 Q254 318 240 337 Q230 326 222 323'));
  pieza('Glaseado de mano',B,2,curva('141 325 Q146 323 151 327 Q157 330 162 330 L161 334 Q153 333 150 330 Q144 327 141 329'));
  const ojoi=curva('166 313 Q174 311 178 317 Q180 322 176 327 Q169 325 165 326 Q167 320 166 313'),ojod=ojoi.map(([x,y])=>[367-x,y]);
  const perfil=curva('252 914 Q180 961 178 1078 C176 1157 195 1206 232 1235 Q314 1232 367 1133 Q424 1016 303 935 Q276 916 252 914')
    .map(([u,v])=>[184+(1074-v)*.19,344+(u-384)*.19]);
  const nariz=oval(184,330,5,3);
  pieza('Carita',C,1,perfil,[ojoi,ojod,nariz],['162 312 Q169 305 175 312','189 312 Q197 305 203 310','164 317 l-4 -3','201 317 l4 -4','180 335 Q184 340 188 334','178 334 l3 -1']);
  pieza('Glaseado de carita',B,1,curva('153 312 Q158 313 162 306 Q167 297 173 300 Q182 304 185 298 Q190 294 198 302 Q201 306 207 305 Q214 304 215 314 L212 315 Q212 308 207 309 Q199 311 195 304 Q190 299 187 303 Q183 308 173 304 Q169 302 165 308 Q160 317 154 316'));
  for(const [lado,xx,oj] of [['izq.',172,ojoi],['der.',195,ojod]]){
    const iris=oval(xx,320,9,11),pup=oval(xx,320,6,9),brillo=oval(xx+1,319,2.7,2.7);
    pieza('Ojo '+lado,B,1,oj,[iris]);pieza('Iris '+lado,az,1,iris,[pup]);pieza('Pupila '+lado,N,1,pup,[brillo]);
  }
  pieza('Brillo',B,2,oval(173,319,2.7,2.7));pieza('Nariz',C,1,nariz);
  pieza('Boca',N,1,'181 336 Q184 337 187 335 Q185 342 181 336');pieza('Lengua',rosa,1,oval(184,338,2,1));
  pieza('Gorrito',R,1,'133 314 C132 260 166 245 192 255 Q212 249 219 282 Q203 275 179 288 Q145 294 133 314');
  pieza('Orilla de gorro',B,1,'145 307 C150 275 217 245 225 303 L218 317 Q191 283 155 318');
  pieza('Borla de gorro',ar,2,perf(43,133,315,18,18));
  const suelaI=perf(24,148,412,21,31,-31),suelaD=perf(23,221,407,24,29,17);
  pieza('Pierna izquierda',R,2,'155 423 C143 430 125 399 134 386 Q143 368 161 385 Q174 396 155 423',[suelaI],['141 391 Q151 383 164 393']);
  pieza('Pierna derecha',R,2,'211 418 C199 408 201 377 220 375 Q244 367 242 400 Q236 425 211 418',[suelaD],['211 388 Q225 379 237 390']);
  pieza('Suela izquierda',ar,1,suelaI);pieza('Suela derecha',ar,1,suelaD);
  const caja=curva('156 382 L196 363 L213 383 L215 425 L174 441 L158 422');
  pieza('Regalo',az,2,caja,[],['156 382 L173 399 L213 383','173 399 L174 441']);
  pieza('Listón vertical',Y,2,curva('178 371 L185 369 L193 433 L186 436'));
  pieza('Listón horizontal',Y,2,curva('157 399 L212 379 L214 387 L158 407'));
  pieza('Pingüino',N,1,'83 362 Q91 344 105 364 C119 363 121 412 104 414 Q81 409 83 393 Q76 389 83 362');
  pieza('Frente pingüino',B,1,'88 362 Q96 344 106 367 C120 371 112 388 108 393 Q120 407 105 412 Q90 411 93 392 Q83 380 88 362',[],['97 363 q4 -4 6 1']);
  pieza('Aleta',N,2,perf(55,99,388,11,21,54));
  pieza('Gorro pingüino',rosa,1,'80 399 Q63 357 84 347 C96 338 114 345 113 358 Q82 345 85 399');
  pieza('Orilla de gorro',rosa,1,curva('75 379 Q70 350 97 344 Q97 349 100 351 Q81 354 84 382 Q77 384 75 379'));
  pieza('Borla pingüino',rosa,2,oval(84,397,10,10));
  pieza('Patita','Naranja',2,perf(61,107,407,8,16,90));pieza('Pico','Naranja',1,oval(107,365,6,4));
  pieza('Ojo pingüino',N,1,oval(101,363,2,3));
  pieza('Regalo pingüino','Naranja',2,'110 366 L120 360 L132 365 L131 385 L118 389 L108 382',[],['110 366 L120 371 L132 365','120 371 L118 389']);
  pieza('Capacillo del pay',R,1,perf(41,288,336,15,25,90));
  pieza('Pay',ar,1,curva('273 328 Q272 321 280 321 Q287 314 294 321 Q302 319 305 327 Q301 334 296 330 Q290 334 285 330 Q279 333 273 328'));
  pieza('Poste',B,2,'278 386 L301 386 L296 422 L273 422');
  pieza('Franja del poste',R,2,curva('276 403 L299 389 L298 397 L275 411'));
  pieza('Letrero',B,2,'249 352 L324 345 Q327 344 327 350 L324 389 L256 395');
  pieza('Nieve de letrero',B,1,'245 356 Q242 345 260 347 Q266 341 271 346 Q282 341 287 345 Q294 339 303 344 Q330 336 329 351 Q324 359 315 354 Q304 360 292 354 Q279 361 273 357 Q247 366 245 356');
  pieza('Remate de letrero',R,2,perf(19,285,391,9,9));
  const letras=[
    ['D','0 0 C22 -6 22 24 0 19','5 4 C14 3 14 16 5 15'],
    ['u',73],['l',87],['c',80],['e',81],
    ['N','0 20 L0 0 L4 0 L10 11 L10 0 L14 0 L14 20 L10 20 L4 9 L4 20'],
    ['a','10 4 L14 4 V20 H10 V18 C-2 26 -3 1 10 6','5 12 C5 8 9 8 9 12 C9 17 5 17 5 12'],['v',68],
    ['i','0 0 L5 0 L5 20 L0 20'],['d','10 0 H14 V20 H10 V18 C-2 26 -3 1 10 6','5 12 C5 8 9 8 9 12 C9 17 5 17 5 12']
  ];
  for(const [j,[letra,d,hueco]] of letras.entries()){
    const x=258+(j%5)*12,y=j<5?359:376;
    const cont=typeof d==='number'?perf(d,x+5,y+7,10,14):curva(d).map(([u,v])=>[x+u*.68,y+v*.7]);
    const huecos=hueco?[curva(hueco).map(([u,v])=>[x+u*.68,y+v*.7])]:[];
    pieza('Letra '+letra,N,'ad'.includes(letra)?2:1,cont,[],[],'',huecos);
  }
}

// Perfiles medidos en la lámina de muñecos músicos. La base se corta
// en doblez, por lo que se refleja solo el contorno exterior de cada mitad.
function pinoMusical({pieza,forma,curva,oval,B,R,N,A,Y}){
  const v='Verde bandera',m='Marfil',u='Morado',k='Verde lima';
  const q=(id,x,y,l,g=0)=>forma('211_'+id,x,y,l,l,g);
  function desplegar(id,x,y,l,rot){
    const media=q(id,x,y,l,rot),X=media.map(a=>a[0]),Y=media.map(a=>a[1]);
    const pliegue=Math.min(...X),tope=Math.max(...X),a=Math.min(...Y),b=Math.max(...Y);
    const ext=media.filter(([u])=>u>pliegue+.023*(tope-pliegue));
    // Recorrer la parte exterior entre los extremos del doblez en orden cíclico.
    let salto=-1,ini=0;
    ext.forEach(([u,v],i)=>{const o=ext[(i+1)%ext.length],d=Math.hypot(u-o[0],v-o[1]);if(d>salto){salto=d;ini=i+1}});
    const perfil=ext.slice(ini).concat(ext.slice(0,ini)).map(([u,v])=>[x+u-pliegue,v]);
    if(perfil[0][1]>perfil.at(-1)[1])perfil.reverse();
    return [[x,a],...perfil,[x,b],...perfil.slice().reverse().map(([u,v])=>[2*x-u,v])];
  }
  pieza('Pino',v,2,desplegar(0,209,240,360,180),[],['209 67 V414'],'Base completa');
  pieza('Nieve',B,2,desplegar(1,212,431,158,0),[],['212 397 V463']);
  const rama=['207 34 L206 8','206 20 L197 12','206 20 L215 12'];
  pieza('Bola',B,2,q(3,207,36,69),[],rama);
  pieza('Rama de copo',v,5,q(35,209,21,33,-90));
  pieza('Centro de copo',R,2,oval(207,36,10,10));
  const copo=Array.from({length:36},(_,i)=>{const t=i*Math.PI/18,r=[16,9,11,7,11,9][i%6];return[189+r*Math.cos(t),267+r*Math.sin(t)]});
  pieza('Copo','Estampado',12,copo,[],[],'Combinar colores');
  pieza('Nota musical',N,4,'140 176 Q134 171 142 166 L137 144 L155 137 L163 154 Q167 160 160 161 Q153 160 158 154 L152 144 L143 147 L149 169 Q150 176 140 176');
  pieza('Nota doble',N,2,'190 306 Q189 302 194 302 L194 287 L208 287 L208 303 Q208 309 202 307 Q199 303 204 302 L204 292 L198 292 L198 305 Q193 310 190 306');
  pieza('Clave de sol',N,1,'104 429 Q97 417 103 416 Q112 419 107 430 L108 433 Q120 435 110 446 L112 452 Q111 460 104 456 Q102 451 107 452 Q110 454 107 447 Q89 443 104 429');
  function cara(n,x,y,ancho,alto,angulo,guiños){
    const p=n==='tambor'?q(16,x,y,ancho,0):n==='cantante'?q(7,x,y,ancho,-98):q(14,x,y,ancho,-75);
    const guia=oval(x+1,y+2,ancho*.07,alto*.065);
    const trazar=(u,v)=>[x+ancho*u,y+alto*v];
    const ojos=[-.19,.18].map(z=>oval(x+ancho*z,y-1,2.1,2.7));
    const lineas=[];
    for(const z of [-.19,.18]){
      lineas.push([trazar(z-.07,-.13),trazar(z,-.18),trazar(z+.07,-.14)]);
      if(guiños)lineas.push([trazar(z-.06,0),trazar(z,-.06),trazar(z+.06,0)]);
    }
    lineas.push([trazar(-.13,.15),trazar(0,.21),trazar(.14,.14)]);
    pieza('Cara '+n,B,1,p,[guia,...(guiños?[]:ojos)],lineas);
    pieza('Zanahoria '+n,'Naranja',1,curva((x-3)+' '+(y+1)+' q0 -4 5 -3 l'+(ancho*.2)+' 4 l-'+(ancho*.2)+' 3 q-6 0 -5 -4'));
  }
  pieza('Cuerpo tambor',B,1,oval(200,185,39,46));
  pieza('Abrigo azul',A,1,q(4,201,170,73,84));
  pieza('Orilla azul',B,1,q(23,199,202,74,0));
  pieza('Brazo azul',A,2,q(44,180,174,29,15));
  pieza('Mano tambor',B,2,q(46,198,168,16,-18));
  cara('tambor',203,122,56,42,.02,true);
  pieza('Gorro rojo',R,1,'160 94 Q192 62 220 91 L233 108 Q203 92 178 112 Q175 90 160 94');
  pieza('Cenefa roja',B,1,q(12,203,111,66,0));
  pieza('Borla roja',B,1,oval(162,92,8,8));
  pieza('Bufanda roja',R,1,'178 132 Q201 153 231 131 L228 147 Q199 164 179 147',[],['186 141 L187 149','197 146 L198 152','213 145 L216 151','223 139 L227 146']);
  pieza('Tambor','Vino',1,'205 167 L232 160 L239 183 L213 191',[],['206 170 L216 181 L221 169 L231 177 L234 165']);
  pieza('Aro tambor',m,2,oval(220,166,15,3,-.25));
  pieza('Baqueta','Camello',2,'190 185 L202 153 Q203 148 206 151 Q209 154 204 156 L193 186');
  pieza('Cuerpo coral',B,1,oval(116,358,54,50));
  pieza('Abrigo coral',R,1,'65 365 Q60 328 93 298 Q120 314 139 289 Q157 316 177 358 Q142 394 65 365');
  pieza('Brazo coral',R,2,q(17,90,342,35,65));
  pieza('Mano coral',B,2,q(38,107,344,21,90));
  cara('cantante',125,283,65,49,-.2,false);
  pieza('Gorro de lana','Camello',1,'87 286 C80 235 126 212 157 264 Q116 249 87 286',[],['99 267 Q93 247 107 241','117 256 Q114 237 107 241','137 252 Q132 240 113 238']);
  pieza('Cenefa uva',u,1,'87 280 Q110 240 159 264 L156 282 Q119 262 89 298');
  pieza('Bufanda uva',u,1,'80 307 Q108 331 155 294 L162 309 Q113 348 80 321',[],['94 310 L94 324','107 315 L110 327','132 309 L135 323','146 304 L152 316']);
  pieza('Tira de bufanda',u,1,'52 311 Q75 281 112 314 L107 326 Q83 313 55 330',[],['58 307 L62 323','64 303 L69 321']);
  pieza('Libro grande',m,2,'109 329 L131 325 L151 316 L162 353 L142 362 L119 366',[],['131 325 L142 362'],'Bordar notas');
  pieza('Cuerpo trompeta',B,1,oval(315,388,41,39));
  pieza('Abrigo verde',k,1,'278 376 Q290 336 285 327 L333 314 Q343 348 355 386 Q316 412 278 387');
  pieza('Brazo verde',k,2,q(14,322,366,33,40));
  pieza('Mano trompeta',B,2,q(50,313,354,16,0));
  cara('trompeta',307,323,55,45,.29,false);
  pieza('Gorro mostaza','Mostaza',1,'276 303 Q301 258 346 298 L356 324 Q332 300 322 321 Q307 291 276 303');
  pieza('Cenefa verde',k,1,'271 303 Q315 274 344 336 L329 348 Q305 292 278 318');
  pieza('Borla mostaza',B,1,oval(355,323,8,8));
  pieza('Trompeta','Dorado',1,'263 314 Q273 334 297 332 L298 337 Q277 336 261 347 Q252 334 263 314');
  pieza('Libro chico',m,2,'244 331 L260 346 L279 343 L286 372 L265 376 L250 366',[],['260 346 L265 376']);
  for(const [n,x,y,color] of [['rosa',236,269,'Rosa'],['naranja',195,379,'Naranja']]){
    const g=(...pts)=>curva(pts.map(([u,v])=>[x+u,y+v].join(' ')).join(' L'));
    pieza('Cuerpo pingüino '+n,N,1,oval(x,y+13,20,29));
    pieza('Pancita '+n,B,1,oval(x,y+23,15,15));
    pieza('Carita '+n,B,1,curva((x-17)+' '+y+' q1 -16 17 -9 q16 -9 18 9 q-4 11 -18 11 q-17 -1 -17 -11'),[],[[[x-8,y-1],[x-4,y-2]],[[x+4,y-2],[x+8,y-1]]]);
    pieza('Gorro '+n,color,1,curva((x-19)+' '+(y-6)+' q16 -43 48 -1 q-15 -9 -18 3 q-12 -8 -30 -2'));
    pieza('Cenefa '+n,n==='rosa'?k:Y,1,curva((x-20)+' '+(y-10)+' q20 -14 39 0 l0 7 q-22 -10 -39 1'));
    pieza('Pico '+n,'Naranja',2,g([-5,0],[0,-2],[6,1],[0,5]));
  }
  pieza('Aletas',N,4,q(28,248,291,23,-40));
  pieza('Patitas','Naranja',4,oval(190,421,8,3,.3));
  pieza('Borla de pingüino',B,2,oval(277,261,7,7));
  pieza('Ojo',N,8,oval(113,281,2,3));
  pieza('Brillo',B,8,oval(113,280,1,1));
}
