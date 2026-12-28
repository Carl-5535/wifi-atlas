const test=require('node:test');
const assert=require('node:assert/strict');
const {packetNodes,packetReference,wireTreeModel,wireAction,wireInspector,packetModel,
  discoveryFrame,trailModel,aggregateStream,eapolPacket}=require('./trail-samples.cjs');
const {samples}=require('./tshark-samples.cjs');

function row(frame,key){return wireTreeModel(frame).rows.find(x=>x.f.key===key)}
test('all packet readers keep the PDML hierarchy, field labels, values and byte links',()=>{
  let count=0,fields=0,native=0;
  samples((packet,id)=>{
    const {tree,rows,verified}=wireTreeModel(packet);
    assert.ok(verified,id);
    const covered=new Set(),linked=new Set();
    function compare(nodes,refs){
      const actual=nodes.filter(n=>!n.teaching);
      assert.equal(actual.length,refs.length,id);
      for(const [i,n] of actual.entries()){
        const [filter,label,pos,size,bit,width,...children]=packetNodes[refs[i]];
        assert.equal(n.label,label,id+' '+filter);
        assert.equal(n.filter,filter,id);
        assert.equal(n.pos,pos,id);
        assert.equal(n.size,size,id);
        assert.ok(pos>=0&&pos+size<=packet.bytes.length,id);
        assert.equal(n.bit,bit,id);
        assert.equal(n.width,width,id);
        compare(n.children,children);
        native++;
      }
    }
    compare(tree,packetReference(packet));
    function checkLinks(nodes){
      for(const n of nodes){
        if(n.row){
          const entry=n.part||n.row,{name,value,filter}=entry.display;
          assert.equal(n.label,name+(value?': '+value:''),id);
          assert.equal(filter,n.filter,id);
          assert.ok(n.focus,id);
          const f=n.row.f;
          if(!n.teaching){
            assert.ok(n.pos<f.offset+f.octets.length&&n.pos+n.size>f.offset,id+' '+f.key);
            if(n.part)assert.ok(n.pos<=n.part.at&&n.part.at<n.pos+n.size,id+' '+f.key);
          }else{
            assert.match(n.label,/^\[/,id);
            assert.equal(n.filter,'');
            assert.ok(n.part?.sequence!=null||/^(?:deltaSnr|bitmap|third|\d+_third|ciphertext|mic|(?:length|sig|crc|outer)\d+)$/.test(f.key),id+' '+f.key);
          }
          covered.add(n.row);
          linked.add(entry);
        }
        checkLinks(n.children);
      }
    }
    checkLinks(tree);
    let cursor=0;
    for(const [i,item] of rows.entries()){
      assert.equal(item.f,packet.fields[i]);
      assert.equal(item.f.offset,cursor,id);
      cursor+=item.f.octets.length;
      assert.ok(covered.has(item),id+' '+item.f.key);
      assert.match(wireAction(item),/[\u4e00-\u9fa5]/,id);
      for(const entry of [item,...item.parts]){
        assert.match(entry.cn,/[\u4e00-\u9fa5]/,id);
        assert.match(entry.meaning,/[\u4e00-\u9fa5]/,id);
        assert.doesNotMatch(entry.display.name+entry.display.value,/NaN|undefined|\[object Object\]|[\u4e00-\u9fa5]/,id);
      }
      for(const part of item.parts){
        assert.ok(linked.has(part),id);
        const {at,start,width}=part;
        assert.ok(start>=0&&width>0&&start+width<=8*item.f.octets.length,id);
        const byte=Math.floor(start/8);
        assert.equal(at,item.f.offset+(item.f.format==='高字节在前'?item.f.octets.length-1-byte:byte));
      }
      fields++;
    }
    assert.equal(cursor,packet.bytes.length,id);
    count++;
  });
  assert.ok(count>=2099&&native>100000&&fields>30000);
});
test('TShark values distinguish encoded counts, one-based spatial streams and RSN lists',()=>{
  for(const i of [4,5]){
    const rnr=packetModel('rnr',i);
    assert.equal(row(rnr,'short').display.value,'0x4d870280');
    assert.equal(row(rnr,'params').display.value,'0x02');
    assert.equal(row(rnr,'params').parts[0].display.value,'True');
    assert.equal(row(rnr,'header').parts[0].display.value,'0');
    assert.equal(row(rnr,'short').f.offset+4,row(rnr,'params').f.offset);
  }
  const ru=packetModel('ofdma',1);
  assert.equal(row(ru,'userA').parts[3].display.value,'1');
  assert.equal(row(ru,'userB').parts[3].display.value,'2');
  assert.equal(row(ru,'userA').parts[2].display.value,'0x1');
  const pmf=wireTreeModel(packetModel('pmf',2));
  assert.ok(pmf.tree[0].children.some(n=>n.filter==='wlan.fcs'));
  const rsn=pmf.tree[1].children.find(n=>n.filter==='wlan.tagged.all').children.find(n=>n.label==='Tag: RSN Information');
  assert.ok(rsn.children.find(n=>n.filter==='wlan.rsn.akms.list').children.some(n=>n.filter==='wlan.rsn.akms'));
  assert.equal(row(packetModel('twt',1),'request').display.value,'0x2868');
  assert.equal(row(packetModel('blockack',1),'bitmap').display.value,'fb00000000000000');
});
test('management policy, raw location, and required/capable flags remain distinct',()=>{
  for(const v of [0,1,2]){
    const frame=packetModel('pmf',v),policy=row(frame,'pmf');
    assert.equal(policy.parts[0].value,v===2?'Required':'Not required');
    assert.equal(policy.parts[1].value,v?'Capable':'Not capable');
    assert.equal(policy.parts[0].filter,'wlan.rsn.capabilities.mfpr');
    const html=wireInspector(frame,'pmf',undefined,1);
    assert.match(html,/data-pick="pmf-1"[^>]*aria-pressed="true"/);
    assert.match(html,/bit-match">B7/);
    assert.match(html,/data-byte="64" aria-current="true"/);
    assert.match(html,/<details class="wire-raw"><summary>/);
  }
  const info=row(eapolPacket(0,1),'info');
  assert.equal(info.parts.find(p=>p.name==='Key ACK').at,info.f.offset+1);
  assert.equal(info.parts.find(p=>p.name==='Key MIC').at,info.f.offset);
  assert.equal(info.parts.find(p=>p.name==='Key MIC').filter,'wlan_rsna_eapol.keydes.key_info.key_mic');
});
test('block ack uses the sent window, including wraparound and bit 70, and does not invent a reply',()=>{
  const part=row(packetModel('blockack',1),'bitmap');
  assert.equal(part.parts.length,8);
  assert.equal(part.parts[part.prefer].sequence,102);
  assert.equal(row(packetModel('blockack',2),'bitmap').parts[4].sequence,0);
  assert.equal(packetModel('blockack',3),null);
  const {frame}=trailModel('blockack',{mode:1,condition:1}).steps[2];
  const map=row(frame,'map0');
  assert.equal(map.parts.length,72);
  assert.equal(map.parts[70].sequence,66);
  assert.equal(map.parts[70].at,28);
  assert.equal(map.parts[70].value,'Unacknowledged');
  const grouped=wireInspector(frame,'map0');
  assert.match(grouped,/data-branch="seq-map0-64" open/);
  assert.match(grouped,/bit-match">B6/);
  assert.equal(row(aggregateStream(1,1).packet,'1_fcs').value.includes('[incorrect]'),true);
  assert.equal(row(aggregateStream(1,2).packet,'crc1').value.includes('[incorrect]'),true);
});
test('optional fields, Trigger, TWT and receiver metadata expose decoded values and units',()=>{
  assert.equal(row(packetModel('rnr',1),'params'),undefined);
  assert.equal(row(packetModel('rnr',2),'params').parts[1].value,'No');
  assert.equal(row(packetModel('rnr',3),'params').parts[1].value,'Yes');
  assert.equal(row(packetModel('csa',0),'count'),undefined);
  assert.equal(row(packetModel('csa',3),'count').value,'0');
  assert.equal(row(packetModel('ofdma',1),'userB').parts[3].value,'2');
  assert.equal(row(packetModel('ofdma',2),'userB').parts[1].value,'53 (106 tones)');
  assert.equal(row(packetModel('twt',1),'request').value,'Accept');
  assert.match(row(packetModel('twt',1),'mantissa').meaning,/102\.4 毫秒/);
  assert.match(row(packetModel('twt',2),'mantissa').next,/拒绝/);
  assert.equal(row(trailModel('gi').active.frame,'timing').filter,'radiotap.he.data_5.gi');
  const short=discoveryFrame('fd',40),full=discoveryFrame('fd',40,{fdMask:0x1820});
  assert.equal(row(full,'fdrsn').f.offset,row(short,'fdrsn').f.offset+2);
  assert.equal(row(full,'identifier').value,'Studio');
  assert.equal(row(full,'control').parts[0].value,'No');
});
test('all HE matrices and MU deltas map to matching subcarriers and original octets',()=>{
  const {frame}=trailModel('mu').steps[2],model=wireTreeModel(frame);
  const get=k=>model.rows.find(r=>r.f.key===k);
  assert.equal(frame.bytes.length,164);
  assert.equal(get('mimo').parts.at(-1).display.value,'12');
  assert.equal(get('angles').f.octets.length,96);
  assert.equal(get('deltaSnr').f.octets.length,32);
  for(let i=0;i<64;i++){
    const mat=get('angles').parts[i],snr=get('deltaSnr').parts[i];
    assert.equal(mat.scidx,snr.scidx);
    assert.equal(mat.at,32+Math.floor(i*1.5));
    assert.equal(snr.at,128+(i>>1));
    assert.equal(mat.display.filter,'wlan.he.action.he_mimo_control.scidx');
    assert.ok(snr.display.teaching);
    assert.equal(snr.display.filter,'');
    assert.equal(mat.display.value,mat.value);
    const delta=[1,2,1,0,-1,-2,-1,0][i%8];
    assert.equal(snr.value,(delta>0?'+':'')+delta+' dB');
  }
  assert.equal(get('angles').parts[0].scidx,-122);
  assert.equal(get('angles').parts.at(-1).scidx,122);
  assert.equal(get('angles').parts[31].scidx,-2);
  assert.equal(get('angles').parts[32].scidx,2);
  assert.match(wireInspector(frame,'angles',undefined,63),/data-byte="126" aria-current="true"/);
  assert.match(wireInspector(frame,'deltaSnr',undefined,63),/data-byte="159" aria-current="true"/);
});
