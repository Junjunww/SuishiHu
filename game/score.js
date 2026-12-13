'use strict';
const Score=(()=>{
  const rate=24000,pi=Math.PI,tau=2*pi;
  const bpm=[94,148,126],beat=s=>60/bpm[s];
  // Each voicing begins with the bass, followed by four upper voices.
  const chords=[
    [[31,54,57,59,66],[30,52,57,61,64],[28,50,55,59,66],[33,49,55,59,66],
     [26,54,57,61,64],[30,52,58,61,68],[35,50,57,61,66],[26,54,57,60,64],
     [31,54,57,59,66],[33,55,59,61,64],[30,52,57,61,64],[35,50,57,61,66],
     [28,50,55,59,66],[33,49,55,59,64],[26,54,57,61,64],[26,54,57,60,64]],
    [[38,53,57,62,64],[34,53,58,62,65],[29,53,57,60,65],[36,52,55,60,62],
     [31,50,55,58,62],[34,53,58,62,65],[33,52,57,62,64],[33,52,57,61,64],
     [34,50,53,58,65],[36,52,55,60,64],[38,53,57,62,65],[29,53,57,60,65],
     [31,50,55,58,62],[33,52,57,61,64],[38,53,57,62,65],[36,52,55,60,64]],
    [[30,49,57,61,68],[26,50,57,61,66],[33,52,57,61,64],[28,52,56,59,66],
     [35,50,57,61,66],[26,54,57,61,64],[30,52,57,61,66],[28,52,56,59,64],
     [26,54,57,61,64],[28,52,56,59,66],[30,49,57,61,68],[33,52,57,61,64],
     [35,50,57,61,66],[26,50,57,61,66],[37,52,56,59,64],[37,53,56,59,65]]
  ];
  // Melodies in semiquavers. Spaces between phrases leave the table audible.
  const themes=[
    ['2:71:3 5:73:1 6:74:4 12:69:2 14:71:2','0:69:6 8:66:2 11:64:4',
     '0:62:2 3:66:3 6:71:5 12:74:3','2:73:4 8:71:2 10:69:4',
     '0:66:6 7:69:2 10:73:3 14:76:2','2:73:3 6:70:4 12:68:3',
     '0:69:3 3:66:7 12:64:2 14:62:2','0:64:4 6:66:3 12:69:2 14:72:2',
     '0:71:4 4:74:3 8:78:6','0:76:5 6:73:4 12:71:2 14:69:2',
     '2:73:3 5:76:1 6:78:6 13:76:2','0:74:7 8:73:2 10:69:3',
     '0:67:3 4:71:4 9:74:3 12:76:2','0:73:3 4:71:2 7:69:2 10:64:4',
     '0:66:4 6:64:2 8:62:6','4:66:3 8:69:3 12:72:2 14:69:2'],
    ['0:74:3 4:69:2 6:72:2 8:74:4 12:77:2 14:76:2','0:74:6 8:70:2 10:69:4',
     '0:65:2 2:69:2 4:72:5 10:69:3 14:65:2','0:67:6 8:64:4 14:65:2',
     '0:67:3 4:70:3 8:74:5 14:72:2','0:70:4 6:69:2 8:65:4 12:62:3',
     '0:64:4 4:69:4 10:74:4','0:73:7 10:69:2 12:72:2 14:73:2',
     '0:74:4 4:77:4 8:81:5 14:79:2','0:76:5 6:79:2 8:76:4 12:72:3',
     '0:74:2 3:77:2 6:81:6 12:84:2 14:81:2','0:77:6 8:76:4 13:72:2',
     '0:70:3 4:67:2 6:70:2 8:74:4 12:76:2 14:77:2','0:76:4 6:73:3 10:69:4',
     '0:74:8 10:72:2 12:69:3','0:67:4 6:64:4 12:67:2 14:69:2'],
    ['0:73:4 6:69:2 8:68:3 12:66:3','2:69:4 8:73:2 11:74:3',
     '0:73:4 6:69:2 8:76:4 14:73:2','0:71:7 10:68:3',
     '2:66:3 6:69:2 8:71:4 12:73:3','0:69:5 6:66:2 8:64:6',
     '0:61:2 3:64:3 6:66:3 10:69:4','0:68:6 8:64:3 14:68:2',
     '0:69:3 4:73:3 8:76:4 12:74:2 14:73:2','0:71:4 6:68:2 8:76:6',
     '0:78:3 4:76:2 6:73:5 12:69:3','0:73:6 8:76:4 14:73:2',
     '0:74:4 5:73:2 8:71:3 12:66:2','0:69:6 8:66:5',
     '0:68:3 4:71:3 8:73:6','0:77:3 4:73:3 8:68:4 14:71:2']
  ].map(song=>song.map(bar=>bar.split(' ').map(n=>n.split(':').map(Number))));
  const bank=new Map(),hz=n=>440*2**((n-69)/12);
  // Voices have independent attack transients and decays. Cache unpitched drums and tonal samples.
  function sample(type,n){
    const key=type*128+n;
    if(bank.has(key))return bank.get(key);
    const duration=[2.6,1.85,1.5,3.2,1.65,1.3,.8,.46,.32,.15,.45,1.05,.75][type];
    const a=new Float32Array(Math.ceil(rate*duration)),f=hz(n),step=f*tau/rate;
    let seed=9803+key,prev=0,y=0;
    for(let j=0;j<a.length;j++){
      const t=j/rate,q=j*step,s=Math.sin,e=Math.exp;
      let v=0;
      if(type===0){
        const fm=s(2.003*q)*(.62*e(-5*t)+.13);
        v=(s(q+fm)+.24*s(1.002*q)+.12*s(3.994*q)*e(-5*t))*e(-1.72*t)*.75;
      }else if(type===1){
        const p=q+.29*(1-e(-105*t));
        v=(.72*s(p)+.42*s(2.002*p)*e(-2*t)+.34*s(3.005*p)*e(-4*t)+.24*s(5.02*p)*e(-8*t)+.16*s(7.03*p)*e(-17*t))*e(-3.4*t);
      }else if(type===2){
        const p=q+.032*s(t*34);
        v=(s(p)+.42*s(p*1.006)+.36*s(p*2)+.19*s(p*3.01)+.075*s(4*p)+.08*s(5*p))*.55*e(-.96*t);
      }else if(type===3){
        v=(s(q*.996+.17*s(4*t))+s(q*1.004)+.35*s(2.002*q)+.17*s(2.997*q))*.43*e(-.46*t);
      }else if(type===4){
        v=Math.tanh(1.1*s(q+.11*s(2*q))+.38*s(q*2.001)*e(-3*t)+.22*s(q*3)*e(-8*t))*e(-1.28*t);
      }else if(type===5){
        const p=q+.12*(1-e(-80*t));
        v=(s(p)+.34*s(p*2)+.2*s(p*3)+.15*s(p*4)+.1*s(p*6))*e(-3.9*t);
      }else if(type===6){
        v=(s(q)+.35*s(2*q)+.19*s(q*4.01))*e(-7*t);
      }else{
        seed=Math.imul(1664525,seed)+1013904223|0;
        const noise=seed/2147483648,hp=noise-prev;
        prev=noise;y+=.47*(noise-y);
        if(type===7)v=Math.tanh(1.46*s(tau*(51*t+2.12*(1-e(-55*t))))*e(-10.2*t))+.65*hp*e(-305*t);
        if(type===8)v=.5*s(tau*(185*t+.35*(1-e(-72*t))))*e(-22*t)+(.75*y+.36*hp)*e(-15*t)*(.87+.2*s(310*t));
        if(type===9||type===10)v=.54*hp*e(-(type===9?49:13)*t);
        if(type===11)v=(.77*s(tau*89*t+.92*(1-e(-45*t)))+.4*s(tau*147*t)*e(-4*t)+.3*s(tau*215*t)*e(-8*t)+.72*y*e(-29*t))*e(-5.7*t);
        if(type===12)v=(.72*y+.28*hp)*e(-5*t)*(.7+.26*s(66*t));
      }
      const attack=type===3?.19:type===2?.015:type>6?.00024:type===1?.0014:.004;
      a[j]=v*Math.min(1,t/attack,(duration-t)/.064);
    }
    bank.set(key,a);return a;
  }
  function frame(k,stage=0,style=0){
    const b=beat(style),time=4*b,len=Math.ceil((time+1.64)*rate);
    const left=new Float32Array(len),right=new Float32Array(len);
    const [root,...voicing]=chords[style][k%16],hot=stage>=2,peak=stage===3;
    const mellow=style===0,fest=style===1,night=style===2,half=k%32>=16;
    const fill=k%4===3,rest=k%8===7;
    function put(type,n,i,steps,vol,pan=0,offset=0){
      const src=sample(type,n);
      const start=Math.max(0,Math.round((i*b/4+offset+(mellow&&i%2===1?.032:0))*rate));
      const sustain=steps*b/4*rate,rel=rate*(type===3?.76:type===0?.3:type===2?.14:type===1?.24:.042);
      const gainL=vol*Math.sqrt(1-pan),gainR=vol*Math.sqrt(1+pan);
      const count=Math.min(src.length,len-start,sustain+rel);
      for(let z=0;z<count;z++){
        const val=src[z]*Math.min(1,(sustain+rel-z)/rel,(len-z-start)/850);
        left[start+z]+=gainL*val;right[start+z]+=gainR*val;
      }
    }
    // Spread the pads and the two comping parts around the lead.
    voicing.forEach((note,j)=>{
      const pan=[-.46,.51,-.62,.34][j];
      put(3,note,0,15,night?.076:fest?.06:.041,pan,.02*j);
      if(mellow){
        put(0,note,0,6,.105,pan,.012*j);
        put(0,note,fill?9:10,4,.07,-pan,.008*j);
        if(half||hot)put(5,note,6,1,.053,pan);
      }else if(fest){
        put(1,note,0,6,.074,pan,.016*j);
        if(hot)put(5,note,8,4,.082,-pan);
      }else{
        for(const i of (hot?[2,6,10,14]:[2,10]))put(5,note,i,1.9,.052,pan,.002*j);
      }
    });
    const bass=mellow?(hot?[0,3,6,8,10,14]:[0,6,10,14]):night?[0,2,4,6,8,10,12,14]:hot?[0,2,4,6,8,10,12,14]:[0,6,8,12];
    for(let i of bass){
      const n=rest&&i===14?chords[style][(k+1)%16][0]+(mellow?-1:12):root+(i===10&&!night?7:i===6||i===14?12:0);
      put(4,n,i,mellow&&!hot?3.6:1.68,night?(i%4?.243:.155):.211);
    }
    const melody=themes[style][k%16];
    const phrase=half&&k%8<4;
    for(let [i,n,d] of melody){
      const type=mellow?(phrase?1:0):fest&&!phrase?1:2;
      const level=mellow?.18:fest?.206:.155;
      put(type,n,i,d*.94,level,.1);
      if(hot||phrase)put(fest?2:1,n-12,i,d,.081,-.23,.014);
      if(peak&&d>3)put(6,n+12,i,2,.073,-.4,.008);
      if(peak&&i<=10)put(5,n,i+1.5,2.5,.104,.43);
      if(i<13)put(type,n,i+3,d*.8,level*.18,-.55);
    }
    if(half||stage||night){
      const steps=peak?[0,2,3,4,6,8,10,11,12,14,15]:hot?[0,2,4,6,8,10,12,14]:[2,6,9,12,14];
      const pattern=[0,2,1,3,1,2,0,3];
      for(const i of steps){
        const j=pattern[(Math.floor(i/2)+k%2)%8];
        put(fest?1:6,voicing[j]+(i%4===2?12:0),i,1.83,peak?.12:stage?.083:.055,((i%8)/8-.5)*1.19);
      }
    }
    // The electronic bass and chords give way to each downbeat.
    if(night)for(let j=0;j<len;j++){
      const pump=1-.55*Math.exp(-(j/rate%b)*13);
      left[j]*=pump;right[j]*=pump;
    }
    function drum(type,i,g,p=0){put(type,0,i,16,g,p)}
    const kicks=night?[0,4,8,12]:mellow?(hot?[0,3,6,8,10,14]:k%2?[0,7,10]:[0,6,10]):hot?[0,3,6,8,10,14]:[0,6,10];
    for(const i of kicks)if(!rest||i<=10)drum(7,i,(night?.376:mellow?.24:.33)*(i%4?.79:1));
    if(fest)for(const i of (hot?[0,2,6,8,11,12]:[0,6,12]))drum(11,i,i%4?.154:.225,i%3?-.26:.21);
    for(const i of (fest&&!stage?[8]:[4,12])){
      drum(8,i,mellow?.15:.226,.06);
      if(!mellow)drum(8,i+.122,.094,-.31);
    }
    for(let i=0;i<16;i+=hot||stage&&half?1:2){
      const open=i%4===2&&(!mellow||stage>0);
      drum(open?10:9,i,(open?.076:i%2?.033:.057)*(mellow?.73:1),i%4===2?.28:-.35);
    }
    if(stage&&night)for(let i of (peak?[0,3,6,8,12,14]:[0,8]))drum(11,i,.106,-.2);
    if(stage||fill){
      for(let i of (rest?[11,12,13,14,15]:fill?[13,14,15]:[7,15]))drum(fest?11:8,i,(fill?.092:.035)*(peak?1.6:1),.3-i%3*.31);
    }
    if(k%8===0||peak&&k%4===0)drum(12,0,.113,-.28);
    // Short stereo reflections plus a cross-fed, damped eighth-note echo.
    const x=left.slice(),y=right.slice(),a=Math.floor(rate*.027),c=Math.floor(rate*.042),d=Math.floor(rate*b*.75);
    let lp=0,rp=0;
    for(let j=0;j<len;j++){
      if(j>=a){left[j]+=y[j-a]*.095;right[j]+=x[j-a]*.081}
      if(j>=c){left[j]+=x[j-c]*.053;right[j]+=y[j-c]*.074}
      if(j>=d){
        lp+=.25*(right[j-d]-lp);rp+=.25*(left[j-d]-rp);
        left[j]+=lp*.14;right[j]+=rp*.14;
      }
      const fade=Math.min(1,(len-j)/1600);
      left[j]=.84*Math.tanh(left[j]*1.19)*fade;
      right[j]=.84*Math.tanh(right[j]*1.19)*fade;
    }
    return [left,right];
  }
  return {frame,bpm,beat,sample};
})();
if(typeof module!=='undefined')module.exports=Score;
