// Generate a self-contained copy that also works on file:// without a server.
const fs = require('node:fs'), path = require('node:path');
function read(name) { return fs.readFileSync(path.join(__dirname,'dist',name),'utf8'); }
const page=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>'<script>'+read(name)+'</script>');
fs.writeFileSync(path.join(__dirname,'..','Rotating Hexagons.html'),page);
