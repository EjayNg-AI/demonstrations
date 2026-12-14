// Load the same classic scripts as the browser, without a DOM or dependencies.
const fs=require('node:fs'), path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
module.exports=new Function(read('../dist/physics.js')+'\n'+read('experiments.js')+
  '\nreturn {Trial,experiments,defaults,World,H,PX,TAU,END,FPS,Flywheel,wallEnergy,launch,mixScore};')();
