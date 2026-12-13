'use strict';
const assert=require('node:assert/strict'),M=require('./game/mahjong.js');
const sum=a=>a.reduce((x,y)=>x+y,0);
const s=M.make('cn',null,true),r=M.analyze(s)[0];
assert.deepEqual([r.t,r.n,r.left,...r.outs.map(x=>x.t)],[31,0,6,4,7]);
M.discard(s,31);
assert.deepEqual(M.waits(s,s.p[0]),[4,7]);
let j=M.make('jp');
j.p[0].h=[0,1,2,3,4,5,6,7,8,9,9,13,14];
assert.ok(M.score(j,0,12).tags.some(v=>v[0]==='一气通贯'));
j.p[0].hist=[15];assert.equal(M.score(j,0,12),null);
j.p[0].hist=[];
j.p[0].h=[0,1,2,3,4,5,13,14,15,19,20,31,31];
assert.equal(M.score(j,0,18),null);
j.p[0].riichi=true;assert.ok(M.score(j,0,18));
j.p[0].h=[0,0,1,1,2,2,3,3,5,5,19,19,31];
assert.equal(M.score(j,0,31).fu,25);
let h=M.make('hk');h.p[0].flowers=[];h.p[0].h=[0,1,2,3,4,5,12,13,14,27,27,27,26];
assert.ok(M.score(h,0,26).fan>=4);
h.p[0].h=[0,1,2,3,4,5,12,13,14,25,25,25,26];assert.equal(M.score(h,0,26),null);
let b=M.make('sc');M.exchange(b,M.swapAdvice(b.p[0]));M.lack(b,0);b.p[0].h=[0,1,2,3,4,5,12,13,14,25,25,25,26,26];
assert.ok(M.allowed(b).every(t=>t<9));assert.equal(M.score(b,0,26,true),null);
let ch=M.make('cn');ch.phase='react';ch.last={i:3,t:3};ch.p[0].h=[1,2,4,5,8,8,8,12,14,15,16,17,18];ch.p[1].h=[3,3,3,14,15,16,9,11,12,16,14,8,7];
assert.equal(M.responses(ch,0).filter(x=>x.kind==='吃').length,3);
assert.ok(!M.responses(ch,1).some(x=>x.kind==='吃'));
const n=+(process.argv[2]||3);
for(let mode of Object.keys(M.rules)){
  let draws=0,won=0,g;
  for(let k=0;k<n;k++){
    g=M.make(mode,g);let moves=0;
    while(g.phase!=='over'){
      assert.ok(moves++<500);assert.equal(sum(g.p.map(x=>x.score))+g.pot,100000);
      if(g.phase==='play'){
        let p=g.p[g.turn];
        assert.equal(p.h.length+3*p.m.length,M.goal(g)*3+2);assert.ok(M.allowed(g).length);
        for(let a of M.selfActions(g))if(a.kind==='自摸')assert.ok(M.shanten(g,p)===-1);
      }
      M.auto(g,k%3);
    }
    let tiles=g.wall.concat(g.dead,g.p.flatMap(p=>[...p.h,...p.river,...M.sets(p),...p.flowers]));
    let taken=new Set();
    for(let w of g.wins)if(!w.self&&!taken.has(w.source)){taken.add(w.source);tiles.push(w.t)}
    for(let x=0;x<M.limit(g);x++)assert.equal(M.count(tiles,x),4);
    assert.equal(sum(g.p.map(x=>x.score))+g.pot,100000);won+=g.wins.length;draws+=Number(!g.wins.length);
  }
  console.log(mode,n+' hands',won+' winners',draws+' draws');
}
