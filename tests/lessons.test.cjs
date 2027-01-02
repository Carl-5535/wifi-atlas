const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const {trailModel,wireTreeModel,wifiCrc}=require('./trail-samples.cjs');
const source=readScripts('frames/frames','site/icons','content/data',...lessonFiles,'content/topics',
  'labs/labs','labs/rate','labs/aggregation','labs/throughput','labs/multiuser',
  'labs/beacon','content/observations','content/scenarios','pages/explore','pages/catalog','pages/primer','content/primers','pages/search');
const {lessonSettings,extraLessons,trialFigure,linkPlan,dcmObservation,dcmMasks,allocationTrial,courseOrder,primers,studyPaths,searchIndex,searchMatches,catalogIds,beaconTopics,topicComparisons}=
  runInNewContext(source+'\n({lessonSettings,extraLessons,trialFigure,linkPlan,dcmObservation,dcmMasks,allocationTrial,courseOrder,primers,studyPaths,searchIndex,searchMatches,catalogIds,beaconTopics,topicComparisons})',
    {document:{addEventListener(){}},caseIndex:{},trailKeywords:{}});
const groups=[
  'overlap budget pathloss interference fairness mesh retry macaddr multicast tsf',
  'preamble equalizer fec stbc dcm evm fading csi',
  'uora rtwt dpp passpoint privacy sensing',
  'beam cca bsr ulpower fcs reorder fils qosmap smps hwmp cfo interleave ehtdup afc direct aware',
  'neighbor btm ft pmksa edca txop color obss tim uapsd trigger sounding puncture emlsr tidmap autorate pspoll addba dot1x owe fourway gcr ranging wur'
];
const ids=groups.flatMap(s=>s.split(' '));
const run=(id,i,v=extraLessons[id].setting,j)=>extraLessons[id].run(i,v,j);
const vals=(...args)=>Array.from(run(...args).stats,([,v])=>v);
const frame=(id,condition,index)=>trailModel(id,{condition}).steps[index].frame;
const bytes=(id,condition,index)=>Buffer.from(frame(id,condition,index).bytes);
test('all three stages have distinct pages, visible experiment results, process and standards',()=>{
  assert.equal(courseOrder.length,113);
  assert.equal(new Set(courseOrder).size,113);
  assert.deepEqual(new Set(Object.keys(extraLessons)),new Set(ids));
  assert.equal(studyPaths.length,26);
  assert.equal(topicComparisons.length,56);
  assert.equal(beaconTopics.size,22);
  for(const id of ids){
    const p=extraLessons[id];
    assert.ok(studyPaths.some(path=>path[3].includes(id)),id);
    assert.ok(p.application.length>30&&p.application!==p.example,id);
    const def=p.range?Array.from({length:p.range[1]-p.range[0]+1},(_,i)=>i+p.range[0]):p.values.map((_,j)=>j);
    const labStates=new Set();
    let packet=false;
    for(const i of p.options.keys()){
      const t=trailModel(id,{condition:i});
      assert.equal(t.condition,i);
      assert.ok(t.basis.length>30&&t.basis!==p.limit,id);
      assert.ok(t.steps.length>=2&&Object.keys(t.refs).length>=2,id);
      if(id==='fec')assert.deepEqual(Array.from(t.steps,s=>s.label),['看 BCC','看 LDPC']);
      else assert.equal(t.figure,p.ledger??run(id,i).result,id);
      const intro=primers[id];
      if(id==='rtwt'){
        // All three rows in the initial comparison must reproduce their own trace.
        const row=intro.show(intro.start).diagram.split('<th scope="row">')[i+1].split('</tr>')[0];
        assert.ok(row.startsWith(t.conditions[i]+'<small>'));
        const [status,elapsed]=t.figure.split(' · 共 ');
        assert.ok(row.includes(elapsed.replace('毫秒','ms')+'<small>'+status));
      }else if(id==='dcm'){
        // The intro changes the interference pattern and compares BOTH mappings.
        for(const [pattern] of intro.choices.entries()){
          const row=intro.show(pattern).diagram.split('<th scope="row">')[i+1].split('</tr>')[0];
          assert.ok(row.includes(run(id,i,pattern).result.replace('保留 ','')));
        }
      }else if(id==='trigger'){
        assert.ok(intro.show(i).result.includes(run(id,i).stats[2][1]));
      }else if(id==='obss'){
        assert.match(intro.show(i).result,i?/通过门限.*等/:/达到门限/);
        assert.equal(run(id,i).stats[2][1],i?'可继续':'等待');
      }else if(id==='edca'){
        const times=[[0,1],[1,0],[2,0]][i].map((v,k)=>run(id,2*k,v).stats[2][1]);
        const row=intro.show(i).diagram.split('<th scope="row">')[i+1].split('</tr>')[0];
        for(const time of times)assert.ok(row.includes(time),row);
      }else if(id==='tim'){
        assert.match(intro.show(i).result,[/单播第 2/,/组播第 3/,/单播第 2.*组播第 3/][i]);
      }else if(id==='bsr'){
        assert.equal(intro.show(i).result,['三台队列都未知','已知 2100 B','已知 1500 B'][i]);
      }else if(id!=='fec')assert.equal(intro.show(i).result,run(id,i).result,id);
      assert.ok(p.check,id);
      assert.equal(t.result,p.check);
      assert.ok(!t.result.includes(run(id,i).math),id);
      const sample=(p.packetCases||p.sample)&&id!=='fourway'?trailModel(id,{mode:1}):null;
      if(sample){assert.equal(sample.conditions.length>0,!!p.packetCases);assert.ok(!t.steps.some(s=>s.frame),id)}
      for(const step of [...t.steps,...sample?.steps||[]]){
        if(!step.frame)continue;
        packet=true;
        const model=wireTreeModel(step.frame);
        assert.ok(model.verified,id);
        assert.ok(model.rows.some(row=>row.f.key===step.key&&row.display.name),id);
        if(step.frame.fields.at(-1).key==='fcs')assert.equal(wifiCrc(step.frame.bytes),0x2144df1c);
      }
      // Every available control must change at least one visible outcome.
      const visible=v=>{
        const {diagram,label,guide,result,reason,stats,math,detail}=run(id,i,v);
        return JSON.stringify({diagram,label,guide,result,reason,stats,math,detail});
      };
      assert.equal(visible(def[0])===visible(def.at(-1)),!!p.inactive?.(i),id+' / '+i);
      for(const v of def)for(const j of p.second?p.second[1].keys():[undefined]){
        const m=run(id,i,v,j);
        assert.doesNotMatch(JSON.stringify(m),/undefined|NaN|Infinity|\[object Object\]/,id);
        if(p.trial)assert.doesNotMatch(JSON.stringify(p.trial(i,v,m)),/undefined|NaN|Infinity|\[object Object\]|width:-/,id);
        assert.equal(m.stats.length,3);
        assert.ok(m.math.length>10&&m.reason&&m.diagram&&m.result,id);
        labStates.add(JSON.stringify(m.stats)+m.math);
      }
    }
    assert.ok(labStates.size>=2,id);
    assert.equal(packet,!!p.wire,id);
  }
  for(const [gen,keys] of Object.entries({n:['stbc'],ax:['uora','dcm'],be:['rtwt','privacy','sensing']})){
    for(const id of keys)assert.ok(catalogIds({gen}).includes(id),id);
  }
  for(const id of ['rtwt','uora','dcm'])assert.ok(!catalogIds({gen:'ac'}).includes(id));
});
test('search recognizes all new names, aliases, everyday questions and technical acronyms',()=>{
  const index=searchIndex();
  const best=q=>searchMatches(index,q)[0]?.[3].split('"')[1];
  for (const id of ids) {
    const p=extraLessons[id];
    for(const term of [id,p.name,p.title,p.term])assert.equal(best(term),'#features/'+id,term);
  }
  for(const [phrase,key] of Object.entries({
    '看到网络但发不出去':'coverage','1、6、11':'overlapping','Mesh 变慢':'relay','传输出错':'errors',
    '有人经过':'wave/1','自动入网':'join','怎么扫码配网':'join','地址变了':'join'
  }))assert.equal(best(phrase),'#paths/'+key,phrase);
  for(const [term,id] of Object.entries({'扫码配网':'dpp','BCC':'fec','LDPC':'fec','R-TWT':'rtwt','OBO':'uora','Hotspot 2.0':'passpoint','Wi-Fi Sensing':'sensing','802.11bf':'sensing','802.11bh':'privacy'})){
    assert.equal(best(term),'#features/'+id,term);
  }
});
function trial(id,i,v=extraLessons[id].setting,j){
  return extraLessons[id].trial(i,v,run(id,i,v,j));
}
test('nine comparison labs separate the first illustration, variable and evidence',()=>{
  for(const id of 'tsf budget pathloss fading preamble csi mesh multicast uora'.split(' ')){
    const p=extraLessons[id];
    for(const i of p.options.keys()){
      const intro=primers[id].show(i),view=trial(id,i),steps=trailModel(id,{condition:i});
      assert.ok(view.diagram&&view.label&&view.reason&&view.result,id);
      assert.ok(!view.diagram.includes(intro.diagram),id);
      assert.notEqual(view.result,intro.result,id);
      assert.notEqual(view.reason,intro.reason,id);
      assert.equal(steps.figure,p.ledger,id);
      assert.notEqual(steps.figure,intro.result,id);
      assert.notEqual(steps.result,view.reason,id);
      const [min,max]=p.range??[0,p.values.length-1];
      assert.equal(JSON.stringify(trial(id,i,min))===JSON.stringify(trial(id,i,max)),!!p.inactive?.(i),id);
    }
  }
});
test('comparison diagrams follow clock, link and propagation boundaries',()=>{
  assert.match(trial('tsf',2,2).result,/1,638,400 μs/);
  assert.match(trial('tsf',2,2).diagram,/614\.4 ms/);
  assert.match(trial('budget',1,96,1).result,/刚好达到/);
  assert.match(trial('budget',1,97,0).reason,/下行/);
  assert.match(trial('pathloss',2,10).diagram,/-66\.4 dBm/);
  assert.match(trial('pathloss',0,10).diagram,/-54\.4 dBm/);
  assert.match(trial('fading',2,10).reason,/完全抵消/);
  assert.match(trial('fading',0,10).diagram,/400%/);
  assert.match(trial('preamble',0,1).result,/83\.3%/);
  assert.match(trial('preamble',1,30).result,/14\.3%/);
  assert.match(trial('csi',1,800).result,/1、5/);
  assert.match(trial('csi',1,1200).result,/2、4/);
});
test('airtime crossover, relay pipeline and random access with unused RUs',()=>{
  assert.match(trial('mesh',1,1).reason,/9 毫秒/);
  assert.match(trial('mesh',2,1).reason,/7 毫秒/);
  assert.match(trial('multicast',1,7).result,/少用约 94 μs/);
  assert.match(trial('multicast',2,8).result,/多用约 178 μs/);
  assert.match(trial('uora',1,0).result,/空着 1 块/);
  assert.match(trial('uora',2,2).reason,/还差 1/);
  assert.match(trial('uora',2,3).reason,/各挑一块/);
});

