const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts(
  'content/data',...lessonFiles,'content/topics','frames/frames','frames/packet-terms','frames/packet-decode','frames/packet-pdml','frames/packet-tree','cases/case-models','frames/exchanges',
  'frames/operation-examples','frames/packet-examples'
);
const {packetModel,packetDetails,packetExamples,wifiCrc,hexBytes}=runInNewContext(
  source+'\n({packetModel,packetDetails,packetExamples,wifiCrc,hexBytes})',{document:{addEventListener(){}},icon:()=>''});
const get=(p,k)=>p.fields.find(f=>f.key===k);
test('all supplemental frames have consistent offsets, field selectors and FCS',()=>{
  for (const [id,[,variants]] of Object.entries(packetExamples)) for(const [variant] of variants.entries()){
    const frame=packetModel(id,variant);
    const html=packetDetails(id,{variant});
    assert.doesNotMatch(html,/undefined|NaN/);
    if(!frame){assert.equal(id,'blockack');assert.equal(variant,3);continue}
    assert.equal(new Set(frame.fields.map(f=>f.key)).size,frame.fields.length);
    for(const field of frame.fields) assert.equal(hexBytes(frame.bytes.slice(field.offset,field.offset+field.octets.length)),hexBytes(field.octets));
    assert.equal(frame.fields.at(-1).key,'fcs');
    assert.equal(wifiCrc(frame.bytes),0x2144df1c);
    assert.equal(html.match(/data-byte=/g).length,frame.bytes.length);
    assert.equal(html.match(/aria-current="true"/g).length,1);
    const selected=+html.match(/data-byte="(\d+)" aria-current/)[1];
    assert.equal(html.match(/二进制 ([01]{8})/)[1],frame.bytes[selected].toString(2).padStart(8,'0'));
    assert.doesNotMatch(html,/当前选项省略此字段/);
    if([80,128].includes(frame.bytes[0])) {
      let offset=36;
      const end=get(frame,'fcs').offset;
      while(offset<end) {
        assert.ok(offset+2<=end,id+variant);
        offset+=2+frame.bytes[offset+1];
      }
      assert.equal(offset,end,id+variant);
    }
  }
});
test('RNR distinguishes missing PSD from the 127 code for an unspecified maximum',()=>{
  assert.equal(get(packetModel('rnr',3),'psd'),undefined);
  for(const variant of [4,5]){
    const field=get(packetModel('rnr',variant),'psd');
    assert.equal(field.octets[0],127);
    assert.match(field.note,/未指定.*最大功率谱密度.*当地规定/);
    assert.match(packetDetails('rnr',{variant}),/PSD 特殊值 127/);
  }
});
test('missing, zero, and set fields are different observations',()=>{
  assert.equal(get(packetModel('csa',0),'count'),undefined);
  assert.equal(hexBytes(packetModel('csa',1).bytes.slice(44,-4)),'25 03 01 2c 03');
  assert.equal(get(packetModel('csa',3),'count').octets[0],0);
  assert.equal(get(packetModel('rnr',1),'params'),undefined);
  assert.equal(get(packetModel('rnr',2),'params').octets[0],2);
  assert.equal(get(packetModel('rnr',3),'params').octets[0],34);
  assert.equal(get(packetModel('rnr',4),'header').octets[1],13);
  assert.equal(get(packetModel('rnr',5),'header').octets[1],16);
  assert.equal(get(packetModel('rnr',4),'linkInfo'),undefined);
  assert.equal(hexBytes(get(packetModel('rnr',5),'linkInfo').octets),'41 00');
  assert.equal(hexBytes(get(packetModel('rnr',5),'short').octets),'80 02 87 4d');
  assert.equal(get(packetModel('rnr',5),'neighbor').octets[5],3);
  assert.deepEqual([0,1,2,3].map(v=>get(packetModel('ftm',v),'roles')?.octets[0]),[undefined,0,64,192]);
  for(const id of ['rsn','pmf','wpa2','wpa3']) for (let i=0;i<3;i++){
    const frame=packetModel(id,i);
    assert.equal(frame.bytes[45],frame.bytes.length-50);
    assert.equal(get(frame,'akmCount').octets[0],id==='pmf'||i!==2?1:2);
    assert.equal(get(frame,'pmf').offset,id==='pmf'||i!==2?64:68);
  }
});
test('control, association, QoS and aggregate samples follow the correct address and sequence layouts',()=>{
  assert.deepEqual([0,1,2].map(v=>packetModel('rts',v).bytes.length),[20,14,14]);
  assert.deepEqual([0,1,2].map(v=>Buffer.from(packetModel('rts',v).bytes).readUInt16LE(2)),[304,260,0]);
  assert.equal(get(packetModel('bss',6),'status').octets[0],18);
  assert.equal(hexBytes(get(packetModel('bss',5),'aid').octets),'03 c0');
  const ba=packetModel('blockack',2);
  assert.equal(ba.bytes.length,32);
  assert.equal(Buffer.from(ba.bytes).readUInt16LE(18)>>>4,4092);
  assert.equal(get(ba,'bitmap').octets[0],251);
  const amsdu=packetModel('amsdu',0);
  assert.equal(amsdu.bytes.length,26+17+3+17+4);
  assert.equal(amsdu.bytes[24],128);
  assert.equal(get(amsdu,'dest1').offset,46);
  const retry=packetModel('ampdu',2);
  assert.equal(retry.bytes[1]&8,8);
  assert.equal(hexBytes(get(retry,'seq').octets),hexBytes(get(packetModel('ampdu',1),'seq').octets));
});
const bytes=(id,v,k)=>Buffer.from(get(packetModel(id,v),k).octets);
const word=(id,v,k)=>bytes(id,v,k).readUInt16LE();
test('roaming distinguishes recommendation, refusal and the target reassociation',()=>{
  assert.deepEqual(bytes('roam',0,'token'),bytes('roam',1,'token'));
  assert.deepEqual(bytes('roam',2,'token'),bytes('roam',3,'token'));
  assert.equal(bytes('roam',1,'ie')[1],13);
  assert.equal(bytes('roam',2,'ie')[1],16);
  const target=bytes('roam',1,'candidate');
  assert.deepEqual(bytes('roam',2,'candidate'),target);
  assert.deepEqual(bytes('roam',3,'target'),target);
  assert.equal(get(packetModel('roam',4),'target'),undefined);
  assert.equal(word('roam',5,'algorithm'),2);
  assert.deepEqual(bytes('roam',7,'current'),bytes('roam',2,'sa'));
  assert.deepEqual(bytes('roam',7,'da'),target);
  assert.deepEqual(bytes('roam',8,'sa'),target);
  assert.equal(word('roam',8,'status'),0);
});
test('ADDBA agreement and BAR refer to the same TID and starting sequence as BA',()=>{
  const params=word('blockack',4,'parameters');
  assert.equal(params>>>6,64);
  assert.equal(params,word('blockack',5,'parameters'));
  assert.equal(word('blockack',6,'status'),37);
  assert.equal((params>>>2)&15,word('blockack',7,'bar')>>>12);
  assert.equal(word('blockack',7,'bar'),word('blockack',1,'ba'));
  for(const i of [4,7,1])assert.equal(word('blockack',i,'ssn')>>>4,100);
  assert.deepEqual(bytes('blockack',7,'ra'),bytes('blockack',1,'ta'));
});
test('TWT proposal, acceptance and rejection change the command, not the duration units',()=>{
  for(const v of [0,1,2]){
    const req=word('twt',v,'request');
    assert.equal(req&1,Number(v===0));
    assert.equal(req>>1&7,[1,4,7][v]);
    assert.equal(word('twt',v,'mantissa')*2**(req>>10&31),102400);
    assert.equal(bytes('twt',v,'min')[0]*256,2048);
    assert.equal(bytes('twt',v,'target').readBigUInt64LE(),1024000n);
  }
});
test('FTM uses the preceding exchange and a local interval from a separate clock',()=>{
  assert.equal(bytes('ftm',5,'token')[0],bytes('ftm',7,'follow')[0]);
  const apNs=(bytes('ftm',7,'toa').readUIntLE(0,6)-bytes('ftm',7,'tod').readUIntLE(0,6))/10;
  assert.equal((apNs-(340000-300000))*0.30/2,6);
  assert.equal(packetModel('ftm',6).bytes.length,14);
});
test('nested MBSSID lengths, link identity and omitted EML fields',()=>{
  for (const v of [1,2]){
    const p=packetModel('mbssid',v);
    assert.equal(get(p,'ie').octets[1],get(p,'fcs').offset-get(p,'indicator').offset);
    for(let i=1;i<=v;i++) {
      const start=get(p,'profile'+i);
      assert.equal(start.offset+2+start.octets[1],get(p,'index'+i).offset+5);
    }
  }
  assert.notDeepEqual(bytes('mlo',0,'bssid'),bytes('mlo',1,'bssid'));
  assert.deepEqual(bytes('mlo',0,'mld'),bytes('mlo',1,'mld'));
  for(const v of [0,1,2,3]){
    const p=packetModel('mlo',v);
    assert.equal(get(p,'len').octets[0],get(p,'fcs').offset-get(p,'len').offset);
  }
  assert.equal(get(packetModel('mlo',2),'eml'),undefined);
  assert.equal(word('mlo',3,'eml'),0);
  assert.equal(get(packetModel('mlo',3),'mldcap').offset-get(packetModel('mlo',2),'mldcap').offset,2);
});
test('channel centers, PSC, HE and EHT fields agree with their presence flags',()=>{
  assert.deepEqual([0,1,2].map(v=>bytes('bond',v,'offset')[0]),[0,5,7]);
  assert.deepEqual([0,1,2,3].map(v=>[...packetModel('wide',v).bytes.slice(-9,-6)]),[[1,42,0],[1,42,50],[2,50,0],[1,42,106]]);
  assert.equal(bytes('psc',0,'primary')[0],5);
  assert.deepEqual(bytes('psc',0,'he0'),bytes('psc',1,'he0'));
  assert.equal(bytes('acs',2,'color')[0],139);
  assert.equal(bytes('bw320',1,'eht0')[0],15);
  assert.equal(bytes('bw320',1,'eht1')[0],31);
  assert.equal(get(packetModel('bw320',1),'bitmap'),undefined);
  assert.equal(word('bw320',2,'bitmap'),0xc000);
  assert.match(packetDetails('bw320',{variant:2}),/0xc0 · 字段 B15–B8/);
  assert.match(packetDetails('bw320',{variant:2,field:'bitmap',selectedOctet:69}),/0x00 · 字段 B7–B0/);
  assert.equal(get(packetModel('bw320',2),'fcs').offset-get(packetModel('bw320',1),'fcs').offset,2);
});
test('Basic Trigger user fields share a 20 MHz plan across the two lessons',()=>{
  assert.match(packetDetails('ofdma',{variant:1,field:'reserved',selectedOctet:23}),/0x7f · 字段 B63–B56/);
  for(const v of [0,1,2]) {
    const packet=packetModel('ofdma',v);
    assert.deepEqual(packet.bytes,packetModel('mu',v).bytes);
    assert.equal(packet.bytes.length,40);
    for(const [i,key] of ['userA','userB'].entries()){
      assert.equal(get(packet,key).offset,24+6*i);
      const bits=bytes('ofdma',v,key).readUIntLE(0,5);
      assert.equal(bits&4095,3+i);
      assert.equal(bits>>>13&127,[[53,54],[61,61],[54,53]][v][i]);
      assert.equal(bits>>>21&15,1);
      assert.equal(bits>>>26&7,v===1?i:0);
      assert.equal(Math.floor(bits/2**32)-110,-60);
    }
  }
});
