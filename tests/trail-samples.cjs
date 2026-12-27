// Fixtures for local inspections only. No captures, local identity or radio APIs.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['data','topics','rate','frames','case-models','exchanges','operation-examples','packet-examples','access-trails','delivery-trails','link-trails',
  'discovery-trails','spectrum-trails','queue-trails','signal-trails','performance-trails','trails'
].map(n=>readFileSync(join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const study=runInNewContext(source+'\n({trailIndex,trailView,trailModel,accessFrame,eapolPacket,protectedNotice,delimiterCrc,aggregateStream,setupLink,linkAction,capabilityFrame,transitionPacket,reportPrefix,wifiCrc,cckSymbol})',{document:{addEventListener(){}},icon:()=>''});
module.exports=study;
if(require.main===module){
  const samples={};
  // Export each builder once. Preserve the identifiers used by the independent checker.
  const done=new Set();
  for(const id of ['rsn','amsdu','ofdma',...Object.keys(study.trailIndex)]){
    const build=study.trailIndex[id][1];
    if(done.has(build))continue;
    done.add(build);
    for(let m=0;m<build(0).modes.length;m++){
      for(let c=0;c<build(m).conditions.length;c++){
        for(const [i,step] of build(m,c).steps.entries()){
          if(!step.frame)continue;
          const key=[id,m,c,i].join('/');
          samples[key]={hex:Buffer.from(step.frame.bytes).toString('hex'),label:step.label};
        }
      }
    }
  }
  process.stdout.write(JSON.stringify(samples));
}
