const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['rate','aggregation','throughput','csma','rts','multiuser']
  .map(file=>readFileSync(join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const {allocationModel,mimoSchedule,csmaAttempts,stationPhase,throughputModel,rtsState}=runInNewContext(
  source+'\n({allocationModel,mimoSchedule,csmaAttempts,stationPhase,throughputModel,rtsState})',
  {document:{addEventListener(){}}}
);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8);

test('RU capacity and downlink padding use data tones and a shared end time',()=>{
  const m=allocationModel();
  near(m.active.phy.mbps,30);
  assert.deepEqual(Array.from(m.clients,c=>c.symbols),[2,8,2]);
  assert.equal(m.longest-m.active.symbols,6);
  near(m.longest*m.active.phy.symbol,108.8);
  const changed=allocationModel({sizes:{A:1500}});
  assert.equal(changed.longest,30);
  assert.equal(changed.longest-changed.clients[1].symbols,22);
  near(changed.total,m.total);
});
test('9 RUs, a single user and mixed RU / spatial scheduling keep payloads per receiver',()=>{
  for (const [mcs,bits] of [0.5,4,10*5/6].entries()) {
    const sizes={A:96,D:1500};
    const single=allocationModel({plan:0,sizes,mcs});
    near(single.total,234*bits/13.6);
    const divided=allocationModel({plan:2,sizes,mcs,unit:3});
    near(divided.total,216*bits/13.6);
    assert.equal(divided.active.name,'D');
    assert.equal(divided.longest,Math.ceil(12000/(24*bits)));
    const mixed=allocationModel({plan:3,sizes,mcs,recipient:'D'});
    near(mixed.total,(102*3+24)*bits/13.6);
    assert.equal(mixed.active.name,'D');
    assert.equal(mixed.active.unit,0);
    assert.equal(mixed.active.bytes,1500);
    assert.equal(mixed.clients[0].bytes,96);
  }
});
test('SU and MU schedules finish two two-stream payloads per user',()=>{
  for (const parallel of [0,1]) for (const separation of [0,1,2]) {
    const state={parallel,separation};
    const m=mimoSchedule(state);
    assert.equal(m.slots.length,parallel?2+separation:4);
    assert.equal(m.slots.join(''),'ABAB');
    let completed=0;
    for (const moment of m.slots.keys()) {
      const s=mimoSchedule({...state,moment});
      completed+=s.users.length;
      assert.equal(s.countA+s.countB,completed);
      assert.ok(s.users.length*2<=4);
    }
    const final=mimoSchedule({...state,moment:3});
    assert.equal(final.countA,2);
    assert.equal(final.countB,2);
  }
});
test('station highlights distinguish a collision, a frozen countdown and retry draw',()=>{
  const {race}=throughputModel({...rtsState(),contest:{stations:3,seed:1}});
  const e=race.events[4];
  assert.equal(stationPhase(e,0)[1],'clash');
  assert.equal(stationPhase(e,2)[1],'frozen-count');
  assert.equal(stationPhase(race.events[6],1)[1],'drawn');
  assert.equal(csmaAttempts(race,0)[0],4);
  assert.equal(stationPhase(race.events.at(-1),2)[1],'done');
});
test('tracking counts staggered collisions and protected transactions exactly once',()=>{
  for (const hidden of [false,true]) for (const rts of [false,true]) {
    for (const stations of [2,3,5]) for (const seed of [0,1,2,17908]) {
      const {race}=throughputModel({...rtsState(),loss:9,group:4,contest:{hidden,rts,stations,seed}});
      for (const node of race.nodes) {
        const attempts=csmaAttempts(race,node.i);
        assert.equal(attempts.length,node.sent);
        assert.ok(attempts.every(i=>race.events[i].senders.includes(node.i)));
      }
    }
  }
});
