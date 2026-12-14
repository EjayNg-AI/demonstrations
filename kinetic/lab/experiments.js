"use strict";
// Companion experiments share the original disk solver and unmodified presets.
const FPS=60, SECONDS=15, END=FPS*SECONDS;
const experiments={
  twins:{
    title:'Twin paths',icon:'twins',question:'How much can one tiny change matter?',
    intro:'Two copies start together. Turn just one launch in the second copy and watch collisions spread the difference.',
    key:['Original','Altered'],chart:'RMS separation',unit:'m',digits:2,
    extras:['First 1 m gap','Furthest pair'],
    controls:[
      ['offset','Launch offset','°',[0,.001,.01,.1,.5,1,5,15],.1],
      ['motor','Wall speed','×',[0,2,.05],1],
      ['bounce','Restitution','',[.5,1,.01],.94]
    ],
    note:'Set the offset to 0° as a check. Every corresponding pair should stay together for the full 15 seconds.',
    method:'The orange run rotates the velocity of ball 1. The chart shows the root mean square (RMS) distance between matching balls, in metres. The first crossing uses that same average. The furthest pair is the largest current gap. This measures sensitivity over one launch, not a mathematical proof of chaos.'
  },
  rotors:{
    title:'Flywheels',icon:'rotors',question:'Can the balls slow the walls down?',
    intro:'Switch off the motors. Each wall coasts on a fixed axle and exchanges energy with the balls at impact.',
    key:['Balls','Free walls'],chart:'Ball energy',unit:'J',digits:1,
    extras:['Wall energy','Total change'],
    controls:[
      ['inertia','Rim mass',' kg',[.5,12,.5],2],
      ['motor','Initial spin','×',[-2,2,.05],1],
      ['launch','Launch speed','×',[0,3,.05],1.7]
    ],
    note:'Start the walls at 0×. Off-centre impacts make the walls turn even with perfectly smooth contacts.',
    method:'Each wall has the inertia of its rim mass at its vertex radius, I = MR². Normal impulses act on the disk and the wall with opposite signs. Restitution is 1, with no gravity, friction or drag. Total change compares combined kinetic energy with the launch. Very slow disk pairs still lose energy to the original solver’s settling rule.'
  },
  gates:{
    title:'Gate race',icon:'gates',question:'How fast can twelve balls get out?',
    intro:'All twelve start in the centre. Each scores once when it clears the third wall, even if it falls back inside.',
    key:['In transit','Cleared'],chart:'Balls through',unit:'/ 12',digits:0,max:12,
    extras:['First out','Sixth out'],
    controls:[
      ['motor','Wall speed','×',[-2,2,.05],1],
      ['open','Missing sides','',[0,3,1],1],
      ['gravity','Gravity',' m/s²',[0,18,.5],6],
      ['align','Start with gaps facing down','toggle',[],false]
    ],
    note:'Set wall speed to 0× and try aligning the gaps. The dashed circle marks the finish for each ball’s centre.',
    method:'Crossing requires the whole disk to clear the outer radius of wall 3, including its thickness. We check after each 1/360 s tick. The outermost wall always stays closed. A dash means the threshold has not yet been reached.'
  },
  mix:{
    title:'Mixing',icon:'mix',question:'Do more collisions mix the colours faster?',
    intro:'Teal starts on the left and orange on the right. Watch the colour balance in twelve equal sectors.',
    key:['Left group','Right group'],chart:'Local balance',unit:'%',digits:1,max:100,
    extras:['Impacts','Mean speed'],
    controls:[
      ['count','Ball count','',[16,240,16],144],
      ['motor','Wall speed','×',[0,2,.05],1],
      ['elastic','Restitution','',[.65,1,.01],.97],
      ['pairs','Ball collisions','toggle',[],true]
    ],
    note:'Switch off mutual collisions to isolate the walls’ effect. Random mixing still leaves small local imbalances.',
    method:'In each sector we count twice the smaller group, then divide the sum by the number of balls. A score of 100% means equal colour counts within every occupied sector. This measure ignores radial segregation. The outer ticks show the local colour mix.'
  },
  ink:{
    title:'Light trails',icon:'ink',question:'What pattern does a moving wall draw?',
    intro:'Launch a ring of coloured tracers into a central spring field. Each reflection breaks a little more symmetry.',
    key:['Tracer paths'],chart:'Mean speed',unit:'m/s',digits:2,
    extras:['Impacts','Mean radius'],
    controls:[
      ['spring','Spring strength',' s⁻²',[0,12,.25],4],
      ['motor','Wall speed','×',[-2,2,.05],.45],
      ['exposure','Exposure',' s',[.25,15,.25],5],
      ['sides','Polygon sides','',[6,12,1],8]
    ],
    note:'Pause and scrub to compose a print. Export a square image with the trails and walls at that instant.',
    method:'Each tracer feels acceleration −k times its position from the centre. A half kick on each side of the drift approximates this force. The tracers pass through one another and reflect from moving walls. Exposure controls the visible history only.'
  }
};
function defaults(mode){
  return Object.fromEntries(experiments[mode].controls.map(([key,,,,value])=>[key,value]));
}

