const test=require('node:test');
const assert=require('node:assert/strict');
const {extraLessons,packetModel,trailModel,trailOffers,wireTreeModel,wifiCrc}=require('./trail-samples.cjs');

const record=(id,condition=0)=>trailModel(id,{mode:trailModel(id).modes.length-1,condition});
const field=(frame,key)=>frame.fields.find(f=>f.key===key);
const bytes=(frame,key)=>Buffer.from(field(frame,key).octets);
const row=(frame,key)=>wireTreeModel(frame).rows.find(r=>r.f.key===key);
const number=(frame,key)=>bytes(frame,key).readUIntLE(0,bytes(frame,key).length);

test('independent records retain existing modes and point at decoded bytes for each condition',()=>{
  for(const id of 'bsr pmksa fils ranging gcr hwmp qosmap autorate trigger reorder smps puncture beam ehtdup'.split(' ')){
    const {mode,modes,conditions}=record(id);
    assert.equal(mode,['trigger','puncture'].includes(id)?2:1,id);
    if(mode===2)assert.equal(modes[1],'独立例帧');
    assert.ok(trailOffers(id,mode));
    for(const c of conditions.keys()){
      const t=record(id,c);
      assert.equal(t.active,t.steps[0]);
      assert.equal(t.condition,c);
      assert.ok(t.scope&&t.limit&&t.result&&Object.keys(t.refs).length,id);
      for(const step of t.steps){
        assert.ok(step.note&&step.value&&step.role,id);
        if(!step.frame){assert.equal(step.key,'');continue}
        const r=row(step.frame,step.key);
        assert.ok(r?.display.filter,id+' '+step.key);
        assert.equal(r.display.teaching,false);
      }
    }
  }
});

test('BSS fixes its independent association reply to 01, even with multiple candidates',()=>{
  for(const mode of [0,1]){
    const t=trailModel('bss',{mode});
    assert.match(t.scope,/…:01/);
    const reply=t.steps.find(s=>s.frame?.bytes[0]===16).frame;
    assert.equal(reply.bytes[21],1);
    assert.equal(number(reply,'status'),0);
  }
});

test('sensing differences reproduce the displayed mean without rounding each input first',()=>{
  const run=extraLessons.sensing.run;
  for(let v=1;v<=9;v++){
    const {math,stats}=run(1,v);
    const pairs=[...math.matchAll(/\|(\d\.\d{8}) − (\d\.\d{8})\| ≈ (\d\.\d{8})/g)];
    assert.equal(pairs.length,5);
    const sum=pairs.reduce((s,[,a,b,d])=>{
      assert.ok(Math.abs(Math.abs(a-b)-d)<1.1e-8);
      return s+Number(d);
    },0);
    assert.ok(Math.abs(sum/5-Number(stats[2][1]))<0.00051);
    assert.match(run(2,v).math,/缺第二组/);
  }
  assert.match(run(1,6).math,/2\.17222350.*0\.4344/);
});

test('BSRP carries two five-byte assignments, zero has a report and timeout has none',()=>{
  const [poll,a,b]=record('bsr').steps;
  assert.equal(number(poll.frame,'length')&15,4);
  for(const [i,s] of [a,b].entries()){
    const key=i?'userB':'userA';
    assert.equal(field(poll.frame,key).offset,24+i*5);
    assert.equal(number(poll.frame,key)&4095,3+i);
    assert.equal(bytes(s.frame,'ta')[5],2+i);
    assert.deepEqual(bytes(s.frame,'ra'),bytes(poll.frame,'ta'));
    assert.equal(number(s.frame,'bsrControl')>>>24,3-i);
    assert.equal(row(s.frame,'bsrControl').parts.at(-1).display.filter,'wlan.htc.he.a_control.bsr.queue_size_all');
  }
  assert.match(record('bsr').result,/1280 B/);
  assert.equal(number(record('bsr',1).steps[2].frame,'bsrControl')>>>24,0);
  assert.equal(record('bsr',2).steps[2].frame,null);
  assert.match(record('bsr',2).result,/仅确认甲/);
});

