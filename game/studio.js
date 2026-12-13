'use strict';
const skinNames=['青竹白玉','绯樱春晓','青花海潮','玄金星夜','琥珀锦鲤','紫藤月兔','霓虹脉冲'];
const trackNames=['雨巷慢车','绯焰祭','零点超速','我的歌单'];
const stageNames=['平时','一向听','听牌','立直'];
function switchSection(n){
  return '<div class="seg subTabs">'+sectionNames.map((s,i)=>button('section:'+i,icon(['gears','volume','music','skin','landscape','profile'][i])+s,'section '+(n===i?'selected':''))).join('')+'</div>';
}
function slide(id,title){
  return line(title,'<span class="mix"><input aria-label="'+title+'" type="range" min="0" max="100" id="'+id+'" value="'+prefs[id]+'"><output for="'+id+'">'+prefs[id]+'%</output></span>');
}
function musicPanel(){
  const {preview}=soundEngine.info();
  const playlist=i=>{
    const file=soundEngine.track(i),caption=i?'高潮曲':'平时听';
    return '<div class="songRow"><div><b>'+caption+'</b><small id="trackFile'+i+'"></small></div>'+
      (file.count>1?button('skipSong:'+i,'下一首','tinyControl'):'')+(file.count?button('clearSong:'+i,'移除','tinyControl'):'')+
      button('pickSong:'+i,file.count?'换歌':'选本地音乐','tinyControl')+'<input hidden type="file" multiple accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" id="song'+i+'"></div>';
  };
  const style=prefs.musicStyle;
  const art=style>=3?2:style,paused=prefs.musicPaused||!prefs.sound||!prefs.musicVolume;
  return '<div class="playerPanel cover'+art+'"><div class="coverArt"></div><div class="playing"><span>'+icon('music')+'<span id="playingNow" role="status"></span></span><b>'+(trackNames[style]||'我的创作')+'</b></div>'+
    button('musicPause',icon(paused?'play':'pause'),'pauseTrack','aria-label="'+(paused?'播放音乐':'暂停音乐')+'"')+'</div>'+
    '<div class="trackList">'+trackNames.map((name,i)=>button('tune:'+i,'<span class="coverArt cover'+i+'">'+(i===3?icon('music'):'')+'</span><span><b>'+name+'</b><small>'+['电钢琴 · 94 BPM','太鼓与拨弦 · 148 BPM','合成器 · 126 BPM','导入本地歌曲'][i]+'</small></span>'+(i===style?icon('check'):''),'trackCard'+(i===style?' selected':''),'aria-pressed="'+(style===i)+'"')).join('')+'</div>'+
    '<div class="composeRow">'+button('compose',icon('music')+'随时作曲','move composeBtn')+(soundEngine.song()?button('tune:4','<span id="userTune"></span>'+(style===4?icon('check'):''),'tinyControl savedTune'+(style===4?' selected':''),'aria-pressed="'+(style===4)+'"'):'<small>点格子写歌，设为牌桌配乐</small>')+'</div>'+
    (!prefs.sound?field('sound','开启声音'):'')+slide('musicVolume','音乐音量')+
    field('autoFire','随牌局改变音乐')+
    '<div class="stageList">'+stageNames.map((s,i)=>button('stage:'+i,icon('play')+s,'previewSound '+(preview===i?'selected':''),'aria-pressed="'+(preview===i)+'"')).join('')+'</div>'+
    '<p class="fine">点选阶段试听。接近听牌时鼓点渐密，听牌和立直时进入高潮。</p>'+
    '<details class="imports"'+(style===3||soundEngine.track(1).count?' open':'')+'><summary>自选音乐</summary>'+playlist(0)+playlist(1)+
    '<p class="fine">每组可选多首，按顺序循环。音乐只在本机播放，刷新后需要重新选择。</p></details>';
}
function nowPlaying(){
  if(!$('playingNow'))return;
  const info=soundEngine.info();
  for(let i=0;i<2;i++){
    const f=soundEngine.track(i);
    $('trackFile'+i).textContent=f.count?f.name+(f.count>1?' · '+f.count+' 首':''):i?'默认使用内置热血曲':'默认使用内置音乐';
  }
  const now=$('playingNow');
  const name=info.scene>=0?soundEngine.track(info.scene).name:'';
  now.textContent=!prefs.sound?'声音已关闭':prefs.musicPaused?'音乐已暂停':!prefs.musicVolume?'音乐已静音':(info.preview!==null?'试听':'播放中')+' · '+stageNames[info.stage]+(name?' · '+name:'');
  const headline=now.closest('.playing').querySelector('b');
  if($('userTune'))$('userTune').textContent=soundEngine.song().title;
  headline.textContent=prefs.musicStyle===4?soundEngine.song().title:info.scene>=0?(info.scene?'自选高潮曲':'我的歌单'):trackNames[prefs.musicStyle===3?0:prefs.musicStyle];
}
function themeRibbon(){
  return '<div class="themeRibbon">'+button('neonSet','<span>霓虹夜城</span><small>街头群像 · 电子舞曲</small>','setLook sceneNeon')+
    button('jadeSet','<span>竹影山月</span><small>东方幻想 · 电钢琴</small>','setLook sceneJade')+'</div>';
}
function skinsPanel(){
  return themeRibbon()+'<div class="skins">'+skinNames.map((x,i)=>button('skin:'+i,'<span class="samples" data-skin="'+i+'">'+[-1,4,9,18,31].map(t=>tile(t)).join('')+'</span><span>'+x+(prefs.skin===i?icon('check'):'')+'</span>','swatch '+(prefs.skin===i?'selected':''),'aria-pressed="'+(prefs.skin===i)+'"')).join('')+'</div><p class="fine">点击即可更换整副牌。牌局进度、牌河和出牌顺序都会保留。</p>';
}
function showStudio(){
  clearTimeout(timer);menu='settings';
  const settings=()=>themeRibbon()+(location.protocol==='file:'?'':'<a class="download" href="/offline" download="SuishiHu.html">下载离线版</a>')+
    line('教学提示',seg('guide',['关闭','轻提示','详细'],prefs.coach))+
    line('出牌节奏',seg('speed',['慢速','标准','快速'],prefs.speed))+
    field('single','单击直接出牌')+field('river','弃牌全部朝向我')+field('numbers','显示数字角标')+field('fx','动态特效')+
    '<div class="choices">'+button('lesson','教学关卡','move')+button('friends','邀请好友','move')+'</div>';
  showDialog(['牌桌设置','音效设置','背景音乐','麻将皮肤','牌桌背景','角色头像'][sectionIndex],
    switchSection(sectionIndex)+'<section class="studioBody">'+[settings,soundPanel,musicPanel,skinsPanel,scenePanel,castPanel][sectionIndex]()+
    button('back','回到牌桌','move gold studioDone')+'</section>','studio section'+sectionIndex);
  nowPlaying();
}
let sectionIndex=0,lastHover=0;
function refreshStudio(){
  const scroll=D.scrollTop;
  syncMix();applyLook();showStudio();D.scrollTop=scroll;persist();
}
function studioAction(cmd){
  let [a,v]=cmd.split(':'),n=Number(v);
  if(a==='compose'){openComposer();return true}
  if(appearance(a,n))return true;
  if(a==='section'||a==='skins'||a==='music'){
    sectionIndex=a==='music'?2:a==='skins'?3:n;soundEngine.auditionStage(null);showStudio();D.scrollTop=0;return true;
  }
  if(a==='skin'){
    prefs.skin=n;refreshStudio();if(effects())light(D.querySelector('.swatch.selected'),12,48);return true;
  }
  if(a==='punch'||a==='material'){prefs[a]=n;refreshStudio();audition(0);return true}
  if(a==='musicPause'){
    if(!prefs.sound||!prefs.musicVolume){prefs.sound=true;prefs.musicPaused=false;prefs.musicVolume||=30}
    else prefs.musicPaused=!prefs.musicPaused;
    refreshStudio();return true;
  }
  if(a==='pickSong'||a==='tune'&&n===3&&!soundEngine.track(0).count){$('song'+(a==='tune'?0:n)).click();return true}
  if(a==='tune'||a==='stage'){prefs.sound=true;prefs.musicPaused=false;prefs.musicVolume||=30}
  if(a==='tune'){prefs.musicStyle=n;soundEngine.auditionStage(0);refreshStudio();return true}
  if(a==='stage'){soundEngine.auditionStage(soundEngine.info().preview===n?null:n);refreshStudio();return true}
  if(a==='skipSong'){soundEngine.nextSong(n);refreshStudio();return true}
  if(a==='clearSong'){soundEngine.musicFiles(n,[]);refreshStudio();return true}
  return false;
}
function interfaceSound(cmd){
  const [a,v]=cmd.split(':');
  if(['listen','punch','material','stage','tune','testTile','testCall','swapTile','takeWin'].includes(a))return;
  if(a==='tile'){
    if(!pilot&&((g.phase==='swap')||(myTurn()&&M.allowed(g,0).includes(me().h[+v]))))return;
    return sound('uiLow');
  }
  if(a==='audio'||a==='toggle'&&v==='sound')return;
  if(a==='toggle')return sound(prefs[v]?'uiOff':'uiOn');
  if(['coach','auto','riichi'].includes(a))return sound((a==='coach'?prefs.coach:a==='auto'?pilot:declaring)?'uiOff':'uiOn');
  if(['back','pass','roomleave','clearSong'].includes(a))return sound('uiBack');
  if(['settings','variant','difficulty','new','friends','rules','log','info','result','lesson','music','skins','coachLevel','currentReview','past','showBook','rivalSeat'].includes(a))return sound('uiOpen');
  if(['hint','hintDetail'].includes(a))return sound('hint');
  if(['start','train','next','roomcreate','roomjoin'].includes(a))return sound('uiShuffle');
  if(['level','roomcopy','swap','lack','pickSwap','applyRivals','doBest','skin','linkKey'].includes(a))return sound('uiConfirm');
  if(['turn','section','rivers','focus','skipSong','reveal'].includes(a))return sound('uiPage');
  if(a==='undo')return sound('undo');
  if(['confirm','self','claim'].includes(a))return sound('uiLow');
  sound('uiSelect');
}
function initStudio(){
  document.addEventListener('change',e=>{
    if(/^song[01]$/.test(e.target.id)&&e.target.files?.length){
      prefs.musicPaused=false;soundEngine.musicFiles(+e.target.id.slice(-1),e.target.files);refreshStudio();sound('uiConfirm');
    }
    if(e.target.matches('select'))sound('uiSelect');
  });
  document.addEventListener('trackchange',()=>{if(menu==='settings'&&sectionIndex===2)nowPlaying()});
  document.addEventListener('trackfailed',()=>{
    if(menu==='settings'&&sectionIndex===2){refreshStudio();$('playingNow').textContent='无法播放这个音频，请改选 MP3 或 WAV 文件。'}
    else flash('这首歌无法播放，已切换到内置音乐');
  });
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||!prefs.hoverTone||performance.now()-lastHover<95)return;
    const b=e.target.closest('button:not(:disabled),summary,a,[data-do^="tile:"]');
    if(b&&!b.contains(e.relatedTarget)){lastHover=performance.now();sound('uiHover')}
  });
  document.addEventListener('click',e=>{if(e.target.closest('summary,a,select,input[type="password"]'))sound('uiSelect')},true);
  document.addEventListener('input',e=>{
    if(e.target.type==='range'&&performance.now()-lastHover>90){lastHover=performance.now();sound('uiSlide')}
  });
}
const castNames=['小雀','豆包','小雪','阿竹','朱雀','白狐','碧澜','月蚀','绯刃','节拍','铁隼','紫蝠'];
const portraitFiles=[null,null,null,null];
const sectionNames=['牌桌','音效','音乐','牌具','背景','角色'];
const sceneNames=['竹影山月','枫火楼阁','雪落富士','霓虹夜城','锦鲤莲池'];
let stylingSeat=0;
function characterName(i){return i===0?'你':castNames[prefs.cast[i]]}
function applyLook(){
  const d=document.body;
  d.dataset.deck=prefs.scene===3?'night':'jade';
  d.dataset.skin=prefs.skin;d.dataset.scene=prefs.scene;
  for(let i=0;i<4;i++){
    const c=prefs.cast[i],file=portraitFiles[i];
    d.style.setProperty('--portrait'+i,file?'url("'+file+'")':c>=8?'var(--neon)':c>=4?'var(--fantasy)':'var(--pets)');
    d.style.setProperty('--pos'+i,file?'50% 50%':c>=4?(c%2?'100%':'0')+' '+(c%4>=2?'100%':'0'):(c%2?'0':'100%')+' '+(c>=2?'0':'100%'));
    d.style.setProperty('--scale'+i,file?'cover':'200% 200%');
  }
}
function scenePanel(){
  return '<div class="scenes">'+sceneNames.map((name,i)=>button('scene:'+i,'<span data-scene="'+i+'" class="landscape"></span><b>'+name+(prefs.scene===i?icon('check'):'')+'</b>','scenery '+(prefs.scene===i?'selected':''))).join('')+'</div><p class="fine">只换背景会保留当前牌具和音乐。</p>';
}
function castPanel(){
  const active=prefs.cast[stylingSeat];
  return '<div class="castTabs">'+['我','下家','对家','上家'].map((x,i)=>button('styleSeat:'+i,'<span class="avatar a'+i+'"></span>'+x,'tinyControl '+(stylingSeat===i?'selected':''))).join('')+'</div>'+
    '<div class="familySwitch"><small>整桌换装</small>'+[[8,'霓虹夜城'],[4,'东方幻想'],[0,'像素萌宠']].map(([n,title])=>button('family:'+n,title,'tinyControl '+(prefs.cast.every((c,i)=>c===n+i&&!portraitFiles[i])?'selected':''))).join('')+'</div>'+
    '<div class="castGrid">'+[8,9,10,11,4,5,6,7,0,1,2,3].map(i=>button('cast:'+i,'<span class="portrait p'+i+'"></span><b>'+castNames[i]+'</b>','castCard '+(active===i&&!portraitFiles[stylingSeat]?'selected':''))).join('')+'</div>'+
    '<div class="choices">'+button('localPic','导入头像','tinyControl')+
    '<input id="localPic" hidden type="file" accept="image/png,image/jpeg,image/webp,image/avif"></div><p class="fine">选择座位即可换人。导入的图片只在本页展示，刷新后恢复内置角色。</p>';
}
function appearance(a,n){
  function clearSeat(i){if(portraitFiles[i])URL.revokeObjectURL(portraitFiles[i]);portraitFiles[i]=null}
  if(a==='character'){stylingSeat=n;sectionIndex=5;showStudio();return true}
  if(a==='styleSeat')stylingSeat=n;
  else if(a==='cast'){clearSeat(stylingSeat);prefs.cast[stylingSeat]=n}
  else if(a==='family'){for(let i=0;i<4;i++){clearSeat(i);prefs.cast[i]=n+i}}
  else if(a==='localPic'){$('localPic').click();return true}
  else if(a==='scene')prefs.scene=n;
  else if(a==='neonSet'||a==='jadeSet'){
    const neon=a==='neonSet';
    prefs.scene=neon?3:0;prefs.skin=neon?6:0;prefs.musicStyle=neon?2:0;prefs.autoFire=true;
    prefs.material=neon?2:0;prefs.cast=neon?[8,9,10,11]:[4,5,6,7];
    for(let i=0;i<4;i++)clearSeat(i);
    soundEngine.auditionStage(null);
  }else return false;
  render();refreshStudio();
  if(a==='neonSet'||a==='jadeSet')closeMenu();
  return true;
}
document.addEventListener('change',e=>{
  if(e.target.id!=='localPic'||!e.target.files.length)return;
  const f=e.target.files[0],which=stylingSeat;
  if(!/^image\/(png|jpeg|webp|avif)$/.test(f.type))return;
  const url=URL.createObjectURL(f),pic=new Image();
  pic.onload=()=>{
    if(portraitFiles[which])URL.revokeObjectURL(portraitFiles[which]);portraitFiles[which]=url;
    applyLook();if(menu==='settings')refreshStudio();sound('uiConfirm');
  };
  pic.onerror=()=>{URL.revokeObjectURL(url);sound('uiError')};pic.src=url;
});

function openComposer(){
  const host=$('composerWindow');
  if(host.open)return;
  clearTimeout(timer);tableAI.cancel();soundEngine.hold(true);
  const fromSettings=menu==='settings';
  if(!menu)menu='composer';
  const target=document.createElement('div');
  host.replaceChildren(target);
  const stop=Composer.mount(target,song=>{
    host.close();host.replaceChildren();host.oncancel=null;
    if(menu==='composer')menu='';
    if(song){
      soundEngine.useSong(song);prefs.musicStyle=4;prefs.musicPaused=false;prefs.sound=true;prefs.musicVolume||=36;
      soundEngine.auditionStage(null);
      if(menu==='settings')closeMenu();
    }
    soundEngine.hold(false);syncMix();persist();
    if(!song&&fromSettings&&menu==='settings')showStudio();
    if(!menu){header();run()}
    if(song)flash('已设为牌桌配乐');
    document.title='随时随地胡';
    if(location.pathname==='/studio')history.replaceState(null,'','/');
  });
  document.title='随时作曲';
  host.oncancel=e=>{e.preventDefault();stop()};
  host.showModal();
}
