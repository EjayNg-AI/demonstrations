"use strict";
// Screen coordinates: x right, y down, positive angles clockwise.
// A disk has inertia I = m r² / 2. Time in seconds, distance in drawing units.
const TAU = 2 * Math.PI, DEG = Math.PI / 180, PX = 515 / 9.81, H = 1 / 360;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const colors = ['#d047ff','#52f27c','#ff405c','#4c9bff','#ffdf48','#4ce9e7','#ff944f','#fa76b2'];
const initial = [
  [23.355,28.633,-35.795,57.421], [-25.297,26.833,150.549,112.799],
  [37.69,5.686,18.927,123.198], [53.059,22.458,128.7481,121.9123],
  [37.947,42.931,24.519,71.828]
];
const ballSpec = i => ({mass:1, color:colors[i%colors.length], speed:1, spin:0, size:1, heading:0});
function baseConfig() {
  return {
    pairFriction:.12, wallFriction:.16, pairBounce:.88, wallBounce:.88,
    gravity:9.81, direction:0, drag:.06, spinDrag:.10,
    count:5, radius:10, launch:1, spin:0, seed:0, colliding:true,
    balls:Array.from({length:24}, (_,i)=>ballSpec(i)),
    sides:6, rings:4, thickness:1.75, motor:1,
    walls:[1,-.9,.75,-.6].map((omega,i)=>({
      omega, angle:[-60,-45,-157.5,0][i], open:i===3?0:1, enabled:true, distance:[80,150,230,310][i]
    })),
    background:'#0e1114', stroke:'#c4cbd1', grid:true, trails:true, trailTime:.34,
    spinMarks:true, vectors:false, impacts:false, glow:true, stats:false,
    gravityArrow:false, vectorScale:1, zoom:1
  };
}
// Configurations include only inputs. Recreating one reproduces its starting state.
const presets = {
  'Balanced': {},
  'Original video': {pairFriction:0,wallFriction:0,grid:false,spinMarks:false,glow:false,trails:false,
    background:'#1a1a1a',stroke:'#d5d5d5',balls:['#cb29f9','#54ff6f','#ec2f4a','#5398f9','#f9dc4b'].map(color=>({color}))},
  'High friction': {pairFriction:.85,wallFriction:.95,pairBounce:.62,wallBounce:.66,motor:1.35,spin:8,count:8,seed:124},
  'Zero gravity': {gravity:0,drag:0,count:10,seed:102,launch:2.2,trailTime:.55,pairFriction:.03,wallFriction:.02},
  'Pinball': {count:14,radius:8,pairBounce:.96,wallBounce:.94,motor:1.7,sides:8,impacts:true,seed:84,launch:1.7},
  'Momentum transfer': {count:5,gravity:0,drag:0,spinDrag:0,rings:1,motor:0,pairBounce:1,wallBounce:1,pairFriction:0,wallFriction:0,seed:-1,glow:false,trailTime:.2}
};
function seeded(seed) {
  let state = seed>>>0;
  return () => ((state = (Math.imul(1664525,state)+1013904223)>>>0) / 4294967296);
}

class Ring {
  constructor(i,cfg) {
    this.i=i;
    this.r=cfg.walls[i].distance;
    this.spec=cfg.walls[i];
    this.angle=this.spec.angle*DEG;
    this.apothem=this.r*Math.cos(Math.PI/cfg.sides);
    this.half=this.r*Math.sin(Math.PI/cfg.sides);
    this.round=cfg.thickness/2;
    this.faces=[];
    this.skip=i===3?0:Math.min(cfg.sides-1,this.spec.open);
    for(let j=this.skip;j<cfg.sides;j++){
      const a=j*TAU/cfg.sides;
      this.faces.push({cos:Math.cos(a),sin:Math.sin(a),nx:0,ny:0});
    }
    this.turn(0,cfg);
  }
  turn(dt,cfg) {
    this.speed=this.spec.enabled ? this.spec.omega*cfg.motor : 0;
    this.angle+=dt*this.speed;
    const cos=Math.cos(this.angle),sin=Math.sin(this.angle);
    for(const f of this.faces) {
      f.nx=cos*f.cos-sin*f.sin;
      f.ny=sin*f.cos+cos*f.sin;
    }
  }
  collide(b,world) {
    const limit=b.r+this.round, d=b.x*b.x+b.y*b.y;
    if(d<(this.apothem-limit)**2 || d>(this.r+limit)**2) return false;
    let hit=false;
    for(const f of this.faces) {
      const height=b.x*f.nx+b.y*f.ny-this.apothem;
      if(Math.abs(height)>=limit) continue;
      const along=b.y*f.nx-b.x*f.ny;
      const end=along-clamp(along,-this.half,this.half);
      const d2=height*height+end*end;
      if(d2>=limit*limit) continue;
      const dist=Math.sqrt(d2);
      const nx=dist?(height*f.nx-end*f.ny)/dist:-f.nx;
      const ny=dist?(height*f.ny+end*f.nx)/dist:-f.ny;
      // Contact is on the surface of a rotating capsule, including its rounded tips.
      const px=b.x-nx*(dist-this.round),py=b.y-ny*(dist-this.round);
      const vx=b.vx+this.speed*py,vy=b.vy-this.speed*px;
      const normal=vx*nx+vy*ny;
      const e=normal < -6 ? world.cfg.wallBounce:0;
      if(normal<0) {
        const jn=-(1+e)*normal*b.mass;
        const slip=vy*nx-vx*ny-b.w*b.r;
        const bound=world.cfg.wallFriction*jn;
        // Cancel slip if possible, otherwise slide at the Coulomb limit.
        const jt=clamp(-slip/(b.inv+b.r*b.r*b.invI),-bound,bound);
        b.vx+=(nx*jn-ny*jt)*b.inv;
        b.vy+=(ny*jn+nx*jt)*b.inv;
        b.w-=jt*b.r*b.invI;
        if(normal < -10) world.impact(px,py,b.color);
      }
      const fix=(limit-dist)*(1+e)+1e-8;
      b.x+=nx*fix; b.y+=ny*fix;
      hit=true;
    }
    return hit;
  }
}

