// Produce a standalone file alongside the original Rotating Hexagons.html.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([^"]+\.js)"><\/script>/g,(_,src)=>'<script>'+read(src)+'</script>');
fs.writeFileSync(path.join(__dirname,'../../Kinetic Lab.html'),html);
