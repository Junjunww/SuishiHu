'use strict';
const Rivals=(()=>{
  const providers=[
    {name:'DeepSeek',model:'deepseek/deepseek-v4-flash',title:'V4 Flash'},
    {name:'Claude',model:'anthropic/claude-haiku-4.5',title:'Haiku 4.5'},
    {name:'千问',model:'qwen/qwen3.5-flash-02-23',title:'Qwen 3.5 Flash'},
    {name:'Gemini',model:'google/gemini-3.1-flash-lite',title:'3.1 Flash Lite'}
  ];
  const prompt='你是四人麻将中的一个玩家。根据当前桌规、自己的手牌、公开牌和分数，权衡胡牌速度、分值和防守。按给出的行动编号选一项。只回答一个整数，从0开始，不加解释。';
  function read(text,count){
    const value=typeof text==='string'?text.trim():'';
    if(!/^(?:0|[1-9][0-9]?)$/.test(value)||+value>=count)throw Error('choice');
    return +value;
  }
  async function request(key,job,signal,send=fetch){
    if(!/^sk-or-[a-zA-Z0-9._-]{14,220}$/.test(key))throw Error('key');
    const options={method:job?'POST':'GET',redirect:'error',cache:'no-store',credentials:'omit',
      headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},signal};
    if(job){
      if(!Number.isInteger(job.id)||!providers[job.id]||typeof job.table!=='string'||job.table.length>3800||
        !Number.isInteger(job.count)||job.count<2||job.count>40)throw Error('format');
      options.body=JSON.stringify({model:providers[job.id].model,stream:false,max_tokens:128,reasoning:{enabled:false},
        messages:[{role:'system',content:prompt},{role:'user',content:job.table}]});
    }
    const r=await send('https://openrouter.ai/api/v1/'+(job?'chat/completions':'key'),options);
    if(!r.ok)throw Error(({401:'key',402:'credit',403:'refused',429:'limit'})[r.status]||'service');
    const data=await r.json();
    if(!job){if(!data?.data)throw Error('key');return true}
    return read(data.choices?.[0]?.message?.content,job.count);
  }
  async function endpoint(req){
    const reply=body=>Response.json(body,{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
    const url=new URL(req.url);
    if(req.method!=='POST'||req.headers.get('origin')!==url.origin||
       !req.headers.get('oai-authenticated-user-id')||!req.headers.get('content-type')?.startsWith('application/json')||
       Number(req.headers.get('content-length'))>16384)return reply({error:'refused'});
    try{
      const raw=await req.text();
      if(raw.length>12000)return reply({error:'format'});
      const {key,job}=JSON.parse(raw);
      return reply({answer:await request(key,job,AbortSignal.timeout(12500))});
    }catch(e){return reply({error:['key','credit','limit','choice','refused','service','format'].includes(e.message)?e.message:e.name==='TimeoutError'?'timeout':'network'})}
  }
  function choices(M,g,i){
    const p=g.p[i],tile=M.tileName,options=[];
    const add=(title,move)=>options.push({title,move});
    if(g.phase==='play'){
      if(i!==g.turn)return [];
      const acts=M.selfActions(g);
      if(acts[0]?.score)return [{title:'自摸',move:{self:acts[0]}}];
      for(let act of acts)add(act.kind+tile(act.t),{self:act});
      const ready=M.ready(g,i);
      for(const row of M.analyze(g,i,true,true).sort((a,b)=>a.t-b.t)){
        const desc=tile(row.t)+'('+row.n+'向听,有效牌最多'+row.left+'张)';
        add('打'+desc,{t:row.t,declare:false,row});
        if(ready.includes(row.t))add('立直打'+desc,{t:row.t,declare:true,row});
      }
    }else if(g.phase==='react'){
      const acts=M.responses(g,i);
      if(acts[0]?.score)return [{title:'胡牌',move:acts[0]}];
      add('过',null);
      for(const act of acts)add(act.kind+tile(act.t)+' 用'+act.use.map(tile).join(''),act);
    }else if(g.phase==='lack'){
      for(let n=0;n<3;n++)add('缺'+M.suits[n],n);
    }else if(g.phase==='swap'){
      const h=p.h,sets=new Map();
      function include(a){const sorted=M.sort(a.slice());sets.set(sorted.join(),sorted)}
      include(M.swapAdvice(p));
      for(let s=0;s<3;s++){
        const suit=h.filter(t=>M.suit(t)===s);
        if(suit.length<3)continue;
        include(suit.slice(0,3));include(suit.slice(-3));
        include([suit[0],suit[1],suit.at(-1)]);
        include([suit[0],suit.at(-2),suit.at(-1)]);
      }
      for(let a of sets.values())add('换出'+a.map(tile).join(''),a);
    }
    return options;
  }
  function job(M,g,i,id,opts,level){
    const seat=k=>M.winds[M.east(g,k)],names=h=>h.map(M.tileName).join('');
    const state={桌规:M.rules[g.mode].title+' '+M.rules[g.mode].desc,局:M.title(g),自己:seat(i),手牌:names(g.p[i].h),
      难度:['宝宝级，像初学者一样随意选牌','初级，偶尔尝试不同选择','中级，优先胡牌速度','高级，兼顾防守、牌值与速度','大师级，考虑后续变化和放铳风险'][level+1],
      余牌:g.wall.length,公开信息:g.p.map((p,k)=>({座:seat(k),分:p.score,弃牌:names(p.river),副露:p.m.map(m=>m.kind+names(m.tiles)),花牌:names(p.flowers),缺:M.suits[p.lack],立直:p.riichi||undefined,已胡:p.win||undefined})),
      可选行动:opts.map((o,j)=>j+' '+o.title)};
    if(g.phase==='react')state.刚打出=seat(g.last.i)+M.tileName(g.last.t);
    if(g.mode==='jp')state.宝牌指示=names(M.indicators(g));
    return {id,table:JSON.stringify(state),count:opts.length};
  }
  function local(M,g,i,opts,style,level){
    if(opts.length===1)return opts[0].move;
    const p=g.p[i];
    if(g.phase==='swap')return M.swapAdvice(p);
    if(g.phase==='lack')return M.chooseSuit(p);
    if(g.phase==='react'){
      const acts=M.responses(g,i);
      if(style===1&&g.mode!=='jp'&&g.mode!=='hk')return acts[0]||null;
      if(style===2&&g.p.some(p=>p.riichi))return null;
      return M.decideCall(g,i,acts,level);
    }
    const acts=M.selfActions(g);
    if(acts.length&&(style!==2||!g.p.some(p=>p.riichi)))return {self:acts[0]};
    const list=opts.map(o=>o.move).filter(x=>x.row);
    if(level===3)M.masterRank(g,i,list.map(x=>x.row).filter((x,i,a)=>a.indexOf(x)===i).sort((a,b)=>a.rank-b.rank));
    if(level===-1&&Math.random()<.86)return list[Math.floor(Math.random()*list.length)];
    const rank=x=>(x.row.master??x.row.rank)+(style===2?x.row.risk*420:style===1?-x.row.risk*10-x.row.left*5:0)-(x.declare?2:0);
    list.sort((a,b)=>rank(a)-rank(b));
    if(!level&&Math.random()<.32)return list[Math.floor(Math.random()*list.length)];
    if(level===1&&Math.random()<.2)return list.filter(x=>x.row.n===list[0].row.n)[1]||list[0];
    return list[0];
  }
  return {providers,endpoint,request,choices,job,local,read};
})();
if(typeof module!=='undefined')module.exports=Rivals;