// A frictionless wall on a bearing. Its speed is a state variable, not a motor target.
class Flywheel extends Ring {
  constructor(i,c,mass){
    super(i,c);
    this.inertia=mass*this.r*this.r;
  }
  turn(dt,c){
    // The parent constructor makes the first call, before speed is initialized.
    if(this.speed===undefined) return super.turn(dt,c);
    this.angle+=dt*this.speed;
    const cos=Math.cos(this.angle),sin=Math.sin(this.angle);
    for(const f of this.faces){
      f.nx=cos*f.cos-sin*f.sin; f.ny=sin*f.cos+cos*f.sin;
    }
  }
  collide(b,world){
    const L=b.r+this.round,d2=b.x*b.x+b.y*b.y;
    if(d2<(this.apothem-L)**2||d2>(this.r+L)**2)return false;
    let hit=false;
    for(const f of this.faces){
      const h=b.x*f.nx+b.y*f.ny-this.apothem;
      if(Math.abs(h)>=L)continue;
      const along=b.y*f.nx-b.x*f.ny,u=along-clamp(along,-this.half,this.half);
      const dist=Math.hypot(h,u);
      if(dist>=L)continue;
      const nx=dist?(h*f.nx-u*f.ny)/dist:-f.nx,ny=dist?(h*f.ny+u*f.nx)/dist:-f.ny;
      // Cross product of the contact point and normal is constant along the normal.
      const arm=b.x*ny-b.y*nx;
      const normal=b.vx*nx+b.vy*ny-this.speed*arm;
      if(normal<0){
        const impulse=-2*normal/(b.inv+arm*arm/this.inertia);
        b.vx+=nx*impulse*b.inv; b.vy+=ny*impulse*b.inv;
        this.speed-=arm*impulse/this.inertia;
        if(normal < -10)world.impact(b.x-nx*b.r,b.y-ny*b.r,b.color);
      }
      b.x+=nx*(L-dist+1e-8); b.y+=ny*(L-dist+1e-8);hit=true;
    }
    return hit;
  }
}
function wallEnergy(world){
  return world.rings.reduce((sum,r)=>sum+.5*r.inertia*r.speed*r.speed,0)/(PX*PX);
}
class CoastingWorld extends World {
  step(){
    // Use actual rim speeds when bounding travel, including after recoil.
    const rim=Math.max(...this.rings.map(r=>Math.abs(r.speed)*r.r));
    const speed=Math.max(...this.balls.map(b=>Math.hypot(b.vx,b.vy)));
    const n=Math.max(1,Math.ceil((speed+rim)*H/(this.minRadius*.43)));
    for(let i=0;i<n;i++)this.advance(H/n);
    this.ticks++;
  }
}

class SpringWorld extends World {
  advance(dt){
    const k=this.cfg.spring*dt*.5;
    const kick=()=>{for(const b of this.balls){ b.vx-=k*b.x; b.vy-=k*b.y; }};
    kick();super.advance(dt);kick();
  }
}

