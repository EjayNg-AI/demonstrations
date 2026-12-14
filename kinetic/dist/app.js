"use strict";
let cfg=baseConfig(), world=new World(cfg), tab='Physics',selected=0,chosen='Balanced',changed=false;
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches, rate=1, previous=null, pending=0;
let toastTimer,idleTimer;
const storageKey='kinetic.hexagons.v1';
let saved=[];
try{
  const list=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(list)) saved=list.filter(v=>v&&typeof v.name==='string'&&v.config);
}catch{}
const bounds={
 pairFriction:[0,1.5,.01],wallFriction:[0,1.5,.01],pairBounce:[0,1,.01],wallBounce:[0,1,.01],
 gravity:[0,30,.01],direction:[-180,180,1],drag:[0,2,.01],spinDrag:[0,4,.01],
 count:[1,24,1],radius:[5,15,.5],launch:[0,4,.05],spin:[-50,50,.5],seed:[-1,999999,1],
 mass:[.2,5,.05],speed:[0,3,.05],sides:[6,12,1],rings:[1,4,1],thickness:[.5,5,.25],motor:[-2,2,.05],
 size:[.5,1.5,.05],heading:[-180,180,1],distance:[52,310,1],
 omega:[-3,3,.05],angle:[-180,180,.5],open:[0,11,1],trailTime:[.05,2,.05],vectorScale:[.1,3,.1],zoom:[.6,1.05,.01]
};
function clean(source){
  const out=baseConfig();
  function assign(obj,data) {
    if(!data||typeof data!=='object')return;
    for(const key of Object.keys(obj)) {
      if(!Object.hasOwn(data,key))continue;
      const v=data[key],current=obj[key];
      if(Array.isArray(current)&&Array.isArray(v))current.forEach((item,i)=>assign(item,v[i]));
      else if(typeof current==='boolean'&&typeof v==='boolean')obj[key]=v;
      else if(typeof current==='string'&&typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))obj[key]=v;
      else if(typeof current==='number'&&Number.isFinite(v)){
        const [lo,hi,inc]=bounds[key];
        obj[key]=Number(clamp(Math.round(v/inc)*inc,lo,hi).toFixed(4));
      }
    }
  }
  assign(out,source);
  out.walls.forEach((r,i)=>r.open=i===3?0:Math.min(r.open,out.sides-1));
  // Leave space for a 30-unit disk and both wall surfaces at any relative angle.
  out.walls[3].distance=310;
  for(let i=2;i>=0;i--)out.walls[i].distance=clamp(out.walls[i].distance,[52,102,160][i],upperRadius(out,i));
  return out;
}
function upperRadius(c,i){return Math.floor(c.walls[i+1].distance*Math.cos(Math.PI/6)-36);}
function el(type,cls='',text=''){
  const node=document.createElement(type);node.className=cls;node.textContent=text;return node;
}
function action(name,symbol,fn,cls='box'){
  const b=el('button',cls);
  if(symbol)b.innerHTML=icon(symbol);
  b.append(name);b.onclick=fn;return b;
}
function toast(message){
  clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('show');
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200);
}
function dialog(title,contents) {
  $('dialogTitle').textContent=title;
  $('dialogBody').replaceChildren(...contents);
  $('dialog').showModal();
}
function help(){
  const rows=[el('p','','Drag a ball to set its velocity. Release to launch it, or click it to inspect its settings. Click empty space to pause or resume.'),
    el('p','','Friction, forces and motor speeds change live. Adjusting geometry or starting conditions restarts the run. Restart repeats the same launch.')];
  for(const [key,value] of [['Space','Play or pause'],['R','Restart'],['.','Advance 1/60 second'],['F','Full screen'],['M','Live measurements'],['T','Motion trails'],['Esc','Close or exit full screen']]){
    const row=el('div','hrow',value);row.append(el('kbd','',key));rows.push(row);
  }
  dialog('Using Kinetic',rows);
}
$('help').onclick=help;
$('close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{if(e.target!==$('dialog')||!e.detail)return;const r=$('dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('dialog').close();};
function restart(){
  aim=null;previous=null;pending=0;lastRead=-1;historyData=[];hover=-1;
  selected=Math.min(selected,cfg.count-1);
  world.reset();draw();measurements(true);
}
function apply(data,name) {
  cfg=clean(data);world.cfg=cfg;
  selected=0;highlight=-1;changed=false;chosen=name;
  $('presetName').textContent=name;setStats();restart();render();
}
function reset(){
  apply(presets.Balanced,'Balanced');setRate(1);toast('Default settings restored');
}
function mark(){
  if(!changed){changed=true;$('presetName').textContent='Custom';}
}
function adjust(kind) {
  mark();
  if(kind==='reset'||kind==='shape')restart();
  else {
    for(const b of world.balls)world.material(b);
    if(!cfg.trails)for(const b of world.balls)b.trail.length=0;
    setStats();draw();measurements(true);
  }
}
function setStats(){
  $('meters').hidden=!cfg.stats;
  $('stats').setAttribute('aria-pressed',String(cfg.stats));
}
function changeStat(){
  cfg.stats=!cfg.stats;adjust();if(tab==='View')render(true);
}
$('stats').onclick=changeStat;
function group(title,symbol,details=''){
  const g=el('section','group'), row=el('div','group-title');
  row.innerHTML=icon(symbol);row.append(el('h2','',title));
  if(details) {
    const b=action('','info',()=>dialog(title,details.split('|').map(s=>el('p','',s))),'info');
    b.setAttribute('aria-label','About '+title);b.title=details.replaceAll('|',' ');row.append(b);
  }
  g.append(row);$('panel').append(g);return g;
}
function hint(parent,text){parent.append(el('p','hint',text));}
function slider(g,key,name,obj=cfg,unit='',kind='live',opts={}) {
  const [lo,hi,step]=opts.range||bounds[key],dp=opts.dp??(step===1?0:2);
  const id=opts.id||key;
  const row=el('div','setting'),head=el('div','setting-title'),label=el('label','',name);
  const field=el('div','number'),n=el('input'),s=el('input');
  label.htmlFor=id;field.append(n);if(unit)field.append(el('small','',unit));
  Object.assign(s,{type:'range',id,min:lo,max:hi,step,value:obj[key]});
  s.setAttribute('aria-label',g.querySelector('h2').textContent+' '+name);
  Object.assign(n,{type:'number',id:id+'Value',min:lo,max:hi,step,value:obj[key].toFixed(dp)});
  n.setAttribute('aria-label',name+' value'+(unit?' in '+unit:''));
  n.style.width=Math.max(4.3,Math.max(lo.toFixed(dp).length,hi.toFixed(dp).length)+.25)+'ch';
  function reflect(){
    const val=obj[key];
    n.value=val.toFixed(dp);s.value=val;
    s.style.setProperty('--p',((val-lo)/(hi-lo||1))*100+'%');
    s.setAttribute('aria-valuetext',n.value+' '+unit);
  }
  function update(v){
    if(!Number.isFinite(v)){reflect();return;}
    obj[key]=Number(clamp(lo+Math.round((v-lo)/step)*step,lo,hi).toFixed(4));
    if(key==='sides')for(const r of cfg.walls)r.open=Math.min(r.open,cfg.sides-1);
    if(key==='count'||key==='radius'||key==='rings')if(cfg.seed===-1)cfg.seed=0;
    reflect();adjust(kind);
  }
  s.oninput=()=>update(s.valueAsNumber);
  s.onchange=()=>{
    if(kind==='shape'){
      const focus=s.matches(':focus-visible');render(true);
      if(focus)$(id)?.focus({preventScroll:true});
    }
  };
  n.onchange=()=>{update(n.valueAsNumber);if(kind==='shape')render(true);};
  n.onkeydown=e=>{if(e.key==='Enter')n.blur();if(e.key==='Escape'){reflect();n.blur();}};
  n.onfocus=()=>n.select();
  reflect();head.append(label,field);row.append(head,s);g.append(row);return row;
}
function option(g,key,name,obj=cfg,kind='live',id=key) {
  const row=el('div','hrow'),label=el('label','',name),i=el('input');
  i.id=id;label.htmlFor=id;
  if(typeof obj[key]==='boolean'){i.type='checkbox';i.checked=obj[key];}
  else{i.type='color';i.value=obj[key];}
  i.oninput=()=>{
    obj[key]=i.type==='checkbox'?i.checked:i.value;
    if(key==='color')$('ball'+selected)?.style.setProperty('--dot',i.value);
    adjust(kind);
  };
  row.append(label,i);g.append(row);
}
function physicsPanel(){
  const f=group('Friction','friction','Friction opposes sliding at a contact and transfers motion between translation and spin. These are dimensionless Coulomb coefficients. Zero means perfectly smooth surfaces.|Ball to ball controls the grip between two balls. Ball to wall controls grip against a moving edge. At high grip the surfaces can roll together without slipping. Raising friction further then has no effect.');
  slider(f,'pairFriction','Ball to ball');
  slider(f,'wallFriction','Ball to wall');
  const r=group('Restitution','bounce','Restitution sets how much of the closing speed is recovered along the contact normal. Zero gives no rebound and one gives an elastic rebound.|A moving wall can add or remove energy. Its motor keeps a constant angular velocity through every impact.');
  slider(r,'pairBounce','Ball to ball');
  slider(r,'wallBounce','Ball to wall');
  const env=group('Environment','orbit','Gravity points down at 0°, right at 90° and up at 180°. Air drag reduces linear velocity and spin damping reduces angular velocity. Both rates are exponential in time.');
  slider(env,'gravity','Gravity',cfg,'m/s²');
  slider(env,'direction','Gravity direction',cfg,'°');
  slider(env,'drag','Air drag',cfg,'s⁻¹');
  slider(env,'spinDrag','Spin damping',cfg,'s⁻¹');
}
function ballPanel(){
  const g=group('Ball setup','balls','Changing the number of balls, radius or launch settings restarts the run. Shuffle creates another repeatable initial arrangement. Turning off mutual collisions lets balls pass through one another.');
  slider(g,'count','Ball count',cfg,'','shape');
  slider(g,'radius','Radius',cfg,'px','reset',{dp:1});
  option(g,'colliding','Ball collisions');
  const l=group('Launch','random');
  slider(l,'launch','Initial speed',cfg,'×','reset');
  slider(l,'spin','Initial spin',cfg,'rad/s','reset',{dp:1});
  l.append(action('Shuffle launch','random',()=>{cfg.seed=1+Math.floor(Math.random()*999999);adjust('reset');toast('New starting positions');}));
  const b=group('Individual ball','spin','Select a color or click a ball on the canvas. Set its mass and color live. Speed scales the initial velocity, and extra spin adds to the common starting spin. Positive spin is clockwise.|All balls use solid disk inertia. Mass matters when balls of different masses collide.');
  const chips=el('div','chips');
  for(let i=0;i<cfg.count;i++){
    const btn=action('','',()=>{selected=i;render(true);draw();},'');
    btn.style.setProperty('--dot',cfg.balls[i].color);
    btn.id='ball'+i;btn.title='Ball '+(i+1);btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-pressed',String(selected===i));chips.append(btn);
  }
  b.append(chips);
  const spec=cfg.balls[selected];
  option(b,'color','Ball '+(selected+1)+' color',spec);
  b.append(el('p','hint',''));
  b.lastChild.id='ballReadout';
  slider(b,'mass','Mass',spec,'kg');
  slider(b,'size','Size multiplier',spec,'×','reset');
  slider(b,'speed','Speed multiplier',spec,'×','reset',{id:'ballSpeed'});
  slider(b,'heading','Launch rotation',spec,'°','reset');
  slider(b,'spin','Extra spin',spec,'rad/s','reset',{id:'ballSpin',dp:1});
  hint(b,'Each radius stays between 5 and 15 px. Launch rotation is relative to the original direction.');
}
function wallPanel(){
  const g=group('Wall geometry','polygon','Walls are concentric regular polygons. The outermost wall stays closed. Geometry changes restart the simulation. Six or more sides keep the gaps between walls wide enough for the largest ball.');
  slider(g,'rings','Wall count',cfg,'','shape');
  slider(g,'sides','Sides per wall',cfg,'','shape');
  slider(g,'thickness','Thickness',cfg,'px','reset');
  const m=group('Motors','spin','Each motor holds its angular velocity even during a collision. Multiply each individual rate by the common speed multiplier. Negative rates reverse direction. Set the multiplier to zero to freeze every wall.');
  slider(m,'motor','Speed multiplier',cfg,'×');
  hint(m,'Positive speeds turn clockwise. Hover over a wall’s controls to highlight it.');
  for(const [index,r] of world.rings.entries()){
    const i=r.i, spec=cfg.walls[i];
    const w=group(i===3?'Outer wall':index===0?'Inner wall':'Wall '+(index+1),'polygon');
    w.onpointerenter=()=>{highlight=i;draw();};w.onpointerleave=()=>{highlight=-1;draw();};
    option(w,'enabled','Motor on',spec,'live','enabled'+i);
    slider(w,'omega','Angular speed',spec,'rad/s','live',{id:'omega'+i});
    slider(w,'angle','Starting angle',spec,'°','reset',{id:'angle'+i,dp:1});
    if(i!==3) {
      slider(w,'open','Open sides',spec,'','reset',{id:'open'+i,range:[0,cfg.sides-1,1]});
      const lower=i?Math.ceil((cfg.walls[i-1].distance+36)/Math.cos(Math.PI/6)):52;
      slider(w,'distance','Wall radius',spec,'px','shape',{id:'distance'+i,range:[lower,upperRadius(cfg,i),1]});
    }
  }
}
function viewPanel(){
  const v=group('Motion','activity','A dot on each ball makes its rotation visible. Velocity arrows show instantaneous direction and relative speed. Use live measurements to inspect kinetic energy including rotation, mean speed, mean absolute spin and the number of impacts.');
  option(v,'spinMarks','Spin markers');
  option(v,'trails','Motion trails');
  slider(v,'trailTime','Trail length',cfg,'s');
  option(v,'vectors','Velocity arrows');
  slider(v,'vectorScale','Arrow scale',cfg,'×');
  option(v,'gravityArrow','Gravity arrow');
  option(v,'impacts','Impact flashes');
  option(v,'stats','Live measurements',cfg,'live','showStats');
  const g=group('Appearance','palette');
  option(g,'grid','Dot grid');option(g,'glow','Ball glow');
  option(g,'background','Background');option(g,'stroke','Wall color');
  slider(g,'zoom','Scene scale',cfg,'×');
  g.append(action('Save image','camera',snapshot));
}
function render(keep=false){
  const panel=$('panel'),offset=keep?panel.scrollTop:0;
  highlight=-1;
  panel.replaceChildren();
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(tab===b.dataset.tab));
  ({Physics:physicsPanel,Balls:ballPanel,Walls:wallPanel,View:viewPanel})[tab]();
  panel.append(action('Reset all','reset',reset,'box mobile-reset'));
  panel.scrollTop=offset;draw();measurements(true);
}
for(const b of $('tabs').children)b.onclick=()=>{tab=b.dataset.tab;render();};
$('reset').onclick=reset;
function closeMenus(){
  $('presetMenu').hidden=$('fileMenu').hidden=true;
  $('presets').setAttribute('aria-expanded','false');
  $('files').setAttribute('aria-expanded','false');
}
function menu(button,target) {
  $('toast').classList.remove('show');
  const next=$(target).hidden;closeMenus();
  if(next){
    if(target==='presetMenu')listPresets();
    $(target).hidden=false;$(button).setAttribute('aria-expanded','true');
  }
}
$('presets').onclick=()=>menu('presets','presetMenu');
$('files').onclick=()=>menu('files','fileMenu');
document.addEventListener('click',e=>{if(!e.target.closest('.menu-anchor'))closeMenus();});
function persist(next){
  try{localStorage.setItem(storageKey,JSON.stringify(next));saved=next;return true;}
  catch{toast('Storage unavailable. Export settings to keep a copy.');return false;}
}
function listPresets() {
  const menu=$('presetMenu');menu.replaceChildren();
  function item(name,data,own=false) {
    const row=el('div','menu-item');
    const btn=action('','',()=>{closeMenus();apply(data,name);},'');
    btn.append(el('span','',name));
    const active=!changed&&name===chosen;
    btn.setAttribute('aria-pressed',String(active));
    if(active)btn.insertAdjacentHTML('beforeend',icon('check'));
    row.append(btn);
    if(own){
      const remove=action('','close',()=>{
        closeMenus();
        const actions=el('div','actions');
        actions.append(action('Cancel','',()=>$('dialog').close()),action('Remove','',()=>{
          $('dialog').close();if(persist(saved.filter(v=>v.name!==name))) {
            if(chosen===name)mark();toast('Preset removed');
          }
        },'primary'));
        dialog('Remove preset?', [el('p','','Remove “'+name+'” from this browser?'),actions]);
      },'remove');
      remove.setAttribute('aria-label','Remove '+name);row.append(remove);
    }
    menu.append(row);
  }
  menu.append(el('h3','','Built-in presets'));
  for(const [name,data] of Object.entries(presets))item(name,data);
  if(saved.length)menu.append(el('h3','mine','Saved on this device'));
  for(const v of saved)item(v.name,v.config,true);
}
$('save').onclick=()=>{
  const form=el('form'),label=el('label','','Preset name'),name=el('input');
  name.maxLength=38;name.required=true;
  name.value='Experiment '+(saved.length+1);label.append(name);
  const actions=el('div','actions'),cancel=action('Cancel','',()=>$('dialog').close());
  cancel.type='button';const save=el('button','primary','Save preset');
  name.oninput=()=>{
    name.setCustomValidity('');
    save.textContent=saved.some(v=>v.name===name.value.trim())?'Replace preset':'Save preset';
  };
  actions.append(cancel,save);
  form.append(label,el('p','hint','Saves the settings and launch conditions in this browser.'),actions);
  form.onsubmit=e=>{
    e.preventDefault();const value=name.value.trim();
    if(!value||Object.hasOwn(presets,value)||value==='Custom'){
      name.setCustomValidity('Choose another preset name.');name.reportValidity();return;
    }
    $('dialog').close();
    if(persist([{name:value,config:clean(cfg)},...saved.filter(v=>v.name!==value)])){
      chosen=value;changed=false;$('presetName').textContent=value;toast('Preset saved');
    }
  };
  dialog('Save preset',[form]);name.focus();name.select();name.oninput();
};
function download(blob,filename){
  const a=el('a');a.href=URL.createObjectURL(blob);a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function snapshot(){
  closeMenus();draw();canvas.toBlob(blob=>{if(blob)download(blob,'kinetic.png');});
}
$('snapshot').onclick=snapshot;
$('export').onclick=()=>{
  closeMenus();
  const data=JSON.stringify({kinetic:1,config:cfg},null,2);
  download(new Blob([data],{type:'application/json'}),'kinetic-settings.json');
};
$('import').onclick=()=>{closeMenus();$('jsonFile').click();};
$('jsonFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>128000)throw Error();
    const data=JSON.parse(await file.text());
    if(data?.kinetic!==1||!Array.isArray(data.config?.walls)||!Array.isArray(data.config?.balls))throw Error();
    apply(data.config,'Imported');toast('Settings imported');
  }catch{toast('Choose a valid Kinetic settings file.');}
};
function setRate(value){
  rate=value;
  for(const b of $('rates').children)b.setAttribute('aria-pressed',String(+b.dataset.rate===rate));
}
for(const b of $('rates').children)b.onclick=()=>setRate(+b.dataset.rate);
function reveal(){
  document.body.classList.remove('idle');clearTimeout(idleTimer);
  if(playing&&document.body.classList.contains('focus'))idleTimer=setTimeout(()=>{
    if(!$('transport').matches(':hover')&&!aim&&!document.querySelector('#stage :focus-visible'))document.body.classList.add('idle');
  },2200);
}
function run(on){
  playing=on;previous=null;
  $('state').textContent=on?'Running':'Paused';
  document.body.classList.toggle('paused',!on);
  $('play').innerHTML=icon(on?'pause':'play');
  const label=on?'Pause':'Play';
  $('play').setAttribute('aria-label',label);$('play').title=label+' (Space)';reveal();
}
$('play').onclick=()=>run(!playing);
$('restart').onclick=restart;
$('step').onclick=()=>{
  run(false);pending=0;
  for(let i=0;i<6;i++)world.step();
  draw();measurements(true);
};
function focusMode(on) {
  document.body.classList.toggle('focus',on);
  $('expand').innerHTML=icon(on?'collapse':'expand');
  const label=on?'Exit full screen':'Full screen';
  $('expand').title=label+' (F)';$('expand').setAttribute('aria-label',label);
  reveal();resize();
}
$('expand').onclick=async()=>{
  const on=!document.body.classList.contains('focus');
  focusMode(on);
  try{
    if(on&&document.fullscreenEnabled)await document.documentElement.requestFullscreen();
    else if(document.fullscreenElement)await document.exitFullscreen();
  }catch{} // Embedded browsers can still use the distraction-free layout.
};
document.addEventListener('fullscreenchange',()=>focusMode(!!document.fullscreenElement));
$('stage').addEventListener('pointermove',reveal);
$('stage').addEventListener('focusin',reveal);
function position(e){
  const rect=canvas.getBoundingClientRect();
  return {x:((e.clientX-rect.left)*canvas.width/rect.width-geom.cx)/geom.scale,
    y:((e.clientY-rect.top)*canvas.height/rect.height-geom.cy)/geom.scale};
}
function pick(e){
  const p=position(e);let best=-1,dist=Infinity;
  for(const b of world.balls){
    const d=Math.hypot(p.x-b.x,p.y-b.y);
    if(d<dist&&d<=Math.max(b.r+3,(e.pointerType==='touch'?18:10)*dpr/geom.scale)){best=b.index;dist=d;}
  }
  return best;
}
let press=null;
canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  if(!$('fileMenu').hidden||!$('presetMenu').hidden){closeMenus();return;}
  if(e.pointerType==='touch'&&document.body.classList.contains('idle')){reveal();return;}
  canvas.setPointerCapture(e.pointerId);
  press={id:e.pointerId,x:e.clientX,y:e.clientY};
  const index=pick(e);
  if(index!==-1){
    aim={ball:world.balls[index],dx:0,dy:0,origin:position(e)};
    hover=index;canvas.style.cursor='crosshair';draw();
  }
};
function aimAt(e){
  const p=position(e),x=p.x-aim.origin.x,y=p.y-aim.origin.y;
  const ratio=Math.min(1,180/(Math.hypot(x,y)||1));
  aim.dx=x*ratio;aim.dy=y*ratio;
}
canvas.onpointermove=e=>{
  if(!e.isPrimary)return;
  if(aim){aimAt(e);draw();}
  else {
    const index=pick(e);
    if(index!==hover){hover=index;canvas.style.cursor=index===-1?'':'grab';draw();}
  }
};
canvas.onpointerup=e=>{
  if(press?.id!==e.pointerId)return;
  const moved=Math.hypot(press.x-e.clientX,press.y-e.clientY)>4;
  if(aim){
    aimAt(e);
    selected=aim.ball.index;
    if(moved){aim.ball.vx=aim.dx*4;aim.ball.vy=aim.dy*4;aim.ball.trail=[];}
    else if(!document.body.classList.contains('focus')){
      tab='Balls';render();$('panel').scrollTop=$('panel').scrollHeight;
    }
    aim=null;previous=null;hover=-1;canvas.style.cursor='';draw();measurements(true);
  }else if(!moved)run(!playing);
  press=null;reveal();
};
canvas.onpointercancel=()=>{aim=null;press=null;previous=null;hover=-1;canvas.style.cursor='';draw();};
canvas.onpointerleave=()=>{if(!aim){hover=-1;canvas.style.cursor='';draw();}};
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.metaKey||e.ctrlKey||e.altKey)return;
  const key=e.key.toLowerCase();
  if(key==='escape'){
    if(aim)canvas.onpointercancel();
    else if(document.body.classList.contains('focus'))$('expand').click();
    else closeMenus();
    return;
  }
  if(e.target.matches('input[type=number],input[type=text],select')||aim)return;
  if(key===' '&&e.target.matches('input[type=checkbox],button:focus-visible'))return;
  if(e.repeat&&key!=='.')return;
  if(key===' '){e.preventDefault();run(!playing);}
  else if(key==='r')restart();
  else if(key==='.')$('step').click();
  else if(key==='f')$('expand').click();
  else if(key==='m')changeStat();
  else if(key==='t'){cfg.trails=!cfg.trails;adjust();if(tab==='View')render(true);}
  else if(key==='?')help();
});
function frame(t){
  if(playing&&!aim&&previous!==null){
    pending+=Math.max(0,Math.min(.12,(t-previous)/1000))*rate;
    while(pending>=H){world.step();pending-=H;}
    draw();measurements();
  }
  previous=t;requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>previous=null);
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize',resize);
resize();render();measurements(true);run(playing);requestAnimationFrame(frame);
