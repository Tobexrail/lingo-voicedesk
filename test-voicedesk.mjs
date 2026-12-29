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
 const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 let parses=scripts.length>=2;try{scripts.forEach(s=>new Function(s))}catch(e){parses=false;console.error(e)}
 ok(parses,'entire inline script parses (no syntax error)');
 ok(html.includes('v2026.12.29-10:45 WAT'),'visible cache-bust version stamp present');
}

/* ---- Parse logic ---- */
const parseBlock=html.match(/\/\* PARSE-LOGIC-START \*\/([\s\S]*?)\/\* PARSE-LOGIC-END \*\//);
if(!parseBlock)throw new Error('parse logic markers not found');
const parseApi=new Function(
 "let currentLanguage='en-NG';"+parseBlock[1]+
 ';return{correctTranscript,parseAmount,parseLocal,parseQuantity,parseCredit,parseLoss,parseInventory,computeInventory,parseSalesQuestion,isCommandFragment,recentFragmentMatch,hasVerbOrAmount,cleanSpokenProduct,confirmationMessage,parseCorrectionCommand,reconciliation,ensureInvoiceIds,negativeStockWarning,encryptBackupData,decryptBackupData,parseExpense,parseCustomerBalanceQuestion,customerBalance,parseHinglishSale,parseProfitQuestion,weeklyBestSeller,KIRANA_ITEMS,RECYCLE_RETENTION_MS,recycleExpiresAt,makeRecycleEntries,normalizeRecycleEntries,purgeRecycleBin,recycleDaysLeft,mergeRestoredRecords,parseRepeatSaleCommand,lastSaleRecord,makeRepeatSale,parseDailyProfitCommand,dailyProfitSummary,lowStockAlertText,owingCustomers,paymentReminderText}')();
const {correctTranscript,parseAmount,parseLocal,parseCredit,parseLoss,parseInventory,computeInventory,parseSalesQuestion,isCommandFragment,recentFragmentMatch,hasVerbOrAmount,cleanSpokenProduct,confirmationMessage,parseCorrectionCommand,reconciliation,ensureInvoiceIds,negativeStockWarning,encryptBackupData,decryptBackupData,parseExpense,parseCustomerBalanceQuestion,customerBalance,parseHinglishSale,parseProfitQuestion,weeklyBestSeller,KIRANA_ITEMS,RECYCLE_RETENTION_MS,recycleExpiresAt,makeRecycleEntries,normalizeRecycleEntries,purgeRecycleBin,recycleDaysLeft,mergeRestoredRecords,parseRepeatSaleCommand,lastSaleRecord,makeRepeatSale,parseDailyProfitCommand,dailyProfitSummary,lowStockAlertText,owingCustomers,paymentReminderText}=parseApi;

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
 ok(html.includes('id="seedPrice"')&&html.includes("upsertPrice({name:'bag of rice',unit:'bag',price:900})"),
  'one-tap example price seed exists');
 ok(html.includes("Today\\'s sales total is"),'sale readback includes accumulated today total');
 ok(html.includes('class="amt recAmt'),'record amount displayed prominently even when zero');
 ok(html.includes('Total Sales Today'),'today total stat labelled prominently');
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



ok(html.includes('voicePanel')&&html.includes('id="ovMic"')&&html.includes('Ready to listen'),'v4: dark voice panel right, functional mic');
ok(html.includes('Sales Performance')&&html.includes('Recent Transactions')&&html.includes('Top-Selling Products')&&html.includes('Alerts &amp; Notifications'),'v4: reference overview panels');
ok(html.includes('Tobexrail')&&html.includes('Business Owner')&&html.includes('exportBtn'),'v4: sidebar profile + top export');
ok(html.includes('.sidebar{display:none!important}')&&html.includes('.bottomnav{display:flex!important'),'v4.1: mobile sidebar hidden, bottom nav visible');
ok(html.includes('overflow-x:hidden')&&html.includes('grid-template-columns:repeat(2,minmax(0,1fr))!important'),'v4.1: no overflow, 2-col metric cards');
ok(html.includes('.miniStrip>span{background:#fff'),'v4.1: expenses/records deliberate cards');

ok(html.includes('.stat.today b{color:var(--text)}'),'v4.2: Total Sales amount visible (not white-on-white)');
ok(html.includes('id="moreBtn"')&&html.includes('id="moreSheet"')&&html.includes('data-nav="customers" role="menuitem"')&&html.includes('data-nav="invoices" role="menuitem"'),'v4.2: More menu with Customers/Invoices/Reports/Settings');
ok(html.includes('padding-bottom:calc(140px + env(safe-area-inset-bottom))'),'v4.2: bottom padding clears fixed nav');
ok(html.includes('.stat{padding:12px}')&&html.includes('.stat .spark{height:16px'),'v4.2: compact mobile metric cards');
ok(html.includes('id="salesHeading"')&&html.includes("'Invoices & Payments':'Sales, Orders & Records'")&&html.includes('id="salesSub"'),'invoices workspace heading distinct from sales');

ok(html.includes('No sales recorded yet.')&&html.includes('Your sales performance will appear here')&&html.includes('chartEmpty'),'v5: zero-sales chart empty state, no awkward axis labels');
ok(html.includes('wsHead')&&html.includes('wsStats')&&html.includes('renderWorkspaceExtra'),'v5: workspace headers + summary strips');
for(const id of ['wsCreditTotal','wsStockUnits','wsNetToday','wsSalesToday'])ok(html.includes('id="'+id+'"'),'v5: real-data summary '+id);
ok(html.includes('Who owes you, at a glance')&&html.includes('Stock on hand')&&html.includes('Your day, reconciled')&&html.includes('Voice, privacy'),'v5: all workspace views titled');
ok(html.includes('data-theme="light"')&&html.includes('id="themeToggle"'),'theme: light approved default + toggle in topbar');
ok(html.includes("localStorage.getItem('vd_theme')")&&html.includes("localStorage.setItem('vd_theme',next)"),'theme: persisted on device via vd_theme');
ok(html.includes('html[data-theme="dark"]')&&html.includes('--bg:#071F17')&&html.includes('aria-pressed'),'theme: dark emerald variant + accessible toggle state');
console.log(`\nAll ${pass} VoiceDesk checks passed`);


/* ---- 28 Dec pre-final: India-first, credit, questions, confirm, CSV, proxy ---- */
{
 eq(parseAmount('I sold five bags of rice for ₹4,500'),4500,'rupee symbol amount');
 eq(parseAmount('Rahul owes me 5 thousand rupees'),5000,'spoken rupees amount');
 const c=parseCredit('Rahul owes me ₹5,000');
 eq([c.type,c.customer,c.amount],['credit','Rahul',5000],'credit parse: Rahul owes me');
 const pay=parseCredit('Rahul paid 2000');
 eq([pay.type,pay.customer,pay.amount],['payment','Rahul',2000],'payment parse: Rahul paid');
 eq(parseLocal('Chidi owes me 5000').type,'credit','parseLocal routes credit');
 eq(parseCredit('I sold five bags of rice'),null,'sale is not credit');
 eq(parseSalesQuestion('How much did I sell today?'),'today','sales question today');
 eq(parseSalesQuestion('How much did I sell this week?'),'week','sales question week');
 eq(parseSalesQuestion('I sold five bags of rice'),null,'sale is not a question');
 ok(html.includes("currentLanguage='en-IN'"),'default language English India');
 ok(html.indexOf('<option value="en-IN">')<html.indexOf('<option value="en-NG">'),'India option listed first');
 ok(html.includes('30-second tutorial')&&html.includes('₹4,500'),'tutorial with rupee example');
 ok(html.includes('id="confirmCard"')&&html.includes('confirmUndo')&&html.includes('confirmEdit'),'confirmation card Save/Edit/Undo');
 ok(html.includes('id="creditList"')&&html.includes('Credit balances'),'credit balances section');
 ok(html.includes('id="exportCsv"')&&html.includes('lingo-records.csv'),'CSV export button');
 ok(html.includes('Settings — voice, sample'),'voice/API/sample wrapped in Settings');
 ok(html.includes("'/api/sarvam'"),'client tries server proxy without personal key');
 const proxy=readFileSync(new URL('./functions/api/sarvam.js',import.meta.url),'utf8');
 ok(proxy.includes('env.SARVAM_API_KEY'),'proxy reads key from env only');
 ok(!/sk-[A-Za-z0-9]/.test(proxy),'no key value in proxy file');
 ok(proxy.includes('rateLimited')&&proxy.includes('not_configured'),'proxy rate limit + fallback signal');
}


ok(html.includes('voicePanel')&&html.includes('id="ovMic"')&&html.includes('Ready to listen'),'v4: dark voice panel right, functional mic');
ok(html.includes('Sales Performance')&&html.includes('Recent Transactions')&&html.includes('Top-Selling Products')&&html.includes('Alerts &amp; Notifications'),'v4: reference overview panels');
ok(html.includes('Tobexrail')&&html.includes('Business Owner')&&html.includes('exportBtn'),'v4: sidebar profile + top export');
ok(html.includes('id="salesHeading"')&&html.includes("'Invoices & Payments':'Sales, Orders & Records'")&&html.includes('id="salesSub"'),'invoices workspace heading distinct from sales');

ok(html.includes('No sales recorded yet.')&&html.includes('Your sales performance will appear here')&&html.includes('chartEmpty'),'v5: zero-sales chart empty state, no awkward axis labels');
ok(html.includes('wsHead')&&html.includes('wsStats')&&html.includes('renderWorkspaceExtra'),'v5: workspace headers + summary strips');
for(const id of ['wsCreditTotal','wsStockUnits','wsNetToday','wsSalesToday'])ok(html.includes('id="'+id+'"'),'v5: real-data summary '+id);
ok(html.includes('Who owes you, at a glance')&&html.includes('Stock on hand')&&html.includes('Your day, reconciled')&&html.includes('Voice, privacy'),'v5: all workspace views titled');
ok(html.includes('data-theme="light"')&&html.includes('id="themeToggle"'),'theme: light approved default + toggle in topbar');
ok(html.includes("localStorage.getItem('vd_theme')")&&html.includes("localStorage.setItem('vd_theme',next)"),'theme: persisted on device via vd_theme');
ok(html.includes('html[data-theme="dark"]')&&html.includes('--bg:#071F17')&&html.includes('aria-pressed'),'theme: dark emerald variant + accessible toggle state');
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

/* ---- 28 Dec tester-requested: loss recording + inventory counting ---- */
{
 const bare=parseLoss('I lost 5000');
 eq([bare.type,bare.product,bare.qty,bare.amount],['loss','Money lost',null,5000],'loss: I lost 5000');
 const sym=parseLoss('I lost ₹5,000');
 eq([sym.type,sym.product,sym.amount],['loss','Money lost',5000],'loss: rupee symbol, no symbol product');
 const qtyOnly=parseLoss('loss of 3 bags');
 eq([qtyOnly.type,qtyOnly.product,qtyOnly.qty,qtyOnly.amount],['loss','Stock loss','3 bags',0],'loss: loss of 3 bags');
 const goods=parseLoss('loss of 3 bags of rice');
 eq([goods.type,goods.product,goods.qty,goods.amount],['loss','Rice','3 bags',0],'loss: 3 bags of rice, amount for price list');
 const spoken=parseLoss('I lost five thousand rupees');
 eq([spoken.type,spoken.amount],['loss',5000],'loss: spoken five thousand rupees');
 const valued=parseLoss('I lost 3 bags of rice worth ₹2,700');
 eq([valued.product,valued.qty,valued.amount],['Rice','3 bags',2700],'loss: stock loss with stated value');
 eq(parseLoss('we made a loss of 5000').product,'Money lost','loss: we made a loss keeps no filler product');
 eq(parseLoss('I lost my phone'),null,'loss: bare lost item without amount/qty is not a loss record');
 eq(parseLoss('How much did I lose today?'),null,'loss: question is not a loss record');
 eq(parseLocal('I lost 5000').type,'loss','parseLocal routes loss');
 eq(parseLocal('I sold five bags of rice for ₹4,500').type,'sale','sale still routes sale, not loss');

 const inv=parseInventory('I have 20 bags of rice in stock');
 eq([inv.type,inv.product,inv.qty,inv.amount],['inventory','Rice','20 bags',0],'inventory: I have 20 bags of rice in stock');
 const counted=parseInventory('stock count 20 bags rice');
 eq([counted.type,counted.product,counted.qty],['inventory','Rice','20 bags'],'inventory: stock count 20 bags rice');
 eq(parseInventory('inventory: 20 bags of rice').qty,'20 bags','inventory: inventory colon form');
 eq(parseInventory('I sold five bags of rice'),null,'inventory: sale is not a stock count');
 eq(parseLocal('I have 20 bags of rice in stock').type,'inventory','parseLocal routes inventory');

 const sale=parseLocal('I sold five bags of rice for ₹4,500');
 eq(computeInventory([inv,sale]).map(x=>[x.product,x.qty,x.unit]),[['Rice',15,'bag']],
  'inventory: matching sale reduces stock 20 -> 15');
 eq(computeInventory([inv,sale,goods])[0].qty,12,'inventory: stock loss also reduces 15 -> 12');
 const recount=parseInventory('stock count 30 bags rice');
 eq(computeInventory([inv,sale,recount])[0].qty,30,'inventory: fresh count resets balance');
 const other=parseLocal('I sold five bags of beans for ₹3,000');
 eq(computeInventory([inv,other])[0].qty,20,'inventory: different goods do not reduce rice stock');
 const wrongUnit=parseLocal('I sold five kg of rice for ₹500');
 eq(computeInventory([inv,wrongUnit])[0].qty,20,'inventory: different unit does not reduce bag stock');
 eq(computeInventory([sale]).length,0,'inventory: sale before any count creates no stock');
 ok(computeInventory([parseInventory('stock count 2 bags rice'),sale])[0].qty<0,
  'inventory: oversell is visible as negative, not hidden');

 ok(html.includes('id="lossTotal"')&&html.includes("Today's Losses"),'today loss total stat');
 ok(html.includes('id="inventoryList"')&&html.includes('Inventory — stock on hand'),'inventory section');
 ok(html.includes('I lost ₹5,000')&&html.includes('I have 20 bags of rice in stock'),
  'tutorial/commands/examples carry loss + inventory phrases');
 ok(html.includes("'loss','inventory','reminder'"),'edit type options include loss + inventory');
 ok(html.includes('parseExpense(t)||parseCredit(t)||parseLoss(t)||parseInventory(t)'),
  'loss/inventory parse locally, never re-typed by smart parser');
}

/* ---- 28 Dec judge polish ---- */
{
 eq(parseCorrectionCommand('Undo last'),{action:'undo'},'correction: undo last');
 eq(parseCorrectionCommand('undo that'),{action:'undo'},'correction: undo that');
 eq(parseCorrectionCommand('Change that to ₹6,000'),{action:'changeAmount',amount:6000},'correction: change that to rupee amount');
 eq(parseCorrectionCommand('change last amount to 6000'),{action:'changeAmount',amount:6000},'correction: change last amount bare');
 eq(parseCorrectionCommand('I sold five bags of rice for ₹4,500'),null,'correction: sale is not a correction');

 const today=new Date().toDateString();
 const list=[parseInventory('I have 20 bags of rice in stock'),
  {type:'sale',product:'Rice',qty:'5 bags',amount:4500,at:new Date().toISOString()},
  {type:'credit',product:'Credit given',customer:'Rahul',amount:5000,at:new Date().toISOString()},
  {type:'payment',product:'Payment received',customer:'Rahul',amount:2000,at:new Date().toISOString()},
  {type:'loss',product:'Money lost',amount:1000,at:new Date().toISOString()}];
 const rec=reconciliation(list,today);
 eq([rec.cashSalesToday,rec.creditGivenToday,rec.paymentsToday,rec.creditOwed,rec.owingCustomers,rec.lossToday,rec.stockItems,rec.stockUnits],
    [4500,5000,2000,3000,1,1000,1,15],'reconciliation: cash/credit/payment/owed/loss/stock split');

 const invList=[{type:'sale',product:'Rice'},{type:'invoice',product:'Sugar',invoiceNo:'INV-0007'},{type:'order',product:'Milk'},{type:'note',product:'Hi'}];
 eq(ensureInvoiceIds(invList),2,'invoice ids: assigns missing sale/order only');
 eq(invList.map(r=>r.invoiceNo||null),['INV-0008','INV-0007','INV-0009',null],'invoice ids: sequential after existing max');
 eq(ensureInvoiceIds(invList),0,'invoice ids: idempotent');

 const counted=[parseInventory('I have 20 bags of rice in stock')];
 const oversell=parseLocal('I sold 25 bags of rice for ₹22,500');
 ok(negativeStockWarning(counted,oversell)?.includes('only 20 bags counted'),'stock warning: oversell names counted stock');
 eq(negativeStockWarning(counted,parseLocal('I sold five bags of rice for ₹4,500')),null,'stock warning: normal sale quiet');
 eq(negativeStockWarning([],oversell),null,'stock warning: no count, no warning');

 const envelope=await encryptBackupData({records:[{type:'sale',amount:4500}],prices:[]},'test-passphrase');
 eq([envelope.kind,envelope.cipher],['encrypted-backup','AES-GCM-256'],'backup: envelope kind/cipher');
 ok(!JSON.stringify(envelope).includes('4500'),'backup: plaintext amount not visible');
 eq((await decryptBackupData(envelope,'test-passphrase')).records[0].amount,4500,'backup: decrypt roundtrip');
 let rejected=false;try{await decryptBackupData(envelope,'wrong-passphrase')}catch(e){rejected=true}
 ok(rejected,'backup: wrong passphrase rejected');

 ok(html.includes('id="cashTotal"')&&html.includes('Cash Received'),'KPI: cash sales stat');
 ok(html.includes('id="creditOwedTotal"')&&html.includes('Outstanding Credit'),'KPI: credit owed stat');
 ok(html.includes('End-of-day reconciliation')&&html.includes('id="copySummary"'),'reconciliation card + copy summary');
 ok(html.includes('wa.me/?text=')&&html.includes('summaryText()'),'WhatsApp summary route');
 ok(html.includes('id="exportBackup"')&&html.includes('id="importBackup"')&&html.includes('AES-GCM'),'encrypted backup UI');
 ok(!html.includes('<details open style="text-align:left;background:#fff8dc'),'tutorial collapsed by default');
 ok(html.includes('How to use Lingo — 30-second tutorial'),'tutorial title still visible');
 ok(html.includes('r.invoiceNo')&&html.includes('INVOICE ${r.invoiceNo'),'invoice id in records/dialog/text');
 ok(html.includes('parseCorrectionCommand(t)'),'addRecord handles corrections');
 ok(html.includes('r.stockWarning=negativeStockWarning(records,r)'),'addRecord computes stock warning before push');
}

/* ---- 28 Dec final safe subset ---- */
{
 const e1=parseExpense('I paid 2000 for transport');
 eq([e1.type,e1.product,e1.amount],['expense','Transport',2000],'expense: I paid 2000 for transport');
 const e2=parseExpense('expense rent 5000');
 eq([e2.type,e2.product,e2.amount],['expense','Rent',5000],'expense: expense rent 5000');
 eq(parseLocal('I paid ₹2,000 for transport').type,'expense','expense: parseLocal routes expense');
 eq(parseExpense('Rahul paid ₹2,000'),null,'expense: customer payment is not expense');
 eq(parseCredit('Rahul paid ₹2,000').type,'payment','expense guard: Rahul paid stays payment');
 eq(parseExpense('How much did I sell today?'),null,'expense: question is not expense');

 const today=new Date().toDateString();
 const list=[parseInventory('I have 20 bags of rice in stock'),
  {type:'sale',product:'Rice',qty:'16 bags',amount:4500,at:new Date().toISOString()},
  {type:'payment',product:'Payment received',customer:'Rahul',amount:2000,at:new Date().toISOString()},
  {type:'credit',product:'Credit given',customer:'Rahul',amount:5000,at:new Date().toISOString()},
  {type:'expense',product:'Transport',amount:2000,at:new Date().toISOString()},
  {type:'loss',product:'Money lost',amount:1000,at:new Date().toISOString()}];
 const rec=reconciliation(list,today);
 eq([rec.expensesToday,rec.expensesCountToday,rec.estimatedNetToday],[2000,1,3500],
  'dashboard: expenses + estimated net cash+payments-expenses-loss');
 eq(rec.lowStock.map(x=>[x.product,x.qty]),[['Rice',4]],'low stock: <=5 alert includes 4 bags');
 eq(reconciliation([parseInventory('I have 6 bags of rice in stock')],today).lowStock.length,0,
  'low stock: 6 is not low');

 eq(parseCustomerBalanceQuestion('How much does Rahul owe me?'),'Rahul','balance question: how much does Rahul owe me');
 eq(customerBalance(list,'rahul'),{found:true,balance:3000},'balance: Rahul owes 3000 case-insensitive');
 eq(customerBalance(list,'Priya'),{found:false,balance:0},'balance: unknown customer not found');

 ok(html.includes('id="expenseTotal"')&&html.includes('Expenses today'),'dashboard: expenses stat');
 ok(html.includes('id="netTotal"')&&html.includes('Estimated Profit'),'dashboard: estimated net labelled estimate');
 ok(html.includes('id="lowStockAlert"')&&html.includes('Low stock alert (≤5)'),'low stock alert UI');
 ok(html.includes('Privacy — what stays, what leaves')&&html.includes('Stays on this device')&&html.includes('Leaves this device only when a voice/AI service is used')&&html.includes('Your business records are stored locally on this device')&&html.includes('Export an encrypted backup regularly'),'privacy clarity note');
 ok(html.includes('id="currency"')&&html.includes('value="INR"')&&html.includes('value="NGN"')&&html.includes('value="USD"'),'currency selector INR/NGN/USD');
 ok(html.includes("localStorage.setItem('vd_currency'")&&html.includes("localStorage.getItem('vd_currency')"),'currency persisted independently');
 ok(html.includes("'expense','loss','inventory'"),'edit/smart types include expense');
}

/* ---- 28 Dec final audit additions ---- */
{
 const h=parseHinglishSale('Rahul ko five bags rice sell kiya, total four thousand five hundred');
 eq([h.type,h.product,h.qty,h.customer,h.amount],['sale','Rice','5 bags','Rahul',4500],'hinglish: Rahul ko five bags rice sell kiya total 4500');
 eq(parseLocal('Rahul ko five bags rice sell kiya, total four thousand five hundred').amount,4500,'hinglish: parseLocal routes hinglish sale');
 eq(parseHinglishSale('I sold five bags of rice'),null,'hinglish guard: plain English sale not hinglish');
 eq(parseProfitQuestion('Aaj mera kitna profit hua?'),'hinglish','profit question: Hinglish');
 eq(parseProfitQuestion('How much profit did I make today?'),'english','profit question: English');
 eq(parseProfitQuestion('I sold rice for profit'),null,'profit guard: statement not question');
 const now=new Date();const iso=d=>d.toISOString();
 const wk=[{type:'sale',product:'rice',amount:4500,at:iso(now)},{type:'sale',product:'Rice',amount:900,at:iso(now)},
  {type:'sale',product:'Dal',amount:2000,at:iso(now)},{type:'expense',product:'Rent',amount:9999,at:iso(now)}];
 eq(weeklyBestSeller(wk,now),{product:'Rice',amount:5400,count:2},'best seller week: aggregates case-insensitively');
 eq(weeklyBestSeller([],now),null,'best seller week: none when no sales');
 eq(reconciliation(wk,now.toDateString()).bestSellerWeek.product,'Rice','reconciliation includes best seller');
 eq(KIRANA_ITEMS.map(x=>[x.name,x.price]),[['bag of rice',900],['dal',120],['atta',45],['sugar',45],['milk',30]],'kirana seed items/prices INR');
 ok(html.includes('id="seedKirana"')&&html.includes('Kirana mode'),'kirana seed button UI');
 ok(html.includes('Aaj mera kitna profit hua?')&&html.includes('parseProfitQuestion(t)'),'profit question wired in addRecord');
 ok(html.includes('Best seller this week'),'best seller in reconciliation UI');
}

ok(html.includes('class="sidebar"')&&html.includes('Voice Assistant')&&html.includes('Customers & Credit'),'dashboard: sidebar nav');
ok(html.includes('id="weeklyChart"')&&html.includes('renderWeeklyChart'),'dashboard: weekly sales chart from records');
ok(html.includes('width:232px')&&html.includes('id="bizDate"')&&html.indexOf('id="salesTotal"')<html.indexOf('id="voice"'),'dashboard v2.1: 250px sidebar, date, metrics before voice');
ok(html.includes('id="overviewTop"')&&html.includes('id="overviewLow"')&&html.includes('id="overviewOwing"'),'dashboard v2.1: overview insights from real data');
ok(html.includes('id="voiceModeState"')&&html.includes('Recent transactions'),'dashboard v2.1: voice states + transactions table');
ok(html.includes('class="bottomnav"')&&html.includes('#087F5B'),'dashboard: mobile bottom nav + emerald palette');
ok(html.includes('data-view="overview"')&&html.includes('function showView')&&html.includes("showView((location.hash"),'v3: view-switching workspaces, overview default');
ok(html.includes('id="sparkSales"')&&html.includes('renderSparks'),'v3: metric sparklines from real records');
ok(html.includes('insightGrid')&&html.includes('grid-template-columns:minmax(0,1fr) 330px'),'v3: right insights panel on overview');
ok(html.includes('Inter,Manrope')&&html.includes('Speak. Lingo records it.'),'v3: Inter/Manrope + dedicated voice workspace');
ok(html.includes('voicePanel')&&html.includes('id="ovMic"')&&html.includes('Ready to listen'),'v4: dark voice panel right, functional mic');
ok(html.includes('Sales Performance')&&html.includes('Recent Transactions')&&html.includes('Top-Selling Products')&&html.includes('Alerts &amp; Notifications'),'v4: reference overview panels');
ok(html.includes('Tobexrail')&&html.includes('Business Owner')&&html.includes('exportBtn'),'v4: sidebar profile + top export');
ok(html.includes('id="salesHeading"')&&html.includes("'Invoices & Payments':'Sales, Orders & Records'")&&html.includes('id="salesSub"'),'invoices workspace heading distinct from sales');

ok(html.includes('No sales recorded yet.')&&html.includes('Your sales performance will appear here')&&html.includes('chartEmpty'),'v5: zero-sales chart empty state, no awkward axis labels');
ok(html.includes('wsHead')&&html.includes('wsStats')&&html.includes('renderWorkspaceExtra'),'v5: workspace headers + summary strips');
for(const id of ['wsCreditTotal','wsStockUnits','wsNetToday','wsSalesToday'])ok(html.includes('id="'+id+'"'),'v5: real-data summary '+id);
ok(html.includes('Who owes you, at a glance')&&html.includes('Stock on hand')&&html.includes('Your day, reconciled')&&html.includes('Voice, privacy'),'v5: all workspace views titled');
ok(html.includes('data-theme="light"')&&html.includes('id="themeToggle"'),'theme: light approved default + toggle in topbar');
ok(html.includes("localStorage.getItem('vd_theme')")&&html.includes("localStorage.setItem('vd_theme',next)"),'theme: persisted on device via vd_theme');
ok(html.includes('html[data-theme="dark"]')&&html.includes('--bg:#071F17')&&html.includes('aria-pressed'),'theme: dark emerald variant + accessible toggle state');
console.log(`\nAll ${pass} VoiceDesk checks passed`);

/* ---- 29 Dec: clear all records -> recycle bin, restore <30d, purge >=30d ---- */
{
 const deletedAt='2026-12-29T08:00:00.000Z';
 eq(RECYCLE_RETENTION_MS,30*24*60*60*1000,'recycle: retention is exactly 30 days');
 eq(recycleExpiresAt(deletedAt),'2027-01-28T08:00:00.000Z','recycle: expiry = deleted + 30 days');
 const recs=[
  {id:'a',type:'sale',product:'Rice',qty:'5 bags',amount:4500,invoiceNo:'INV-0001',at:'2026-12-29T07:00:00.000Z'},
  {id:'b',type:'credit',product:'Credit given',customer:'Rahul',amount:5000,at:'2026-12-29T07:30:00.000Z'}];
 const entries=makeRecycleEntries(recs,deletedAt,'bin-test');
 eq(entries.length,2,'recycle: clear-all moves every record into bin entries');
 eq([entries[0].batchId,entries[0].deletedAt,entries[0].expiresAt,entries[0].record.product],
    ['bin-test',deletedAt,'2027-01-28T08:00:00.000Z','Rice'],'recycle: entry keeps batch, dates, full record');
 recs[0].product='Changed later';
 eq(entries[0].record.product,'Rice','recycle: bin copy is independent of later edits');
 eq(purgeRecycleBin(entries,'2027-01-28T07:59:59.000Z').length,2,'recycle: still restorable just before 30 days');
 eq(purgeRecycleBin(entries,'2027-01-28T08:00:00.000Z').length,0,'recycle: auto-deleted at exactly 30 days');
 eq(purgeRecycleBin(entries,'2027-02-15T08:00:00.000Z').length,0,'recycle: auto-deleted after 30 days');
 eq(recycleDaysLeft(entries[0],'2026-12-29T08:00:00.000Z'),30,'recycle: 30 days left on clear day');
 eq(recycleDaysLeft(entries[0],'2027-01-27T09:00:00.000Z'),1,'recycle: 1 day left near expiry');
 eq(recycleDaysLeft(entries[0],'2027-01-28T08:00:00.000Z'),0,'recycle: 0 days left at expiry');
 eq(normalizeRecycleEntries([{record:{id:'x'},deletedAt},null,{record:null,deletedAt},{record:{id:'y'},deletedAt:'nope'}]).length,1,
    'recycle: malformed stored entries dropped, valid kept');
 eq(normalizeRecycleEntries('junk'),[],'recycle: non-array stored bin becomes empty');
 const merged=mergeRestoredRecords([],entries);
 eq([merged.restored,merged.skipped,merged.records.map(r=>r.id)],[2,0,['a','b']],
    'recycle: restore all brings records back in date order');
 const dup=mergeRestoredRecords(merged.records,entries);
 eq([dup.restored,dup.skipped,dup.records.length],[0,2,2],'recycle: restoring duplicates never duplicates records');
 const conflict=mergeRestoredRecords(
  [{id:'new',type:'sale',product:'Dal',amount:1200,invoiceNo:'INV-0001',at:'2026-12-30T07:00:00.000Z'}],entries);
 eq(conflict.records.find(r=>r.id==='a').invoiceNo,'INV-0002',
    'recycle: restored invoice renumbered when number was reused after clear');
 eq(new Set(conflict.records.map(r=>r.invoiceNo).filter(Boolean)).size,
    conflict.records.filter(r=>r.invoiceNo).length,'recycle: no duplicate invoice numbers after restore');
 ok(html.includes('id="clearAllRecords"')&&html.includes('Clear all records'),'recycle UI: clear-all button in Sales');
 ok(html.includes('id="recycleBinCard"')&&html.includes('Recycle bin')&&html.includes('Restore any of them within'),'recycle UI: bin card with 30-day explanation');
 ok(html.includes('id="restoreAllBin"')&&html.includes('id="emptyBin"')&&html.includes('data-bin-act="restore"')&&html.includes('Delete forever'),
    'recycle UI: restore all, restore one, delete forever, empty bin');
 ok(html.includes("localStorage.getItem('vd_recycle_bin')")&&html.includes("localStorage.setItem('vd_recycle_bin'"),
    'recycle UI: bin persisted on device');
 ok(html.includes('moveRecordsToBin(records);records=[]'),'recycle UI: clear-all moves to bin before clearing');
 ok(!html.includes("records=[];localStorage.removeItem('vd_records')"),'recycle UI: old permanent clear-all removed');
 ok(html.includes('purgeRecycleBin(recycleBin)')&&html.includes('setInterval'),'recycle UI: purge on load/render + hourly while open');
 ok(html.includes('encryptBackupData({records,prices,recycleBin}'),'recycle UI: encrypted backup includes bin');
}
console.log(`\nAll ${pass} VoiceDesk checks passed (incl. recycle bin)`);

/* ---- 29 Dec: four features ---- */
{
 // 4 repeat last sale: button + voice/hands-free command
 for(const phrase of ['Repeat last sale','repeat the last sale','Hey Lingo, repeat last sale','repeat that sale','same again','redo last sale'])
  eq(parseRepeatSaleCommand(phrase),true,'repeat command: '+phrase);
 for(const phrase of ['I sold five bags of rice','repeat','copy the invoice','How much did I sell today?'])
  eq(parseRepeatSaleCommand(phrase),false,'repeat guard: '+phrase);
 const list=[
  {id:'s1',type:'sale',product:'Rice',qty:'5 bags',customer:null,amount:4500,invoiceNo:'INV-0001',at:'2026-12-29T07:00:00.000Z',raw:'I sold five bags of rice'},
  {id:'c1',type:'credit',product:'Credit given',customer:'Rahul',amount:5000,at:'2026-12-29T07:30:00.000Z'},
  {id:'s2',type:'sale',product:'Dal',qty:'2 kg',customer:'Priya',amount:240,invoiceNo:'INV-0002',aiError:'x',at:'2026-12-29T08:00:00.000Z',raw:'sold dal'}];
 eq(lastSaleRecord(list).id,'s2','repeat: last sale skips later non-sale records');
 const rep=makeRepeatSale(list,'2026-12-29T09:00:00.000Z');
 eq([rep.type,rep.product,rep.qty,rep.customer,rep.amount,rep.at,rep.repeatedFrom],
    ['sale','Dal','2 kg','Priya',240,'2026-12-29T09:00:00.000Z','s2'],'repeat: clone keeps product/qty/customer/amount, new time');
 ok(rep.id&&rep.id!=='s2'&&!rep.invoiceNo&&!rep.aiError,'repeat: new id, fresh invoice number later, no copied error');
 eq(makeRepeatSale([]),null,'repeat: no sale yet returns null');
 eq(makeRepeatSale([{type:'credit',amount:5}]),null,'repeat: credit-only list returns null');
 ok(html.includes('id="repeatLastSale"')&&html.includes('id="repeatLastSaleSales"'),'repeat UI: button in Voice and Sales');
 ok(html.includes('parseRepeatSaleCommand(t)')&&html.includes('return repeatLastSale(opts)'),'repeat UI: voice/text/hands-free command wired in addRecord');
 ok(html.includes('Hey Lingo, repeat last sale'),'repeat UI: hands-free example shown');

 // 1 daily profit voice summary
 for(const phrase of ['Daily profit summary','read my daily profit','profit summary','Hey Lingo, daily profit summary','read my day'])
  eq(parseDailyProfitCommand(phrase),true,'daily profit command: '+phrase);
 eq(parseDailyProfitCommand('How much profit did I make today?'),false,'daily profit guard: profit question stays profit question');
 const fmtT=n=>'₹'+Number(n||0).toLocaleString('en-IN');
 const today=new Date().toDateString();const nowIso=new Date().toISOString();
 const day=[{type:'sale',product:'Rice',qty:'5 bags',amount:4500,at:nowIso},
  {type:'payment',product:'Payment received',customer:'Rahul',amount:2000,at:nowIso},
  {type:'credit',product:'Credit given',customer:'Rahul',amount:5000,at:nowIso},
  {type:'expense',product:'Transport',amount:1000,at:nowIso},
  {type:'loss',product:'Money lost',amount:500,at:nowIso},
  parseInventory('I have 3 bags of rice in stock')];
 const dp=dailyProfitSummary(day,fmtT,today);
 eq(dp.recon.estimatedNetToday,5000,'daily profit: estimated net 4500+2000-1000-500');
 ok(dp.text.includes('estimated profit today: ₹5,000 (estimate)')&&dp.text.includes('Cash sales: ₹4,500'),'daily profit text: profit + cash lines');
 ok(dp.spoken.includes('estimated profit today is ₹5,000')&&dp.spoken.includes('Credit still owed to you ₹3,000'),'daily profit spoken: profit + owed read aloud');
 ok(dp.spoken.includes('Low stock warning: Rice, 3 bags left'),'daily profit spoken: low stock warned');
 ok(html.includes('id="dailyProfitBtn"')&&html.includes('Daily profit voice summary')&&html.includes('id="dailyProfitText"'),'daily profit UI: Reports button + visible summary');
 ok(html.includes('parseDailyProfitCommand(t)')&&html.includes('speakDailyProfit()'),'daily profit UI: voice command wired');

 // 2 low-stock WhatsApp alert
 const low=lowStockAlertText([parseInventory('I have 3 bags of rice in stock'),parseInventory('I have 20 kg of dal in stock')]);
 eq(low.low.map(x=>x.product),['Rice'],'low-stock alert: only items at 5 or fewer');
 ok(low.text.includes('Low stock alert')&&low.text.includes('Rice: 3 bags left')&&!low.text.includes('Dal'),'low-stock alert text: prefilled list, healthy items excluded');
 eq(lowStockAlertText([parseInventory('I have 20 bags of rice in stock')]).text,null,'low-stock alert: healthy stock sends nothing');
 ok(html.includes('id="lowStockWhats"')&&html.includes('WhatsApp low-stock alert')&&html.includes('id="lowStockCopy"'),'low-stock UI: WhatsApp + copy buttons in Inventory');
 ok(html.includes('lowStockAlertText(records)')&&html.includes('openWhatsAppText(a.text)'),'low-stock UI: wa.me prefilled route, nothing auto-sent');

 // 3 customer payment reminder
 eq(owingCustomers(day),[{name:'Rahul',balance:3000}],'reminder: owing customers with balances');
 eq(owingCustomers([{type:'payment',customer:'Priya',amount:100}]),[],'reminder: paid-extra customer not reminded');
 const rem=paymentReminderText('Rahul',3000,fmtT);
 ok(rem.includes('Hello Rahul')&&rem.includes('outstanding balance is ₹3,000')&&rem.includes('Thank you'),'reminder text: polite, named, exact balance');
 ok(html.includes('data-remind-wa')&&html.includes('WhatsApp reminder')&&html.includes('data-remind-copy'),'reminder UI: per-customer WhatsApp + copy buttons');
 ok(html.includes('paymentReminderText(name,b.balance,fmt)'),'reminder UI: balance from real records at tap time');
}

/* ---- 29 Dec: tutorial guide ---- */
{
 ok(html.includes('class="helpFab"')&&html.includes('id="helpFab"')&&html.includes("onclick=\"showView('tutorial')\""),'tutorial UI: floating ? button on every page');
 ok(html.includes('position:fixed;right:22px;bottom:22px')&&html.includes('bottom:calc(96px + env(safe-area-inset-bottom))'),'tutorial UI: fab fixed, clears mobile bottom nav');
 ok((html.match(/data-nav="tutorial"/g)||[]).length>=2,'tutorial UI: sidebar + mobile More entries');
 ok(html.includes('data-view="tutorial"')&&html.includes("tutorial:'Tutorial'"),'tutorial UI: own workspace view + title');
 ok(html.includes('id="tutorialLanguage"')&&html.includes("sel.innerHTML=$('language').innerHTML"),'tutorial UI: language switcher mirrors app language list');
 const m=html.match(/const TUTORIAL_I18N=(\{.*?\});\nfunction tutorialData/s);
 ok(m,'tutorial data: embedded i18n object found');
 const tut=JSON.parse(m[1]);
 const codes=['en-IN','en-NG','hi-IN','bn-IN','ta-IN','te-IN','mr-IN','gu-IN','kn-IN','ml-IN','pa-IN','or-IN','es-ES','fr-FR','ru-RU','pt-PT','ar-SA'];
 eq(Object.keys(tut).sort(),[...codes].sort(),'tutorial data: all 17 app languages present');
 for(const c of codes){
  eq(tut[c].sections.length,12,'tutorial '+c+': 12 feature sections');
  ok(tut[c].title&&tut[c].intro&&tut[c].tips.length===4,'tutorial '+c+': title, intro, 4 tips');
  ok(tut[c].sections.every(s=>s[0]&&s[1]&&s[2]),'tutorial '+c+': every section has icon, heading, layman body');
 }
 const enHeads=tut['en-IN'].sections.map(s=>s[1]).join(' ');
 for(const word of ['Overview','Voice Assistant','Hands-free','Sales','Price list','Credit','Inventory','Invoices','Reports','Expenses','recycle bin','Settings'])
  ok(enHeads.toLowerCase().includes(word.toLowerCase()),'tutorial covers: '+word);
 ok(tut['hi-IN'].sections[1][2]!==tut['en-IN'].sections[1][2],'tutorial Hindi: body actually translated');
 ok(html.includes('renderTutorial(currentLanguage)')&&html.includes('syncTutorialLanguage()'),'tutorial UI: renders + syncs with app language');
 ok(html.includes("'ar-SA'?'rtl':'ltr'"),'tutorial UI: Arabic reads right-to-left');
}

console.log(`\nAll ${pass} VoiceDesk checks passed (incl. tutorial)`);
