const TOKEN='6A5AA1D4EAFF4E9FB37E23D68491D6F4';
/* Sec-MS-GEC v2 token, adapted for Workers from node-edge-tts (MIT,
   Copyright (c) 2022 SchneeHertz). Microsoft retired the v1 token format:
   the v1 handshake now returns 403, which silently fell back to a generic
   voice and ignored the Abeo/Ezinne gender choice. */
const GEC_PREFIX=Uint8Array.from(atob(
 'Q29weXJpZ2h0IChDKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQu'),
 c=>c.charCodeAt(0));
const GEC_COEFFICIENTS=[
 [0xE82E91B1,0xB32700D0],[0x44DE24C6,0x88DFF51D],[0x3BEB65BC,0x29514038],
 [0xC89C5933,0xB328CBDF],[0x8D1EC211,0xD405B4D5],[0x314EF5D5,0x26E55F3C],
 [0xE92491B1,0x607801C6],[0xF0A5B9D5,0x82B2C1FB],[0x06064CF3,0xFA51A3DA],
 [0xDA79FA60,0x207CC464],[0xBED20560,0x3C3C74F3],[0x89F9C9F8,0xD2D14B61],
 [0x35FA38C6,0xBB04A2C1],[0xCB49E3C6,0xC5626167]];
const gecMul=Math.imul;
const gecRol16=x=>((x<<16)|(x>>>16))>>>0;
function cs64Digest(data,shaDigest){
 const shaView=new DataView(shaDigest.buffer,shaDigest.byteOffset,shaDigest.byteLength);
 const keyA=(shaView.getUint32(0,true)|1)>>>0;
 const keyB=(shaView.getUint32(4,true)|1)>>>0;
 const factors=[gecMul(keyA,0x82893933)>>>0,gecMul(keyB,0x82893933)>>>0];
 const terms=GEC_COEFFICIENTS.map(([coefficient],i)=>gecMul(coefficient,factors[i%2])>>>0);
 const offsets=GEC_COEFFICIENTS.map(([,offset])=>offset);
 const padded=new Uint8Array(Math.ceil((data.length+1)/8)*8);
 padded.set(data,1);
 const paddedView=new DataView(padded.buffer);
 for(let i=0;i<padded.length/4;i++){
  const word=paddedView.getUint32(i*4,true);
  let term=gecMul(word,i%2===0?keyA:keyB);
  let offset=gecMul(gecRol16(word),i%2===0?0xEF0569FB:0xC31713DB);
  if(i===0){
   term=(term+gecMul(0xF2F90B1A,factors[0]))>>>0;
   offset=(offset+0x0B1A0000)>>>0}
  terms.push(term>>>0);
  offsets.push(offset>>>0)}
 let swapAcc=0,swapLast=0,state=0,acc=0;
 for(let i=0;i<terms.length;i+=2){
  const x=terms[i],y=terms[i+1];
  let t=gecRol16((offsets[i]+x)>>>0);
  let q=gecMul(t,0x76F50F34);
  swapAcc+=(gecMul(gecRol16(q),0xC3EFEA97)+q)>>>0;
  t=gecRol16((offsets[i+1]+y)>>>0);
  q=gecMul(t,0x1881CE3C);
  swapLast=(gecMul(gecRol16(q),0x35BD1EC9)+q)>>>0;
  swapAcc=(swapAcc+swapLast)>>>0;
  state=(gecMul(state,keyA)+x)>>>0;
  for(const k of [0xCF98B111,0x87085B9F,0x12CEB96D,0x257E1D83])
   state=gecMul(gecRol16(state),k)>>>0;
  acc+=state;
  t=(gecMul(state,keyB)+y)>>>0;
  t=gecMul(gecRol16(t),0xA27416F5)>>>0;
  t=gecRol16(t);
  t=gecMul(t,0xD38396FF)>>>0;
  state=gecMul(gecRol16(gecMul(gecRol16(t),0x7C932B89)),0xBFA49F69)>>>0;
  acc=(acc+state)>>>0}
 const result=new Uint8Array(8);
 const resultView=new DataView(result.buffer);
 resultView.setUint32(0,(swapLast^state)>>>0,true);
 resultView.setUint32(4,(swapAcc^acc)>>>0,true);
 return result}
