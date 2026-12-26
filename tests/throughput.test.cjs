// Run with node --test tests/throughput.test.cjs, without a browser.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['rate.js','aggregation.js','throughput.js']
  .map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
const {aggregationState,aggregationHash,throughputModel,useTrafficLink,simulateBatch}=runInNewContext(
  source+'\n({aggregationState,aggregationHash,throughputModel,useTrafficLink,simulateBatch})',
  {document:{addEventListener(){}}}
);
const initial=aggregationState(null,'throughput');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);

test('UDP and TCP use the same forward batch and separate reverse acknowledgements',()=>{
  const udp=throughputModel(initial);
  const tcp=throughputModel({...initial,tcp:1});
  near(udp.time,964.8);
  near(udp.phy.mbps,936/13.6);
  near(udp.app,8*8*(512-8-20-8)/964.8);
  assert.equal(udp.back,null);
  assert.equal(tcp.bits,8*8*(512-8-20-20));
  assert.equal(tcp.back.payload,4*48);
  assert.equal(tcp.back.bursts.length,1);
  // Four 48 B reverse MSDUs in one A-MPDU take three symbols, then a BA.
  near(tcp.back.time,100+44+3*13.6+48);
  near(tcp.actual.goodput,udp.actual.goodput);
  near(tcp.app,29696/1197.6);
  const single=throughputModel({...initial,mode:0,tcp:1});
  assert.equal(single.back.bursts.length,4);
  near(single.back.time,4*(100+44+13.6+44));
});
test('timeout is charged only for the excess over normal feedback',()=>{
  const msdu=throughputModel({...initial,mode:1});
  near(msdu.extraWait,64-44);
  near(msdu.rows.find(r=>r.id==='retry').moreTime,msdu.actual.retryTime+20);
  const missed=throughputModel({...initial,loss:255,group:2});
  near(missed.extraWait,4*(64-48));
  assert.equal(missed.actual.resent,4096);
});
test('all 36864 transport, aggregation, size, grouping, preset and error combinations balance',()=>{
  let checked=0;
  for (const bytes of [128,512,1500]) for (const group of (bytes===1500?[2,4]:[2,4,8])) {
    for (let speed=0;speed<3;speed++) for(let loss=0;loss<256;loss++) {
      for(const mode of [0,1,2]) for(const tcp of [0,1]) {
        const state={...initial,bytes,group,speed,loss,mode,tcp};
        const m=throughputModel(state);
        const mac=simulateBatch(['single','amsdu','ampdu'][mode],state);
        const retry=m.rows.find(r=>r.id==='retry');
        near(retry.rate,mac.goodput);
        near(retry.before,m.clean.goodput);
        near(m.bits,(bytes-(tcp?48:36))*64);
        near(m.app,m.bits/(mac.time+(m.back?.time||0)));
        near(m.rows.reduce((sum,r)=>sum+r.loss,m.app),m.phy.mbps);
        near(m.rows.reduce((sum,r)=>sum+r.moreTime,mac.payload*8/m.phy.mbps),m.time);
        assert.ok(m.rows.every(r=>r.loss>=0 && r.rate>0 && r.moreTime>=0));
        assert.equal(retry.loss===0,loss===0);
        assert.ok(m.app<=m.cleanApp && m.app<mac.goodput);
        checked++;
      }
    }
  }
  assert.equal(checked,36864);
});
test('custom PHY rates and diagram units survive URL serialization',()=>{
  for(const link of [{gen:6,bw:20,mcs:0,nss:1,gi:3.2},{gen:7,bw:320,mcs:13,nss:8,gi:1.6}]) {
    const state={...initial,bytes:1500,group:4,ssn:4092,mode:1,tcp:1,percent:1};
    useTrafficLink(state,link);
    assert.equal(state.group,link.gen===6?2:4);
    const url=aggregationHash('throughput',state);
    const parsed=aggregationState(url.split('/')[2],'throughput');
    assert.equal(aggregationHash('throughput',parsed),url);
    near(throughputModel(parsed).app,throughputModel(state).app);
    assert.equal(parsed.percent,1);
    assert.equal(parsed.custom.gen,link.gen);
  }
  assert.equal(aggregationHash('throughput',initial),'#features/throughput');
  assert.equal(aggregationHash('ampdu',aggregationState('512-4-12-100-1')),'#features/ampdu/512-4-12-100-1');
});
