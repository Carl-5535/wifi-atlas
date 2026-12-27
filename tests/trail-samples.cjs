// Fixtures for local inspections only. No captures, local identity or radio APIs.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['data','topics','frames','case-models','exchanges','operation-examples','packet-examples','access-trails','delivery-trails','link-trails','trails'].map(n=>readFileSync(join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const study=runInNewContext(source+'\n({trailIndex,trailView,trailModel,accessFrame,eapolPacket,protectedNotice,delimiterCrc,aggregateStream,setupLink,linkAction,capabilityFrame,transitionPacket,reportPrefix,wifiCrc})',{document:{addEventListener(){}},icon:()=>''});
module.exports=study;
if(require.main===module){
  const samples={};
  for(const id of ['rsn','pmf','wpa3','bss','roam','mlo','amsdu','blockack','ofdma']){
    const build=study.trailIndex[id][1];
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
