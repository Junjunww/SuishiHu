'use strict';
const soundEngine=Soundscape.create();
function sound(type='tick',seat=0){soundEngine.play(type,seat)}
const effects=()=>prefs.fx&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!!Element.prototype.animate;
function animateDeal(){
  if(!effects())return;
  document.querySelectorAll('.hand>.tile').forEach((x,i)=>x.animate([{transform:'translateY(57%) rotate(5deg) scale(.83)',opacity:0},{transform:'translateY(-6%)',opacity:1,offset:.77},{}],{delay:i*29,duration:340,easing:'ease-out',fill:'backwards'}));
  document.querySelectorAll('.remote .tile').forEach((x,i)=>x.animate([{transform:'translateY(42%) rotate(-8deg)',opacity:0},{}],{delay:i*12,duration:290,easing:'ease-out',fill:'backwards'}));
}
function light(root,n,size,slow=false){
  if(!effects()||!root)return;
  for(let i=0;i<n;i++){
    const x=document.createElement('i');x.className='glint '+(i%4===0?'petal':'');
    const theta=(i+Math.random())*2*Math.PI/n,len=size*(.35+Math.random()*.78),dx=Math.cos(theta)*len,dy=Math.sin(theta)*len;
    root.appendChild(x);
    let f=x.animate([{transform:'scale(.06)',opacity:0},{opacity:.96,offset:.15},{transform:'translate('+dx*.75+'px,'+dy*.72+'px) rotate(118deg) scale(1.2)',opacity:.84,offset:.55},{transform:'translate('+dx+'px,'+(dy+size*.29)+'px) rotate(260deg) scale(.14)',opacity:0}],{duration:slow?1150+Math.random()*740:470+Math.random()*400,easing:'ease-out'});
    f.onfinish=f.oncancel=()=>x.remove();
  }
}
function popRing(root){
  if(!effects()||!root)return;
  const circle=document.createElement('i');circle.className='resonance';root.appendChild(circle);
  circle.animate([{scale:.32,opacity:0},{scale:.8,opacity:1,offset:.18},{scale:2.5,opacity:0}],{duration:640,easing:'ease-out'}).onfinish=()=>circle.remove();
}
function fanfare(word,who=0,base=$('room')){
  if(!effects())return;
  let b=document.createElement('div');b.className='flourish';b.setAttribute('aria-hidden','true');
  b.innerHTML='<div class="crest">'+Art.trim()+'</div><strong>'+word+'</strong><small>'+names[who]+'</small>';
  base.appendChild(b);light(b,28,Math.min(innerHeight*.19,155),true);
  b.animate([{opacity:0,scale:1.36,filter:'blur(6px)'},{opacity:1,scale:.96,filter:'blur(0px)',offset:.18},{opacity:1,scale:1,offset:.63},{opacity:0,scale:1.09,translate:'0 -14px'}],{duration:1180,easing:'ease-out'}).onfinish=()=>b.remove();
}
function celebrate(win){
  if(!effects()||!D.open)return;
  const heading=D.querySelector('.modalTop'),ranks=D.querySelectorAll('.rank');
  if(!heading)return;
  heading.animate([{backgroundColor:'#a06723',filter:'brightness(1.8)'},{}],{duration:900});
  light(heading,win?56:18,Math.min(204,innerWidth*.36),true);
  ranks.forEach((x,i)=>x.animate([{opacity:0,transform:'translateX(-25px)'},{}],{duration:330,delay:i*80,fill:'backwards'}));
  D.querySelectorAll('.winning').forEach(x=>{popRing(x);light(x,12,51,true)});
  if(!win)return;
  for(let i=0;i<27;i++){
    const leaf=document.createElement('i');leaf.className='cascade';leaf.style.left=(i*37%99)+'%';
    heading.appendChild(leaf);
    leaf.animate([{transform:'translate(0,0) rotate(0)',opacity:0},{opacity:.86,offset:.16},{transform:'translate('+((i%5-2)*22)+'px,'+(D.clientHeight*.84)+'px) rotate('+(i%2?420:-405)+'deg)',opacity:0}],{duration:1550+(i%8)*165,delay:(i*39)%410,easing:'ease-in',fill:'both'}).onfinish=()=>leaf.remove();
  }
}
function snapEvent(){
  const anchor=g.turn===0?document.querySelector(chosen>=0?'[data-do="tile:'+chosen+'"]':'.hand'):document.querySelector('.row'+g.turn);
  return {phase:g.phase,flowers:g.p.map(p=>p.flowers.length),moves:g.moves,wins:g.wins.length,calls:g.calls,who:g.turn,box:anchor?.getBoundingClientRect(),ready:myTurn()&&!g.fromCall&&me().hist.length>0&&M.shanten(g,me(),me().h.slice(0,-1))===0};
}
function flyTo(x,box,seat){
  if(!x||!effects())return;
  const rect=x.getBoundingClientRect(),boundary=$('room').getBoundingClientRect();
  const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
  const dx=(box?box.x+box.width/2:innerWidth*.5)-cx,dy=(box?box.y+box.height/2:innerHeight*.8)-cy;
  const shell=document.createElement('div');shell.className='flight';shell.innerHTML=Art.tile(g.last.t);
  shell.style.cssText='top:'+(cy-boundary.y)+'px;left:'+(cx-boundary.x)+'px;--travel:'+Math.min(rect.width,rect.height)+'px';
  const deg=[0,-90,180,90][seat];
  $('room').appendChild(shell);
  x.animate([{opacity:0},{opacity:0,offset:.84},{opacity:1}],{duration:175});
  const anim=shell.animate([{opacity:.45,transform:'translate('+dx+'px,'+dy+'px) rotate('+(deg-9)+'deg) scale('+(seat?1:1.65)+')'},{opacity:1,offset:.34},{opacity:1,transform:'translate(0,0) rotate('+deg+'deg) scale(1)'}],{duration:168,easing:'cubic-bezier(.16,.58,.64,1)'});
  anim.onfinish=()=>{shell.remove();if(x.isConnected){
    light(x,8+prefs.punch*3,30+prefs.punch*7);popRing(x);
    if(prefs.punch)x.animate([{scale:'1.12 .86'},{scale:'.96 1.05',offset:.36},{scale:'1'}],{duration:172,easing:'ease-out'});
  }};
}
function afterMove(before){
  const win=g.wins.length>before.wins;
  if(win){
    const mine=g.wins.slice(before.wins).find(x=>x.i===0),w=mine||g.wins.at(-1);
    const kind=g.wins.length-before.wins>1?'multi':!mine?'other':w.yakuman||w.fan>=6?'grand':!w.self?'ron':'win';
    sound(kind,w.i);
    if(g.phase==='over'&&D.open)celebrate(!!mine);
    else fanfare(w.label,w.i);
    return;
  }
  if(g.phase==='over'){sound('end');return}
  if(g.moves>before.moves&&g.last){
    const {i,declare}=g.last;
    sound(declare?'riichi':'play',i);
    flyTo(document.querySelector('.latest'),before.box,i);
    if(declare)fanfare('立直',i);
    else if(i===0&&!before.ready&&M.shanten(g,me())===0){
      sound('ready');if(effects()){let e=document.querySelector('.seat0 .avatar');light(e,14,54);popRing(e)}
    }
  }else if(g.calls>before.calls){
    const word=g.logs.find(x=>/[吃碰杠]/.test(x))?.match(/暗杠|补杠|吃|碰|杠/)?.[0]||'杠';
    const repeat=word==='碰'&&g.p[g.turn].m.filter(m=>m.kind==='碰').length>1;
    sound(word==='吃'?'chi':word==='碰'?repeat?'chain':'pon':word==='暗杠'?'darkKan':'kan',g.turn);fanfare(repeat?'连碰':word,g.turn);
    if(effects())document.querySelector(g.turn?'.row'+g.turn+' .openSet:last-child':'.hand .openSet:last-child')?.animate([{scale:1.36,filter:'brightness(1.4)'},{}],{duration:440,easing:'ease-out'});
  }else if(before.phase==='swap'){sound('swap');animateDeal()}
  else if(g.phase==='play'){
    sound('draw',g.turn);
    if(before.phase==='lack')sound('lock');
    if(!g.wall.length)sound('last');
    else if(g.wall.length===8)sound('wall');
    else if(g.p[g.turn].flowers.length>before.flowers[g.turn])sound('flower',g.turn);
    if(effects()){
      const t=document.querySelector(g.turn?'.row'+g.turn+' .extra':'.hand>.extra');
      t?.animate([{translate:'42% -41%',rotate:'9deg',opacity:.14},{translate:'-7% 1%',opacity:1,offset:.8},{}],{duration:290,easing:'ease-out'});
      if(!g.turn){popRing(document.querySelector('.seat0 .avatar'));light(t,6,38)}
    }
  }
}
function initSound(){
  soundEngine.config(prefs);
  const engage=()=>soundEngine.unlock(prefs);
  document.addEventListener('pointerdown',engage,true);document.addEventListener('keydown',engage,true);
  document.addEventListener('click',engage,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)soundEngine.pause();else engage()});
  window.addEventListener('pagehide',()=>soundEngine.pause());
}
const examples=[
  ['play','落牌'],['draw','摸牌'],['tick','选牌'],['deal','发牌'],['swap','换牌'],
  ['chi','吃牌'],['pon','碰牌'],['kan','杠牌'],['riichi','立直'],['ready','听牌'],
  ['chain','连碰'],['darkKan','暗杠'],['win','自摸'],['ron','荣和'],['grand','大胡'],
  ['multi','一炮多响'],['last','海底'],['flower','补花'],['wall','末巡'],['lock','定缺']
];
function soundPanel(){
  return field('sound','开启声音')+slide('volume','麻将音效')+slide('uiVolume','界面音效')+
    line('麻将材质',seg('material',['白瓷','竹骨','霓虹'],prefs.material))+line('撞击力度',seg('punch',['轻柔','清脆','重击'],prefs.punch))+slide('clarity','牌声清脆度')+field('hoverTone','鼠标经过时提示')+
    '<div class="audition">'+examples.map(([,x],i)=>button('listen:'+i,icon('play')+x,'previewSound')).join('')+'</div><small class="soundState" aria-live="polite">调整清脆度后会自动试听落牌声。向右更清亮，向左更柔和。</small>';
}
function audition(i){
  const [kind,label]=examples[i];
  sound(kind);
  D.querySelectorAll('.flourish').forEach(x=>x.remove());
  const w=({play:'出牌',pon:'碰',kan:'杠',chi:'吃',multi:'多响'})[kind]||label;
  fanfare(w,0,D);
  let msg=D.querySelector('.soundState');
  if(msg)msg.textContent=(!prefs.sound||!prefs.volume)?'麻将音效已静音，请开启声音并调高麻将音量。':w+' · '+prefs.volume+'% 音量'+(effects()?'':' · 动态特效已关闭');
}