// Mixing uses equal-size disks. Store earlier disks in linked lists by cell,
// rebuilding on every solver pass because corrections can move neighbouring disks.
class CrowdWorld extends World {
  constructor(c){
    super(c);
    this.cells=new Int32Array(68*68);
    this.next=new Int32Array(c.count);
  }
  resolvePairs(){
    const heads=this.cells,next=this.next,balls=this.balls;
    heads.fill(-1);
    let hit=false;
    for(let i=0;i<balls.length;i++){
      const b=balls[i],cell=34+Math.floor(b.x/10)+68*(34+Math.floor(b.y/10));
      for(let row=cell-68;row<=cell+68;row+=68){
        for(let k=row-1;k<=row+1;k++){
          for(let j=heads[k];j>=0;j=next[j])if(collidePair(balls[j],b,this))hit=true;
        }
      }
      next[i]=heads[cell];heads[cell]=i;
    }
    return hit;
  }
  advance(dt){
    // This experiment has zero gravity and drag. Disk radius = 5, cell width = 10.
    const c=this.cfg;
    for(const ring of this.rings)ring.turn(dt,c);
    for(const b of this.balls){
      b.x+=b.vx*dt; b.y+=b.vy*dt; b.phase=(b.phase+b.w*dt)%TAU;
    }
    for(let pass=0;pass<32;pass++){
      let hit=false;
      for(const b of this.balls)for(const r of this.rings)if(r.collide(b,this))hit=true;
      if(c.colliding&&this.resolvePairs())hit=true;
      if(!hit)return;
    }
    for(const b of this.balls)this.rings.at(-1).collide(b,this);
  }
}
function arrange(world,seed,mode){
  const random=seeded(seed+1729),balls=world.balls;
  const velocities=seeded(seed^0xa53c29b1);
  const rotation=random()*TAU;
  world.balls=[];
  for(const b of balls){
    if(mode==='ink'){
      const a=rotation+TAU*b.index/balls.length;
      b.x=42*Math.cos(a); b.y=42*Math.sin(a);
      b.vx=360*Math.cos(a+1.21); b.vy=360*Math.sin(a+1.21);
    }else{
      if(mode==='gates'){
        // Keep velocities identical across changes in the number of openings.
        const v=(80+145*velocities())*world.cfg.launch,angle=TAU*velocities();
        b.vx=v*Math.cos(angle);b.vy=v*Math.sin(angle);
      }
      // Rejection sampling with a cap. Gate starts stay fully inside wall 1.
      const radius=mode==='gates'?59:252;
      let placed=false;
      for(let i=0;i<4000;i++){
        const rho=radius*Math.sqrt(random()),a=TAU*random();
        b.x=rho*Math.cos(a);b.y=rho*Math.sin(a);
        if(mode==='mix' && ((b.index%2===0)!==(b.x<0)))continue;
        if(world.free(b.x,b.y,b.r)){placed=true;break;}
      }
      if(!placed)throw Error('Could not place disk '+b.index);
    }
    world.balls.push(b);
  }
}
function launch(mode,p,seed){
  const c=Object.assign(baseConfig(),{
    seed, count:9, radius:9, trails:false, launch:1.85, motor:p.motor,
    gravity:0, drag:0, spinDrag:0, pairBounce:.96,wallBounce:.96,
    pairFriction:.025,wallFriction:.025
  });
  let Type=World;
  switch(mode){
    case 'twins':
      Object.assign(c,{gravity:2.4,drag:.06,spinDrag:.1,pairBounce:p.bounce,wallBounce:p.bounce});break;
    case 'rotors':
      Type=CoastingWorld;
      Object.assign(c,{count:12,launch:p.launch,pairFriction:0,wallFriction:0,pairBounce:1,wallBounce:1});break;
    case 'gates':
      Object.assign(c,{count:12,radius:7,gravity:p.gravity,drag:.055,launch:1.15,pairBounce:.88,wallBounce:.88});
      for(const w of c.walls.slice(0,3)){
        w.open=p.open;
        if(p.align&&p.open)w.angle=90-(p.open-1)*180/c.sides;
      }
      break;
    case 'mix':
      Type=CrowdWorld;
      Object.assign(c,{count:p.count,radius:5,colliding:p.pairs,launch:1.6,pairBounce:p.elastic,wallBounce:p.elastic,
        balls:Array.from({length:p.count},(_,i)=>ballSpec(i))});
      break;
    case 'ink':
      Type=SpringWorld;
      Object.assign(c,{count:18,radius:5,colliding:false,spring:p.spring,sides:p.sides,wallFriction:0,wallBounce:.99});
      break;
  }
  const a=new Type(c);
  if(mode==='rotors')a.rings=a.rings.map(r=>new Flywheel(r.i,c,p.inertia));
  arrange(a,seed,mode);
  return a;
}
function mixScore(balls){
  const left=new Uint16Array(12),right=new Uint16Array(12);
  for(const b of balls){
    const sector=Math.floor((Math.atan2(b.y,b.x)+TAU)*12/TAU)%12;
    (b.index%2?right:left)[sector]++;
  }
  let balanced=0;
  const ratio=Array.from(left,(n,i)=>{
    balanced+=2*Math.min(n,right[i]);
    return n+right[i]? n/(n+right[i]):-1;
  });
  return {value:100*balanced/balls.length,ratio};
}
class Trial {
  constructor(mode,params=defaults(mode),seed=42){
    this.mode=mode;this.params={...params};this.seed=seed;
    this.a=launch(mode,params,seed);
    if(mode==='twins'){
      this.b=launch(mode,params,seed);
      const ball=this.b.balls[0],{vx,vy}=ball,angle=params.offset*DEG;
      ball.vx=vx*Math.cos(angle)-vy*Math.sin(angle);
      ball.vy=vx*Math.sin(angle)+vy*Math.cos(angle);
    }
    this.crossings=[];this.clear=0;
    if(mode==='rotors')this.initialEnergy=this.a.readings().energy+wallEnergy(this.a);
    this.frames=[this.sample()];
  }
  tick(){
    const a=this.a;
    a.step();
    if(this.b)this.b.step();
    if(this.mode==='gates'){
      for(const b of a.balls){
        if((this.clear&(1<<b.index))===0&&Math.hypot(b.x,b.y)>a.rings[2].r+a.rings[2].round+b.r){
          this.clear|=1<<b.index;this.crossings.push(a.ticks*H);
        }
      }
    }
  }
  sample(){
    const a=this.a,balls=a.balls;
    const points=new Float32Array(balls.length*(this.b?6:3));
    let i=0;
    for(const w of this.b?[a,this.b]:[a])for(const b of w.balls){
      points[i++]=b.x;points[i++]=b.y;points[i++]=b.phase;
    }
    const frame={points,angles:a.rings.map(r=>r.angle),speeds:a.rings.map(r=>r.speed),hits:a.hits};
    let value,first,second;
    switch(this.mode){
      case 'twins':{
        const gaps=balls.map((b,j)=>Math.hypot(b.x-this.b.balls[j].x,b.y-this.b.balls[j].y)/PX);
        value=Math.sqrt(gaps.reduce((s,g)=>s+g*g,0)/balls.length);
        if(value>=1&&!this.crossings.length)this.crossings.push(a.ticks*H);
        first=this.crossings[0];second=Math.max(...gaps);break;
      }
      case 'rotors':
        value=a.readings().energy;first=wallEnergy(a);
        second=this.initialEnergy?100*(value+first-this.initialEnergy)/this.initialEnergy:0;break;
      case 'gates':
        frame.clear=this.clear;value=this.crossings.length;first=this.crossings[0];second=this.crossings[5];break;
      case 'mix':{
        const score=mixScore(balls);frame.ratio=score.ratio;value=score.value;first=a.hits;second=a.readings().speed;break;
      }
      case 'ink':
        value=a.readings().speed;first=a.hits;
        second=balls.reduce((r,b)=>r+Math.hypot(b.x,b.y),0)/balls.length/PX;break;
    }
    return {...frame,value,first,second};
  }
  advance(){
    if(this.frames.length>END)return;
    for(let i=0;i<6;i++)this.tick();
    this.frames.push(this.sample());
  }
  to(index){
    while(this.frames.length<=Math.min(index,END))this.advance();
    return this.frames[index];
  }
}
