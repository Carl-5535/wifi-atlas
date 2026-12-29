const test=require('node:test');
const assert=require('node:assert/strict');
const {trailIndex,trailView,trailModel,trailOffers,accessFrame,eapolPacket,protectedNotice,delimiterCrc,aggregateStream,setupLink,linkAction,capabilityFrame,transitionPacket,feedbackReport,wifiCrc}=require('./trail-samples.cjs');
const field=(frame,key)=>frame.fields.find(f=>f.key===key);
const raw=(frame,key)=>Buffer.from(field(frame,key).octets);
const le=(frame,key)=>raw(frame,key).readUInt16LE();
test('RNR points to a candidate but never proves that the terminal heard it',()=>{
  const [hint,scan,miss]=[0,1,2].map(condition=>trailModel('rnr',{condition}));
  assert.equal(raw(hint.active.frame,'channel')[0],37);
  assert.equal(raw(hint.active.frame,'params')[0]&2,2);
  assert.equal(field(scan.active.frame,'ie'),undefined);
  assert.match(scan.steps[1].note,/37/);
  assert.equal(miss.steps.at(-1).label,'没有听到');
  assert.ok(!miss.steps.at(-1).frame);
  assert.doesNotMatch(miss.result,/确认候选/);
});
test('5 GHz selection follows capability and observed load, then confirms the BSSID',()=>{
  for(const condition of [0,1,2]){
    const t=trailModel('band5',{condition});
    assert.equal(t.mode,3);
    assert.deepEqual(raw(t.steps.at(-1).frame,'bssid'),raw(t.steps[condition?0:1].frame,'bssid'));
  }
  assert.ok(trailOffers('band5',2));
  assert.ok(!trailOffers('csa',2)&&!trailOffers('dfs',2));
});
test('a single 6 GHz UPR supplies the same access details as the later Beacon in the FD example',()=>{
  const upr=trailModel('upr');
  const response=upr.steps[2].frame;
  assert.equal(response.bytes[0],0x50);
  assert.equal(raw(response,'tsf').readBigUInt64LE(),40n*1024n);
  assert.ok(upr.steps.slice(2).every(s=>s.frame===response));
  assert.equal(trailModel('upr',{condition:0}).steps.slice(2).every(s=>s.frame.bytes[0]===0x50),true);
  for(const condition of [0,1]){
    const fd=trailModel('fd',{condition}),summary=fd.steps[2].frame,beacon=fd.steps.at(-1).frame;
    assert.equal(raw(summary,'action')[0],34);
    assert.equal(field(summary,'akm'),undefined);
    assert.equal(beacon.bytes[0],0x80);
    assert.equal(raw(beacon,'tsf').readBigUInt64LE(),100n*1024n);
    assert.deepEqual(raw(summary,'bssid'),raw(beacon,'bssid'));
    for(const key of ['identifier','bssid','akm','pmf','primary','heWidth']){
      assert.deepEqual(raw(beacon,key),raw(response,key),key);
    }
    assert.match(fd.result,/Authentication.*Association/);
  }
  assert.match(upr.result,/Authentication.*Association/);
  for(const id of ['upr','fd']){
    assert.doesNotMatch(trailModel(id,{condition:2}).result,/Authentication/);
  }
});
test('walkthrough branches render all field offsets including partial frames and missing replies',()=>{
  assert.equal(Object.keys(trailIndex).length,113);
  for(const [id,[,build]] of Object.entries(trailIndex)){
    const initial=trailModel(id);
    assert.equal(initial.active,initial.steps[0],id);
    assert.ok(initial.steps.some(s=>s.frame)||initial.calculation,id);
    for(let mode=0;mode<initial.modes.length;mode++) for(let condition=0;condition<build(mode).conditions.length;condition++){
      const t=trailModel(id,{mode,condition});
      assert.equal(t.index,0,id+'/'+mode+'/'+condition);
      assert.equal(t.active,t.steps[0],id);
      for(const [index,step] of t.steps.entries()){
        const html=trailView(id,{mode,condition,index,inspect:true}),frame=step.frame;
        assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
        if(!frame){assert.doesNotMatch(html,/data-byte=|class="field-position"/);continue}
        assert.ok(field(frame,step.key),id+'/'+step.label+'/'+step.key);
        const {offset:start,octets}=field(frame,step.key);
        const markers=Array.from(html.matchAll(/class="field-position".*?left:([\d.]+)%;width:([\d.]+)%/g));
        assert.equal(markers.length,2);
        for(const [,left,width] of markers) {
          assert.ok(Math.abs(left*frame.bytes.length/100-start)<1e-6);
          assert.ok(Math.abs(width*frame.bytes.length/100-octets.length)<1e-6);
        }
        assert.equal(new Set(frame.fields.map(f=>f.key)).size,frame.fields.length);
        let offset=0;
        for(const f of frame.fields){
          assert.equal(f.offset,offset);
          assert.ok(f.note&&f.octets.length);
          assert.deepEqual(raw(frame,f.key),Buffer.from(frame.bytes.slice(offset,offset+f.octets.length)));
          offset+=f.octets.length;
        }
        assert.equal(offset,frame.bytes.length);
        assert.equal(html.match(/data-byte=/g).length,offset);
        if(frame.fields.at(-1).key==='fcs'){
          const bad=id==='ofdma'||id==='mu'?step.label==='HE TB · B'&&condition===2:false;
          assert.equal(wifiCrc(frame.bytes)===0x2144df1c,!bad);
        }
      }
    }
  }
});
test('individual TWT starts at the request, with delivery only after acceptance and wake',()=>{
  const normal=trailModel('twt'),reject=trailModel('twt',{condition:1}),miss=trailModel('twt',{condition:2});
  assert.equal(normal.modes[normal.mode],'个体 TWT');
  assert.equal(normal.active.label,'请求');
  assert.deepEqual(Array.from(normal.steps,s=>s.label),['请求','应答','休眠与缓存','到达窗口','核对交付']);
  assert.equal(le(normal.steps[1].frame,'request')>>1&7,4);
  assert.equal(le(reject.steps[1].frame,'request')>>1&7,7);
  assert.equal(reject.steps.length,2);
  assert.equal(miss.steps.at(-1).value,'本轮未收到');
  assert.equal(miss.steps.at(-1).frame,null);
});
test('R-TWT consistently sends downlink voice and counts both waiting and sending',()=>{
  for(const [condition,elapsed] of [[0,4],[1,2],[2,3]]){
    const t=trailModel('rtwt',{condition});
    if(condition)assert.equal(raw(t.active.frame,'dlMap')[0],64);
    assert.equal(t.steps.at(-2).role,'AP → 终端');
    assert.equal(t.steps.at(-1).warn,elapsed>2);
    assert.equal(t.steps.at(-1).value,elapsed+' ms 用时');
  }
});
test('DFS before startup, monitoring and an actual migration have different evidence',()=>{
  const during=trailModel('dfs'),before=trailModel('dfs',{condition:1}),clear=trailModel('dfs',{condition:2});
  for(const t of [before,clear])assert.ok(t.steps.every(s=>!s.frame));
  assert.equal(before.steps.at(-1).label,'重新选频');
  assert.equal(clear.steps.at(-1).label,'持续监测');
  assert.equal(raw(during.steps.at(-2).frame,'next')[0],44);
  assert.equal(raw(during.steps.at(-1).frame,'primary')[0],44);
});
test('CSA missing one reminder is different from receiving no notice or lacking support',()=>{
  const cases=[0,1,2,3].map(condition=>trailModel('csa',{condition}));
  assert.ok(cases.every(t=>t.active.label==='原信道'));
  assert.deepEqual(cases.map(t=>t.steps.at(-1).label),['验证结果','验证结果','重新扫描','不能跟随']);
  assert.equal(raw(cases[1].steps[1].frame,'count')[0],2);
  assert.equal(cases[1].steps[2].frame,null);
  assert.equal(raw(cases[1].steps[3].frame,'primary')[0],44);
  assert.ok(cases[2].steps.slice(1).every(s=>!s.frame));
  assert.equal(cases[3].steps[3].frame,null);
});
test('scan list reads the primary channel back from HE Operation and leaves UPR frames to the UPR path',()=>{
  const labels=condition=>trailModel('psc',{condition}).steps.map(s=>s.label).join(',');
  assert.equal(labels(0),'列出 PSC,监听 CH 5,读主信道,完整通告');
  assert.equal(labels(1),'列出 PSC,监听 CH 5,低频段线索,定向监听,读主信道,完整通告');
  assert.equal(labels(2),'列出 PSC,监听 CH 5,未捕获');
  const noHint=trailModel('psc',{condition:3});
  assert.ok(noHint.steps.every(s=>!s.frame));
  assert.equal(noHint.steps.at(-1).value,'漏过 CH 9');
  assert.doesNotMatch(trailModel('psc',{condition:1}).result,/扫完全部/);
  // Stay on the first step even when it has no packet.
  assert.equal(trailModel('psc').active.label,'列出 PSC');
  assert.equal(trailModel('psc',{condition:1}).active.label,'列出 PSC');
  assert.equal(trailModel('psc').steps[0].frame,null);
  for (const [condition,ch] of [[0,5],[1,9]]) {
    const t=trailModel('psc',{condition}),read=t.steps.find(s=>s.label==='读主信道'),beacon=read.frame;
    assert.equal(read.key,'primary');
    assert.equal(raw(beacon,'primary')[0],ch);
    assert.equal(beacon.fields.at(-2).key,'minRate');
    // CH 5 stays silent only when the primary is not a PSC; the RNR clue then names CH 9.
    assert.equal(t.steps[1].frame===null,condition===1);
    assert.equal(t.steps[1].warn,condition===1);
    assert.match(t.result,ch===5?/1\.54 s.*6\.04 s/:/RNR 读到 CH 9/);
  }
  const miss=trailModel('psc',{condition:2});
  assert.equal(miss.steps.at(-1).label,'未捕获');
  assert.equal(miss.steps.at(-1).frame,null);
  const clue=trailModel('psc',{condition:1}).steps.find(s=>s.label==='低频段线索').frame;
  assert.equal(raw(clue,'operating')[1],9);
  assert.equal(raw(clue,'params')[0]&32,0);
  const upr=trailModel('upr');
  assert.equal(raw(upr.steps[0].frame,'params')[0]&32,32);
  assert.ok(upr.steps.some(s=>s.label==='40 TU'));
  // The RNR lesson hosts its walkthrough in the main lab; the byte reader carries the 13/16 B record.
  // Discovery walkthroughs add a one-line storyline and a message-order diagram.
  const seq=trailView('psc',{});
  assert.match(seq,/wire-story/);
  assert.match(seq,/trail-seq/);
  assert.equal((seq.match(/seq-time">100 TU</g)||[]).length,1);
  assert.equal((seq.match(/data-trail-step="/g)||[]).length,7);
  const pscSeq=trailView('psc',{condition:1});
  assert.equal((pscSeq.match(/seq-time">0 TU</g)||[]).length,1);
  assert.equal((pscSeq.match(/seq-time">100 TU</g)||[]).length,1);
  const uprView=trailView('upr',{});
  assert.match(uprView,/Probe Response/);
  assert.match(uprView,/wire-story/);
  for(const id of ['psc','band6','upr','fd']) assert.match(trailView(id,{}),/wire-story/,id);
  // The 6 GHz band lesson keeps the low-band RNR as its starting point and has no mode row.
  const band=trailModel('band6');
  assert.equal(band.modes.join(','),'从低频段找到 6 GHz');
  assert.equal(band.steps.map(s=>s.label).join(','),'邻居线索,核对信道,监听信标,核对主信道,完整通告');
  assert.doesNotMatch(trailView('band6',{}),/data-trail-mode/);
  assert.equal(raw(trailModel('band6',{condition:1}).steps.at(-1).frame,'primary')[0],9);
  assert.notDeepEqual(raw(band.steps[0].frame,'sa'),raw(band.steps[0].frame,'neighbor'));
  assert.equal(raw(band.steps[0].frame,'short')[0],128);
});
test('mode rows offer only the current lesson\'s own modes',()=>{
  const row=id=>[...trailView(id,{}).matchAll(/data-trail-mode="(\d)"[^>]*>([^<]+)</g)].map(m=>m[2]).join(',');
  // Shared models: other lessons' processes stay on their pages.
  for (const id of ['psc','upr','fd','qam4096','csa','wpa2','uhr','rts','dsss']) assert.equal(row(id),'',id);
  // Modes a lesson owns explicitly, and every mode of a model it uses alone.
  for(const id of ['rsn','acs','roam','csma','mlo']) assert.equal(row(id),'',id);
  assert.equal(row('twt'),'个体 TWT,广播 TWT');
  assert.equal(row('dot1x'),'按条件追踪,企业接入报文');
  assert.equal(row('mapc'),'协调分时,协调复用');
  assert.equal(row('edca'),'按条件追踪,队列争用');
  assert.equal(row('cck'),'5.5 Mbps CCK,11 Mbps CCK');
  assert.equal(row('ofdma'),'上行分频,下行分频');
  assert.equal(row('mu'),'上行分流,探测与下行分流');
  assert.equal(row('blockack'),'64 位,256 位,多 TID');
  assert.equal(row('ftm'),'时间配对,参考校正');
  assert.equal(row('ampdu'),'A-MPDU,两层聚合');
  assert.equal(row('amsdu'),'A-MSDU,两层聚合');
  assert.equal(row('band6'),'');
  assert.doesNotMatch(trailView('psc',{}),/相关技术/);
  // Every offered mode still renders for the lesson that offers it, and each lesson keeps its own.
  for(const [id,[,build,initial]] of Object.entries(trailIndex)) {
    assert.ok(trailOffers(id,initial),id);
    for(let m=0;m<build(0).modes.length;m++) if(trailOffers(id,m)) assert.doesNotMatch(trailView(id,{mode:m}),/undefined|NaN/,id+' '+m);
  }
});
test('security choices change RSN, RSNXE, EAP and EAPOL fields and lengths',()=>{
  for(const [m,akm] of [2,8,1,18,2].entries()){
    for(const kind of ['beacon','assoc'])assert.equal(raw(accessFrame(m,kind),'akm')[3],akm);
  }
  assert.equal(raw(accessFrame(1,'beacon'),'h2e')[0],32);
  assert.equal(le(accessFrame(3,'reply'),'group'),19);
  for(let i=-2;i<=0;i++)assert.equal(raw(eapolPacket(2,i),'code')[0],i+3);
  for(let m=0;m<4;m++)for(let n=1;n<=4;n++){
    const p=eapolPacket(m,n);
    assert.equal(raw(p,'body').readUInt16BE(),p.bytes.length-40);
    assert.equal(raw(p,'dataLen').readUInt16BE(),p.bytes.length-135);
    assert.equal(raw(p,'info').readUInt16BE()&0xfff8,[0,0x88,0x108,0x13c8,0x308][n]);
    assert.equal(Number(raw(p,'replay').readBigUInt64BE()),Math.ceil(n/2));
    assert.equal(raw(p,'fc')[1],n%2?2:1);
  }
  assert.equal(field(protectedNotice(false),'mmie'),undefined);
  assert.equal(raw(protectedNotice(true),'mmie')[1],16);
  assert.equal(trailModel('dot1x',{mode:1,condition:1}).steps.some(s=>s.label==='M4'),false);
});
test('四次握手只显示收到的消息，缺回复时停在对应的等待步骤',()=>{
  for(const [condition,labels] of ['M1,等待 M2','M1,M2,M3,M4','M1,M2,M3,等待 M4'].entries()){
    const {steps}=trailModel('fourway',{condition});
    assert.equal(steps.map(s=>s.label).join(','),labels);
    assert.equal(steps.at(-1).warn,condition!==1);
    assert.equal(!!steps.at(-1).frame,condition===1);
  }
});
test('SAE commits and confirms pair two directions before association and EAPOL',()=>{
  const {steps}=trailModel('wpa3');
  const auth=steps.slice(1,5).map(step=>step.frame);
  assert.deepEqual(Array.from(auth,p=>p.bytes.length),[147,147,68,68]);
  for(const [i,p] of auth.entries()){
    assert.equal(le(p,'algo'),3);
    assert.equal(le(p,'transaction'),i<2?1:2);
    assert.equal(le(p,'status'),0);
    assert.deepEqual(raw(p,'bssid'),raw(steps[0].frame,'bssid'));
    assert.deepEqual(raw(p,'sa'),raw(auth[i^1],'da'));
    assert.deepEqual(raw(p,'sa'),raw(steps[5+(i%2)].frame,'sa'));
    assert.deepEqual(raw(p,'sa'),raw(steps[8-(i%2)].frame,'ta'));
    if(i<2){
      assert.equal(le(p,'saeGroup'),19);
      assert.equal(raw(p,'scalar').length,32);
      assert.equal(raw(p,'element').length,64);
      assert.equal(raw(p,'saeId').toString(),'psk4internet');
      assert.equal(raw(p,'idHead').toString('hex'),'ff0d21');
    }else{
      assert.equal(le(p,'sendConfirm'),1);
      assert.equal(raw(p,'confirm').length,32);
      assert.ok(!field(p,'scalar'));
    }
  }
  assert.notDeepEqual(raw(auth[0],'element'),raw(auth[1],'element'));
  assert.notDeepEqual(raw(auth[2],'confirm'),raw(auth[3],'confirm'));
  assert.equal(trailModel('wpa3',{condition:1}).steps.at(-1).label,'等待超时');
});
test('deaggregation preserves 4-byte boundaries, separate checks, retry IDs and cost',()=>{
  assert.equal(delimiterCrc(0),0x14);
  const costs=condition=>JSON.parse(JSON.stringify(trailModel('ampdu',{condition}).costs));
  assert.deepEqual(costs(0),[[107,0],[157,0],[143,0]]);
  assert.deepEqual(costs(1),[[107,107],[157,37],[143,71]]);
  assert.deepEqual(costs(2),[null,[157,37],[143,71]]);
  for(const [mode,size] of [107,157,143].entries()){
    const {packet,parts,hit}=aggregateStream(mode,0);
    assert.equal(packet.bytes.length,size);
    for(const p of parts){
      assert.equal(p.start%4,0);
      const start=p.start+(mode?4:0);
      assert.equal(wifiCrc(packet.bytes.slice(start,start+p.len)),0x2144df1c);
    }
    const bad=aggregateStream(mode,1);
    const changed=bad.packet.bytes.filter((b,i)=>b!==packet.bytes[i]);
    assert.deepEqual(Array.from(changed),[67]);
    const retry=trailModel('ampdu',{mode,condition:1}).steps.at(-1).frame;
    assert.equal(le(retry,'seq')>>4,100+hit);
    assert.equal(retry.bytes[1]&8,8);
    if(mode){
      const fault=aggregateStream(mode,2),offset=parts[hit].start;
      assert.equal(fault.packet.bytes[offset+2]^packet.bytes[offset+2],1);
      assert.equal(fault.packet.bytes[parts[hit+1].start+3],78);
    }
  }
});
test('compressed BA window at bit 70 and Multi-TID are different formats',()=>{
  const t=trailModel('blockack',{mode:1,index:2});
  assert.equal(le(t.active.frame,'ssn0')&15,4);
  assert.equal(raw(t.active.frame,'map0').length,32);
  assert.equal(t.active.frame.bytes[t.active.byte],191);
  assert.match(trailView('blockack',{mode:1,index:2,inspect:true}),/data-byte="28" aria-current="true"/);
  const multi=trailModel('blockack',{mode:2}).steps[2].frame;
  assert.equal(le(multi,'control'),0x1006);
  assert.equal(le(multi,'id1')>>12,6);
  assert.equal(le(multi,'ssn1')>>4,700);
});
test('triggered uplink pairs addresses, AIDs and SSNs and distinguishes no response from a bad FCS',()=>{
  const ok=trailModel('ofdma'),ba=ok.steps.at(-1).frame;
  assert.equal(le(ba,'control'),22);
  for(const i of [0,1]){
    const user=ok.steps[2+i].frame;
    assert.equal(le(ba,'ssn'+i),le(user,'seq'));
    assert.equal(le(ba,'id'+i),3+i);
  }
  const missing=trailModel('ofdma',{condition:1}),bad=trailModel('ofdma',{condition:2});
  assert.equal(missing.steps[3].frame,null);
  assert.ok(bad.steps[3].frame);
  assert.deepEqual(bad.steps.at(-1).frame.bytes,missing.steps.at(-1).frame.bytes);
  const report=feedbackReport();
  assert.equal(raw(report,'mimo').readUIntLE(0,5)/2**30|0,12);
  const angles=raw(report,'angles').readUIntLE(0,3);
  assert.deepEqual([angles&127,angles>>7&31,angles>>12&127,angles>>19],[35,9,18,8]);
});
test('link setup, individual status, TID map, mode notification and actual link stay distinct',()=>{
  for(const reply of [false,true]){
    const p=setupLink(reply);
    assert.equal(field(p,'ml').offset+2+raw(p,'ml')[1],p.bytes.length-4);
    assert.equal(field(p,'profile').offset+2+raw(p,'profile')[1],p.bytes.length-4);
    assert.equal(field(p,'common').offset+raw(p,'common')[0],field(p,'profile').offset);
  }
  assert.equal(le(setupLink(true,true),'status'),0);
  assert.equal(le(setupLink(true,true),'innerStatus'),12);
  assert.equal(raw(linkAction('map',false,false),'tid6')[0],2);
  assert.equal(le(linkAction('map',true,true),'status'),133);
  assert.equal(field(linkAction('eml',false,true),'links'),undefined);
  assert.equal(le(linkAction('eml',true,false),'links'),3);
  for(const [mode,condition,mac] of [[0,1,1],[1,0,3],[1,1,1],[2,0,3],[2,1,1]]){
    const end=trailModel('mlo',{mode,condition}).steps.at(-1).frame;
    assert.equal(raw(end,'ta')[5],mac);
    assert.deepEqual(raw(end,'ta'),raw(end,'third'));
    assert.equal(le(end,'qos')&15,6);
  }
});
test('scan, rates and FT paths distinguish current and target APs',()=>{
  assert.equal(le(capabilityFrame(1,1),'tx'),0xfffa);
  assert.equal(le(capabilityFrame(4,1),'rx'),0xfffe);
  assert.equal(le(capabilityFrame(6,2),'status'),18);
  assert.equal(raw(transitionPacket(false,false),'da')[5],3);
  assert.equal(raw(transitionPacket(true,false),'da')[5],1);
  assert.equal(raw(transitionPacket(true,false),'target')[5],3);
  for(const ds of [false,true]) for(const reply of [false,true]){
    const frame=transitionPacket(ds,reply);
    assert.equal(field(frame,'ft').offset+2+raw(frame,'ft')[1],frame.bytes.length-4);
    assert.equal(raw(transitionPacket(ds,false,true),'current')[5],1);
    assert.equal(le(transitionPacket(ds,true,false,true),'status'),54);
  }
  assert.match(trailModel('ft',{mode:2,condition:2}).result,/79 ms/);
});
