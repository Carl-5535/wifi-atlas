// Enumerate the same constructors used by all four packet readers.
const {extraLessons,wireTreeModel,packetExamples,packetModel,trailIndex,discoveryFrame,noticeFrame}=require('./trail-samples.cjs');
function samples(visit){
  for(const [id,[,variants]] of Object.entries(packetExamples)){
    for(const i of variants.keys()){
      const packet=packetModel(id,i);
      if(packet)visit(packet,'example/'+id+'/'+i);
    }
  }
  for(const [id,[,build]] of Object.entries(trailIndex)){
    const modes=build(0).modes;
    for(const m of modes.keys())for(const c of build(m).conditions.keys()){
      for(const [i,step] of build(m,c).steps.entries()){
        if(step.frame)visit(step.frame,['trail',id,m,c,i].join('/'));
      }
    }
  }
  visit(noticeFrame('wmm'),'case/wmm');
  for(const count of [0,1,2])for(const unicast of [false,true])for(const group of [false,true]){
    visit(noticeFrame('tim',{count,unicast,group}),['case/tim',count,+unicast,+group].join('/'));
  }
  for(const includeFcs of [false,true]){
    for(const kind of ['beacon','upr'])for(const omitRsn of [false,true]){
      visit(discoveryFrame(kind,kind==='beacon'?0:40,{includeFcs,omitRsn}),['timeline',kind,+includeFcs,+omitRsn].join('/'));
    }
    for(let mask=0;mask<512;mask++){
      visit(discoveryFrame('fd',40,{includeFcs,fdMask:mask<<5}),['timeline/fd',+includeFcs,mask].join('/'));
    }
  }
}
module.exports={samples};
// The only dynamic parts of a timeline layout are sequence, timestamp and FCS.
// Compare the actual values fed to Packet Details, including both clock steps.
function ticks(){
  const seen=new Set(),records=[];
  function emit(kind,tick,options){
    const packet=discoveryFrame(kind,tick,options);
    const hex=Buffer.from(packet.bytes).toString('hex');
    if(seen.has(hex))return;
    seen.add(hex);
    const {verified,rows}=wireTreeModel(packet);
    if(!verified)throw new Error('Unknown timeline layout: '+hex);
    const value=key=>rows.find(r=>r.f.key===key).display.value;
    records.push([hex,value('sequence'),value('tsf'),options.includeFcs?value('fcs'):'']);
  }
  for(const includeFcs of [false,true])for(const step of [10,20,100]){
    const options={includeFcs,interval:step===10?0:1,mode:step===100?0:1};
    for(let tick=0;tick<=100;tick+=step){
      for(const omitRsn of [false,true])emit(tick%100?'upr':'beacon',tick,{...options,omitRsn});
      if(tick%100)for(let mask=0;mask<512;mask++)emit('fd',tick,{...options,fdMask:mask<<5});
    }
  }
  return records;
}
if(require.main===module&&process.argv.includes('--ticks')){
  process.stdout.write(JSON.stringify(ticks()));
}else if(require.main===module){
  // Append the new lessons last so existing shared PDML node IDs stay stable.
  const records=[],lessons=[];
  samples(({fields,bytes},id)=>{
    const [source,topic]=id.split('/');
    const batch=source==='trail'&&Object.hasOwn(extraLessons,topic)?lessons:records;
    batch.push([id,Buffer.from(bytes).toString('hex'),fields.map(f=>[f.key,f.offset,f.octets.length])]);
  });
  process.stdout.write(JSON.stringify(records.concat(lessons)));
}
