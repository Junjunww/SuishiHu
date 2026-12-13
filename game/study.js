'use strict';
function createStudy(M){
  const storageKey='que-ri-he-notes-v1',limit=60;
  const names={miss:'胡牌机会',ready:'保留听牌',speed:'减少向听数',width:'保留进张',call:'吃碰选择',defense:'立直防守',lack:'选择定缺',swap:'换三张'};
  const tips={
    ready:'先找能直接听牌的舍牌。确定听什么，再检查这些牌还剩几张。',
    speed:'先保留完整面子和两面搭子。出牌前比较两种拆法，优先减少向听数。',
    width:'向听数相同时，先数一数两种打法各能接几张有效牌，再考虑牌值和安全度。',
    defense:'有人立直时，先查他的弃牌。对这位立直者，打他已经打过的牌更安全。',
    call:'吃碰前先想好下一张打什么。再确认副露后能否保留起胡条件。',
    miss:'先看能不能胡牌，再决定是否值得放弃当前机会去等更高的牌值。',
    lack:'比较三门牌的张数和连贯程度，优先考虑牌少、又很分散的花色。',
    swap:'挑三张同花色的牌换出，优先保留手里的对子和相邻牌。'
  };
  function newBook(g,level,network=false){
    return {id:Date.now().toString(36)+Math.random().toString(36).slice(2),mode:g.mode,round:M.title(g),level,network,at:Date.now(),steps:[]};
  }
  const own=s=>s.by===0||s.by===1;
  const name=M.tileName;
  function option(o){
    if(!o)return '过';
    if(o.kind==='吃')return '吃 '+M.sort(o.use.concat(o.t)).map(name).join('、');
    return o.kind+name(o.t);
  }
  function capture(g,action,n,declare,by=0){
    const p=g.p[0];
    const s={act:action,by,h:p.h.slice(),turn:p.hist.length+1,remain:g.wall.length,mode:g.mode,lack:p.lack,
      rivers:g.p.map(x=>x.river.slice()),melds:g.p.map(x=>x.m.map(y=>y.tiles.slice())),riichi:g.p.map(x=>!!x.riichi),
      wind:M.east(g,0),dora:g.mode==='jp'?M.indicators(g):[],call:!!g.fromCall};
    if(action==='discard'){
      const rows=M.analyze(g,0,true,true);
      const actual=rows.find(x=>x.t===n),best=rows[0];
      if(!actual)return null;
      s.rows=rows.map(x=>[x.t,x.n,x.left,x.risk]);s.play=n;s.seen=M.visible(g,0).join('');
      s.declare=!!declare;s.drawn=!g.fromCall;s.ready=M.ready(g,0);
      s.chance=M.selfActions(g).some(o=>!!o.score);
      if(s.chance)s.topic='miss';
      else if(actual.risk>best.risk&&s.riichi.slice(1).some(Boolean)&&actual.n>=best.n)s.topic='defense';
      else if(actual.risk>=best.risk){
        if(actual.n>best.n)s.topic=best.n===0?'ready':'speed';
        else if(actual.n===best.n&&best.left-actual.left>=3)s.topic='width';
      }
      s.value=(s.topic==='miss'?110:s.topic==='ready'?95:s.topic==='speed'?75:s.topic==='defense'?65:s.topic==='width'?45:0)+(s.topic==='width'?Math.min(22,best.left-actual.left):0);
      s.label=(declare?'立直 · ':'')+'打'+name(n);
    }else if(action==='claim'||action==='pass'){
      const opts=M.responses(g,0),sel=action==='claim'?opts[n]:null,best=M.decideCall(g,0,opts,2);
      s.previous=[g.last.i,g.last.t];s.choices=opts.map(option).concat('过');
      s.label=option(sel);s.best=option(best);
      if(s.label!==s.best)s.topic=best?.score?'miss':'call';
      s.explain=best?.score?'这张牌已满足本桌胡牌条件。放过后，要等下次允许胡牌的机会。':
        best?best.kind==='杠'?'手里已有三张同牌，明杠后可以补摸。':'这组牌可以直接组成面子。吃碰之后，先找最不影响现有搭子的舍牌。':
        g.mode==='jp'?'暂时不吃碰，先检查副露后有没有役。':g.mode==='hk'?'保留手牌的组合空间，同时确认是否能凑够三番。':'先保留目前的组合，观察下一次摸牌能否形成更好的搭子。';
    }else if(action==='self'){
      const opt=M.selfActions(g)[n];s.label=option(opt);s.best=s.label;
      s.explain=opt?.score?'此时已满足自摸条件。':'杠牌后会补摸一张。决定杠牌之前，还要考虑原来的顺子是否会被拆开。';
    }else if(action==='swap'){
      s.label='换出'+M.sort(n.slice()).map(name).join('、');s.best='换出'+M.sort(M.swapAdvice(p)).map(name).join('、');
      const preferred=M.swapAdvice(p)[0],which=M.suit(preferred),length=p.h.filter(t=>M.suit(t)===which).length;
      if(s.label!==s.best)s.topic='swap';
      s.explain='你有 '+length+' 张'+M.suits[which]+'子。换出其中三张，'+(length===3?'就能清空这一门。':'还剩 '+(length-3)+' 张。')+'收到新牌后，再比较各门的张数和搭子。';
    }else if(action==='lack'){
      s.label='缺'+M.suits[n];s.best='缺'+M.suits[M.chooseSuit(p)];s.choices=[...'万筒条'].map(x=>'缺'+x);
      if(s.label!==s.best)s.topic='lack';s.explain=[0,1,2].map(i=>M.suits[i]+'子 '+p.h.filter(t=>M.suit(t)===i).length+' 张').join('，')+'。'+tips.lack;
    }else return null;
    s.value??=s.topic==='miss'?110:s.topic?28:0;
    return s;
  }
  function evaluate(s,t){
    const row=s.rows.find(a=>a[0]===t);
    if(!row)return;
    const [,n,,risk]=row,h=M.minus(s.h.slice(),t),p={m:s.melds[0].map(tiles=>({tiles})),lack:s.lack,h};
    const {left,outs}=M.improvements({mode:s.mode},p,h,n,[...s.seen].map(Number));
    return {t,n,left,outs,risk};
  }
  function exchangeAdvice(s,selected){
    const three=selected.map(i=>s.h[i]);
    if(selected.length!==3||new Set(selected).size!==3||three.some(t=>t===undefined||M.suit(t)!==M.suit(three[0])))return null;
    const title='换出'+M.sort(three).map(name).join('、');
    const suit=M.suit(three[0]),rest=s.h.filter((_,i)=>!selected.includes(i));
    const left=rest.filter(t=>M.suit(t)===suit).length;
    const split=three.find(t=>rest.filter(x=>x===t).length===1&&s.h.filter(x=>x===t).length===2);
    const kept=rest.filter((t,i)=>!i||rest[i-1]!==t).find(t=>rest.filter(x=>x===t).length===2);
    const note=left?'换出后，原手牌还剩 '+left+' 张'+M.suits[suit]+'子。':'这三张换出后，手里的'+M.suits[suit]+'子就清空了。';
    return {title,note:note+(split!==undefined?'这会拆开一对'+name(split)+'，可以试试保留它。':kept!==undefined?'你保留了一对'+name(kept)+'，可以留作将牌。':'收到新牌后，再看哪一门适合定缺。')};
  }
  function compare(s,a,b){
    if(s.chance)return '这一巡已经可以自摸。继续打牌会放弃这次胡牌机会。';
    if(s.rows.length===1)return s.lack===M.suit(a.t)?'定缺后必须先打这一门，目前只有一种牌可以打。':'当时只有一种合法的舍牌，无需比较。';
    if(a.risk>b.risk&&s.riichi.slice(1).some(Boolean)){
      const safer=s.riichi.some((v,i)=>i&&v&&s.rivers[i].includes(b.t)&&!s.rivers[i].includes(a.t));
      return safer?name(b.t)+'在立直者的弃牌里，对这家是现物。先检查其他家的风险，再决定是否防守。':'按已出现的张数和立直者的弃牌估计，'+name(b.t)+'的放铳风险较低。';
    }
    if(a.risk<b.risk)return '你的选择更偏向防守。AI 推荐的打法更看重进张和速度，要结合当时的分数决定。';
    if(a.n>b.n){
      if(b.n===0){
        if(!b.outs.length)return '改打'+name(b.t)+'能让牌型听牌，但所等的牌都已出现。可以继续调整牌型。';
        const [x,y]=b.outs.map(o=>o.t);
        const two=b.outs.length===2&&x<27&&M.suit(x)===M.suit(y)&&y-x===3&&s.h.includes(x+1)&&s.h.includes(x+2)&&b.t!==x+1&&b.t!==x+2;
        return '改打'+name(b.t)+'就能听牌。'+(two?'保留'+name(x+1)+'和'+name(x+2)+'，两头都能接，':'')+'可以等'+b.outs.map(o=>name(o.t)).join('、')+'。';
      }
      return '改打'+name(b.t)+'，向听数可以减少 '+(a.n-b.n)+'。先保留能组成面子或将牌的组合。';
    }
    if(a.n===b.n&&a.left<b.left){
      const gained=b.outs.filter(o=>!a.outs.some(z=>z.t===o.t)).map(o=>name(o.t)).slice(0,4);
      return '两种打法的向听数相同。改打'+name(b.t)+'，有效牌的可见余量多 '+(b.left-a.left)+' 张。'+(gained.length?'能多接'+gained.join('、')+'。':'');
    }
    if(a.t!==b.t&&a.left===b.left)return '这两种打法的向听数和有效牌余量相同。可以按牌值、安全度和自己想做的牌型选择。';
    if(a.t!==b.t)return '你的打法保留了更多有效牌。AI 还会考虑对子、宝牌和安全度。';
    if(b.n===0)return b.left?'你保留了听牌机会。再看下方的等待牌，判断是继续等还是调整牌型。':'牌型已经听牌，但等待的牌都已出现，可以考虑改听。';
    const second=s.rows.find(x=>x[1]===b.n&&x[2]<b.left);
    return second?'你保留了更宽的进张。和打'+name(second[0])+'相比，向听数一样，有效牌余量多 '+(b.left-second[2])+' 张。':'你选择了 AI 推荐的舍牌。下一步观察哪些进张能把搭子补成面子。';
  }
  function summary(books,mode='all'){
    const recent=books.filter(b=>(mode==='all'||b.mode===mode)&&b.steps.some(own)).slice(0,10);
    const turns=recent.flatMap(b=>b.steps.map((s,i)=>({s,i,b}))).filter(x=>own(x.s));
    const opportunities=turns.filter(x=>x.s.topic);
    const counts={};for(const {s} of opportunities)counts[s.topic]=(counts[s.topic]||0)+1;
    const topics=Object.keys(counts).sort((x,y)=>counts[y]-counts[x]);
    const focus=topics[0],ref=opportunities.filter(x=>x.s.topic===focus).sort((a,b)=>b.s.value-a.s.value)[0];
    const choices=turns.filter(x=>x.s.rows?.length>1&&!x.s.chance);
    return {games:recent.length,total:turns.length,topics,counts,focus,ref,choices:choices.length,
      efficiency:choices.filter(({s})=>s.rows.find(r=>r[0]===s.play)[1]===s.rows[0][1]).length,
      guided:turns.filter(x=>x.s.by===1).length};
  }
  function highlights(b){
    const ids=b.steps.map((s,i)=>i),manual=ids.filter(i=>own(b.steps[i]));
    return (manual.length?manual:ids).sort((a,c)=>b.steps[c].value-b.steps[a].value||c-a);
  }
  let memory=[],available=true;
  try{memory=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(memory))memory=[]}catch{available=false}
  function commit(){
    while(true){
      try{localStorage.setItem(storageKey,JSON.stringify(memory));available=true;return}
      catch(e){available=false;if(e.name!=='QuotaExceededError'||memory.length<3)return;memory.pop()}
    }
  }
  function save(b){
    memory=memory.filter(x=>x.id!==b.id);
    memory.unshift(b);memory=memory.slice(0,limit);commit();
  }
  function remove(id){memory=memory.filter(b=>b.id!==id);commit()}
  function finish(g,book){
    if(!book||book.done||g.sample||g.phase!=='over'||!book.steps.length)return;
    book.done=true;book.at=Date.now();book.delta=g.p[0].score-g.start[0];
    book.result=g.p[0].win?'胡牌':g.drawn?'流局':g.wins.some(x=>x.from===0&&!x.self)?'点炮':'他家胡牌';
    book.outcome=g.wins.map(w=>({i:w.i,from:w.from,t:w.t,self:w.self,tag:w.label,fan:w.fan,unit:w.unit}));
    book.scores=g.p.map((p,i)=>p.score-g.start[i]);
    save(book);
  }
  return {names,tips,newBook,capture,own,summary,compare,evaluate,exchangeAdvice,highlights,save,finish,remove,history:()=>memory,available:()=>available};
}
if(typeof module!=='undefined')module.exports=createStudy;
