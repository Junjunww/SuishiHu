'use strict';
const M=MJ,{tile,icon}=Art,$=id=>document.getElementById(id),D=$('dialog'),key='qrihe-table-3';
const levels=['初级','中级','高级','大师级'],names=M.players;
levels[-1]='宝宝级';
const levelTips=['大多随机出牌，适合慢慢熟悉牌型。','会保留对子和连号，偶尔打散组合。','优先减少离听牌还差的步数。','比较剩余有效牌，也会防备立直。','试算下一次摸牌后的变化，后半局更重视防守。'];
function levelPicker(key,value){return seg(key,['宝宝级',...levels],value+1)}
let stored;
try{stored=JSON.parse(localStorage.getItem(key))}catch{}
let prefs={skin:0,scene:0,cast:[4,5,6,7],punch:2,material:0,clarity:72,uiVolume:54,hoverTone:true,musicStyle:0,musicPaused:false,autoFire:true,musicVolume:30,volume:74,fx:true,level:1,coach:0,sound:true,speed:1,single:false,river:false,numbers:false,swap:true,...stored?.prefs};
if(!stored){
  Object.assign(prefs,{scene:3,skin:6,musicStyle:2,material:2,cast:[8,9,10,11]});
}else if(prefs.scene===3&&prefs.skin===6&&stored.prefs?.material===undefined&&prefs.cast.join()==='4,5,6,7'){
  prefs.cast=[8,9,10,11];prefs.material=2;
}
if(prefs.musicStyle===3||prefs.musicStyle===4&&!soundEngine.song())prefs.musicStyle=0;
let online=null,roomPending=false,suspended=null;
let g=stored?.g||M.make('cn'),undo=stored?.undo||[],stats=stored?.stats||{};
let chosen=-1,selected=[],declaring=false,pilot=false,once=false,menu='',timer,flashTimer,modalPlan,review=false;
const clone=o=>JSON.parse(JSON.stringify(o));
const me=()=>g.p[0],myTurn=()=>g.phase==='play'&&g.turn===0,claiming=()=>g.phase==='react'&&M.responses(g,0).length>0;
const teach=()=>!pilot&&(once||prefs.coach);
const scoreText=n=>n.toLocaleString('en-US'),signed=n=>(n>0?'+':'')+scoreText(n);
const label=x=>M.tileName(x);
const current=()=>M.rules[g.mode];
const button=(a,s,c='',extra='')=>'<button type="button" data-do="'+a+'" class="'+c+'" '+extra+'>'+s+'</button>';
const circleBtn=(a,ic,title,c='')=>button(a,icon(ic),'round '+c,'title="'+title+'" aria-label="'+title+'"');
const toggle=on=>'<span class="switch '+(on?'on':'')+'"></span>';
const tiny=(t,c='')=>tile(t,'tiny '+c);
const shownHand=(h,c='')=>'<span class="miniHand '+c+'">'+h.map(t=>tiny(t)).join('')+'</span>';
const tags=p=>p.m.map(x=>shownHand(x.tiles,'meld')).join('');
const miniTitle=(s,ic='')=>'<div class="subt">'+(ic?icon(ic):'')+s+'</div>';
function persist(){if(online||suspended)return;try{localStorage.setItem(key,JSON.stringify({g,prefs,undo,stats}))}catch{}}
function flash(s){
  $('notice').innerHTML=s;$('notice').classList.add('show');clearTimeout(flashTimer);
  flashTimer=setTimeout(()=>$('notice').classList.remove('show'),2200);
}
$('symbols').innerHTML=Art.defs();
document.querySelector('.air').innerHTML=M.range(24).map(i=>'<i style="left:'+(i%2?97-(i*7%19):2+i*7%19)+'%;top:'+(i*37%85+8)+'%;animation-delay:-'+(i*2.4%7)+'s"></i>').join('');
function header(){
  const bars='<i class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i>';
  const track=button('music',bars+'<span class="trackTitle">'+(prefs.musicStyle===4?'我的创作':trackNames[prefs.musicStyle])+'</span>','round discBtn'+(prefs.sound&&!prefs.musicPaused&&prefs.musicVolume?' live':''),'aria-label="背景音乐" title="背景音乐"');
  $('header').innerHTML='<div class="brand">'+tile(18,'mark')+'<b><span>随时随地</span>胡</b></div><span class="divider"></span>'+
    button('variant',icon('cards')+current().title+icon('down','chev'),'selector')+
    button('difficulty',icon('levels')+'<span>AI 对手 · '+levels[prefs.level]+'</span>'+icon('down','chev'),'selector ai')+
    '<div class="spacer"></div>'+circleBtn('skins','skin','更换外观','dress')+track+circleBtn('friends','friends','邀请好友','invite')+circleBtn('audio',prefs.sound?'volume':'muted',prefs.sound?'关闭声音':'开启声音','sound')+
    circleBtn('rules','book','玩法说明')+circleBtn('settings','gears','设置')+
    button('new',icon('shuffle')+'新牌局','new gold');
}
function profile(i){
  const p=g.p[i],w=M.east(g,i),active=g.phase!=='over'&&g.turn===i&&!p.win&&(g.phase==='play'||g.phase==='continue');
  let detail=p.win?'已胡':p.riichi?'立直':p.lack>=0?'缺'+M.suits[p.lack]:p.flowers.length?'花 × '+p.flowers.length:'';
  return '<div class="profile seat'+i+(active?' active':'')+'"><button class="avatar a'+(online?(i+online.seat)%4:i)+'" data-do="'+(i&&!online?'rivalSeat:'+i:'character:'+i)+'" aria-label="'+(i&&!online?'更换对手':'更换头像')+' · '+names[i]+'"></button><div class="person"><div class="pname"><em class="wind '+(w?'':'dealer')+'">'+M.winds[w]+'</em>'+names[i]+'</div><div class="points"><i></i>'+scoreText(p.score)+'</div>'+tableAI.badge(i)+'</div>'+(detail?'<span class="state">'+detail+'</span>':'')+'</div>';
}
function hub(){
  const n=g.wall.length;
  let winds=M.range(4).map(i=>'<span class="w w'+i+(g.turn===i&&g.phase!=='over'?' lit':'')+'">'+M.winds[M.east(g,i)]+'</span>').join('');
  const progress=Math.min(1,n/({cn:83,hk:91,tw:63,jp:69,sc:56,gd:83}[g.mode]||83));
  const gauge='<svg class="gauge" aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46.7" pathLength="100" stroke-dasharray="'+(100*progress)+' 100"/></svg>';
  return button('log',Art.trim()+gauge+'<div class="dial">'+winds+'<b>'+M.title(g)+'</b><span class="ruleline"></span><span class="wall">余 <strong>'+n+'</strong> 张</span></div>','hub','aria-label="查看牌局记录，'+M.title(g)+'，余'+n+'张" title="牌局记录"');
}
function backRow(i){
  const p=g.p[i],reveal=p.win||g.phase==='over';
  let size=(M.goal(g)===5?0.81:1);
  return '<div class="remote row'+i+'" style="--scale:'+size+'">'+
    p.h.map((t,j)=>tile(reveal?t:-1,j===p.h.length-1&&g.phase==='play'&&i===g.turn&&!g.fromCall?'extra':'')).join('')+
    p.m.map(m=>'<span class="openSet">'+m.tiles.map((x,j)=>tile(m.kind==='暗杠'&&(j===0||j===3)?-1:x)).join('')+'</span>').join('')+'</div>';
}
function river(i){
  const p=g.p[i];
  const total=p.river.length;
  let cols=total>24?9:total>18?8:6;
  let k=total>24?.51:total>18?.65:total>12?.70:1;
  return '<div class="river side'+i+'" style="--factor:'+k+';--cols:'+cols+'">'+p.river.map((t,j)=>{
    let last=g.last?.i===i&&j===total-1&&!g.last.rob;
    return tile(t,(last?'latest ':'')+(chosen>=0&&t===me().h[chosen]?'match ':'')+(j===p.riichiAt?'stick ':'')+(prefs.river?'straight':''))}).join('')+'</div>';
}
function board(){
  $('board').innerHTML='<div class="tableLine" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+hub()+M.range(4).map(i=>profile(i)+river(i)+(i?backRow(i):'')).join('')+
    (g.mode==='jp'?button('info','<small>宝牌指示</small>'+shownHand(M.indicators(g))+'<small>'+g.honba+' 本场 · '+g.pot/1000+' 供托</small>','indicators'):current().flowers?button('info','花牌 · '+me().flowers.length+' '+shownHand(me().flowers),'indicators'):'');
}
function footer(){
  $('footer').innerHTML=button('coach',icon('cap')+'教学模式'+toggle(prefs.coach),'coachBtn'+(prefs.coach?' enabled':''),'role="switch" aria-checked="'+!!prefs.coach+'"')+
    (prefs.coach?button('coachLevel',['','轻提示','详细讲解'][prefs.coach]+icon('down','chev'),'coachLevel'):'')+
    '<div class="instruction">'+icon('mouse')+(prefs.single?'点击手牌打出':'单击选牌，再点一次打出')+'</div>'+
    '<span class="spacer"></span>'+button('past',icon('history')+'<span>AI 复盘</span>','footAction record','aria-label="AI 复盘"')+
    button('undo',icon('undo')+'悔牌','footAction','title="撤回上一次操作" '+(undo.length?'':'disabled'))+
    button('auto',icon('robot')+(pilot?'取消托管':'托管'),'footAction auto'+(pilot?' enabled':''),g.phase==='over'?'disabled':'');
}
function resetInput(){chosen=-1;selected=[];declaring=false;once=false}
function mark(){undo.push(clone({...g,study:undefined,studyCount:g.study?.steps.length||0}));if(undo.length>8)undo.shift()}
function countGame(){
  if(online||g.sample||g.counted||g.phase!=='over')return;
  g.counted=true;let x=stats[g.mode]??={games:0,wins:0,delta:0};
  x.games++;x.wins+=Number(!!me().win);x.delta+=me().score-g.start[0];
}
function step(fn,remember=true){
  if(remember)mark();
  const before=snapEvent();
  fn();resetInput();
  render();afterMove(before);
}
function run(){
  clearTimeout(timer);
  if(online||menu||g.phase==='over')return;
  let go=tableAI.waiting()||pilot||g.phase==='continue'||g.phase==='play'&&g.turn!==0||g.phase==='react'&&!claiming();
  if(!go)return;
  let wait=g.phase==='continue'?1650:g.phase==='react'?285:545;
  if(me().win)wait*=.48;
  timer=setTimeout(()=>{if(!menu)tableAI.automatic()},tableAI.waiting()?12:wait*[1.7,1,.4][prefs.speed]);
}
function render(){
  clearTimeout(timer);tableAI.cancel();tableAI.namesForTable();applyLook();
  soundEngine.setStage(Soundscape.tension(M,g));
  soundEngine.config(prefs);
  document.body.classList.toggle('tall',M.goal(g)===5);
  if(g.phase==='over'){countGame();fileStudy();pilot=false}
  $('room').classList.toggle('nofx',!prefs.fx);
  header();board();footer();controls();persist();
  document.querySelector('.lessonTag')?.remove();
  if(online)$('room').insertAdjacentHTML('beforeend',button('friends','好友房 · '+online.humans.filter(Boolean).length+'/4','lessonTag'));
  if(g.sample)$('room').insertAdjacentHTML('beforeend',button('lesson','教学关卡 · 返回实战','lessonTag'));
  if(g.phase==='over'&&!review&&!menu)return open('result');
  run();
}
const prettyN=n=>n===0?'听牌':n<0?'已成牌':(M.nums[n-1]||n)+'向听';
function optionButton(o,j,kind,good){
  let tag=o.kind==='胡'&&g.mode==='jp'?'荣和':o.kind;
  let detail=o.kind==='吃'?shownHand(M.sort(o.use.concat(o.t))):o.kind.includes('杠')?tiny(o.t):'';
  return button(kind+':'+j,tag+detail,'move '+(o.score?'hot':good?'gold':''));
}
function reason(r){return plainHint(M,r.h,r,me().lack)}
function helpful(opts){
  const o=M.decideCall(g,0,opts,2);
  if(o?.score)return [o,'可以胡牌，直接选择'+(g.mode==='jp'?'荣和':'胡')];
  if(!o)return [null,g.mode==='jp'?'建议过，先保持不吃不碰，方便立直':'建议过，先保留手里的组合'];
  return [o,'建议'+o.kind+label(o.t)+(o.kind==='杠'?'，杠后补摸一张':'，能直接凑成一组')];
}
const callTip=(text,act='hintDetail')=>button(act,icon('bulb')+'<span>'+text+'</span>'+icon('zoom'),'insight');
const ribbon=text=>'<div class="ribbon"><i></i>'+text+'<i></i></div>';
function controls(){
  let status='',actions='',tip='',h=me().h,legal=M.allowed(g,0),focus=[],riichi=[],busy=false,manual=false;
  const detail=once||prefs.coach===2;
  if(tableAI.waiting())status='其他座位正在选择…';
  else if(online?.pending)status='等待其他玩家选择';
  else if(g.phase==='over')actions=button('result','查看结算','move gold')+button('next',g.sample?'返回实战':'下一局','move');
  else if(pilot){status='AI 托管中';actions=button('auto','接管牌局','move gold')}
  else if(g.phase==='swap'){
    manual=true;
    status='请选择三张同花色的牌';
    actions=button('pickSwap','推荐选择','move')+button('swap','换三张 '+selected.length+'/3','move gold',selected.length===3?'':'disabled');
    if(teach())tip=callTip('建议换出'+M.swapAdvice(me()).map(label).join('、')+'，减少手里的花色');
  }else if(g.phase==='lack'){
    manual=true;status='请选择定缺花色';
    const recommend=M.chooseSuit(me());
    actions=M.range(3).map(i=>button('lack:'+i,'缺'+M.suits[i]+' · '+h.filter(x=>M.suit(x)===i).length+'张','move '+(teach()&&i===recommend?'gold':''))).join('');
    if(teach())tip=callTip('建议缺'+M.suits[recommend]+'，这一门牌少，容易打完');
  }else if(claiming()){
    manual=true;let opts=M.responses(g,0),[o,txt]=teach()?helpful(opts):[];
    status=names[g.last.i]+(g.last.rob?'补杠':'打出')+tiny(g.last.t);
    actions=opts.map((x,j)=>optionButton(x,j,'claim',x===o)).join('')+button('pass','过','move '+(teach()&&!o?'gold':''));
    if(teach())tip=callTip(txt);
  }else if(g.phase==='continue'||me().win){
    let w=g.wins.at(-1);status=names[w.i]+w.label+' · '+label(w.t)+'　血战继续';
  }else if(myTurn()){
    manual=true;
    let opts=M.selfActions(g);riichi=M.ready(g,0);
    if(declaring){
      legal=riichi;status='选择一张高亮的牌，打出后立直';actions=button('riichi','取消立直','move');
    }else{
      actions=opts.map((x,j)=>optionButton(x,j,'self',false)).join('');
      if(riichi.length)actions+=button('riichi','立直','move hot');
      if(chosen>=0)actions+=button('confirm','打出'+label(h[chosen]),'move gold');
      else status=opts.some(x=>x.score)?'可以自摸':me().riichi?'已立直，请打出摸到的牌':me().lack>=0&&h.some(t=>M.suit(t)===me().lack)?'请先打完'+M.suits[me().lack]+'子':'轮到你出牌';
    }
    if(teach()){
      let rows=M.analyze(g,0,true,chosen>=0).filter(x=>legal.includes(x.t));
      const r=rows[0],test=chosen<0?null:rows.find(x=>x.t===h[chosen]);
      if(opts[0]?.score)tip=callTip('已经可以自摸，点击自摸即可胡牌');
      else if(r){
        focus=[r.t];
        const why=test&&test.t!==r.t?'你选了'+label(test.t)+'，建议打'+label(r.t)+'。点开看区别':'建议打'+label(r.t)+(detail?'，'+reason(r):'');
        tip=callTip(why);
      }
    }
  }else{
    busy=true;
    if(g.phase==='react')status=names[g.last.i]+(g.last.rob?'补杠':'打出')+label(g.last.t);
    else status=names[g.turn]+(online?.humans[g.turn]?'正在选牌':g.fromCall?'已'+g.p[g.turn].m.at(-1).kind+'牌':'正在思考')+'…';
  }
  $('prompt').innerHTML=(tip?'<div class="tipline">'+tip+'</div>':'')+'<div class="actionline">'+(status?ribbon(status):'')+actions+'</div>';
  let ts=me().m.map(x=>'<span class="openSet">'+x.tiles.map(t=>tile(t)).join('')+'</span>').join('');
  let swapSuit=M.suit(h[selected[0]]);
  let rendered=h.map((t,j)=>{
    let extra=myTurn()&&!g.fromCall&&j===h.length-1;
    let can=!pilot&&(myTurn()&&legal.includes(t)&&(!me().riichi||extra)||g.phase==='swap');
    let picked=chosen===j||selected.includes(j);
    let rec=focus.includes(t)&&(!me().riichi||extra)&&h.lastIndexOf(t)===j;
    let cls=(extra?'extra ':'')+(rec?'suggest ':'')+(picked?'picked ':'')+(manual&&!can&&myTurn()||g.phase==='swap'&&selected.length&&M.suit(t)!==swapSuit?'dim ':'')+(declaring&&can?'valid ':'');
    let attrs='role="button" data-do="tile:'+j+'" tabindex="0" aria-label="'+label(t)+(extra?'，刚摸到':'')+'" aria-pressed="'+picked+'"'+(prefs.numbers&&t<27?' data-number="'+(t%9+1)+'"':'');
    return tile(t,cls,attrs);
  }).join('');
  $('rack').innerHTML='<div class="hand" style="--shrink:'+Math.min(1,(M.goal(g)*3+2.35)/(h.length+M.sets(me()).length*.83+me().m.length*.2+.35))+'">'+rendered+ts+'</div>'+
    button(teach()?'hintDetail':'hint',icon('bulb')+'<span>'+(teach()?'讲解':'提示')+'</span>','hintBtn',(!manual||pilot)?'disabled':'');
}



