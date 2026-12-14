"use strict";
const $=id=>document.getElementById(id),modes=Object.keys(experiments);
const shapes={
 pin:'<path d="m15 3 6 6m-7-5-5 5-4 1-1 1 9 9 1-1 1-4 5-5M8 16l-6 6"/>',
 twins:'<circle cx="8" cy="12" r="6"/><circle cx="16" cy="12" r="6"/>',
 rotors:'<path d="M20 12a8 8 0 1 1-2-5.4M18 2v5h-5"/><circle cx="12" cy="12" r="2.6"/>',
 gates:'<path d="M21 12v5l-9 5-9-5V7l9-5 4 2M12 12l9-9M16 3h5v5"/>',
 mix:'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/>',
 ink:'<path d="m4 18 9-9M3 12l6-6M11 20l4-4M17 2l1.4 3.6L22 7l-3.6 1.4L17 12l-1.4-3.6L12 7l3.6-1.4z"/>',
 mute:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
 sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 4q8 8 0 16"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.01"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 link:'<path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"/>',
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m5 20 10-10 6 6"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 7.5h.01m9 9h.01M12 12h.01m4.5-4.5h.01m-9 9h.01" stroke-width="2.6"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 collapse:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 restart:'<path d="M3.5 10a8.7 8.7 0 1 1 1.8 8M3.5 4v6h6"/>',
 play:'<path d="M7 4 20 12 7 20Z" fill="currentColor" stroke-width="1.4"/>',
 pause:'<path d="M8.5 5v14m7-14v14" stroke-width="3.6"/>',
 step:'<path d="m5 5 10 7-10 7z" fill="currentColor" stroke-width=".8"/><path d="M18 5v14" stroke-width="2.5"/>',
 loop:'<path d="M3 11V9a4 4 0 0 1 4-4h13l-3-3M21 13v2a4 4 0 0 1-4 4H4l3 3M17 8l3-3M7 16l-3 3"/>',
 book:'<path d="M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5Q17 3 12 6v14"/>',
 bulb:'<path d="M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 6 0 1 1 14 0c0 4-4 4-4 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+shapes[key]+'</svg>';}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const findings={
 twins:'Across seeds 1–24, a 0.1° change took a median 2.82 s to reach 1 m RMS separation. At 0.001° the median was 4.69 s. The zero-offset control stayed together. Try seed 17 and then seed 42.',
 rotors:'With the default setup across seeds 1–24 in Chrome and Node, combined kinetic energy stayed within 0.002% of its start over 15 seconds. Watch how much energy moves between the balls and the walls while that total barely changes.',
 gates:'With one side missing, the sixth ball crossed in a median 6.0 s at 1× and 10.3 s at 0.5× in Chrome. The slower walls cleared all twelve balls much more often by 15 s. Try widening the openings to see how this changes.',
 mix:'With 144 balls across seeds 1–24, local balance after 3 s averaged 58% with collisions and 77% without. By 15 s both averaged about 77–79%. The early result held in every pair of runs in Chrome and Node.',
 ink:'With spring strength at zero, the paths between walls become straight. Increase it to curve the paths, or stop the walls to isolate the repeating geometry. A long exposure retains earlier paths after the walls have moved.'
};
const labels={
  twins:['rms_m','first_rms_1m_s','furthest_m'],rotors:['disk_J','wall_J','change_pct'],
  gates:['cleared','first_s','sixth_s'],mix:['balance_pct','impacts','mean_speed_m_s'],
  ink:['mean_speed_m_s','impacts','radius_m']
};
const fmt=(v,d=2,unit='')=>v===undefined?'—':v.toFixed(d)+unit;
const times=v=>fmt(v,2,' s');
const extraFormat={
 twins:[times,v=>fmt(v,2,' m')],rotors:[v=>fmt(v,1,' J'),v=>Math.abs(v)<.00005?'0.0000%':fmt(v,4,'%')],
 gates:[times,times],mix:[v=>v.toLocaleString('en-US'),v=>fmt(v,2,' m/s')],ink:[v=>v.toLocaleString('en-US'),v=>fmt(v,2,' m')]
};

