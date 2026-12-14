"use strict";
const $=id=>document.getElementById(id);
const icons={
 layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 bookmark:'<path d="M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4z"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 upload:'<path d="M12 16V3M7 8l5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 camera:'<path d="M2 8q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2z"/><circle cx="12" cy="13" r="4"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14m0 3h.01"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>',
 activity:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 collapse:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 reset:'<path d="M3.5 10a8.7 8.7 0 1 1 1.8 8M3.5 4v6h6"/>',
 pause:'<path d="M8.5 5v14m7-14v14" stroke-width="3.6"/>',
 play:'<path d="M7 4 20 12 7 20Z" fill="currentColor" stroke-width="1.4"/>',
 step:'<path d="m5 5 10 7-10 7z" fill="currentColor" stroke-width=".8"/><path d="M18 5v14" stroke-width="2.5"/>',
 sliders:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 balls:'<circle cx="12" cy="6.5" r="4"/><circle cx="6.5" cy="16" r="4"/><circle cx="17.5" cy="16" r="4"/>',
 polygon:'<path d="M12 2 21 7v10l-9 5-9-5V7z"/>',
 eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 friction:'<path d="M3 14h18M4 20l3-3m3 3 3-3m3 3 3-3M9 5h12v6H9zM3 6h3M4 10h2"/>',
 bounce:'<path d="M2 5Q6 6 10 17 15 3 20 9M3 21h18"/><circle cx="19" cy="8" r="2.7" fill="var(--surface)"/>',
 orbit:'<circle cx="12" cy="12" r="7.3"/><path d="M6 8.5C-8 15 9 21 21 13c2-2 1-4-3-4"/>',
 info:'<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5m0-9h.02"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 random:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 7.5h.01m9 9h.01M12 12h.01m4.5-4.5h.01m-9 9h.01" stroke-width="2.6"/>',
 spin:'<path d="M20 12a8 8 0 1 1-2.6-5.9M18 2v5h-5"/><circle cx="12" cy="12" r="2"/>',
 palette:'<path d="M12 2a10 10 0 0 0 0 20c3 0 1-3 1-4 0-4 9 .5 9-6A10 10 0 0 0 12 2Z"/><path d="M7 10h.1m4-4h.1m5 2h.1M7 15h.1" stroke-width="2.6"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false});
let geom={cx:0,cy:0,scale:1},dpr=1,dotPattern,aim=null,hover=-1,highlight=-1;
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  dpr=Math.min(Math.max(devicePixelRatio||1,1.25),2.5,3200/Math.max(w,h));
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const tile=document.createElement('canvas');
  tile.width=tile.height=Math.round(23*dpr);
  const dot=tile.getContext('2d');
  dot.fillStyle='rgba(152,174,195,.17)';dot.beginPath();dot.arc(tile.width/2,tile.height/2,.85*dpr,0,TAU);dot.fill();
  dotPattern=ctx.createPattern(tile,'repeat');
  draw();
}
function line(x,y,u,v){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function circle(x,y,r,stroke=false){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);stroke?ctx.stroke():ctx.fill();
}
function vector(x,y,dx,dy,color,width=2){
  const d=Math.hypot(dx,dy);
  if(d<2)return;
  const ax=dx/d,ay=dy/d,size=Math.min(d*.45,7);
  ctx.strokeStyle=color;ctx.lineWidth=width;
  line(x,y,x+dx,y+dy);
  for(const s of [-1,1])line(x+dx,y+dy,x+dx-size*(ax+s*ay*.6),y+dy-size*(ay-s*ax*.6));
}
function draw(){
  const w=canvas.width,h=canvas.height,c=world.cfg;
  const bottom=parseFloat(getComputedStyle($('stage')).getPropertyValue('--foot'))*dpr;
  const top=bottom===0?0:Math.min(51*dpr,h*.13);
  const scale=Math.min(w/675,(h-top-bottom)/664)*c.zoom;
  const cx=w/2,cy=(h+top-bottom)/2;
  if(scale<=0)return;
  geom={cx,cy,scale};
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle=c.background;ctx.fillRect(0,0,w,h);
  if(c.grid&&dotPattern){ctx.fillStyle=dotPattern;ctx.fillRect(0,0,w,h);}
  ctx.setTransform(scale,0,0,scale,cx,cy);
  ctx.lineCap=ctx.lineJoin='round';
  for(const ring of world.rings){
    ctx.strokeStyle=ring.i===highlight?'#66e4c0':c.stroke;
    ctx.lineWidth=Math.max(c.thickness,1/scale);
    const a=ring.apothem,l=ring.half,f=ring.faces[0];
    ctx.beginPath();
    ctx.moveTo(a*f.nx+l*f.ny,a*f.ny-l*f.nx);
    for(const face of ring.faces)ctx.lineTo(a*face.nx-l*face.ny,a*face.ny+l*face.nx);
    if(!ring.skip)ctx.closePath();
    ctx.stroke();
  }
  if(c.trails) for(const b of world.balls) {
    const n=b.trail.length;
    ctx.strokeStyle=b.color;
    for(let j=1;j<n;j++) {
      const t=j/n;
      ctx.globalAlpha=t*t*.42;
      ctx.lineWidth=b.r*(.15+1.22*t);
      line(...b.trail[j-1],...b.trail[j]);
    }
    ctx.globalAlpha=1;
  }
  for(const b of world.balls) {
    ctx.fillStyle=b.color;
    if(c.glow){ctx.shadowColor=b.color+'60';ctx.shadowBlur=scale*b.r*1.35;}
    circle(b.x,b.y,b.r);
    ctx.shadowBlur=0;
    if(c.spinMarks) {
      ctx.fillStyle='rgba(12,18,26,.65)';
      circle(b.x+.57*b.r*Math.cos(b.phase),b.y+.57*b.r*Math.sin(b.phase),b.r*.18);
    }
    if(hover===b.index||aim?.ball===b||(tab==='Balls'&&selected===b.index)) {
      ctx.strokeStyle='#fff';ctx.lineWidth=1.5;circle(b.x,b.y,b.r+4,true);
    }
    if(c.vectors)vector(b.x,b.y,b.vx*.18*c.vectorScale,b.vy*.18*c.vectorScale,b.color);
  }
  if(c.impacts)for(const f of world.flashes) {
    const age=(world.ticks-f.t)/64;
    ctx.globalAlpha=clamp(1-age,0,1);ctx.strokeStyle=f.color;ctx.lineWidth=1.65;
    circle(f.x,f.y,2+age*14,true);
  }
  ctx.globalAlpha=1;
  if(c.gravityArrow)vector(0,0,Math.sin(c.direction*DEG)*c.gravity*5,Math.cos(c.direction*DEG)*c.gravity*5,'#acc5d6');
  if(aim)vector(aim.ball.x,aim.ball.y,aim.dx,aim.dy,'#fff',2.25);
}
let historyData=[],lastRead=-1;
function measurements(force=false) {
  $('clock').textContent=clockText(world.ticks);
  if(tab==='Balls'&&$('ballReadout')){
    const b=world.balls[selected];
    $('ballReadout').textContent=b.r.toFixed(1)+' px radius  ·  '+(Math.hypot(b.vx,b.vy)/PX).toFixed(1)+' m/s  ·  '+b.w.toFixed(1)+' rad/s';
  }
  if(!cfg.stats||(!force&&world.ticks-lastRead<30))return;
  const m=world.readings();
  $('energy').textContent=m.energy.toFixed(1)+' J';
  $('speed').textContent=m.speed.toFixed(2)+' m/s';
  $('rpm').textContent=m.spin.toFixed(1)+' rad/s';
  $('hits').textContent=world.hits;
  if(lastRead!==world.ticks)historyData.push(m.energy);
  lastRead=world.ticks;
  if(historyData.length>100)historyData.shift();
  const plot=$('plot').getContext('2d'),max=Math.max(...historyData,1);
  plot.clearRect(0,0,320,74);plot.beginPath();
  historyData.forEach((sample,i)=>plot.lineTo(320-(historyData.length-i-1)*3.21,70-sample/max*64));
  plot.strokeStyle='#66e4c0';plot.lineWidth=2.5;plot.stroke();
  plot.lineTo(320,74);plot.lineTo(320-(historyData.length-1)*3.21,74);plot.fillStyle='#66e4c01c';plot.fill();
}
function clockText(ticks){
  const tenths=Math.floor(ticks/36),fmt=x=>String(x).padStart(2,'0');
  return fmt(Math.floor(tenths/600))+':'+fmt(Math.floor(tenths/10)%60)+'.'+tenths%10;
}
