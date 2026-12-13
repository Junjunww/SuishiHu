'use strict';
const assert=require('node:assert/strict');
const S=require('./game/song.js');
const pcm=pair=>pair.every(a=>a.every(x=>Number.isFinite(x)&&Math.abs(x)<1)&&a.some(x=>Math.abs(x)>.01));
const noteList=[];
S.put(noteList,2,1,4);S.put(noteList,4,1,2);S.put(noteList,4,3,2);
assert.deepEqual(noteList,[[4,1,2],[4,3,2]]);
const blank=S.make(-1);
assert.ok(S.render(blank,0).every(ch=>!ch.some(Boolean)));
S.put(blank.bars[0][0],0,2,2);
S.put(blank.bars[0][0],4,5,3);
const melody=S.copy(blank.bars[0][0]);
S.accompany(blank,0);
assert.deepEqual(blank.bars[0][0],melody);
assert.ok(blank.bars[0].every(t=>t.length));
for(let n=0;n<S.templates.length;n++){
  const p=S.make(n),s=S.validate(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(s,p);
  for(let bar=0;bar<s.bars.length;bar++)for(let stage=0;stage<4;stage++)assert.ok(pcm(S.render(s,bar,stage)));
  assert.notDeepEqual(S.render(s,1,0),S.render(s,1,3));
  const wave=Buffer.from(S.wav(s)),midi=Buffer.from(S.midi(s));
  assert.equal(wave.toString('ascii',0,4),'RIFF');assert.equal(wave.toString('ascii',8,12),'WAVE');
  assert.equal(wave.readUInt32LE(24),S.rate);assert.equal(wave.readUInt16LE(22),2);
  assert.equal(wave.length,44+Math.round(S.span(s)*S.rate*s.bars.length)*4);
  assert.equal(midi.toString('ascii',0,4),'MThd');assert.equal(midi.readUInt16BE(10),4);
  let ptr=14;
  for(let t=0;t<4;t++){
    assert.equal(midi.toString('ascii',ptr,ptr+4),'MTrk');
    const stop=ptr+8+midi.readUInt32BE(ptr+4);ptr+=8;
    let ticks=0,notes=0;
    while(ptr<stop){
      let d=0,b;
      do{b=midi[ptr++];d=d*128+(b&127)}while(b&128);
      ticks+=d;
      const code=midi[ptr++];
      if(code===255){ptr++;const len=midi[ptr++];ptr+=len}
      else if((code&240)===192)ptr++;
      else{assert.ok(midi[ptr]<128&&midi[ptr+1]<128);if((code&240)===144)notes++;ptr+=2}
    }
    assert.equal(ticks,s.bars.length*1920);assert.equal(ptr,stop);
    assert.equal(notes,s.bars.reduce((sum,b)=>sum+b[t].length,0));
  }
  assert.equal(midi.length,ptr);
  for(const part of s.tracks)part.mute=true;
  assert.ok(S.render(s,0,3).every(a=>!a.some(Boolean)));
  for(const part of s.tracks)part.mute=false;
  s.tracks[0].solo=true;
  const single=S.render(s,0);
  assert.ok(pcm(single));
  s.tracks[0].pan=80;s.tracks[0].tone=25;
  assert.notDeepEqual(S.render(s,0),single);
}
for(let i=0;i<4;i++)for(let key=0;key<12;key++){
  const s=S.make();s.mode=i;s.key=key;s.bpm=key%2?60:200;s.swing=55;
  s.bars.forEach((b,k)=>S.accompany(s,k));S.validate(s);
  for(let t=0;t<3;t++)for(let row=0;row<8;row++)assert.ok(S.pitch(s,t,row)<128);
}
for(const edit of [s=>s.bpm=0,s=>s.tracks.length=2,s=>s.bars=[],s=>s.bars[0][0].push([15,0,3]),s=>s.bars[0][0].push([0,2,1]),s=>s.tracks[0].voice=9]){
  const s=S.make();edit(s);assert.throws(()=>S.validate(s));
}
console.log('Composer: four templates, four stages, 48 keys and scales, accompaniment, mixer, WAV, MIDI and score validation passed.');
