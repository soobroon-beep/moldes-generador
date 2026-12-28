// Ejecutar con node prueba-vectorial.cjs. Sin fotos ni IA: trazos, copias, calco y cruces del método para Claude.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ctx={console,setTimeout,document:{}};vm.createContext(ctx);
vm.runInContext(['motor.js','dibujo.js','vectorial.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\nthis.V=Vectorial;this.T=trazoAPuntos;this.M=Masc',ctx);
const {V,T}=ctx,nuevo=()=>new V({img:{naturalWidth:1000,naturalHeight:500},colores:['Rojo','Blanco']});
let q=T('M10 10 L110 10 L110 60 L10 60 Z');assert.equal(q.length,1);assert.equal(q[0].map(p=>p.join()).join(' '),['10,10','110,10','110,60','10,60'].join(' '));assert(q[0].cerrado);
assert.deepEqual([...T('m10 10 h100 v50 h-100 z')[0].at(-1)],[10,60]);
q=T('M0 0 C0 50 100 50 100 0 S200 -50 200 0')[0];assert.deepEqual([...q.at(-1)],[200,0]);assert(q.length>30);
assert.throws(()=>T('M0 0 A5 5 0 0 1 9 9'));assert.throws(()=>T('M0 0 L5'));
const v=nuevo();assert.equal(v.W,1400);assert.equal(v.H,700);
const cara=v.pieza({nombre:'Cara',color:'Rojo',cantidad:1,ovalo:[400,300,200,200,0]}),ojo=v.pieza({nombre:'Ojo',color:'Blanco',cantidad:2,ovalo:[330,280,30,40,0],copias:[[470,280,0,1]]});
assert(Math.abs(cara.lleno.n/(Math.PI*4e4)-1)<.02);assert.equal(v.pieza({nombre:'x',d:'M1 1'}),null);assert.equal(v.pieza({nombre:'x',color:'Inventado',ovalo:[9,9,5,5]}).color,'');
const aro=v.pieza({nombre:'Corona',ovalo:[400,300,200,200],hueco:[400,300,100,100]});assert(Math.abs(aro.lleno.n/(Math.PI*3e4)-1)<.02);
v.P=[cara,ojo];v.meta();const A=v.armada();assert.equal(A.length,3);assert(Math.abs(A[2].lleno.x+A[2].lleno.w/2-470)<2);
const r=v.salida();assert.equal(r.piezas.length,2);assert(r.piezas[0].lineas.length>=2,'la cara lleva calcados los dos ojos');assert.equal(r.piezas[1].cant,2);
const x0=r.piezas[0].lineas.flat().map(p=>p[0]);assert(Math.min(...x0)<305&&Math.max(...x0)>495);
assert.equal(v.cruza(cara),false);assert.equal(v.cruza(v.pieza({nombre:'8',d:'M0 0 L100 100 L100 0 L0 110 Z'})),true);
const s=v.pieza({ovalo:[330,280,50,50]},ojo);assert.equal(s.nombre,'Ojo');assert.equal(s.cant,2);assert.equal(s.copias.length,1);
console.log('vectorial: todo bien');
