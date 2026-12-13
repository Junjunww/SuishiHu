'use strict';
// The table, instruments and room reflections are rendered locally.
const Soundscape=(()=>{
  const score=typeof Score==='undefined'?require('./score.js'):Score;
  const rate=24000, tau=Math.PI*2;
  const buffer=seconds=>new Float32Array(Math.ceil(seconds*rate));
  const pitch=m=>440*2**((m-69)/12);
  function mix(out,src,delay,volume){
    const first=Math.round(delay*rate);
    for(let i=0,n=Math.min(src.length,out.length-first);i<n;i++)out[first+i]+=src[i]*volume;
  }
  function ring(a,at,hz,amp,tail,attack=.001,glide=0){
    const start=Math.round(at*rate),n=Math.min(a.length-start,Math.ceil(tail*rate*7));
    let phase=0,strength=amp;
    const step=tau*hz/rate,decay=Math.exp(-1/(rate*tail)),rise=rate*attack;
    for(let j=0;j<n;j++){
      phase+=step*(1+glide*Math.max(0,1-j/(rate*.02)));
      a[start+j]+=Math.sin(phase)*strength*Math.min(1,j/rise);strength*=decay;
    }
  }
  function brush(a,at,amp,len,low,high,rough=0){
    const pos=Math.round(at*rate),n=Math.min(a.length-pos,Math.round(rate*len));
    const k=1-Math.exp(-tau*high/rate),l=1-Math.exp(-tau*low/rate);
    let slow=0,fast=0;
    for(let j=0;j<n;j++){
      let q=Math.random()*2-1;
      slow+=l*(q-slow);fast+=k*(q-fast);
      a[pos+j]+=amp*(fast-slow)*(1-j/n)**2*Math.min(1,j/Math.min(120,n*.05))*(1+rough*Math.sin(j*.019));
    }
  }
  const timbres=new Map();
  function harp(note,tail=1){
    const key=note+"-"+tail;if(timbres.has(key))return timbres.get(key);
    const f=pitch(note),a=buffer(2.9*tail);
    for(let [k,depth,life] of [[1,.52,.48],[2,.26,.28],[3,.12,.21],[4,.08,.16],[5,.056,.1],[7,.03,.06]]){
      ring(a,0,f*k*(1+k*k*.000075),depth,life*tail,.003,.007);
      if(k<3)ring(a,.004,f*k*.997,.077,life*tail*1.1,.006,-.002);
    }
    brush(a,0,.062,.024,640,3200);
    timbres.set(key,a);
    return a;
  }
  const tableSounds=new Set(['play','draw','tick','deal','chi','pon','kan','swap','riichi','darkKan','chain']);
  const varied=new Set(['tick','draw','play']);
  // Resonant modes for porcelain, bamboo and the electronic set.
  const materials=[
    [[804,.17,10],[1314,.21,8],[1930,.25,7],[2690,.38,5.8],[3882,.31,4.1],[5314,.19,3.7],[7190,.104,2]],
    [[618,.24,10],[1057,.31,7],[1575,.26,5.7],[2234,.32,4.1],[3050,.21,3.6],[4910,.16,2.7],[6832,.06,2]],
    [[977,.14,10],[1468,.2,9],[2077,.23,7.7],[3113,.35,6],[4653,.32,5.3],[5711,.19,4],[7970,.1,2.7]]
  ];
  function tileVoice(a,style,clarity,material=0){
    const tone=Math.min(1,Math.max(0,clarity/100)),modes=materials[material]||materials[0];
    const scale=[.93,1.04,1][style],force=[.485,.87,1.03][style];
    const air=(.29+.99*tone)*[.8,1.1,1][style],body=(1.34-.65*tone)*[1,.83,1][style];
    function tap(at,level,tuning=1,edge=true){
      const amp=force*level,f=scale*tuning*(edge?1.08:.9)*(.979+.042*Math.random());
      for(const [hz,g,ms] of modes){
        const weight=hz>=2000?air*(edge?1:.82):body*(edge?.78:1);
        const t=at+Math.random()*.00031;
        ring(a,t,hz*f,g*amp*weight,ms*.001,.00007,.018);
        ring(a,t+.00071,hz*f*.968,.33*g*amp*weight,ms*.00072,.00014,-.012);
      }
      brush(a,at,air*amp*.98,.0031,1150,10200);
      brush(a,at+.001,air*amp*.56,.009,2100,7400,.4);
      if(material===1)ring(a,at+.0005,941*f,.16*amp*body,.008,.00024,.14);
      if(material===2)ring(a,at+.002,1470*f,.072*amp*air,.018,.00026,.15);
    }
    function land(at,level=1,tuning=1){
      const w=level*body*force*[.61,.49,1][style],flat=at+.0045+.003*Math.random();
      // Corner, face, recoil. A low, short felt response leaves space for the next tile.
      tap(at,level,tuning);
      tap(flat,level*1.27,tuning,false);
      ring(a,flat,258*tuning,.34*w,.012,.00052,.37);
      ring(a,flat+.00072,417*tuning,.245*w,.008,.00054,.26);
      brush(a,flat,.67*w,.032,120,1450,.24);
      const back=flat+.013+Math.random()*.006;
      tap(back,level*.63,tuning*1.04);
      tap(back+.005,level*.29,tuning*.95,false);
      brush(a,back+.001,.21*w,.026,800,4040,.31);
      if(material===2){
        ring(a,back,658.5,.14*level*force,.033,.0012,.42);
        ring(a,back+.013,987.75,.076*level*force,.026,.002);
      }
    }
    return {land,tap,body,force};
  }
  function strike(a,at,power,size,hard){
    tileVoice(a,1,72).land(at,power*hard,Math.max(.87,size));
    ring(a,at+.018,95,.34*hard,.065,.0009,.91);
  }
  const interfaceNotes={
    uiOpen:[74,81],uiBack:[71,62],uiSelect:[78],uiHover:[86],uiOn:[69,76],uiOff:[69,62],
    uiConfirm:[62,69,74],uiPage:[74,76],uiLow:[52],uiError:[55,54],uiSlide:[81],uiPick:[78],uiShuffle:[62,66,69]
  };
  function panel(a,kind){
    const notes=interfaceNotes[kind],soft=kind==='uiHover'||kind==='uiSlide';
    const strong=kind==='uiConfirm'||kind==='uiShuffle';
    const vol=soft?.17:strong?.92:.63;
    brush(a,0,.54*vol,.007,1710,9000);
    ring(a,.001,344,.21*vol,.009,.0002,.85);
    ring(a,.002,935,.16*vol,.006,.00018,.21);
    notes.forEach((m,i)=>{
      const at=i*(strong?.062:.046),f=pitch(m-5),amp=vol*(i?.27:.32);
      ring(a,at,f,amp,soft?.018:strong?.084:.053,.002,.017);
      ring(a,at,f*2.005,amp*.53,soft?.01:.037,.00056,.01);
      ring(a,at,f*4.07,amp*.21,.016,.00042,.04);
    });
  }
  function render(kind,style=2,clarity=72,material=0){
    const heft=[.36,.76,1.2][style]??1.2;
    const ui=kind in interfaceNotes;
    const a=buffer(ui?.87:kind==='win'?3.6:kind==='deal'?1.35:kind==='tick'||kind==='play'||kind==='draw'?.34:2.35);
    const tile=tableSounds.has(kind)?tileVoice(a,style,clarity,material):null;
    if(ui)panel(a,kind);
    else if(['chain','darkKan','wall','multi','ron','grand','last','flower','lock'].includes(kind)){
      const score={
        chain:[57,64,69,74],darkKan:[38,45,50,57,62],wall:[38,38,45],multi:[57,69,62,74,69,81],
        ron:[50,62,65,69,74,77],grand:[38,50,57,62,69,74,81,86],last:[50,57,62],flower:[74,81,86],lock:[62,66,74]
      }[kind];
      const soft=['wall','flower','last','lock'].includes(kind);
      const hit=kind==='darkKan'||kind==='chain'||kind==='multi';
      const start=kind==='chain'?.15:0;
      const beat=kind==='wall'?.205:kind==='grand'?.112:kind==='chain'?.068:.094;
      score.forEach((note,i)=>{
        const t=start+beat*i;
        if(i===0&&!soft){
          if(tile)tile.land(t,1.02,.95);else strike(a,t,.9,hit?.76:.96,heft);
        }
        if(!soft&&i===score.length-1){
          if(tile)tile.land(t,.85,.91);else strike(a,t,.79,.78,heft);
        }
        if(hit||kind==='wall'||kind==='grand')percussion(a,t,soft?.52:.7,i%2?1:3);
        mix(a,harp(note,.68),t+.015,soft?.29:.43);
        ring(a,t+.002,pitch(note)*2.01,soft?.07:.127,.22,.001);
      });
      if(!soft){brush(a,.072,.38,.44,1200,8000,.56);ring(a,.13,78,(tile?.16:.42)*heft,tile?.064:.16,.005,1.76)}
    }
    else if(kind==='deal'){
      brush(a,0,.14,.79,340,3600,.5);
      for(let i=0;i<32;i++)tile.tap(Math.random()*.35,.085+Math.random()*.18,.84+Math.random()*.32);
      for(let i=0;i<13;i++)tile.tap(.28+i*.046+Math.random()*.012,.39+i%4*.042,.96+i%4*.035,i%3!==0);
      tile.land(.94,.73,.93);
    }else if(kind==='tick'){
      tile.tap(0,.61,1.02,false);
      tile.tap(.014,.46,1.05);
    }else if(kind==='play'||kind==='riichi'){
      tile.tap(0,.28,1.06);
      brush(a,.004,.15*tile.force,.075,830,4400,.28);
      brush(a,.102,.1*tile.force,.04,1260,4750);
      tile.land(.141,kind==='riichi'?1.12:1);
      if(kind==='riichi'){
        percussion(a,.187,.62,3);percussion(a,.32,.8,1);tile.land(.5,.9,.91);
        ring(a,.106,282,.16,.105,.001,2.52);tile.tap(.26,.79,1.12);mix(a,harp(69),.28,.41);mix(a,harp(76),.46,.43);
      }
    }else if(kind==='draw'){
      brush(a,0,.16*tile.force,.154,640,4300,.35);
      tile.tap(.014,.38,1.09);
      tile.tap(.098,.78,1.02,false);
      tile.tap(.111,.43,1.05);
    }else if(['chi','pon','kan','swap'].includes(kind)){
      const n=kind==='kan'?4:kind==='swap'?6:3;
      brush(a,0,.12*tile.force,.19,610,3640,.32);
      for(let j=0;j<n-1;j++){
        const t=.015+j*.056;
        tile.tap(t,.74,.98+j*.034);
        tile.tap(t+.009,.52,1.04,false);
      }
      tile.land(.015+(n-1)*.056,kind==='kan'?1.18:1.04,kind==='kan'?.92:kind==='pon'?.98:1.07);
      if(kind==='kan')tile.land(.325,.88,.91);
      if(kind==='pon'||kind==='kan')ring(a,.138,156,.22*tile.body*tile.force,.043,.001,.74);
      const notes={chi:[62,66],pon:[57,64],kan:[50,57,69],swap:[62]}[kind];
      notes.forEach((m,i)=>mix(a,harp(m,.41),.06*n+.062*i,.17));
    }else{
      const notes={win:[50,57,62,66,69,74,81,78,74],other:[54,61,66],ready:[69,76],end:[57,52,50],hint:[74,76],undo:[69,64],select:[66],good:[62,69,76]}[kind]||[62];
      notes.forEach((m,i)=>{
        let t=(kind==='win'?[0,.083,.16,.25,.41,.57,.64,.88,1.1][i]:i*.113);
        mix(a,harp(m,kind==='win'?1:.58),t,kind==='select'?.23:.44);
        if(kind==='win')ring(a,t,pitch(m)*2.01,.055,.51,.014);
      });
      if(kind==='ready'){percussion(a,.19,.69,3);mix(a,harp(81,.52),.34,.45);ring(a,.32,877,.19,.26,.004,.09)}
      if(kind==='win'){strike(a,.002,.97,.68,heft);strike(a,.253,.65,.87,heft);brush(a,.15,.082,.93,730,3800,.78)}
    }
    const tail=a.slice();
    if(tile){
      mix(a,tail,.0118,.064);mix(a,tail,.0243,.037);
    }else{
      mix(a,tail,.028,.086);mix(a,tail,.067,.043);
    }
    for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*(ui?.92:1.22))*(ui?.8:.958);
    return a;
  }
  function percussion(a,t,level,kind){
    if(kind===0){
      ring(a,t,59,.79*level,.081,.00052,2.9);
      ring(a,t,116,.33*level,.062,.00034,1.3);
      brush(a,t,level*.44,.021,800,7500);
    }else if(kind===1){
      brush(a,t,.76*level,.19,900,9100,.24);
      ring(a,t,198,.53*level,.056,.00051,.52);
      ring(a,t,395,.22*level,.034,.00035,.16);
      brush(a,t+.009,.52*level,.128,2300,8400,.26);
    }else if(kind===2){
      brush(a,t,.52*level,.073,4800,11500);
      ring(a,t,7960,.028*level,.023,.0004);
    }else{
      ring(a,t,89,.62*level,.14,.001,.84);
      ring(a,t,152,.34*level,.107,.0002,.61);
      ring(a,t,253,.31*level,.068,.0008,.34);
      brush(a,t,.43*level,.065,380,4200);
    }
  }
  function tension(M,g){
    if(g.phase==='over'||g.p[0].win||['swap','lack'].includes(g.phase))return 0;
    if(g.p.some(p=>p.riichi&&!p.win))return 3;
    const p=g.p[0];
    let n=M.shanten(g,p);
    if(g.phase==='play'&&g.turn===0&&n<=1)n=Math.min(...M.allowed(g,0).map(t=>M.shanten(g,p,M.minus(p.h.slice(),t))));
    return n<=0?2:n===1?1:0;
  }
  function create(){
    let ctx,master,fx,buttons,music,duck,active=false,playing=false,next=0,interval,settings={};
    const tracks=new Set(),clips=new Map();
    function clip(a){
      const b=ctx.createBuffer(1,a.length,rate);b.getChannelData(0).set(a);return b;
    }
    function setVolume(bus,value){
      const t=ctx.currentTime;
      bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(value,t,.023);
    }
    let level=0,preview=null,signature='',sequence=0,stage=0,style=0;
    let current=null,volumeFade=null,scene=-1;
    const files=[[],[]],index=[0,0];
    function stopTrack(){
      clearInterval(interval);
      if(!ctx)return;
      const bus=volumeFade,t=ctx.currentTime,old=current;
      if(bus){
        bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(0,t,.076);
        setTimeout(()=>{bus.disconnect();if(old){old.pause();old.removeAttribute('src');old.load()}},440);
      }
      for(let s of tracks)s.stop(t+.42);
      tracks.clear();current=null;volumeFade=null;
    }
    function playFile(set){
      const list=files[set],f=list[index[set]];
      if(!f)return;
      const player=new Audio();
      current=player;
      player.src=f.url;player.loop=list.length===1;
      ctx.createMediaElementSource(player).connect(volumeFade);
      player.addEventListener('ended',()=>{
        if(current!==player)return;
        index[set]=(index[set]+1)%list.length;sequence++;config(settings);
        document.dispatchEvent(new Event('trackchange'));
      });
      player.play().catch(()=>{
        if(current!==player)return;
        player.pause();player.removeAttribute('src');player.load();current=null;
        list.forEach(x=>URL.revokeObjectURL(x.url));list.length=0;index[set]=0;
        if(!set)settings.musicStyle=0;sequence++;config(settings);
        document.dispatchEvent(new Event('trackfailed'));
      });
    }
    let origin=0,held=false,composition=typeof Composer==='undefined'?null:Composer.current();
    const userSong=()=>style===4&&composition;
    const barTime=()=>userSong()?Song.span(composition):score.beat(style)*4;
    function hold(value){held=value;config(settings)}
    function useSong(song){composition=song;sequence++;signature='';origin=ctx?ctx.currentTime+.055:0}

    function plan(){
      if(!playing||!active||current||ctx.state!=='running'||!volumeFade)return;
      const span=barTime();
      if(next>ctx.currentTime+.55)return;
      if(next+span<ctx.currentTime)next=origin+Math.floor((ctx.currentTime-origin)/span)*span;
      const k=Math.round((next-origin)/span);
      const pair=userSong()?Song.render(composition,k%composition.bars.length,stage):score.frame((k%32+32)%32,stage,style);
      const audio=ctx.createBuffer(2,pair[0].length,rate);
      pair.forEach((v,i)=>audio.getChannelData(i).set(v));
      const s=ctx.createBufferSource();
      s.buffer=audio;tracks.add(s);s.onended=()=>tracks.delete(s);
      s.connect(volumeFade);
      const when=Math.max(ctx.currentTime+.007,next);
      if(when-next<audio.duration)s.start(when,when-next);else tracks.delete(s);
      next+=span;
    }
    function config(p){
      settings=p;if(!ctx)return;
      const on=p.sound&&active&&!held&&!document.hidden;
      setVolume(fx,p.volume/100);setVolume(buttons,(p.uiVolume??54)/100);setVolume(master,on?.85:0);
      const previous=style,builtIn=scene<0&&playing;
      stage=preview??(p.autoFire?level:0);
      const high=stage>=2;
      scene=p.musicStyle!==4&&high&&files[1].length?1:p.musicStyle===3&&files[0].length&&!high?0:-1;
      style=p.musicStyle===3||p.musicStyle===4&&!composition?0:p.musicStyle;
      setVolume(music,p.musicVolume/100*(scene>=0?.76:.94));
      const sig=on&&!p.musicPaused&&p.musicVolume?(scene>=0?'f'+scene+':'+sequence:'m'+style+':'+stage):'';
      if(sig===signature)return;
      signature=sig;stopTrack();playing=!!sig;
      if(!playing)return;
      const now=ctx.currentTime;
      volumeFade=ctx.createGain();volumeFade.connect(music);volumeFade.gain.value=.001;
      volumeFade.gain.setTargetAtTime(1,now,.066);
      if(scene>=0){playFile(scene);return}
      const span=barTime();
      // Keep the playhead on the same beat when the hand changes tension.
      if(!builtIn||previous!==style)origin=now+.055;
      next=origin+Math.max(0,Math.floor((now-origin)/span))*span;
      interval=setInterval(plan,124);plan();
    }
    function setStage(n){if(n!==level){level=n;config(settings)}}
    function auditionStage(n){preview=n;config(settings)}
    function musicFiles(set,list){
      files[set].forEach(f=>URL.revokeObjectURL(f.url));
      files[set]=Array.from(list).map(f=>({url:URL.createObjectURL(f),name:f.name}));
      index[set]=0;sequence++;
      if(set===0)settings.musicStyle=files[0].length?3:0;
      if(set===1&&files[1].length)settings.autoFire=true;
      preview=set===1&&files[1].length?2:set===0&&files[0].length?0:null;
      config(settings);
    }
    function nextSong(set){if(files[set].length){index[set]=(index[set]+1)%files[set].length;sequence++;preview=set?2:0;config(settings)}}
    function track(set){return {name:files[set][index[set]]?.name||'',count:files[set].length}}
    function info(){return {level,preview,stage,scene}}
    function unlock(p){
      if(held||!p.sound||document.hidden)return;
      try{
        if(!ctx){
          const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
          ctx=new Audio();master=ctx.createGain();fx=ctx.createGain();buttons=ctx.createGain();music=ctx.createGain();
          master.gain.value=0;fx.gain.value=p.volume/100;music.gain.value=p.musicVolume/100*.7;
          fx.connect(master);buttons.connect(master);duck=ctx.createGain();music.connect(duck).connect(master);
          const guard=ctx.createDynamicsCompressor();
          guard.threshold.value=-5;guard.knee.value=5;guard.ratio.value=9;guard.attack.value=.001;guard.release.value=.09;
          master.connect(guard).connect(ctx.destination);
        }
        if(ctx.state!=='running')ctx.resume().then(plan).catch(()=>{});
        if(!active){active=true;config(p)}
      }catch{}
    }
    const take=new Map();
    function play(kind,seat=0){
      const ui=kind in interfaceNotes;
      if(held||!ctx||!active||!settings.sound||!(ui?settings.uiVolume:settings.volume)||document.hidden)return;
      let id=kind+':'+(ui?0:settings.punch);
      if(tableSounds.has(kind))id+=':'+settings.clarity+':'+settings.material;
      if(['play','pon','kan','riichi','win','darkKan','multi','grand','ron'].includes(kind)){
        const t=ctx.currentTime+(kind==='play'||kind==='riichi'?.122:0);
        const strong=kind!=='play';
        duck.gain.cancelScheduledValues(t);
        duck.gain.setTargetAtTime(strong?.49:.75,t,.009);
        duck.gain.setTargetAtTime(1,t+(strong?.23:.067),strong?.15:.08);
      }
      if(varied.has(kind)){
        const v=((take.get(kind)??0)+1+Math.floor(Math.random()*3))%4;
        take.set(kind,v);id+=':'+v;
      }
      if(!clips.has(id)){
        if(clips.size>42)clips.delete(clips.keys().next().value);
        clips.set(id,clip(render(kind,settings.punch,settings.clarity,settings.material)));
      }
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner?.(),amp=ctx.createGain();
      src.buffer=clips.get(id);if(varied.has(kind))src.playbackRate.value=.986+.028*Math.random();
      if(pan){pan.pan.value=[0,.39,0,-.39][seat]||0;src.connect(pan).connect(amp)}else src.connect(amp);
      amp.gain.value=seat===0?1:seat===2?.62:.76; amp.connect(ui?buttons:fx);src.start();
    }
    function pause(){active=false;config(settings)}
    return {unlock,config,play,pause,track,info,hold,useSong,song:()=>composition,musicFiles,nextSong,setStage,auditionStage};
  }
  return {render,score,tension,rate,create};
})();
if(typeof module!=='undefined')module.exports=Soundscape;
