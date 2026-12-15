// Clasificación local por ventanas. Ningún número de modelo interviene.
function leerTrio(im){
  const W=im.naturalWidth,H=im.naturalHeight;
  let izquierda=0,arriba=0,ancho=W,alto=H;
  // Recortar únicamente franjas casi uniformes. Conservar el marco para las guías.
  if(W/H<1.12||W/H>1.85){
    const mini=document.createElement('canvas');
    mini.width=mini.height=180;
    const ctx=mini.getContext('2d');
    ctx.drawImage(im,0,0,180,180);
    const pix=ctx.getImageData(0,0,180,180).data;
    const limite=(vertical,inverso)=>{
      for(let i=0;i<84;i++){
        let cambios=0;
        for(let j=1;j<180;j++){
          const q=inverso?179-i:i;
          const a=4*(vertical?q*180+j:j*180+q),b=a-(vertical?4:720);
          if(Math.abs(pix[a]-pix[b])+Math.abs(pix[a+1]-pix[b+1])+Math.abs(pix[a+2]-pix[b+2])>55)cambios++;
        }
        if(cambios>=6)return i/180;
      }
      return 0;
    };
    izquierda=W*limite(false,false);arriba=H*limite(true,false);
    ancho=W-izquierda-W*limite(false,true);alto=H-arriba-H*limite(true,true);
    if(ancho<W*.38||alto<H*.24)return null;
  }
  const ratio=ancho/alto;
  if(ratio<1.12||ratio>1.85)return null;
  const c=document.createElement('canvas'),w=c.width=360,h=c.height=Math.round(w/ratio);
  const ctx=c.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,izquierda,arriba,ancho,alto,0,0,w,h);
  const rgb=ctx.getImageData(0,0,w,h).data;
  const stride=w+1, sum=new Float32Array(stride*(h+1)*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const j=4*(y*w+x),r=rgb[j],g=rgb[j+1],b=rgb[j+2];
    const v=[(r+g+b)/765,(r-g)/160,(g-b)/160,Math.max(0,Math.min(1,(112-g)/75))];
    for(let k=0;k<4;k++){
      const a=4*((y+1)*stride+x+1)+k;
      sum[a]=v[k]+sum[a-4]+sum[a-stride*4]-sum[a-stride*4-4];
    }
  }
  const caras=[];
  for(let centro=60;centro<w;centro+=120){
    let mejor={score:-Infinity};
    for(let d=64;d<=104;d+=8)for(let y=Math.round(h*.28);y<h*.57;y+=4)
    for(let x=centro-20;x<=centro+20;x+=4){
      const l=x-d/2,t=y-Math.round(.48*d),s=d/8;
      if(l<0||t<0||l+d>w||t+d>h)continue;
      const z=pesosCaras.map(a=>a[256]);
      let f=0;
      for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(let k=0;k<4;k++){
        const a=4*((t+i*s)*stride+l+j*s)+k,b=a+4*s*stride;
        const v=(sum[a]+sum[b+4*s]-sum[b]-sum[a+4*s])/(s*s);
        for(let m=0;m<3;m++)z[m]+=v*pesosCaras[m][f];
        f++;
      }
      const score=Math.max(...z);
      if(score>mejor.score)mejor={x,y,d,score,tipo:['Pingüino','Reno','Santa'][z.indexOf(score)]};
    }
    caras.push(mejor);
  }
