// node prueba-taller.cjs <Santa con bastón> <pino con galleta> <pino de músicos>
// No se envían fotos y no se utilizan los números del catálogo como entrada.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const p=await b.newPage();
    const errores=[];p.on('pageerror',e=>errores.push(e.message));
    await p.route(/^https?:/,r=>r.abort());
    await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
    for(const [i,foto] of process.argv.slice(2).entries()){
      await p.evaluate(()=>__show('foto'));
      await p.setInputFiles('#fileIn',{name:'foto.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(foto)});
      await p.waitForSelector('#v-molde',{timeout:60000});
      const a=await p.evaluate(()=>{
        const s=__strip(),v=__st.pcs.filter(p=>!p.dead&&!p.fondo);
        function simple(q){
          const giro=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
          for(let i=0;i<q.length;i++)for(let j=i+2;j<q.length;j++){
            const a=q[i],b=q[i+1],c=q[j],d=q[(j+1)%q.length];
            if(giro(a,b,c)*giro(a,b,d)<0&&giro(c,d,a)*giro(c,d,b)<0)return false;
          }
          return true;
        }
        return {tipo:__st.plantilla,nombres:v.map(p=>p.name),etiquetas:s.labeled.size,encimadas:s.overlap,
          cortes:s.items.filter(i=>i.corte).every(q=>q.closed&&q.pts.length>2&&q.pts.flat().every(Number.isFinite)&&simple(q.pts)),
          fallos:__st.revC.filter(q=>q.ok==='err').map(q=>q.t),visibles:v.every(p=>s.drawn.has(p.id))};
      });
      assert.equal(a.tipo,'taller');assert(a.cortes&&a.visibles);assert.equal(a.encimadas,0);
      assert.deepEqual(a.fallos,[]);assert.equal(a.etiquetas,a.nombres.length);
      for(const n of (i===2?['Pino','Nieve','Cara tambor','Cara cantante','Cara trompeta']:i?['Carita','Pino','Cuerpo de galleta','Pingüino']:['Cara de Santa','Guante','Barba','Bastón','Bigote']))
        assert.equal(a.nombres.filter(x=>x===n).length,1,n);
      console.log(a.nombres[0],a.etiquetas);
    }
    // Siluetas no incluidas en las fotos del catálogo, divididas por una cinta.
    for(const tipo of ['Corazón','Estrella']){
      await p.evaluate(tipo=>{
        __show('foto');
        const c=document.createElement('canvas');c.width=560;c.height=420;
        const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,560,420);
        g.fillStyle='#df2163';g.beginPath();
        if(tipo==='Corazón'){
          g.moveTo(280,364);g.bezierCurveTo(55,204,105,-6,280,107);g.bezierCurveTo(460,-6,507,202,280,364);
        }else{
          for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?83:172;g.lineTo(280+r*Math.sin(a),209-r*Math.cos(a))}
        }
        g.closePath();g.fill();window.original=g.getImageData(0,0,c.width,c.height).data;
        g.fillStyle='#1d79c0';g.fillRect(259,16,42,380);
        const dt=new DataTransfer(),file=document.querySelector('#fileIn');
        c.toBlob(blob=>{dt.items.add(new File([blob],'otra.png',{type:'image/png'}));file.files=dt.files;file.dispatchEvent(new Event('change'))});
      },tipo);
      await p.waitForSelector('#v-molde',{timeout:45000});
      const res=await p.evaluate(()=>[__st.plantilla,__st.pcs.filter(q=>!q.fondo&&!q.dead).map(q=>q.name)]);
      console.log(tipo,res);
      assert.equal(res[0],'formas');assert.equal(res[1].length,2);assert(res[1].includes(tipo));
      const iou=await p.evaluate(tipo=>{
        const s=__shapeOf(__st.pcs.find(v=>v.name===tipo));
        let union=0,interseccion=0;
        for(let y=0;y<420;y++)for(let x=0;x<560;x++){
          const a=window.original[(y*560+x)*4+1]<130;
          const i=x-s.x0,j=y-s.y0;
          const b=i>=0&&j>=0&&i<s.bw&&j<s.bh&&s.F[j*s.bw+i];
          if(a||b)union++;if(a&&b)interseccion++;
        }
        return interseccion/union;
      },tipo);
      console.log('Superposición con la forma antes de cubrirla',iou);assert(iou>.90);
    }
    assert.deepEqual(errores,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
