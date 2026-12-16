// node prueba-corona.cjs <ruta local de la foto de la corona con vela>
const {chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
  try{
    const p=await b.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https?:/,r=>r.abort());
    await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    const foto={name:'foto.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(process.argv[2])};
    await p.setInputFiles('#fileIn',foto);
    await p.waitForSelector('#v-molde',{timeout:12000});
    const salida=await p.evaluate(()=>{
      const s=__strip(),vis=__st.pcs.filter(p=>!p.fondo&&!p.dead);
      const cabeza=vis.filter(p=>p.name==='Cabeza');
      const cortes=s.items.filter(i=>i.corte);
      return [__st.plantilla,vis.length,s.labeled.size,s.overlap,cabeza.length,cabeza[0]?.capas.length,
        cortes.every(c=>c.closed&&c.pts.length>=3),vis.every(p=>p.name&&p.color&&p.qty>0),
        cortes.filter(c=>c.pid===cabeza[0]?.id).length];
    });
    console.log(salida);
    assert.deepEqual(salida,['galleta',37,37,0,1,1,true,true,1]);
    // Sin plantilla ni conexión, una foto publicitaria no debe producir cientos de cortes.
    await p.evaluate(()=>__show('foto'));
    await p.selectOption('#familia','libre');
    await p.click('#goPiezas');
    await p.waitForSelector('#v-molde',{timeout:30000});
    assert.deepEqual(await p.evaluate(()=>[__st.plantilla,__strip().drawn.size,document.querySelector('#sinMolde').hidden]),['galleta',37,true]);
    assert.deepEqual(errors,[]);
    console.log('OK: foto sin número, cabeza completa y recuperación sin conexión.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
