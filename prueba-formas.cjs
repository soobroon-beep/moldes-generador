// Requiere Playwright. CHROME puede apuntar a un navegador local.
const assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
try{
const p=await b.newPage();
const fallos=[];p.on('pageerror',e=>fallos.push(e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
for(const modo of [0,1,2,3,4,5,6]){
 const data=await p.evaluate(async modo=>{
  __show('foto');
  const c=document.createElement('canvas');c.width=650;c.height=500;
  const g=c.getContext('2d');g.fillStyle='#faf9f6';g.fillRect(0,0,c.width,c.height);
  function el(color,x,y,w,h,th=0){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,th,0,Math.PI*2);g.fill()}
  function pol(color,x,y,r,n,k,ang=0){g.fillStyle=color;g.beginPath();for(let i=0;i<2*n;i++){const a=i*Math.PI/n+ang;g.lineTo(x+Math.sin(a)*r*(i%2?k:1),y-Math.cos(a)*r*(i%2?k:1))}g.closePath();g.fill()}
  if(modo===0||modo===5){
   el('#ee4057',170,130,100,85,.3);el('#2074cc',160,130,29,28);el('white',163,126,8,8);
   pol('#ffd342',440,130,95,5,.48,.11);
   g.fillStyle='#0e8229';g.fillRect(48,310,310,80);
   el('#7932b9',485,360,89,89);el('#faf9f6',485,360,57,57);
  }
  if(modo===1||modo===2||modo===3){
   el('#2275c3',280,250,178,140,.25);
   if(modo===1)el('#db2921',416,239,97,89);
   if(modo===2){g.fillStyle='#f1ab2a';g.fillRect(248,74,64,349)}
   if(modo===3){g.fillStyle='#f1ab2a';g.fillRect(315,62,210,382)}
  }
  if(modo===4){
   for(let k=0;k<3;k++){g.fillStyle=['#dd2233','#257abd','#e19228'][k];g.beginPath();for(let i=0;i<240;i++){
     const a=i*Math.PI/120,R=62+17*Math.cos((5+k)*a);
     g.lineTo(120+201*k+R*Math.cos(a),245+R*Math.sin(a));
   }g.fill()}
  }
  if(modo===6){
   g.fillStyle='#e43062';g.beginPath();g.moveTo(315,405);g.bezierCurveTo(90,254,140,44,315,157);g.bezierCurveTo(495,44,542,252,315,405);g.fill();
  }
  const tipo=modo===5?'image/jpeg':'image/png';
  const blob=await new Promise(fn=>c.toBlob(fn,tipo,.93));
  const dt=new DataTransfer();dt.items.add(new File([blob],'caso'+modo,{type:tipo}));
  const elIn=document.querySelector('#fileIn');elIn.files=dt.files;elIn.dispatchEvent(new Event('change'));
  for(let k=0;k<400&&(__st.file?.name!=='caso'+modo||document.querySelector('#v-molde').hidden);k++)await new Promise(r=>setTimeout(r,25));
  if(document.querySelector('#v-molde').hidden)return 'rechazado';
  const s=__strip();return [__st.plantilla,s.overlap,s.drawn.size,s.labeled.size,__st.pcs.filter(p=>!p.fondo).map(p=>[p.name,p.color,p.area,p.capas?.length].join('/'))]
 },modo);
 const esperadas=[6,2,2,2,3,6,1];
 assert.equal(data[0],'formas','No reconocido en el caso '+modo);
 assert.equal(data[1],0);
 assert.equal(data[2],esperadas[modo]);
 assert.equal(data[2],data[3]);
 if([1,2,3].includes(modo)){
   const ovalo=data[4].find(v=>v.startsWith('Óvalo/Azul/'));
   assert(ovalo);
   assert(Math.abs(Number(ovalo.split('/')[2])/(178*140*Math.PI)-1)<.025);
   assert(ovalo.endsWith('/1'));
 }
 if([0,5].includes(modo)){
   assert(data[4].some(v=>v.startsWith('Aro/')&&v.endsWith('/2')));
   assert(data[4].some(v=>v.startsWith('Estrella/')));
 }
 if(modo===4)assert(data[4].every(v=>v.startsWith('Flor/')));
 if(modo===6)assert(data[4][0].startsWith('Corazón/'));
 assert.deepEqual(fallos,[]);
 console.log('OK',modo);
}
}finally{await b.close()}
})()
