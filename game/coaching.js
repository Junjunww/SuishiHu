'use strict';
function lessonExample(M,h,outs){
  const useful=new Set(outs.map(o=>o.t)),has=t=>h.includes(t);
  const options=[];
  function option(kept,waits,type,weight){
    const good=waits.filter(t=>useful.has(t));
    if(good.length)options.push({kept,waits:good,type,weight:weight+good.length*4});
  }
  for(const x of M.unique(h)){
    if(x<27&&x%9<8&&has(x+1)){
      const ends=[];if(x%9>0)ends.push(x-1);if(x%9<7)ends.push(x+2);
      option([x,x+1],ends,'顺子',6);
    }
    if(x<27&&x%9<7&&has(x+2))option([x,x+2],[x+1],'顺子',5);
    if(M.count(h,x)>=2)option([x,x],[x],'三张相同的牌',4);
    if(M.count(h,x)===1)option([x],[x],'一对',1);
  }
  return options.sort((a,b)=>b.weight-a.weight)[0];
}
function plainHint(M,h,r,lack=-1){
  if(M.suit(r.t)===lack)return '先出完你选定要清空的'+M.suits[lack]+'子';
  if(!r.outs?.length)return '能帮你改善牌型的牌都已出现，先调整组合';
  if(r.n===0)return '接下来等'+r.outs.slice(0,4).map(o=>M.tileName(o.t)).join('、')+(r.outs.length>4?'等牌':'');
  const sample=lessonExample(M,h,r.outs);
  if(sample)return '留下'+sample.kept.map(M.tileName).join('和')+'，等'+sample.waits.map(M.tileName).join('或');
  return '摸到'+r.outs.slice(0,2).map(o=>M.tileName(o.t)).join('或')+'能更接近胡牌';
}
function spokenChoice(M,h,t,best,alt,ready,lack){
  const name=M.tileName;
  if(t===best.t)return '这张可以打。'+plainHint(M,best.h,best,lack)+'。';
  const held=M.count(h,t),lost=best.outs.filter(o=>!alt.outs.some(z=>z.t===o.t)).map(o=>o.t);
  const example=lessonExample(M,best.h,best.outs.filter(o=>lost.includes(o.t)));
  let cost='';
  if(held===2&&best.h.includes(t))cost='打'+name(t)+'会拆开这一对。';
  else if(example?.kept.includes(t)&&held===1&&example.kept.length===2)cost='打'+name(t)+'会拆开'+example.kept.map(name).join('和')+'。';
  if(alt.risk<best.risk)return '打'+name(t)+'可能更安全。想先防守时，可以保留你的选择。';
  if(alt.risk>best.risk)return '有人立直了。按桌上打过的牌来看，打'+name(best.t)+'的风险较低。';
  if(alt.n>best.n)return cost+(best.n===0?'改打'+name(best.t)+'就能听牌，接下来只等最后一张。':'改打'+name(best.t)+'，最快可以少摸 '+(alt.n-best.n)+' 张有用的牌。');
  if(alt.left<best.left)return cost+'改打'+name(best.t)+'，按桌上能看到的牌算，多了 '+(best.left-alt.left)+' 张有用的牌。'+(lost.length?'比如摸到'+lost.slice(0,3).map(name).join('、')+'。':'');
  if(alt.left===best.left)return '打'+name(t)+'也可以。两种打法离听牌一样近，能帮上忙的牌也一样多。';
  return '打'+name(t)+'能多等几张。也可以结合分数和想做的牌型来选。';
}
function visualLesson(h,r,lack){
  const sample=lessonExample(M,h,r.outs);
  if(!sample)return '';
  const {kept,waits,type}=sample;
  const faces=xs=>xs.map(x=>tiny(x)).join('');
  return '<div class="demoHand"><div><small>留下</small>'+faces(kept)+'</div><span>＋</span><div><small>摸到</small>'+waits.map(x=>tiny(x)).join('<em>或</em>')+'</div><span>＝</span><div><small>凑成'+type+'</small>'+waits.map(x=>faces(M.sort([...kept,x]))).join('<em>或</em>')+'</div></div>'+
    '<p>保留'+kept.map(label).join('和')+'，摸到'+waits.map(label).join('或')+'就能凑成'+type+'。'+(type==='顺子'?'同一花色、数字连续的三张牌就是顺子。':'')+'</p>';
}
function coachBody(rows,caveat){
  const r=rows[0],h=r.h,chosenRow=chosen<0?null:rows.find(x=>x.t===me().h[chosen]);
  const n=r.n,others=rows.filter(x=>x.t!==r.t),selection=chosenRow||others.find(x=>x.n>r.n||x.left<r.left);
  let first=plainHint(M,h,r,me().lack);
  if(n===0&&r.outs.length)first='打完就听牌了。'+first;
  const count=M.count(me().h,r.t);
  const loose=count===1&&!h.some(x=>x<27&&M.suit(x)===M.suit(r.t)&&Math.abs(x-r.t)<=2);
  const base=M.suit(r.t)===me().lack?'你定缺了'+M.suits[me().lack]+'子，必须先打完这一门。':
    me().riichi?'立直后，只能打出这次摸到的牌。':
    loose?r.t<27?'这张牌没有对子，同一门里也没有能和它一起凑顺子的牌。':'这张字牌只有一张，字牌不能凑顺子。':
    n===0?'留下来的组合只差最后一张就能凑齐。':n===1?'再摸到一张合适的牌，就有机会听牌。':'先把容易凑成组的牌留在一起。';
  const compare=selection?'<div class="plainCompare"><b>'+(chosenRow?'你选了':'如果打')+label(selection.t)+'</b><p>'+spokenChoice(M,me().h,selection.t,r,selection,n===0,me().lack)+'</p></div>':'';
  const outs=r.outs.map(o=>'<span>'+tiny(o.t)+' × '+o.copies+'</span>').join('');
  const why=visualLesson(h,r,me().lack);
  return '<div class="direct"><div>'+tiny(r.t)+'</div><div><b>打出'+label(r.t)+'</b><p>'+base+'</p></div></div>'+
    '<div class="paper lessonCard"><b>'+(n===0&&r.outs.length?'听牌后等什么':'接下来留什么')+'</b>'+
    (n===0||!why?'<p>'+first+'。</p>':'')+why+(caveat?'<p class="caution">'+caveat+'</p>':'')+'</div>'+compare+
    button('doBest','帮我打出'+label(r.t),'move gold lessonAction')+
    '<details class="terms"><summary>看全部有效牌和其他打法</summary><p>向听数表示离听牌还差几步，越小越接近。听牌就是牌型只差最后一张。一向听表示再改善一步就有机会听牌。</p>'+
    '<div class="outs">'+(outs||'有用的牌都已出现。')+'</div><p>进张就是摸到后能让手牌更接近胡牌的牌。每张旁边的数字表示最多还剩几张，其他人手里也可能有。</p>'+
    rows.map(a=>'<div class="comparison">'+tiny(a.t)+'<b>打'+label(a.t)+'</b><span>'+prettyN(a.n)+'</span><span>'+a.outs.length+' 种 · 最多 '+a.left+' 张</span></div>').join('')+'</details>'+tipFromHistory();
}
if(typeof module!=='undefined')module.exports={lessonExample,plainHint,spokenChoice};
