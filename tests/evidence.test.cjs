const test=require('node:test');
const assert=require('node:assert/strict');
const {extraLessons,packetModel,trailModel,trailOffers,wireTreeModel,wifiCrc}=require('./trail-samples.cjs');

const record=(id,condition=0)=>trailModel(id,{mode:trailModel(id).modes.length-1,condition});
const field=(frame,key)=>frame.fields.find(f=>f.key===key);
const bytes=(frame,key)=>Buffer.from(field(frame,key).octets);
const row=(frame,key)=>wireTreeModel(frame).rows.find(r=>r.f.key===key);
const number=(frame,key)=>bytes(frame,key).readUIntLE(0,bytes(frame,key).length);

test('independent records retain existing modes and point at decoded bytes for each condition',()=>{
  for(const id of 'bsr pmksa fils ranging gcr hwmp qosmap autorate trigger reorder smps puncture beam ehtdup btm neighbor dpp owe'.split(' ')){
    const {mode,modes,conditions}=record(id);
    assert.equal(mode,['trigger','puncture','btm','neighbor','owe'].includes(id)?2:1,id);
    if(mode===2)assert.equal(modes[1],id==='owe'?'公共热点报文':'独立例帧');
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

test('RSN keeps SAE and group CCMP fixed while the pairwise selector and client support change',()=>{
  const [a,b,both]=[1,2,3].map(condition=>trailModel('rsn',{condition}));
  for(const [i,t] of [a,b,both].entries()){
    const frame=t.active.frame;
    assert.equal(frame,t.steps[1].frame);
    assert.equal(bytes(frame,'cipher').toString('hex'),'000fac04');
    assert.equal(bytes(frame,'pairCipher').toString('hex'),i?'000fac09':'000fac04');
    assert.equal(bytes(frame,'akm').toString('hex'),'000fac08');
    assert.equal(bytes(frame,'pmf')[0],192);
    if(t===b){assert.ok(t.steps.at(-1).warn&&!t.steps.at(-1).frame);continue}
    const request=t.steps.at(-1).frame;
    assert.equal(request.bytes[0],0);
    for(const k of ['pairCipher','akm','bssid'])assert.deepEqual(bytes(request,k),bytes(frame,k));
  }
  assert.deepEqual(bytes(b.active.frame,'fcs'),bytes(both.active.frame,'fcs'));
});
test('WPA2 local evidence stops after M2 while missing M4 still has M3',()=>{
  const [ok,lost,mismatch]=[0,1,2].map(condition=>trailModel('wpa2',{condition}));
  const messages=t=>t.steps.filter(s=>s.frame&&field(s.frame,'info')).map(s=>s.label).join();
  assert.equal(messages(ok),'M1,M2,M3,M4');
  assert.equal(messages(lost),'M1,M2,M3');
  assert.equal(messages(mismatch),'M1,M2');
  assert.equal(number(mismatch.steps[2].frame,'status'),0);
  assert.ok(mismatch.steps.slice(-2).every(s=>!s.frame&&s.warn));
  assert.match(mismatch.steps.at(-1).note,/配置记录/);
  assert.match(lost.result,/不能凭缺帧/);
});
test('EAP Failure has a four-byte body, no Type and no ensuing key exchange',()=>{
  const [denied,cut]=[2,3].map(condition=>trailModel('dot1x',{mode:1,condition}));
  const result=denied.steps.at(-2).frame;
  assert.equal(field(result,'code').offset,36);
  assert.deepEqual(result.bytes.slice(34,-4).join(),[0,4,4,9,0,4].join());
  assert.equal(field(result,'method'),undefined);
  assert.equal(bytes(result,'ta')[5],1);
  assert.match(row(result,'code').display.value,/Failure/);
  assert.equal(number(cut.steps.at(-2).frame,'identifier'),1);
  assert.match(cut.result,/未知/);
  for(const t of [denied,cut]){
    assert.equal(t.steps.at(-1).frame,null);
    assert.ok(!t.steps.some(s=>s.frame&&field(s.frame,'info')));
  }
});
test('BTM acceptance is from the station while rejection or admission comes from the target',()=>{
  for(const c of [0,1,2]){
    const [proposal,accept,request,reply]=record('btm',c).steps.map(s=>s.frame);
    assert.equal(number(proposal,'token'),23);
    assert.equal(number(accept,'token'),23);
    assert.equal(number(accept,'status'),0);
    assert.deepEqual(bytes(proposal,'sa'),bytes(accept,'da'));
    assert.deepEqual(bytes(accept,'sa'),bytes(request,'sa'));
    assert.deepEqual(bytes(request,'current'),bytes(accept,'da'));
    assert.deepEqual(bytes(request,'da'),bytes(accept,'target'));
    if(c===2){assert.equal(reply,null);continue}
    assert.deepEqual(bytes(reply,'sa'),bytes(request,'da'));
    assert.deepEqual(bytes(reply,'da'),bytes(request,'sa'));
    assert.equal(number(reply,'status'),c?17:0);
    assert.equal(number(reply,'aid')&16383,c?0:5);
    assert.equal(field(reply,'token'),undefined);
  }
});
test('DPP distinguishes a presence announcement, response status, configuration log and no response',()=>{
  for(const c of [0,1,2]){
    const t=record('dpp',c),[presence,request,response]=t.steps.map(s=>s.frame);
    assert.equal(number(presence,'dppSubtype'),13);
    assert.equal(number(request,'dppSubtype'),0);
    assert.deepEqual(bytes(presence,'sa'),bytes(request,'da'));
    if(c===2){assert.equal(response,null);continue}
    assert.deepEqual(bytes(response,'sa'),bytes(request,'da'));
    assert.deepEqual(bytes(response,'da'),bytes(request,'sa'));
    assert.equal(response.bytes.slice(24,-4).join(),[4,9,80,111,154,26,1,1,0,16,1,0,c].join());
    assert.equal(t.steps.length,c?3:5);
    assert.equal(t.steps.at(-1).label,c?'认证回应':'查交付');
  }
});
test('OWE transition pointers match the other BSS and each actual request chooses one BSSID',()=>{
  for(const c of [0,1]){
    const [open,owe,req,reply,log]=record('owe',c).steps.map(s=>s.frame);
    for(const [a,b] of [[open,owe],[owe,open]]){
      assert.deepEqual(bytes(a,'other'),bytes(b,'bssid'));
      assert.equal(number(a,'transitionType'),28);
      assert.equal(number(a,'peerLength'),bytes(a,'peerName').length);
      assert.equal(bytes(a,'transitionHead')[1],11+number(a,'peerLength'));
    }
    assert.equal(number(open,'cap')&16,0);
    assert.equal(field(open,'akm'),undefined);
    assert.equal(bytes(owe,'akm')[3],18);
    assert.equal(bytes(owe,'ssidHead')[1],0);
    assert.deepEqual(bytes(req,'da'),bytes(c?open:owe,'bssid'));
    assert.deepEqual(bytes(req,'ssid').subarray(2),bytes(c?owe:open,'peerName'));
    assert.deepEqual(bytes(reply,'sa'),bytes(req,'da'));
    assert.equal(number(reply,'status'),0);
    for(const f of [req,reply]){
      assert.equal(field(f,'group')?.octets[0],c?undefined:19);
      assert.equal(field(f,'akm')?.octets[3],c?undefined:18);
    }
    assert.equal(log,null);
  }
});
test('one neighbor response encodes both entries and actual dwell includes any fallback channels',()=>{
  const [request,first,second]=record('neighbor').steps.map(s=>s.frame);
  assert.equal(number(request,'token'),number(first,'token'));
  assert.equal(first,second);
  assert.deepEqual(bytes(first,'sa'),bytes(request,'da'));
  for(const [i,prefix] of ['','2_'].entries()){
    assert.equal(bytes(first,prefix+'ie').toString('hex'),'340d');
    assert.equal(bytes(first,prefix+'candidate')[5],3+i);
    assert.equal(field(first,prefix+'channel').offset,40+i*15);
    assert.equal(number(first,prefix+'channel'),44+i*4);
  }
  assert.match(record('neighbor').result,/12 ms/);
  assert.match(record('neighbor',1).result,/48 ms/);
  assert.match(record('neighbor',2).result,/48 ms/);
  assert.equal(record('neighbor',2).steps[1].frame,null);
});
test('BSRP reply duration subtracts SIFS and one simultaneous uplink, independently of No Ack',()=>{
  for(const c of [0,1,2]){
    const [poll,a,b]=record('bsr',c).steps;
    assert.equal(number(poll.frame,'length')>>4,70);
    const remaining=number(poll.frame,'duration')-16-(48+5*14.4);
    assert.equal(remaining,632);
    for(const {frame} of [a,b].filter(s=>s.frame)){
      assert.equal(number(frame,'duration'),remaining);
      assert.equal(number(frame,'qos'),0x20);
      assert.match(row(frame,'qos').parts[1].display.value,/No Ack/);
      assert.equal(number(frame,'fcs'),wifiCrc(frame.bytes.slice(0,-4)));
    }
  }
});
test('CSA ties the two-count target to a later beacon on the same TSF clock',()=>{
  for(const mode of [0,2]){
    const [old,notice,action,current]=trailModel('csa',{mode}).steps.map(s=>s.frame);
    const tsf=f=>Number(bytes(f,'tsf').readBigUInt64LE());
    const interval=number(old,'interval')*1024;
    assert.equal(tsf(notice)-tsf(old),interval);
    assert.equal(tsf(current)-tsf(notice),number(notice,'count')*interval);
    assert.deepEqual([old,notice,action,current].map(f=>number(f,field(f,'seq')?'seq':'sequence')>>4),[36,37,39,41]);
    for(const f of [notice,action,current])assert.deepEqual(bytes(f,'bssid'),bytes(old,'bssid'));
    assert.equal(field(action,'tsf'),undefined);
    assert.equal(number(action,'count'),1);
    assert.equal(number(current,'primary'),number(notice,'next'));
  }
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
