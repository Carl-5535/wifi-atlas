// Run from the repository root with node --test tests/csma.test.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=['rate.js','aggregation.js','throughput.js','csma.js']
  .map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
const {csmaState,csmaHash,aggregationHash,aggregationState,throughputModel,nextWindow,useTrafficLink}=runInNewContext(
  source+'\n({csmaState,csmaHash,aggregationHash,aggregationState,throughputModel,nextWindow,useTrafficLink})',
  {document:{addEventListener(){}}}
);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' != '+expected);
const values=(event,field)=>Array.from(event.lanes,l=>l[field]);

test('two simultaneous transmissions use one busy period, freeze C, then retry individually',()=>{
  const m=throughputModel(csmaState()),r=m.race,e=r.events;
  assert.deepEqual(Array.from(e.slice(0,8),event=>event.kind),
    ['draw','difs','slot','slot','collision','timeout','resume','difs']);
  assert.deepEqual(values(e[0],'left'),[2,2,5]);
  assert.deepEqual(values(e[1],'left'),[2,2,5]);
  assert.deepEqual(values(e[2],'left'),[1,1,4]);
  assert.deepEqual(values(e[3],'left'),[0,0,3]);
  assert.deepEqual(Array.from(e[4].senders),[0,1]);
  near(e[4].start,34+2*9);
  near(e[4].duration,44+38*13.6);
  near(e[5].duration,64);
  assert.deepEqual(values(e[6],'cw'),[31,31,15]);
  assert.deepEqual(values(e[6],'left'),[4,9,3]);
  assert.deepEqual(values(e[7],'left'),[4,9,3]);
  assert.deepEqual(values(e[8],'left'),[3,8,2]);
  assert.equal(e.find(ev=>ev.kind==='send').senders[0],2);
  assert.deepEqual(Array.from(e.filter(ev=>ev.kind==='retry'),ev=>ev.senders[0]),[0,1]);
  near(r.nodes[2].frozen,624.8);
  assert.equal(r.collisions,1);
  near(r.access,4*34+11*9);
  near(r.wasted,624.8);
  near(r.elapsed,2686.2);
  near(m.app,24*476*8/2686.2);
  near(m.errorTime,0);
  assert.ok(r.nodes.every(node=>node.cw===15));
  assert.equal(m.rows.find(row=>row.id==='retry').loss,0);
});
test('partial BA, timeout and collision change distinct counters and timing rows',()=>{
  const contest={stations:2,seed:0};
  const partial=throughputModel({...csmaState(),loss:4,contest});
  const ack=partial.race.events.findIndex(event=>event.partial);
  assert.ok(ack>0);
  assert.equal(partial.race.events[ack].kind,'ba');
  assert.equal(partial.race.events[ack+1].lanes[0].cw,15);
  assert.equal(partial.extraWait,0);
  near(partial.retryTime,2*(partial.actual.retryTime-100));
  const whole=throughputModel({...csmaState(),mode:1,loss:4,contest});
  const failed=whole.race.events.findIndex(event=>event.kind==='timeout');
  assert.equal(whole.race.events[failed].senders.length,1);
  assert.equal(whole.race.events[failed+1].lanes[0].cw,31);
  near(whole.extraWait,2*(64-44));
  assert.ok(whole.errorTime>partial.errorTime);
  const lost=throughputModel({...csmaState(),loss:255,group:4,tcp:1});
  near(lost.extraWait,3*2*(64-48));
  near(lost.backTime,3*lost.back.time);
  near(lost.time,lost.macTime+lost.backTime);
  assert.ok(lost.race.collisions>0);
  assert.deepEqual([15,31,63,127,255,511,1023].map(nextWindow),[31,63,127,255,511,1023,1023]);
});
test('seed, custom PHY, errors, mode, transport and display units survive round trips',()=>{
  const state={...csmaState(),mode:1,tcp:1,percent:1,loss:137,contest:{stations:5,seed:94201375}};
  useTrafficLink(state,{gen:7,bw:320,mcs:13,nss:8,gi:1.6});
  const link=aggregationHash('throughput',state);
  const fromTp=aggregationState(link.split('/')[2],'throughput');
  const fromCsma=csmaState(csmaHash(fromTp).split('/')[2]);
  assert.equal(aggregationHash('throughput',fromCsma),link);
  assert.deepEqual(throughputModel(fromCsma).race,throughputModel(state).race);
  assert.equal(csmaHash(csmaState()),'#features/csma');
  for (const bad of ['1-1','6-0','3--1','4-x','2-1234567890','3-3.3']) {
    assert.equal(aggregationState('512-8-4-100-0!'+bad,'throughput').contest,undefined);
  }
  const fixed=throughputModel(aggregationState(null,'throughput'));
  assert.equal(fixed.race,null);
  assert.ok(!fixed.rows.some(row=>row.id==='collision'));
  near(fixed.time,964.8);
});
test('shared channel clock and throughput waterfall balance across 1536 scenarios',()=>{
  let checked=0, repeated=false, mixedLengths=false;
  for(const stations of [2,3,4,5]) for(const seed of [0,1,2,17,43,218,88327,999999999]) {
    for(const mode of [0,1,2]) for(const tcp of [0,1]) for(const group of [2,8]) for(const loss of [0,1,69,255]) {
      const state={...csmaState(),mode,tcp,group,loss,speed:seed%3,contest:{stations,seed}};
      const m=throughputModel(state),r=m.race,b=m.actual;
      const nominal=stations*(b.time-100*(b.bursts.length+b.rounds));
      near(r.elapsed,r.access+r.wasted+nominal);
      near(r.elapsed,r.events.reduce((sum,e)=>sum+e.duration,0));
      near(m.mac,m.rows.find(row=>row.id==='retry').rate);
      near(m.time,r.elapsed+stations*(m.back?.time||0));
      near(m.bits,(512-(tcp?48:36))*64*stations);
      near(m.app,m.bits/m.time);
      near(m.rows.reduce((sum,row)=>sum+row.loss,m.app),m.phy.mbps);
      near(m.rows.reduce((sum,row)=>sum+row.moreTime,m.payload*8/m.phy.mbps),m.time);
      assert.ok(m.rows.every(row=>row.loss>=0 && row.rate>0 && row.moreTime>=0));
      assert.equal(r.rounds,stations*(b.bursts.length+b.rounds)+r.collisions);
      assert.equal(r.events.at(-1).kind,'done');
      assert.ok(r.events.at(-1).lanes.every(l=>l.done));
      const entries=b.bursts.flatMap(({first,repeat})=>repeat?[first,repeat]:[first]);
      const cursors=Array(stations).fill(0);
      let waste=0;
      for(const e of r.events) {
        if (e.kind==='collision') {
          const lengths=e.senders.map(i=>entries[cursors[i]].dataTime);
          if (Math.min(...lengths)!==Math.max(...lengths)) mixedLengths=true;
          near(e.duration,44+Math.max(...lengths));
          waste+=e.duration+64;
        }
        if (e.kind==='send'||e.kind==='retry') cursors[e.senders[0]]++;
        if (e.kind==='resume') {
          if (e.lanes.some(l=>l.cw>=63)) repeated=true;
          assert.ok(e.lanes.every(l=>l.left>=0 && l.left<=l.cw));
        }
      }
      near(r.wasted,waste);
      assert.ok(cursors.every(n=>n===entries.length));
      checked++;
    }
  }
  assert.ok(repeated && mixedLengths);
  assert.equal(checked,1536);
});
