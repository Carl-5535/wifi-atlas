const test=require('node:test');
const assert=require('node:assert/strict');
const {trailIndex,trailView,trailModel,accessFrame,eapolPacket,protectedNotice,delimiterCrc,aggregateStream,setupLink,linkAction,capabilityFrame,transitionPacket,reportPrefix,wifiCrc}=require('./trail-samples.cjs');
const field=(frame,key)=>frame.fields.find(f=>f.key===key);
const raw=(frame,key)=>Buffer.from(field(frame,key).octets);
const le=(frame,key)=>raw(frame,key).readUInt16LE();
test('walkthrough branches render all field offsets including partial frames and missing replies',()=>{
  assert.equal(Object.keys(trailIndex).length,49);
  for(const [id,[,build]] of Object.entries(trailIndex)){
    const initial=trailModel(id);
    assert.ok(initial.active.frame||initial.calculation,id);
    for(let mode=0;mode<initial.modes.length;mode++) for(let condition=0;condition<build(mode).conditions.length;condition++){
      const t=trailModel(id,{mode,condition});
      assert.ok(t.active);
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
  assert.equal(trailModel('rsn',{condition:1}).steps.some(s=>s.label==='M4'),false);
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
  const t=trailModel('blockack',{mode:1});
  assert.equal(le(t.active.frame,'ssn0')&15,4);
  assert.equal(raw(t.active.frame,'map0').length,32);
  assert.equal(t.active.frame.bytes[t.active.byte],191);
  assert.match(trailView('blockack',{mode:1,inspect:true}),/data-byte="28" aria-current="true"/);
  const multi=trailModel('blockack',{mode:2}).active.frame;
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
  assert.equal(missing.active.frame,null);
  assert.ok(bad.active.frame);
  assert.deepEqual(bad.steps.at(-1).frame.bytes,missing.steps.at(-1).frame.bytes);
  const report=reportPrefix();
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
  assert.match(trailModel('roam',{mode:1,condition:2}).result,/79 ms/);
});
