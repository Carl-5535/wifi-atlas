const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts('site/icons','content/data',...lessonFiles,'content/topics','labs/labs',
  'labs/multiuser','labs/beacon','labs/rate','labs/aggregation','labs/throughput','frames/frames','cases/case-models','pages/primer','pages/stories','pages/journeys','content/scenarios','pages/explore','pages/catalog','pages/paths','content/observations','content/primers','pages/search');
const {storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
  starterStages,starterGuide,studySource,
  syllabus,courseOrder,searchMatches,searchIndex,scenarios,pathsForStory,pathStories,readingOrder,scenarioHash,journeyGroups,pathCategories,studyPaths,scenarioIds,conceptLessons,features,mechanismLessons,throughputModel,aggregationState}=runInNewContext(source+`
  ({storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
    starterStages,starterGuide,studySource,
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
      if(['send','find6','roam','upload','downlink','recover','voice','links','sleep','delay','legacyair','bands','quickjoin','evolution','denseqam','nearby'].includes(def.id)){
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
  assert.equal(branches,338);
  assert.doesNotMatch(storyReturn('#stories/connect/"onclick='),/onclick/);
});
test('81 组上行参数的每轮交付量守恒，总耗时包含后续轮次',()=>{
  for(const issue of [0,1,2])for(const load of [0,1,2])for(const other of [0,1,2])for(const capacity of [0,1,2]){
    const {completion:c,delivered,total,bytes,b,size}=model('upload',issue,load,other,capacity);
    assert.equal(c.rounds[0].bytes,delivered);
    assert.equal(c.rounds.reduce((n,r)=>n+r.bytes,0),total);
    assert.equal(c.rounds.length,Math.max(Math.ceil(bytes/(2*size)),Math.ceil(b/size)+Number(!!issue),Math.ceil([75,300,150][other]/size)));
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
