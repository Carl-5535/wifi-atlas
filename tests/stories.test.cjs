const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts('site/icons','content/data',...lessonFiles,'content/topics','labs/labs',
  'labs/multiuser','labs/beacon','labs/rate','labs/aggregation','labs/throughput','frames/frames','cases/case-models','pages/primer','pages/stories','pages/journeys','content/scenarios','pages/explore','pages/catalog','pages/paths','content/observations','content/primers','pages/search');
const {lessonExample,scenarioGraphic,storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
  topicGroups,generationEstimate,branchScene,studyModel,studyChoices,searchConcepts,phyRate,starterStages,starterGuide,studySource,
  syllabus,courseOrder,searchMatches,searchIndex,scenarios,pathsForStory,pathStories,readingOrder,scenarioHash,journeyGroups,pathCategories,studyPaths,scenarioIds,conceptLessons,features,mechanismLessons,throughputModel,aggregationState}=runInNewContext(source+`
  ({lessonExample,scenarioGraphic,storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
    topicGroups,generationEstimate,branchScene,studyModel,studyChoices,searchConcepts,phyRate,starterStages,starterGuide,studySource,
    syllabus,courseOrder,searchMatches,searchIndex,scenarios,pathsForStory,pathStories,readingOrder,scenarioHash,journeyGroups,pathCategories,studyPaths,scenarioIds,conceptLessons,features,mechanismLessons,throughputModel,aggregationState})`,
  {trailKeywords:{},document:{addEventListener(){}},pad:n=>String(n).padStart(2,'0')});

test('每条专题分支都可定位，步骤链接对应独立技术，非法参数回到起点',()=>{
  assert.equal(storyDefs.length,31);
  let branches=0;
  for(const def of storyDefs){
    const ids=def.subjects.split(' ');
    ids.forEach(id=>assert.ok(features[id],id));
    assert.equal(storyState('#stories/'+def.id+'/9-9-9').index,0);
    const combinations=def.controls.reduce((rows,group)=>rows.flatMap(row=>group.slice(1).map((_,i)=>[...row,i])),[[]]);
    for(const choice of combinations){
      branches++;
      const {list,flow}=def.model(...choice);
      if(flow){
        const pictures=list.map((_,i)=>flow(i));
        for(const frame of pictures)assert.match(frame,/aria-current="step"/,def.id);
        assert.equal(new Set(pictures).size,list.length,def.id+' '+choice);
      }
      list.forEach((step,j)=>{
        assert.ok(ids.includes(step.topic),step.topic);
        const hash=storyHash(def,choice,j),state=storyState(hash);
        assert.equal(state.hash,hash);
        const html=storyBody(state);
        assert.ok(html.includes('data-story="go-'+j+'" aria-pressed="true"'));
        assert.ok(html.includes('href="#features/'+step.topic+'"'));
        assert.doesNotMatch(html,/NaN|undefined|Infinity/);
      });
    }
  }
  assert.equal(branches,404);
  assert.doesNotMatch(storyReturn('#stories/connect/"onclick='),/onclick/);
});
test('108 组上行参数的每轮交付量守恒，总耗时包含后续轮次',()=>{
  for(const issue of [0,1,2])for(const load of [0,1,2])for(const other of [0,1,2,3])for(const capacity of [0,1,2]){
    const {completion:c,delivered,total,bytes,b,size}=model('upload',issue,load,other,capacity);
    assert.equal(c.rounds[0].bytes,delivered);
    assert.equal(c.rounds.reduce((n,r)=>n+r.bytes,0),total);
    assert.equal(c.rounds.length,Math.max(Math.ceil(bytes/(2*size)),Math.ceil(b/size)+Number(!!issue),Math.ceil([75,300,150,300][other]/size)));
    assert.ok(c.rounds.every(r=>r.duration>60&&r.duration<=160));
    assert.equal(c.rate,8*total/c.time);
  }
  const all=issue=>model('upload',issue,0,1,1).completion;
  assert.equal(all(0).rate,60);
  assert.equal(all(1).rate,30);
  assert.equal(all(2).time,320);
  assert.equal(model('upload',1,1).completion.time,model('upload',0,1).completion.time);
});

test('三项草案储备可查找且不进入技术图谱',()=>{
  assert.equal(Object.keys(features).length,113);
  assert.equal(storyDrafts.length,3);
  storyDrafts.forEach(([name],i)=>{
    assert.ok(storySearch().some(row=>row[5].includes(name)));
    assert.ok(storyResearch(i).includes('草案储备'));
    assert.ok(!Object.values(features).some(([title])=>title===name));
  });
});

