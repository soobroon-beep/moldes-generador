// Descriptores de color de las tres referencias de taller en una cuadrícula de 8 × 8.
const referenciasTaller=[
  "541865533654655322221221743c768657768877766544434226547766659989996654434326537768889989986654335438769bb9aa8998a97655426438889cdacd9cc9cc887542654776abbaccacc9bb776543432543654765765654543422",
  "a74b75b85c97c97a85b64c96752842c65d87b75552552ba7842753875975853621732a86964864a74864864a74864a85863531652432621b43932b96542310331221321821611764752642663652742943764a86a85a74964b84a74963c96db8",
  "db8db9db8cb8db8db9dc9db9b86a76975a85a75765987dc9965766877a97986876987b97764a85b84975975a72a86ba8864753d95543421933544ca8764643d87975754557544a97864975ca7b97b96b97975a86c95c84b84b96c95b74c94db8"
];
function reconocerFamilia(imagen){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(imagen,0,0,128,128);
  const pix=ctx.getImageData(0,0,128,128).data;
  const muestra=new Float32Array(192);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const bloque=((y>>4)*8+(x>>4))*3;
    for(let c=0;c<3;c++)muestra[bloque+c]+=pix[(y*128+x)*4+c]/256;
  }
  const distancias=referenciasTaller.map(ref=>{
    const valores=Array.from(ref,digit=>16*parseInt(digit,16)+8);
    const media=valores.reduce((a,b)=>a+b,0)/valores.length;
    const brillo=muestra.reduce((a,b)=>a+b,0)/muestra.length;
    const factor=Math.max(.8,Math.min(1.2,brillo/media));
    let error=0;
    for(let i=0;i<muestra.length;i++)error+=Math.abs(muestra[i]-Math.min(255,factor*valores[i]));
    return error/muestra.length;
  });
  const minimo=Math.min(...distancias);
  if(minimo>15)return null;
  return distancias.indexOf(minimo)===0?'santa':'pareja';
}
