const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
try{
 const p=await b.newPage();
 await p.route(/^https?:/,r=>r.abort());
 await p.route('**/sam/**',r=>r.abort());
 await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
 const resultado=await p.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=480;c.height=640;const im=new Image();im.src=c.toDataURL();await im.decode();
   __st.img=im;
   await __despiece({piezas:[
     {nombre:'Base',color:'Azul',cantidad:2,contorno:[[10,10],[50,5],[90,10],[95,40],[90,80],[50,90],[10,80],[5,40]]},
     {nombre:'Centro',color:'Rojo',forma:'circulo',caja:[30,30,70,60]},
     {nombre:'Corona',color:'Verde',forma:'aro',caja:[10,10,90,90],hueco:[26,26,74,74]},
     {nombre:'Pendiente',caja:[2,8,14,36]},
     {nombre:'Inválida',forma:'aro',caja:[0,0,25,25],hueco:[26,27,42,45]}
   ]});
   return [__st.pcs.filter(p=>!p.fondo&&!p.dead).map(p=>[p.name,p.qty,p.capas.length]),__st.pendientes,__st.sinRecortador]
 });
 assert.deepEqual(resultado,[[['Base',2,1],['Centro',1,1],['Corona',1,2]],['Pendiente','Inválida'],true]);
 console.log('OK: conserva capas y señala pendientes con el recortador fuera de servicio.');
}finally{await b.close()}
})()