let mode='twins',params,trial,reference=null,seed=42,index=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let looping=true,previous=null,carry=0,toastTimer,context,audible=false,lastTone=-1;
function flash(message){
  clearTimeout(toastTimer);$('toast').textContent=message;
  toastTimer=setTimeout(()=>$('toast').textContent='',3000);
}
function fill(el){
  el.style.setProperty('--fill',100*(+el.value-el.min)/(el.max-el.min)+'%');
}
function draw(){
  const f=trial.frames[index],spec=experiments[mode];
  const measurement=v=>fmt(v,spec.digits,(spec.unit==='%'?'':' ')+spec.unit);
  if(reference)$('refValue').textContent=measurement(reference.to(index).value);
  paint($('scene'),trial,index);plot($('chart'),trial,index,reference);
  $('time').textContent=times(index/FPS);
  $('scrub').value=index;fill($('scrub'));
  $('scrub').setAttribute('aria-valuetext',times(index/FPS));
  $('reading').textContent=measurement(f.value);
  $('first').textContent=extraFormat[mode][0](f.first);
  $('second').textContent=extraFormat[mode][1](f.second);
  $('step').disabled=index===END;
}
function seek(target){
  index=clamp(Math.round(target),0,END);trial.to(index);
  previous=null;carry=0;draw();
}
function rebuild(at=0){
  trial=new Trial(mode,params,seed);
  $('seed').value=seed;
  if(reference){
    const diff=[];
    if(seed!==reference.seed)diff.push('seed '+reference.seed);
    for(const [key,label,unit] of experiments[mode].controls){
      const v=reference.params[key];
      if(v!==params[key])diff.push(label.toLowerCase()+' '+(unit==='toggle'?(v?'on':'off'):v+unit));
    }
    $('refSetup').textContent='Pinned · '+(diff.join(', ')||'same setup');
  }
  seek(at);
}
function pin(value){
  reference=value;$('reference').hidden=!value;
  $('pin').setAttribute('aria-pressed',!!value);
  $('pin').querySelector('span').textContent=value?'Unpin':'Pin run';
  $('pin').title=value?'Remove the reference run':'Keep this run on the graph';
  $('refSetup').textContent='Pinned · same setup';
}
$('pin').onclick=()=>{pin(reference?null:trial);draw();};
function run(on){
  playing=on;
  if(on&&index===END)seek(0);
  previous=null;document.body.classList.toggle('paused',!on);
  $('state').textContent=on?'Playing':'Paused';
  const name=on?'Pause':'Play';
  $('play').innerHTML=icon(on?'pause':'play');$('play').title=name+' (Space)';
  $('play').setAttribute('aria-label',name);
}
function makeControl([key,name,unit,range]){
  const row=document.createElement('div'),label=document.createElement('label');
  const input=document.createElement('input'),out=document.createElement('output');
  row.className='row';label.textContent=name;input.id='param-'+key;label.htmlFor=input.id;out.htmlFor=input.id;
  row.append(label);$('controls').append(row);
  if(unit==='toggle'){
    input.type='checkbox';input.checked=params[key];row.append(input);
    input.onchange=()=>{params[key]=input.checked;rebuild(playing?0:index);};
    return;
  }
  const list=range.length>3;
  input.type='range';input.min=list?0:range[0];input.max=list?range.length-1:range[1];
  input.step=list?1:range[2];input.value=list?range.indexOf(params[key]):params[key];
  function reflect(){
    out.textContent=(list?params[key]:params[key].toFixed(range[2]<.5?2:range[2]<1?1:0))+unit;
    input.setAttribute('aria-valuetext',out.textContent);fill(input);
  }
  function update(commit){
    params[key]=list?range[input.valueAsNumber]:input.valueAsNumber;
    reflect();
    if(!commit&&!playing&&index>0&&mode==='mix')return;
    if(key==='exposure'&&!reference){trial.params.exposure=params.exposure;draw();}
    else if(trial.params[key]!==params[key])rebuild(playing&&key!=='exposure'?0:index);
  }
  input.oninput=()=>update(false);
  input.onchange=()=>update(true);
  reflect();row.append(out);$('controls').append(input);
}
function select(next,values=defaults(next),at=0){
  pin(null);
  mode=next;params=values;
  const spec=experiments[mode];
  for(const tab of $('modes').children)tab.setAttribute('aria-pressed',tab.dataset.mode===mode);
  $('index').textContent='Experiment 0'+(modes.indexOf(mode)+1)+' / 0'+modes.length;
  $('title').textContent=spec.title;$('summary').textContent=spec.intro;
  $('metric').textContent=spec.chart;
  $('firstLabel').textContent=spec.extras[0];$('secondLabel').textContent=spec.extras[1];
  $('note').textContent=spec.note;
  $('legend').replaceChildren();
  spec.key.forEach((name,i)=>{
    const item=document.createElement('span');
    if(mode==='twins'&&i===1)item.className='hollow';
    if(mode==='ink')item.className='rainbow';
    item.append(document.createElement('i'),name);$('legend').append(item);
  });
  $('controls').replaceChildren();spec.controls.forEach(makeControl);
  document.querySelector('aside').scrollTop=0;
  rebuild(at);
}
for(const key of modes){
  const b=document.createElement('button');
  b.innerHTML=icon(experiments[key].icon);b.append(experiments[key].title);
  b.dataset.mode=key;b.onclick=()=>{if(key!==mode)select(key);};$('modes').append(b);
}
$('reset').onclick=()=>{seed=42;select(mode);};
$('shuffle').onclick=()=>{seed=1+Math.floor(Math.random()*99999);rebuild(playing?0:index);};
$('seed').onchange=()=>{
  if($('seed').value&&$('seed').validity.valid)seed=$('seed').valueAsNumber;
  rebuild(playing?0:index);
};
$('seed').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
$('scrub').oninput=e=>{run(false);seek(e.target.valueAsNumber);};
$('chart').onclick=e=>{
  const rect=e.currentTarget.getBoundingClientRect(),inset=5*rect.width/e.currentTarget.width;
  run(false);seek(END*(e.clientX-rect.left-inset)/(rect.width-inset*2));
};
$('play').onclick=$('scene').onclick=()=>run(!playing);
$('restart').onclick=()=>{seek(0);run(true);};
$('step').onclick=()=>{run(false);seek(index+1);};
$('loop').onclick=()=>{looping=!looping;$('loop').setAttribute('aria-pressed',String(looping));};
$('focus').onclick=()=>{
  const on=document.body.classList.toggle('focus');
  $('focus').setAttribute('aria-pressed',on);$('focus').innerHTML=icon(on?'collapse':'expand');
  $('focus').title=(on?'Exit focus view':'Focus view')+' (F)';
};
// Number of complete clearances by 15 s in trials-chrome.csv, grouped by speed.
const clearances=[[0,0,0],[22,24,24],[4,17,24],[0,13,23],[0,10,22]];
clearances.forEach((row,i)=>{
  const tr=document.createElement('tr'),th=document.createElement('th'),motor=i/2;
  th.scope='row';th.textContent=motor+'×';tr.append(th);
  row.forEach((v,j)=>{
    const td=document.createElement('td'),button=document.createElement('button'),open=j+1;
    button.style.setProperty('--level',.055+.36*v/24);
    button.textContent=v;
    button.setAttribute('aria-label',motor+'×, '+open+' open. '+v+' full clearances. Load trial');
    button.onclick=()=>{
      $('guide').close();run(false);select('gates',{...defaults('gates'),motor,open},END);
    };
    td.append(button);tr.append(td);
  });
  $('mapBody').append(tr);
});
$('about').onclick=$('help').onclick=()=>{
  $('gateMap').hidden=mode!=='gates';
  $('guideTitle').textContent=experiments[mode].question;$('method').textContent=experiments[mode].method;
  $('finding').textContent=findings[mode];
  $('next').textContent='Next experiment · '+experiments[modes[(modes.indexOf(mode)+1)%modes.length]].title;
  $('guide').showModal();
};
$('next').onclick=()=>{$('guide').close();select(modes[(modes.indexOf(mode)+1)%modes.length]);};
$('close').onclick=()=>$('guide').close();
$('guide').onclose=()=>{previous=null;};
$('sound').onclick=async()=>{
  try{
    if(!context)context=new AudioContext();
    if(context.state==='suspended')await context.resume();
    audible=!audible;$('sound').setAttribute('aria-pressed',audible);
    $('sound').innerHTML=icon(audible?'sound':'mute');
  }catch{flash('This browser could not start audio.');}
};
function tone(hits){
  // Map impact counts to a pentatonic scale. Limit onset rate for dense crowds.
  if(!audible||context.currentTime-lastTone<.085)return;
  const t=lastTone=context.currentTime,o=context.createOscillator(),g=context.createGain();
  o.frequency.value=[293.66,329.63,440,493.88,587.33,659.25,880,987.77][hits%8];
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.037,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.27);
  o.connect(g).connect(context.destination);o.start(t);o.stop(t+.28);
}

