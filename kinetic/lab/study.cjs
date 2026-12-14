// Paired trials. Run with node kinetic/lab/study.cjs. Only writes when --csv is passed.
const fs=require('node:fs'),path=require('node:path');
// The browser test passes this same function to Chrome. Keep the body standalone.
function measure({Trial,defaults,END,FPS}){
  const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  const quantile=(xs,p)=>{
    if(!xs.length)return '—';
    const sorted=xs.slice().sort((a,b)=>a-b),k=(xs.length-1)*p;
    return (sorted[Math.floor(k)]+(k%1)*(sorted[Math.ceil(k)]-sorted[Math.floor(k)])).toFixed(3);
  };
  const results=[];
  function series(mode,patch={}){
    const row=[];
    for(let seed=1;seed<=24;seed++){
      const trial=new Trial(mode,{...defaults(mode),...patch},seed);
      const f=trial.to(END),mid=trial.frames[3*FPS];
      const record={
        mode,seed,offset_deg:trial.params.offset,open:trial.params.open,motor:trial.params.motor,
        pairs:trial.params.pairs,value_3s:mid.value,value_15s:f.value,
        rms_1m_s:mode==='twins'?f.first:undefined,sixth_out_s:mode==='gates'?f.second:undefined,
        max_abs_change_pct:mode==='rotors'?Math.max(...trial.frames.map(x=>Math.abs(x.second))):undefined,
        hits:f.hits,aligned:trial.params.align
      };
      row.push(record);results.push(record);
    }
    return row;
  }
  for(const offset of [0,.001,.01,.1,1,5]){
    const times=series('twins',{offset}).map(r=>r.rms_1m_s).filter(Number.isFinite);
    console.log('Offset',offset,'reached',times.length,'quartiles (s)',[.25,.5,.75].map(p=>quantile(times,p)));
  }
  const gateData=[];
  for(const open of [0,1,2,3])for(const motor of (open?[0,.5,1,1.5,2]:[1])){
    const rows=series('gates',{open,motor}),value=rows.map(r=>r.value_15s);
    gateData.push({open,motor,mean:mean(value).toFixed(2),all:value.filter(v=>v===12).length,
      sixth:quantile(rows.map(r=>r.sixth_out_s).filter(Number.isFinite),.5),
      atLeast6:value.filter(v=>v>=6).length});
  }
  console.table(gateData);
  const aligned=series('gates',{open:1,motor:0,align:true});
  console.log('Aligned stationary openings, full clearances',aligned.filter(r=>r.value_15s===12).length,
    'median time to sixth (s)',quantile(aligned.map(r=>r.sixth_out_s).filter(Number.isFinite),.5));
  const rotors=series('rotors');
  console.log('Max energy change (%)',Math.max(...rotors.map(r=>r.max_abs_change_pct)));
  const mix=[true,false].map(pairs=>series('mix',{pairs}));
  for(const rows of mix){
    console.log('Pairs',rows[0].pairs,'mean 3 s / 15 s / impacts',...['value_3s','value_15s','hits'].map(k=>mean(rows.map(r=>r[k]))));
  }
  for(const key of ['value_3s','value_15s']){
    const delta=mix[0].map((r,i)=>r[key]-mix[1][i][key]);
    console.log(key,'pairs on higher / equal / lower',... [1,0,-1].map(sign=>delta.filter(v=>Math.sign(v)===sign).length));
  }
  console.log(results.length,'runs');
  return results;
}
function csv(rows){
  return [Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(row=>row.join(',')).join('\n')+'\n';
}
if(require.main===module){
  const rows=measure(require('./engine.cjs'));
  if(process.argv.includes('--csv'))fs.writeFileSync(path.join(__dirname,'trials.csv'),csv(rows));
}
module.exports={measure,csv};
