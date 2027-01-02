// Fixtures for local inspections only. No captures, local identity or radio APIs.
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts(
  'site/icons','content/data',...lessonFiles,'content/topics','labs/rate','frames/frames','frames/packet-terms','frames/packet-decode','frames/packet-pdml','frames/packet-tree','cases/case-models',
  'frames/exchanges','frames/operation-examples','frames/packet-examples','trails/access-trails',
  'trails/delivery-trails','trails/link-trails','trails/discovery-trails','trails/spectrum-trails',
  'trails/queue-trails','trails/signal-trails','trails/performance-trails','pages/primer','frames/lesson-packets',
  'frames/evidence-frames','trails/evidence-trails','trails/trails'
);
const study=runInNewContext(source+'\n({extraLessons,packetNodes,packetReference,wireTreeModel,wireAction,wireInspector,packetExamples,packetModel,discoveryFrame,noticeFrame,studyCase,caseIndex,trailIndex,trailView,trailModel,trailOffers,accessFrame,eapolPacket,protectedNotice,delimiterCrc,aggregateStream,setupLink,linkAction,capabilityFrame,transitionPacket,feedbackReport,wifiCrc,cckSymbol,evidenceModes,exampleTbTime,bsrUnits,filsBudget})',{document:{addEventListener(){}}});
// A mode with no condition buttons still has one default walkthrough.
function* trailCases(build){
  for(const mode of build(0).modes.keys()){
    const count=build(mode).conditions.length||1;
    for(let condition=0;condition<count;condition++)yield [mode,condition];
  }
}
module.exports={...study,trailCases};
if(require.main===module){
  const samples={};
  // Export each builder once. Preserve the identifiers used by the independent checker.
  const done=new Set();
  for(const id of ['rsn','amsdu','ofdma',...Object.keys(study.trailIndex)]){
    const build=study.trailIndex[id][1];
    if(done.has(build))continue;
    done.add(build);
    for(const [m,c] of trailCases(build)){
      for(const [i,step] of build(m,c).steps.entries()){
        if(!step.frame)continue;
        const key=[id,m,c,i].join('/');
        samples[key]={hex:Buffer.from(step.frame.bytes).toString('hex'),label:step.label};
      }
    }
  }
  process.stdout.write(JSON.stringify(samples));
}
