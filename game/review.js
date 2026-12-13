'use strict';
const notebook=createStudy(MJ);
let practiceSwap=[],activeBook,focusIndex=0,guess=null,quiz=false,showRivers=false,reviewFilter='all',delegateMove=false;
const sources=['自己出牌','参考提示','AI 代打','AI 托管'];
function rememberTurn(act,n,declare,by){
  if(!g.study)g.study=notebook.newBook(g,prefs.level,!!online);
  const s=notebook.capture(g,act,n,declare,by??(delegateMove?2:teach()?1:0));
  if(s)g.study.steps.push(s);
}
function fileStudy(){
  if(!g.study?.steps.length||g.study.done||g.phase!=='over'||g.sample)return;
  notebook.finish(g,g.study);
}
function headline(book){
  const variant=M.rules[book.mode].title;
  const time=new Date(book.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return variant+' · '+book.round+(book.example?' · 教学示例':' · '+time);
}
function demoStudy(){
  const demo=M.make('cn',null,true),b=notebook.newBook(demo,1);
  b.example=true;b.steps=[notebook.capture(demo,'discard',6,false,0)];return b;
}
function tipFromHistory(){
  const s=notebook.summary(notebook.history(),g.mode);
  if(!s.focus||s.counts[s.focus]<2)return '';
  return '<div class="pastAdvice"><b>你的练习重点 · '+notebook.names[s.focus]+'</b><p>最近 '+s.games+' 局'+current().title+'，有 '+s.counts[s.focus]+' 次值得比较这种选择。'+notebook.tips[s.focus]+'</p></div>';
}
function historyTabs(which){
  return '<div class="seg studyTabs">'+button('log','本局记录',which===0?'selected':'')+button('past','过往牌局',which===1?'selected':'')+button('focus','练习建议',which===2?'selected':'')+'</div>';
}
function studyPage(tab='past'){
  clearTimeout(timer);menu=tab;
  const archive=notebook.history();
  const filtered=archive.filter(x=>reviewFilter==='all'||x.mode===reviewFilter);
  const s=notebook.summary(filtered);
  let body=historyTabs(tab==='past'?1:2);
  let options=['all',...Object.keys(M.rules)].map(k=>'<option value="'+k+'" '+(k===reviewFilter?'selected':'')+'>'+(k==='all'?'全部玩法':M.rules[k].title)+'</option>').join('');
  body+='<div class="studyFilter"><span>'+filtered.length+' 局记录</span><select aria-label="筛选玩法" id="byMode">'+options+'</select></div>';
  if(!notebook.available())body+='<p>浏览器未允许保存记录，本次只能查看当前页面的复盘。</p>';
  if(tab==='past'){
    if(g.study?.steps.length&&!g.study.done)body+='<section class="studyHero"><div><b>当前牌局</b><p>已记录 '+g.study.steps.length+' 次选择，可随时返回牌桌。</p></div>'+button('currentReview','回看本局','move')+'</section>';
    if(!filtered.length){
      body+='<div class="studyHero"><div><b>'+(archive.length?'这个玩法还没有牌局':'这里会保存你打完的牌局')+'</b><p>每局结束后，来这里回看当时的手牌，重新选择一张，再比较进张。</p></div>'+button('example','体验复盘','move gold')+'</div>';
    }
    body+=filtered.map(b=>{
      const count=b.steps.filter(notebook.own).length,flags=b.steps.filter(x=>notebook.own(x)&&x.topic).length;
      return button('showBook:'+archive.indexOf(b),'<span><b>'+headline(b)+'</b><small>'+(b.network?'好友房':'AI '+levels[b.level])+' · '+b.steps.length+' 次选择 · '+(count?flags+' 处可比较':'AI 示范')+'</small></span><span class="ending">'+b.result+' <strong class="'+(b.delta<0?'loss':'plus')+'">'+signed(b.delta)+'</strong></span>','bookRow')
    }).join('');
    body+='<p class="fine">最近 60 局保存在当前浏览器。只保存你当时能看到的牌。教学关卡单独练习，不计入历史。</p>';
  }else{
    if(!s.games)body+='<div class="paper"><b>先亲自打一局</b><p>AI 会比较你打出的牌和当时的其他选择。托管和代打的操作会留在牌谱里，不计入练习建议。</p>'+button('example','看一道示例题','move gold')+'</div>';
    else{
      body+='<div class="statStrip"><div><b>'+s.games+'</b>近期牌局</div><div><b>'+s.total+'</b>亲自选择</div><div><b>'+(s.choices?Math.round(s.efficiency/s.choices*100)+'%':'暂无')+'</b>保留最低向听</div></div>';
      if(s.ref){
        const {b,i}=s.ref;
        body+='<div class="studyHero"><div><b>下次先练 · '+notebook.names[s.focus]+'</b><p>'+notebook.tips[s.focus]+'</p><small>'+M.rules[b.mode].title+' · 第 '+b.steps[i].turn+' 巡</small></div>'+button('drill:'+archive.indexOf(b)+':'+i,'重练这手','move gold')+'</div>';
        for(let topic of s.topics){
          const hits=filtered.filter(b=>b.steps.some(notebook.own)).slice(0,10);
          const match=hits.find(b=>b.steps.some(x=>notebook.own(x)&&x.topic===topic));
          const idx=match.steps.findIndex(x=>notebook.own(x)&&x.topic===topic);
          body+=button('drill:'+archive.indexOf(match)+':'+idx,'<b>'+notebook.names[topic]+'</b><span class="studyBar"><i style="width:'+Math.round(s.counts[topic]*100/s.counts[s.focus])+'%"></i></span><span>'+s.counts[topic]+' 次</span>','studySkill');
        }
      }else body+='<div class="paper"><b>近期没有明显偏离牌效的选择</b><p>可以试着关闭提示，自己先数进张，再回来看 AI 的比较。</p></div>';
      body+='<p class="fine">最近最多 10 局有亲自操作的牌局，含 '+s.guided+' 次参考提示的选择。可比较的 '+s.choices+' 次出牌中，有 '+s.efficiency+' 次保留了最低向听数。主动防守或追求高番时，也可能选择其他打法。AI 代打和托管不计入统计。</p>';
    }
  }
  showDialog('AI 复盘',body,'wide analysis');D.scrollTop=0;
}
function showStudy(book,i,testing=false){
  if(!book?.steps.length)return studyPage();
  menu='review';clearTimeout(timer);activeBook=book;
  focusIndex=i??notebook.highlights(book)[0]??0;
  guess=null;practiceSwap=[];quiz=testing;showRivers=false;paintStudy();D.scrollTop=0;
}
function turnBadge(s){
  return s.act==='lack'?'定缺':s.act==='swap'?'换三张':'第 '+s.turn+' 巡';
}
function studyTiles(s,show){
  return '<div class="reHand '+(s.h.length>14?'long':'')+'">'+s.h.map((t,i)=>{
    if(s.act==='swap'){
      const picked=practiceSwap.includes(i);
      const can=(!practiceSwap.length||M.suit(t)===M.suit(s.h[practiceSwap[0]]))&&(picked||practiceSwap.length<3)&&s.h.filter(x=>M.suit(x)===M.suit(t)).length>=3;
      return button('swapTile:'+i,tile(t),'tryTile'+(picked?' chosen':''),'aria-label="换出'+label(t)+'" aria-pressed="'+picked+'" '+(can?'':'disabled'));
    }
    const can=s.rows?.some(r=>r[0]===t)&&(!s.riichi[0]||i===s.h.length-1);
    const cls=(s.drawn&&i===s.h.length-1?' just':'')+(guess===t?' chosen':show&&s.play===t?' played':'');
    return button('testTile:'+t,tile(t),'tryTile'+cls,'aria-label="尝试打'+label(t)+'" '+(can?'':'disabled'))
  }).join('')+'</div>';
}
function exposure(s){
  let a=s.melds[0].map(t=>shownHand(t)).join(' ');
  if(s.lack>=0)a+=' 缺'+M.suits[s.lack];
  if(s.dora.length)a+=' 宝牌指示 '+shownHand(s.dora);
  return a?'<div class="reMelds">'+a+'</div>':'';
}
function advisorRow(s,who,t,tag){
  const r=notebook.evaluate(s,t),good=r.outs.map(x=>'<span>'+tiny(x.t)+'<small>×'+x.copies+'</small></span>').join('');
  return '<div class="reOption '+tag+'"><div class="comparison"><small>'+who+'</small>'+tiny(t)+'<b>打'+label(t)+'</b><span>'+prettyN(r.n)+'</span><span>'+r.outs.length+' 种 · '+r.left+' 张</span></div><div class="outMini">'+(good||'没有可见余量')+'</div></div>';
}
function paintStudy(){
  let b=activeBook,s=b.steps[focusIndex],best=s.rows?.[0][0],isChoice=!!(s.rows||s.choices||s.act==='swap');
  const show=!quiz||guess!==null;
  const important=notebook.highlights(b).filter(k=>b.steps[k].topic);
  const nav='<div class="reNav">'+button('past',icon('history')+'过往牌局','tinyControl')+'<span>'+headline(b)+'</span></div>';
  let body=nav+'<div class="stepStrip">'+b.steps.map((x,i)=>button('turn:'+i,''+(i+1),'turnBtn '+(i===focusIndex?'selected ':'')+(important.includes(i)?'flag':''),'aria-label="第 '+(i+1)+' 次选择"')).join('')+'</div>';
  body+='<div class="studyInfo"><b>'+turnBadge(s)+' · '+(b.example?'教学示例':sources[s.by])+'</b><span>坐'+M.winds[s.wind]+' · 余 '+s.remain+' 张</span></div>';
  if(s.previous)body+='<div class="incoming">'+['你','下家','对家','上家'][s.previous[0]]+'打出 '+tiny(s.previous[1])+'</div>';
  body+='<div class="reTable">'+studyTiles(s,show)+exposure(s)+'</div>';
  body+='<div class="reNav"><span>'+(s.act==='swap'?'选三张同花色的牌 · '+practiceSwap.length+'/3':s.rows?'点选手牌，试试另一种打法':s.choices?'选择你会怎么做':'回看当时的决定')+'</span>'+button('rivers',(showRivers?'收起':'查看')+'当时牌河','tinyControl')+'</div>';
  if(showRivers)body+='<div class="shownRivers">'+s.rivers.map((r,i)=>'<div><small>'+['自己','下家','对家','上家'][i]+(s.riichi[i]?' · 立直':'')+'</small><div>'+r.map(x=>tiny(x)).join('')+(s.melds[i].length?'<br>副露 '+s.melds[i].map(x=>shownHand(x)).join(' '):'')+'</div></div>').join('')+'</div>';
  if(s.chance)body+='<div class="callButtons">'+button('takeWin','自摸','move gold')+'</div>';
  if(s.choices)body+='<div class="callButtons">'+s.choices.map((x,i)=>button('testCall:'+i,x,'tinyControl '+(x===guess?'selected':''))).join('')+'</div>';
  if(show){
    if(s.chance){
      body+='<div class="studyComment"><b>'+icon('cap')+(guess==='自摸'?'抓住了自摸机会':'这一巡可以自摸')+'</b><p>你摸到了'+label(s.h.at(-1))+'，已满足这桌的胡牌条件。原来打出了'+label(s.play)+'，错过了这次自摸。</p></div>';
    }else if(s.rows){
      const chosen=guess??s.play,c=notebook.evaluate(s,chosen),a=notebook.evaluate(s,best);
      let note='';
      if(a.n===0){
        if(s.mode==='jp')note=' 日麻还要检查役种和振听。';
        if(s.mode==='hk')note=' 港麻需满三番才能胡。';
        if(s.mode==='gd')note=' 这桌通常需要自摸。';
      }
      const title=s.chance?'可以自摸':guess!==null?(chosen===best?'和 AI 的选择一致':c.n===a.n&&c.left===a.left?'牌效相同':'再比较一下这两种打法'):s.topic?notebook.names[s.topic]:'这一手的取舍';
      body+='<div class="studyComment"><b>'+icon('cap')+title+'</b><p>'+notebook.compare(s,c,a)+note+'</p></div>';
      if(guess!==null&&guess!==s.play)body+=advisorRow(s,'这次选',guess,'trial');
      body+=advisorRow(s,s.declare?'原立直':'原出牌',s.play,'original');
      if(best!==s.play&&best!==guess)body+=advisorRow(s,'AI 建议',best,'optimal');
      if(guess!==null)body+='<p class="fine">原来打出'+label(s.play)+'，AI 建议打'+label(best)+'。重练不会改变原来的成绩。</p>';
      body+='<small class="note">按当时的可见余量估算，含可能在别人手里的牌。向听数越低，距离听牌越近。</small>';
    }else{
      const change=s.act==='swap'&&notebook.exchangeAdvice(s,practiceSwap);
      if(change)body+='<div class="studyComment"><b>这次'+change.title+'</b><p>'+change.note+'</p></div>';
      body+='<div class="studyComment"><b>'+icon('cap')+(guess?guess===s.best?'和 AI 的选择一致':'再看看 AI 的建议':'AI 讲解')+'</b><p>原选择为'+s.label+'。AI 建议'+s.best+'。</p><p>'+s.explain+'</p></div>';
    }
  }else body+='<div class="studyComment"><b>'+icon('cap')+'先自己选一次</b><p>'+(s.rows?'先考虑怎样保留最低的向听数，再比较有效牌余量。':'想好之后再看 AI 建议。')+'</p></div>';
  if(b.outcome?.length&&show)body+='<div class="reEnd">'+b.outcome.map(w=>['你','下家','对家','上家'][w.i]+w.tag+' · '+label(w.t)).join('　')+'　 本局 '+signed(b.delta)+' 分</div>';
  const index=important.find(i=>i>focusIndex)??important.find(i=>i!==focusIndex);
  body+='<div class="rePager">'+button('turn:'+(focusIndex-1),'上一步','tinyControl',focusIndex===0?'disabled':'')+
    (quiz&&!show?button('reveal','查看讲解','move gold'):isChoice?button('drillHere','重练这手','move gold'):'')+
    (index!==undefined?button('turn:'+index,'另一处重点','tinyControl'):'')+
    button('turn:'+(focusIndex+1),'下一步','tinyControl',focusIndex===b.steps.length-1?'disabled':'')+'</div>';
  showDialog('AI 复盘 · '+(focusIndex+1)+' / '+b.steps.length,body,'wide analysis');
  const strip=D.querySelector('.stepStrip'),at=strip.querySelector('.selected');
  strip.scrollLeft=at.offsetLeft-strip.offsetLeft-strip.clientWidth/2;
}
function studyCommand(cmd){
  let [a,v,k]=cmd.split(':'),n=Number(v);
  if(['past','focus'].includes(a)){studyPage(a);return true}
  if(a==='showBook'||a==='drill'){showStudy(notebook.history()[n],k===undefined?undefined:+k,a==='drill');return true}
  if(a==='currentReview'){showStudy(g.study);return true}
  if(a==='example'){showStudy(demoStudy(),0,true);return true}
  if(menu!=='review')return false;
  const s=activeBook.steps[focusIndex];
  if(a==='turn'){showStudy(activeBook,n);return true}
  if(a==='drillHere'){showStudy(activeBook,focusIndex,true);return true}
  if(a==='rivers'){showRivers=!showRivers;paintStudy();return true}
  if(a==='reveal'){quiz=false;paintStudy();return true}
  if(a==='swapTile'){
    if(practiceSwap.includes(n))practiceSwap=practiceSwap.filter(i=>i!==n);
    else practiceSwap.push(n);
    guess=notebook.exchangeAdvice(s,practiceSwap)?.title??null;
    sound(guess===s.best?'good':'tick');paintStudy();return true;
  }
  if(a==='takeWin'){guess='自摸';sound('good');paintStudy();return true}
  if(a==='testTile'||a==='testCall'){
    guess=a==='testTile'?n:s.choices[n];
    const matched=!s.chance&&guess===(s.rows?s.rows[0][0]:s.best);
    sound(matched?'good':'tick');paintStudy();
    if(matched)light(D.querySelector('.studyComment'),12,58);
    return true;
  }
  return false;
}