for(const [i,a] of caras.entries()){
    const central=i===1;
    const votos={}, marcas=new Uint8Array(w*h);
    let rojos=0,verdes=0;
    const lazo=[0,0], estrellasLaterales=[0,0];
    for(let y=0;y<h;y++)for(let x=Math.max(0,a.x-55);x<=Math.min(w-1,a.x+55);x++){
      const j=y*w+x,r=rgb[4*j],g=rgb[4*j+1],b=rgb[4*j+2];
      const rojo=r>105&&r>g*1.8&&r>b*1.95;
      const verde=g>r*1.08&&g>b*1.18;
      if(y<a.y-a.d*.37&&y>a.y-a.d*.72&&Math.abs(x-a.x)<a.d*.5&&rojo)rojos++;
      if(y>a.y-.78*a.d&&y<a.y-.34*a.d&&Math.abs(x-a.x)>.18*a.d&&Math.abs(x-a.x)<.55*a.d&&r>140&&r>g*3.3&&r>b*2.5)
        lazo[Number(x>a.x)]++;
      if(central&&y>h*.45&&y<h*.59&&Math.abs(x-a.x)>a.d*.48&&r>190&&g>158&&b<100)
        estrellasLaterales[Number(x>a.x)]++;
      if(central&&y>h*.6&&y<h*.8&&verde)verdes++;
      if(y<h*.64||y>h*.84||Math.abs(x-a.x)>46)continue;
      const dorado=r>150&&g>90&&g>1.6*b&&r>g*1.06;
      const tono=rojo?'Rojo':verde?'Verde bandera':dorado?'Amarillo':
        b>r*1.19&&b>g*1.05?'Azul':r>g*1.16&&b>g*.92?'Rosa':'';
      if(tono)votos[tono]=(votos[tono]||0)+1;
      marcas[j]=rojo?1:dorado?2:b>g*1.27&&b>r*.92?3:r>180&&g>180&&b>180?4:0;
    }
    a.color=Object.keys(votos).sort((x,y)=>votos[y]-votos[x])[0];
    a.gorro=rojos>320&&(!central||a.tipo==='Santa');
    a.hojas=verdes>120;
    a.lazo=!central&&a.tipo==='Reno'&&Math.max(...lazo)>.019*a.d*a.d?(lazo[0]>lazo[1]?-1:1):0;
    a.adornosLaterales=estrellasLaterales.filter(n=>n>14).length;
    // Extensión de la zona naranja bajo los ojos, relativa al tamaño de la cabeza.
    let hasta=0,inicio=Infinity;
    for(let dy=1;dy<a.d*.36;dy++){
      let n=0;
      for(let dx=-8;dx<=8;dx++){
        const j=((a.y+dy)*w+a.x+dx)*4;
        if(rgb[j]>160&&rgb[j+1]>75&&rgb[j+1]<192&&rgb[j+2]<85)n++;
      }
      if(n>=9){inicio=Math.min(inicio,dy);hasta=dy}
    }
    a.picoLargo=hasta>inicio&&inicio/a.d<.07;
    const k={'Verde bandera':1,Azul:a.tipo==='Reno'?2:4,Amarillo:3,Rojo:2,Rosa:4}[a.color];
    const estrellas=[];
    if(!central&&k)for(let j=0;j<marcas.length;j++){
      if(marcas[j]!==k)continue;
      const cola=[j];marcas[j]=0;
      let min=w,max=0,top=h,bot=0;
      for(const pos of cola){
        const x=pos%w,y=Math.floor(pos/w);
        min=Math.min(min,x);max=Math.max(max,x);top=Math.min(top,y);bot=Math.max(bot,y);
        for(const vecino of [pos-1,pos+1,pos+w,pos-w])if(marcas[vecino]===k){
          cola.push(vecino);marcas[vecino]=0;
        }
      }
      if(cola.length>=(a.color==="Rojo"?14:28)&&max-min>=5&&bot-top>=4&&max-min<22&&bot-top<22)
        estrellas.push([(min+max)/2,(top+bot)/2,max-min]);
    }
    a.estrellas=estrellas;
    a.adorno=estrellas.length;
    if(central){
      // Una banda estrecha a la derecha sugiere un asa alargada.
      let cobertura=0,muestras=0;
      for(let y=Math.round(h*.32);y<h*.51;y++)for(let x=a.x+41;x<=a.x+70;x++){
        const j=(y*w+x)*4,r=rgb[j],g=rgb[j+1],b=rgb[j+2];
        if(r>125&&r>g*1.65&&r>b*1.5)cobertura++;
        muestras++;
      }
      a.asaEstrecha=cobertura/muestras<.24;
      const borde={};
      for(let y=Math.floor(h*.38);y<h*.72;y++)for(const dx of [-53,-49,-44,44,49,53]){
        const j=(y*w+a.x+dx)*4,r=rgb[j],g=rgb[j+1],b=rgb[j+2];
        const color=r>145&&g>85&&g>b*1.7?'Amarillo':r>160&&r>g*1.2&&b>g*.85?'Rosa':null;
        if(color)borde[color]=(borde[color]||0)+1;
      }
      a.color=Object.keys(borde).sort((x,y)=>borde[y]-borde[x])[0];
    }
  }

  return {caras,w,h,rgb,marco:[izquierda/W,arriba/H,ancho/W,alto/H]};
}
