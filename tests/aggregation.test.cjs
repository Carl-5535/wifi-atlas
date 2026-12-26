// Run with node --test tests/aggregation.test.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['rate.js','aggregation.js'].map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
const {aggregationState,aggregationHash,simulateBatch,compareBatch,seqNo}=runInNewContext(
  source+'\n({aggregationState,aggregationHash,simulateBatch,compareBatch,seqNo})',
  {document:{addEventListener(){}}}
);
const base=aggregationState();
test('one bad MSDU in the default burst, no duplicate payload counted',()=>{
  const [single,amsdu,ampdu]=compareBatch(base);
  assert.equal(amsdu.bursts[0].first.length,4256);
  assert.equal(ampdu.bursts[0].first.length,4382);
  assert.equal(ampdu.bursts[0].bitmap,0xfb);
  assert.equal(ampdu.bursts[0].repeat.answer,'ack');
  assert.equal(amsdu.bursts[0].first.answer,'timeout');
  assert.equal(amsdu.resent,4096);
  assert.equal(ampdu.resent,512);
  assert.equal(single.time,2324);
  assert.equal(amsdu.time.toFixed(1),'1402.4');
  assert.equal(ampdu.time.toFixed(1),'964.8');
  assert.equal(ampdu.goodput.toFixed(1),'34.0');
  assert.equal(amsdu.goodput.toFixed(1),'23.4');
  assert.equal(amsdu.clean.goodput.toFixed(1),'47.4');
  assert.equal(ampdu.clean.goodput.toFixed(1),'46.2');
});
test('two errors within one burst vs two bursts, wrap and no response',()=>{
  const a=aggregationState('512-4-12-4092-0'), b=aggregationState('512-4-68-4092-0');
  assert.equal(simulateBatch('amsdu',a).resent,2048);
  assert.equal(simulateBatch('amsdu',b).resent,4096);
  const same=simulateBatch('ampdu',a), apart=simulateBatch('ampdu',b);
  assert.equal(same.resent,1024);
  assert.equal(apart.resent,same.resent);
  assert.ok(same.time<apart.time);
  assert.equal(same.bursts[0].repeat.answer,'ba');
  assert.equal(same.bursts[0].bitmap,3);
  assert.equal(apart.bursts[1].bitmap,11);
  assert.equal(apart.bursts[1].seq,0);
  assert.equal(seqNo(4092,7),3);
  const silent=simulateBatch('ampdu',{...a,loss:15});
  assert.equal(silent.bursts[0].bitmap,null);
  assert.equal(silent.bursts[0].first.answer,'timeout');
  assert.equal(silent.bursts[1].bitmap,15);
  for (const key of ['1500-8-3-100-0','0-2-4-100-0','512-4-256-100-0','invalid']) {
    assert.equal(aggregationHash('amsdu',aggregationState(key)),'#features/amsdu');
  }
});
test('all 6144 size, grouping, rate and error pattern combinations',()=>{
  let cases=0;
  for(const bytes of [128,512,1500]) for(const group of (bytes===1500?[2,4]:[2,4,8])) {
    for(let speed=0;speed<3;speed++) for(let loss=0;loss<256;loss++) {
      const state={bytes,group,loss,ssn:100,speed};
      const [single,msdu,mpdu]=compareBatch(state);
      const failed=Array.from({length:8},(_,i)=>i).filter(i=>loss&(1<<i));
      const affected=new Set(failed.map(i=>Math.floor(i/group))).size;
      assert.deepEqual(Array.from(mpdu.retries),failed);
      assert.deepEqual(Array.from(single.retries),failed);
      assert.equal(msdu.resent,affected*group*bytes);
      assert.equal(mpdu.rounds,affected);
      assert.ok(simulateBatch('ampdu',state,true).time>=mpdu.time);
      for (const [i,b] of mpdu.bursts.entries()) {
        const expected=((255-loss)>>(group*i))&((1<<group)-1);
        assert.equal(b.bitmap,expected||null);
      }
      for (const result of [single,msdu,mpdu]) {
        assert.equal(result.payload,bytes*8);
        assert.ok(result.goodput>0 && result.goodput<=result.clean.goodput);
        assert.ok(Math.abs(result.goodput*result.time-bytes*64)<1e-7);
        assert.equal(result.retryTime===0,loss===0);
        assert.ok(result.goodput<[68.84,288.24,1201][speed]);
      }
      cases++;
    }
  }
  assert.equal(cases,6144);
});