function menu(open){$('menu').hidden=!open;$('export').setAttribute('aria-expanded',open);}
$('export').onclick=()=>menu($('menu').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('.anchor'))menu(false);});
function download(blob,name){
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
$('png').onclick=()=>{
  menu(false);
  const canvas=document.createElement('canvas'),name='kinetic-'+mode+'-'+seed+'-'+index+'.png';
  canvas.width=canvas.height=2160;paint(canvas,trial,index,true);
  canvas.toBlob(blob=>{if(blob)download(blob,name);});
};
$('csv').onclick=()=>{
  menu(false);trial.to(END);
  const header=['mode','seed',...Object.keys(params),'time_s',...labels[mode]];
  const body=trial.frames.map((f,i)=>[mode,seed,...Object.values(params),(i/FPS).toFixed(6),f.value,f.first,f.second].join(','));
  download(new Blob([[header.join(','),...body].join('\r\n')],{type:'text/csv'}),'kinetic-'+mode+'-'+seed+'.csv');
};
$('link').onclick=async()=>{
  menu(false);
  const hash=new URLSearchParams({mode,seed,...params,frame:index});
  const url=new URL(location.href);url.hash=hash;
  try{
    await navigator.clipboard.writeText(url.href);
    flash(url.protocol==='file:'?'Link copied for this local file.':'Trial link copied.');
  }catch{window.prompt('Copy this trial link',url.href);}
};
function loadTrial(){
  const data=new URLSearchParams(location.hash.slice(1)),key=data.get('mode');
  if(!modes.includes(key)){select('twins');return;}
  const p=defaults(key);
  for(const [k,,unit,range] of experiments[key].controls){
    if(!data.has(k))continue;
    if(unit==='toggle'){p[k]=data.get(k)==='true';continue;}
    const v=Number(data.get(k));
    if(range.length>3?range.includes(v):
       v>=range[0]&&v<=range[1]&&Math.abs((v-range[0])/range[2]-Math.round((v-range[0])/range[2]))<1e-6){
      p[k]=Number(v.toFixed(4));
    }
  }
  seed=clamp(Math.round(+data.get('seed')||42),1,99999);
  run(false);select(key,p,+data.get('frame')||0);
}
window.addEventListener('hashchange',loadTrial);
document.addEventListener('keydown',e=>{
  if($('guide').open||e.altKey||e.ctrlKey||e.metaKey)return;
  const key=e.key.toLowerCase();
  if(key==='escape'){
    if(!$('menu').hidden)menu(false);
    else if(document.body.classList.contains('focus'))$('focus').click();
    return;
  }
  if(e.target.matches('input[type=number],select')||e.repeat&&key!=='.')return;
  if(key===' '&&!e.target.matches('input[type=checkbox],button:focus-visible')){e.preventDefault();run(!playing);}
  if(key==='r')$('restart').click();
  if(key==='.')$('step').click();
  if(key==='f')$('focus').click();
  if(key==='?')$('help').click();
});
function animate(now){
  if(playing&&!document.hidden&&!$('guide').open){
    if(previous!==null){
      carry+=Math.min(.1,(now-previous)/1000)*FPS*Number($('rate').value);
      if(carry>=1){
        const whole=Math.floor(carry);carry-=whole;
        if(index===END)seek(0);
        else{
          const hits=trial.frames[index].hits;
          index=Math.min(END,index+whole);
          const f=trial.to(index);
          if(f.hits>hits)tone(f.hits);
          draw();
          if(index===END&&!looping)run(false);
        }
      }
    }
    previous=now;
  }
  requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange',()=>{previous=null;});
const observer=new ResizeObserver(()=>{fit($('scene'));fit($('chart'));draw();});
observer.observe($('scene'));observer.observe($('chart'));
fit($('scene'));fit($('chart'));loadTrial();run(playing);requestAnimationFrame(animate);
