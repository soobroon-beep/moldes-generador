// Ejecutar con node prueba-local.cjs. No requiere fotos ni llamadas externas.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const api={};
vm.runInNewContext(read('tacitas.js')+'\n'+read('index.html').split('\n').find(l=>l.startsWith('function chaikin(')),api);
function simple(P){
  const lado=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let i=0;i<P.length;i++)for(let j=i+2;j<P.length;j++){
    const a=P[i],b=P[(i+1)%P.length],d=P[j],e=P[(j+1)%P.length];
    if(lado(a,b,d)*lado(a,b,e)<0&&lado(d,e,a)*lado(d,e,b)<0)return false;
  }
  return true;
}
const tipos=['Pingüino','Reno','Santa'];
let cantidad=0;
for(const izq of tipos)for(const centro of tipos)for(const der of tipos)for(const estrecha of [false,true]){
  const caras=[izq,centro,der].map((tipo,i)=>({
    tipo,x:60+120*i,y:i===1?100:119,d:i===1?78:72,score:.86,
    color:['Verde bandera',estrecha?'Amarillo':'Rosa','Rojo'][i],
    estrellas:[[50+i*120,173,12]],asaEstrecha:estrecha,hojas:true,gorro:i===0,picoLargo:i===0
  }));
  const t={caras,w:360,h:240};
  api.leerTrio=()=>t;
  assert.equal(api.detectarTacitas({}),t);
  const piezas=api.trazarTacitas(t,950,633,api.chaikin);
  for(const p of piezas){
    assert(p.nombre&&p.color&&Number.isInteger(p.cant)&&p.cant>0);
    for(const loop of p.capas){
      assert(loop.length>=3&&loop.flat().every(Number.isFinite)&&simple(loop),p.nombre);
    }
  }
  assert.equal(piezas.filter(p=>p.nombre.startsWith('Pico ' )&&/^Pico [123]$/.test(p.nombre)).length,caras.filter(a=>a.tipo==='Pingüino').length);
  caras[1].score=.12;
  assert.equal(api.detectarTacitas({}),null);
  cantidad++;
}
console.log(cantidad,'combinaciones sintéticas verificadas. Esta prueba no evalúa el reconocimiento de fotos.');
