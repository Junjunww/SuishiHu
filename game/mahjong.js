'use strict';
const MJ = (() => {
const rules = {
  cn:{title:'大众麻将',tag:'零番起胡',desc:'可吃碰杠，支持七对、十三幺。适合熟悉基础牌型。'},
  sc:{title:'四川麻将',tag:'血战到底',desc:'换三张，定缺一门，只碰不吃。三家胡牌或摸完牌后结算。',noChi:true},
  hk:{title:'香港麻将',tag:'三番起胡',desc:'自动补花，三番起胡。门清、自摸、正花和无花都能计番。',flowers:true},
  jp:{title:'日本立直',tag:'一役起和',desc:'门清听牌可立直，有宝牌、振听和符数结算。'},
  gd:{title:'广东推倒胡',tag:'自摸胡牌',desc:'可碰杠，不可吃牌。只许自摸或抢补杠胡牌。',noChi:true},
  tw:{title:'台湾十六张',tag:'五组一对',desc:'每人十六张，凑足五组面子和一对将。自动补花，按台计分。',flowers:true}
};
const players=['你','豆包','小雪','阿竹'], suits='万筒条', winds='东南西北', nums='一二三四五六七八九';
const tileName=t=>t<27?nums[t%9]+suits[suit(t)]:['东风','南风','西风','北风','红中','发财','白板','春','夏','秋','冬','梅','兰','菊','竹'][t-27];
const suit=t=>Math.floor(t/9), edge=t=>t>=27||t%9===0||t%9===8;
const range=n=>Array.from({length:n},(_,i)=>i), sort=a=>a.sort((x,y)=>x-y), unique=a=>[...new Set(a)];
const tot=a=>a.reduce((x,y)=>x+y,0), count=(h,t)=>h.reduce((v,x)=>v+(x===t),0);
const counts=h=>{let a=Array(34).fill(0);for(let t of h)a[t]++;return a};
const minus=(h,t)=>{let j=h.indexOf(t);if(j<0)throw Error('Missing tile '+t);h.splice(j,1);return h};
const orphan=[0,8,9,17,18,26,27,28,29,30,31,32,33];
const east=(g,i)=>(i-g.dealer+4)%4, roundWind=g=>Math.floor((g.round-1)/4)%4;
const title=g=>winds[roundWind(g)]+nums[(g.round-1)%4]+'局';
const limit=g=>g.mode==='sc'?27:34, goal=g=>g.mode==='tw'?5:4;
const closed=p=>p.m.every(x=>x.kind==='暗杠');
const active=g=>range(4).filter(i=>!g.p[i].win);
const sets=p=>p.m.flatMap(x=>x.tiles);
function randomInt(max){
  if(!globalThis.crypto?.getRandomValues)return Math.floor(Math.random()*max);
  const a=new Uint32Array(1),cut=2**32-2**32%max;
  do{crypto.getRandomValues(a)}while(a[0]>=cut);
  return a[0]%max;
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};

// For each suit keep the best number of incomplete groups for each meld and pair count.
const cache=new Map();
function patterns(c,numeric=true){
  let key=(numeric?'':'h')+c.join('');
  if(cache.has(key))return cache.get(key);
  let x=c.findIndex(v=>v);
  if(x<0)return [[0,0,0]];
  const best=[];
  function take(a,m,p,d){
    for(let t of a)c[t]--;
    for(let [u,v,w] of patterns(c,numeric)){
      if(v+p>1)continue;
      let i=(u+m)*2+v+p;
      if(!best[i]||best[i][2]<w+d)best[i]=[m+u,p+v,w+d];
    }
    for(let t of a)c[t]++;
  }
  take([x],0,0,0);
  if(c[x]>=3)take([x,x,x],1,0,0);
  if(c[x]>=2){take([x,x],0,1,0);take([x,x],0,0,1)}
  if(numeric){
    if(c[x+1]&&c[x+2])take([x,x+1,x+2],1,0,0);
    if(c[x+1])take([x,x+1],0,0,1);
    if(c[x+2])take([x,x+2],0,0,1);
  }
  const out=best.filter(Boolean);
  if(cache.size>55000)cache.clear();
  cache.set(key,out);return out;
}
function shanten(g,p,h=p.h){
  const n=goal(g)-p.m.length;
  let c=counts(h.filter(t=>suit(t)!==p.lack)),best=2*n;
  const parts=[patterns(c.slice(0,9)),patterns(c.slice(9,18)),patterns(c.slice(18,27)),patterns(c.slice(27),false)];
  function merge(k,m,pair,d){
    if(k===4){best=Math.min(best,n*2-m*2-pair-Math.min(n-m,d));return}
    for(let [u,v,w] of parts[k])if(m+u<=n&&pair+v<=1)merge(k+1,m+u,pair+v,d+w);
  }
  merge(0,0,0,0);
  if(n===4&&!p.m.length){
    if(g.mode==='sc')best=Math.min(best,6-tot(c.map(x=>x>>1)));
    else best=Math.min(best,6-c.filter(x=>x>=2).length+Math.max(0,7-c.filter(Boolean).length),
       13-orphan.filter(t=>c[t]).length-Number(orphan.some(t=>c[t]>=2)));
  }
  return best;
}
function shapes(g,p,h){
  if(h.length!==(goal(g)-p.m.length)*3+2||h.some(x=>suit(x)===p.lack))return [];
  let c=counts(h),out=[], base=p.m.map(x=>({t:x.tiles[0],run:x.kind==='吃',quad:x.tiles.length===4,open:x.kind!=='暗杠',fixed:true}));
  if(h.length===14&&!p.m.length){
    if(orphan.every(x=>c[x])&&orphan.some(x=>c[x]===2))out.push({special:'十三幺',groups:[]});
    if(c.every(x=>x===0||x===2||g.mode==='sc'&&x===4))out.push({special:'七对',groups:[]});
  }
  function groups(pair,arr){
    let t=c.findIndex(v=>v);
    if(t<0){out.push({pair,groups:arr});return}
    if(c[t]>=3){c[t]-=3;groups(pair,arr.concat({t}));c[t]+=3}
    if(t<27&&t%9<7&&c[t+1]&&c[t+2]){
      c[t]--;c[t+1]--;c[t+2]--;groups(pair,arr.concat({t,run:true}));c[t]++;c[t+1]++;c[t+2]++;
    }
  }
  for(let t=0;t<c.length;t++)if(c[t]>=2){c[t]-=2;groups(t,base);c[t]+=2}
  return out;
}
function waits(g,p,h=p.h){
  let own=counts([...h,...sets(p)]);
  return range(limit(g)).filter(t=>own[t]<4&&shapes(g,p,h.concat(t)).length);
}
const dora=t=>t<27?suit(t)*9+(t+1)%9:t<31?27+(t-26)%4:31+(t-30)%3;
function indicators(g,ura=false){return range(g.kans+1).map(k=>g.dead[4+2*k+Number(ura)])}
const round100=x=>Math.ceil(x/100)*100;
function score(g,i,t,self=false,rob=false,ignoreFuriten=false){
  const p=g.p[i],h=self?p.h:p.h.concat(t),mode=g.mode,jp=mode==='jp',sc=mode==='sc',hk=mode==='hk',tw=mode==='tw';
  if(!self&&(mode==='gd'&&!rob||!ignoreFuriten&&(p.passed||p.lockPass)))return null;
  let options=shapes(g,p,h);
  if(!options.length)return null;
  if(!self&&jp&&!ignoreFuriten&&waits(g,p).some(z=>p.hist.includes(z)))return null;
  let all=h.concat(sets(p)),men=closed(p),honor=all.some(x=>x>=27),colors=unique(all.filter(x=>x<27).map(suit)).length;
  let seat=27+east(g,i),round=27+roundWind(g),value=x=>Number(x===seat)+Number(x===round)+Number(x>=31);
  let best=null;
  for(let shape of options){
    let {groups,pair,special}=shape,seq=groups.filter(x=>x.run).map(x=>x.t),pong=groups.filter(x=>!x.run),trips=pong.map(x=>x.t);
    let dragons=trips.filter(x=>x>=31).length,windCount=trips.filter(x=>x>=27&&x<31).length;
    let kans=pong.filter(x=>x.quad).length,allPong=!special&&!seq.length,allSeq=!special&&!trips.length;
    let choices=jp&&!special?[...(pair===t?['pair']:[]),...groups.filter(x=>!x.fixed&&(x.run?t>=x.t&&t<=x.t+2:x.t===t))]:[null];
    for(let used of choices){
      const tags=[],add=(label,v=1,ok=true)=>{if(ok&&v>0)tags.push([label,v])};
      let fu=0,yakuman=false,amount=0,unit='番',base=0,qualifies=true;
      let tail=self&&g.rinshan, end=g.wall.length===0;
      if(jp){
        let closedTrips=pong.filter(x=>!x.open&&(self||used!==x)).length;
        let badWait=used==='pair'||used?.run&&(t===used.t+1||t===used.t&&t%9===6||t===used.t+2&&t%9===2);
        let pinfu=men&&allSeq&&!value(pair)&&!badWait;
        let extreme=all.every(edge);
        let nine=men&&colors===1&&!honor&&h.length===14&&[3,1,1,1,1,1,1,1,3].every((v,k)=>count(h,suit(t)*9+k)>=v);
        add('国士无双',13,special==='十三幺');add('四暗刻',13,closedTrips===4);add('大三元',13,dragons===3);
        add('字一色',13,!colors);add('清老头',13,extreme&&!honor);add('小四喜',13,windCount===3&&pair>=27&&pair<=30);
        add('大四喜',13,windCount===4);add('四杠子',13,kans===4);add('绿一色',13,all.every(x=>[19,20,21,23,25,32].includes(x)));
        add('九莲宝灯',13,nine);
        add(i===g.dealer?'天和':'地和',13,self&&!p.hist.length&&!g.calls);
        yakuman=!!tags.length;
        if(!yakuman){
          if(p.riichi)add(p.double?'两立直':'立直',p.double?2:1);
          add('一发',1,!!(p.riichi&&p.ippatsu));add('门前清自摸和',1,men&&self);add('断幺九',1,all.every(x=>!edge(x)));
          add('平和',1,pinfu);add('七对子',2,special==='七对');add('对对和',2,allPong);
          add('岭上开花',1,tail);add('抢杠',1,rob);add(self?'海底摸月':'河底捞鱼',1,end&&!tail&&!rob);
          for(let x of trips){add('役牌·'+tileName(x),1,x>=31);add('自风',1,x===seat);add('场风',1,x===round)}
          if(men){let k=tot(unique(seq).map(x=>count(seq,x)>>1));add(k===2?'二杯口':'一杯口',k===2?3:1,k>0)}
          add('三色同顺',men?2:1,seq.some(x=>x<9&&seq.includes(x+9)&&seq.includes(x+18)));
          add('一气通贯',men?2:1,seq.some(x=>x%9===0&&seq.includes(x+3)&&seq.includes(x+6)));
          add('三色同刻',2,trips.some(x=>x<9&&trips.includes(x+9)&&trips.includes(x+18)));
          add('三暗刻',2,closedTrips===3);add('三杠子',2,kans===3);add('小三元',2,dragons===2&&pair>=31);
          add('混老头',2,extreme);add(honor?'混一色':'清一色',(honor?3:6)-Number(!men),colors===1);
          if(seq.length&&edge(pair)&&trips.every(edge)&&seq.every(x=>x%9===0||x%9===6))add(honor?'混全带幺九':'纯全带幺九',(honor?2:3)-Number(!men));
          if(!tags.length)continue;
          for(let ura of p.riichi?[false,true]:[false])add(ura?'里宝牌':'宝牌',tot(indicators(g,ura).map(x=>count(all,dora(x)))));
          fu=20+Number(!self&&men)*10+Number(self&&!pinfu)*2+value(pair)*2+Number(!!badWait)*2;
          for(let x of pong)fu+=(x.quad?8:2)*(edge(x.t)?2:1)*(x.open||!self&&x===used?1:2);
          fu=special?25:pinfu&&self?20:Math.max(30,Math.ceil(fu/10)*10);
        }
        const han=tot(tags.map(x=>x[1]));
        base=han>=13?8000:han>=11?6000:han>=8?4000:han>=6?3000:Math.min(2000,fu*2**(han+2));
        amount=round100(base*(seat===27?6:4));
      }else if(sc){
        add('七对',2,special==='七对');add('大对子',1,allPong);add('清一色',2,colors===1);
        add('金钩钓',1,p.m.length===4);add('根',counts(all).filter(z=>z===4).length);
        add('自摸',1,self);add('杠上花',1,tail);add('抢杠胡',1,rob);add('海底',1,end);
        amount=2**Math.min(5,tot(tags.map(x=>x[1])));
      }else{
        if(hk||tw){
          if(hk)add('无花',1,!p.flowers.length);
          add('正花',p.flowers.filter(x=>(x-34)%4===seat-27).length);
          for(let j of [34,38])add('一台花',2,range(4).every(k=>p.flowers.includes(j+k)));
          add('门清',1,men);add('圈风刻',1,trips.includes(round));add('门风刻',1,trips.includes(seat));
          add('三元刻',dragons);add('平胡',tw?2:1,allSeq&&!value(pair)&&(!tw||!honor&&!p.flowers.length&&!self));
          add('小三元',tw?4:5,dragons===2&&pair>=31);add('大三元',8,dragons===3);
          add('海底',1,end&&!tail);add('庄家',1,tw&&i===g.dealer);add('门清一摸三',1,tw&&men&&self);
        }
        add('自摸',1,self);add('杠上开花',1,tail);add('抢杠胡',1,rob);
        add('七对',hk?4:2,special==='七对');add('十三幺',hk?10:5,special==='十三幺');
        add('碰碰胡',tw?4:hk?3:1,allPong);add('混一色',tw?4:hk?3:2,colors===1&&honor);
        add('清一色',tw?8:hk?7:3,colors===1&&!honor);add('字一色',tw?8:hk?10:5,!colors);
        add('四喜',tw?16:10,windCount===4||windCount===3&&pair>=27&&pair<31);
        let sum=tot(tags.map(x=>x[1]));
        qualifies=!hk||sum>=3;
        if(tw){unit='台';amount=30+sum*10}
        else amount=2**Math.min(hk?10:5,sum);
      }
      if(!qualifies)continue;
      let fan=tot(tags.map(x=>x[1]));
      if(!best||best.amount<amount||best.amount===amount&&best.fan<fan)best={tags,fan,unit,fu,base,amount,yakuman};
    }
  }
  return best;
}

function log(g,s){g.logs.unshift(s)}
function next(g,from){for(let d=1;d<=4;d++){let j=(from+d)%4;if(!g.p[j].win)return j}}
function make(mode='cn',previous=null,sample=false){
  const keep=previous&&previous.mode===mode;
  const dealer=keep?previous.nextDealer:0;
  const g={mode,round:keep?previous.round+Number(dealer!==previous.dealer):1,dealer,turn:dealer,phase:'play',sample,
    pot:keep?previous.pot:0,honba:keep&&mode==='jp'&&(dealer===previous.dealer||!previous.wins.length)?previous.honba+1:0,
    p:range(4).map(i=>({h:[],m:[],river:[],flowers:[],hist:[],lack:-1,score:keep?previous.p[i].score:25000})),
    wall:[],dead:[],last:null,wins:[],kans:0,calls:0,logs:[],moves:0};
  g.start=g.p.map(x=>x.score);
  const pool=range(limit(g)*4).map(x=>x>>2);
  if(rules[mode].flowers)pool.push(...range(8).map(i=>34+i));
  if(sample){
    g.p[0].h=[1,2,3,5,6,10,11,12,19,21,23,23,31];
    let discards=[[30,0,26,13],[29,9,25,4],[28,17,22,8],[27,32,7,15]];
    for(let i=0;i<4;i++){
      const p=g.p[i];p.river=discards[i];p.hist=p.river.slice();
      for(let t of [...p.h,...p.river])minus(pool,t);
    }
    minus(pool,20);g.moves=16;
  }
  g.wall=shuffle(pool);
  if(mode==='jp')g.dead=g.wall.splice(0,14);
  if(mode==='tw')g.dead=g.wall.splice(0,16);
  for(let p of g.p)while(p.h.length<goal(g)*3+1)deal(g,p);
  g.p.forEach(p=>sort(p.h));
  if(sample){g.wall.push(20);g.last={i:3,t:15};log(g,'入门练习从第五巡开始，轮到你摸牌。')}
  else log(g,rules[mode].title+' · '+players[dealer]+'坐庄');
  if(mode==='sc'){g.phase='swap';g.exchange=1+randomInt(3)}
  else draw(g,dealer);
  return g;
}
function deal(g,p,tail=false){
  while(g.wall.length){
    let t=tail?g.wall.shift():g.wall.pop();
    if(t<34){p.h.push(t);return t}
    p.flowers.push(t);tail=true;
  }
  return null;
}
function draw(g,i,kong=false){
  const p=g.p[i];g.turn=i;g.phase='play';g.rinshan=kong;g.fromCall=false;g.ban=[];
  p.passed=false;
  sort(p.h);
  if(kong&&g.mode==='jp'){
    p.h.push(g.dead[g.kans-1]);g.dead[g.kans-1]=g.wall.shift();
  }else if(deal(g,p,kong)===null)return finish(g);
  if(i===0&&!g.sample)log(g,'你摸到'+tileName(p.h.at(-1)));
}
function chooseSuit(p,min=0){
  let a=range(3).map(s=>p.h.filter(x=>suit(x)===s));
  return range(3).filter(s=>a[s].length>=min).sort((i,j)=>a[i].length-a[j].length||tot(a[i].map(x=>link(a[i],x)))-tot(a[j].map(x=>link(a[j],x))))[0];
}
function swapAdvice(p){
  let s=chooseSuit(p,3);
  return p.h.filter(x=>suit(x)===s).sort((a,b)=>link(p.h,a)-link(p.h,b)).slice(0,3);
}
function exchange(g,tiles,choices){
  if(g.phase!=='swap'||tiles.length!==3||unique(tiles.map(suit)).length!==1||tiles.some(t=>count(tiles,t)>count(g.p[0].h,t)))return;
  let given=choices||g.p.map((p,i)=>i?swapAdvice(p):tiles);
  g.p.forEach((p,i)=>given[i].forEach(t=>minus(p.h,t)));
  g.p.forEach((p,i)=>{p.received=given[(i+4-g.exchange)%4];p.h=sort(p.h.concat(p.received))});
  g.phase='lack';log(g,'换入'+g.p[0].received.map(tileName).join('、'));
}
function lack(g,s,choices){
  if(g.phase!=='lack'||![0,1,2].includes(s))return;
  g.p.forEach((p,i)=>p.lack=choices?choices[i]:i?chooseSuit(p):s);
  log(g,'你定缺'+suits[s]+'子');draw(g,g.dealer);
}
function allowed(g,i=g.turn){
  const p=g.p[i];
  if(g.phase!=='play'||i!==g.turn)return [];
  if(p.riichi)return [p.h.at(-1)];
  let forced=p.h.filter(t=>suit(t)===p.lack);
  if(forced.length)return unique(forced);
  return unique(p.h.filter(t=>!g.ban.includes(t)));
}
function ready(g,i,opts){
  const p=g.p[i];
  if(g.mode!=='jp'||p.riichi||!closed(p)||g.wall.length<4||p.score<1000||g.fromCall)return [];
  return (opts||allowed(g,i)).filter(t=>{let h=minus([...p.h],t);return shanten(g,p,h)===0&&waits(g,p,h).length});
}
const canKong=g=>g.wall.length>0&&(g.mode!=='jp'||g.kans<4);
function selfActions(g){
  if(g.phase!=='play'||g.fromCall)return [];
  let p=g.p[g.turn],out=[],win=score(g,g.turn,p.h.at(-1),true);
  if(win)out.push({kind:'自摸',t:p.h.at(-1),score:win});
  if(canKong(g)&&!p.h.some(x=>suit(x)===p.lack)){
    for(let x of unique(p.h)){
      if(count(p.h,x)===4){
        if(p.riichi){
          if(x!==p.h.at(-1))continue;
          let q={...p,m:p.m.concat({kind:'暗杠',tiles:Array(4).fill(x)}),h:p.h.filter(t=>t!==x)};
          if(String(waits(g,p,p.h.slice(0,-1)))!==String(waits(g,q)))continue;
        }
        out.push({kind:'暗杠',t:x});
      }
      if(!p.riichi&&p.m.some(m=>m.kind==='碰'&&m.tiles[0]===x))out.push({kind:'补杠',t:x});
    }
  }
  return out;
}
function discard(g,t,declare=false){
  const i=g.turn,p=g.p[i];
  if(!allowed(g).includes(t)||declare&&!ready(g,i).includes(t))throw Error('Illegal discard');
  minus(p.h,t);sort(p.h);g.moves++;
  if(p.riichi)p.ippatsu=false;
  if(declare){
    p.riichi=true;p.ippatsu=true;p.double=!g.calls&&!p.hist.length;p.score-=1000;g.pot+=1000;
    p.riichiAt=p.river.length;
  }
  p.river.push(t);p.hist.push(t);
  g.last={i,t,declare};g.phase='react';g.rinshan=false;
  log(g,players[i]+(declare?'立直，打出':'打出')+tileName(t));
}
function responses(g,i){
  if(g.phase!=='react')return [];
  const {i:from,t,rob}=g.last,p=g.p[i];
  if(i===from||p.win||suit(t)===p.lack)return [];
  const out=[],win=score(g,i,t,false,rob);
  if(win)out.push({kind:'胡',t,score:win});
  if(rob||p.riichi||!g.wall.length)return out;
  const same=count(p.h,t);
  if(same>=3&&canKong(g))out.push({kind:'杠',t,use:[t,t,t]});
  if(same>=2)out.push({kind:'碰',t,use:[t,t]});
  if(!rules[g.mode].noChi&&i===next(g,from)&&t<27){
    for(let x=t-2;x<=t;x++){
      if(x<0||suit(x)!==suit(t)||suit(x+2)!==suit(t))continue;
      let use=[x,x+1,x+2].filter(a=>a!==t);
      if(use.every(a=>p.h.includes(a))){
        let ban=[t];if(t===x&&x%9<=5)ban.push(x+3);if(t===x+2&&x%9>=1)ban.push(x-1);
        if(g.mode==='jp'&&!p.h.some(a=>!ban.includes(a)&&(!use.includes(a)||count(p.h,a)>1)))continue;
        out.push({kind:'吃',t,use,ban});
      }
    }
  }
  return out;
}
function interrupt(g){g.calls++;g.p.forEach(p=>p.ippatsu=false)}
function transfer(g,from,to,amt){g.p[from].score-=amt;g.p[to].score+=amt}
function kong(g,i,kind,from){
  interrupt(g);g.kans++;
  if(['sc','gd'].includes(g.mode)){
    for(let j of active(g))if(j!==i){
      if(kind==='杠'){if(j===from)transfer(g,j,i,2)}
      else transfer(g,j,i,kind==='暗杠'?2:1);
    }
  }
  draw(g,i,true);
}
function selfAct(g,opt){
  const i=g.turn,p=g.p[i],{kind,t}=opt;
  if(kind==='自摸')return settle(g,[{i,...opt}],i,true);
  log(g,players[i]+kind+tileName(t));
  if(kind==='补杠'){
    minus(p.h,t);g.last={i,t,rob:true};g.phase='react';return;
  }
  p.h=p.h.filter(x=>x!==t);
  p.m.push({kind,tiles:Array(4).fill(t)});
  kong(g,i,kind);
}
function takeRiver(p){p.river.pop();if(p.riichiAt===p.river.length)p.riichiAt=-1}
function resolve(g,choice,level=1,allChoices=null){
  let {i:from,t,rob}=g.last,claims=[];
  for(let k=1;k<4;k++){
    const i=(from+k)%4,p=g.p[i],opts=responses(g,i);
    if(!opts.length)continue;
    const act=allChoices?allChoices[i]:i===0?choice:decideCall(g,i,opts,level);
    if(opts.some(o=>o.kind==='胡')&&act?.kind!=='胡'||g.mode==='jp'&&act?.kind!=='胡'&&!p.win&&shapes(g,p,p.h.concat(t)).length){
      p.passed=true;if(p.riichi)p.lockPass=true;
    }
    if(act)claims.push({i,...act});
  }
  let wins=claims.filter(x=>x.kind==='胡');
  if(wins.length){
    if(!rob)takeRiver(g.p[from]);
    return settle(g,['sc','jp'].includes(g.mode)?wins:wins.slice(0,1),from,false);
  }
  if(rob){
    const m=g.p[from].m.find(x=>x.kind==='碰'&&x.tiles[0]===t);
    m.kind='补杠';m.tiles.push(t);g.last=null;kong(g,from,'补杠');return;
  }
  let top=claims.find(x=>x.kind!=='吃')||claims[0];
  if(!top)return draw(g,next(g,from));
  let {i,kind,use,ban}=top,p=g.p[i];
  takeRiver(g.p[from]);g.last=null;
  use.forEach(x=>minus(p.h,x));p.m.push({kind,tiles:sort(use.concat(t)),from,t});
  log(g,players[i]+kind+'了'+players[from]+'的'+tileName(t));
  if(kind==='杠')return kong(g,i,kind,from);
  interrupt(g);g.turn=i;g.phase='play';g.fromCall=true;g.ban=g.mode==='jp'?(ban||[t]):[];
  if(g.mode==='jp')p.passed=false;
}
function settle(g,winners,from,self){
  const jp=g.mode==='jp',sc=g.mode==='sc';
  const eligible=active(g);
  for(let a of winners){
    let {i,t,score:s}=a,p=g.p[i],was=p.score;
    for(let j of eligible)if(j!==i&&(self||j===from)){
      let pay=jp?(self?round100(s.base*(i===g.dealer||j===g.dealer?2:1))+g.honba*100:s.amount+g.honba*300):s.amount;
      transfer(g,j,i,pay);
    }
    p.score+=g.pot;g.pot=0;p.win=true;
    let label=self?'自摸':g.last?.rob?'抢杠胡':jp?'荣和':'胡牌';
    let w={i,t,from,self,label,source:g.moves+'-'+from,...s,gain:p.score-was};g.wins.push(w);
    log(g,players[i]+label+' · '+tileName(t)+'  +'+w.gain);
  }
  g.last=null;
  if(!sc||active(g).length<=1||!g.wall.length)return finish(g);
  g.phase='continue';g.turn=next(g,winners.at(-1).i);
}
function finish(g){
  g.phase='over';g.drawn=!g.wins.length;
  const jp=g.mode==='jp';
  let tenpai=jp&&g.drawn?range(4).filter(i=>waits(g,g.p[i]).length):[];
  if(tenpai.length&&tenpai.length<4)for(let i of range(4))g.p[i].score+=tenpai.includes(i)?3000/tenpai.length:-3000/(4-tenpai.length);
  g.tenpai=tenpai;
  g.nextDealer=g.mode==='sc'?(g.wins[0]?.i??g.dealer):
    g.p[g.dealer].win||g.drawn&&(!jp||tenpai.includes(g.dealer))?g.dealer:(g.dealer+1)%4;
  log(g,g.drawn?'牌墙已空，本局流局。':'本局结束');
}


function link(h,t){
  let v=(count(h,t)-1)*6;
  if(t<27){
    for(let x of h)if(suit(x)===suit(t))v+=Math.abs(x-t)===1?3:Math.abs(x-t)===2?1:0;
    v+=edge(t)?0:1;
  }
  return v;
}
function visible(g,i){
  let seen=g.p[i].h.concat(g.p.flatMap(p=>p.river.concat(sets(p),p.win?p.h:[])));
  if(g.mode==='jp')seen.push(...indicators(g));
  for(let w of g.wins)if(!w.self&&g.wins.find(x=>x.source===w.source)===w)seen.push(w.t);
  return counts(seen);
}
function improvements(g,p,h,n,seen){
  let outs=[],left=0;
  for(let x=0;x<limit(g);x++){
    if(seen[x]>=4||suit(x)===p.lack)continue;
    if(n===0?shapes(g,p,h.concat(x)).length:shanten(g,p,h.concat(x))<n){
      let copies=4-seen[x];outs.push({t:x,copies});left+=copies;
    }
  }
  return {outs,left};
}
function analyze(g,i=g.turn,deep=true,all=false){
  const p=g.p[i],seen=visible(g,i);
  let rows=allowed(g,i).map(t=>{
    let h=minus([...p.h],t),n=shanten(g,p,h),keep=link(p.h,t);
    if(t>=31||t===27+east(g,i)||t===27+roundWind(g))keep+=g.mode==='jp'||g.mode==='hk'?3:0;
    if(g.mode==='jp'&&indicators(g).map(dora).includes(t))keep+=5;
    let risk=0;
    for(let o of g.p)if(o!==p&&!o.win&&o.riichi&&!o.hist.includes(t))risk+=Math.max(0,4-seen[t])*(edge(t)?0.55:1);
    return {t,h,n,keep,risk};
  });
  let min=Math.min(...rows.map(r=>r.n));
  for(let r of rows){
    if(deep&&(r.n===min||all))Object.assign(r,improvements(g,p,r.h,r.n,seen));
    r.rank=r.n*1000-(r.left||0)*6+r.keep+Number(deep)*r.risk*(min>0?20:4)-seen[r.t]*0.7;
  }
  return rows.sort((a,b)=>a.rank-b.rank);
}
function decideCall(g,i,opts,level){
  if(opts[0]?.kind==='胡')return opts[0];
  if(!opts.length)return null;
  const p=g.p[i],n=shanten(g,p),jp=g.mode==='jp';
  if(level===-1)return Math.random()<.12?opts[0]:null;
  if(!level)return Math.random()<.38?opts[0]:null;
  let pick=null,best=0;
  for(let opt of opts){
    const {kind,t,use}=opt,tiles=sort(use.concat(t)),h=[...p.h];use.forEach(x=>minus(h,x));
    let q={...p,m:p.m.concat({kind,tiles}),h};
    let valued=x=>x>=31||x===27+east(g,i)||x===27+roundWind(g);
    let yakuhai=q.m.some(x=>x.kind!=='吃'&&valued(x.tiles[0]));
    if(jp&&!yakuhai&&!h.concat(sets(q)).every(x=>!edge(x)))continue;
    if(g.mode==='hk'&&level>=2&&!yakuhai&&kind==='吃')continue;
    let after=kind==='杠'?shanten(g,q):Math.min(...unique(h).filter(x=>!jp||!(opt.ban||[t]).includes(x)).map(x=>shanten(g,q,minus([...h],x))));
    let v=(n-after)*5+Number(kind==='杠')*3+Number(valued(t)&&kind==='碰')*2;
    if(jp&&closed(p)&&!yakuhai)v-=4;
    if(v>best){best=v;pick=opt}
  }
  return pick;
}
function masterRank(g,i,rows){
  const p=g.p[i],watch=g.p.some(o=>o!==p&&o.riichi&&!o.win),seen=visible(g,i);
  const good=rows.filter(r=>r.n===Math.min(...rows.map(x=>x.n)));
  for(let row of rows)row.master=row.rank+(watch&&good[0].n>0?row.risk*(g.wall.length<18?380:130):0);
  if(good[0].n>0){
    for(let r of good.slice(0,3)){
      let value=0,weight=0;
      for(const out of (r.outs||[]).slice(0,4)){
        const t=out.t,h=r.h.concat(t),vis=seen.slice();vis[t]++;
        let best=0;
        const candidates=unique(h).filter(x=>suit(x)===p.lack);
        for(const x of candidates.length?candidates:unique(h)){
          let next=minus(h.slice(),x);
          if(shanten(g,p,next)!==r.n-1)continue;
          best=Math.max(best,improvements(g,p,next,r.n-1,vis).left);
        }
        value+=best*out.copies;weight+=out.copies;
      }
      r.master-=(weight?value/weight:0)*2.15;
    }
  }
  return rows.sort((a,b)=>a.master-b.master);
}
function auto(g,level=1,observe){
  if(g.phase==='swap'){let n=swapAdvice(g.p[0]);observe?.('swap',n);return exchange(g,n)}
  if(g.phase==='lack'){let n=chooseSuit(g.p[0]);observe?.('lack',n);return lack(g,n)}
  if(g.phase==='continue')return draw(g,g.turn);
  if(g.phase==='react'){
    const opts=responses(g,0),o=decideCall(g,0,opts,level);
    if(opts.length)observe?.(o?'claim':'pass',opts.indexOf(o));
    return resolve(g,o,level);
  }
  if(g.phase!=='play')return;
  let actions=selfActions(g);
  if(actions.length&&(actions[0].kind==='自摸'||level>0||Math.random()<.5)){if(g.turn===0)observe?.('self',0);return selfAct(g,actions[0])}
  let rows=analyze(g,g.turn,level>=2);
  if(level===3)masterRank(g,g.turn,rows);
  let r=rows[0];
  if(level===-1&&Math.random()<.86)r=rows[randomInt(rows.length)];
  if(!level&&Math.random()<.32)r=rows[Math.floor(Math.random()*rows.length)];
  if(level===1&&Math.random()<.25)r=rows.filter(a=>a.n===r.n)[1]||r;
  let declare=level!==-1&&!!ready(g,g.turn,[r.t]).length;
  if(g.turn===0)observe?.('discard',r.t,declare);
  return discard(g,r.t,declare);
}
return {rules,players,suits,winds,nums,tileName,suit,range,sort,unique,count,counts,minus,east,title,goal,limit,closed,active,sets,shanten,shapes,waits,dora,indicators,score,make,chooseSuit,swapAdvice,exchange,lack,allowed,ready,selfActions,discard,responses,selfAct,resolve,draw,visible,analyze,decideCall,auto,masterRank,improvements,edge};
})();
if(typeof module!=='undefined')module.exports=MJ;
