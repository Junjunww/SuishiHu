'use strict';
const Song=(()=>{
  const samples=typeof Score==='undefined'?require('./score.js'):Score,rate=24000;
  const keys='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
  const modes=[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10],[0,2,4,7,9],[0,3,5,7,10]];
  const types=['电钢琴','拨弦琴','合成器','弦乐铺底','电贝斯','木吉他','音乐盒'];
  const drums=['底鼓','军鼓','闭镲','开镲','桶鼓','吊镲'];
  const trackNames=['旋律','和弦','贝斯','鼓组'];
  const count=(n,f)=>Array.from({length:n},(_,i)=>f(i)),limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  const copy=o=>JSON.parse(JSON.stringify(o));
  const empty=()=>[[],[],[],[]];
  const beat=s=>60/s.bpm;
  const span=s=>4*beat(s);
  function pitch(s,t,r){
    if(t===3)return [36,38,42,46,45,49][r];
    const scale=modes[s.mode],shift=s.tracks[t].oct;
    return 60+s.key+12*(shift+Math.floor(r/scale.length))+scale[r%scale.length];
  }
  function name(s,t,r){
    if(t===3)return drums[r];
    const m=pitch(s,t,r);
    return keys[m%12]+(Math.floor(m/12)-1);
  }
  function validate(p){
    const fail=()=>{throw new Error('请选择随时作曲导出的曲谱文件')};
    const num=(x,a,b)=>{if(!Number.isInteger(x)||x<a||x>b)fail();return x};
    if(p?.format!=='suishi-1'||typeof p.title!=='string'||!Array.isArray(p.bars)||!Array.isArray(p.tracks)||p.tracks.length!==4)fail();
    num(p.bars.length,1,32);
    const tracks=p.tracks.map((v,i)=>({voice:num(v.voice,0,6),vol:num(v.vol,0,100),mute:!!v.mute,solo:!!v.solo,pan:num(v.pan,-100,100),oct:num(v.oct,-2,1),tone:num(v.tone,0,100),space:num(v.space,0,100)}));
    const bars=p.bars.map(b=>{
      if(!Array.isArray(b)||b.length!==4)fail();
      return b.map((part,t)=>{
        if(!Array.isArray(part)||part.length>128)fail();
        const used=new Set();
        return part.map(note=>{
          if(!Array.isArray(note)||note.length!==3)fail();
          const i=num(note[0],0,15),r=num(note[1],0,t===3?5:7),len=num(note[2],1,t===3?1:16-i);
          for(let k=i;k<i+len;k++){const slot=16*r+k;if(used.has(slot))fail();used.add(slot)}
          return [i,r,len];
        });
      });
    });
    return {format:'suishi-1',title:p.title.trim().slice(0,36)||'未命名作品',bpm:num(p.bpm,60,200),key:num(p.key,0,11),mode:num(p.mode,0,3),
      master:num(p.master,0,100),swing:num(p.swing,0,55),tracks,bars};
  }
  const templates=[
    ['月台夜行',104,0,0,[0,3,4],[
      '0.2.2 2.4.2 4.5.3 7.4.1 8.7.3 11.5.1 12.4.2 14.2.2',
      '0.1.3 3.2.1 4.4.4 9.2.2 11.1.1 12.0.3',
      '0.0.2 2.2.2 4.5.3 7.4.1 8.3.3 12.5.2 14.4.2',
      '0.1.3 3.2.1 4.4.3 8.6.2 10.5.2 12.4.3'],[0,5,3,4]],
    ['海盐汽水',88,2,0,[5,0,4],[
      '0.4.3 4.2.2 7.1.1 8.2.3 12.0.3','2.2.2 4.4.2 6.5.5 12.4.2',
      '0.5.3 4.7.3 8.4.3 11.3.2 14.2.2','0.1.3 4.2.2 6.1.2 8.4.6'],[0,5,3,4]],
    ['赤焰回路',146,9,1,[2,5,4],[
      '0.0.2 2.2.3 6.4.1 7.5.1 8.7.3 12.4.2 14.2.2','0.5.2 2.4.2 4.2.3 8.0.2 10.2.3 14.3.2',
      '0.4.2 2.6.2 4.7.3 7.6.1 8.4.4 12.2.2 14.4.1','0.3.2 2.4.2 4.6.3 8.4.2 10.3.2 12.1.2 14.2.2'],[0,5,2,6]],
    ['竹影小调',96,0,2,[1,3,5],[
      '0.2.2 2.3.2 4.4.4 8.5.2 10.4.2 12.3.3','0.2.3 4.1.2 6.2.2 8.0.6',
      '0.3.3 4.4.3 8.5.2 10.6.2 12.7.3','0.5.4 4.3.2 6.2.2 8.1.3 12.0.4'],[0,2,3,1]]
  ];
  function accompany(s,idx,root=null){
    const b=s.bars[idx],size=modes[s.mode].length,fast=s.bpm>=125;
    const chord=n=>[n,(n+(size===7?2:1))%size,(n+(size===7?4:3))%size];
    if(root===null){
      const preferred=(size===7?[0,5,3,4]:[0,2,3,1])[idx%4];
      const weights=count(size,n=>b[0].reduce((w,[i,r,d])=>w+(chord(n).includes(r%size)?d*(i%4?1:1.6):0),n===preferred?2:0));
      root=weights.indexOf(Math.max(...weights));
    }
    const triad=chord(root);
    b[1]=triad.flatMap(r=>(fast?[2,6,10,14]:[0,8]).map(i=>[i,r,fast?2:7]));
    b[2]=(fast?[0,2,4,6,8,10,12,14]:[0,6,8,12]).map(i=>[i,i===6?triad[2]:root,fast?2:i%8?2:4]);
    b[3]=[(fast?[0,4,8,12]:[0,6,10]),[4,12],fast?[0,2,4,6,8,10,12]:[0,2,6,8,10,14],fast?[14]:[12],idx%4===3?[13,15]:[],idx%8===0?[0]:[]].flatMap((steps,r)=>steps.map(i=>[i,r,1]));
  }
  function make(n=0){
    const [title,bpm,key,mode,voices,parts,roots]=templates[Math.max(0,n)];
    const tracks=[...voices,0].map((voice,i)=>({voice,vol:[81,46,68,70][i],mute:false,solo:false,pan:[0,-13,0,8][i],oct:[0,-1,-2,0][i],tone:[78,64,65,80][i],space:[36,47,9,12][i]}));
    const p={format:'suishi-1',title:n<0?'我的新曲':title,bpm,key,mode,master:80,swing:n===1?26:0,tracks,bars:count(n<0?1:4,empty)};
    if(n>=0)parts.forEach((str,i)=>{
      p.bars[i][0]=str.split(' ').map(note=>note.split('.').map(Number));
      accompany(p,i,roots[i]);
    });
    return p;
  }
  function put(notes,i,r,len){
    for(let k=notes.length-1;k>=0;k--){
      const [x,y,d]=notes[k];
      if(y===r&&i<x+d&&i+len>x)notes.splice(k,1);
    }
    notes.push([i,r,len]);
  }
  function audible(s,t){
    const v=s.tracks[t];
    return !v.mute&&v.vol>0&&(!s.tracks.some(u=>u.solo)||v.solo);
  }
  function events(s,k,stage=0){
    const ev=[];
    s.bars[k].forEach((part,t)=>{
      if(!audible(s,t))return;
      for(const [i,r,len] of part)ev.push([t,i,r,len,1]);
      if(t===3&&stage&&part.length){
        const accents=stage===1?[3,11]:stage===2?[3,7,11,15]:[1,3,5,7,9,11,13,15];
        for(const i of accents)if(!part.some(n=>n[0]===i&&n[1]===2))ev.push([3,i,2,1,.48]);
        if(stage===3&&k%2===1)ev.push([3,14,4,1,.65],[3,15,1,1,.53]);
      }
    });
    return ev;
  }
  const step=(s,i)=>i+(i%2?s.swing/100:0);
  function render(s,k,stage=0,preview=null){
    const unit=rate*beat(s)/4,len=Math.ceil((preview?1.5:span(s)+1.6)*rate);
    const out=[new Float32Array(len),new Float32Array(len)];
    const list=preview?[preview]:events(s,k,stage);
    for(const [t,i,r,d,force] of list){
      const tr=s.tracks[t],type=t===3?7+r:tr.voice,n=t===3?0:pitch(s,t,r);
      const src=samples.sample(type,n),off=Math.round(step(s,i)*unit),duration=(step(s,i+d)-step(s,i))*unit;
      const release=rate*(type===3?.5:t===2?.069:.225);
      const count=Math.min(src.length,len-off,t===3?src.length:Math.ceil(duration+release));
      const vol=tr.vol/100*(t===3?[.46,.38,.16,.13,.39,.18][r]:[.45,.22,.37][t])*(i%4===0?1:.91)*force;
      const pan=limit(tr.pan/100+(t===1?(r-3)*.07:0),-1,1);
      const g=vol*Math.sqrt(1-pan),h=vol*Math.sqrt(1+pan);
      const bright=.085+.915*(tr.tone/100)**1.6;
      const delay=Math.round(rate*(.048+.014*t)),echo=Math.round(unit*3),wet=tr.space*.004;
      let lp=0;
      for(let j=0;j<count;j++){
        lp+=bright*(src[j]-lp);
        const x=lp*Math.min(1,(count-j)/240,t===3?1:(duration+release-j)/release);
        const l=g*x,f=h*x,b=off+j;
        out[0][b]+=l;out[1][b]+=f;
        if(wet&&b+delay+215<len){
          out[1][b+delay]+=l*wet*.62;out[0][b+delay+215]+=f*wet*.52;
          if(b+echo<len){out[0][b+echo]+=f*wet;out[1][b+echo]+=l*wet}
          if(b+echo*2<len){out[0][b+echo*2]+=l*wet*.36;out[1][b+echo*2]+=f*wet*.36}
        }
      }
    }
    for(const a of out)for(let i=0;i<len;i++)a[i]=.68*Math.tanh(a[i]*s.master*.014)*Math.min(1,(len-i)/1200);
    return out;
  }
  function wav(s){
    const size=span(s)*rate,total=Math.round(s.bars.length*size),buffer=new ArrayBuffer(44+total*4),v=new DataView(buffer);
    const str=(i,a)=>[...a].forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
    const u16=(i,x)=>v.setUint16(i,x,true),u32=(i,x)=>v.setUint32(i,x,true);
    str(0,'RIFF');u32(4,36+total*4);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);str(36,'data');u32(40,total*4);
    // Wrap the reverb into the first beat so the file can loop at the bar boundary.
    for(let k=0;k<s.bars.length;k++){
      const pair=render(s,k),start=Math.round(k*size);
      pair.forEach((a,ch)=>{
        for(let i=0;i<a.length;i++){
          const pos=44+4*((start+i)%total)+2*ch;
          v.setInt16(pos,limit(Math.round(v.getInt16(pos,true)+a[i]*32767),-32767,32767),true);
        }
      });
    }
    return new Uint8Array(buffer);
  }
  function midi(s){
    const be=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
    const variable=n=>{const b=[n&127];while(n>>=7)b.unshift(n&127|128);return b};
    const data=[77,84,104,100,0,0,0,6,0,1,0,4,1,224];
    for(let t=0;t<4;t++){
      const ch=t===3?9:t,v=s.tracks[t],ev=[];
      const part=t===0?[0,255,81,3,...be(Math.round(60000000/s.bpm)).slice(1)]:[];
      if(t!==3)part.push(0,192|ch,[4,105,81,89,33,24,10][v.voice]);
      part.push(0,176|ch,10,Math.round((v.pan+100)*.635));
      if(audible(s,t)&&s.master)s.bars.forEach((b,k)=>b[t].forEach(([i,r,d])=>{
        const start=(k*16+step(s,i))*120,end=(k*16+step(s,i+d))*120;
        const note=pitch(s,t,r),vol=Math.max(1,Math.round(v.vol*s.master*.012));
        ev.push([Math.round(start),144|ch,note,vol],[Math.round(end),128|ch,note,0]);
      }));
      let at=0;
      for(const [when,...event] of ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
        part.push(...variable(when-at),...event);at=when;
      }
      part.push(...variable(1920*s.bars.length-at),255,47,0);
      data.push(77,84,114,107,...be(part.length),...part);
    }
    return new Uint8Array(data);
  }
  return {make,validate,render,wav,midi,keys,modes,types,drums,templates,trackNames,name,pitch,beat,span,rate,limit,empty,put,copy,accompany,audible};
})();
if(typeof module!=='undefined')module.exports=Song;
