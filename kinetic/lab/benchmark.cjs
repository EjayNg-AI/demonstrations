// CPU-only throughput for identical mixing starts, with or without the spatial grid.
// The two solvers can visit simultaneous contacts in different orders.
const {World,launch,defaults}=require('./engine.cjs');
function run(count,grid,seconds=3){
  const w=launch('mix',{...defaults('mix'),count},42);
  if(!grid)w.advance=World.prototype.advance;
  const start=performance.now();
  for(let i=0;i<seconds*360;i++)w.step();
  return (performance.now()-start)/seconds;
}
console.log(process.version,require('node:os').cpus()[0].model);
for(const count of [24,64,144,240]){
  const all=[],grid=[];
  for(const useGrid of [false,true])run(count,useGrid,1);
  for(let i=0;i<5;i++){
    all.push(run(count,false));grid.push(run(count,true));
  }
  const median=a=>a.sort((a,b)=>a-b)[2];
  console.log(count,'disks, ms per simulated second. All pairs',median(all).toFixed(2),'Grid',median(grid).toFixed(2),
    'Ratio',(median(all)/median(grid)).toFixed(2));
}
