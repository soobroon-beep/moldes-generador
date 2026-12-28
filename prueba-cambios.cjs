// Ejecutar con node prueba-cambios.cjs. Sin fotos ni IA: cambios pequeños sobre un molde y reglas aprendidas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ctx={console,setTimeout,document:{}};vm.createContext(ctx);
vm.runInContext(['motor.js','dibujo.js','vectorial.js','cambios.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\nthis.C=Cambios;this.A=Aprende;this.V=Vectorial;this.M=Masc',ctx);
const {C,A,V,M}=ctx,colores=['Rojo','Blanco','Negro'];
// una cara sobre una base, con ojo (y su copia), boca bordada y una nariz
const v=new V({img:{naturalWidth:1000,naturalHeight:800},colores});
v.P=[{nombre:'Base',color:'Rojo',ovalo:[700,560,500,480]},{nombre:'Cara',color:'Blanco',ovalo:[700,560,300,300],lineas:['M600 700 C650 760 750 760 800 700']},{nombre:'Ojo',color:'Negro',cantidad:2,ovalo:[600,480,40,50],copias:[[800,480,0,1]]},{nombre:'Nariz',color:'Rojo',ovalo:[700,570,40,30]}].map(o=>v.pieza(o));v.meta();
const base=()=>v.salida().piezas.map((p,i)=>({num:i+1,name:p.nombre,color:p.color,qty:p.cant,nota:p.nota,capas:p.capas.map(c=>c.map(q=>[...q])),lineas:p.lineas,guias:[],copias:p.copias,cc:p.cc}));
const caja=c=>{const m=M.deCurvas(c);return[m.x,m.y,m.w,m.h]},cerca=(L,x,y,r=6)=>L.flatMap(l=>C.densa(l)).some(q=>Math.hypot(q[0]-x,q[1]-y)<r),igual=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const de=(r,n)=>r.piezas.find(p=>p.name===n),ap=r=>C.aplica(base(),r,{colores,tol:5}),P=base();
// agrandar la nariz: sólo cambia la nariz y su calco; ojos, boca y contornos quedan idénticos
let r=ap({cambios:[{n:4,escala:[1.5,1.5]}]});igual(de(r,'Base').capas,P[0].capas);igual(de(r,'Cara').capas,P[1].capas);igual(de(r,'Ojo'),P[2]);
let [x,y,w,h]=caja(de(r,'Nariz').capas);assert(Math.abs(w-120)<3&&Math.abs(h-90)<3);const cara=de(r,'Cara');
assert(cerca(cara.lineas,760,570),'el calco nuevo de la nariz');assert(!cerca(cara.lineas,740,570,4),'el calco viejo ya no está');assert(cerca(cara.lineas,560,480)&&cerca(cara.lineas,840,480),'los dos ojos siguen');assert(cerca(cara.lineas,700,745),'la boca sigue');assert(cerca(de(r,'Base').lineas,760,570)&&!cerca(de(r,'Base').lineas,740,570,4));
assert.equal(r.tocadas.length,1);assert.equal(r.fallos.length,0);
// quitar la nariz borra su calco; quitar la cara deja ver lo que lleva encima
r=ap({quitar:[4]});assert.equal(r.piezas.length,3);assert(!cerca(de(r,'Cara').lineas,740,570)&&!cerca(de(r,'Base').lineas,740,570));
r=ap({quitar:[2]});assert(!cerca(de(r,'Base').lineas,400,560),'sin el contorno de la cara');assert(cerca(de(r,'Base').lineas,560,480),'el ojo sigue calcado');assert(!cerca(de(r,'Base').lineas,700,745),'la boca se fue con la cara');
// nombre, color y cantidad no tocan la forma; un color que no existe se avisa
r=ap({cambios:[{n:3,nombre:'Pupila',cantidad:4,color:'Blanco'}]});igual(r.piezas[2].capas,P[2].capas);assert.equal(r.piezas[2].qty,4);assert.equal(r.piezas[2].color,'Blanco');assert.equal(ap({cambios:[{n:3,color:'Tornasol'}]}).fallos.length,1);
// pieza nueva: queda en su lugar, con su calco, y tapa lo de abajo
r=ap({nuevas:[{nombre:'Cachete',color:'Rojo',cantidad:2,ovalo:[540,640,40,30],despues_de:2}]});assert.equal(r.piezas.map(p=>p.name).join(),'Base,Cara,Cachete,Ojo,Nariz');assert(cerca(de(r,'Cara').lineas,500,640));
// trazos malos o en otro lado: la pieza queda como estaba y se avisa
for(const o of [{n:4,d:'M0 0 L9'},{n:4,ovalo:[100,100,30,30]},{n:4,d:'M660 540 L740 600 L740 540 L660 600 Z'}]){r=ap({cambios:[o]});igual(de(r,'Nariz').capas,P[3].capas);assert.equal(r.fallos.length,1);assert.equal(r.tocadas.length,0)}
// líneas de adentro
r=ap({cambios:[{n:2,quita_lineas:true}]});assert(!cerca(de(r,'Cara').lineas,700,745));assert(cerca(de(r,'Cara').lineas,740,570),'lo que va encima sigue calcado');assert(!cerca(de(r,'Base').lineas,700,745));
r=ap({cambios:[{n:2,agrega_lineas:['M650 400 L750 400']}]});assert(cerca(de(r,'Cara').lineas,700,400)&&cerca(de(r,'Base').lineas,700,400)&&cerca(de(r,'Cara').lineas,700,745));
// orden y unión
r=ap({cambios:[{n:4,despues_de:1}]});assert.equal(r.piezas.map(p=>p.name).join(),'Base,Nariz,Cara,Ojo');assert(!cerca(de(r,'Cara').lineas,740,570),'la nariz quedó debajo de la cara');
r=C.aplica(base(),{unir:[{piezas:[2,4],nombre:'Cara'}]},{colores});assert.equal(r.piezas.length,3);assert.equal(ap({unir:[{piezas:[3,4]}]}).fallos.length,1);
// el otro ojo (que sólo está calcado) cambia igual que el que se dibuja, y con contorno propio también
r=ap({cambios:[{n:3,escala:[1.5,1.5],mover:[-10,0]}]});for(const n of ['Cara','Base']){const l=de(r,n).lineas;assert(cerca(l,530,480,3)&&cerca(l,870,480,3),'los dos ojos crecen y se separan');assert(!cerca(l,560,480,4)&&!cerca(l,840,480,4),'los dos calcos viejos se fueron')}
r=ap({quitar:[3]});assert(!cerca(de(r,'Cara').lineas,560,480)&&!cerca(de(r,'Cara').lineas,840,480));
const tri=[[[0,0],[80,0],[0,40]]],esp=[[[300,0],[220,0],[300,40]]],ig=C.iguales(tri,[esp]);assert.equal(ig.copias[0][3],1);assert(M.iou(M.deCurvas(C.otras({capas:tri,cc:ig.cc,copias:ig.copias})[0]),M.deCurvas(esp))>.93);
// al quedar una sola de cada grupo de iguales no se pierde qué va encima
{const f=(x,g)=>({lleno:M.deCurvas([[[x,0],[x+g,0],[x+g,g],[x,g]]])}),o1=f(0,40),i1=f(5,20),o2=f(100,40),i2=f(105,20),g=new Map([[o2,[o1,o2]],[i1,[i1,i2]]]);assert(C.ordena([i1,o2],[o1,i1,o2,i2],p=>g.get(p))[0]===o2)}
// varios cambios en la misma respuesta
r=ap({cambios:[{n:2,mover:[20,0]},{n:4,mover:[20,0]}],quitar:[3]});assert.equal(r.piezas.length,3);assert(cerca(de(r,'Cara').lineas,760,570)&&!cerca(de(r,'Cara').lineas,740,570,4));assert(cerca(de(r,'Cara').lineas,720,745),'la boca se mueve con la cara');
// suavizar quita el temblor sin cambiar el tamaño ni comerse las puntas
const tiembla=Array.from({length:200},(_,i)=>{const t=i/200*2*Math.PI,q=200+(i%2?3:-3);return[400+q*Math.cos(t),400+q*Math.sin(t)]}),s=C.suaviza(tiembla,2);assert(s.every(q=>Math.abs(Math.hypot(q[0]-400,q[1]-400)-199)<3));
const cuadro=C.suaviza([[0,0],[200,0],[200,200],[0,200]],1);assert(cuadro.some(q=>Math.hypot(q[0]-200,q[1]-200)<2));
// reglas aprendidas
const l=[];A.agrega(l,{t:'Los cachetes van en círculo',nom:'Santa con gorro',etapa:'piezas'});A.agrega(l,{t:'los cachetes van en CÍRCULO'});assert.equal(l.length,1);for(let i=0;i<80;i++)A.agrega(l,{t:'regla '+i,etapa:i%2?'nombres':'rara'});assert.equal(l.length,60);
const m=[];A.agrega(m,{t:'Dibuja la barba completa',nom:'Santa grande',etapa:'tapado'});for(let i=0;i<30;i++)A.agrega(m,{t:'otra '+i,nom:'Reno'});assert.equal(A.elige(m,'Santas de navidad')[0].t,'Dibuja la barba completa');assert.equal(A.elige(m,'x',['tapado']).length,1);assert.equal(A.texto([]),'');assert.equal(A.junta(m,m.slice()),0);
console.log('cambios: todo bien');
