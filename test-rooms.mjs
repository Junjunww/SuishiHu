import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import M from './game/mahjong.js';
globalThis.MJ=M;
const worker=(await import('./rooms.mjs')).default;
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_rooms.sql','utf8'));
let db={prepare(s){let st=sql.prepare(s);return {bind(...a){return {run(){return {meta:st.run(...a)}},first(){return st.get(...a)}}}}}};
let now=Date.now();Date.now=()=>now;
let keys=M.range(5).map(()=>crypto.randomUUID().replaceAll('-',''));
async function send(i,cmd){
  let response=await worker.fetch(new Request('https://local.test/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...cmd,token:keys[i]})}),{DB:db});
  return response.json();
}
for(let mode in M.rules){
  let state=await send(0,{action:'create',mode,level:1});
  assert.ok(state.id);
  let id=state.id;
  for(let i=1;i<4;i++){
    let joined=await send(i,{action:'join',id});assert.equal(joined.seat,i);
    assert.ok(joined.game.p.slice(1).every(p=>p.h.every(x=>x===-1)));
    assert.equal(joined.game.wall[0],undefined);
  }
  assert.ok((await send(4,{action:'join',id})).error);
  let moves=0;
  while(++moves<540){
    now+=1000;
    state=await send(0,{action:'poll',id});assert.ok(!state.error);
    if(state.game.phase==='over')break;
    if(!state.waiting.length)continue;
    for(let i of state.waiting){
      let q=await send(i,{action:'poll',id});const g=q.game,p=g.p[0],a={action:'move',step:q.step,id};
      if(g.phase==='play'){
        assert.equal(g.turn,0);
        if(M.selfActions(g).length)Object.assign(a,{act:'self',n:0});
        else Object.assign(a,{act:'discard',n:M.analyze(g,0,false)[0].t});
      }else if(g.phase==='react')Object.assign(a,{act:'claim',n:0});
      else if(g.phase==='swap')Object.assign(a,{act:'swap',n:M.swapAdvice(p)});
      else if(g.phase==='lack')Object.assign(a,{act:'lack',n:M.chooseSuit(p)});
      let after=await send(i,a);assert.ok(!after.error,after.error);
      let duplicate=await send(i,a);assert.ok(duplicate.error);
    }
  }
  assert.ok(moves<540);console.log('4 seats',mode,moves,state.game.wins.length);
  let next=await send(0,{action:'next',id});assert.equal(next.round,1);
  assert.ok((await send(2,{action:'leave',id})).left);
  assert.equal((await send(4,{action:'join',id})).seat,2);
  assert.ok((await send(0,{action:'leave',id})).left);
  assert.ok((await send(1,{action:'poll',id})).error);
}
console.log('Multiplayer checks passed');
