'use strict';
const assert=require('node:assert/strict'),M=require('./game/mahjong.js'),Study=require('./game/study.js'),sound=require('./game/sound.js');
let data;
global.localStorage={getItem:()=>data,setItem:(_,s)=>data=s};
let study=Study(M);
const s=M.make('cn',null,true),original=JSON.stringify(s);
const snap=study.capture(s,'discard',6,false,0);
assert.equal(snap.topic,'ready');assert.equal(snap.rows[0][0],31);
assert.equal(study.evaluate(snap,31).left,6);assert.equal(study.evaluate(snap,6).n,1);
assert.equal(JSON.stringify(s),original);
const b=study.newBook(s,1);b.steps.push(snap);study.save(b);
assert.equal(study.summary([b]).focus,'ready');
assert.equal(study.summary([{...b,steps:[{...snap,by:3}]}]).total,0);
assert.equal(study.summary([{...b,steps:[{...snap,by:2}]}]).total,0);
assert.deepEqual(Study(M).history()[0],b);
study.remove(b.id);assert.equal(study.history().length,0);
const exchange=M.make('sc');
exchange.p[0].h=[1,2,3,4,9,9,10,11,11,11,13,16,16];
const three=study.capture(exchange,'swap',[1,2,4],false,0);
assert.equal(study.exchangeAdvice(three,[0,1,3]).title,three.best);
assert.equal(study.exchangeAdvice(three,[0,1,4]),null);
assert.equal(study.exchangeAdvice(three,[0,1,1]),null);
assert.equal(study.exchangeAdvice(three,[0,1]),null);
assert.match(study.exchangeAdvice(three,[4,6,7]).note,/一对一筒/);
assert.match(study.compare(snap,study.evaluate(snap,6),study.evaluate(snap,31)),/六万和七万/);
assert.equal(study.summary(Array(15).fill(b)).games,10);
let actions=0,rows=0;
for(let mode of Object.keys(M.rules)){
  for(let k=0;k<3;k++){
    let g=M.make(mode),book=study.newBook(g,k);
    while(g.phase!=='over'){
      M.auto(g,k,(act,n,declare)=>{
        const frame=study.capture(g,act,n,declare,k);book.steps.push(frame);actions++;
        assert.ok(frame.label);
        assert.equal(frame.wall,undefined);assert.equal(frame.p,undefined);
        if(frame.rows){
          for(let [t,sn,remaining] of frame.rows){
            const r=study.evaluate(frame,t);
            assert.equal(r.n,sn);assert.equal(r.left,remaining);
            assert.ok(study.compare(frame,r,study.evaluate(frame,frame.rows[0][0])));
            rows++;
          }
        }
      });
    }
    study.finish(g,book);study.finish(g,book);
    if(book.steps.length)assert.equal(study.history().filter(x=>x.id===book.id).length,1);
  }
}
assert.ok(Study(M).history().length>=12);
for(let id=1;id<=65;id++)study.save({...b,id});
assert.equal(Study(M).history().length,60);assert.equal(study.history().at(-1).id,6);
console.log(actions+' saved choices, '+rows+' tile comparisons verified');
const kinds=['deal','draw','play','chi','pon','kan','swap','win','other','tick','select','ready','hint','good','undo','end','riichi'];
for(let a of [...kinds.map(k=>sound.render(k)),...Array.from({length:16},(_,i)=>sound.bar(i))]){
  let peak=0,energy=0;
  for(const v of a){peak=Math.max(peak,Math.abs(v));energy+=v*v}
  assert.ok(Number.isFinite(energy)&&energy>0);assert.ok(peak<1&&peak>.001);
}
console.log('17 cues and 16 music phrases rendered');
