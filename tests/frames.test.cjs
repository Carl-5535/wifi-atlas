const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const source=readFileSync(join(__dirname,'..','frames.js'),'utf8');
const guide=readFileSync(join(__dirname,'..','docs','6ghz-discovery.md'),'utf8');
const {discoveryFrame,discoverySchedule,hexBytes,wifiCrc}=runInNewContext(
  source+'\n({discoveryFrame,discoverySchedule,hexBytes,wifiCrc})',{document:{addEventListener(){}}});
const get=(frame,key)=>frame.fields.find(f=>f.key===key);
test('default 40 TU synthetic UPR and FILS Discovery samples match both annotated byte arrays',()=>{
  const samples=guide.match(/00  (?:50|d0) 00 [0-9a-f \r\n]+/g);
  assert.equal(samples.length,2);
  for (const [i,id] of ['upr','fd'].entries()) {
    const expected=samples[i].trim().split(/\r?\n/).map(l=>l.slice(4)).join(' ');
    assert.equal(hexBytes(discoveryFrame(id,40).bytes),expected);
  }
  assert.equal(wifiCrc(Buffer.from('123456789')),0xcbf43926);
  const frame=discoveryFrame('upr',40,{includeFcs:true});
  assert.equal(get(frame,'akm').offset,60);
  assert.equal(get(frame,'pmf').offset,64);
  assert.equal(get(frame,'fcs').offset,72);
  assert.equal(wifiCrc(frame.bytes),0x2144df1c);
  assert.equal(get(discoveryFrame('upr',40,{omitRsn:true,includeFcs:true}),'fcs').offset,44);
});
test('presence flags update every field offset, length, control word and FCS for all 512 combinations',()=>{
  const sizes=[2,0,1,1,1,2,5,0,3];
  for (let mask=0;mask<512;mask++) {
    const frame=discoveryFrame('fd',40,{fdMask:mask<<5,includeFcs:true});
    const short=mask&2,hasLength=mask&128,idSize=short?4:6;
    assert.equal(frame.bytes[26]+256*frame.bytes[27],(mask<<5)+idSize-1);
    assert.equal(get(frame,'identifier').octets.length,idSize);
    const opt=sizes.reduce((sum,n,i)=>sum+((mask>>i)&1)*n,0);
    assert.equal(get(frame,'length')?.octets[0],hasLength?opt:undefined);
    assert.equal(get(frame,'fcs').offset,38+idSize+(hasLength?1:0)+opt);
    let offset=0;
    for(const f of frame.fields) {assert.equal(f.offset,offset);offset+=f.octets.length}
    assert.equal(offset,frame.bytes.length);
    assert.equal(wifiCrc(frame.bytes),0x2144df1c);
  }
  const full=discoveryFrame('fd',40,{fdMask:0x1820});
  assert.equal(full.control,0x1825);
  assert.equal(get(full,'length').offset,44);
  assert.equal(get(full,'length').octets[0],7);
  const omitted=discoveryFrame('fd',40,{fdMask:0x1060});
  assert.equal(omitted.bytes.length,45);
  assert.equal(get(omitted,'length').octets[0],2);
});
test('beacon interval remains distinct from extra discovery spacing and user-selected tick',()=>{
  for (const id of ['upr','fd']) for(const mode of [0,1,2]) for(const interval of [0,1]) {
    const schedule=discoverySchedule(id,{mode,interval});
    assert.equal(schedule.next,mode?40:100);
    for (const inspectTick of schedule.ticks) {
      const {kind,tick}=discoverySchedule(id,{mode,interval,inspectTick});
      assert.equal(kind,tick===0||tick===100?'beacon':mode===1?'fd':'upr');
      const frame=discoveryFrame(kind,tick,{mode,interval});
      assert.equal(get(frame,'interval').octets[0],100);
      assert.equal(Buffer.from(get(frame,'tsf').octets).readBigUInt64LE(),BigInt(tick*1024));
    }
  }
});
