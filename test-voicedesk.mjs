// Regression tests for Nigerian-English corrections, money parsing and
// single-utterance readback. Extracts the real logic from index.html.
import {readFileSync} from 'fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
let pass=0;
const eq=(actual,expected,msg)=>{
 const a=JSON.stringify(actual),e=JSON.stringify(expected);
 if(a!==e)throw new Error(`${msg}\n got ${a}\n exp ${e}`);
 pass++;console.log('✓',msg)};
const ok=(value,msg)=>eq(Boolean(value),true,msg);

/* Whole inline script must parse — an orphan duplicate block once shipped
   a SyntaxError while extracted-logic tests still passed. */
{
 const script=html.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
 let parses=true;try{new Function(script)}catch(e){parses=false;console.error(e)}
 ok(parses,'entire inline script parses (no syntax error)');
 ok(html.includes('v2026.12.25-09:05 WAT'),'visible cache-bust version stamp present');
}

/* ---- Parse logic ---- */
const parseBlock=html.match(/\/\* PARSE-LOGIC-START \*\/([\s\S]*?)\/\* PARSE-LOGIC-END \*\//);
if(!parseBlock)throw new Error('parse logic markers not found');
const parseApi=new Function(
 "let currentLanguage='en-NG';"+parseBlock[1]+
 ';return{correctTranscript,parseAmount,parseLocal,parseQuantity,isCommandFragment,recentFragmentMatch,hasVerbOrAmount,cleanSpokenProduct,confirmationMessage}')();
const {correctTranscript,parseAmount,parseLocal,isCommandFragment,recentFragmentMatch,hasVerbOrAmount,cleanSpokenProduct,confirmationMessage}=parseApi;

// Tobex's exact failure: sold heard as sought, quantity became ₦10.
{
 const r=parseLocal('I sought 10 bags of rice');
 eq(r.type,'sale','sought + quantity becomes a sale');
 eq(r.product,'Rice','sought sale product is rice');
 eq(r.qty,'10 bags','sought sale quantity is 10 bags');
 eq(r.amount,0,'10 bags is quantity, never ₦10');
 eq(r.raw,'I sold 10 bags of rice','raw transcript is corrected to sold');
}
{
 const r=parseLocal('I sort ten bags of price');
 eq([r.type,r.product,r.qty,r.amount],['sale','Rice','10 bags',0],
  'sort + bags of price becomes sold bags of rice, no amount');
}

/* Tobex 24 Dec 23:42: "I just sold five bags of rice" read back as
   "five bags of I sold rice" and did not multiply the price list. */
{
 const r=parseLocal('I just sold five bags of rice');
 eq([r.type,r.product,r.qty,r.amount],['sale','Rice','5 bags',0],
  'I just sold five bags of rice parses SALE Rice 5 bags, amount for price list');
 eq(confirmationMessage({...r,amount:50000},'en-NG'),
  'Recorded, five bags of rice, 50,000 naira.',
  'readback exactly Recorded, five bags of rice, amount naira');
 ok(!confirmationMessage({...r,amount:50000},'en-NG').includes('I sold'),
  'readback never says I sold rice');
 for(const phrase of [
  'I sold five bags of rice','Just sold five bags of rice',
  'Record a sale of five bags of rice','Record that I just sold five bags of rice',
  'Hey Lingo, I just sold five bags of rice']){
  const x=parseLocal(phrase);
  eq([x.type,x.product,x.qty],['sale','Rice','5 bags'],'filler stripped: '+phrase)}
 eq(cleanSpokenProduct('I just sold rice'),'rice','smart product filler stripped');
 eq(cleanSpokenProduct('five bags of rice'),'rice','smart product quantity stripped');
 ok(html.includes('Simple commands — say it like this'),'command guide in app');
 for(const label of ['<b>Sale:</b>','<b>Order:</b>','<b>Invoice:</b>','<b>Reminder:</b>','<b>Message:</b>','<b>Price list:</b>'])
  ok(html.includes(label),'command guide includes '+label);
 ok(html.includes('confirmationMessage(r,currentLanguage,langCfg().recorded)'),
  'addRecord uses exact confirmation message');
}


{
 const guide=[
  ['New order: twenty cartons of milk for Mama Ngozi, 120 thousand naira','order','Milk','20 cartons',120000],
  ['Invoice Chidi for three packs of sugar, 45 thousand naira','invoice','Sugar','3 packs',45000],
  ['Remind me to call the supplier tomorrow morning','reminder','Call the supplier',null,0],
  ['Send a message to Mama Ngozi: your order is ready','message','Your order is ready',null,0]];
 for(const[phrase,type,product,qty,amount]of guide){
  const r=parseLocal(phrase);
  eq([r.type,r.product,r.qty,r.amount],[type,product,qty,amount],'guide example works: '+phrase)}
}

eq(correctTranscript('sort the rice before cooking'),'sort the rice before cooking',
 'genuine sort is not changed');
eq(correctTranscript('I sought a supplier yesterday'),'I sought a supplier yesterday',
 'genuine sought is not changed');
{
 const r=parseLocal('new order twenty cartoons of milk for mama in gozi, one hundred and twenty thousand nara');
 eq([r.type,r.product,r.qty,r.customer,r.amount],
  ['order','Milk','20 cartons','Mama Ngozi',120000],
  'cartoons, Mama Ngozi and thousand nara corrected');
}
{
 const r=parseLocal('invoice cheedy for 3 parks of sooger, 45 thousend naira');
 eq([r.type,r.product,r.qty,r.customer,r.amount],
  ['invoice','Sugar','3 packs','Chidi',45000],
  'customer, packs, sugar and thousand mishears corrected');
}
eq(parseAmount('I sold 10 bags of rice'),0,'bare quantity has no amount');
eq(parseAmount('I sold 10 bags of rice for 5000'),0,
 'bare 5000 without money marker is not treated as amount');
eq(parseAmount('I sold 10 bags of rice for ₦5000'),5000,'naira symbol amount');
eq(parseAmount('I sold 10 bags of rice for 85,000 naira'),85000,'digit naira amount');
eq(parseAmount('I sold five bags of rice for eighty five thousand naira'),85000,
 'spoken thousand amount');
eq(parseAmount('new order 20 cartons of milk, 120k'),120000,'k amount');
eq(parseAmount('I sold 10 thousand bags of rice'),0,
 '10 thousand bags remains quantity');
eq(parseAmount('I sold ten thousand bags of rice'),0,
 'spoken ten thousand bags remains quantity');
eq(parseAmount('I sold 2 bags of rice for five hundred naira'),500,
 'hundred naira amount');
eq(parseAmount('I sold 2 bags of rice for 1.5 million naira'),1500000,
 'million amount');

/* Duplicate fragment: Tobex's exact case — full sale saved, then the tail
   "bags of rice" arrived again and saved as a NOTE. */
{
 const now=Date.now();
 const recent=[{raw:'I sold 10 bags of rice',product:'Rice',at:new Date(now-30000).toISOString()}];
 ok(isCommandFragment('bags of rice','I sold 10 bags of rice'),
  'tail fragment is a substring of the saved command');
 ok(isCommandFragment('10 bags of rice','I sold 10 bags of rice'),
  'quantity fragment is a substring of the saved command');
 eq(isCommandFragment('bags of beans','I sold 10 bags of rice'),false,
  'different product is not a fragment');
 eq(isCommandFragment('I sold 10 bags of rice for 100 thousand naira','I sold 10 bags of rice'),false,
  'longer corrected command is not suppressed as a fragment');
 eq(recentFragmentMatch('bags of rice',recent,now),null,
  'fragment after 15s window is not matched to old record');
 recent[0].at=new Date(now-5000).toISOString();
 eq(recentFragmentMatch('bags of rice',recent,now)?.product,'Rice',
  'fragment within 15s matches the recent sale');
 eq(recentFragmentMatch('I sold 10 bags of rice',recent,now)?.product,'Rice',
  'exact repeat within 15s matches the recent sale');
 eq(recentFragmentMatch('I sold five bags of beans',recent,now),null,
  'new different sale within 15s is allowed');
 eq(parseLocal('bags of rice').type,'note','bare product fragment parses as note');
 eq(hasVerbOrAmount('bags of rice'),false,'bare fragment has no verb or amount');
 ok(hasVerbOrAmount('call the supplier tomorrow'),'note with verb is allowed');
 ok(hasVerbOrAmount('rice stock, fifty thousand naira'),'note with amount is allowed');
 ok(html.includes("parseLocal(t).type==='note'&&!hasVerbOrAmount(t)"),
  'voice NOTE without verb/amount is rejected in addRecord');
 ok(html.includes('recentFragmentMatch(t,records)'),
  'addRecord suppresses recent fragments');
}

/* Price-list path: amount 0 above is what lets applyPrice multiply.
   Static checks keep this wiring from regressing. */
ok(html.includes('const amount=english?parseAmount(t):(Number(parsed.amount)||0)'),
 'Sarvam-105B amount is sanitised against explicit money markers');
ok(html.includes('applyPrice(smart||parseLocal(t))'),
 'zero-amount records still pass through price-list multiplication');
{
 const priceBlock=html.match(/\/\* PRICE-LOGIC-START \*\/([\s\S]*?)\/\* PRICE-LOGIC-END \*\//);
 if(!priceBlock)throw new Error('price logic markers not found');
 const makeApply=(stored)=>{
  const store=new Map([['vd_prices',JSON.stringify(stored)]]);
  const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
  const el={innerHTML:''};
  return new Function('localStorage','fmt','esc','$',
   priceBlock[1]+';return{applyPrice,prices,normalizePriceEntry,normalizePriceUnit,priceCoreTokens,renderPrices}')(
    localStorage,n=>'₦'+Number(n).toLocaleString('en-NG'),x=>String(x),()=>el)};
 const base=makeApply([{name:'bag of rice',unit:'bag',price:10000}]);
 const r=base.applyPrice(parseLocal('I sought 10 bags of rice'));
 eq(r.amount,100000,'price list fills 10 bags × ₦10,000');
 eq(r.priceNote,'10 × ₦10,000 (bag of rice)','price-list note shows multiplication');
 const just=base.applyPrice(parseLocal('I just sold five bags of rice'));
 eq([just.type,just.product,just.qty,just.amount],['sale','Rice','5 bags',50000],
  'price list multiplies bag of rice price x5 for I just sold phrase');
 eq(confirmationMessage(just,'en-NG'),'Recorded, five bags of rice, 50,000 naira.',
  'price-list readback exact after multiplication');
 /* Tobex 24 Dec 23:56: SALE five bags, no price/total on phone.
    Every realistic way of saving the price must match. */
 for(const entry of [
  {name:'rice',unit:'bag',price:10000},
  {name:'Rice',unit:'bags',price:'10,000'},
  {name:'bag of rice',unit:'',price:10000},
  {name:'bags of rice',unit:'per bag',price:10000},
  {name:'Rice (bag)',unit:'bag of rice',price:'₦10000'},
  {name:'rice-bag',unit:'unit',price:10000},
  {name:'Bag Rice',unit:'each',price:10000}]){
  const x=makeApply([entry]).applyPrice(parseLocal('I just sold five bags of rice'));
  eq([x.amount,x.priceMissing],[50000,false],'price variant matches: '+JSON.stringify(entry))}
 /* Tobex screenshot 24 Dec 23:58: price list "Bag of rice per 1 ₦1,000".
    Per 1 = price for one bag, so 5 bags must record ₦5,000, display per bag. */
 for(const unit of ['1','per 1','one','per one','per unit','unit','each','per each','1 unit','/1']){
  const api=makeApply([{name:'Bag of rice',unit,price:1000}]);
  eq(api.prices[0].unit,'bag','generic unit "'+unit+'" normalises to per bag');
  const x=api.applyPrice(parseLocal('I just sold five bags of rice'));
  eq([x.amount,x.priceMissing,x.priceNote],[5000,false,'5 × ₦1,000 (Bag of rice)'],
   'Bag of rice per '+unit+' ₦1,000: 5 bags = ₦5,000');
  eq(confirmationMessage(x,'en-NG'),'Recorded, five bags of rice, 5,000 naira.',
   'per-'+unit+' readback says 5,000 naira')}
 {
  const api=makeApply([{name:'Bag of rice',unit:'1',price:1000}]);
  api.renderPrices();
  /* renderPrices writes to stubbed element via $; assert via normalize + template */
  eq(api.normalizePriceUnit('1','Bag of rice'),'bag','display unit for per 1 is bag');
  ok(html.includes('per ${esc(normalizePriceUnit(x.unit,x.name))}'),
   'price list display uses normalised unit (per bag, never per 1)')}
 const missing=makeApply([]).applyPrice(parseLocal('I just sold five bags of rice'));
 eq([missing.amount,missing.priceMissing],[0,true],'missing price records amount 0 clearly');
 eq(confirmationMessage(missing,'en-NG'),
  'Recorded, five bags of rice, no amount yet. Add the price for rice in My price list below, then say it again.',
  'missing price readback prompts to add price');
 ok(html.includes('id="seedPrice"')&&html.includes("upsertPrice({name:'bag of rice',unit:'bag',price:10000})"),
  'one-tap example price seed exists');
 ok(html.includes("Today\\'s sales total is"),'sale readback includes accumulated today total');
 ok(html.includes('class="amt recAmt'),'record amount displayed prominently even when zero');
 ok(html.includes("💰 Today's sales total"),'today total stat labelled prominently');
}

/* ---- Readback logic ---- */
const readBlock=html.match(/\/\* READBACK-LOGIC-START \*\/([\s\S]*?)\/\* READBACK-LOGIC-END \*\//);
if(!readBlock)throw new Error('readback logic markers not found');

function readbackHarness({fetchImpl,storedRate=null,storedGender=null,language='en-NG',stored={}}={}){
 const store=new Map();
 if(storedRate!==null)store.set('vd_rate',storedRate);
 if(storedGender!==null)store.set('vd_voice_gender',storedGender);
 for(const[k,v]of Object.entries(stored))store.set(k,v);
 const localStorage={
  getItem:k=>store.has(k)?store.get(k):null,
  setItem:(k,v)=>store.set(k,String(v)),
  removeItem:k=>store.delete(k)};
 const utterances=[],audios=[];let cancels=0;
 class SpeechSynthesisUtterance{
  constructor(text){this.text=text}}
 const speechSynthesis={
  cancel(){cancels++},
  speak(u){utterances.push(u);queueMicrotask(()=>u.onend&&u.onend())},
  getVoices(){return[]}};
 class Audio{
  constructor(src){this.src=src;audios.push(this)}
  play(){queueMicrotask(()=>this.onended&&this.onended());return Promise.resolve()}
  pause(){}}
 const keyBlock=html.match(/\/\* KEY-LOGIC-START \*\/([\s\S]*?)\/\* KEY-LOGIC-END \*\//);
 if(!keyBlock)throw new Error('key logic markers not found');
 const voicesBlock=html.match(/const VOICES=\{[\s\S]*?\}\};/);
 if(!voicesBlock)throw new Error('VOICES map not found');
 const api=new Function(
  'localStorage','speechSynthesis','SpeechSynthesisUtterance','Audio','fetch','window',
  `let currentLanguage='${language}';`+keyBlock[1]+voicesBlock[0]+"const voiceCfg=()=>"+"VOICES[currentLanguage];"+
  "const pickVoice=()=>null;"+
  "const langCfg=()=>({bulbul:false,sarvam:'en-IN'});"+
  "const holdWakeForReadback=()=>()=>{};"+
  readBlock[1]+';return{readback,speechRate,voiceGender,nigerianVoiceName,readbackVoiceName,sanitizeKey,validKey,getKey}')(
   localStorage,speechSynthesis,SpeechSynthesisUtterance,Audio,
   fetchImpl||(async()=>{throw new Error('offline')}),{speechSynthesis});
 return{api,utterances,audios,get cancels(){return cancels},store};
}

{
 const h=readbackHarness();
 eq(h.api.speechRate(),1.15,'default pace is faster 1.15x');
 eq(h.api.voiceGender(),'male','default Nigerian voice gender is male');
 eq(h.api.nigerianVoiceName(),'en-NG-AbeoNeural','male voice is Abeo');
 await h.api.readback('Recorded: 10 bags of Rice.');
 eq(h.utterances.length,1,'fallback readback is exactly one utterance');
 eq(h.utterances[0].rate,1.15,'single utterance pace is 1.15x');
 ok(h.cancels>=1,'prior speech is cancelled before readback');
}
{
 const h=readbackHarness({storedRate:'1.3',storedGender:'female'});
 eq(h.api.speechRate(),1.3,'pace slider choice is respected');
 eq(h.api.voiceGender(),'female','female gender choice is persisted');
 eq(h.api.nigerianVoiceName(),'en-NG-EzinneNeural','female voice is Ezinne');
}
{
 // Slow network audio must not arrive later as a second fragment.
 let resolveFetch,fetchCalls=0;
 const slowFetch=(url,options={})=>{
  fetchCalls++;
  if(fetchCalls>1)return Promise.reject(new Error('offline'));
  return new Promise((resolve,reject)=>{
   resolveFetch=resolve;
   options.signal?.addEventListener('abort',()=>{
    const e=new Error('aborted');e.name='AbortError';reject(e)})})};
 const h=readbackHarness({fetchImpl:slowFetch,storedRate:'1'});
 const first=h.api.readback('Recorded: 10 bags of Rice.');
 // Let the first call reach its fetch, then supersede it.
 await new Promise(r=>setTimeout(r,10));
 const second=h.api.readback('Recorded: 5 bags of Rice for 50,000 naira.');
 await new Promise(r=>setTimeout(r,10));
 resolveFetch({
  ok:true,
  headers:{get:k=>k==='x-voice'?'en-NG-AbeoNeural':'audio/mpeg'},
  blob:async()=>new Blob(['stale'])});
 eq(await first,false,'stale slow readback is abandoned');
 eq(await second,true,'newer readback completes');
 eq(h.utterances.length,1,'only the newer readback speaks, once');
 eq(h.utterances[0].text,'Recorded: 5 bags of Rice for 50,000 naira.',
  'newer readback text is complete in one utterance');
}
{
 let ttsBody=null;
 const h=readbackHarness({
  storedRate:'1.25',storedGender:'female',
  fetchImpl:async(url,options)=>{
   ttsBody=JSON.parse(options.body);
   return{ok:true,
    headers:{get:k=>k==='x-voice'?'en-NG-EzinneNeural':'audio/mpeg'},
    blob:async()=>new Blob(['audio'])}}});
 eq(await h.api.readback('Recorded: 10 bags of Rice for 100,000 naira.'),true,
  'Nigerian audio readback completes');
 eq(h.audios.length,1,'Nigerian readback is one audio file');
 eq(h.utterances.length,0,'no browser-voice fragment after Nigerian audio');
 eq(ttsBody.voice,'en-NG-EzinneNeural','TTS request uses female Ezinne voice');
 eq(ttsBody.rate,1.25,'TTS request carries chosen pace');
}
ok(!html.includes('suspendWake(6000)'),
 'fixed 6s wake suspension removed');
ok(html.includes('const releaseWake=holdWakeForReadback()'),
 'wake listening is held until readback finishes');
ok(html.includes("localStorage.setItem('vd_rate','1.15')"),
 'stored slow rate is migrated to 1.15x on load');
ok(html.includes('id="genderFemale"')&&html.includes('Female — Ezinne'),
 'female Nigerian voice choice is in the UI');
ok(html.includes('id="genderMale"')&&html.includes('Male — Abeo'),
 'male Nigerian voice choice is in the UI');
/* Gender + pace for every language, persisted per language */
for(const[lang,male,female]of[
 ['en-IN','en-IN-PrabhatNeural','en-IN-NeerjaNeural'],
 ['hi-IN','hi-IN-MadhurNeural','hi-IN-SwaraNeural'],
 ['es-ES','es-ES-AlvaroNeural','es-ES-ElviraNeural'],
 ['fr-FR','fr-FR-HenriNeural','fr-FR-DeniseNeural'],
 ['ru-RU','ru-RU-DmitryNeural','ru-RU-SvetlanaNeural'],
 ['pt-PT','pt-PT-DuarteNeural','pt-PT-RaquelNeural'],
 ['ar-SA','ar-SA-HamedNeural','ar-SA-ZariyahNeural']]){
 const m=readbackHarness({language:lang});
 eq(m.api.readbackVoiceName(),male,lang+' male voice mapped');
 const f=readbackHarness({language:lang,stored:{['vd_voice_gender_'+lang]:'female',['vd_rate_'+lang]:'1.35'}});
 eq(f.api.voiceGender(),'female',lang+' female choice persisted per language');
 eq(f.api.readbackVoiceName(),female,lang+' female voice mapped');
 eq(f.api.speechRate(),1.35,lang+' pace persisted per language');}
{
 let body=null;
 const h=readbackHarness({language:'fr-FR',
  stored:{'vd_voice_gender_fr-FR':'female','vd_rate_fr-FR':'1.3'},
  fetchImpl:async(url,options)=>{body=JSON.parse(options.body);
   return{ok:true,headers:{get:k=>k==='x-voice'?'fr-FR-DeniseNeural':'audio/mpeg'},
    blob:async()=>new Blob(['audio'])}}});
 eq(await h.api.readback('Enregistré : cinq sacs de riz.'),true,'French readback completes via relay');
 eq(body.voice,'fr-FR-DeniseNeural','TTS request uses French female voice');
 eq(body.rate,1.3,'TTS request carries French pace');}
ok(html.includes("localStorage.setItem('vd_voice_gender_'+currentLanguage"),
 'gender saved per language');
ok(html.includes("localStorage.setItem('vd_rate_'+currentLanguage"),
 'pace saved per language');
ok(html.includes('readback(voiceCfg().preview)'),
 'preview speaks in selected language on change');
ok(html.includes('id="rate" type="range" min="0.9" max="1.4"'),
 'pace slider covers 0.9x to 1.4x');
ok(html.includes("id=\"voicePreview\""),'voice preview button remains');


/* Tobex 25 Dec: Male — Abeo selected but female voice played. Generic
   fallback audio (x-voice not the requested voice) must never play. */
{
 let calls=0;const bodies=[];
 const h=readbackHarness({stored:{'vd_voice_gender_en-NG':'male','vd_pitch_en-NG':'1.8'},
  fetchImpl:async(url,options)=>{calls++;bodies.push(JSON.parse(options.body));
   return{ok:true,headers:{get:k=>k==='x-voice'?'en-NG':'audio/mpeg'},
    blob:async()=>new Blob(['generic-female'])}}});
 eq(h.api.readbackVoiceName(),'en-NG-AbeoNeural','male selection forces Abeo');
 eq(await h.api.readback('Recorded, five bags of rice, 5,000 naira.'),true,
  'generic female relay audio rejected, device fallback speaks');
 eq(calls,2,'relay retried once for exact Abeo voice');
 ok(bodies.every(b=>b.voice==='en-NG-AbeoNeural'),'both relay attempts request Abeo');
 eq(h.audios.length,0,'generic female audio never played');
 eq(h.utterances.length,1,'exactly one fallback utterance');
 ok(h.utterances[0].pitch<=0.85,'male device fallback pitch clamped low, not female-high');
}
{
 let body=null;
 const h=readbackHarness({stored:{'vd_voice_gender_en-NG':'male'},
  fetchImpl:async(url,options)=>{body=JSON.parse(options.body);
   return{ok:true,headers:{get:k=>k==='x-voice'?'en-NG-AbeoNeural':'audio/mpeg'},
    blob:async()=>new Blob(['abeo'])}}});
 eq(await h.api.readback('Recorded, five bags of rice, 5,000 naira.'),true,'Abeo relay audio plays');
 eq(body.voice,'en-NG-AbeoNeural','preview/record relay request is Abeo when male');
 eq(h.audios.length,1,'Abeo audio is the single readback');
 eq(h.utterances.length,0,'no device voice after Abeo audio');
}
ok(html.includes("localStorage.removeItem('vd_voice_'+currentLanguage)"),
 'gender change clears saved device voice override');
ok(!html.includes('||pool[0]'),'device fallback never defaults to first (female) voice');
{
 const tts=readFileSync(new URL('./functions/api/tts.js',import.meta.url),'utf8');
 ok(!tts.includes('translate.google.com'),'relay has no generic female Google fallback');
 ok(tts.includes("'X-Voice':voice"),'relay confirms exact voice in x-voice header');
}

/* ---- Sarvam points sprint: 10 Indian languages + 3 Sarvam products ---- */
{
 const indian=['hi-IN','bn-IN','ta-IN','te-IN','mr-IN','gu-IN','kn-IN','ml-IN','pa-IN','or-IN'];
 for(const code of indian){
  ok(html.includes(`<option value="${code}">`),`language option ${code} in app`);
  ok(html.includes(`'${code}':{label:`),`LANGS entry ${code}`);
  ok(html.includes(`'${code}':{male:`),`male/female voices ${code}`)}
 ok(html.includes("sarvam:'od-IN'"),'Odia maps to Sarvam od-IN code');
 for(const name of ['Hindi','Bengali','Tamil','Telugu','Marathi','Gujarati','Kannada','Malayalam','Punjabi','Odia'])
  ok(html.includes(name),`Indian language named in app: ${name}`);
 ok(html.includes("fd.append('model','saaras:v3')")&&html.includes('https://api.sarvam.ai/speech-to-text'),'Saaras STT integration in code');
 ok(html.includes("model:'bulbul:v3'")&&html.includes('https://api.sarvam.ai/text-to-speech'),'Bulbul TTS integration in code');
 ok(html.includes("model:'sarvam-105b'"),'Sarvam-105B parsing integration in code');
 ok(!html.includes("'anushka'")&&!html.includes("'abhilash'"),'no invalid bulbul:v3 speaker names');
 ok(html.includes('BULBUL_SPEAKERS')&&html.includes("speaker:bulbulSpeaker(cfg.sarvam)"),'Bulbul speaker chosen per Indian language + gender');
 const tts=readFileSync(new URL('./functions/api/tts.js',import.meta.url),'utf8');
 for(const v of ['bn-IN-BashkarNeural','ta-IN-PallaviNeural','te-IN-MohanNeural','kn-IN-SapnaNeural','ml-IN-SobhanaNeural'])
  ok(tts.includes(v),`TTS relay allowlists ${v}`);
}

console.log(`\nAll ${pass} VoiceDesk checks passed`);

/* ---- Key sanitising: pasted smart chars must not break fetch headers ---- */
{
 const h=readbackHarness({stored:{vd_key:'  "sk-abc+123/xyz=-456789" '}});
 eq(h.api.getKey(),'sk-abc+123/xyz=-456789','key punctuation preserved exactly, quotes/space stripped');
 eq(h.store.get('vd_key'),'sk-abc+123/xyz=-456789','cleaned key written back to storage');
 eq(h.api.sanitizeKey('Bearer sk-abc123456789'),'sk-abc123456789','Bearer label stripped');
 eq(h.api.sanitizeKey('api-subscription-key: sk-abc123456789'),'sk-abc123456789','header label stripped');
 eq(h.api.validKey('sk-••••••••••'),false,'masked key rejected');
 ok(!html.includes("'Authorization':'Bearer '+key"),'chat sends api-subscription-key only, no dual auth');
 ok(html.includes("https://api.sarvam.ai/v2/chat/completions"),'chat V2 primary endpoint');
 ok(html.includes("https://api.sarvam.ai/v1/chat/completions"),'chat V1 legacy fallback');
 ok(html.includes("https://api.sarvam.ai/v2/models"),'key verified against /v2/models on save');
 new Headers({'api-subscription-key':h.api.getKey()});
 ok(true,'cleaned key is a legal fetch header');
 const bad=readbackHarness({stored:{vd_key:'!!!'}});
 eq(bad.api.getKey(),'','invalid stored key is cleared');
 eq(bad.api.validKey('short'),false,'too-short key rejected');
}