const model=(id,...args)=>storyDefs.find(d=>d.id===id).model(...args);
test('每个专题的本轮技术、其他条件与延伸阅读互斥且完整',()=>{
  const used=new Set();
  for(const def of storyDefs){
    const {model}=storyState('#stories/'+def.id);
    const groups=topicGroups(def,model);
    assert.deepEqual(groups.flat().sort().join(' '),def.subjects.split(' ').sort().join(' '),def.id);
    for(const id of groups[0])assert.ok(model.list.some(s=>s.topic===id));
    for(const id of [...groups[0],...groups[1]])used.add(id);
    if(def.id==='encode')assert.ok(groups[2].includes('qam64'));
  }
  for(const id of ['dpp','passpoint','overlap'])assert.ok(used.has(id),id);
  for(const id of ['sensing','addba','uora'])assert.ok(!used.has(id),id);
});
test('代际与分支图形随条件改变，速率和技术页使用同一配置',()=>{
  assert.equal(Object.keys(studyChoices).length,9);
  for(const [key,[,...options]] of Object.entries(studyChoices)){
    const figures=options.map((_,i)=>{
      const [rows,copy,note]=studyModel(key,i);
      assert.ok(copy&&note);
      assert.equal(rows.length,2);
      for(const [name,parts,result,max] of rows){
        assert.ok(name&&result);
        assert.ok(parts.reduce((n,p)=>n+p[0],0)<=max);
      }
      return JSON.stringify(rows);
    });
    assert.equal(new Set(figures).size,options.length,key);
  }
  for(const [i,bw,mcs] of [[0,80,11],[1,320,11],[2,320,13]]){
    const mbps=phyRate({bw,mcs,nss:2,gi:0.8}).mbps;
    assert.equal(studyModel('ax-be',i)[0][1][1][0][0],+mbps.toFixed(1));
  }
  assert.match(studyModel('be-bn',1)[2],/草案/);
});
test('术语有可用目的地，搜索明确标注草案',()=>{
  const index=searchIndex();
  assert.ok(searchConcepts.length>=48);
  for(const [name,label,id,explanation] of searchConcepts){
    assert.ok(features[id]&&explanation&&label,name);
    assert.ok(searchMatches(index,'什么是'+name).length,name);
  }
  for(const route of ['timeline/bn','features/uhr','features/mapc']){
    assert.match(index.find(row=>row[3].includes('"#'+route+'"'))[2],/草案/);
  }
});
test('错误口令在两种流程中停止的位置不同，找信道和等齐信息可分别计时',()=>{
  assert.equal(model('connect',0,1).list.at(-1).title,'握手');
  assert.equal(model('connect',1,1).list.at(-1).title,'认证');
  assert.match(model('find6',0,1).result,/ = 63 TU/);
  assert.match(model('find6',1,2).result,/ = 203 TU/);
  assert.ok(model('find6',0,1).list.some(x=>x.event==='再等 60 TU'));
  assert.ok(!model('find6',0,2).list.some(x=>x.title==='补信息'));
});

test('丢数据和丢确认都重传一次，未发与损坏占用不同但剩余相同',()=>{
  for(const mode of [1,2])assert.match(model('send',mode,1).result,/发送 2 次，路由器交付 1 次/);
  assert.equal(model('upload',1,2).result,model('upload',2,2).result);
  assert.match(model('upload',1,2).result,/交付 900 B，剩 1500 B/);
  assert.notEqual(model('upload',1,2).figure,model('upload',2,2).figure);
});

test('专题带入吞吐量页的所有条件与单项页计算一致',()=>{
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const m=model('speed',i,j),state=aggregationState(m.link.split('/')[2],'throughput');
    assert.equal(state.mode,i);
    assert.equal(state.loss,[0,4,68][j]);
    assert.equal(state.speed,2);
    const t=throughputModel(state);
    assert.equal(t.bits,8*476*8);
    assert.ok(m.result.includes(Math.round(t.app*10)/10+' Mbps'));
  }
});