function collidePair(a,b,world) {
  const dx=b.x-a.x,dy=b.y-a.y,sum=a.r+b.r;
  const d2=dx*dx+dy*dy;
  if(d2>=sum*sum) return false;
  const dist=Math.sqrt(d2),nx=dist?dx/dist:1,ny=dist?dy/dist:0;
  const vx=b.vx-a.vx,vy=b.vy-a.vy;
  const normal=vx*nx+vy*ny, inv=a.inv+b.inv;
  const e=normal < -6 ? world.cfg.pairBounce:0;
  if(normal<0) {
    const jn=-(1+e)*normal/inv;
    // The two surfaces move oppositely for equal signed spins.
    const slip=vy*nx-vx*ny-a.w*a.r-b.w*b.r;
    const bound=world.cfg.pairFriction*jn;
    const jt=clamp(-slip/(inv+a.r*a.r*a.invI+b.r*b.r*b.invI),-bound,bound);
    const ix=nx*jn-ny*jt,iy=ny*jn+nx*jt;
    a.vx-=a.inv*ix; a.vy-=a.inv*iy;
    b.vx+=b.inv*ix; b.vy+=b.inv*iy;
    a.w-=jt*a.r*a.invI; b.w-=jt*b.r*b.invI;
    if(normal < -10) world.impact(a.x+nx*a.r,a.y+ny*a.r,b.color);
  }
  const fix=((sum-dist)*(1+e)+1e-8)/inv;
  a.x-=nx*fix*a.inv; a.y-=ny*fix*a.inv;
  b.x+=nx*fix*b.inv; b.y+=ny*fix*b.inv;
  return true;
}