test('link availability, traffic mapping and simultaneous operation constrain the eight units separately',()=>{
  for(const links of [0,1])for(const busy of [0,1])for(const policy of [0,1,2,3]){
    const {bands,slots}=linkPlan({links,busy,policy});
    assert.equal(bands.includes(5),!busy);
    assert.equal(bands.includes(6),!!links&&(policy===0||policy===3&&!!busy));
    assert.equal(slots,[null,8,4][bands.length]);
  }
});
test('erasure trial accepts both old URLs and a missing position, rejecting invalid states',()=>{
  const p=extraLessons.fec;
  assert.deepEqual({...lessonSettings(p,'1-0')},{variant:1,setting:0});
  assert.deepEqual({...lessonSettings(p,'1-0-2')},{variant:1,setting:0,erasure:2});
  assert.deepEqual({...lessonSettings(p,'1-0-3')},{});
});
test('comparison labs replace repeated primer diagrams and leave evidence to the trace',()=>{
  for(const id of 'retry dpp dcm fec rtwt privacy passpoint macaddr stbc interference fairness overlap evm equalizer sensing'.split(' ')){
    const p=extraLessons[id];
    for(const i of p.options.keys()){
      const v=p.setting,m=p.run(i,v),lab=trialFigure(p,i,v,m);
      assert.match(lab,/lab-compare/,id);
      assert.ok(!lab.includes(primers[id].show(i).diagram),id);
      assert.doesNotMatch(lab,/undefined|NaN|Infinity/,id);
      assert.notEqual(trailModel(id,{condition:i}).result,m.math+' '+m.reason,id);
    }
  }
});
test('DCM keeps three legacy settings and round trips every editable mask',()=>{
  assert.deepEqual(Array.from(dcmMasks.slice(0,3)),[3,5,0]);
  assert.equal(new Set(dcmMasks).size,16);
  for(const [j,mask] of dcmMasks.entries()){
    const paired=dcmObservation(1,j),plain=dcmObservation(0,j);
    assert.equal(plain.ok.size,4-paired.lost.length);
    assert.equal(paired.ok.has('A'),(mask&5)!==5);
    assert.equal(paired.ok.has('B'),(mask&10)!==10);
    assert.equal(lessonSettings(extraLessons.dcm,'1-'+j).setting,j);
  }
  assert.deepEqual({...lessonSettings(extraLessons.dcm,'1-16')},{});
});
test('four capacity units never deliver more than the requested amount',()=>{
  for(const n of [1,2,4]){
    const [single,ofdma,multi]=[0,1,2].map(mode=>allocationTrial(mode,n));
    assert.equal(single.total,n);
    assert.equal(ofdma.total,3);
    assert.equal(multi.total,Math.min(n+2,4));
    assert.equal(multi.left+multi.total,4);
  }
});
test('parameter links round trip both knobs and discard incomplete or out-of-range inputs',()=>{
  assert.deepEqual({...lessonSettings(extraLessons.budget,'1-96-0')},{variant:1,setting:96,secondary:0});
  for(const key of [undefined,'0-0','1-90','0-91-5','0-94-0-8','0-NaN-0','2-79-1','0-106-0']){
    assert.deepEqual({...lessonSettings(extraLessons.budget,key)},{});
  }
  assert.deepEqual({...lessonSettings(extraLessons.mesh,'2-1')},{variant:2,setting:1});
});
test('channel intersection, uplink and downlink margins, walls, and interference',()=>{
  for(const i of [0,1,2])for(let n=1;n<=11;n++){
    const a=2407+5*n,b=[2417,2437,2462][i];
    const left=Math.max(a-10,b-10),right=Math.min(a+10,b+10);
    assert.equal(vals('overlap',i,n)[2],Math.max(0,right-left)*5+'%');
  }
  assert.deepEqual(vals('budget',0),['8 dB','-2 dB','-2 dB']);
  assert.equal(run('budget',1,92,0).result,'只有路由器听见');
  assert.equal(run('budget',1,96,1).result,'双方都能听见');
  assert.equal(run('budget',1,105).result,'两边都太弱');
  assert.deepEqual(vals('pathloss',1),['66.42 dB','6 dB','-54.42 dBm']);
  assert.equal(vals('pathloss',2,20)[2],'-66.44 dBm');
  assert.equal(vals('interference',0,0)[0],'2 格');
  assert.equal(vals('interference',0,1)[2],'0 份');
  assert.equal(vals('interference',2,1)[2],'1 份');
});
test('compare with the same total airtime, count each hop and only deliver once',()=>{
  for(const [v,rate] of [2,3,6].entries())for(const i of [0,1]){
    const [x,y,z]=vals('fairness',i,v).map(parseFloat);
    assert.equal(x+y,24);
    assert.equal((x*6+y*rate)/24,z);
    if(i)assert.equal(x,y);
    else assert.equal(x*6,y*rate);
  }
  assert.deepEqual([0,1,2,3].map(i=>run('mesh',i).result),['3 毫秒送完','6 毫秒送完','4 毫秒送完','4 毫秒送完']);
  assert.deepEqual([0,1,2,3].map(i=>parseFloat(vals('mesh',i,1)[2])),[6,4,5.14,5.14]);
  assert.equal(run('mesh',1,1).trace[0][2],'每份 2 ms');
  assert.deepEqual(vals('retry',2),['2 次','1 次','1 次']);
  assert.equal(run('retry',1,0).result,'交付 0 份');
  assert.equal(run('retry',2,0).result,'交付 1 份');
  assert.equal(run('multicast',2,3).result,'3 次约 817 微秒');
  assert.equal(run('multicast',2,8).result,'8 次约 2178 微秒');
  assert.equal(vals('multicast',1,8)[2],'0 次');
});
test('direction bits, fourth address, duplicate sequence and beacon clocks agree with the wire',()=>{
  for (const [i,expected] of [[0,[1,2,9]],[1,[2,1,9]],[2,[3,1,9,2]]]) {
    const p=bytes('macaddr',i,0);
    assert.equal(p[1]&3,i+1);
    assert.deepEqual([9,15,21,29].slice(0,expected.length).map(n=>p[n]),expected);
  }
  const a=bytes('retry',2,0),b=bytes('retry',2,2);
  assert.equal(a[1]^b[1],8);
  assert.equal(a.readUInt16LE(22),37*16);
  assert.deepEqual(a.subarray(2,-4),b.subarray(2,-4));
  assert.equal(frame('retry',2,1),null);
  assert.equal(bytes('retry',2,3).length,14);
  for(let i=0;i<=2;i++){
    const beacon=bytes('tsf',i,3);
    assert.equal(beacon.readUInt16LE(32),100);
    assert.equal(Number(beacon.readBigUInt64LE(24)),1024000+(i+1)*102400);
  }
});
test('known inputs recover amplitudes, characterize error energy and keep missing samples unknown',()=>{
  assert.deepEqual(vals('preamble',0),['20 μs','40 μs','50%']);
  assert.equal(vals('preamble',1,1)[1],'24 μs');
  assert.equal(vals('equalizer',1,0)[1],'4.4');
  assert.equal(vals('equalizer',1,1)[1],'4.2');
  assert.equal(vals('equalizer',1,2)[1],'4.1');
  assert.equal(vals('evm',1)[0],'0.4');
  assert.equal(run('evm',1).result,'误差 22.36%');
  assert.equal(vals('evm',2)[2],'2 个');
  assert.deepEqual([0,1,2].map(i=>run('fading',i).result),['相对功率 324%','相对功率 164%','相对功率 4%']);
  assert.equal(vals('fading',2,10)[2],'0');
  assert.equal(vals('csi',1)[0],'0.4');
  assert.equal(vals('csi',1)[1],'1.6');
  assert.equal(vals('sensing',0)[2],'0');
  assert.equal(vals('sensing',2)[2],'缺数据');
  assert.equal(vals('sensing',1)[2],String(+((2*(Math.sqrt(1.36)-0.4)+2*(Math.sqrt(1.36+1.2/Math.sqrt(2))-Math.sqrt(1.36)))/5).toFixed(3)));
});
test('HE known flags distinguish coding, time-space and carrier diversity from toy examples',()=>{
  for(const [id,index,bit] of [['fec',0,0],['fec',1,32],['stbc',2,128],['dcm',0,16]]){
    const p=bytes(id,1,index);
    assert.equal(p.length,12);assert.equal(p.readUInt16LE(0),0x42e0);
    assert.equal(p[5],bit);
    assert.equal(p[10],id==='stbc'?2:1);
  }
  for(const i of [0,1,2])for(const v of [0,1]){
    assert.ok(run('fec',i,v).result.includes(i===2?'出错':'正确'));
  }
  assert.equal(vals('stbc',0,1)[2],'1 个');
  assert.equal(vals('stbc',1,1)[2],'2 个');
  assert.equal(vals('dcm',1,0)[2],'100%');
  assert.equal(vals('dcm',1,1)[2],'50%');
});
test('scheduled service and random resource eligibility have different evidence',()=>{
  const trigger=bytes('uora',0,0);
  const user=trigger.readUIntLE(24,5);
  assert.equal(user&4095,0);
  assert.equal(user>>13&127,53);
  assert.equal((user>>26&31)+1,2);
  assert.equal(trigger[18]&1,0); // Common Info B16: More TF
  assert.equal(user>>>31,0); // HE variant, Fig. 9-90h: B31 reserved when More TF = 0
  assert.deepEqual([0,1,2].map(i=>vals('uora',i)[2]),['2 台','0 台','1 台']);
  assert.equal(vals('uora',2,2)[1],'1');
  assert.deepEqual(vals('uora',2,3),['5 个','0','2 台']);
  const twt=bytes('rtwt',1,0).subarray(-19,-4);
  assert.deepEqual([...twt.slice(0,3)],[216,13,8]);
  assert.equal(twt.readUInt16LE(3)>>7&7,4);
  assert.equal(twt[10]&1,1);
  assert.deepEqual([...twt.slice(-3)],[1,64,0]);
  assert.deepEqual([0,1,2].map(i=>vals('rtwt',i)[1]),['4 ms','2 ms','3 ms']);
});
test('discovery, service replies and private association addresses remain distinct from admission',()=>{
  const p=bytes('dpp',1,1);
  assert.equal(p.subarray(24,36).toString('hex'),'0409506f9a1a010d02102000');
  assert.equal(p.length,72);
  assert.equal(vals('dpp',1,1)[1],'完成');
  assert.equal(vals('dpp',1,1)[2],'未完成');
  assert.equal(vals('dpp',2)[1],'未交付');
  const q=bytes('passpoint',1,0),a=bytes('passpoint',1,1);
  assert.equal(q[26],a[26]);
  assert.equal(q.readUInt16LE(q.length-6),268);
  assert.equal(a.readUInt16LE(37),268);
  assert.equal(a.readUInt16LE(39),10);
  assert.equal(a[41],9);
  assert.equal(a.subarray(42,-4).toString('ascii'),'home.test');
  assert.equal(frame('passpoint',2,1),null);
  assert.equal(vals('passpoint',1,1)[2],'0 家');
  assert.equal(run('passpoint',1,1).trace.at(-1)[2],'假设拒绝');
  for(let i=0;i<3;i++){
    const addresses=[0,1,2].map(n=>bytes('privacy',i,n).subarray(10,16));
    assert.ok(addresses.every(a=>(a[0]&3)===2));
    assert.equal(new Set(addresses.map(a=>a.toString('hex'))).size,i+1);
  }
});

