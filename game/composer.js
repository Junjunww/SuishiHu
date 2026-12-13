'use strict';
const Composer=(()=>{
  const S=Song,colors=['#69e4c5','#b9a2ff','#ffaf77','#80bbff'];
  const paths={
    wave:'M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 10v4',
    pen:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
    folder:'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2zM3 10h18',
    check:'m5 12 4 4 10-10',save:'M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-7h8v7',
    export:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    import:'M12 16V4m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    game:'M7 3h10q3 0 3 3v12q0 3-3 3H7q-3 0-3-3V6q0-3 3-3ZM8 8h8v6H8zM12 6v11',
    undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12',redo:'m15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12',
    play:'M7 4.7Q7 3 8.5 4l11 7q1.5 1 0 2l-11 7Q7 21 7 19.3Z',pause:'M6 5h4v14H6zM14 5h4v14h-4Z',stop:'M6 6h12v12H6Z',
    loop:'M3 11V9q0-4 4-4h13m-3-3 3 3-3 3m4 5v2q0 4-4 4H4m3 3-3-3 3-3',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M5 19 19 5',
    clone:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5V3H3v12h2',
    trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    keys:'M3 5h18v14H3zM9 5v14m6-14v14M8 5v8h2V5m4 0v8h2V5',
    chord:'M4 14v6h11v-6zM9 4h11v6H9zM4 7h1m14 10h1',
    bass:'M3 14q0-4 4-4l2-2 4 4-2 2q0 6-4 6t-4-6zM11 10 19 2l3 3-8 8M6 14l3 3',
    drum:'M3 8a9 3 0 1 0 18 0 9 3 0 1 0-18 0M3 8v9a9 3 0 0 0 18 0V8M7 11l3 8 4-8 4 7M6 2l5 6M19 2l-5 6',
    vol:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    solo:'M4 17v-5a8 8 0 1 1 16 0v5M4 14h4v7H6q-2 0-2-2zm16 0h-4v7h2q2 0 2-2z',
    magic:'m4 18 11-11 3 3L7 21zM12 10l3 3M6 3v5M3.5 5.5h5M19 14v6m-3-3h6M19 2v3m-1.5-1.5h3',
    album:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2m0 3v.1',
    tone:'M3 7h7m4 0h7M3 17h3m4 0h11M10 4h4v6h-4zM6 14h4v6H6z',
    clear:'M4 14 14 4q1-1 2 0l5 5q1 1 0 2L12 20H8l-4-4q-1-1 0-2zM9 9l8 7M11 20h10',
    down:'m6 9 6 6 6-6',note:'M9 17V5l11-2v12M9 17q0 4-4 4-3 0-3-2t4-3h3M20 15q0 4-4 4-3 0-3-2t4-3h3',
    back:'M10 5 3 12l7 7M3 12h18'
  };
  const ico=(name,w=18)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${w}" height="${w}" fill="${['play','pause','stop'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
  const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(cmd,text,icon='',cls='',title=text)=>`<button type="button" data-cmd="${cmd}" class="${cls}" title="${title}" aria-label="${title}">${icon?ico(icon):''}${text?'<span>'+text+'</span>':''}</button>`;
  const opt=(id,values,val,label)=>`<label class="choose" title="${label}"><select id="${id}" aria-label="${label}">${values.map((s,i)=>`<option value="${i}" ${i===val?'selected':''}>${s}</option>`).join('')}</select>${ico('down',15)}</label>`;
  const range=(id,title,v,lo=0,hi=100)=>`<input type="range" id="${id}" aria-label="${title}" min="${lo}" max="${hi}" value="${v}" style="--fill:${(v-lo)*100/(hi-lo)}%">`;
  const nums=n=>Array.from({length:n},(_,i)=>i);
  const pad=n=>String(n).padStart(2,'0');
  const draftKey='suishi-composer-draft-v1',shelfKey='suishi-scores-v1',useKey='suishi-game-song-v1';
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const valid=p=>{try{return S.validate(p)}catch{return null}};
  function current(){return valid(read(useKey))}
  function player(onTick){
    let context,gain,analyser,meter,animation,clock,refs=[],active=false,start=0,from=0,next=0,bpm=0,song,loop=false,index=0,paused=0;
    function unlock(){
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        gain=context.createGain();analyser=context.createAnalyser();analyser.fftSize=512;
        meter=new Float32Array(512);
        gain.connect(analyser).connect(context.destination);
      }
      if(context.state!=='running')context.resume().catch(()=>{});
    }
    function fire(pair,time,skip=0){
      const b=context.createBuffer(2,pair[0].length,S.rate);
      pair.forEach((a,i)=>b.getChannelData(i).set(a));
      const source=context.createBufferSource(),mix=context.createGain();
      source.buffer=b;source.connect(mix).connect(gain);
      const entry={source,mix};refs.push(entry);
      source.onended=()=>{refs=refs.filter(v=>v!==entry);mix.disconnect()};
      const when=Math.max(time,context.currentTime+.003);
      if(skip+when-time>.012){mix.gain.value=0;mix.gain.setTargetAtTime(1,when,.003)}
      source.start(when,Math.min(b.duration,skip+when-time));
    }
    function quiet(){
      if(!context)return;
      const now=context.currentTime;
      for(const {source,mix} of refs){mix.gain.cancelScheduledValues(now);mix.gain.setTargetAtTime(0,now,.006);source.stop(now+.04)}
      refs=[];
    }
    const position=()=>active?from+Math.max(0,context.currentTime-start)*bpm/240:paused;
    const barAt=p=>loop?index:Math.floor(p)%song.bars.length;
    function plan(){
      if(!active)return;
      const p=position();
      if(next<Math.floor(p))next=Math.floor(p);
      if(next>p+.18)return;
      const time=start+(next-from)*240/bpm;
      fire(S.render(song,barAt(next)),time);
      next++;
    }
    function paint(){
      if(!active)return;
      analyser.getFloatTimeDomainData(meter);
      const p=position();onTick(barAt(p),p%1,meter);
      animation=requestAnimationFrame(paint);
    }
    function halt(reset=false){
      paused=reset?0:position();active=false;quiet();
      clearInterval(clock);cancelAnimationFrame(animation);
      if(reset)index=0;
    }
    function play(s,bar,one,frac=0){
      unlock();halt();song=s;loop=one;bpm=s.bpm;index=bar;
      from=bar+frac;next=bar;start=context.currentTime+.041;active=true;
      plan();clock=setInterval(plan,62);animation=requestAnimationFrame(paint);
    }
    function refresh(s,one){
      if(!active)return;
      const p=position(),bar=barAt(p);
      play(s,Math.min(s.bars.length-1,bar),one,p%1);
    }
    function hear(s,t,row,len){
      unlock();
      const part=S.render(s,0,0,[t,0,row,len,1]);
      fire(part,context.currentTime+.004);
    }
    function destroy(){halt(true);context?.close().catch(()=>{})}
    return {play,halt,refresh,hear,destroy,get active(){return active},get offset(){return position()%1}};
  }
  function mount(host,finish){
    const root=host.shadowRoot||host.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
    const find=cmd=>root.querySelector('[data-cmd="'+cmd+'"]');
    let p=valid(read(draftKey))||S.make(),bar=0,t=0,length=2,one=false,saved=false,undo=[],redo=[],gesture=null,prev='',pop='',timeout,changeTimer,offset=0;
    const parts=()=>p.bars[bar][t],tr=()=>p.tracks[t];
    const sound=player(tick);
    root.innerHTML='<style>'+document.getElementById('composeCSS').textContent+'</style>'+`
    <div class="app">
      <nav><div class="top">
        <div class="logo">${ico('wave',32)}随时作曲</div>
        <div class="project">${btn('rename','作品','pen','name','重命名作品')}<small id="saved"></small></div>
        <div class="grow"></div>
        ${btn('help','','info','plain help','使用帮助')+btn('library','作品','folder','file')+btn('export','导出','export','file')+btn('use','设为牌桌配乐','game','primary use')+btn('exit','','close','plain','返回牌桌')}
      </div></nav>
      <main>
        <div class="transport">
          <div class="group transportKeys">
            ${btn('play','','play','primary round','播放')+btn('stop','','stop','plain','停止并回到开头')+btn('loop','','loop','plain','循环当前小节')}
            <div class="time" title="播放时间"><b id="time">00:00</b><small id="duration"></small></div>
          </div>
          <div class="group tempo">
            ${btn('slow','','minus','plain','降低速度')}<label><input id="bpm" type="number" min="60" max="200" aria-label="速度 BPM"><small>BPM</small></label>${btn('fast','','plus','plain','提高速度')}
          </div>
          <div class="keygroup">${opt('key',S.keys,p.key,'主音')+opt('mode',['大调','小调','五声大调','五声小调'],p.mode,'音阶')}</div>
          <div class="group history">${btn('undo','','undo','plain','撤销')+btn('redo','','redo','plain','重做')}</div>
          <div class="grow"></div>
          <div class="group actions">${btn('templates','灵感模板','album')+btn('auto','一键伴奏','magic','tint')}</div>
        </div>
        <section class="arrange surface">
          <div class="arrTitle"><div><b>小节编排</b><small id="barCount"></small></div><div>${btn('copy','','clone','plain','复制当前小节')+btn('remove','','trash','plain','删除当前小节')}</div></div>
          <div class="strip" id="strip"></div>
          ${btn('add','','plus','add','添加空白小节')}
        </section>
        <div class="workspace">
          <aside class="surface"><div class="sectionTitle"><b>音轨</b><small>音量</small></div><div id="tracks"></div>
            <div class="master"><label for="master">${ico('vol')} 总音量</label>${range('master','总音量',p.master)}<output id="v-master"></output></div>
          </aside>
          <section class="editor surface">
            <div class="barTools"><b id="partName"></b><div id="voice"></div><i class="grow"></i>
              <div class="sizes" id="sizes"><small>音长</small><div>${[1,2,4].map(n=>btn('len:'+n,n+'格')).join('')}</div></div>
              ${btn('clear','清空','clear','plain','清空当前音轨的小节')}
            </div>
            <div class="roll" id="roll"></div>
            <div class="helpLine">${ico('info',15)}<span id="tip"></span><i class="grow"></i><span id="pos"></span></div>
          </section>
        </div>
        <section class="surface fx">
          <div class="fxTitle"><b>${ico('tone')} 调音台</b><small id="fxName"></small></div>
          <div id="knobs"></div><div class="scope"><canvas id="scope" width="420" height="108" aria-label="输出波形"></canvas></div>
        </section>
      </main>
      <div hidden id="shade"><div id="popup" role="dialog" aria-modal="true" aria-labelledby="popupTitle"></div></div>
      <input hidden id="load" type="file" accept=".json,.hu,application/json">
      <div id="toast" role="status"></div>
    </div>`;
    function notify(text){
      $('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(timeout);
      timeout=setTimeout(()=>$('toast').classList.remove('visible'),2700);
    }
    function save(){
      saved=write(draftKey,p);
      $('saved').innerHTML=saved?ico('check',15)+' 已自动保存':'请导出曲谱';
      find('rename').querySelector('span').textContent=p.title;
      find('undo').disabled=!undo.length;find('redo').disabled=!redo.length;
    }
    function snapshot(){return JSON.stringify([p,bar,t])}
    function remember(old){
      if(!old||old===snapshot())return;
      undo.push(old);if(undo.length>80)undo.shift();redo=[];save();
    }
    function edit(fn,seek=false){
      const old=snapshot();fn();remember(old);render();
      if(seek){offset=0;if(sound.active)sound.play(p,bar,one)}
      else sound.refresh(p,one);
    }
    function restore(stack,target){
      if(!stack.length)return;
      target.push(snapshot());[p,bar,t]=JSON.parse(stack.pop());offset=0;
      render();if(sound.active)sound.play(p,bar,one);
    }
    const fmt=sec=>pad(Math.floor(sec/60))+':'+pad(Math.floor(sec%60));
    function wave(data){
      const c=$('scope'),a=c.getContext('2d');
      a.clearRect(0,0,c.width,c.height);a.lineWidth=2.4;a.strokeStyle=colors[t];a.beginPath();
      if(!data){
        const part=parts();
        for(let i=0;i<104;i++){
          const n=part.find(([x,,l])=>i>=x*6.5&&i<(x+l)*6.5);
          const high=n?Math.exp(-(i/6.5-n[0])*.94)*34:0;
          const h=1.7+(high+6)*(1+.38*Math.sin(i*3.49)+.21*Math.cos(i));
          a.moveTo(i*4+3,54-h);a.lineTo(i*4+3,54+h);
        }
      }else for(let i=0;i<420;i++)a.lineTo(i,54+S.limit(data[i]*90,-51,51));
      a.stroke();
    }
    function cursor(frac){
      $('time').textContent=fmt((bar+frac)*S.span(p));
      $('pos').textContent='第 '+(bar+1)+' 小节 · 第 '+(Math.floor(frac*4)+1)+' 拍';
      $('needle').style.left=(frac*100)+'%';
      $('needle').hidden=!sound.active&&!frac;
    }
    function tick(k,frac,data){
      if(bar!==k&&!gesture){bar=k;drawRoll();markBar()}
      cursor(frac);wave(data);
    }
    function trackUI(){
      $('tracks').innerHTML=p.tracks.map((v,i)=>`<div class="track ${t===i?'selected':''} ${S.audible(p,i)?'':'silent'}" style="--c:${colors[i]}">
        <div class="trackhead"><button class="label" data-cmd="track:${i}" aria-pressed="${t===i}"><i>${ico(['keys','chord','bass','drum'][i],21)}</i><b>${S.trackNames[i]}</b></button>
        ${btn('mute:'+i,'',v.mute?'mute':'vol','plain '+(v.mute?'muted':''),S.trackNames[i]+(v.mute?'取消静音':'静音'))}
        ${btn('solo:'+i,'','solo','plain '+(v.solo?'solo':''),S.trackNames[i]+(v.solo?'取消独奏':'独奏'))}</div>
        <div class="fader">${range('vol'+i,S.trackNames[i]+'音量',v.vol)}<output id="v-vol${i}">${v.vol}</output></div>
      </div>`).join('');
      $('master').value=p.master;setFill($('master'));
    }
    function mini(b){
      let bits='';
      b.forEach((part,j)=>part.forEach(([x,r,d])=>{
        const y=[19-r*2.4,32-r*1.4,42-r,51-r][j];
        bits+=`<rect x="${x*10+1}" y="${y}" width="${j===3?5:d*10-2}" height="${j===0?3.2:2.4}" rx="1.1" fill="${colors[j]}"/>`;
      }));
      return `<svg viewBox="0 0 160 55" preserveAspectRatio="none" aria-hidden="true">${bits}</svg>`;
    }
    function markBar(){
      for(const [i,node] of [...$('strip').children].entries())node.setAttribute('aria-pressed',bar===i);
      const el=$('strip').children[bar],strip=$('strip');
      if(el&&(el.offsetLeft<strip.scrollLeft||el.offsetLeft+el.offsetWidth>strip.scrollLeft+strip.clientWidth))strip.scrollLeft=el.offsetLeft-10;
    }
    function strip(){
      $('barCount').textContent=p.bars.length+' 小节';
      $('strip').innerHTML=p.bars.map((b,i)=>`<button data-cmd="bar:${i}" aria-label="第 ${i+1} 小节"><span>${pad(i+1)}</span>${mini(b)}</button>`).join('');
      find('remove').disabled=p.bars.length===1;
      find('add').disabled=find('copy').disabled=p.bars.length>=32;markBar();
    }


    function drawRoll(){
      const rows=t===3?6:8;
      const labels=nums(rows).reverse().map(r=>{
        const name=S.name(p,t,r);
        const syllable=(p.mode===1?['Do','Re','Me','Fa','Sol','Le','Te','Do']:['Do','Re','Mi','Fa','Sol','La','Si','Do'])[r];
        return `<button data-cmd="hear:${r}" title="试听 ${name}">${name}${t===3||p.mode>1?'':'<small>'+syllable+'</small>'}</button>`;
      }).join('');
      const marks=nums(16).map(n=>`<i>${n%4?'·':n/4+1}</i>`).join('');
      $('roll').style.setProperty('--rows',rows);
      $('roll').innerHTML=`<small>4/4</small><div class="ruler">${marks}</div><div class="labels">${labels}</div><div class="grid" id="grid" role="group" aria-label="音符编辑区">
      <div id="cells">${nums(rows*16).map(i=>{
        const y=rows-1-Math.floor(i/16),x=i%16;
        return `<button data-x="${x}" data-y="${y}" tabindex="${i===0?0:-1}" aria-label="${S.name(p,t,y)} 第 ${x+1} 格"></button>`;
      }).join('')}</div><div id="notes"></div><div id="needle" hidden></div></div>`;
      notes();cursor(sound.active?sound.offset:offset);
    }
    function notes(){
      const rows=t===3?6:8;
      $('notes').innerHTML=parts().map(([x,r,d])=>`<div style="grid-row:${rows-r};grid-column:${x+1}/span ${d}"><span>${t===3?'':S.name(p,t,r)}</span></div>`).join('');
      for(const el of $('cells').children){
        const x=+el.dataset.x,y=+el.dataset.y;
        el.setAttribute('aria-pressed',!!at(x,y));
      }
    }
    function at(x,r){return parts().find(([i,y,d])=>r===y&&x>=i&&x<i+d)}
    function editor(){
      root.querySelector('.app').style.setProperty('--active',colors[t]);
      $('partName').textContent=S.trackNames[t];
      $('voice').innerHTML=t===3?'<small>原声鼓</small>':opt('instrument',S.types,tr().voice,'音色')+opt('oct',['低两个八度','低八度','原音高','高八度'],tr().oct+2,'八度');
      $('sizes').hidden=t===3;
      for(const v of [1,2,4])find('len:'+v).setAttribute('aria-pressed',v===length);
      $('tip').textContent=t===3?'点格子添加鼓点，再点一次删除。':'点格子写音符，向右拖动可延长。再点一次删除。';
      drawRoll();mixUI();
    }
    function mixUI(){
      $('fxName').textContent=S.trackNames[t]+' · '+(t===3?'原声鼓':S.types[tr().voice]);
      $('knobs').innerHTML=[['tone','明亮度',0,100],['space','空间感',0,100],['pan','左右声道',-100,100],['swing','全曲摇摆',0,55]].map(([key,label,a,b])=>`<label class="knob"><span><b>${label}</b><output id="v-${key}"></output></span>${range(key,label,key==='swing'?p.swing:tr()[key],a,b)}</label>`).join('');
      for(const el of $('knobs').querySelectorAll('input'))setFill(el);
      wave();
    }
    function setFill(el){
      const v=+el.value;
      el.style.setProperty('--fill',(v-el.min)*100/(el.max-el.min)+'%');
      $('v-'+el.id).textContent=el.id==='pan'?(v===0?'居中':(v<0?'左 ':'右 ')+Math.abs(v)):v+(['space','tone','swing'].includes(el.id)?'%':'');
    }
    function transport(){
      const b=find('play');b.innerHTML=ico(sound.active?'pause':'play',22);b.title=sound.active?'暂停':'播放';b.setAttribute('aria-label',b.title);
      find('loop').setAttribute('aria-pressed',one);find('loop').title=one?'恢复全曲循环':'循环当前小节';
      $('bpm').value=p.bpm;$('key').value=p.key;$('mode').value=p.mode;
      $('duration').textContent='/ '+fmt(Math.round(p.bars.length*S.span(p)));
    }
    function render(){save();transport();trackUI();strip();editor()}
    function pause(reset=false){
      offset=reset?0:sound.offset;sound.halt(reset);
      if(reset){bar=0;markBar();drawRoll()}
      transport();cursor(offset);wave();
    }
    function toggle(){
      if(sound.active)return pause();
      if(!p.master||!p.tracks.some((v,i)=>S.audible(p,i)&&p.bars.some(b=>b[i].length)))notify('当前没有可听见的音符，请添加音符或调高音量');
      sound.play(p,bar,one,offset);transport();
    }
    function hear(row,d=length){
      if(!S.audible(p,t)||!p.master)return notify('当前音轨没有声音，请检查静音、独奏和音量');
      sound.hear(p,t,row,t===3?1:d);
    }
    function point(x,r){
      const match=at(x,r);
      gesture={old:snapshot(),before:S.copy(parts()),x,r,match};
      if(match)parts().splice(parts().indexOf(match),1);
      else{S.put(parts(),x,r,t===3?1:Math.min(length,16-x));hear(r)}
      notes();
    }
    function commit(){
      if(!gesture)return;
      remember(gesture.old);gesture=null;
      strip();wave();sound.refresh(p,one);
    }
    root.addEventListener('pointerdown',e=>{
      if(e.target.type==='range')prev=snapshot();
      const el=e.target.closest('button[data-x]');
      if(!el||e.button!==0||gesture||pop)return;
      e.preventDefault();el.setPointerCapture(e.pointerId);
      point(+el.dataset.x,+el.dataset.y);gesture.pointer=e.pointerId;
    });
    root.addEventListener('pointermove',e=>{
      if(!gesture||gesture.pointer!==e.pointerId)return;
      const g=gesture,box=$('cells').getBoundingClientRect();
      const end=S.limit(Math.floor((e.clientX-box.left)*16/box.width),0,15);
      if(g.last===end||end===g.x&&g.last==null)return;
      g.last=end;p.bars[bar][t]=S.copy(g.before);
      if(t===3){
        for(let x=Math.min(end,g.x);x<=Math.max(end,g.x);x++){
          const n=at(x,g.r);
          if(!g.match)S.put(parts(),x,g.r,1);else if(n)parts().splice(parts().indexOf(n),1);
        }
      }else{
        const start=g.match?g.match[0]:g.x;
        if(g.match)parts().splice(parts().indexOf(at(g.x,g.r)),1);
        S.put(parts(),Math.min(start,end),g.r,Math.abs(end-start)+1);
      }
      notes();
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,e=>{if(gesture&&gesture.pointer===e.pointerId)commit()});
    root.addEventListener('input',e=>{
      const el=e.target;
      if(el.type!=='range')return;
      prev||=snapshot();
      const num=+el.value,key=el.id;
      if(key==='master'||key==='swing')p[key]=num;
      else if(key.startsWith('vol'))p.tracks[+key.slice(3)].vol=num;
      else tr()[key]=num;
      setFill(el);write(draftKey,p);clearTimeout(changeTimer);
      changeTimer=setTimeout(()=>sound.refresh(p,one),50);
    });
    root.addEventListener('change',e=>{
      const el=e.target,val=+el.value;
      if(el.type==='range'){
        if(el.id.startsWith('vol')){const i=+el.id.slice(3);$('tracks').children[i].classList.toggle('silent',!S.audible(p,i))}
        remember(prev);prev='';clearTimeout(changeTimer);sound.refresh(p,one);
      }
      if(el.id==='load')return importFile(el.files[0]);
      if(el.id==='bpm')edit(()=>p.bpm=S.limit(Math.round(val||p.bpm),60,200));
      if(['key','mode'].includes(el.id))edit(()=>p[el.id]=val);
      if(el.id==='instrument'||el.id==='oct'){
        edit(()=>{if(el.id==='oct')tr().oct=val-2;else tr().voice=val});
        if(!sound.active)hear(2,4);
      }
    });
    let lastFocus=null;
    function popup(id,title,content){
      if(!pop)lastFocus=root.activeElement;
      pop=id;$('shade').hidden=false;
      $('popup').innerHTML=`<div class="popupHead"><b id="popupTitle">${title}</b>${btn('dismiss','','close','plain','关闭窗口')}</div>`+content;
      ($('editTitle')||find('dismiss')).focus();$('editTitle')?.select();
    }
    function dismiss(){
      pop='';$('shade').hidden=true;$('popup').innerHTML='';lastFocus?.focus({preventScroll:true});
    }
    function shelf(){
      const a=read(shelfKey);
      return Array.isArray(a)?a.map(valid).filter(Boolean):[];
    }
    function archive(){
      const list=shelf();
      if(list.length>=50)return notify('作品已满，请先导出备份并移除部分作品');
      if(!write(shelfKey,[p,...list]))return notify('浏览器存储空间不足，请导出曲谱');
      library();notify('作品已保存到本机');
    }
    function library(){
      const list=shelf(),applied=current();
      popup('library','我的作品',`<div class="stackButtons">${btn('archive','保存一份','save','primary')+btn('blank','新建','plus')+btn('import','导入曲谱','import')}</div>
        <p>当前草稿自动保存在此浏览器。保存一份可以保留不同版本，换设备前请导出曲谱。</p>
        ${applied?'<div class="entry"><button data-cmd="applied"><b>'+safe(applied.title)+'</b><small>当前牌桌配乐 · 打开曲谱</small></button></div>':''}
        <div class="library">${list.length?list.map((song,i)=>`<div class="entry"><button data-cmd="load:${i}"><b>${safe(song.title)}</b><small>${song.bpm} BPM · ${song.bars.length} 小节</small></button>${btn('delete:'+i,'','trash','plain','移除这份作品')}</div>`).join(''):'<p class="empty">保存的作品会出现在这里</p>'}</div>`);
    }
    function replace(song){
      if(!song)return;
      pause();dismiss();
      edit(()=>{p=song;bar=t=0;one=false},true);
      notify('已打开《'+p.title+'》，撤销可返回上一份草稿');
    }
    async function importFile(file){
      if(!file)return;
      $('load').value='';
      try{
        if(file.size>500000)throw Error();
        replace(S.validate(JSON.parse(await file.text())));
      }catch{notify('无法读取，请选择随时作曲导出的 JSON 曲谱')}
    }
    function download(kind){
      const name=p.title.replace(/[\\/:*?"<>|]/g,'_');
      const item=kind==='wav'?S.wav(p):kind==='mid'?S.midi(p):JSON.stringify(p);
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob([item],{type:{wav:'audio/wav',mid:'audio/midi',json:'application/json'}[kind]}));
      a.href=url;a.download=name+'.'+kind;root.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      dismiss();notify('已生成 '+a.download);
    }
    function leave(use){
      if(use){
        if(!p.master||!p.tracks.some((v,i)=>S.audible(p,i)&&p.bars.some(b=>b[i].length)))return notify('请先添加音符，并确保至少有一条音轨可听');
        write(useKey,p);
      }
      clearTimeout(timeout);clearTimeout(changeTimer);sound.destroy();
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',hide);
      finish(use?S.copy(p):null);
    }
    function hide(){if(sound.active)pause()}
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',hide);


    function cmd(id){
      const [a,v]=id.split(':'),n=Number(v);
      switch(a){
        case 'play':toggle();break;
        case 'stop':pause(true);break;
        case 'loop':one=!one;offset=0;if(sound.active)sound.play(p,bar,one);transport();cursor(0);notify(one?'循环当前小节':'循环整首作品');break;
        case 'fast':case 'slow':edit(()=>p.bpm=S.limit(p.bpm+(a==='fast'?1:-1),60,200));break;
        case 'undo':restore(undo,redo);break;
        case 'redo':restore(redo,undo);break;
        case 'add':case 'copy':
          if(p.bars.length<32)edit(()=>{p.bars.splice(bar+1,0,a==='copy'?S.copy(p.bars[bar]):S.empty());bar++},true);break;
        case 'remove':if(p.bars.length>1)edit(()=>{p.bars.splice(bar,1);bar=Math.min(bar,p.bars.length-1)},true);break;
        case 'bar':bar=n;offset=0;if(sound.active)sound.play(p,bar,one);markBar();drawRoll();wave();break;
        case 'track':t=n;trackUI();editor();break;
        case 'hear':hear(n);break;
        case 'len':length=n;for(const i of [1,2,4])find('len:'+i).setAttribute('aria-pressed',length===i);break;
        case 'mute':case 'solo':edit(()=>{p.tracks[n][a]=!p.tracks[n][a]});break;
        case 'clear':edit(()=>{p.bars[bar][t]=[]});break;
        case 'auto':
          edit(()=>p.bars.forEach((b,i)=>S.accompany(p,i)));
          notify('已按旋律重配全曲和弦、贝斯和鼓，点撤销可还原');break;
        case 'rename':
          popup(a,'作品名称',`<input type="text" aria-label="作品名称" id="editTitle" maxlength="36" value="${safe(p.title)}"><div class="end">${btn('renamed','完成','check','primary')}</div>`);break;
        case 'renamed':edit(()=>p.title=$('editTitle').value.trim()||p.title);dismiss();break;
        case 'library':library();break;
        case 'archive':archive();break;
        case 'delete':popup(a,'移除保存的作品',`<p>移除《${safe(shelf()[n]?.title)}》的这份副本？当前草稿会保留。</p><div class="end">${btn('library','取消')+btn('removeSaved:'+n,'移除','trash')}</div>`);break;
        case 'removeSaved':{const l=shelf();l.splice(n,1);if(!write(shelfKey,l))notify('无法修改本机作品');library();break}
        case 'blank':replace(S.make(-1));break;
        case 'load':replace(shelf()[n]);break;
        case 'applied':replace(current());break;
        case 'import':$('load').click();break;
        case 'templates':
          popup(a,'灵感模板',`<div class="covers">${S.templates.map(([name,tempo],i)=>`<button data-cmd="preset:${i}"><div class="cover c${i}"><i></i></div><b>${name}</b><small>${['夜色电钢琴','轻松吉他','疾速电子','东方拨弦'][i]} · ${tempo} BPM</small></button>`).join('')}</div><div class="end">${btn('blank','从空白开始','plus')}</div>`);break;
        case 'preset':replace(S.make(n));break;
        case 'export':
          popup(a,'导出作品',`<p>${safe(p.title)} · ${p.bars.length} 小节 · ${p.bpm} BPM</p><div class="exports">${[['wav','立体声音频','WAV · 保存声音，可直接播放','wave'],['mid','MIDI 乐谱','MID · 用其他编曲软件继续创作','keys'],['json','可编辑曲谱','JSON · 保存全部音符和调音设置','save']].map(([type,title,note,icon])=>`<button data-cmd="download:${type}">${ico(icon,24)}<span><b>${title}</b><small>${note}</small></span>${ico('export')}</button>`).join('')}</div>`);
          break;
        case 'download':download(v);break;
        case 'help':
          popup(a,'写下第一段旋律',`<div class="guide">
          <p><b>1　先听一遍</b>按空格或点播放。选「灵感模板」可以换曲风，点「作品」可以新建空白曲谱。</p>
          <p><b>2　用格子作曲</b>每四格是一拍。越往上音越高，越往右时间越晚。点击左侧音名可以试听，点格子写音符，横向拖动可以延长，再点删除。</p>
          <p><b>3　添加伴奏</b>写好旋律后点「一键伴奏」，全曲的和弦、贝斯和鼓会重新编写。点耳机可单独听某条音轨。用下方的调音台改变音色和空间感。</p>
          <p><b>4　编排和保存</b>复制小节再修改，就能把旋律扩展成一首曲子。作品保存在本机，导出曲谱可以换设备继续写。设为牌桌配乐后，打开游戏的音乐设置就能回来。</p>
          <p>空格播放或暂停，数字 1 至 8 试听，⌘ / Ctrl + Z 撤销。</p></div>`);break;
        case 'dismiss':dismiss();break;
        case 'exit':leave(false);break;
        case 'use':leave(true);break;
      }
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(e.target===$('shade'))return dismiss();
      if(gesture)return;
      if(!b||b.disabled){
        const el=e.target.closest('.track');
        if(el&&!e.target.matches('input,output'))cmd(el.querySelector('button').dataset.cmd);
        return;
      }
      if(b.hasAttribute('data-x')&&e.detail===0){point(+b.dataset.x,+b.dataset.y);commit()}
      if(b.dataset.cmd)cmd(b.dataset.cmd);
    });
    root.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(gesture)return;
      if(e.key==='Escape'){e.preventDefault();if(pop)dismiss();else leave(false);return}
      if(pop){
        if(e.key==='Enter'&&pop==='rename'&&e.target.id==='editTitle')cmd('renamed');
        if(e.key==='Tab'){
          const list=[...$('popup').querySelectorAll('button,input')],i=list.indexOf(root.activeElement);
          if(e.shiftKey&&i===0||!e.shiftKey&&i===list.length-1){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}
        }
        return;
      }
      if(e.target.matches('select,input:not([type="range"])')){
        if(e.key==='Enter')e.target.blur();return;
      }
      if(e.metaKey||e.ctrlKey){
        if(e.key.toLowerCase()==='z'){e.preventDefault();cmd(e.shiftKey?'redo':'undo')}
        if(e.key.toLowerCase()==='s'){e.preventDefault();archive()}
        return;
      }
      if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
      if(/^[1-8]$/.test(e.key)&&!e.repeat&&!(t===3&&+e.key>6))hear(+e.key-1);
      if(e.target.hasAttribute('data-x')&&e.key.startsWith('Arrow')){
        e.preventDefault();
        const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dy=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0;
        const el=root.querySelector('[data-x="'+(+e.target.dataset.x+dx)+'"][data-y="'+(+e.target.dataset.y+dy)+'"]');
        if(el){e.target.tabIndex=-1;el.tabIndex=0;el.focus()}
      }
    });
    render();find('play').autofocus=true;
    return ()=>pop?dismiss():leave(false);
  }
  return {mount,current};
})();
