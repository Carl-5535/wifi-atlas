const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=['rate','aggregation','studio','explore']
  .map(file=>readFileSync(join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const labState={bytes:512,group:4,loss:68,ssn:4092,speed:0};
const {simulateBatch,batchTransmissions,transmissionIndex,aggregationDetail,roamSignal,specLabel,specValue}=runInNewContext(
  source+'\n({simulateBatch,batchTransmissions,transmissionIndex,aggregationDetail,roamSignal,specLabel,specValue})',
  {labState,document:{addEventListener(){}}}
);
test('the airtime ruler traces the correct packets and includes every response exactly once',()=>{
  for (const mode of ['amsdu','ampdu']) {
    const batch=simulateBatch(mode,labState);
    const events=batchTransmissions(batch);
    assert.deepEqual(Array.from(events,e=>[e.group,e.repeat,e.ids.join('')]),[
      [0,false,'0123'],[0,true,mode==='amsdu'?'0123':'2'],
      [1,false,'4567'],[1,true,mode==='amsdu'?'4567':'6']
    ]);
    assert.ok(Math.abs(events.reduce((sum,e)=>sum+e.tx.time,0)-batch.time)<1e-8);
    assert.equal(events[0].tx.answer,mode==='amsdu'?'timeout':'ba');
    assert.equal(events[3].tx.answer,'ack');
    const clean=simulateBatch(mode,{...labState,loss:0});
    assert.equal(batchTransmissions(clean).length,2);
  }
});
test('selection follows G if an earlier retry goes away or the group size changes',()=>{
  const selection={packet:6,repeat:true};
  const position=(loss,group)=>transmissionIndex(batchTransmissions(simulateBatch('ampdu',{...labState,loss,group})),selection);
  assert.equal(position(68,4),3);
  assert.equal(position(64,4),2);
  assert.equal(position(0,4),1);
  assert.equal(position(64,8),1);
  assert.equal(position(4,8),0);
});
test('Block ACK inspection uses a local bit offset after sequence wrap and handles a silent group',()=>{
  const batch=simulateBatch('ampdu',labState);
  assert.match(aggregationDetail('blockack',batch,0),/b2 对应序列号 4094/);
  assert.match(aggregationDetail('blockack',batch,1),/0x0B.*b2 对应序列号 2/);
  const silent=simulateBatch('ampdu',{...labState,loss:240});
  assert.match(aggregationDetail('blockack',silent,1),/没有收到.*超时/);
  assert.equal(batchTransmissions(silent).at(-1).ids.join(''),'4567');
});
test('roaming slider preserves the three sample positions and changes monotonically',()=>{
  assert.deepEqual([0,50,100].map(p=>Array.from(roamSignal(p))),[[-42,-80],[-62,-61],[-80,-43]]);
  for (let p=1;p<=100;p++) {
    const [a,b]=roamSignal(p-1),[c,d]=roamSignal(p);
    assert.ok(a>=c && b<=d);
  }
});
test('trend and comparison use the same units and select the larger a/b entry for each metric',()=>{
  const ab={rate:'54 / 11 Mbps',width:'20 / 22 MHz'};
  assert.equal(specValue(ab,'rate'),54);
  assert.equal(specValue(ab,'width'),22);
  assert.equal(specLabel(ab,'width'),'22 MHz');
  assert.equal(specValue({rate:'9.6 Gbps'},'rate'),9600);
  assert.ok(Number.isNaN(specValue({rate:'待定'},'rate')));
});