test('新机制的边界条件能区分未知、未授权、重复与真正交付',()=>{
  const stats=(id,i,v=1)=>Array.from(mechanismLessons[id].run(i,v).stats,x=>x[1]);
  assert.equal(Object.keys(mechanismLessons).length,16);
  assert.equal(+stats('beam',2)[2],0);
  assert.deepEqual(stats('cca',2),[20,40,40]);
  assert.deepEqual(stats('bsr',2,0),[3,3,'1 台']);
  assert.deepEqual(stats('bsr',1,0),[3,3,'0 台']);
  assert.deepEqual(stats('ulpower',2),[85,18,-67]);
  assert.deepEqual(stats('reorder',2),[4,0,1]);
  assert.equal(stats('qosmap',1)[2],'VI');
  assert.equal(stats('qosmap',2)[2],'VO');
  assert.equal(stats('hwmp',0,0)[2],'C');
  assert.equal(stats('hwmp',1,0)[2],'B');
  assert.equal(stats('hwmp',2,0)[2],'C');
  assert.deepEqual(stats('interleave',1),[3,3,0]);
  assert.deepEqual(stats('ehtdup',1),[1,1,'100%']);
  assert.equal(stats('afc',2)[2],'暂停');
  assert.equal(stats('direct',2,2)[2],'无');
  assert.deepEqual(stats('aware',1),[2,0,0]);
});

test('五组专题与问题路径完整覆盖各自目录，每条路径都有专题',()=>{
  const sorted=ids=>Array.from(ids).sort();
  const members=groups=>sorted(groups.flatMap(([,ids])=>ids.split(' ')));
  assert.deepEqual(members(journeyGroups),sorted(storyDefs.map(d=>d.id)));
  assert.deepEqual(members(pathCategories),sorted(scenarioIds));
  assert.equal(studyPaths.length,26);
  for(const d of storyDefs)assert.ok(pathsForStory(d.id).length,d.id);
  for(const key of scenarioIds){
    assert.ok(pathStories(key).length,key);
    for(const [n,branch] of scenarios[key].branches.entries()){
      const topics=readingOrder(scenarioIds.indexOf(key),scenarioHash(key,n));
      assert.ok(topics.length>=2&&topics.length<=3);
      assert.equal(new Set(topics).size,topics.length);
      for(const id of topics)assert.ok(features[id],id);
      if(!branch.story)continue;
      const state=storyState('#stories/'+branch.story);
      assert.ok(state.def,branch.story);
      assert.ok(topics.some(id=>state.def.subjects.split(' ').includes(id)),key+' / '+branch.label);
      if(branch.story.includes('/'))assert.equal(state.hash,'#stories/'+branch.story);
      assert.equal(state.index,0);
    }
  }
});

