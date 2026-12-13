'use strict';
const Art=(()=>{
const paths={
  profile:'M15.7 8a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  landscape:'M3 5h18v14H3zM3 17l5-6 4 4 3-3 6 6M17 9h-1',
  pause:'M8 5v14M16 5v14',
  skin:'M3 3h12v5H3zM15 5h4q2 0 2 2v3q0 2-2 2H9v4M7 16h4v5H7z',
  music:'M10 17V5l10-2v12M10 8l10-2M10 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3',
  friends:'M16 19v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 7v6m-3-3h6',
  down:'M6 9l6 6 6-6', close:'M6 6l12 12M18 6 6 18',check:'M4 12l5 5L20 6',
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.7 0 2.5-1 3.4-2.4M14 8.5C15.5 6 17 6 18 6h3m-4-4 4 4-4 4',
  volume:'M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8M19 5q7 7 0 14',
  muted:'M3 9v6h4l6 5V4L7 9ZM16 10l6 6m0-6-6 6',
  gears:'M10 3l.6-1h3L15 5l2 .9 2.5-.6 2 3.3-1.8 2.1v2.6l1.8 2.1-2 3.3-2.5-.6-2 .9-1.4 3h-3.2L9 19l-2-.9-2.5.6-2-3.3 1.8-2.1v-2.6L2.5 8.6l2-3.3 2.5.6L9 5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  book:'M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15',
  cap:'M1.5 9 12 4l10.5 5L12 14zM5 11v5.6c4 3.3 10 3.3 14 0V11m3-1v6',
  levels:'M4 19v-4h2v4zM11 19V9h2v10zM18 19V4h2v15z',
  cards:'M9 6V4q0-2 2-2h7q2 0 2 2v12q0 2-2 2h-2M4 8q0-2 2-2h7q2 0 2 2v12q0 2-2 2H6q-2 0-2-2zM8 14h3m-1.5-2v4',
  bulb:'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 22h4M12 18v-5l-2-2m2 2 2-2',
  undo:'M9 4 3 10l6 6M3 10h11c8 0 8 10 2 10h-3',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v6l4 2',
  robot:'M12 3v4m-2-4h4M4 10q0-3 3-3h10q3 0 3 3v7q0 3-3 3H7q-3 0-3-3ZM1 12v4m22-4v4M9 12v2m6-2v2m-5 3h4',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0zM12 6v4',
  hand:'M8 13V4a1.6 1.6 0 1 1 3.2 0v7-1a1.6 1.6 0 1 1 3.2 0v1a1.6 1.6 0 1 1 3.2 0v1a1.6 1.6 0 1 1 3.2 0v4c0 7-9 8-12 4l-5-6c-1.5-2 1-4 3-2l1.2 1',
  play:'M7 4v16l13-8z',more:'M4 6h16M4 12h16M4 18h16',star:'M12 2l2.7 6.6L22 10l-5.5 4.6L18 22l-6-4-6 4 1.5-7.4L2 10l7.3-1.4z',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5', zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M10 7v6M7 10h6'
};
const icon=(n,extra='')=>'<svg class="icon '+extra+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
const black='var(--ink,#152333)',red='var(--red,#c02729)',green='var(--green,#007750)',blue='var(--blue,#153f83)',ivory='var(--base,#fffbeb)';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const glyph=(char,y,size,color,stroke=1)=>'<text x="36" y="'+y+'" font-family="QueSerif,STKaiti,KaiTi,serif" font-weight="bold" text-anchor="middle" font-size="'+size+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="'+color+'">'+char+'</text>';
function dot(x,y,r,c){
  let s=circle(0,0,10,c)+circle(0,0,7.2,ivory)+circle(0,0,6.1,c)+circle(0,0,2.6,ivory);
  if(r>11)s+=repeat(8,i=>'<path transform="rotate('+i*45+')" d="M-.4 3h.8v2.9h-.8z" fill="'+ivory+'"/>');
  return '<g transform="translate('+x+' '+y+') scale('+r/10+')">'+s+'</g>';
}
function dots(n){
  let b=blue,r=red,g=green;
  if(n===1)return circle(36,48,32,b)+circle(36,48,29,ivory)+circle(36,48,27.7,g)+
    repeat(16,i=>'<g transform="rotate('+i*22.5+' 36 48)"><path d="M36 22q7 5 0 11-7-6 0-11" fill="'+ivory+'"/><circle cx="36" cy="27" r="1.9" fill="'+g+'"/></g>')+circle(36,48,15,ivory)+dot(36,48,14,r);
  if(n===2)return dot(36,26,19,g)+dot(36,70,19,b);
  if(n===3)return dot(18,18,15,b)+dot(36,48,15,r)+dot(54,78,15,g);
  let a='';
  if(n===4||n===5){
    let k=n===4?16:14;
    for(let [j,c] of (n===4?[b,g,g,b]:[g,b,b,g]).entries())a+=dot(j%2?53:19,j<2?22:74,k,c);
    return a+(n===5?dot(36,48,15,r):'');
  }
  if(n===7)return dot(15,13,10,g)+dot(36,23,10,g)+dot(57,33,10,g)+[18,54].map(x=>dot(x,53,12,r)+dot(x,80,12,r)).join('');
  let arr=n===6?[g,r,r]:n===8?[b,b,b,b]:[g,r,b];
  arr.forEach((c,j)=>{for(let x of n===9?[14,36,58]:[21,51])a+=dot(x,48+(j-(arr.length-1)/2)*(n===8?22:29),n===9?10:n===8?10.3:13,c)});
  return a;
}
const bird='<path d="M20 65L10 92 37 69M35 70l13 18M29 70l-3 14M41 89h14M20 86h12" stroke="var(--deep,#064e41)" stroke-width="3.4" fill="'+green+'"/><path d="M7 74C24 52 14 41 28 29Q25 14 39 9Q57 5 58 23L68 28 56 31C60 67 46 79 7 74Z" fill="'+green+'"/><path d="M19 61Q21 40 37 37Q44 57 19 64M53 30Q57 59 40 64Q53 52 44 30" fill="'+ivory+'"/><path d="M26 17Q31 3 50 9L45 16ZM25 57L34 43Q39 52 25 57M57 22l12 6-12 2" fill="'+red+'"/>'+circle(48,21,4,ivory)+circle(48,21,2.6,black);
function rod(x,y,f,c,rot=0){
  return '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+f+')" fill="'+c+'"><rect x="-5.4" y="-17" width="10.8" height="34" rx="3"/>'+[-15,0,15].map(k=>'<rect x="-7.5" y="'+(k-2.5)+'" rx="2" width="15" height="5"/>').join('')+'<path d="M-1.5-12v9m0 6v9" stroke="'+ivory+'" stroke-width="2.1"/></g>';
}
function bamboo(n){
  if(n===1)return bird;
  if(n===2)return rod(36,25,1.15,green)+rod(36,71,1.15,green);
  if(n===3)return rod(36,24,1.13,green)+rod(19,71,1.13,green)+rod(53,71,1.13,green);
  if(n===4||n===5)return [16,56].map(x=>rod(x,26,1.08,green)+rod(x,70,1.08,green)).join('')+(n===5?rod(36,48,1.1,red):'');
  if(n===6)return [15,36,57].map(x=>rod(x,26,1.07,green)+rod(x,70,1.07,green)).join('');
  if(n===8)return [12,60].map(x=>rod(x,26,1,green)+rod(x,70,1,green)).join('')+rod(28,26,1,green,20)+rod(44,26,1,green,-20)+rod(28,70,1,green,-20)+rod(44,70,1,green,20);
  return [15,36,57].map(x=>[17,48,79].map(y=>n===7&&y===17&&x!==36?'':rod(x,y,.83,x===36&&(n===9||y===17)?red:green)).join('')).join('');
}
function face(t){
  if(t<9)return glyph(MJ.nums[t],41,44,black,2.1)+glyph('萬',88,46,red,1.65);
  if(t<18)return dots(t-8);
  if(t<27)return bamboo(t-17);
  if(t===33)return '<rect x="11" y="9" width="50" height="78" rx="3" stroke="'+blue+'" stroke-width="7" fill="none"/><path d="M17 17h38v62H17z" fill="none" stroke="'+blue+'" stroke-width="1.5"/>';
  return glyph('東南西北中發白春夏秋冬梅兰菊竹'[t-27],70,t<31?60:64,t===31?red:t===32?green:t<31?black:t<38?red:green,2.6);
}
const motifs=[
  repeat(4,i=>'<path transform="rotate('+i*90+')" d="M0-28Q16-13 0 0Q-16-13 0-28 M0-18Q9-10 0 0Q-9-10 0-18 M-3-12Q-14-21-17-17Q-21-13-12-3"/>'),
  repeat(5,i=>'<path transform="rotate('+i*72+')" d="M0-4Q-16-15-5-28L0-23 5-28Q16-15 0-4Z" fill="currentColor" fill-opacity=".32"/>')+'<circle r="4" fill="currentColor"/><path d="M-21 29Q-16 13 1 31Q15 40 24 26M-19-33l1 7m-4-4h7"/>',
  '<circle cy="-9" r="18"/><path d="M-25-6q6-9 14-8h32M-18-2h18M14-23h11"/> '+repeat(5,i=>'<path transform="translate(0 '+i*5+')" d="M-26 7Q-16-2-5 7T15 7Q21 2 26 7"/>'),
  '<path d="M0-31L7-8 24 0 7 8 0 31-7 8-24 0-7-8ZM0-19L4-5 14 0 4 5 0 19-4 5-14 0-4-5Z" fill="currentColor" fill-rule="evenodd"/><circle r="21" stroke-dasharray="3 3"/><path d="M-14-29v9m-5-4h10M14 29v-9m-5 4h10"/>',
  '<path d="M-14 9Q-30-16-6-29Q24-20 8 9Q-6 28 16 32Q1 38-5 23Q-16 35-23 28Q-5 20-14 9Z" fill="currentColor" fill-opacity=".25"/><path d="M-18-15Q-6-5 7-15M-15-6Q-6 3 9-7M-14 1Q-4 10 6 0M9-10Q25-16 20 4Q14-5 9-4"/><circle r="2" cx="-10" cy="-20" fill="currentColor"/><circle r="4" cx="18" cy="-26"/>',
  '<path d="M8-31A28 28 0 1 0 25 11Q-11 8 8-31Z" fill="currentColor" fill-opacity=".28"/><path d="M-9 15q0-10 9-13Q-11-15-6-18Q-2-20 4-3Q7-21 12-18Q16-16 10 1Q23 4 19 12Q14 18-9 15Z" fill="currentColor"/><path d="M-18-24v11m-5-5h10M18-30v10m-5-5h10"/>',
  '<path stroke-width="4" d="M-22-24h36l-14 20h20L-12 29l6-22h-16l11-19h-11Z"/><path d="M-21 23h-5V6m45-29h6v18M16 24h6V12M-10-31H9"/>'
];
function patterns(){
  return '<symbol id="tileback" viewBox="0 0 72 96"><rect x="5" y="5" width="62" height="86" rx="6" stroke="currentColor" stroke-width="2" fill="none"/><g transform="translate(36 48)" fill="none" stroke="currentColor" stroke-width="1.8">'+motifs.map((x,i)=>'<g style="display:var(--motif'+i+','+(i?'none':'inline')+')">'+x+'</g>').join('')+'</g></symbol>';
}

function defs(){
  return '<svg width="0" height="0" class="defs" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>'+repeat(42,i=>'<symbol viewBox="0 0 72 96" id="f'+i+'">'+face(i)+'</symbol>')+
  patterns()+'</defs></svg>';
}
const tile=(t,cls='',attrs='')=>'<span class="tile '+cls+(t===-1?' back':'')+'" '+(t>=0?'title="'+MJ.tileName(t)+'" ':'')+attrs+'><svg viewBox="0 0 72 96" aria-hidden="true"><use href="#'+(t<0?'tileback':'f'+t)+'"/></svg></span>';
function trim(){
  return '<svg viewBox="0 0 240 240" class="rim" aria-hidden="true"><g transform="translate(120 120)" fill="none" stroke="currentColor">'+
    repeat(4,i=>'<g transform="rotate('+i*90+')"><path d="M-65-84Q-40-103-14-105L0-112 14-105Q40-103 65-84M-55-90Q-31-106-5-107M55-90Q31-106 5-107"/><path d="M-6-109 0-115 6-109 0-103Z" fill="currentColor"/><path d="M-74-66q-6-16-15-7t15 11M-66-74q-16-6-7-15t11 15M-70-70l-13-13" stroke-width="1.6"/></g>')+
    repeat(64,i=>'<path d="M0-95v5" transform="rotate('+i*5.625+')" stroke-width="1.5"/>')+
    '<circle r="98"/><circle r="88"/><circle r="103" opacity=".6"/><circle r="71" opacity=".55"/></g></svg>';
}
return {icon,defs,tile,trim};
})();
