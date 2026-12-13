const M=MJ;
const check=(condition,msg='操作已过期，请等待牌桌同步')=>{if(!condition)throw new Error(msg)};
const id=()=>crypto.randomUUID().replaceAll('-','');
const valid=t=>typeof t==='string'&&/^[0-9a-f]{32}$/.test(t);
const ttl=12*3600*1000,timeout=90*1000;
function create(mode,level,token,now){
  check(Object.hasOwn(M.rules,mode)&&[-1,0,1,2,3].includes(level));
  return {id:id(),game:M.make(mode),seats:[token,null,null,null],bot:[false,false,false,false],level,step:0,since:now,choices:{},round:0};
}
function humans(room){return M.range(4).filter(i=>room.seats[i]&&!room.bot[i]&&!room.game.p[i].win)}
function expected(r){
  let g=r.game;
  return humans(r).filter(i=>!(i in r.choices)&&(['swap','lack'].includes(g.phase)||g.phase==='play'&&i===g.turn||g.phase==='react'&&M.responses(g,i).length));
}
function mutate(r,seat,cmd,now){
  let g=r.game;
  function advance(){
    r.since=now;r.step++;r.choices={};
  }
  if(cmd.action==='next'){
    check(seat===0&&g.phase==='over','请房主开始下一局');r.game=M.make(g.mode,g);r.round++;advance();return true;
  }
  if(cmd.action==='bot'){r.bot[seat]=!r.bot[seat];return true}
  if(cmd.action==='leave'){
    r.seats[seat]=null;r.bot[seat]=false;delete r.choices[seat];return true;
  }
  if(cmd.action==='move'){
    check(r.step===cmd.step&&expected(r).includes(seat));
    const {act,n,extra}=cmd,p=g.p[seat];
    if(g.phase==='swap'){
      check(act==='swap'&&Array.isArray(n)&&n.length===3&&n.every(t=>Number.isInteger(t)&&p.h.includes(t)&&M.count(n,t)<=M.count(p.h,t))&&M.unique(n.map(M.suit)).length===1);
      r.choices[seat]=n;
    }else if(g.phase==='lack'){
      check(act==='lack'&&[0,1,2].includes(n));r.choices[seat]=n;
    }else if(g.phase==='react'){
      const opts=M.responses(g,seat);
      check(act==='pass'||act==='claim'&&Number.isInteger(n)&&!!opts[n]);r.choices[seat]=act==='pass'?null:opts[n];
    }else if(g.phase==='play'){
      if(act==='discard'){
        check(M.allowed(g).includes(n)&&(!extra||M.ready(g,seat).includes(n)));M.discard(g,n,!!extra);
      }else{
        const opts=M.selfActions(g);check(act==='self'&&Number.isInteger(n)&&opts[n]);M.selfAct(g,opts[n]);
      }
      advance();return true;
    }
    if(expected(r).length)return true;
  }
  if(g.phase==='over')return false;
  let wait=expected(r);
  if(wait.length&&now-r.since>=timeout){wait.forEach(i=>r.bot[i]=true);wait=[]}
  if(wait.length)return false;
  if(cmd.action!=='move'&&now-r.since<(g.phase==='continue'?1800:420))return false;
  let values=fn=>g.p.map((p,i)=>i in r.choices?r.choices[i]:fn(p,i));
  if(g.phase==='swap'){
    let a=values(p=>M.swapAdvice(p));M.exchange(g,a[0],a);
  }else if(g.phase==='lack'){
    let a=values(p=>M.chooseSuit(p));M.lack(g,a[0],a);
  }else if(g.phase==='react'){
    M.resolve(g,null,r.level,values((p,i)=>M.decideCall(g,i,M.responses(g,i),r.level)));
  }else M.auto(g,r.level);
  advance();return true;
}
function view(r,seat){
  const g=structuredClone(r.game),rot=i=>(i+4-seat)%4,order=a=>a.slice(seat).concat(a.slice(0,seat));
  const open=g.phase==='over';
  g.p=order(g.p);g.start=order(g.start);
  g.turn=rot(g.turn);g.dealer=rot(g.dealer);if(open){g.nextDealer=rot(g.nextDealer);g.tenpai=g.tenpai.map(rot)}
  if(g.last)g.last.i=rot(g.last.i);
  g.wins.forEach(w=>{w.i=rot(w.i);w.from=rot(w.from)});
  g.p.forEach((p,i)=>{
    if(i&&!p.win&&!open)p.h=p.h.map(()=>-1);
    if(i){delete p.received;delete p.passed;delete p.lockPass}
    for(let m of p.m)if(m.from!==undefined)m.from=rot(m.from);
  });
  g.wall={length:g.wall.length};
  g.dead=g.dead.map((t,i)=>g.mode==='jp'&&i>=4&&i<=4+g.kans*2&&i%2===0?t:-1);
  g.logs=g.logs.filter(x=>!x.startsWith('你摸到')&&!x.startsWith('换入')&&!x.startsWith('你定缺')).map(x=>x.replaceAll('你','小雀').replaceAll(['小雀','豆包','小雪','阿竹'][seat],'你'));
  const pending=seat in r.choices,waiting=expected(r);
  return {id:r.id,step:r.step,round:r.round,seat,level:r.level,bots:order(r.bot),humans:order(r.seats.map(Boolean)),waiting:waiting.map(rot),pending,game:g};
}
async function handleRoom(db,cmd,now=Date.now()){
  const token=cmd.token;
  check(valid(token),'请重新进入房间');
  if(cmd.action==='create'){
    const r=create(cmd.mode,cmd.level,token,now);
    await db.prepare('DELETE FROM rooms WHERE expiry < ?').bind(now).run();
    await db.prepare('INSERT INTO rooms (id,revision,expiry,state) VALUES (?,0,?,?)').bind(r.id,now+ttl,JSON.stringify(r)).run();
    return view(r,0);
  }
  check(valid(cmd.id),'邀请链接无效');
  for(let retry=0;retry<5;retry++){
    const row=await db.prepare('SELECT revision, state FROM rooms WHERE id=? AND expiry>?').bind(cmd.id,now).first();
    check(!!row,'房间已关闭或过期');
    let r=JSON.parse(row.state),seat=r.seats.indexOf(token),changed=false;
    if(seat<0){
      check(cmd.action==='join','当前设备尚未加入该房间');
      seat=r.seats.indexOf(null);check(seat>=0,'四个座位都已有人');
      r.seats[seat]=token;r.bot[seat]=false;changed=true;
    }
    if(cmd.action==='leave'&&seat===0){
      await db.prepare('DELETE FROM rooms WHERE id=?').bind(r.id).run();return {left:true};
    }
    if(!changed)changed=mutate(r,seat,cmd,now);
    if(changed){
      let saved=await db.prepare('UPDATE rooms SET revision=revision+1,state=?,expiry=? WHERE id=? AND revision=?').bind(JSON.stringify(r),now+ttl,r.id,row.revision).run();
      if(!saved.meta.changes)continue;
    }
    if(cmd.action==='leave')return {left:true};
    const revision=row.revision+Number(changed);
    if(cmd.action==='poll'&&cmd.revision===revision)return {same:true};
    return {...view(r,seat),revision};
  }
  throw Error('多人同时操作，正在同步');
}
async function route(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/rival')return Rivals.endpoint(request);
  if(url.pathname==='/room'&&request.method==='POST'){
    const json=data=>Response.json(data,{headers:{'Cache-Control':'private,no-store'}});
    if(!request.headers.get('content-type')?.startsWith('application/json')||Number(request.headers.get('content-length')||0)>2048)return json({error:'请求无效'});
    try{let cmd=await request.json();return json(await handleRoom(env.DB,cmd))}
    catch(e){return json({error:/^[\u4e00-\u9fa5]/.test(e.message)?e.message:'房间暂时无法连接'})}
  }
  if(request.method==='GET'&&(url.pathname==='/studio'||url.pathname==='/studio/offline')){
    const studio=page.replace('<html lang="zh-CN">','<html lang="zh-CN" data-compose>').replace('<title>随时随地胡</title>','<title>随时作曲</title>');
    return new Response(studio,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-cache','referrer-policy':'no-referrer',...(url.pathname.endsWith('offline')?{'content-disposition':'attachment; filename="HuStudio.html"'}:{})}});
  }
  if(request.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html'||url.pathname==='/offline')){
    let offline=url.pathname==='/offline';
    return new Response(page,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-cache','referrer-policy':'no-referrer',...(offline?{'content-disposition':'attachment; filename="SuishiHu.html"'}:{})}});
  }
  return new Response('Not found',{status:404});
}
export default {fetch:route};
