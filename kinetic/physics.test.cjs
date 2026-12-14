// Run with node physics.test.cjs. No external dependencies.
const assert=require('node:assert/strict'),fs=require('fs');
const {baseConfig,World,H,Ring,collidePair,initial,presets}=new Function(fs.readFileSync(require('node:path').join(__dirname,'dist','physics.js'),'utf8')+';return {baseConfig,World,H,Ring,collidePair,initial,presets};')();

const almost=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y);
for(let friction of [0,.01,.2,1.5]){
  const c=baseConfig(),s=new World(c);
  c.wallFriction=friction;
  const r=s.rings[3],b=s.balls[0];
  r.angle=0;r.turn(0,c);
  Object.assign(b,{x:r.apothem-r.round-b.r+.01,y:25,vx:300,vy:0});
  const vwall=-r.speed*b.y;
  r.collide(b,s);
  almost(b.vx-vwall,-(300-vwall)*c.wallBounce);
  almost(b.vy, -Math.min(friction*1.88*(300-vwall), Math.abs(r.speed)*(r.apothem-r.round)/3));
  almost(b.w,2*b.vy/b.r);
  almost(r.speed,-.6);
  const [p,q]=s.balls.slice(1,3);
  c.pairFriction=friction;
  Object.assign(p,{x:0,y:0,vx:100,vy:70});Object.assign(q,{x:19.99,y:0,vx:-40,vy:0});
  c.balls[2].mass=2;s.material(q);
  collidePair(p,q,s);
  almost(p.vx+2*q.vx,20);
  almost(p.vy+2*q.vy,70);
  almost(q.vx-p.vx,140*.88);
  almost(q.vy*2,Math.min(140*1.88/1.5*friction,70/4.5));
  almost(p.w,2*q.w);
  console.log(friction,'wall tangential, spin',b.vy,b.w,'pair tangential, spin',q.vy,q.w);
}
function run(c,seconds){
 const s=new World(c),starts=s.rings.map(r=>r.angle),outer=s.rings.at(-1);
 let gap=100,min=10000,peak=0;
 for(let i=0;i<seconds*360;i++){
   s.step();
   for(let b of s.balls) {
     peak=Math.max(peak,b.vx*b.vx+b.vy*b.vy);
     for(const f of outer.faces)gap=Math.min(gap,outer.apothem-b.x*f.nx-b.y*f.ny-b.r-outer.round);
     for(let j=0;j<b.index;j++){
       const a=s.balls[j];min=Math.min(min,Math.hypot(b.x-a.x,b.y-a.y)-b.r-a.r);
     }
   }
   
 }
 console.log({seconds,count:c.count,gap,min,peak:Math.sqrt(peak),hits:s.hits});
 assert(gap>=-.001 && min>=-.01 && Number.isFinite(peak));
 s.rings.forEach((r,j)=>almost(r.angle,starts[j]+seconds*r.spec.omega*c.motor,.000001));
}
run(baseConfig(),600);
run(Object.assign(baseConfig(),{count:24,radius:15,thickness:5,gravity:25,wallFriction:1,pairFriction:.5,motor:2,launch:3,spin:10}),60);
run(Object.assign(baseConfig(),{count:24,radius:5,thickness:.5,gravity:10,wallFriction:.05,pairFriction:.01,motor:2,launch:4,spin:10}),60);
run(Object.assign(baseConfig(),presets['Zero gravity']),120);

const cradle=new World(Object.assign(baseConfig(),presets['Momentum transfer']));
const start=cradle.readings().energy;
for(let i=0;i<180;i++)cradle.step();
almost(cradle.balls.at(-1).vx,200);
almost(cradle.readings().energy,start);
console.log('Momentum transfer and kinetic energy verified.');