test('每项技术都有双向入口，扩展专题也关联当前分支',()=>{
  assert.deepEqual(new Set(storyDefs.flatMap(d=>d.subjects.split(' '))),new Set(courseOrder));
  assert.deepEqual(new Set(studyPaths.flatMap(p=>p[3])),new Set(courseOrder));
  for(const s of Object.values(scenarios))for(const b of s.branches){
    if(!b.also)continue;
    const d=storyState('#stories/'+b.also).def;
    assert.ok(d&&b.topics.split(' ').some(id=>d.subjects.split(' ').includes(id)),b.also);
  }
});
test('只改变一个条件，结果应能用教学假设复算',()=>{
  assert.match(model('legacyair',0,1).result,/100 μs/);
  assert.match(model('quickjoin',2,1).result,/少等 296\.24 ms/);
  assert.match(model('quickjoin',0,2).result,/多等 10 ms/);
  for(const id of ['nearby','evolution','denseqam']){
    assert.notEqual(model(id,0,0).flow(0),model(id,1,0).flow(0),id);
  }
  assert.match(model('legacyair',2,1).result,/12100 μs/);
  assert.match(model('bands',0,0).result,/6 GHz/);
  assert.match(model('bands',0,1).result,/5 GHz/);
  assert.match(model('bands',2,1).result,/2.4 GHz/);
  for(const [j,time] of [50,20,60].entries()){
    assert.ok(model('quickjoin',2,j).result.includes('3.07 ms + '+time+' ms'));
    assert.ok(model('quickjoin',0,j).result.includes('204.8 ms + 64.51 ms + '+time+' ms'));
  }
  assert.match(model('evolution',2,1).result,/8 μs/);
  assert.match(model('denseqam',1,1).result,/仍在/);
  assert.match(model('denseqam',2,1).result,/已越界/);
  for(const a of [0,1])for(const b of [0,1,2]){
    const m=model('nearby',a,b);
    assert.ok(m.list.every(step=>step.topic===(a?'aware':'direct')));
    assert.equal(m.result.includes('已可'),!b);
  }
});
test('新手阶段只使用现有技术和专题，并保留阶段和筛选条件',()=>{
  assert.equal(starterStages.length,6);
  const lessons=new Set();
  for(const [i,stage] of starterStages.entries()){
    const num=i+1,html=starterGuide(num),origin='#features/start/'+num+'/beacon/compact';
    assert.equal(studySource(origin),origin);
    assert.equal(html.match(/aria-expanded="true"/g).length,1);
    assert.ok(html.includes('data-stage="'+num+'" aria-expanded="true"'));
    assert.doesNotMatch(html,/undefined|NaN/);
    for(const [id,label] of stage.topics){
      assert.ok(features[id]&&label&&!lessons.has(id),id);
      assert.ok(html.includes('href="#features/'+id+'"'));
      lessons.add(id);
    }
    assert.ok(stage.stories.length);
    for(const id of stage.stories){
      assert.ok(storyDefs.some(d=>d.id===id));
      assert.ok(html.includes('href="#stories/'+id+'"'));
    }
  }
  assert.equal(lessons.size,23);
  for(const n of ['0','-1','7','1e0','__proto__','1"onclick='])assert.equal(studySource('#features/start/'+n),'');
});
test('113 项技术的口语问法都保留准确目的地',()=>{
  const index=searchIndex();
  const first=q=>searchMatches(index,q)[0]?.[3].split('"')[1];
  for(const id of courseOrder){
    const name=features[id][0];
    for(const q of [name+'是什么','什么是 '+name,name+' 有什么用？',name+'原理',name+'是怎么工作的','为什么需要'+name]){
      assert.equal(first(q),'#features/'+id,q);
    }
  }
  for(const [q,id] of Object.entries({AP:'bss',STA:'bss',BSSID:'bss',RSSI:'budget',SNR:'autorate',SINR:'autorate',RU:'ofdma',信道:'overlap'})){
    const rows=searchMatches(index,'什么是'+q);
    assert.equal(rows[0][0],'基础概念');
    assert.equal(first(q),'#features/'+id);
    assert.equal(new Set(rows.map(r=>r[3])).size,rows.length);
  }
  for(const [q,href] of Object.entries({
    'WiFi 7 有多快':'features/gen/be','Wi-Fi 7 需要 6G 吗':'features/gen/be','WiFi怎么学':'features/start/1',
    '2.4G 和 5G 哪个好':'stories/bands','什么是 Target Wake Time':'features/twt','正交频分多址':'features/ofdma',
    '弱信号':'paths/signal','手机怎么连wifi':'stories/connect','只有一条链路':'paths/oneband','断音':'paths/roam/2'
  }))assert.equal(first(q),'#'+href,q);
  for(const {branches} of Object.values(scenarios))for(const {label,story} of branches){
    if(story.includes('/'))assert.ok(searchMatches(index,label).some(r=>r[3].includes('"#stories/'+story+'"')),label);
  }
});

