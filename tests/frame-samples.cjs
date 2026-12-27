// Pipe the synthetic fixtures to the offline decoder only. No capture input.
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts(
  'content/data',...lessonFiles,'content/topics','frames/frames','cases/case-models','frames/exchanges',
  'frames/operation-examples','frames/packet-examples'
);
const {discoveryFrame,packetModel,packetExamples,noticeFrame}=runInNewContext(
  source+'\n({discoveryFrame,packetModel,packetExamples,noticeFrame})',{document:{addEventListener(){}}});
const samples={};
const put=(key,frame)=>{if(frame)samples[key]=Buffer.from(frame.bytes).toString('hex')};
for(const [id,[,variants]] of Object.entries(packetExamples)) variants.forEach((_,i)=>put(id+i,packetModel(id,i)));
put('wmm',noticeFrame('wmm'));
put('tim',noticeFrame('tim',{unicast:true,group:true,count:0}));
put('upr',discoveryFrame('upr',40,{includeFcs:true}));
for(let mask=0;mask<512;mask++)put('fd'+mask,discoveryFrame('fd',40,{fdMask:mask<<5,includeFcs:true}));
process.stdout.write(JSON.stringify(samples));
