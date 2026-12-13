'use strict';
// The table, instruments and room reflections are rendered locally.
const Soundscape=(()=>{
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
  function impact(a,at,energy,f,table=0){
    let scale=f*(.96+Math.random()*.08);
    for(let [hz,level,tail] of [[515,.19,.018],[927,.29,.014],[1538,.33,.009],[2472,.21,.007],[3190,.105,.005],[4706,.05,.0035]])
      ring(a,at,hz*scale,energy*level,tail,.00036,.028);
    brush(a,at,.44*energy,.013,1340,6800);
    if(table){
      ring(a,at+.001,162,.43*table,.025,.001, .41);
      ring(a,at+.002,307,.16*table,.018,.002,.21);
      brush(a,at+.002,.38*table,.062,55,760);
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
  function flute(midi,time){
    const a=buffer(time),f=pitch(midi);
    let ph=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate;
      ph+=tau*f/rate*(1-.016*Math.exp(-28*t)+.003*Math.sin(28*t)*Math.min(1,t*2));
      const amp=Math.min(1,t/.14)*Math.min(1,(time-t)/.36);
      a[i]=amp*amp*(.24*Math.sin(ph)+.038*Math.sin(ph*2)+.013*Math.sin(ph*3));
    }
    return a;
  }
  // The first edge hits the felt, then the flat base and the neighbouring tiles.
  function strike(a,at,power,size=1,hard=1){
    const w=power*hard;
    brush(a,at,1.12*w,.0066,1500,10200);
    brush(a,at+.003,.61*w,.034,280,3800,.17);
    for(const [hz,level,life] of [[734,.4,.017],[1275,.43,.015],[2053,.45,.011],[3292,.26,.009],[5240,.18,.006],[7180,.086,.004]])
      ring(a,at,hz*size,level*w,life,.00012,.06);
    // Low drum and resonant wood carry the weight even on smaller speakers.
    ring(a,at+.001,87*size,.61*w,.052,.0012,1.6);
    ring(a,at+.001,165*size,.48*w,.038,.00078,.85);
    ring(a,at+.0023,306*size,.41*w,.04,.00068,.31);
    ring(a,at+.0004,452*size,.39*w,.019,.00048,.17);
    brush(a,at+.001,.83*w,.06,65,904,.28);
    impact(a,at+.009,.68*w,.82*size,.62*w);
    impact(a,at+.034,.32*w,1.25*size,.13*w);
    brush(a,at+.042,.19*w,.073,1310,4200);
    ring(a,at+.051,584*size,.057*w,.034,.002,.04);
  }
  const tableSounds=new Set(['play','draw','tick','deal','chi','pon','kan','swap','riichi','darkKan','chain']);
  const varied=new Set(['tick','draw','play']);
  // An edge makes a shorter, higher click than the flat face. Staggering the
  // resonances avoids a single loud spike when both contacts start together.
  const edgeModes=[
    [1140,.16,.0064],[1810,.25,.0058],[2575,.37,.0051],[3680,.32,.0044],
    [4850,.28,.0037],[6410,.19,.0029],[8270,.115,.0018]
  ];
  const faceModes=[
    [648,.18,.012],[1063,.27,.0097],[1574,.29,.0085],[2235,.32,.0075],
    [3105,.21,.0063],[4260,.18,.0047],[5590,.14,.0036],[7620,.079,.0022]
  ];
  function tileVoice(a,style,clarity){
    const tone=Math.min(1,Math.max(0,clarity/100));
    const size=[.97,1.035,1][style],force=[.55,.91,1.05][style];
    const bright=(.36+.89*tone)*[.77,1.07,1][style];
    const body=(1.35-.69*tone)*[1,.91,1][style];
    function tap(at,level,tuning=1,edge=true){
      const amp=force*level,scale=size*tuning*(.978+Math.random()*.044);
      const high=amp*bright;
      for(const [hz,gain,decay] of edge?edgeModes:faceModes){
        const color=hz<1900?amp*body:high;
        const delay=.00026*Math.random();
        ring(a,at+delay,hz*scale*(.994+.012*Math.random()),gain*color,decay,.000085,.014);
      }
      brush(a,at,.84*high,.0042,2000,10500);
      brush(a,at+.00055,.38*high,.0085,1400,6250,.13);
    }
    function land(at,level=1,tuning=1){
      level*=1.14;
      const weight=level*body*force*[.68,.54,1][style];
      // Corner contact, flat contact, then a quiet bounce against a neighbour.
      const flat=at+.006+.003*Math.random();
      tap(at,level*.94,tuning);
      tap(flat,level*1.16,tuning,false);
      tap(flat+.011+.005*Math.random(),level*.56,tuning*1.08);
      tap(flat+.029+.009*Math.random(),level*.23,tuning*.92,false);
      ring(a,flat,225*tuning,.37*weight,.013,.00065,.48);
      ring(a,flat+.0004,389*tuning,.24*weight,.010,.0004,.16);
      brush(a,flat,.49*weight,.025,160,1180,.14);
    }
    return {tap,land,force,body};
  }
  const interfaceNotes={
    uiOpen:[74,81],uiBack:[71,62],uiSelect:[78],uiHover:[86],uiOn:[69,76],uiOff:[69,62],
    uiConfirm:[62,69,74],uiPage:[74,76],uiLow:[52],uiError:[55,54],uiSlide:[81],uiPick:[78],uiShuffle:[62,66,69]
  };
  function panel(a,kind){
    const notes=interfaceNotes[kind],soft=kind==='uiHover'||kind==='uiSlide';
    const force=soft?.19:kind==='uiConfirm'||kind==='uiShuffle'?1:.73;
    const base=kind==='uiLow'||kind==='uiError'||kind==='uiBack'||kind==='uiOff';
    if(!soft){
      brush(a,0,.58*force,.008,1420,9370);
      ring(a,0,base?238:380,.38*force,.017,.0002,.65);
      ring(a,.002,base?106:174,.46*force,.032,.00068,.78);
      impact(a,.001,.48*force,base?.69:1.14,.47*force);
    }
    notes.forEach((note,i)=>{
      const at=i*(kind==='uiConfirm'?.086:.052),f=pitch(note),amp=force*(i===0?.39:.31);
      if(!soft&&i)impact(a,at,.31,.98,.12);
      for(const [o,v,d] of [[1,1,.102],[2.03,.52,.062],[2.72,.35,.039],[4.12,.16,.022]])
        ring(a,at,f*o,v*amp,d*(soft?.28:1),.00039,.014);
    });
  }

  function render(kind,style=2,clarity=72){
    const heft=[.36,.76,1.2][style]??1.2;
    const ui=kind in interfaceNotes;
    const a=buffer(ui?.87:kind==='win'?3.6:kind==='deal'?1.35:kind==='tick'||kind==='play'||kind==='draw'?.34:2.35);
    const tile=tableSounds.has(kind)?tileVoice(a,style,clarity):null;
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
      brush(a,0,.19*tile.force,.13,720,4600,.26);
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
      notes.forEach((m,i)=>mix(a,harp(m,.56),.06*n+.066*i,.31));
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
  // Eight beats per phrase. A low plucked string answers the higher melody.
  const lines=[
    [50,57,66,69,0,71,69,66,64,0],[47,54,62,0,64,66,0,62,0,0],
    [43,50,59,62,0,66,69,0,66,0],[45,52,64,0,62,59,0,57,0,0],
    [50,57,62,64,66,0,69,71,0,74],[47,54,71,0,69,66,0,64,62,0],
    [43,50,59,0,62,0,64,66,64,0],[45,52,57,0,0,0,64,0,0,0],
    [47,54,71,0,74,76,0,74,71,0],[42,49,69,0,66,0,0,64,66,0],
    [43,50,62,66,69,0,71,69,66,0],[50,57,64,0,62,0,0,0,0,0],
    [43,50,59,62,0,64,66,0,69,0],[45,52,64,0,66,69,0,71,74,0],
    [47,54,71,0,69,66,0,64,0,0],[50,57,62,0,0,0,0,0,0,0]
  ];
  const pulse=.47;
  function bar(k){
    const [bass,fifth,...lead]=lines[k%lines.length],a=buffer(8*pulse+3.45);
    mix(a,harp(bass,1.38),0,.44);mix(a,harp(fifth,1.05),pulse*1.57,.26);
    mix(a,harp(bass+12,1.14),pulse*4.08,.2);
    lead.forEach((note,i)=>{if(note)mix(a,harp(note,.88),.045+pulse*i+(i%2?.026:0),i%2?.24:.31)});
    if(k%4===2||k%4===1)mix(a,flute([0,66,69,0,0,71,66,0,0,69,74,0,0,64,66,0][k%16],2.6),.39,.36);
    const dry=a.slice();
    for(let i=1;i<6;i++)mix(a,dry,i*.225,.18*(.54**(i-1)));
    return a;
  }
  const progressions=[
    [38,69,72,74,0,74,72,69,65,67,0,69,72,74,77,76,72],
    [34,65,69,70,0,72,70,69,65,62,0,65,67,69,70,72,69],
    [36,67,72,76,0,76,74,72,67,64,67,69,72,76,79,76,74],
    [33,69,73,76,0,81,79,76,73,69,0,76,73,70,69,67,64],
    [38,74,0,77,76,74,69,65,69,74,0,77,0,81,79,77,76],
    [34,77,0,74,72,70,69,65,69,70,74,77,0,82,81,77,74],
    [31,67,70,74,79,0,77,74,70,67,0,70,74,79,82,81,79],
    [33,81,76,73,69,76,73,69,64,69,0,73,76,81,0,76,73]
  ];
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
  function rhythm(style,stage){
    return 60/((style===2?132:style===1?140:116)+[0,10,20,30][stage]);
  }
  function anthem(k,stage,style){
    const [root,...notes]=progressions[k%8],beat=rhythm(style,stage),a=buffer(beat*4+.92);
    const breaks=style===2,hot=stage>=2,build=style===0&&stage===1;
    for(let i=0;i<16;i++){
      const at=i*beat/4,b=i%4===0,off=i%4===2,bar=i%8;
      if((breaks?b:bar===0||bar===6&&(!build||i>8)||hot&&i===10))percussion(a,at,.87,0);
      if(i===4||i===12)percussion(a,at,build?.48:.84,1);
      if(i%2===0||hot)percussion(a,at,off?.55:b?.34:.23,2);
      if(!breaks&&[0,3,10,14].includes(i))percussion(a,at,i===0?.66:build?.32:.57,3);
      if((k%4===3||stage===3)&&i>12)percussion(a,at,(i-11)*.16,i===15?1:3);
      if(b||off||stage===3&&i%8===7){
        const note=root+(i===14?7:breaks&&off?12:0),f=pitch(note);
        for(const [v,amp] of [[1,.39],[2,.21],[3,.11],[4,.063]])ring(a,at,f*v,amp*(breaks&&b?.55:1),beat*.34,.005);
      }
      if(!breaks&&b&&!build){
        for(const offset of [12,19,24])for(const d of [1,1.008,2.002,3.004,4.006])
          ring(a,at,pitch(root+offset)*d,.083/(d**.8),beat*.52,.007);
      }
      let n=notes[i];
      if(!n||(!hot&&i%2&&!breaks))continue;
      const weight=(b?.47:off?.36:.24)*(build?.79:1);
      if(!breaks)mix(a,harp(n,.43),at,weight);
      if(!build)for(const [m,amp] of [[.996,.22],[1.006,.22],[2,.15],[3,.084],[4,.039]]){
        ring(a,at,pitch(n)*m,weight*amp,beat*(b?.45:.34),.007,.025);
      }
      if(hot&&b)mix(a,harp(n-12,.58),at,weight*.63);
    }
    if(k%2===0)brush(a,0,hot?.38:.18,.82,3600,11300,.17);
    const dry=a.slice();mix(a,dry,.75*beat,.12);
    for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*1.13)*.78;
    return a;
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
    let ctx,master,fx,buttons,music,active=false,playing=false,next=0,measure=0,interval,settings={};
    const tracks=new Set(),clips=new Map();
    function clip(a){
      const b=ctx.createBuffer(1,a.length,rate);b.getChannelData(0).set(a);return b;
    }
    function setVolume(bus,value){
      const t=ctx.currentTime;
      bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(value,t,.023);
    }
    let level=0,preview=null,signature='',sequence=0,stage=0,style=0;
    let current=null,volumeFade=null,scene=0;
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
      });
      player.play().catch(()=>{
        if(current!==player)return;
        player.pause();player.removeAttribute('src');player.load();current=null;
        list.forEach(x=>URL.revokeObjectURL(x.url));list.length=0;index[set]=0;
        if(!set)settings.musicStyle=0;sequence++;config(settings);
        document.dispatchEvent(new Event('trackfailed'));
      });
    }
    function plan(){
      if(!playing||!active||current||ctx.state!=='running'||!volumeFade)return;
      if(next<ctx.currentTime)next=ctx.currentTime+.035;
      if(next>ctx.currentTime+.6)return;
      const s=ctx.createBufferSource(),pan=ctx.createStereoPanner?.(),calm=!style&&!stage;
      s.buffer=clip(calm?bar(measure):anthem(measure,stage,style));tracks.add(s);
      s.onended=()=>tracks.delete(s);
      if(pan){pan.pan.value=measure%2?.12:-.12;s.connect(pan).connect(volumeFade)}else s.connect(volumeFade);
      s.start(next);next+=calm?pulse*8:4*rhythm(style,stage);measure=(measure+1)%lines.length;
    }
    function config(p){
      settings=p;if(!ctx)return;
      const on=p.sound&&active&&!document.hidden;
      setVolume(fx,p.volume/100);setVolume(buttons,(p.uiVolume??54)/100);setVolume(master,on?.85:0);
      stage=preview??(p.autoFire?level:0);
      const high=stage>=2;
      scene=high&&files[1].length?1:p.musicStyle===3&&files[0].length&&!high?0:-1;
      style=p.musicStyle===3?0:p.musicStyle;
      setVolume(music,p.musicVolume/100*(scene>=0?.84:!style&&!stage?.95:.79));
      const sig=on&&p.musicVolume?(scene>=0?'f'+scene+':'+sequence:'m'+style+':'+stage):'';
      if(sig===signature)return;
      signature=sig;stopTrack();playing=!!sig;
      if(!playing)return;
      const now=ctx.currentTime;
      volumeFade=ctx.createGain();volumeFade.connect(music);volumeFade.gain.value=.001;
      volumeFade.gain.setTargetAtTime(1,now,high?.041:.087);
      if(scene>=0)playFile(scene);
      else{measure=0;next=now+.045;interval=setInterval(plan,185);plan()}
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
      if(!p.sound||document.hidden)return;
      try{
        if(!ctx){
          const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
          ctx=new Audio();master=ctx.createGain();fx=ctx.createGain();buttons=ctx.createGain();music=ctx.createGain();
          master.gain.value=0;fx.gain.value=p.volume/100;music.gain.value=p.musicVolume/100*.7;
          fx.connect(master);buttons.connect(master);music.connect(master);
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
      if(!ctx||!active||!settings.sound||!(ui?settings.uiVolume:settings.volume)||document.hidden)return;
      let id=kind+':'+(ui?0:settings.punch);
      if(tableSounds.has(kind))id+=':'+settings.clarity;
      if(varied.has(kind)){
        const v=((take.get(kind)??0)+1+Math.floor(Math.random()*3))%4;
        take.set(kind,v);id+=':'+v;
      }
      if(!clips.has(id)){
        if(clips.size>42)clips.delete(clips.keys().next().value);
        clips.set(id,clip(render(kind,settings.punch,settings.clarity)));
      }
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner?.(),amp=ctx.createGain();
      src.buffer=clips.get(id);if(varied.has(kind))src.playbackRate.value=.986+.028*Math.random();
      if(pan){pan.pan.value=[0,.39,0,-.39][seat]||0;src.connect(pan).connect(amp)}else src.connect(amp);
      amp.gain.value=seat===0?1:seat===2?.62:.76; amp.connect(ui?buttons:fx);src.start();
    }
    function pause(){active=false;config(settings)}
    return {unlock,config,play,pause,track,info,musicFiles,nextSong,setStage,auditionStage};
  }
  return {render,bar,anthem,tension,rhythm,rate,create};
})();
if(typeof module!=='undefined')module.exports=Soundscape;
