// Tests the actual wake-collector logic extracted from index.html
import {readFileSync} from 'fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const m=html.match(/\/\* WAKE-LOGIC-START \*\/([\s\S]*?)\/\* WAKE-LOGIC-END \*\//);
if(!m)throw new Error('wake logic markers not found');
const {createWakeCollector}=new Function(m[1]+';return{createWakeCollector}')();

function harness(){
  let timers=[],id=0,now=0;const saved=[],debug=[],wakes=[];
  const c=createWakeCollector({
    setTimeoutFn:(fn,ms)=>{const t={id:++id,fn,at:now+ms};timers.push(t);return t.id},
    clearTimeoutFn:i=>{timers=timers.filter(t=>t.id!==i)},
    nowFn:()=>now,
    onSave:cmd=>saved.push(cmd),onDebug:t=>debug.push(t),onWake:()=>wakes.push(1),
    onTimeout:()=>debug.push('TIMEOUT')});
  const advance=ms=>{now+=ms;let due;while((due=timers.filter(t=>t.at<=now).sort((a,b)=>a.at-b.at)[0])){timers=timers.filter(t=>t.id!==due.id);due.fn()}};
  return{c,saved,debug,wakes,advance};
}
let pass=0;const eq=(a,b,msg)=>{const A=JSON.stringify(a),B=JSON.stringify(b);
  if(A!==B)throw new Error(msg+`\n got ${A}\n exp ${B}`);pass++;console.log('✓',msg)};

// 1 Tobex bug: wake alone, then instruction interim fragments, pause -> ONE save
{const h=harness();
 h.c.feed('hey lingo',false,'1:0'); eq(h.wakes.length,1,'wake responds');
 h.c.feed('I sold',false,'1:1'); h.advance(500);
 h.c.feed('I sold five bags of rice',false,'1:1'); h.advance(500);
 h.c.feed('I sold five bags of rice for eighty five thousand naira',false,'1:1');
 eq(h.saved,[],'not saved while still speaking');
 h.advance(2000);
 eq(h.saved,['I sold five bags of rice for eighty five thousand naira'],'instruction auto-saved after pause');
 eq(h.debug.some(d=>d.startsWith('Saving:')),true,'debug shows Saving');}

// 2 Wake + command same sentence, interim growing -> one full save, no partial
{const h=harness();
 h.c.feed('hey lingo I sold',false,'1:0');h.advance(400);
 h.c.feed('hey lingo I sold shawarma for ten thousand naira',false,'1:0');
 h.advance(2000);
 eq(h.saved,['I sold shawarma for ten thousand naira'],'same-sentence command saved once, full');}

// 3 Final segments across a pause append, dedupe repeat final
{const h=harness();
 h.c.feed('hey lingo',true,'1:0');
 h.c.feed('new order twenty cartons of milk',true,'1:1');h.advance(300);
 h.c.feed('for Mama Ngozi one hundred twenty thousand',true,'1:2');
 h.advance(1000);
 eq(h.saved,['new order twenty cartons of milk for Mama Ngozi one hundred twenty thousand'],'segments merged');
 h.c.feed('hey lingo new order twenty cartons of milk for Mama Ngozi one hundred twenty thousand',true,'2:0');
 h.advance(1000);
 eq(h.saved.length,1,'duplicate within 10s not saved twice');}

// 4 No wake word -> nothing; wake with no instruction -> timeout, no save
{const h=harness();
 eq(h.c.feed('I sold rice',true,'1:0'),false,'no wake, ignored');
 h.c.feed('hey lingo',true,'1:1');h.advance(16000);
 eq(h.saved,[],'wake alone saves nothing');
 eq(h.debug.includes('TIMEOUT'),true,'timeout reported');}

// 5 Short 2-word command with price list still saves
{const h=harness();
 h.c.feed('hey lingo sold rice',true,'1:0');h.advance(1000);
 eq(h.saved,['sold rice'],'two-word command saved');}

console.log(`\nAll ${pass} wake-logic checks passed`);