const specifics={
  cn:'136 张，无花牌。可吃、碰、杠，支持七对和十三幺。零番也能胡。自摸、杠上开花、抢杠、碰碰胡各 1 番，七对、混一色各 2 番，清一色 3 番，十三幺和字一色 5 番。',
  sc:'108 张，只有万、筒、条。各选三张同花色牌，随机决定统一交换方向。定缺后有缺门牌必须先打，不能碰杠这一门。可碰杠，不可吃。允许一炮多响，胡牌者退出本局，其余玩家继续，直到三家胡牌或牌墙摸完。大对子、根、金钩钓、自摸、杠上花、抢杠胡和海底各 1 番，七对和清一色各 2 番。四张相同可作两对。本桌流局不查大叫、不退税。',
  hk:'144 张，花牌自动亮出并补牌。三番起胡。无花、正花、门清、自摸、平胡、三元刻、圈风刻、门风刻、海底、杠上开花、抢杠各 1 番。一台花 2 番，碰碰胡、混一色 3 番，七对 4 番，小三元 5 番，清一色 7 番，大三元 8 番，四喜、十三幺、字一色 10 番。平胡要求四组顺子且将牌不计番。',
  jp:'136 张，留 14 张王牌，不用赤宝牌。须至少一役。门清听牌且余牌不少于 4 张，可支付 1,000 点立直。立直后自动限制为摸切，可自摸或在听牌不变时暗杠。宝牌加番，不能单独成役。自己曾打出任一张和牌张会振听，只能自摸。放过和牌张会暂时振听，立直后持续到本局结束。支持多家荣和，供托归顺位最近者。每本场荣和加 300，自摸每家加 100。流局听牌与未听牌双方合计交换 3,000 点。\n\n常用役包括立直、一发、门前清自摸和、断幺九、役牌、平和、一杯口、七对子、对对和、三色同顺、一气通贯、混一色、清一色。支持国士无双、四暗刻、大三元、九莲宝灯等役满。按符番算分，役满封顶。此桌采用休闲规则，不设途中流局、流局满贯、包牌与多倍役满。',
  gd:'136 张，采用无鬼牌、不买马的自摸玩法。不能吃，可以碰杠。通常须自摸，也可以抢补杠。七对、十三幺均可胡。自摸、杠上开花、抢杠、碰碰胡各 1 番，混一色、七对各 2 番，清一色 3 番，十三幺、字一色 5 番。',
  tw:'144 张，留 16 张底牌。花牌自动补摸，每家 16 张，胡牌时凑成五组顺子、刻子或杠及一对将。零台可胡。每家底分 30，每台再加 10。庄家胡牌、正花、门清、自摸、圈风刻、门风刻、三元刻各 1 台，门清自摸合计 3 台。一台花、无花无字的平胡 2 台，碰碰胡、混一色 4 台，清一色 8 台。'
};
function helpText(){
  return '<div class="paper"><b>'+current().title+' · '+current().tag+'</b><p>'+specifics[g.mode].replaceAll('\n','<br>')+'</p></div>'+
  miniTitle('怎样胡牌','cards')+'<p>通常要凑齐'+(M.goal(g)===5?'五':'四')+'组面子和一对将。每次摸一张、打一张。只差最后一张就能胡牌，称为听牌。</p>'+
  '<div class="examples">'+[[1,2,3],[13,13,13],[31,31]].map((h,j)=>'<div>'+shownHand(h)+'<small>'+['顺子 · 同花色连号','刻子 · 三张相同','将牌 · 一对'][j]+'</small></div>').join('')+'</div>'+
  miniTitle('如何操作','hand')+'<p>点击一张手牌选中，再点一次打出。最右边分开的是刚摸到的牌。有人出牌时，胡优先于碰、杠，最后才是吃。只能吃上家的牌。选择「过」会放弃本次机会。杠牌后自动补摸一张。</p>'+
  miniTitle('本桌结算','star')+'<p>'+(g.mode==='jp'?'立直棒在下一次和牌时领取。':(g.mode==='tw'?'':('每家支付 2 的番数次方，最多按 '+(g.mode==='hk'?10:5)+' 番计算。'))+'自摸时其余在局玩家各付一份，点炮或抢杠时由出牌者付一份。'+(['gd','sc'].includes(g.mode)?'明杠由出牌者付 2 分，暗杠每家付 2 分，补杠每家付 1 分。':''))+'「下一局」延续积分，「新牌局」重置积分。所有积分仅用于游戏。</p>'+
  miniTitle('随时学习','cap')+'<p>点「提示」仅看这一次的建议。开启教学后，每次轮到你都会有提示。进张数按手牌和桌面的明牌估计，包括可能在对家手中的牌。实战洗牌后固定牌序，切换教学和难度不会改变牌序。</p>';
}
function explain(){
  if(g.phase==='swap')return '<p>三张牌要来自同一花色。优先换掉张数少、彼此相隔较远的牌，留下连号和对子。</p>'+shownHand(M.swapAdvice(me()))+button('pickSwap','选中推荐牌','move gold');
  if(g.phase==='lack')return '<p>建议定缺'+M.suits[M.chooseSuit(me())]+'子。定缺的花色越少，打完它所需的轮数通常也越少。之后再摸到这一门牌时，必须先把它打掉。</p>';
  if(claiming()){
    const [act,s]=helpful(M.responses(g,0));
    const view=act?.use?'<div class="demoHand"><div><small>自己手里</small>'+shownHand(act.use)+'</div>＋<div><small>别人打出</small>'+tiny(act.t)+'</div>＝<div><small>凑成一组</small>'+shownHand(M.sort(act.use.concat(act.t)))+'</div></div>':'';
    return '<p>'+s+'。</p>'+view+'<p>'+(act?.score?'现在的手牌符合本桌胡牌条件。':act?'吃、碰会把一组牌亮在桌面上，下一步要从余下的手牌中选一张打出。':'点「过」就留住现在的牌，等下一次摸牌。')+'</p>'+button('doBest','按建议操作','move gold');
  }
  if(!myTurn())return '<p>等轮到你出牌时再看建议。</p>';
  let win=M.selfActions(g).find(o=>o.score);
  if(win)return '<p>摸到'+label(win.t)+'，现在可以自摸。</p>'+button('doBest','自摸','move gold');
  let rows=M.analyze(g,0,true,true).filter(x=>!declaring||M.ready(g,0).includes(x.t)),r=rows[0];
  if(!r)return '';

  let caveat='';
  if(r.n===0){
    let options=r.outs.map(o=>o.t);
    if(g.mode==='jp'&&options.some(x=>me().hist.includes(x)||x===r.t))caveat='你打过自己等的牌，这时不能胡别人打出的牌，只能自己摸到。';
    else if(g.mode==='jp'&&M.ready(g,0).includes(r.t))caveat='可以先点立直再出牌，这样就满足了日麻至少要有一个役的要求。';
    else if(g.mode==='hk')caveat='牌型完整后还需满三番。可以留意无花、门清和自摸。';
    else if(g.mode==='gd')caveat='推倒胡通常需要自己摸到所等的牌。';
  }
  return coachBody(rows,caveat);
}
function result(){
  let title=g.drawn?'本局流局':me().win?'你胡牌了':names[g.wins[0].i]+g.wins[0].label;
  return [title,'<div class="summary">'+M.range(4).map(i=>'<div class="rank"><div class="avatar a'+i+'"></div><b>'+names[i]+'</b><span>'+scoreText(g.p[i].score)+'</span><strong class="'+(g.p[i].score>=g.start[i]?'plus':'loss')+'">'+signed(g.p[i].score-g.start[i])+'</strong></div>').join('')+'</div>'+
    g.wins.map(w=>'<div class="paper"><b>'+names[w.i]+' · '+w.label+(w.self?'':' · '+names[w.from]+(w.label==='抢杠胡'?'补杠':'点炮'))+'　'+(w.yakuman?'役满':w.fan+w.unit+(w.fu?' '+w.fu+'符':''))+'</b><div class="reveal">'+tags(g.p[w.i])+shownHand(w.self?g.p[w.i].h.slice(0,-1):g.p[w.i].h)+tiny(w.t,'winning')+'</div><small>'+(w.tags.map(([s,v])=>s+' '+v).join('　')||'基本胡牌')+'</small></div>').join('')+
    (g.drawn?'<p>可摸的牌已用完。'+(g.mode==='jp'?'听牌者为'+(g.tenpai.map(i=>names[i]).join('、')||'零人')+'。':'')+'</p>':'')+
    '<div class="choices">'+button('back','查看牌桌','move')+(g.study?.steps.length?button('currentReview','AI 复盘','move'):'')+button('next',g.sample?'返回实战':'下一局','move gold')+'</div>'];
}
function seg(key,opts,value){return '<div class="seg">'+opts.map((x,i)=>button(key+':'+i,x,i===value?'selected':'')).join('')+'</div>'}
function line(s,widget){return '<div class="line"><span>'+s+'</span>'+widget+'</div>'}
function field(k,text){return line(text,button('toggle:'+k,toggle(prefs[k]),'','aria-label="'+text+'" role="switch" aria-checked="'+!!prefs[k]+'"'))}
function showDialog(title,body,cls=''){
  D.innerHTML='<div class="modalTop"><h2 id="modalTitle">'+title+'</h2>'+circleBtn('back','close','关闭')+'</div><div class="content">'+body+'</div>';D.className=cls;
  if(!D.open){tableAI.cancel();D.showModal()}
}
function open(which){
  clearTimeout(timer);menu=which;
  if(which==='friends'||online&&which==='difficulty')return friendsDialog();
  let title='',body='',wide=false;
  if(['variant','new'].includes(which)){
    if(online)return open('friends');
    title=which==='new'?'新牌局':'切换玩法';
    modalPlan={mode:g.mode,level:prefs.level};return picker(title);
  }else if(which==='difficulty'){return tableAI.panel(1,true)
  }else if(which==='rules'){title='玩法说明';body=helpText()}
  else if(which==='log'){
    title='牌局记录';let x=stats[g.mode];wide=true;
    body=historyTabs(0)+(g.study?.steps.length?button('currentReview','逐手复盘','tinyControl entry'):'')+'<div class="paper"><b>'+current().title+' · '+M.title(g)+' · 余 '+g.wall.length+' 张</b><p>'+(g.sample?'教学练习':online?'好友房间':'本机战绩　'+(x?.games||0)+' 局　胡牌 '+(x?.wins||0)+' 局　累计 '+signed(x?.delta||0)+' 分')+'</p></div>'+
      miniTitle('最近操作在前')+'<div class="logs">'+g.logs.map(x=>'<div>'+x+'</div>').join('')+'</div>';
  }else if(which==='info'){
    title=g.mode==='jp'?'宝牌指示牌':'花牌';
    body=g.mode==='jp'?M.indicators(g).map(t=>line('指示牌 '+label(t)+'　宝牌 '+label(M.dora(t)),shownHand([t,M.dora(t)]))).join('')+'<p>宝牌为指示牌的下一张。同花色九之后回到一，风牌按东南西北循环，三元牌按白、发、中循环。立直和牌后再结算里宝牌。</p>':g.p.map((p,i)=>line(names[i],shownHand(p.flowers)||'无')).join('');
  }else if(which==='settings'){
    return showStudio();
  }else if(which==='coachLevel'){
    title='教学模式';body=seg('guide',['关闭','轻提示','详细讲解'],prefs.coach)+'<p>轻提示会标出推荐牌。详细讲解还会说明原因，并列出听牌或进张。点击牌桌右侧「讲解」，可以比较出牌方案，也可以让助手代打这一步。</p><p>只有教学关卡采用预设起手牌。练习时会暂存当前对局。</p>'+button('lesson',g.sample?'返回实战':'进入教学关卡','move gold');
  }else if(which==='hintDetail'){title='出牌讲解';body=explain()}
  else if(which==='result'){[title,body]=result()}
  else if(which==='lesson'){
    title='教学关卡 · 两面听';body='<p>这一关练习从手牌中找出孤张，保留能从两端进张的相邻牌。你将从第五巡开始练习，当前实战会暂时保留。</p>'+button('train','开始练习','move gold');
  }
  showDialog(title,body,wide?'wide':'');
}
function picker(title){
  let entries=Object.entries(M.rules).map(([k,r],i)=>button('mode:'+k,'<span class="rowTitle">'+tiny([31,4,32,33,13,18][i])+'<b>'+r.title+'</b><small>'+r.tag+'</small></span><span>'+r.desc+'</span>','mode '+(modalPlan.mode===k?'selected':''))).join('');
  showDialog(title,'<div class="grid">'+entries+'</div>'+line('AI 难度',levelPicker('strength',modalPlan.level))+
    '<p class="fine">开始新局将替换当前对局，重新洗牌并重置本桌积分。</p><div class="choices">'+button('lesson',g.sample?'返回实战':'教学关卡','move')+button('start','开始对局','move gold')+'</div>','wide');
}
function closeMenu(){header();tableAI.cancel();soundEngine.auditionStage(null);if(menu==='result'||menu==='review'&&g.phase==='over')review=true;menu='';D.close();run()}
function begin(mode,again=false,sample=false){
  closeMenu();pilot=false;review=false;resetInput();
  if(!sample)suspended=null;
  g=M.make(mode,again?g:null,sample);undo=[];render();sound('deal');animateDeal();
}
function bestAction(){
  let row=myTurn()?M.analyze(g,0).find(x=>!declaring||M.ready(g,0).includes(x.t)):null;
  if(claiming()){
    const o=M.responses(g,0);let x=M.decideCall(g,0,o,2);perform(x?'claim':'pass',o.indexOf(x));
  }else if(myTurn()){
    if(M.selfActions(g)[0]?.score)perform('self',0);
    else if(row)perform('discard',row.t,declaring);
  }
}
function perform(a,n,extra){
  if(online)return sendMove(a,n,extra);
  if(tableAI.queue(a,n,extra,delegateMove?2:teach()?1:0))return;
  const apply=fn=>step(()=>{rememberTurn(a,n,extra);fn()});
  if(a==='swap')apply(()=>M.exchange(g,n));
  if(a==='lack')apply(()=>M.lack(g,n));
  if(a==='claim'||a==='pass')apply(()=>M.resolve(g,a==='claim'?M.responses(g,0)[n]:null,prefs.level));
  if(a==='self')apply(()=>M.selfAct(g,M.selfActions(g)[n]));
  if(a==='discard')apply(()=>M.discard(g,n,extra));
}
function pick(j){
  let t=me().h[j];
  if(tableAI.waiting()||pilot||online?.pending||t===undefined)return;
  if(g.phase==='swap'){
    if(selected.includes(j))selected=selected.filter(x=>x!==j);
    else if(selected.length===3)return flash('已选三张，再点一次可取消选择');
    else if(selected.length&&M.suit(t)!==M.suit(me().h[selected[0]]))return flash('请选择同一花色的三张牌');
    else selected.push(j);
    sound();controls();return;
  }
  if(!myTurn())return;
  if(me().riichi&&j!==me().h.length-1)return flash('立直后只能打出刚摸到的牌');
  if(!M.allowed(g,0).includes(t))return flash(g.mode==='sc'?'请先打完定缺花色':'吃碰后不能立即换打这张牌');
  if(declaring&&!M.ready(g,0).includes(t))return flash('请打一张高亮的牌以保持听牌');
  if(chosen===j||prefs.single)return perform('discard',t,declaring);
  chosen=j;sound();board();controls();
}
function handle(cmd){
  interfaceSound(cmd);if(studioAction(cmd)||studyCommand(cmd))return;
  let [a,v]=cmd.split(':'),n=Number(v);
  if(a==='listen')return audition(n);
  if(tableAI.change(a,n))return;
  if(a==='settings')sectionIndex=0;
  if(['friends','variant','new','difficulty','settings','coachLevel','rules','info','log','result','hintDetail'].includes(a))return open(a);
  if(a==='back')return closeMenu();
  if(a==='mode'||a==='strength'){if(a==='mode')modalPlan.mode=v;else modalPlan.level=n-1;return picker($('modalTitle').textContent)}
  if(a==='start'){prefs.level=modalPlan.level;return begin(modalPlan.mode)}
  if(a==='level'){prefs.level=n;closeMenu();flash('AI 难度已切换为'+levels[n]);render();return}
  if(a==='speed'||a==='guide'||a==='toggle'){
    if(a==='toggle')prefs[v]=!prefs[v];else prefs[a==='guide'?'coach':'speed']=n;
    if(v==='autoFire')soundEngine.auditionStage(null);
    once=false;const scroll=D.scrollTop;syncMix();render();open(menu);D.scrollTop=scroll;
    if(v==='sound')sound('play');
    return;
  }
  if(a==='audio'){prefs.sound=!prefs.sound;syncMix();sound('play');flash(prefs.sound?'已开启声音':'已关闭声音');return render()}
  if(a==='coach'){prefs.coach=prefs.coach?0:2;once=false;flash(prefs.coach?'已开启详细讲解':'教学模式已关闭');return render()}
  if(a==='hint'){once=true;return controls()}
  if(a==='doBest'){closeMenu();delegateMove=true;try{return bestAction()}finally{delegateMove=false}}
  if(a==='lesson'||a==='train'){
    if(online)return open('friends');
    if(g.sample&&suspended){closeMenu();({g,undo,prefs}=suspended);suspended=null;resetInput();pilot=false;review=false;return render()}
    if(a==='lesson')return open('lesson');
    suspended={g,undo,prefs:clone(prefs)};prefs.coach=2;return begin('cn',false,true);
  }
  if(a==='next'&&g.sample)return handle('lesson');
  if(a==='next')return online?roomAction('next'):begin(g.mode,true);
  if(a==='auto'){
    if(online)return roomAction('bot');
    if(tableAI.waiting())return flash('请等本次选择完成');
    if(!pilot)mark();pilot=!pilot;resetInput();render();return;
  }
  if(a==='undo'&&undo.length){
    if(g.counted){let x=stats[g.mode];x.games--;x.wins-=Number(!!me().win);x.delta-=me().score-g.start[0]}
    const b=g.study;
    if(b?.done)notebook.remove(b.id);
    g=undo.pop();
    if(b&&g.studyCount!==undefined){
      const {id,mode,round,level,network,at}=b;
      g.study={id,mode,round,level,network,at,steps:b.steps.slice(0,g.studyCount)};
    }
    delete g.studyCount;resetInput();pilot=false;review=false;return render();
  }
  if(a==='tile')return pick(n);
  if(a==='confirm'&&chosen>=0)return pick(chosen);
  if(a==='riichi'){declaring=!declaring;chosen=-1;board();controls();return}
  if(a==='pickSwap'){
    if(menu)closeMenu();selected=[];
    for(let t of M.swapAdvice(me()))selected.push(me().h.findIndex((x,j)=>x===t&&!selected.includes(j)));
    return controls();
  }
  if(a==='swap')return perform('swap',selected.map(j=>me().h[j]));
  if(['claim','pass','self','lack'].includes(a))return perform(a,n);
  if(a.startsWith('room'))return roomAction(a.slice(4));
}
document.addEventListener('click',e=>{
  let b=e.target.closest('[data-do]');
  if(b&&!b.disabled){handle(b.dataset.do);return}
  if(e.target===D){let r=D.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){sound('uiBack');closeMenu()}}
  else if(!menu&&chosen>=0){sound('uiBack');chosen=-1;board();controls()}
});
D.addEventListener('cancel',e=>{e.preventDefault();sound('uiBack');closeMenu()});
function syncMix(){
  soundEngine.unlock(prefs);soundEngine.config(prefs);
  for(const backup of [suspended,roomBackup])if(backup)for(const k of ['sound','volume','musicVolume','fx','punch','material','clarity','uiVolume','hoverTone','autoFire','musicStyle','musicPaused','skin','scene','cast'])backup.prefs[k]=prefs[k];
}
document.addEventListener('input',e=>{
  if(['volume','musicVolume','uiVolume','clarity'].includes(e.target.id)){
    prefs[e.target.id]=+e.target.value;e.target.nextElementSibling.value=e.target.value+'%';syncMix();nowPlaying();persist();
  }
});
document.addEventListener('change',e=>{if(e.target.id==='byMode'){reviewFilter=e.target.value;studyPage(menu)}});
document.addEventListener('change',e=>{if(e.target.id==='volume'||e.target.id==='clarity')sound('play')});
document.addEventListener('keydown',e=>{
  if(menu)return;
  if(e.key==='Escape'){sound('uiBack');resetInput();board();controls()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-do^="tile:"]')){e.preventDefault();handle(e.target.dataset.do)}
  else if(e.key==='Enter'&&chosen>=0&&!e.target.closest('button'))pick(chosen);
  else if(e.key===' '&&claiming()&&!e.target.closest('button')){e.preventDefault();handle('pass')}
  else if(e.key.toLowerCase()==='h'&&(myTurn()||claiming()))handle('hint');
});

