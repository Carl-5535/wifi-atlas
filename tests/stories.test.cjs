const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts('site/icons','content/data',...lessonFiles,'content/topics','labs/labs',
  'labs/rate','labs/aggregation','labs/throughput','frames/frames','cases/case-models','pages/primer','pages/stories','pages/journeys','pages/explore','pages/catalog','pages/paths');
const {storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
  journeyGroups,pathCategories,studyPaths,scenarioIds,conceptLessons,features,mechanismLessons,throughputModel,aggregationState}=runInNewContext(source+`
  ({storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
    journeyGroups,pathCategories,studyPaths,scenarioIds,conceptLessons,features,mechanismLessons,throughputModel,aggregationState})`,
  {document:{addEventListener(){}},pad:n=>String(n).padStart(2,'0')});

test('每条专题分支都可定位，步骤链接对应独立技术，非法参数回到起点',()=>{
  assert.equal(storyDefs.length,25);
  let branches=0;
  for(const def of storyDefs){
    const ids=def.subjects.split(' ');
    ids.forEach(id=>assert.ok(features[id],id));
    assert.equal(storyState('#stories/'+def.id+'/9-9-9').index,0);
    const combinations=def.controls.reduce((rows,group)=>rows.flatMap(row=>group.slice(1).map((_,i)=>[...row,i])),[[]]);
    for(const choice of combinations){
      branches++;
      const {list}=def.model(...choice);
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
  assert.equal(branches,296);
  assert.doesNotMatch(storyReturn('#stories/connect/"onclick='),/onclick/);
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
  for(const d of storyDefs)for(const path of d.paths)assert.ok(scenarioIds.includes(path),path);
  for(const key of scenarioIds)assert.ok(storyDefs.some(d=>d.paths.includes(key)),key);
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
