'use strict';
const tableAI=(()=>{
  const localNames=['你','豆包','小雪','阿竹'],styles=['均衡','快攻','防守'],positions=['自己','下家','对家','上家'];
  const networkNames=Rivals.providers.map(x=>x.name);
  let secret='',draft=[],active=1,epoch=0,pending=null,task=null,tester=null,spent=0;
  const errors={key:'密钥未通过验证',credit:'账户可用额度不足',limit:'请求过于频繁',choice:'模型没有返回合法选项',refused:'服务未允许这次请求',service:'模型暂时不可用',timeout:'模型回应超时',network:'网络连接失败',format:'牌局数据不完整'};
  const errorText=e=>errors[e?.name==='TimeoutError'?'timeout':e?.message]||errors.network;
  function lineup(){return prefs.lineup||[0,0,0,0]}
  function mode(i){const n=lineup()[i]||0;return online||g.sample||!i||n>=3&&!secret?0:n}
  function title(i){const n=mode(i);return n>=3?networkNames[n-3]:characterName(i)}
  function namesForTable(){if(!online)M.players.splice(0,4,...M.range(4).map(title))}
  function badge(i){
    if(!i||online||g.sample)return '';
    const n=mode(i);
    return '<span class="rivalTag">'+(n>=3?'云端':styles[n])+'</span>';
  }
  function panel(seat=0,reset=false){
    if(online)return open('friends');
    if(reset){active=seat||1;draft=[...lineup()]}
    clearTimeout(timer);menu='opponents';
    const row=M.range(3).map(k=>{
      const i=k+1,n=draft[i];
      return button('seat:'+i,'<span class="avatar a'+i+'"></span><span><small>'+positions[i]+'</small><b>'+(n>=3?networkNames[n-3]:characterName(i))+'</b><small>'+(n>=3?secret?'云端':'待连接':'本机 · '+styles[n])+'</small></span>','seatCard '+(active===i?'selected':''),'aria-pressed="'+(active===i)+'"')
    }).join('');
    const models=Rivals.providers.map((p,j)=>button('chooseBot:'+(j+3),'<span class="gem g'+j+'">'+['D','C','千','G'][j]+'</span><span><b>'+p.name+'</b><small>'+p.title+'</small></span>'+(draft[active]===j+3?icon('check'):''),'model '+(draft[active]===j+3?'selected':''))).join('');
    const cloud=draft.some(x=>x>=3);
    const keyForm=secret?'<div class="line"><span>已验证 · 此页面已请求 '+spent+' 次</span>'+button('disconnect','断开连接','tinyControl')+'</div>':
      '<div class="access"><input id="apiEntry" placeholder="OpenRouter API Key" aria-label="OpenRouter API Key" type="password" autocapitalize="off" maxlength="230" autocomplete="off" spellcheck="false">'+button('linkKey','验证密钥','tinyControl')+'</div><a class="providerLink" target="_blank" rel="noopener noreferrer" href="https://openrouter.ai/keys">前往 OpenRouter 获取密钥</a>';
    const body='<div class="seatList">'+row+'</div>'+
      line('AI 难度',levelPicker('seatLevel',prefs.level))+'<small>'+levelTips[prefs.level+1]+'</small>'+
      '<div class="line"><b>'+positions[active]+' · 本机 AI</b>'+seg('chooseBot',styles,draft[active])+'</div>'+
      '<div class="line cloudTitle"><b>云端对手</b>'+button('mixCloud','三家同桌','tinyControl')+'</div><div class="modelGrid">'+models+'</div>'+
      (cloud||secret?'<div class="credentials"><p>四家共用一把 OpenRouter 密钥。每次模型决策都可能计费。仅发送该座位的手牌、公开牌和可选动作。</p>'+keyForm+
      '<div id="linkState" role="status"></div><small>密钥只在本页内存中使用，刷新后失效。断网或模型超时，该座改由本机 AI 接手。</small></div>':'<p class="fine">先选座位，再选对手。云端模式需要联网和 OpenRouter 密钥。本机 AI 可离线玩。</p>')+
      (g.sample?'<p>教学关卡由本机 AI 陪练，回到实战后使用所选对手。</p>':'')+
      '<div class="choices">'+button('allLocal','全部用本机','move')+button('applyRivals',cloud?'使用所选对手':'返回牌桌','move gold',cloud&&!secret?'disabled':'')+'</div>';
    const y=D.scrollTop;
    showDialog('选择对手',body,'wide rivals');D.scrollTop=reset?0:y;
  }
  async function request(key,job,signal){
    if(location.protocol==='file:')return Rivals.request(key,job,signal);
    const r=await fetch('/rival',{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',redirect:'error',signal,body:JSON.stringify({key,job})});
    if(!r.ok)throw Error('service');
    const data=await r.json();if(data.error)throw Error(data.error);
    return data.answer;
  }
  function change(a,n){
    if(a==='difficulty'||a==='rivalSeat'){panel(n,true);return true}
    if(menu!=='opponents')return false;
    if(a==='seat')active=n;
    else if(a==='seatLevel'){prefs.level=n-1;persist();header()}
    else if(a==='chooseBot')draft[active]=n;
    else if(a==='mixCloud')draft=[0,3,4,5];
    else if(a==='allLocal')draft=[0,0,0,0];
    else if(a==='disconnect'){
      secret='';spent=0;prefs.lineup=[0,0,0,0];draft=[0,0,0,0];render();
    }else if(a==='applyRivals'){
      if(draft.some(x=>x>=3)&&!secret)return true;
      prefs.lineup=draft.slice();if(suspended)suspended.prefs.lineup=draft.slice();
      closeMenu();render();return true;
    }else if(a==='linkKey'){
      const field=$('apiEntry'),token=field.value.trim(),message=$('linkState');
      if(!/^sk-or-[a-zA-Z0-9._-]{14,220}$/.test(token)){message.textContent='请输入有效的 OpenRouter API Key。';sound('uiError');return true}
      if(tester)return true;
      message.textContent='正在验证…';field.value='';
      const cur=tester=new AbortController();
      request(token,null,AbortSignal.any([cur.signal,AbortSignal.timeout(14000)])).then(ok=>{
        if(cur.signal.aborted||menu!=='opponents'||!ok)return;
        secret=token;spent=0;sound('uiConfirm');panel()
      }).catch(e=>{if(!cur.signal.aborted&&$('linkState')){$('linkState').textContent=errorText(e)+'，请重试。';sound('uiError')}}).finally(()=>{if(tester===cur)tester=null});
      return true;
    }else return false;
    panel();return true;
  }
  function cancel(){
    epoch++;task?.abort();task=null;
    tester?.abort();tester=null;
    if(pending&&pending.game!==g)pending=null;
  }
  async function decide(i,signal){
    const opts=Rivals.choices(M,g,i),n=mode(i);
    if(!opts.length)return null;
    if(opts.length===1)return opts[0].move;
    if(n>=3){
      try{
        if(!navigator.onLine)throw Error('network');
        spent++;
        const job=Rivals.job(M,g,i,n-3,opts,prefs.level);
        const index=await request(secret,job,AbortSignal.any([signal,AbortSignal.timeout(14500)]));
        if(signal.aborted)return null;
        if(!Number.isInteger(index)||!opts[index])throw Error('choice');
        return opts[index].move;
      }catch(e){
        if(signal.aborted)return null;
        const old=title(i);prefs.lineup[i]=0;namesForTable();
        g.logs.unshift(old+' · '+errorText(e)+'，由'+title(i)+'接手');
        flash(old+' · '+errorText(e)+'，已换本机 AI');sound('uiError');
      }
    }
    return Rivals.local(M,g,i,opts,mode(i),prefs.level);
  }
  function queue(a,n,extra,by){
    if(online||g.sample||!lineup().some((x,i)=>mode(i)>0)||!['swap','lack','claim','pass'].includes(a))return false;
    if(!pending){pending={game:g,a,n,extra,by};run();controls()}
    return true;
  }
  function automatic(){
    const human=pending?.game===g?pending:null;
    if(g.phase==='play'&&!g.turn||g.phase==='continue'||!human&&!lineup().some((x,i)=>mode(i)>0)){
      return step(()=>M.auto(g,pilot&&myTurn()?2:prefs.level,(a,n,x)=>rememberTurn(a,n,x,3)),false);
    }
    if(task||menu||online)return;
    const stamp=epoch,control=task=new AbortController(),phase=g.phase;
    const actors=phase==='play'?[g.turn]:[1,2,3];
    const busy=actors.filter(i=>mode(i)>=3&&Rivals.choices(M,g,i).length>1);
    if(busy.length&&!pilot)$('prompt').innerHTML='<div class="actionline">'+ribbon(busy.map(title).join('、')+' 正在选牌…')+'</div>';
    Promise.all(actors.map(i=>decide(i,control.signal))).then(moves=>{
      if(control.signal.aborted||stamp!==epoch||online)return;
      task=null;
      if(menu)return;
      if(phase==='play'){
        const x=moves[0];step(()=>x.self?M.selfAct(g,x.self):M.discard(g,x.t,x.declare),false);return;
      }
      const by=human?human.by:3;
      const opts=phase==='react'?M.responses(g,0):[];
      const x=phase==='react'?(human?human.a==='claim'?opts[human.n]:null:M.decideCall(g,0,opts,prefs.level)):
        human?human.n:phase==='swap'?M.swapAdvice(me()):M.chooseSuit(me());
      const all=[x,...moves];pending=null;
      step(()=>{
        if(phase==='react'){
          if(opts.length)rememberTurn(x?'claim':'pass',opts.indexOf(x),false,by);
          M.resolve(g,x,prefs.level,all);
        }else{
          rememberTurn(phase,x,false,by);
          if(phase==='swap')M.exchange(g,x,all);else M.lack(g,x,all);
        }
      },!!human);
    }).catch(()=>{
      if(control.signal.aborted||stamp!==epoch)return;
      task=null;prefs.lineup=[0,0,0,0];flash('当前由本机 AI 接手');render();
    });
  }
  function restore(){
    if(!Array.isArray(prefs.lineup)||prefs.lineup.length!==4)prefs.lineup=[0,0,0,0];
    if(!secret&&prefs.lineup.some(x=>x>=3)){
      prefs.lineup=prefs.lineup.map(n=>n>=3?0:n);flash('连接已结束，已切换到本机 AI');
    }
  }
  return {change,panel,namesForTable,badge,automatic,cancel,queue,restore,waiting:()=>!!pending&&pending.game===g};
})();
