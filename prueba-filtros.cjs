// Pasar una foto compleja sin plantilla. Se interceptan todas las llamadas externas.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
  try{
    const page=await b.newPage(),fallos=[];
    page.on('pageerror',e=>fallos.push(e.message));
    let modo='local',revisiones=0,trazos=0;
    await page.route(/^https?:/,async r=>{
      if(!r.request().url().includes('pollinations.ai')||r.request().method()!=='POST')return r.abort();
      const partes=r.request().postDataJSON().messages[0].content;
      let salida;
      if(partes[0].text.includes('revisora de calidad')){
        revisiones++;
        if(partes.length!==3)fallos.push('Falta la foto o el trazado');
        salida=revisiones===1?{faltan:['Detalle de prueba'],errores:[]}:{faltan:[],errores:[]};
      }else if(partes[0].text.includes('Traza exclusivamente')){
        trazos++;
        salida={piezas:[{nombre:'Detalle de prueba',cantidad:1,color:'Rojo',forma:'ovalo',caja:[40,30,44,34]}]};
      }else return r.abort();
      if(modo==='local')fallos.push('Llamada externa en modo local');
      if(modo==='error')return r.abort();
      if(modo==='invalido')salida={};
      return r.fulfill({json:{choices:[{message:{content:JSON.stringify(salida)}}]}});
    });
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    await page.setInputFiles('#fileIn',{name:'sin-numero.jpg',buffer:fs.readFileSync(process.argv[2]),mimeType:'image/jpeg'});
    await page.waitForSelector('#v-molde',{timeout:60000});
    const previo=await page.evaluate(()=>{
      const s=__strip();
      return [__st.lectura?.multiple,s.drawn.size,s.labeled.size,s.overlap,
        s.items.every(i=>!i.corte||i.closed&&i.pts.length>2),__st.rev.ai.t];
    });
    assert.equal(previo[0],true);
    assert(previo[1]>0&&previo[1]<66);
    assert.deepEqual(previo.slice(2),[previo[1],0,true,'Revisión local']);
    assert.equal(revisiones,0);
    for(modo of ['completar','invalido','error']){
      await page.click('#otraRevision');
      await page.waitForSelector('#busy',{state:'hidden',timeout:60000});
      const [cantidad,estado]=await page.evaluate(()=>[__strip().drawn.size,__st.rev.ai.ok]);
      assert.equal(cantidad,previo[1]+1);
      assert.equal(estado,modo==='completar'?'ok':'warn');
      if(modo==='completar'){assert.equal(revisiones,2);assert.equal(trazos,1)}
    }
    await page.evaluate(()=>__show('foto'));
    await page.click('#goPiezas');
    await page.waitForSelector('#v-molde',{timeout:60000});
    assert.deepEqual(await page.evaluate(()=>[
      __strip().drawn.size, __st.rev.ai.ok, document.querySelector('#sinMolde').hidden
    ]),[previo[1],'warn',true]);
    assert.deepEqual(fallos,[]);
    console.log('OK: tres escalas locales, revisión simulada, segundo control y conservación ante fallos.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
