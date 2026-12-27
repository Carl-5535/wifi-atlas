// Pipe the synthetic fixtures to the offline decoder only. No capture input.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['data','topics','frames','case-models','exchanges','operation-examples','packet-examples'].map(n=>readFileSync(join(__dirname,'..',n+'.js'),'utf8')).join('\n');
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
