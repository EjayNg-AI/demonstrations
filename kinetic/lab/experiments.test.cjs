const assert=require('node:assert/strict');
const {Trial,defaults,experiments,END,FPS,launch,mixScore}=require('./engine.cjs');
const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps,a+' differs from '+b);
function trial(key,overrides={},seed=42){
  return new Trial(key,{...defaults(key),...overrides},seed);
}
function verify(run){
  for(let i=0;i<=END;i++){
    const f=run.to(i);
    assert(Number.isFinite(f.value)&&f.points.every(Number.isFinite));
    for(const w of [run.a,run.b].filter(Boolean)){
      const outer=w.rings.at(-1);
      for(const b of w.balls)for(const face of outer.faces){
        assert(b.x*face.nx+b.y*face.ny+b.r+outer.round<=outer.apothem+.001,'wall breach in '+run.mode);
      }
    }
  }
  assert.equal(run.frames.length,END+1);
  assert.equal(run.a.ticks,END*6);
}
for(const mode of Object.keys(experiments)){
  const t=trial(mode);
  verify(t);
  assert.deepEqual(t.to(3*FPS),trial(mode).to(3*FPS),'deterministic replay in '+mode);
  console.log(mode,'finite states, enclosure and repeatability passed');
}
const control=trial('twins',{offset:0});
control.to(END);assert(control.frames.every(f=>f.value===0&&f.first===undefined));
assert(trial('twins').to(END).first>0);

const free=trial('rotors',{motor:0});
near(free.to(0).first,0);
assert(free.to(END).first>0);
for(const frame of free.frames)assert(Math.abs(frame.second)<.01);
verify(trial('rotors',{launch:3,inertia:.5,motor:-2}));
const still=trial('rotors',{motor:0,launch:0}).to(END);
assert.equal(still.value+still.first+still.second,0);
// Analytic off-centre impact on a stationary vertical face.
const w=free.a,r=w.rings[3],b=w.balls[0];
r.angle=0;r.speed=0;r.turn(0,w.cfg);
Object.assign(b,{x:r.apothem-r.round-b.r+.01,y:75,vx:300,vy:0});
const j=600/(b.inv+b.y**2/r.inertia);
assert(r.collide(b,w));
near(b.vx,300-j*b.inv);near(r.speed,-75*j/r.inertia);
near(b.vx+r.speed*b.y,-300);
near(.5*(b.mass*b.vx**2+r.inertia*r.speed**2),.5*b.mass*300**2);

const closed=trial('gates',{open:0,gravity:18,motor:2});
const gates=trial('gates',{open:2});
assert.deepEqual(closed.a.balls,gates.a.balls,'openings must not change the starting disks');
assert.equal(closed.to(END).value,0);
gates.to(END);
assert(gates.frames.every((f,i,fs)=>f.value<=12&&(!i||f.value>=fs[i-1].value)));
assert.equal(gates.crossings.length,gates.frames.at(-1).value);

const mix=trial('mix',{count:240,motor:2});
assert.equal(mix.frames[0].value,0);
verify(mix);
assert(mix.frames.every(f=>f.value>=0&&f.value<=100));
assert.equal(mixScore([{x:1,y:0,index:0},{x:2,y:0,index:1}]).value,100);
const crowd=launch('mix',{...defaults('mix'),count:16},42);
crowd.balls=crowd.balls.slice(0,2);
Object.assign(crowd.balls[0],{x:-4.99,y:-.01,vx:100,vy:0});
Object.assign(crowd.balls[1],{x:4.99,y:.01,vx:-100,vy:0});
assert(crowd.resolvePairs(),'must find neighbours across a diagonal cell boundary');
assert(crowd.balls[0].vx<0&&crowd.balls[1].vx>0);
assert.deepEqual(trial('ink',{exposure:15}).to(END),trial('ink',{exposure:.25}).to(END));
verify(trial('ink',{spring:12,motor:-2,sides:6}));
console.log('Control, recoil, gate scoring, grid neighbours and trail invariance passed.');
