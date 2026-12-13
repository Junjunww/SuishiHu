import assert from 'node:assert/strict';
import M from './game/mahjong.js';
import R from './game/rivals.js';
import S from './game/sound.js';
import C from './game/coaching.js';
const sample=M.make('cn',null,true);
const row=M.analyze(sample)[0];
assert.equal(S.tension(M,sample),2);
assert.deepEqual(C.lessonExample(M,row.h,row.outs).kept,[5,6]);
assert.ok(C.plainHint(M,row.h,row).includes('五万、八万'));
sample.p[1].riichi=true;
assert.equal(S.tension(M,sample),3);
sample.phase='over';
assert.equal(S.tension(M,sample),0);
const key='sk-or-'+crypto.randomUUID();
let g=M.make('jp');
const options=R.choices(M,g,0);
assert.ok(options.length>=2);
const info=R.job(M,g,0,0,options,1);
const changed=structuredClone(g);
changed.wall.reverse();changed.p[1].h.fill(33);changed.p[2].h.fill(0);changed.p[3].h.fill(17);
assert.deepEqual(info,R.job(M,changed,0,0,R.choices(M,changed,0),1));
const response=(value,status=200)=>Response.json({choices:[{message:{content:value}}]},{status});
for(let i=0;i<4;i++){
  const move=await R.request(key,{...info,id:i},null,async (url,opt)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(JSON.parse(opt.body).model,R.providers[i].model);
    assert.equal(opt.headers.Authorization,'Bearer '+key);
    assert.ok(!opt.body.includes(key));
    return response('1');
  });
  assert.equal(move,1);
}
for(const value of ['1 or 2',null,'-1','999','',String(options.length),'3.4'])assert.throws(()=>R.read(value,options.length));
await assert.rejects(()=>R.request(key,info,null,async()=>response('1',429)),/limit/);
await assert.rejects(()=>R.request(key,info,null,async()=>response('2.',200)),/choice/);
assert.ok(await R.request(key,null,null,async()=>Response.json({data:{}})));
const send=globalThis.fetch;
globalThis.fetch=async()=>response('0');
const headers={origin:'https://game.test','oai-authenticated-user-id':'test','content-type':'application/json'};
const req=(h)=>new Request('https://game.test/rival',{method:'POST',headers:h,body:JSON.stringify({key,job:info})});
assert.deepEqual(await (await R.endpoint(req(headers))).json(),{answer:0});
assert.deepEqual(await (await R.endpoint(req({...headers,origin:'https://other.test'}))).json(),{error:'refused'});
globalThis.fetch=send;
let actions=0;
for(const mode in M.rules)for(let level=-1;level<=3;level++){
  const g=M.make(mode);
  for(let turn=0;g.phase!=='over';turn++){
    assert.ok(turn<520);
    assert.ok([0,1,2,3].includes(S.tension(M,g)));
    const move=i=>{
      const opts=R.choices(M,g,i);
      assert.ok(opts.length);
      const x=R.local(M,g,i,opts,i%3,level);
      if(opts.length>1){
        let job=R.job(M,g,i,i,opts,level);
        assert.ok(job.table.length<3800&&job.count<41);
        assert.equal(JSON.parse(job.table).手牌,g.p[i].h.map(M.tileName).join(''));
        actions++;
      }
      return x;
    };
    if(g.phase==='continue')M.draw(g,g.turn);
    else if(g.phase==='play'){
      const x=move(g.turn);
      if(x.self)M.selfAct(g,x.self);else M.discard(g,x.t,x.declare);
    }else{
      const choices=[0,1,2,3].map(move);
      if(g.phase==='swap')M.exchange(g,choices[0],choices);
      else if(g.phase==='lack')M.lack(g,choices[0],choices);
      else M.resolve(g,null,level,choices);
    }
  }
  assert.equal(g.p.reduce((s,p)=>s+p.score,g.pot),100000);
}
console.log('30 games, all five difficulties and six variants, '+actions+' candidate sets. Four simulated providers verified.');
const rms=a=>Math.sqrt(a.reduce((x,y)=>x+y*y,0)/a.length);
for(const name of ['uiOpen','uiBack','uiOn','uiOff','uiHover','uiLow','uiError','uiPage','uiConfirm','uiSlide','uiSelect','uiShuffle','chain','darkKan','wall','multi','ron','grand','last','flower','lock']){
  const a=S.render(name);
  assert.ok(rms(a)>.001&&a.every(x=>Math.abs(x)<1),name);
}
for(const style of [0,1,2])for(const stage of [0,1,2,3]){
  const [a,right]=S.score.frame(3,stage,style);
  assert.ok(right.length===a.length&&rms(right)>.01&&right.some((x,k)=>x!==a[k]));
  assert.ok(rms(a)>.01&&a.every(x=>Math.abs(x)<1));
}
assert.ok(rms(S.render('play',2))>1.45*rms(S.render('play',0)));
console.log('Audio cues, selectable impact, all music transitions and two-sided waits verified.');