let roomBackup=null,networkTimer,connectionNotice='',plannedRoom=location.hash.slice(1),queuedMove=false,roomToken;
const invitation=()=>location.origin+location.pathname+'#'+online.id;
function friendsDialog(){
  if(location.protocol==='file:')return showDialog('好友对战','<p>这个文件可在断网时与 AI 对战。和朋友联机时，请在支持房间服务的网页版创建房间，再复制邀请链接。</p>');
  const n=online?.humans.filter(Boolean).length||0;
  let intro='<p>邀请有网页访问权限的朋友加入，同桌最多四人。空位由 AI 补齐。单机牌局会保留，离开房间后恢复。</p>';
  let body=online?'<div class="paper"><b>'+current().title+' · 已入座 '+n+'/4</b><p>'+online.humans.map((x,i)=>names[i]+(x?(online.bots[i]?'（托管）':''):'（AI）')).join('　')+'</p></div><label>好友邀请链接<input id="inviteLink" readonly value="'+invitation()+'"></label><p class="fine">仅将链接发给同桌朋友。请先授予朋友网页访问权限。连续 90 秒未操作会由 AI 接手，点击取消托管即可回来。房间 12 小时无活动后失效。</p><div class="choices">'+button('roomleave',online.seat?'退出房间':'解散房间','move')+button('roomcopy','复制邀请链接','move gold')+'</div>':
    intro+'<div class="paper"><b>'+(/^[a-f0-9]{32}$/.test(plannedRoom)?'你收到了牌局邀请':current().title+' · AI '+levels[prefs.level])+'</b><p>新房间重新洗牌，采用当前玩法和难度。联机时关闭悔牌功能。</p></div><div class="choices">'+(/^[a-f0-9]{32}$/.test(plannedRoom)?button('roomjoin','加入房间','move gold'):'')+button('roomcreate','创建房间','move gold')+'</div>';
  showDialog('好友对战',body+'<div id="connection" role="status"></div>');
  $('connection').textContent=connectionNotice;
}
function detach(){
  clearTimeout(networkTimer);closeMenu();if(roomBackup)({g,undo,prefs,suspended}=roomBackup);
  roomBackup=null;online=null;plannedRoom='';connectionNotice='';history.replaceState(null,'',location.pathname);
  pilot=false;review=false;resetInput();M.players.splice(0,4,'你','豆包','小雪','阿竹');render();
}
function sendMove(act,n,extra){if(!online.pending)contact('move',{act,n,extra,step:online.step,by:delegateMove?2:teach()?1:0})}
function roomAction(action){
  if(action==='copy'){
    const field=$('inviteLink');field.focus();field.select();
    navigator.clipboard?.writeText(field.value).then(()=>{$('connection').textContent='邀请链接已复制'}).catch(()=>{$('connection').textContent='链接已选中，请复制'});
    return;
  }
  if(action==='next'&&online.seat!==0){closeMenu();return flash('请等待房主开始下一局')}
  if(action==='leave'&&online.seat===0&&online.humans.filter(Boolean).length>1){
    showDialog('解散房间','<p>房间将关闭，所有朋友都会退出本桌。</p><div class="choices">'+button('friends','返回','move')+button('roomconfirm','解散房间','move gold')+'</div>');return;
  }
  if(action==='confirm')action='leave';
  contact(action);
}
async function contact(action,extra={}){
  if(roomPending){if(action!=='poll')queuedMove={action,extra};return}
  roomPending=true;clearTimeout(networkTimer);
  try{
    if(!roomToken){
      try{roomToken=localStorage.getItem('qrh-client')}catch{}
      roomToken??=crypto.randomUUID().replaceAll('-','');
      try{localStorage.setItem('qrh-client',roomToken)}catch{}
    }
    const body={action,token:roomToken,id:online?.id||plannedRoom,revision:online?.revision,mode:g.mode,level:prefs.level,...extra};
    const res=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8500)});
    if(!res.ok)throw Error('连接失败');
    let data=await res.json();
    if(data.error){
      if(online&&data.error.includes('过期')&&data.error.includes('房间')){detach();flash(data.error);return}
      throw Error(data.error);
    }
    if(data.left)return detach();
    connectionNotice='';
    if(data.same)return;
    let initial=!online,changed=initial||online.step!==data.step,round=initial||data.round!==online.round;
    const before=snapEvent();
    if(action==='move'&&!initial&&online.step===extra.step)rememberTurn(extra.act,extra.n,extra.extra,extra.by);
    if(!round&&g.study)data.game.study=g.study;
    if(initial){
      roomBackup={g,undo,prefs:clone(prefs),suspended};suspended=null;undo=[];
      history.replaceState(null,'','#'+data.id);
    }
    online=data;g=data.game;prefs.level=data.level;pilot=data.bots[0];
    const labels=prefs.cast.map(i=>castNames[i]);
    M.players.splice(0,4,...M.range(4).map(i=>i?labels[(i+data.seat)%4]:'你'));
    if(changed){resetInput();review=false;if(menu&&menu!=='friends')closeMenu()}
    if(initial||round){closeMenu();render();animateDeal();sound('deal');if(action==='create')open('friends')}
    else{
      render();if(menu==='friends'&&!$('inviteLink')?.matches(':focus'))friendsDialog();
      if(changed){
        afterMove(before);
      }
    }
  }catch(e){
    connectionNotice=/^[\u4e00-\u9fa5]/.test(e.message)?e.message:'无法连接房间，请检查网络后重试';
    if(action==='leave'){detach();flash('已返回单机，房间连接已断开');return}
    if($('connection'))$('connection').textContent=connectionNotice;
    else if(action!=='poll'||!$('notice').classList.contains('show'))flash(connectionNotice);
  }finally{
    roomPending=false;
    if(queuedMove){let q=queuedMove;queuedMove=false;contact(q.action,q.extra)}
    else if(online)networkTimer=setTimeout(()=>contact('poll'),connectionNotice?3500:document.hidden?3800:online.waiting.length||g.phase==='over'?1500:575);
  }
}
initSound();initStudio();tableAI.restore();
render();
if(location.protocol!=='file:'&&/^[a-f0-9]{32}$/.test(plannedRoom))open('friends');
else if(document.documentElement.hasAttribute('data-compose'))openComposer();
else animateDeal();
