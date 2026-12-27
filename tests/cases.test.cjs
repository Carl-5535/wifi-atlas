const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts('content/data',...lessonFiles,'content/topics','labs/rate','frames/frames','frames/packet-terms','frames/packet-decode','frames/packet-pdml','frames/packet-tree','cases/case-models','cases/case-view');
const {studyCase,caseIndex,features,caseStudyView,noticeFrame,hexBytes,tailModel,roamModel,edcaModel}=runInNewContext(
  source+'\n({studyCase,caseIndex,features,caseStudyView,noticeFrame,hexBytes,tailModel,roamModel,edcaModel})',
  {document:{addEventListener(){}},icon:()=>''});
const stats=(id,s)=>Array.from(studyCase(id,s).stats,([,value])=>value);
test('every companion example is attached to one topic and renders for every control combination',()=>{
  for (const id of Object.keys(caseIndex)) {
    assert.ok(features[id]);
    let combinations=[{}];
    for (const c of studyCase(id).controls) combinations=combinations.flatMap(s=>c.labels.map((_,i)=>({...s,[c.key]:i})));
    for (const values of combinations) {
      const run=studyCase(id,values);
      assert.ok(run.stages.length>1&&Object.keys(run.sources).length);
      for(const [name,value,action] of run.stages) assert.ok(name&&value!=null&&action);
      const out=caseStudyView(id,{values,stage:15});
      assert.doesNotMatch(out,/undefined|NaN|Infinity|练习|OpenWrt/);
    }
  }
});
test('WMM advertises all four ACs and VO sometimes loses to BE or collides',()=>{
  const wmm=noticeFrame('wmm');
  assert.equal(hexBytes(wmm.bytes.slice(44,-4)),'dd 18 00 50 f2 02 01 01 00 00 03 a4 00 00 27 a4 00 00 42 43 5e 00 62 32 2f 00');
  assert.equal(edcaModel(3,3).txop,1504);
  assert.equal(edcaModel(3,3).time,61);
  assert.equal(stats('csma',{drawA:3,drawB:0})[0],'B 先发');
  assert.equal(stats('csma',{drawA:3,drawB:2})[0],'同槽碰撞');
  assert.equal(stats('csma',{drawA:1,drawB:6})[0],'A 先发');
});
test('TIM bitmap separates buffered unicast, DTIM group indicator, and delivery-enabled ACs',()=>{
  for(const count of [0,1,2])for(const group of [0,1])for(const unicast of [0,1]) {
    const tim=noticeFrame('tim',{count,unicast,group});
    assert.deepEqual(Array.from(tim.bytes.slice(44,-4)),[5,4,count,3,count?0:group,unicast*8]);
  }
  assert.equal(stats('twt',{method:1,pending:1})[2],0);
  assert.equal(stats('twt',{count:2})[1],'204.8 ms');
});
test('roaming assumptions isolate scanning, BTM decisions, FT fallback and playback deadline',()=>{
  assert.equal(roamModel(0,0,0).total,100);
  assert.equal(roamModel(1,0,0).total,64);
  assert.equal(roamModel(1,2,0).total,64);
  assert.equal(roamModel(1,1,1).total,27);
  assert.equal(roamModel(1,1,2).over,39);
});
test('p99 can improve while the application still misses the same number of packets',()=>{
  const a=tailModel(0,0),b=tailModel(1,0),c=tailModel(1,3);
  assert.equal(a.mean,b.mean);
  assert.equal(b.p95,8);
  assert.equal(b.p99,108);
  assert.equal(c.p99,8);
  assert.equal(b.late,c.late+3);
});
test('examples handle missing responses and cases where enabling a feature gives no benefit',()=>{
  assert.equal(stats('bss',{station:2})[1],'拒绝关联');
  assert.equal(stats('mcs',{power:1,noise:1,failed:4})[0],'20 dB');
  assert.equal(stats('mu',{feedback:2,frames:1})[2],'多用 200 μs');
  assert.equal(stats('ofdma',{miss:1})[2],'512 B');
  assert.equal(stats('wide',{busy:1,can:1})[1],'0 MHz');
  assert.equal(stats('wide',{busy:2,can:1})[1],'60 MHz');
  assert.equal(stats('rsn',{network:3})[1],'不使用');
  assert.equal(stats('rsn',{network:2,failure:1})[1],'待确认');
  assert.equal(stats('mlo',{radio:0})[2],'600 μs');
  assert.equal(stats('mlo',{radio:1})[2],'1000 μs');
  assert.equal(stats('mlo',{radio:2})[2],'1100 μs');
  for(const radio of [0,1,2])assert.equal(stats('mlo',{radio,busy:2})[2],'1300 μs');
});