const toHex=bytes=>[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
async function gec(){
 const epochSeconds=BigInt(Math.floor(Date.now()/1000))+11644473600n;
 const roundedSeconds=epochSeconds-(epochSeconds%300n);
 const ticks=roundedSeconds*10000000n;
 const data=new TextEncoder().encode(`${ticks}${TOKEN}`);
 const prefixed=new Uint8Array(GEC_PREFIX.length+data.length);
 prefixed.set(GEC_PREFIX);prefixed.set(data,GEC_PREFIX.length);
 const sha=new Uint8Array(await crypto.subtle.digest('SHA-256',prefixed));
 return `${toHex(cs64Digest(data,sha))}-${toHex(sha)}`}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export async function onRequestPost({request}){
 const {text,voice='en-NG-AbeoNeural',rate=1}=await request.json().catch(()=>({}));
 if(!text||text.length>500)return new Response('bad text',{status:400});
 const VOICES=new Set(['en-NG-AbeoNeural','en-NG-EzinneNeural','en-IN-PrabhatNeural','en-IN-NeerjaNeural','hi-IN-MadhurNeural','hi-IN-SwaraNeural','es-ES-AlvaroNeural','es-ES-ElviraNeural','fr-FR-HenriNeural','fr-FR-DeniseNeural','ru-RU-DmitryNeural','ru-RU-SvetlanaNeural','pt-PT-DuarteNeural','pt-PT-RaquelNeural','ar-SA-HamedNeural','ar-SA-ZariyahNeural','bn-IN-BashkarNeural','bn-IN-TanishaaNeural','ta-IN-ValluvarNeural','ta-IN-PallaviNeural','te-IN-MohanNeural','te-IN-ShrutiNeural','mr-IN-ManoharNeural','mr-IN-AarohiNeural','gu-IN-NiranjanNeural','gu-IN-DhwaniNeural','kn-IN-GaganNeural','kn-IN-SapnaNeural','ml-IN-MidhunNeural','ml-IN-SobhanaNeural','pa-IN-OjasNeural','pa-IN-VaaniNeural','or-IN-SukantaNeural','or-IN-SubhasiniNeural']);
 if(!VOICES.has(voice))return new Response('bad voice',{status:400});
 const lang=voice.split('-').slice(0,2).join('-');
 const safeRate=Math.min(1.4,Math.max(0.9,Number(rate)||1.15));
 const cid=crypto.randomUUID().replace(/-/g,'');
 const muid=crypto.randomUUID().replace(/-/g,'').toUpperCase();
 const url=`https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}&Sec-MS-GEC=${await gec()}&Sec-MS-GEC-Version=2-143.0.3650.75&ConnectionId=${cid}`;
 const resp=await fetch(url,{headers:{Upgrade:'websocket','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',Origin:'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',Cookie:`muid=${muid};`}});
 const ws=resp.webSocket;
 if(!ws){
  /* No generic-voice fallback: Google translate_tts is a female voice and
     played while Male — Abeo was selected. 502 lets the client retry the
     exact requested voice, then use a gender-matched device voice. */
  return new Response('tts unavailable',{status:502,headers:{'X-TTS-Debug':'edge-status-'+resp.status}})}
 ws.accept();
 const chunks=[];
 let finish;
 const finished=new Promise(resolve=>finish=resolve);
 let settled=false,idleTimer=null;
 const done=()=>{
  if(settled)return;settled=true;
  clearTimeout(idleTimer);clearTimeout(overallTimer);
  finish()};
 /* Return promptly when audio stops arriving. Previously a missed
    turn.end could hold the whole response for the full 15s timeout. */
 const armIdleTimer=()=>{
  clearTimeout(idleTimer);
  idleTimer=setTimeout(done,800)};
 const overallTimer=setTimeout(done,8000);
 const debugMsgs=[];
 ws.addEventListener('message',async e=>{
  if(typeof e.data==='string'){
   const path=e.data.match(/Path:([^\r\n]+)/)?.[1]||'text';
   if(debugMsgs.length<8)debugMsgs.push(path);
   if(e.data.includes('Path:turn.end'))done();
   return}
  const raw=e.data instanceof Blob?await e.data.arrayBuffer():e.data;
  const bytes=new Uint8Array(raw);
  if(debugMsgs.length<8)debugMsgs.push('bin'+bytes.length);
  /* Binary frame: 2-byte big-endian header length, then header, then audio.
     Searching for CRLFCRLF discarded every frame and returned no audio. */
  if(bytes.length<2)return;
  const headerLength=(bytes[0]<<8)|bytes[1];
  const headerEnd=headerLength+2;
  if(headerEnd>bytes.length)return;
  const header=new TextDecoder().decode(bytes.slice(2,headerEnd));
  if(!header.includes('Path:audio'))return;
  const audio=bytes.slice(headerEnd);
  if(audio.length){chunks.push(audio);armIdleTimer()}});
 ws.addEventListener('close',done);
 ws.addEventListener('error',done);
 const ts=new Date().toISOString();
 ws.send(`X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}`);
 const pct=Math.round((safeRate-1)*100);
 ws.send(`X-RequestId:${cid}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'><voice name='${voice}'><prosody rate='${pct>=0?'+':''}${pct}%'>${esc(text)}</prosody></voice></speak>`);
 await finished;
 try{ws.close()}catch(e){}
 if(!chunks.length)
  return new Response('no audio',{status:502,headers:{'X-TTS-Debug':'edge-no-audio:'+debugMsgs.join(',')}})
 const total=chunks.reduce((a,c)=>a+c.length,0),out=new Uint8Array(total);
 let offset=0;
 for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}
 return new Response(out,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Voice':voice}})}