test('专项实验看后果，窗口上限、恢复等待、能量和累计时间由选定参数推导',()=>{
  for(let j=0;j<3;j++){
    const result=(id,i=1)=>trial(id,i,j).result;
    assert.equal(result('addba'),'本窗口最多纳入 '+[8,32,48][j]+' 帧');
    assert.match(result('addba',2),/不能/);
    assert.equal(result('emlsr'),'额外等待 '+[0,16,80][j]+' μs');
    assert.equal(result('emlsr',2),'额外等待 0 μs');
    assert.equal(result('wur'),'额外启动能量 '+[120,300,600][j]+' μJ');
    assert.equal(result('wur',0),'额外启动能量 0 μJ');
    assert.equal(result('dot1x'),'认证已用 '+[12,36,60][j]+' ms');
    assert.equal(result('fils',2),'本轮共 '+[30,60,120][j]+' ms');
    assert.match(trial('fils',2,j).diagram,new RegExp([35,70,140][j]+' ms'));
    assert.equal(result('ehtdup'),'剩下 '+[1,1,0][j]+' 份独立内容');
    assert.equal(result('tim',2),'单播位 1 · 组提示位 '+Number(j===1));
    assert.equal(result('pmksa'),'复用记录 · '+(j===1?'是':'否'));
    assert.equal(result('color'),'仅凭颜色 · '+(j===2?'无法区分':'可以区分'));
  }
  assert.match(trial('btm',1,1).result,/失败/);
});
