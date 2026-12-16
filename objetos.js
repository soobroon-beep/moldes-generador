// Búsqueda multiescala. Las posiciones se expresan en píxeles del lienzo reducido.
function localizarObjetos(im){
  const ratio=im.naturalWidth/im.naturalHeight;
  if(ratio<.23||ratio>1.4)return null;
  const c=document.createElement('canvas'),h=c.height=416,w=c.width=Math.round(h*ratio);
  const ctx=c.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,w,h);
  const pix=ctx.getImageData(0,0,w,h).data,step=(w+1)*5;
  // Ajustar la exposición con las luces altas de cada foto.
  const luces=[];
  for(let i=0;i<pix.length;i+=32)luces.push(Math.max(pix[i],pix[i+1],pix[i+2]));
  luces.sort((a,b)=>a-b);
  const factor=Math.min(1.28,Math.max(1,248/Math.max(1,luces[Math.floor(luces.length*.97)])));
  if(factor>1.03)for(let i=0;i<pix.length;i+=4)for(let k=0;k<3;k++)pix[i+k]*=factor;
  const sum=new Float64Array(step*(h+1));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const off=(y*w+x)*4,r=pix[off],g=pix[off+1],b=pix[off+2];
    const col=[(r+g+b)/765,(r-g)/160,(g-b)/160,Math.max(0,Math.min(1,(112-g)/75)),(Math.max(r,g,b)-Math.min(r,g,b))/255];
    for(let k=0;k<5;k++){
      const pos=(y+1)*step+(x+1)*5+k;
      sum[pos]=col[k]+sum[pos-5]+sum[pos-step]-sum[pos-step-5];
    }
  }
  function evaluar(x,y,d,filtros){
    const s=d/8,L=x-d/2,T=y-d/2;
    const z=filtros.map(f=>f[320]);
    let q=0;
    for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(let k=0;k<5;k++){
      const p=(T+i*s)*step+(L+j*s)*5+k,t=p+s*step;
      const val=(sum[p]+sum[t+s*5]-sum[t]-sum[p+s*5])/(s*s);
      for(let m=0;m<z.length;m++)z[m]+=val*filtros[m][q];
      q++;
    }
    return z;
  }
  const ventanas=(x0,y0,x1,y1,min,max,fs,umbral)=>{
    const out=[];
    for(let d=Math.ceil(min/8)*8;d<=max;d+=8){
      const delta=Math.max(3,Math.round(d*.065));
      for(let y=Math.max(d/2,Math.round(y0));y<=Math.min(y1,h-d/2);y+=delta)
      for(let x=Math.max(d/2,Math.round(x0));x<=Math.min(x1,w-d/2);x+=delta){
        const z=evaluar(x,y,d,fs),score=Math.max(...z);
        if(score>=umbral)out.push({x,y,d,score,k:z.indexOf(score)});
      }
    }
    return out.sort((a,b)=>b.score-a.score);
  };
  const separar=(candidatos,n)=>{
    const r=[];
    for(const p of candidatos){
      if(r.every(a=>Math.abs(a.x-p.x)>.85*Math.max(a.d,p.d)))r.push(p);
      if(r.length>=n)break;
    }
    return r;
  };
  const ojos=separar(ventanas(0,h*.17,w,h*.5,56,144,filtrosObjetos.slice(0,3),.70),3);
  const figuras=[];
  for(const cara of ojos){
    const {x,y,d}=cara;
    const [lazo]=ventanas(x-.32*d,y+.96*d,x+.32*d,y+2.32*d,d*.64,d*1.45,[filtrosObjetos[3]],.51);
    if(lazo&&lazo.score+cara.score>1.26)figuras.push({cara,lazo});
  }
  return {w,h,pix,ojos,figuras:figuras.sort((a,b)=>a.cara.x-b.cara.x)};
}