test('a PMKID is a candidate, not a successful reuse event',()=>{
  const [hit,miss,absent]=[0,1,2].map(c=>record('pmksa',c).steps);
  for(const s of [hit,miss]){
    assert.equal(number(s[0].frame,'pmkid'),1);
    assert.equal(bytes(s[0].frame,'cacheId').toString('hex'),'000102030405060708090a0b0c0d0e0f');
    assert.equal(number(s[2].frame,'status'),0);
  }
  assert.equal(hit.at(-1).value,'省去完整 EAP');
  assert.equal(miss.at(-1).value,'执行完整 EAP');
  assert.equal(field(absent[0].frame,'pmkid'),undefined);
  assert.equal(absent.at(-1).value,'执行完整 EAP');
});

test('FILS pairs the same BSS and distinguishes failure before association from no association reply',()=>{
  const ok=record('fils'),fail=record('fils',1),timeout=record('fils',2);
  for(const [i,{frame}] of ok.steps.entries()){
    assert.equal(bytes(frame,'bssid')[5],1);
    if(i<2){
      assert.equal(number(frame,'algo'),4);
      assert.equal(number(frame,'transaction'),i+1);
    }
  }
  assert.equal(number(ok.steps[3].frame,'status'),0);
  assert.equal(number(fail.steps[1].frame,'status'),1);
  assert.equal(fail.steps.filter(s=>s.frame).length,2);
  assert.equal(timeout.steps[3].frame,null);
  assert.match(ok.result,/20 ms/);
  assert.match(fail.result,/60 ms/);
  assert.match(timeout.result,/70 ms/);
});

test('one ranging round gives a distance only to stations with a complete timestamp pair in both directions',()=>{
  for(const [i,expected] of ['甲 9 m，乙 缺测','甲 9 m，乙 12 m','甲 缺测，乙 12 m'].entries()){
    assert.ok(record('ranging',i).result.startsWith(expected));
  }
});

test('GCR compares one SSN per sender. HWMP compares one target across senders',()=>{
  const [,a,b,c,d]=record('gcr').steps;
  for(const s of [a,b,d]){
    assert.equal(number(s.frame,'control')>>1&15,6);
    assert.equal(number(s.frame,'ssn')>>4,100);
    assert.deepEqual(bytes(s.frame,'gcrGroup'),bytes(a.frame,'gcrGroup'));
  }
  assert.equal(bytes(b.frame,'bitmap')[0],0);
  assert.equal(c.frame,null);
  assert.match(record('gcr').result,/乙的零位.*丙的接收状态未知/);
  for(const [i,sn] of [42,41,43].entries()){
    const [direct,via,,next]=record('hwmp',i).steps;
    assert.deepEqual(bytes(direct.frame,'prep_targ_sta'),bytes(via.frame,'prep_targ_sta'));
    assert.equal(number(via.frame,'prep_targ_sn'),sn);
    assert.equal(number(via.frame,'prep_metric'),3);
    assert.equal(next.value,'去 C 先发 '+(sn<42?'C':'B'));
  }
});

test('IP DS and ECN stay fixed across local policies. Rate scores count attempts',()=>{
  for(const [i,tid] of [5,6,0].entries()){
    const frame=record('qosmap',i).steps[0].frame;
    assert.equal(frame.bytes[35],0xba);
    assert.equal(number(frame,'qos')&15,tid);
    assert.equal(row(frame,'dsByte').parts[0].display.filter,'ip.dsfield.dscp');
  }
  for(const [i,n] of [9,4].entries()){
    const {steps,result}=record('autorate',i);
    assert.equal(steps.length,10);
    assert.equal(steps.filter(s=>!s.warn).length,n);
    assert.equal(new Set(steps.map(s=>s.role.split(' · ')[0])).size,n);
    assert.ok(result.includes(extraLessons.autorate.run(i+1,1).math));
  }
});