class World {
  constructor(cfg) {
    this.cfg=cfg;
    this.reset();
  }
  reset() {
    const c=this.cfg;
    this.ticks=0; this.hits=0; this.flashes=[];
    // Ring 4 is always the enclosing boundary. Keep inner motors in their slots.
    this.rings=[0,1,2,3].filter(i=>i<c.rings-1||i===3).map(i=>new Ring(i,c));
    this.balls=[];
    const rng=seeded(c.seed||9);
    for(let i=0;i<c.count;i++) {
      const spec=c.balls[i],r=clamp(c.radius*spec.size,5,15);
      let x,y,vx,vy;
      if(c.seed===-1) {
        // A row of disks and one moving striker for a momentum-transfer experiment.
        x=(i-(c.count-1)/2)*(2*r+.2)-(i===0?38:0); y=0;
        vx=i===0?200:0; vy=0;
      } else if(!c.seed&&i<initial.length&&r<=10&&c.thickness<=2) {
        [x,y,vx,vy]=initial[i];
      } else {
        const theta=rng()*TAU, speed=80+145*rng();
        vx=Math.cos(theta)*speed; vy=Math.sin(theta)*speed;
        x=y=0;
      }
      if(!this.free(x,y,r)) [x,y]=this.spawn(r,rng);
      const cos=Math.cos(spec.heading*DEG),sin=Math.sin(spec.heading*DEG);
      const b={x,y,r,vx:(vx*cos-vy*sin)*c.launch*spec.speed,vy:(vx*sin+vy*cos)*c.launch*spec.speed,
        phase:0,w:c.spin+spec.spin,trail:[],index:i};
      this.material(b);
      this.balls.push(b);
    }
    this.minRadius=Math.min(...this.balls.map(b=>b.r));
  }
  material(b) {
    const spec=this.cfg.balls[b.index];
    b.mass=spec.mass; b.inv=1/b.mass; b.invI=2*b.inv/(b.r*b.r); b.color=spec.color;
  }
  free(x,y,r) {
    if(Math.hypot(x,y)>310*Math.cos(Math.PI/this.cfg.sides)-r-this.cfg.thickness/2-1) return false;
    for(const other of this.balls) if(Math.hypot(x-other.x,y-other.y)<other.r+r+.01) return false;
    for(const ring of this.rings) for(const f of ring.faces){
      const h=x*f.nx+y*f.ny-ring.apothem;
      if(Math.abs(h)>r+ring.round+.05) continue;
      const u=Math.max(0,Math.abs(y*f.nx-x*f.ny)-ring.half);
      if(h*h+u*u<(r+ring.round+.05)**2)return false;
    }
    return true;
  }
  spawn(r,rng) {
    for(let i=0;i<3000;i++) {
      const theta=rng()*TAU, rho=Math.sqrt(rng())*Math.min(248,64+Math.floor(i/55)*42);
      const x=rho*Math.cos(theta),y=rho*Math.sin(theta);
      if(this.free(x,y,r))return [x,y];
    }
    // Fallback grid for dense configurations.
    for(let x=-240;x<241;x+=5)for(let y=-240;y<241;y+=5) if(this.free(x,y,r))return [x,y];
    throw new Error('No room for another ball');
  }
  impact(x,y,color) {
    this.hits++;
    if(this.cfg.impacts&&this.flashes.length<80)this.flashes.push({x,y,color,t:this.ticks});
  }
  step() {
    const c=this.cfg;
    let vmax2=0,wallSpeed=0;
    for(const b of this.balls) vmax2=Math.max(vmax2,b.vx*b.vx+b.vy*b.vy);
    for(const ring of this.rings)wallSpeed=Math.max(wallSpeed,Math.abs(ring.spec.omega*c.motor)*ring.r);
    const n=Math.max(1,Math.ceil((Math.sqrt(vmax2)+wallSpeed)*H/(this.minRadius*.43)));
    for(let i=0;i<n;i++)this.advance(H/n);
    this.ticks++;
    if(this.ticks%6===0) {
      for(const b of this.balls) {
        if(c.trails) b.trail.push([b.x,b.y]);
        while(b.trail.length>Math.round(60*c.trailTime))b.trail.shift();
      }
      if(this.flashes.length) this.flashes=this.flashes.filter(f=>this.ticks-f.t<64);
    }
  }
  advance(dt) {
    const c=this.cfg;
    for(const ring of this.rings) ring.turn(dt,c);
    const gx=Math.sin(c.direction*DEG)*c.gravity*PX,gy=Math.cos(c.direction*DEG)*c.gravity*PX;
    // Exact linear drag integration. The zero-drag limit is ballistic motion.
    const travel=c.drag ? -Math.expm1(-c.drag*dt)/c.drag:dt;
    const fall=c.drag ? (dt-travel)/c.drag:dt*dt/2;
    const spinTravel=c.spinDrag ? -Math.expm1(-c.spinDrag*dt)/c.spinDrag:dt;
    for(const b of this.balls) {
      b.x+=b.vx*travel+gx*fall; b.y+=b.vy*travel+gy*fall;
      b.vx+=travel*(gx-c.drag*b.vx); b.vy+=travel*(gy-c.drag*b.vy);
      b.phase=(b.phase+b.w*spinTravel)%TAU;
      b.w*=1-c.spinDrag*spinTravel;
    }
    for(let pass=0;pass<32;pass++) {
      let hit=false;
      for(let i=0;i<this.balls.length;i++) {
        const b=this.balls[i];
        for(const ring of this.rings)if(ring.collide(b,this))hit=true;
        if(c.colliding)for(let j=0;j<i;j++)if(collidePair(this.balls[j],b,this))hit=true;
      }
      if(!hit)return;
    }
    // Prioritize the rigid boundary when a crowded contact chain hasn't converged.
    const outer=this.rings[this.rings.length-1];
    for(const b of this.balls)outer.collide(b,this);
  }
  readings() {
    let energy=0,speed=0,spin=0;
    for(const b of this.balls){
      const v=Math.hypot(b.vx,b.vy)/PX;
      energy+=.5*b.mass*v*v+.5*b.w*b.w/(b.invI*PX*PX);
      speed+=v; spin+=Math.abs(b.w);
    }
    return {energy,speed:speed/this.balls.length,spin:spin/this.balls.length};
  }
}
