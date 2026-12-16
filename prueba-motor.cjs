// node prueba-motor.cjs · geometría del motor, sin fotos ni IA
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const c={console};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'motor.js'),'utf8')+';this.Masc=Masc;this.Motor=Motor',c);
const {Masc,Motor}=c,W=600,H=600;
const nuevo=()=>{const m=Object.create(Motor.prototype);Object.assign(m,{W,H,S:[],P:[],fondo:new Set(),bord:[],log:[],dudas:[],anota(){},px:new Uint8ClampedArray(W*H*4),R:{suave:()=>()=>[0,0,0]}});return m};
const circ=(x,y,r,n=200)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)]);
const pieza=(o)=>({nombre:'x',figura:'',color:'Rojo',cant:1,nota:'',rec:[1],caja:null,forma:'libre',tapada:true,igual:null,base:null,...o});
// 1. la curva de nivel conserva la forma
{const m=Masc.deCurvas([circ(200,200,60)]);const r=Masc.curvas(m,2)[0].map(([x,y])=>Math.hypot(x-200,y-200));assert(Math.min(...r)>59&&Math.max(...r)<61)}
// 2. un círculo medio tapado sale completo
{const M=nuevo(),todo=Masc.deCurvas([circ(300,300,100)]),tapa=Masc.deCurvas([[[300,150],[450,150],[450,450],[300,450]]]);const p=pieza({forma:'circulo',vis:Masc.quita(todo,tapa)}),q=pieza({vis:tapa});M.P=[p,q];M.capasVisibles();p.toca=M.contacto(p);M.sinDueno();M.cierraForma(p);assert(Masc.iou(p.lleno,todo)>.97,'círculo')}
// 3. el contorno de la IA, aunque venga corrido, se acomoda y sólo crece por debajo de la tapa
{const M=nuevo(),todo=Masc.deCurvas([[[100,200],[500,200],[460,400],[140,400]]]),tapa=Masc.deCurvas([[[250,300],[400,300],[400,470],[250,470]]]);const p=pieza({vis:Masc.quita(todo,tapa),contorno:[[108,206],[300,206],[508,206],[468,406],[300,406],[148,406]]}),q=pieza({vis:tapa});M.P=[p,q];M.fondo=new Set();M.libre=Masc.vacia(0,0,1,1);M.sinDueno=()=>{};M.capasVisibles();p.toca=M.contacto(p);M.cierraForma(p);assert(Masc.iou(p.lleno,todo)>.95,'canasta '+Masc.iou(p.lleno,todo));assert.equal(p.curvas.length,1)}
// 4. orilla de ondas: se repite donde quedó tapada
{const M=nuevo(),base=Masc.deCurvas([circ(300,300,150)]),n=18,onda=Masc.deCurvas([Array.from({length:1440},(_,i)=>{const t=i*Math.PI/720,u=(t*n/(2*Math.PI))%1*2-1,r=158+26*Math.sqrt(1-u*u);return[300+r*Math.cos(t),300+r*Math.sin(t)]})]),tapa=Masc.deCurvas([[[300,300],[600,200],[600,400]]]);const b=pieza({vis:base,lleno:base}),p=pieza({forma:'ondas',base:b,vis:Masc.quita(onda,base,tapa)}),q=pieza({vis:tapa});M.P=[p,b,q];M.ondas(p);assert.equal(p.onda.n,n);assert(Masc.iou(p.lleno,onda)>.96)}
// 5. iguales en espejo: una sola vez con la cantidad sumada
{const M=nuevo(),A=[[50,50],[120,60],[90,140]],B=A.map(([x,y])=>[400-x,y]);M.P=[A,B].map(P=>{const l=Masc.deCurvas([P]);return pieza({nombre:'Hoja',vis:l,lleno:l,curvas:[P],toca:0})});const r=M.iguales();assert.equal(r.length,1);assert.equal(r[0].total,2)}
// 6. iris que se sale del ojo: se recorta con la orilla y el resto sigue redondo
{const M=nuevo(),ojo=circ(300,300,40),iris=circ(325,300,22),P=M.recortaCurva(iris,ojo);assert(P);for(const [x,y] of P){assert(Math.hypot(x-300,y-300)<40.7);assert(Math.abs(Math.hypot(x-325,y-300)-22)<.8||Math.abs(Math.hypot(x-300,y-300)-40)<.8)}}
// 7. la curva limpia conserva las puntas
{const M=nuevo(),t=[[0,0],[100,0],[50,120]],P=M.suaviza(t);assert(t.every(a=>P.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<1)))}
console.log('Geometría del motor: todo bien');