test('78 个分支的第一帧设置和整轮结果都符合现象',()=>{
  // Independently check the observable outcome, even if the default choices change later.
  const expect={
    packets:['4096 B','1024 B','5 ms 超时跳过 C'],airtime:['语音在','碰撞','两份数据在 AP'],
    users:['共用 3 格','共 2 轮','多等'],discovery:['未发现','停在四次握手','未发现'],
    roam:['100 ms','仍关联 A','缺口 19 ms'],sleep:['共醒 4 格','第 3 格收到','仍醒 8 格'],
    dense:['忙时更长','并发成功','需要重发'],slow:['占标称速率','114.7 Mbps','采用 24 Mbps'],
    signal:['有效速率 12','退到一流','听不清手机'],security:['方式不匹配','EAP 未通过','没有共同入口'],
    links:['等 0 格','使用链路 0','等 3 格'],latency:['2 份迟到','下载在','缺口 19 ms'],
    coverage:['听不清手机',null,'占用 6 格'],overlapping:['重叠约 10 MHz','等邻居','240 MHz'],
    relay:['占用 6 格','占用 4 格','分别发四份'],errors:['恢复成功','1 路受扰','补发 1024 B'],
    wave:['多数表决',null,'误差 2 m'],join:['DPP 已交付配置','Passpoint 匹配','Direct'],
    missing6:['未发现目标','再等 60 TU','未见 M4'],offline:['已关联，停在','缺少最后确认','ACK 到达'],
    full:['多等 889','需要重发','采用 24 Mbps'],oneband:['只建立链路 0','使用链路 0','等 3 格'],
    narrow:['240 MHz','共用 5 格','检测到雷达'],late:['多等 1 格','第 6 格收到','共 5 格'],
    cast:['2 份迟到','下载在','送达 3 / 4 台'],antennas:['退到一流','调整权重','共用 3 格']
  };
  assert.equal(scenarioIds.length,26);
  for(const key of scenarioIds)for(const [n,b] of scenarios[key].branches.entries()){
    const outcome=expect[key][n];
    if(outcome===null){
      assert.equal(b.story,'');
      assert.ok(b.topics.includes(key==='wave'?'sensing':'fading'));
      continue;
    }
    const {model:m,index}=storyState('#stories/'+b.story);
    assert.equal(index,0);
    assert.ok([m.result,...m.list.map(s=>s.event)].join(' ').includes(outcome),key+' '+b.label+' '+outcome);
  }
  assert.ok(model('connect',2,1).result.includes('停在四次握手'));
  assert.match(model('links',3,2).result,/无法发送/);
  for(const i of [0,1,2]){
    assert.match(model('find6',2,i).result,/未发现/);
    assert.equal(model('find6',3,i).list[1].event,'直接去 9');
    assert.equal(model('find6',3,i).result,model('find6',0,i).result);
  }
});
test('主分类唯一，全部场景分支和技术名都可通过检索返回',()=>{
  assert.equal(syllabus.length,16);
  assert.equal(new Set(courseOrder).size,113);
  assert.equal(courseOrder.length,113);
  const index=searchIndex();
  const first=q=>searchMatches(index,q)[0][3].split('"')[1];
  for(const id of courseOrder)assert.equal(first(features[id][0]),'#features/'+id);
  for(const [id,s] of Object.entries(scenarios)){
    assert.equal(s.branches.length,3);
    for(const [i,b] of s.branches.entries())assert.equal(first(b.label),scenarioHash(id,i),b.label);
  }
  for(const [query,hash] of Object.entries({
    '老设备拖慢网络':'#stories/legacyair','怎么选频段':'#stories/bands','快速接入流程':'#stories/quickjoin',
    '调制方式的演进':'#stories/evolution','4096 QAM 信号要求':'#stories/denseqam','没有路由器怎么传文件':'#stories/nearby',
    '新手入门':'#features/start/1','Wi-Fi 入门':'#features/start/1',
    '手机怎么连接WiFi':'#stories/connect','很多手机同时下载':'#stories/downlink',
    '多台手机同时上传':'#stories/upload','Wi-Fi定位不准':'#stories/locate',
    '语音优先':'#stories/voice','Wi-Fi 连接不上':'#paths/security',
    'Wi-Fi 6 有哪些技术':'#features/gen/ax','Wi-Fi 6 和 Wi-Fi 7 的区别':'#compare/ax,be',
    'WMM':'#features/edca','EAPOL':'#features/fourway',
    '如何连接6GHz':'#stories/find6','6GHz 如何连接':'#stories/find6','802.11k/v/r':'#stories/roam',
    'WiFi 很慢':'#paths/slow','连上了但上不了网':'#paths/offline','信号满格却上不了网':'#paths/offline',
    'WiFi 老是断':'#paths/roam','WiFi 7 只连一个频段':'#paths/oneband','家里网很卡':'#paths/latency'
  }))assert.equal(first(query),hash,query);
  assert.match(searchMatches(index,'OFDMA 与 MU-MIMO 区别')[0][3],/data-search-compare/);
});
test('选择不同分支会更换实际参与的技术',()=>{
  const ids=(id,...args)=>model(id,...args).list.map(x=>x.topic);
  assert.ok(!ids('downlink',0,0).includes('ofdma'));
  assert.ok(ids('downlink',1,0).includes('ofdma'));
  assert.ok(ids('downlink',2,0).includes('mu'));
  assert.ok(!ids('group',0,0).includes('gcr'));
  assert.ok(!ids('mesh',2,0).includes('hwmp'));
  assert.ok(!ids('roam',1,0).includes('neighbor'));
  assert.equal(ids('upload',0,0)[6],'ofdma');
});
test('旧的多人上传地址保留进度，调整资源和填充会改变并行收益',()=>{
  const legacy=storyState('#stories/upload/1-2-6');
  assert.deepEqual(Array.from(legacy.choice),[1,2,1,1]);
  assert.equal(legacy.index,6);
  assert.match(model('upload',0,0,1,1).result,/少用 30 μs/);
  assert.match(model('upload',0,0,0,1).result,/多用 7.5 μs/);
  assert.match(model('upload',0,0,1,0).result,/交付 600 B/);
});
test('漫游、块确认、优先级、空间复用与省电的交接结果',()=>{
  assert.match(model('roam',1,0).result,/100 ms.*60 ms/);
  assert.match(model('roam',1,2).result,/27 ms.*0 ms/);
  assert.match(model('recover',1,1).result,/1024 B.*暂存 4/);
  assert.match(model('recover',0,1).result,/4096 B/);
  assert.match(model('voice',1,1).result,/下载.*43 μs/);
  assert.match(model('voice',2,1).result,/语音/);
  assert.match(model('reuse',1,2).result,/重发/);
  assert.match(model('sleep',0,3).result,/第 4 格.*2 格/);
});
test('发送与接收共用输入，速率与回退条件可复算',()=>{
  for(let i=0;i<4;i++){
    const body=storyBody(storyState('#stories/encode/'+i+'-0-0'));
    assert.ok(body.includes('#stories/receive/'+i+'-0-0'));
    assert.match(model('receive',i,1).result,/恢复成功/);
    assert.match(model('receive',i,2).result,/恢复失败/);
  }
  assert.match(model('rate',2,2).result,/16333\.33 bit ÷ 13\.6 μs ≈ 1201 Mbps/);
  assert.match(model('downlink',2,1).result,/退回轮流/);
  assert.match(model('antennas',0,2).result,/1 条/);
  assert.match(model('adapt',1,0).result,/24 Mbps/);
  assert.match(model('links',2,2).result,/等 3 格/);
  assert.match(model('delay',2,1).result,/P99 为 48 ms/);
  assert.match(model('mesh',1,0).result,/4 格/);
});
test('频谱、覆盖、组播与测距边界',()=>{
  assert.match(model('holes',0,1).result,/240 MHz/);
  assert.match(model('holes',2,1).result,/等待/);
  assert.match(model('channel',1,1).result,/雷达/);
  assert.match(model('security',3,0).result,/身份仍未核实/);
  assert.match(model('coverage',1,0).result,/听不清/);
  assert.match(model('group',3,1).result,/4 \/ 4/);
  assert.match(model('locate',1,1).result,/误差 0 m/);
  assert.doesNotMatch(model('locate',1,2).result,/误差 0 m/);
});
test('新机制按阈值、会话状态和控制范围决策',()=>{
  const read=(id,i,v)=>conceptLessons[id].run(i,v).stats[2][1];
  assert.equal(Object.keys(conceptLessons).length,24);
  assert.equal(read('pmksa',1,1),'省去');
  assert.equal(read('pmksa',2,1),'需要');
  assert.equal(read('obss',1,1),'可继续');
  assert.equal(read('txop',0,2),0);
  assert.equal(read('trigger',2,1),'不发');
  assert.equal(read('sounding',2,1),'再探测');
  assert.equal(read('tidmap',1,0),'等待');
  assert.equal(read('owe',0,2),'未连接');
  assert.equal(read('gcr',2,2),3+' 台');
  assert.equal(read('wur',0,0),'睡眠');
});

