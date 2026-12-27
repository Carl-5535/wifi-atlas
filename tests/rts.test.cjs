// Run with node --test tests/rts.test.cjs. Uses the same scripts as the site.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['rate','aggregation','throughput','csma','rts']
  .map(file=>readFileSync(join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const {rtsState,rtsHash,csmaState,csmaHash,aggregationState,aggregationHash,throughputModel,useTrafficLink,rtsPair,rtsSnapshot}=runInNewContext(
  source+'\n({rtsState,rtsHash,csmaState,csmaHash,aggregationState,aggregationHash,throughputModel,useTrafficLink,rtsPair,rtsSnapshot})',
  {document:{addEventListener(){}}}
);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const request=(changes={},traffic={})=>{
  const initial=rtsState();
  return throughputModel({...initial,...traffic,contest:{...initial.contest,...changes}});
};
const find=(model,kind)=>model.race.events.find(e=>e.kind===kind);
test('synchronized views compare elapsed time and keep a finished exchange at rest',()=>{
  const state=rtsState();
  const [off,on]=rtsPair(throughputModel(state),state);
  const first=find(off,'collision'),cts=find(on,'cts');
  const atCts=rtsSnapshot(off.race,cts.start+cts.duration);
  assert.equal(atCts.kind,'blind');
  assert.equal(atCts.lanes[1].left,1);
  assert.equal(find(off,'blind').lanes[1].left,0);
  assert.equal(rtsSnapshot(on.race,first.start+first.duration).protected,true);
  assert.equal(rtsSnapshot(on.race,off.race.elapsed).kind,'done');
  assert.equal(rtsSnapshot(on.race,0).kind,'draw');
});
test('a later hidden uplink destroys DATA and overlaps local countdown with airtime',()=>{
  const m=request();
  assert.deepEqual(Array.from(find(m,'draw').lanes,l=>l.left),[2,11]);
  const first=find(m,'blind'),collision=find(m,'collision');
  assert.equal(first.start,34+2*9);
  assert.equal(first.duration,9*9);
  assert.equal(first.lanes[1].left,0);
  assert.equal(collision.start,34+11*9);
  assert.equal(collision.offset,81);
  assert.equal(collision.frame,'DATA');
  near(collision.duration,560.8);
  near(find(m,'timeout').start,34+11*9+560.8);
  assert.equal(m.race.collisions,3);
  near(m.race.wasted,3*(560.8+64)+81+99+144);
  near(m.time,4072);
  near(m.app,16*476*8/4072);
  assert.equal(m.rows.some(r=>r.id==='handshake'),false);
});
test('CTS interrupts hidden countdown and reserves the rest of the exchange',()=>{
  const m=request({rts:true});
  const rts=find(m,'rts'),cts=find(m,'cts'),data=find(m,'send'),ba=find(m,'ba');
  assert.equal(rts.duration,28);
  assert.equal(rts.lanes[1].left,6);
  assert.equal(cts.lanes[1].left,5);
  assert.equal(cts.duration,16+28);
  assert.equal(cts.nav,Math.ceil(16+560.8+48));
  assert.equal(rts.reservation,cts.nav+16+28);
  assert.equal(data.protected,true);
  assert.equal(data.lanes[1].left,5);
  assert.equal(ba.lanes[1].left,5);
  assert.equal(m.race.collisions,0);
  near(m.race.handshake,2*(28+16+28+16));
  near(m.rows.find(r=>r.id==='handshake').moreTime,m.race.handshake);
  near(m.time,1524.6);
  assert.ok(m.app>request().app);
});
test('audible stations pay overhead and simultaneous requests can collide',()=>{
  const normal=request({hidden:false});
  const protectedModel=request({hidden:false,rts:true});
  assert.equal(normal.race.collisions,0);
  assert.equal(protectedModel.race.collisions,0);
  near(protectedModel.time-normal.time,2*88);
  assert.ok(normal.app>protectedModel.app);
  const same=request({seed:1,rts:true});
  assert.equal(find(same,'collision').frame,'RTS');
  assert.equal(find(same,'timeout').ctsTimeout,true);
  assert.equal(find(same,'collision').offset,0);
  near(same.race.wasted,28+64);
  near(same.race.handshake,2*88);
  assert.equal(same.race.events.filter(e=>e.kind==='cts').length,2);
  assert.equal(same.race.events.filter(e=>e.kind==='send').length,2);
  assert.ok(!same.race.events.some(e=>e.kind==='retry'));
});
test('CSMA, RTS and Throughput keep topology and PHY without changing old links',()=>{
  assert.equal(rtsHash(rtsState()),'#features/rts');
  assert.equal(csmaHash(csmaState()),'#features/csma');
  assert.equal(csmaState('512-8-4-100-0!3-1').contest.hidden,undefined);
  for (const hidden of [true,false]) for (const rts of [true,false]) {
    const state={...rtsState(),tcp:1,mode:0,loss:84,percent:1,contest:{stations:5,seed:786,hidden,rts}};
    useTrafficLink(state,{gen:7,bw:320,mcs:13,nss:8,gi:1.6});
    const read=(hash)=>hash.split('/')[2];
    const fromCsma=csmaState(read(csmaHash(state)));
    const fromTp=aggregationState(read(aggregationHash('throughput',fromCsma)),'throughput');
    const fromRts=rtsState(read(rtsHash(fromTp)));
    assert.equal(rtsHash(fromRts),rtsHash(state));
    assert.equal(fromRts.contest.hidden,hidden);
    assert.equal(fromRts.contest.rts,rts);
    assert.deepEqual(throughputModel(fromRts).race,throughputModel(state).race);
  }
});
test('shared timeline, retry, collision and reservation costs balance across 1536 scenarios',()=>{
  let cases=0;
  for (const stations of [2,3,4,5]) for (const seed of [0,1,17908,89132]) {
    for (const hidden of [false,true]) for (const rts of [false,true]) for (const mode of [0,1,2]) {
      for (const loss of [0,5,255,96]) for (const tcp of [0,1]) {
        const m=request({stations,hidden,rts,seed},{mode,tcp,loss,speed:seed%3,group:4});
        const {race:r,actual:b}=m;
        const attempts=stations*(b.bursts.length+b.rounds);
        near(r.handshake,rts?attempts*88:0);
        near(r.elapsed,r.access+r.wasted+r.handshake+stations*b.time-100*attempts);
        near(m.time,r.elapsed+m.backTime);
        near(m.time,m.rows.reduce((sum,row)=>sum+row.moreTime,m.payload*8/m.phy.mbps));
        near(m.phy.mbps,m.rows.reduce((sum,row)=>sum+row.loss,m.app));
        near(m.mac,m.rows.find(row=>row.id==='retry').rate);
        assert.ok(m.rows.every(row=>row.loss>=0&&row.moreTime>=0));
        assert.equal(r.rounds,attempts+r.collisions);
        let time=0,conflicts=0;
        for(const e of r.events) {
          near(e.start,time);
          time+=e.duration;
          if (e.kind==='collision') {
            assert.equal(e.frame,rts?'RTS':'DATA');
            if (e.offset) assert.ok(hidden&&e.senders.every(i=>i<2));
            conflicts+=Math.max(...e.lengths.map((len,i)=>len+(i===1?e.offset:0)))+64;
          }
          for (const l of e.lanes) assert.ok(l.left>=0&&l.left<=l.cw);
        }
        near(r.wasted,conflicts);
        near(r.elapsed,time);
        assert.ok(r.events.at(-1).lanes.every(l=>l.done));
        cases++;
      }
    }
  }
  assert.equal(cases,1536);
});
