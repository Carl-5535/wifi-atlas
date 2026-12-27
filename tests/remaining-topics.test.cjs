const test=require('node:test');
const assert=require('node:assert/strict');
const {trailIndex,trailModel,trailView,cckSymbol}=require('./trail-samples.cjs');
const model=(id,mode,condition)=>trailModel(id,{mode,condition});
const raw=(packet,name)=>Buffer.from(packet.fields.find(f=>f.key===name).octets);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const list=xs=>Array.from(xs);
test('every path has informative steps, complete labels, reference URLs, and an independent reset',()=>{
  for(const [key,[,build]] of Object.entries(trailIndex)){
    for(let m=0;m<build(0).modes.length;m++){
      for(let c=0;c<build(m).conditions.length;c++){
        const t=model(key,m,c);
        assert.ok(t.scope&&t.figure&&t.limit&&t.result&&t.steps.length>=2,key);
        assert.ok(Object.keys(t.refs).length>0,key);
        for(const value of Object.values(t.refs))assert.match(value,/^https:\/\//);
        assert.match(trailView(key,{mode:m,condition:c}),/data-trail-reset/);
        assert.ok(t.steps.every(a=>a.role&&a.note&&a.value&&a.label),key);
      }
    }
  }
});
test('scan evidence ties RNR to a different BSSID, and timeouts stay empty',()=>{
  const long=model('rnr',1,0),short=model('rnr',1,1),ap=long.active.frame;
  assert.equal(raw(ap,'header')[1],16);
  assert.equal(raw(short.active.frame,'header')[1],13);
  assert.equal(raw(ap,'short').readUInt32LE(),0x4d870280);
  assert.equal(raw(ap,'linkInfo').readUInt16LE(),65);
  assert.notDeepEqual(raw(ap,'sa'),raw(ap,'neighbor'));
  assert.deepEqual(raw(ap,'neighbor'),raw(long.steps.at(-1).frame,'bssid'));
  const c=model('upr',2,0).steps.slice(2,5);
  assert.deepEqual(list(c.map(a=>Number(raw(a.frame,'tsf').readBigUInt64LE()))),[20480,40960,61440]);
  assert.match(model('upr',2,1).result,/不足/);
  assert.equal(model('fd',3,2).active.frame,null);
  assert.equal(raw(model('fd',3,0).active.frame,'control').readUInt16LE()&0x840,0x840);
  assert.equal(raw(model('fd',3,1).active.frame,'control').readUInt16LE()&0x840,0x800);
  assert.equal(model('fd',3,1).active.frame.bytes.length-model('fd',3,0).active.frame.bytes.length,2);
  assert.match(model('ftm',0,0).steps.at(-1).value,/6.00 m/);
  assert.match(model('ftm',0,1).steps.at(-1).value,/5.40 m/);
  assert.equal(model('ftm',0,2).active.frame,null);
  assert.match(model('ftm',1,1).steps.at(-1).value,/6.00 m/);
});
test('channel actions, ECSA, primary and whole block widths agree across steps',()=>{
  const simple=model('csa',0,0),wide=model('csa',2,0);
  assert.deepEqual(list(raw(simple.active.frame,'ecsa')),[60,4,1,115,44,2]);
  assert.deepEqual(list(raw(wide.active.frame,'width')),[194,3,1,42,0]);
  assert.deepEqual(list(wide.steps[2].frame.bytes.slice(24,31)),[0,4,37,3,1,44,1]);
  assert.equal(raw(wide.steps.at(-1).frame,'primary')[0],44);
  assert.equal(model('dfs',1,2).steps.at(-1).frame,null);
  assert.equal(model('wide',1,1).steps.at(-1).value,'80 MHz');
  assert.equal(model('bond',0,2).steps.at(-1).value,'无数据');
  for(const [i,expected] of [320,280,240].entries()){
    const x=model('bw320',2,i);
    assert.equal(x.steps.at(-1).value,expected+' MHz');
    if(i)assert.equal(raw(x.active.frame,'bitmap').readUInt16LE()&2,0);
  }
  assert.equal(model('mru',3,0).steps[2].value,'10 个符号');
  assert.equal(model('mru',3,1).steps[2].value,'25 个符号');
});
test('EMA, ERP and spatial reuse separate absent, allowed and restricted fields',()=>{
  const ema=model('mbssid',1,1).active.frame;
  assert.deepEqual(list(raw(ema,'exclude')),[255,4,56,1,11,0]);
  assert.deepEqual(list(raw(ema,'period')),[255,3,55,3,2]);
  assert.equal(model('mbssid',1,2).active.frame,null);
  assert.equal(raw(model('legacy',0,1).active.frame,'member')[0],255);
  assert.deepEqual([0,1,2].map(c=>raw(model('compat',1,c).active.frame,'erp')[0]),[0,3,2]);
  assert.match(model('acs',0,0).active.value,/36/);
  assert.match(model('acs',0,1).active.value,/44/);
  assert.equal(raw(model('acs',1,0).active.frame,'maxOffset')[0],10);
  assert.equal(model('acs',1,2).active.frame.fields.some(f=>f.key==='maxOffset'),false);
});
test('EDCA internal arbitration, TXOP boundaries, NAV and service periods',()=>{
  assert.match(model('csma',0,0).active.note,/52 μs/);
  assert.match(model('csma',0,0).steps[2].note,/31/);
  assert.deepEqual([0,1,2].map(c=>model('csma',1,c).steps[1].value),['3 轮','2 轮','0 轮']);
  assert.deepEqual([0,1].map(c=>raw(model('rts',2,c).active.frame,'duration').readUInt16LE()),[304,320]);
  assert.equal(model('rts',2,2).active.frame,null);
  assert.equal(raw(model('twt',0,0).active.frame,'aid').readUInt16LE(),0xc003);
  const a=model('twt',2,0),b=model('twt',2,1);
  assert.equal(a.steps[2].frame.bytes[0],200);
  for(const x of [a,b])assert.equal(raw(x.active.frame,'qos')[0],22);
  assert.equal(raw(a.active.frame,'fc')[1]^raw(b.active.frame,'fc')[1],32);
  assert.equal(model('twt',2,2).active.frame,null);
  assert.equal(raw(model('twt',4,0).active.frame,'info').readUInt16LE(),520);
});
test('DBPSK correlation, CCK phase mapping, odd symbol rotation and distinct words',()=>{
  assert.deepEqual([0,1,2].map(c=>model('dsss',0,c).sum),[-11,11,0]);
  assert.deepEqual(list(cckSymbol('0000',false).chips),[1,0,1,2,1,0,3,0]);
  assert.deepEqual(list(cckSymbol('00000110',false).phases),[0,0,1,2]);
  for(const n of [4,8]){
    const words=new Set();
    for(let v=0;v<2**n;v++){
      const bits=v.toString(2).padStart(n,'0');
      const a=cckSymbol(bits,false).chips,b=cckSymbol(bits,true).chips;
      assert.ok(a.every((v,i)=>b[i]===(v+2)%4));
      words.add(a.join(''));
    }
    assert.equal(words.size,2**n);
  }
});
test('normalized DFT power, QAM RMS EVM and MIMO rank limits',()=>{
  eq(model('ofdm',0,0).power[0],100);
  eq(model('ofdm',1,0).power[0],200/3);
  const half=model('ofdm',0,2).power;
  eq(half[0],half[1]);
  eq(half.reduce((a,b)=>a+b),100);
  const a=model('qam64',0,1),b=model('qam4096',3,1);
  assert.equal(a.wrong,false);
  assert.equal(b.wrong,true);
  assert.ok(a.margin>b.margin);
  eq(a.evm,b.evm);
  assert.equal(model('mimo',1,0).x2,-1);
  assert.equal(model('mimo',1,1).x1,null);
  eq(model('mimo',1,2).x1,3);
});
test('GI and packet rounding, rate probes, end-to-end queue and missed deadlines',()=>{
  assert.deepEqual([0,1,2].map(c=>raw(model('gi',0,c).active.frame,'timing')[0]),[128,144,224]);
  assert.equal(model('phy',1,0).unused,0);
  assert.equal(model('phy',1,1).count,2);
  assert.ok(model('mcs',2,0).score>model('mcs',2,0).backup);
  assert.ok(model('mcs',2,2).score<model('mcs',2,2).backup);
  assert.deepEqual([0,1,2].map(c=>model('throughput',3,c).delay),[0,140,10]);
  const limited=model('throughput',3,2);
  assert.equal(limited.queue+limited.discard,1750000);
  assert.equal(model('mapc',0,0).time,1280);
  assert.equal(model('mapc',1,0).time,680);
  assert.equal(model('mapc',1,1).accepted,1);
  assert.deepEqual([0,1,2].map(c=>model('uhr',2,c).failed),[0,4,4]);
  assert.deepEqual([0,1,2].map(c=>model('uhr',2,c).q.p99),[10,108,8]);
});