test('损坏位置决定两种打包方式的补发和暂存，切换查看对象只改高亮',()=>{
  for(const [d,n] of [5,4,0].entries()){
    const tables=[0,1].map(m=>model('recover',m,d).figure.replace(/ aria-current="(true|false)"/g,''));
    assert.equal(tables[0],tables[1]);
    assert.ok(tables[0].includes(n+' 份'));
  }
});
test('测距读数逐个出现，单点不能高亮缺失的读数',()=>{
  for(const mode of [0,1,2]){
    const a=model('locate',1,mode);
    assert.equal(a.flow(1).split('<circle fill="none"').length-1,mode?2:1);
    if(mode)assert.match(a.list[1].event,/两条距离/);
    for(let i=0;i<4;i++)assert.doesNotMatch(a.flow(i),/aria-current="step">—/);
  }
});
test('直接输入两项或常用问法能找到对应对照和问题',()=>{
  const idx=searchIndex();
  for(const q of ['FILS 和 UPR','FD UPR','TWT/R-TWT','WPA2 WPA3','OFDMA和MU-MIMO','TWT和R-TWT','A-MSDU和A-MPDU'])
    assert.match(searchMatches(idx,q)[0]?.[3]||'',/data-search-compare/,q);
  for(const [q,target] of Object.entries({'Wi-Fi 7 和 Wi-Fi 8':'compare/be,bn','四次握手失败':'features/fourway','切换AP':'paths/roam',
    '人多就慢':'paths/full','双频不翻倍':'paths/links/2','企业认证失败':'paths/security/1','DTIM Count':'features/tim','BA':'features/blockack','5G搜不到':'features/band5','信号好但是慢':'paths/full','连接速率1201实际跑不到':'stories/speed',
    'SSID和BSSID的区别':'features/bss','SNR和RSSI的区别':'features/autorate','手机为什么收不到消息':'paths/late'}))
    assert.ok(searchMatches(idx,q)[0]?.[3].includes('#'+target),q);
  assert.ok(!searchMatches(idx,'搜不到5G').some(row=>row[3].includes('#stories/find6')));
  assert.ok(searchMatches(idx,'Basic Trigger')[0][3].includes('#features/trigger'));
  assert.equal(searchConcepts.length,72);
});
test('78 条现象各有一张三步图，分支示例和技术页的首选条件匹配',()=>{
  for(const [id,{branches}] of Object.entries(scenarios)){
    const flows=new Set();
    branches.forEach((branch,n)=>{
      const html=scenarioGraphic(branch);
      assert.equal(html.split('<li>').length,4,id);
      assert.doesNotMatch(html,/undefined|<li><\/li>/);
      flows.add(html);
      for(const key of branch.topics.split(' ')){
        const s=lessonExample(key,scenarioHash(id,n));
        assert.ok(s.note&&s.choices[s.start],key);
      }
    });
    assert.equal(flows.size,3,id);
  }
  const selected=(id,origin)=>{
    const s=lessonExample(id,origin);
    return s.show(s.start).result;
  };
  assert.match(selected('tim','#paths/late'),/单播/);
  assert.match(selected('tim','#paths/late/2'),/组播/);
  assert.match(selected('rsn','#paths/security'),/方式不匹配/);
  assert.match(selected('owe','#paths/security/2'),/没有共同入口/);
  assert.match(selected('reorder','#paths/packets/2'),/超时跳过 C/);
  assert.match(selected('rnr','#paths/missing6'),/漏掉 9/);
  assert.match(selected('ft','#stories/roam/1-2-3'),/8 ms/);
  assert.match(selected('csma','#stories/upload'),/路由器/);
  assert.equal(lessonExample('ft','#features'),undefined);
  for(let p=0;p<3;p++)for(let m=0;m<4;m++){
    const hash='#stories/rate/'+p+'-'+m+'-4';
    assert.equal(selected('phy',hash),storyState(hash).model.list[4].event);
  }
  for(let a=0;a<3;a++)for(let b=0;b<3;b++){
    const hash='#stories/speed/'+a+'-'+b+'-5';
    assert.equal(selected('throughput',hash),storyState(hash).model.list[5].event);
  }
});
test('场景的失败条件与恢复条件可在同一专题对照',()=>{
  assert.match(model('send',4,0).result,/碰撞/);
  assert.match(model('send',4,1).result,/首轮成功/);
  assert.match(model('recover',0,3).result,/交付 0 份/);
  assert.match(model('recover',1,3).result,/交付 7 份/);
  assert.match(model('links',2,0).caption,/0.75/);
  assert.match(model('antennas',2,2).flow(2),/1.41/);
  assert.match(model('legacyair',3,0).result,/889/);
  assert.match(model('legacyair',2,0).result,/12000/);
  for(let m=0;m<6;m++){
    assert.ok(model('security',m,2).list.at(-1).fail);
    assert.doesNotMatch(model('security',m,2).result,/已经放行/);
  }
});
test('十二个过程按步更新，去掉选中样式以后仍能看出状态变化',()=>{
  for(const id of 'connect security find6 roam send upload downlink recover links mesh antennas reuse'.split(' ')){
    const d=storyDefs.find(x=>x.id===id);
    const choices=d.controls.reduce((rows,g)=>rows.flatMap(r=>g.slice(1).map((_,j)=>[...r,j])),[[]]);
    for(const c of choices){
      const m=d.model(...c);
      const frames=m.list.map((_,i)=>m.flow(i).replace(/<[^>]+>/g,''));
      assert.equal(new Set(frames).size,frames.length,id+' '+c);
    }
  }
  assert.doesNotMatch(model('upload',2,1).flow(0),/损坏|[✓×]|dBm|收到/);
  assert.doesNotMatch(model('security',1,0).flow(0),/M4|已启用/);
  assert.doesNotMatch(model('recover',1,0).flow(1),/已交付|补齐后/);
  assert.doesNotMatch(model('connect',1,1).flow(2),/关联请求|M1/);
});
test('上行两种方式完成同一批载荷，逐台完成时刻、补发和空置容量可核对',()=>{
  const x=model('upload',0,2,1,1);
  assert.equal(x.serialAll.time,290);
  assert.equal(x.completion.time,480);
  assert.deepEqual(Array.from(x.completion.done),[480,160,160]);
  for(let issue=0;issue<3;issue++)for(let l=0;l<3;l++)for(let b=0;b<4;b++)for(let cap=0;cap<3;cap++){
    const {completion:c,serialAll:s,total,size}=model('upload',issue,l,b,cap);
    assert.equal(s.time,90+100*total/(4*size));
    assert.equal(s.rate,8*total/s.time);
    assert.equal(Math.max(...s.done),s.time);
    assert.equal(Math.max(...c.done),c.time);
    assert.equal(c.rounds.reduce((n,r)=>n+r.waste+r.bytes,0),c.rounds.reduce((n,r)=>n+(r.duration-60)*4*size/100,0));
    assert.equal(c.rounds.at(-1).left.reduce((a,b)=>a+b),0);
  }
});

