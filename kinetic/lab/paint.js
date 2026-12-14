"use strict";
const MINT='#69f5d4',GOLD='#ffab68';
const spectrum=['#6affd6','#3ee6f5','#52c9ff','#7799ff','#9f85ff','#ca88ff','#f388ff','#ff81b5','#ff8b82','#ffa769','#ffcb64','#fff18c','#c4f87b','#83f393'];
function fit(canvas){
  const scale=Math.min(2,devicePixelRatio||1);
  const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
}
function paint(canvas,trial,index,print=false){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const {a,frames,mode,params}=trial,f=frames[index],n=a.balls.length;
  const mix=mode==='mix',ink=mode==='ink',rotor=mode==='rotors',twin=mode==='twins',gate=mode==='gates';
  const scale=Math.min(w,h)/711;
  if(!scale)return;
  ctx.resetTransform();ctx.clearRect(0,0,w,h);
  if(print){ctx.fillStyle='#090e14';ctx.fillRect(0,0,w,h);}
  ctx.setTransform(scale,0,0,scale,w/2,h/2);
  ctx.lineJoin=ctx.lineCap='round';
  function disk(x,y,r,fill,edge,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke();}
  }
  function arc(r,start,end,stroke,width){
    ctx.beginPath();ctx.arc(0,0,r,start,end);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
  }
  // The fixed dial gives a stationary reference for all wall angles.
  if(!ink){
    disk(0,0,331,'#0f1d2c42','#7194ac23',1);
    for(let i=0;i<120;i++){
      const t=TAU*i/120,s=Math.sin(t),c=Math.cos(t),r=i%10===0?345:i%5===0?342:338;
      ctx.strokeStyle=i%10===0?'#88a9bc93':'#7092aa50';ctx.lineWidth=i%10===0?1.9:1.2;
      ctx.beginPath();ctx.moveTo(c*334,s*334);ctx.lineTo(c*r,s*r);ctx.stroke();
    }
    disk(0,0,2.2,'#577185');
  }
  if(mix){
    for(let i=0;i<12;i++){
      const t=i*TAU/12,ratio=f.ratio[i];
      ctx.strokeStyle='#a1bcce29';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(320*Math.cos(t),320*Math.sin(t));ctx.stroke();
      if(ratio>=0){
        const span=TAU/12-.036,mid=t+.018+ratio*span;
        if(ratio>0)arc(322,t+.018,mid,MINT,4);
        if(ratio<1)arc(322,mid,t+.018+span,GOLD,4);
      }
    }
  }
  if(gate){
    ctx.setLineDash([4,7]);disk(0,0,a.rings[2].r+a.rings[2].round+a.balls[0].r,null,GOLD+'ac',1.45);ctx.setLineDash([]);
  }
  const color=i=>ink?spectrum[Math.floor(i*spectrum.length/n)]:
    ((twin&&i>=n)||(gate&&(f.clear&(1<<i)))||(mix&&i%2))?GOLD:MINT;
  const length=ink?Math.round(params.exposure*FPS):mix?4:twin?34:26;
  const count=twin?2*n:n,start=Math.max(0,index-length);
  if(ink)ctx.globalCompositeOperation='lighter';
  ctx.lineCap='butt';
  // Use short polylines for the fading trail, including the bends between samples.
  const stride=ink?Math.ceil(length/26):mix?4:3;
  for(let i=0;i<count;i++){
    const k=3*i,r=a.balls[i%n].r;
    ctx.strokeStyle=color(i);
    for(let j=start;j<index;j+=stride){
      const end=Math.min(j+stride,index),t=1-(index-end)/length;
      ctx.globalAlpha=ink?.10+.52*t:mix?.3:t*t*.58;
      ctx.lineWidth=ink?.8+1.9*t:mix?3:r*(.13+t*1.02);
      ctx.beginPath();ctx.moveTo(frames[j].points[k],frames[j].points[k+1]);
      for(let v=j+1;v<=end;v++)ctx.lineTo(frames[v].points[k],frames[v].points[k+1]);
      ctx.stroke();
    }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
  for(const ring of a.rings){
    const i=ring.i,angle=f.angles[i],radius=ring.r;
    const side=TAU/a.cfg.sides,from=angle+(ring.skip-.5)*side;
    const to=angle+TAU-side*.5;
    const wall=rotor?GOLD:ink?'#91bcca85':i===3?'#ccdeec':'#a5bfce';
    ctx.beginPath();
    for(let j=ring.skip;j<=a.cfg.sides;j++){
      const u=angle+(j-.5)*side;
      ctx.lineTo(Math.cos(u)*radius,Math.sin(u)*radius);
    }
    if(!ring.skip)ctx.closePath();
    ctx.lineWidth=Math.max(ink?1.3:2.15,1.1/scale);
    ctx.strokeStyle=wall;ctx.stroke();
    if(ring.skip&&!ink){
      for(const u of [from,to])disk(radius*Math.cos(u),radius*Math.sin(u),3.2,gate?GOLD:'#d2e9f6');
    }
    if(rotor){
      const speed=f.speeds[i],sweep=Math.min(.9,Math.abs(speed)*.35);
      const start=angle+Math.PI;
      arc(ring.apothem-8,start-(speed>0?sweep:0),start+(speed<0?sweep:0),GOLD+'af',2.8);
      disk((ring.apothem-8)*Math.cos(start),(ring.apothem-8)*Math.sin(start),3.4,GOLD);
    }
  }
  for(let i=0;i<count;i++){
    const k=3*i,x=f.points[k],y=f.points[k+1],phase=f.points[k+2],r=a.balls[i%n].r,c=color(i);
    if(!mix){
      ctx.shadowColor=c+'8f';ctx.shadowBlur=(ink?10:14)*scale;
    }
    if(twin&&i>=n){
      disk(x,y,r+1,null,c,2.8);
    }else{
      disk(x,y,r,c);
    }
    ctx.shadowBlur=0;
    if(!mix&&!ink&&!(twin&&i>=n)){
      disk(x+.54*r*Math.cos(phase),y+.54*r*Math.sin(phase),1.75,'#0d2634ab');
    }
  }
}
function plot(canvas,trial,index,reference){
  const {mode,frames}=trial;
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,w,h);
  if(!w||!h)return;
  const top=7,bottom=h-5;
  let max=experiments[mode].max;
  if(!max){
    max=1;
    for(let i=0;i<=index;i++)max=Math.max(max,frames[i].value,reference?.frames[i].value||0);
    max=Math.ceil(max);
  }
  document.getElementById('peak').textContent=max;
  ctx.strokeStyle='#a8c8dc29';ctx.lineWidth=1;
  for(let j=0;j<=3;j++){
    const x=5+(w-10)*j/3,y=top+(bottom-top)*j/3;
    ctx.beginPath();ctx.moveTo(5,y);ctx.lineTo(w-5,y);
    ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
  }
  function curve(values,color,dashed){
    ctx.beginPath();
    let x=5,y=bottom;
    for(let i=0;i<=index;i++){
      x=5+(w-10)*i/END;
      if(mode==='gates')ctx.lineTo(x,y);
      y=bottom-values[i].value*(bottom-top)/max;
      ctx.lineTo(x,y);
    }
    const ratio=canvas.width/canvas.clientWidth;
    ctx.setLineDash(dashed?[4*ratio,4*ratio]:[]);
    ctx.strokeStyle=color;ctx.lineWidth=ratio*1.7;ctx.stroke();ctx.setLineDash([]);
    if(!dashed){
      ctx.lineTo(x,bottom);ctx.lineTo(5,bottom);ctx.closePath();
      const fill=ctx.createLinearGradient(0,0,0,h);
      fill.addColorStop(0,MINT+'41');fill.addColorStop(1,MINT+'07');ctx.fillStyle=fill;ctx.fill();
    }
    ctx.beginPath();ctx.arc(x,y,Math.min(4.5,3*ratio),0,TAU);ctx.fillStyle=color;ctx.fill();
  }
  if(reference)curve(reference.frames,'#cbb1ff',true);
  curve(frames,MINT,false);
}
