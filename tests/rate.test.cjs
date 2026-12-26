// Run with node --test tests/rate.test.cjs. No browser or packages needed.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=readFileSync(join(__dirname,'..','rate.js'),'utf8');
const {phyRate,rateNumber,rateHash,rateState}=runInNewContext(
  source+'\n({phyRate,rateNumber,rateHash,rateState})',
  {document:{addEventListener(){}}}
);

test('HE and EHT full-band examples and HE RU rates',()=>{
  const base={gen:6,bw:80,mcs:11,nss:2,gi:0.8};
  for (const [change,expected] of [
    [{},'1201'],[{gi:1.6},'1134.3'],[{gi:3.2},'1020.8'],[{mcs:0,bw:20,nss:1},'8.6'],
    [{gen:7,bw:320,mcs:13},'5764.7'],[{gen:7,bw:320,mcs:13,nss:8},'23058.8']
  ]) assert.equal(rateNumber(phyRate({...base,...change}).mbps),expected);
  for (const [tones,expected] of [[24,'7.1'],[102,'30'],[234,'68.8']]) {
    assert.equal(rateNumber(phyRate({...base,mcs:5,nss:1},tones).mbps),expected);
  }
});

test('all 2832 selectable rates and round trips between lessons',()=>{
  // Use sixths of an information bit and tenths of a microsecond so the
  // reference calculation rounds the exact integer ratio only once.
  const sixths=[3,6,9,12,18,24,27,30,36,40,45,50,54,60];
  let checked=0;
  for (const gen of [6,7]) for (const [bw,tones] of [[20,234],[40,468],[80,980],[160,1960],[320,3920]]) {
    if (gen===6 && bw===320) continue;
    for (let mcs=0;mcs<=(gen===6?11:13);mcs++) for (let nss=1;nss<=8;nss++) for (const gi of [0.8,1.6,3.2]) {
      const cfg={gen,bw,mcs,nss,gi};
      const num=tones*sixths[mcs]*nss*100, den=6*(128+gi*10);
      const expected=Math.floor((2*num+den)/(2*den))/10;
      assert.equal(Number(rateNumber(phyRate(cfg).mbps)),expected,JSON.stringify(cfg));
      for (const id of ['phy','gi','mcs','nss']) {
        const state=rateState(id,rateHash(id,cfg).split('/')[2]);
        for (const field of Object.keys(cfg)) assert.equal(state[field],cfg[field]);
        if (id==='nss') assert.ok(Math.min(state.tx,state.rx,state.rank)>=nss);
      }
      checked++;
    }
  }
  assert.equal(checked,2832);
});

test('unsupported HE combinations and malformed links revert to the default example',()=>{
  for (const key of ['6-320-11-1-0.8','6-80-12-1-1.6','7-80-14-2-0.8','7-40-3-0-0.8','7-20-0-1-0.4','invalid']) {
    assert.equal(rateHash('phy',rateState('phy',key)),'#features/phy');
  }
});
