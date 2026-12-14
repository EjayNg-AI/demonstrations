// Optional integration tests require Playwright and a local Chrome installation.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {measure,csv}=require('./study.cjs');
async function check(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1320,height:820}});
    const errors=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    const local=file=>page.goto(pathToFileURL(path.join(__dirname,file)).href);
    const $=s=>page.locator(s),click=s=>$(s).click(),fill=(s,v)=>$(s).fill(String(v)),txt=s=>$(s).textContent();
    await local('../../Kinetic Lab.html');
    await page.waitForFunction(()=>document.querySelector('#scrub').value>0);
    await click('#play');
    for(const mode of ['twins','gates','rotors','mix','ink']){
      await click('[data-mode='+mode+']');
      await fill('#scrub',300);
      const s=await txt('#reading');
      await fill('#scrub',680);await fill('#scrub',300);assert.equal(await txt('#reading'),s);
      await click('#step');assert.equal(await $('#scrub').inputValue(),'301');
      await click('#help');assert(await $('#guide').isVisible());await click('#close');
      await click('#pin');assert(await $('#reference').isVisible());
      await click('#shuffle');assert.equal(await txt('#time'),'5.02 s');await click('#reset');
      if(mode==='mix'){
        await fill('#scrub',180);await click('#pin');await click('#param-pairs');
        assert.notEqual(await txt('#reading'),await txt('#refValue'));
        await fill('#param-count',240);assert.equal(await page.evaluate(()=>trial.a.balls.length),240);
      }
    }
    await click('[data-mode=gates]');await click('#about');
    const counts=await page.evaluate(()=>clearances);
    const archive=fs.readFileSync(path.join(__dirname,'trials-chrome.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
    counts.forEach((row,i)=>row.forEach((n,j)=>{
      const full=archive.filter(r=>r[0]==='gates'&&+r[3]===j+1&&+r[4]===i/2&&+r[7]===12&&r[12]!=='true');
      assert.equal(n,full.length);
    }));
    await click('#mapBody tr:nth-child(2) td:nth-child(3) button');
    assert.equal(await $('#param-open').inputValue(),'2');
    assert.equal(await $('#param-motor').inputValue(),'0.5');assert.equal(await txt('#time'),'15.00 s');
    await click('#reset');await fill('#seed',1);await $('#seed').press('Enter');
    await fill('#scrub',900);const ref=await txt('#reading');await click('#pin');
    await fill('#param-motor',0.5);
    assert.equal(await txt('#refValue'),ref);assert((await txt('#refSetup')).includes('1×'));
    await click('#export');const wait=page.waitForEvent('download');await click('#csv');
    const rows=fs.readFileSync(await (await wait).path(),'utf8').trim().split('\n');
    assert.equal(rows.length,902);assert(rows.at(-1).startsWith('gates,1,0.5,1,6,false,15.000000,'));
    await fill('#param-motor',0);assert.equal(await txt('#reading'),'0 / 12');
    await click('#param-align');assert.equal(await txt('#reading'),'12 / 12');
    await click('#export');const download=page.waitForEvent('download');await click('#png');
    const data=fs.readFileSync(await (await download).path());
    assert.equal(data.readInt32BE(16),2160);assert.equal(data.readInt32BE(20),2160);
    await click('#focus');assert(!await $('aside').isVisible());await page.keyboard.press('Escape');assert(await $('aside').isVisible());
    await click('#sound');await click('#restart');await page.waitForFunction(()=>lastTone>=0);await click('#sound');await click('#play');
    await page.goto(page.url()+'#mode=mix&count=240&pairs=false&seed=12345&frame=180');
    await page.waitForFunction(()=>document.querySelector('#time').textContent==='3.00 s');
    assert.equal(await $('#param-count').inputValue(),'240');assert(!await $('#param-pairs').isChecked());
    for(const width of [320,360,390,448,592,630,768,820,821,975,976,1024,1140,1280,1680]){
      await page.setViewportSize({width,height:800});
      const issues=await page.evaluate(()=>['#pin','#focus','header','nav','#stage','#transport','aside'].filter(s=>{
        const e=document.querySelector(s),r=e.getBoundingClientRect();
        return r.x<-1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+1;
      }));
      assert.deepEqual(issues,[],'Horizontal overflow at '+width+' px in '+issues.join(', '));
    }
    await page.emulateMedia({reducedMotion:'reduce'});await local('index.html');
    assert.equal(await txt('#state'),'Paused');
    await click('[data-mode=twins]');await fill('#param-offset',0);await fill('#scrub',900);
    assert.equal(await txt('#reading'),'0.00 m');
    assert.deepEqual(errors,[]);
    console.log('Browser checks passed on Chrome',browser.version());
    if(process.argv.includes('--csv')){
      const engine=await page.evaluateHandle(()=>({Trial,defaults,END,FPS}));
      const results=await page.evaluate(measure,engine);
      assert.equal(results.length,624);
      fs.writeFileSync(path.join(__dirname,'trials-chrome.csv'),csv(results));
      console.log('Wrote Chrome results for',results.length,'runs.');
    }
  }finally{await browser.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
