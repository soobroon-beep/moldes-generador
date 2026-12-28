/* Dictar en vez de escribir: se toca, se habla hasta terminar y se vuelve a tocar.
   Usa el dictado del navegador. Si no lo trae (Brave, por ejemplo), graba la voz y la pasa a texto con la IA configurada. */
const Dictado={
  ahora:null,// el dictado en curso: {boton, campo, para}
  // transcribe: función que recibe un WAV y regresa el texto; null si no hay IA que oiga
  async toca(boton,campo,{transcribe,aviso}){
    const d=this.ahora;if(d){await d.para();if(d.boton===boton)return}
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(R&&!navigator.brave&&!this.sinDictado)return this.escucha(R,boton,campo,{transcribe,aviso});
    return this.graba(boton,campo,{transcribe,aviso})},
  pinta(boton,on,txt){boton.setAttribute('aria-pressed',on);const t=boton.querySelector('span');boton.dataset.txt=boton.dataset.txt||t.textContent;t.textContent=on?txt||'Te escucho… toca al terminar':boton.dataset.txt},
  pon(campo,...partes){campo.value=partes.map(t=>String(t||'').trim()).filter(Boolean).join(' ');campo.dispatchEvent(new Event('input',{bubbles:true}))},
  escucha(R,boton,campo,op){const base=campo.value;let dicho='',vivo=true,r,callado=0,suelta;const fin=new Promise(s=>suelta=s);
    let listo=false;const cierra=()=>{if(listo)return;listo=true;vivo=false;if(this.ahora===yo)this.ahora=null;this.pinta(boton,false);suelta()};
    const yo={boton,campo,para:()=>{vivo=false;try{r.stop()}catch(e){cierra()}setTimeout(cierra,2500);return fin}};
    // frase por frase: en Android el modo continuo repite las palabras
    const arranca=()=>{r=new R();r.lang='es-MX';r.interimResults=true;r.continuous=false;let t='',otro=false;
      r.onresult=e=>{t=[...e.results].map(x=>x[0].transcript.trim()).join(' ');callado=0;this.pon(campo,base,dicho,t)};
      r.onerror=e=>{if(e.error==='not-allowed'){vivo=false;op.aviso('Falta dar permiso de usar el micrófono')}else if(['network','service-not-allowed','language-not-supported','audio-capture'].includes(e.error)){vivo=false;otro=e.error!=='audio-capture';if(!otro)op.aviso('No encontré el micrófono')}else if(e.error==='no-speech')callado++};
      r.onend=()=>{dicho=[dicho,t].filter(Boolean).join(' ');t='';if(vivo&&callado<4){try{return arranca()}catch(e){}}cierra();if(otro){this.sinDictado=true;this.graba(boton,campo,op)}};
      r.start()};
    this.ahora=yo;this.pinta(boton,true);try{arranca()}catch(e){cierra();this.sinDictado=true;return this.graba(boton,campo,op)}},
  async graba(boton,campo,{transcribe,aviso}){
    if(!transcribe||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return aviso('Este navegador no deja dictar. Usa el micrófono del teclado o escríbelo.');
    let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return aviso(e&&e.name==='NotFoundError'?'No encontré el micrófono':'Falta dar permiso de usar el micrófono')}
    const g=new MediaRecorder(s),trozos=[];let hecho;const fin=new Promise(z=>hecho=z);g.ondataavailable=e=>trozos.push(e.data);
    const tope=setTimeout(()=>yo.para(),120000);
    g.onstop=async()=>{clearTimeout(tope);s.getTracks().forEach(t=>t.stop());this.pinta(boton,true,'Pasando a texto…');boton.disabled=true;
      try{const t=await transcribe(await this.wav(new Blob(trozos,{type:g.mimeType})));if(t)this.pon(campo,campo.value,t);else aviso('No se escuchó nada, intenta otra vez')}catch(e){console.error(e);aviso('No pude pasar la voz a texto. Intenta otra vez o escríbelo.')}
      boton.disabled=false;this.pinta(boton,false);if(this.ahora===yo)this.ahora=null;hecho()};
    const yo={boton,campo,para:()=>{if(g.state!=='inactive')g.stop();return fin}};this.ahora=yo;this.pinta(boton,true);g.start()},
  // cualquier grabación -> WAV mono de 16 kHz, que lo entienden todas las IA
  async wav(blob){const C=window.AudioContext||window.webkitAudioContext,c=new C(),a=await c.decodeAudioData(await blob.arrayBuffer());c.close();const n=Math.max(1,Math.ceil(a.duration*16000)),o=new OfflineAudioContext(1,n,16000),f=o.createBufferSource();f.buffer=a;f.connect(o.destination);f.start();const d=(await o.startRendering()).getChannelData(0);
    const v=new DataView(new ArrayBuffer(44+d.length*2)),t=(p,s)=>[...s].forEach((q,i)=>v.setUint8(p+i,q.charCodeAt(0)));t(0,'RIFF');v.setUint32(4,36+d.length*2,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);t(36,'data');v.setUint32(40,d.length*2,true);
    for(let i=0;i<d.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);return new Blob([v],{type:'audio/wav'})}
};