test('五组同条件试算遵守带宽上限，区分标称速率和分到的有效吞吐量',()=>{
  const calc=generationEstimate;
  for(const [id,cap] of Object.entries({n:40,ac:160,ax:160,axe:160,be:320,bn:320})){
    const x=calc(id),y=calc(id,{users:1,busy:2});
    assert.equal(calc(id,{band:4}).bw,cap);
    assert.equal(x.rate,y.rate);
    assert.ok(Math.abs(y.goodput-x.goodput*0.3/4)<1e-8);
    assert.ok(x.rate>x.goodput&&x.goodput>calc(id,{traffic:1}).goodput);
    assert.equal(calc(id,{streams:0}).rate,x.rate/2);
    assert.ok(x.rate>calc(id,{signal:2}).rate);
  }
  assert.equal(Math.round(calc('ax').rate),1201);
  assert.deepEqual(calc('ax'),calc('axe'));
  assert.deepEqual(calc('ax'),calc('be'));
  assert.equal(Math.round(calc('be',{band:4,high:true}).rate),5765);
  assert.deepEqual(calc('be',{band:4,high:true}),calc('bn',{band:4,high:true}));
});
test('户型、电池、波束和车辆位置与时间条使用相同条件',()=>{
  const draw=(key,i)=>branchScene(key,i,studyModel(key,i)[0]);
  assert.match(draw('home',3),/回程.*乙/);
  assert.match(draw('iot',1),/剩 4 \/ 6/);
  assert.match(draw('iot',2),/剩 2 \/ 6.*重发 2 次/);
  assert.match(draw('mmwave',2),/L180 17L326 96/);
  assert.match(draw('vehicle',1),/1.6 m.*仍在范围内/);
  assert.match(draw('vehicle',2),/2.4 m.*已离开范围/);
});

test('上传专题到单项页沿用这三台手机的队列、授权、发射和确认结果',()=>{
  for(let issue=0;issue<3;issue++)for(let c=0;c<3;c++){
    const linked=(id,index)=>{
      const sample=lessonExample(id,'#stories/upload/'+[issue,1,index,3,c].join('-'));
      return sample.show(sample.start);
    };
    assert.match(linked('bsr',2).result,/已知 2100 B/);
    const m=model('upload',issue,1,3,c);
    assert.match(linked('ofdma',3).diagram,new RegExp('>'+m.size*2+'<'));
    assert.equal(linked('trigger',4).diagram.includes('漏听'),issue===1);
    assert.equal(linked('ulpower',5).diagram.includes('未发'),issue===1);
    assert.equal(linked('blockack',7).result,'本轮确认 '+m.delivered+' B');
    assert.match(linked('blockack',7).diagram,new RegExp('>'+m.completion.rounds[0].left[1]+'<'));
  }
});