test('Basic Trigger lengths round-trip through L-SIG and match or contradict a separate HE TB record',()=>{
  for(const [i,length] of [448,454,448].entries()){
    const frame=packetModel('ofdma',i);
    assert.equal(number(frame,'length')>>4,length);
    assert.equal(length%3,1);
    const time=20+4*Math.ceil((length+5)/3);
    assert.equal(time,(i===1?56:48)+40*14.4);
  }
  const [start,,calc,observed]=record('trigger').steps;
  assert.equal(number(start.frame,'length')>>4,448);
  assert.match(start.note,/480 余 0/);
  assert.equal(calc.value,'624 μs');
  assert.equal(observed.value,calc.value);
  assert.equal(record('trigger',1).steps.at(-1).value,'638.4 μs');
  assert.equal(record('trigger',2).steps.at(-1).value,'结束未知');
});

test('BA confirms 4 and 5 before release. The same SSN and TID anchor the retry',()=>{
  const t=record('reorder'),ack=t.steps[4].frame;
  assert.deepEqual(Array.from(t.steps.slice(0,4),({frame})=>number(frame,'seq')>>4),[1,2,4,5]);
  assert.equal(number(ack,'control')>>12,6);
  assert.equal(number(ack,'ssn0')>>4,1);
  assert.equal(bytes(ack,'map0')[0],0x1b);
  assert.match(t.result,/已交 2 份，暂存 2 份/);
  const retry=record('reorder',1).steps.at(-1).frame;
  assert.equal(number(retry,'seq')>>4,3);
  assert.equal(number(retry,'qos')&15,6);
  assert.equal(retry.bytes[1]&8,8);
  assert.match(record('reorder',2).result,/已交 4 份，暂存 0 份，跳过 1 份/);
});

test('single-byte CRC trace follows the actual input and exposes every register and wire order',()=>{
  const trace=[];
  assert.equal(wifiCrc([65],trace),0xd3d99e8b);
  const {math}=extraLessons.fcs.run(0,1);
  const expected=['7FFFFFDF','D2477CCF','849B3D47','AFF51D83','BA420DE1','B09985D0','584CC2E8','2C266174'];
  assert.deepEqual(trace.map(s=>s.register.toString(16).toUpperCase()),expected);
  assert.deepEqual(Array.from(math.matchAll(/<code>(\w+)<\/code>/g),m=>m[1]),expected);
  assert.match(math,/D3D99E8B.*8B 9E D9 D3/);
  assert.match(extraLessons.fcs.run(1,1).math,/A4DEAE1D.*1D AE DE A4/);
});

test('ACS keeps the older color variants and checks the DS channel for each scan log',()=>{
  for(const [i,ch] of [6,1,11].entries()){
    assert.ok(field(packetModel('acs',i),'color'));
    const beacon=packetModel('acs',i+3);
    assert.equal(bytes(beacon,'dsHead').toString('hex'),'0301');
    assert.equal(number(beacon,'dsChannel'),ch);
    assert.equal(row(beacon,'dsChannel').display.filter,'wlan.ds.current_channel');
    assert.match(beacon.guide[1],/扫描日志/);
  }
});

test('dynamic SMPS prepares the same receiver but actual streams require a PHY record',()=>{
  const [cap,mode,rts,cts,phy]=record('smps').steps;
  assert.equal(bytes(cap.frame,'htMap').readUInt16LE(),0xffff);
  assert.equal(number(mode.frame,'flags')>>2&3,1);
  assert.deepEqual(bytes(rts.frame,'ra'),bytes(mode.frame,'sa'));
  assert.deepEqual(bytes(rts.frame,'ta'),bytes(cts.frame,'ra'));
  assert.equal(phy.value,'HT MCS 8');
  assert.equal(record('smps',1).steps.at(-1).value,'HT MCS 0');
  assert.equal(number(record('smps',2).steps[1].frame,'flags')>>2&3,0);
  assert.equal(record('smps',3).steps.at(-1).frame,null);
});

test('puncturing, beam weights and DUP resolve only with the matching transmission evidence',()=>{
  assert.match(record('puncture').result,/1、3、4/);
  assert.match(record('puncture',1).result,/1 × 20 MHz/);
  assert.match(record('puncture',2).result,/不能/);
  for(const [i,value] of ['2','1.41','2','记录缺失'].entries()){
    assert.equal(record('beam',i).steps.at(-1).value,value);
  }
  for(const [i,decision] of ['确认启用','仍未知','未启用'].entries()){
    assert.ok(record('ehtdup',i).result.includes(decision));
  }
});
