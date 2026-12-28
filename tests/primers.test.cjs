const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');

const source=readScripts('site/icons','content/data',...lessonFiles,'content/topics','labs/labs','labs/rate',
  'labs/aggregation','labs/throughput','labs/multiuser','labs/beacon','content/observations',
  'pages/explore','pages/catalog','pages/primer','content/primers','pages/search');
const api=runInNewContext(source+'\n({primers,courseOrder,primerView,primerScene,comparisonFor,topicComparisons,studyPaths,pathSteps,scenarioIds,pathLink,searchIndex,searchMatches,searchText,readCatalog,catalogHash})',
  {document:{addEventListener(){}},caseIndex:{},trailKeywords:{},labState:Object.freeze({})});
const {primers,courseOrder,primerView,primerScene,comparisonFor,topicComparisons,studyPaths,pathSteps,scenarioIds,pathLink}=api;

test('all 73 introductions include a distinct usable drawing, feedback and a boundary',()=>{
  assert.deepEqual(new Set(Object.keys(primers)),new Set(courseOrder));
  for(const id of courseOrder) {
    const {intro,question,follow,explain,start,choices,show}=primers[id];
    assert.ok(intro.length>20&&question.endsWith('？')&&follow.endsWith('？')&&explain.length>15,id);
    assert.ok(choices.length>=2&&choices[start],id);
    const html=primerView(id);
    assert.equal(html.match(/aria-pressed="true"/g)?.length,1,id);
    assert.ok(html.includes(primerScene(show(start))),id);
    const scenes=Array.from(choices,(_,i)=>show(i));
    for(const key of ['diagram','reason']){
      assert.equal(new Set(scenes.map(item=>item[key])).size,choices.length,id+' '+key);
    }
    for(const item of scenes) {
      assert.ok(item.label&&item.result&&item.guide,id);
      assert.doesNotMatch(primerScene(item),/undefined|NaN|Infinity|data-choice=/,id);
    }
  }
});
test('FD and UPR compare the same passive discovery scenario with different starting views',()=>{
  for(const [id,start] of [['fd',0],['upr',1]]){
    const lesson=primers[id];
    assert.equal(lesson.start,start);
    const fd=lesson.show(0),upr=lesson.show(1);
    assert.equal(fd.label,upr.label);
    assert.equal(fd.diagram.match(/<li /g).length,5);
    assert.equal(upr.diagram.match(/<li /g).length,4);
    assert.match(fd.diagram,/短标识.*等信标.*读取信标.*认证 → 关联/);
    assert.match(upr.diagram,/探测响应.*完整网名.*直接读取.*认证 → 关联/);
    assert.doesNotMatch(upr.diagram,/等信标/);
    assert.match(upr.result,/不用等信标/);
  }
});
test('intro comparisons agree with the selected example and its units',()=>{
  const results=id=>Array.from(primers[id].choices,(_,i)=>primers[id].show(i).result);
  assert.deepEqual(results('ofdma'),['3 轮发给 3 台','1 轮发给 3 台']);
  assert.deepEqual(results('twt'),['马上收取','消息等 1 格','消息等 3 格']);
  assert.deepEqual(results('roam'),['中断 100 毫秒','中断 64 毫秒']);
  assert.deepEqual(results('ftm'),['约 3 米','约 6 米']);
  assert.deepEqual(results('mcs'),['优先用高档','优先用低档']);
  assert.deepEqual(results('phy'),['573.5 Mbps','1201 Mbps']);
  assert.deepEqual(results('throughput'),['130.9 Mbps','70.1 Mbps']);
  assert.deepEqual(results('blockack'),['补发 1 份','补发 2 份']);
  assert.deepEqual(results('amsdu'),['补发 8 份','补发 1 份']);
  assert.deepEqual(results('ampdu'),results('amsdu'));
  assert.deepEqual(results('uhr'),['10 份按时到','9 份按时到']);
  for(const bits of [6,8,10,12]) assert.equal(results('qam'+2**bits)[1],'每次 '+bits+' 比特');
});
test('every lesson belongs to exactly one comparison and all neighbors resolve',()=>{
  const keys=topicComparisons.flatMap(([ids])=>ids.split(' '));
  assert.deepEqual(Array.from(keys).sort(),Array.from(courseOrder).sort());
  for(const id of courseOrder) {
    const [,question,rows]=comparisonFor(id);
    assert.ok(question.endsWith('？')&&rows.some(([key])=>key===id),id);
    for(const [key,label,text] of rows)assert.ok(primers[key]&&label&&text,id);
  }
});
test('all path captions and routes preserve the topic order including the first path',()=>{
  for(const [i,[,,,ids]] of studyPaths.entries()){
    assert.equal(ids.length,pathSteps[i].length);
    const hash='#features/path/'+scenarioIds[i];
    assert.equal(api.catalogHash(api.readCatalog(hash)),hash);
    ids.forEach((id,j)=>{
      assert.equal(pathLink(i,id).split('/')[1],id);
      assert.ok(pathSteps[i][j]);
    });
  }
});
test('spoken questions suggest scenarios while exact technical terms still win',()=>{
  const index=api.searchIndex();
  const hits=term=>api.searchMatches(index,term).map(row=>row[3].split('"')[1]);
  for(const [query,path] of Object.entries({'网速慢':'slow','下载速度慢':'slow','隔墙网速慢':'signal','信号差':'signal','穿墙':'signal','手机耗电':'sleep','连不上':'security','搜不到网络':'discovery','掉线':'roam','断流':'roam','延迟高':'latency','多设备':'users','信道拥堵':'dense','语音优先':'airtime','重发':'packets','同时收发':'links'})){
    assert.equal(hits(query)[0],'#features/path/'+path,query);
  }
  for(const [term,id] of Object.entries({'OFDMA':'ofdma','mu mimo':'mu','802.11mc':'ftm','A-MPDU':'ampdu','CSMA/CA':'csma','MCS':'mcs','双频':'dual'})){
    assert.equal(hits(term)[0],'#features/'+id,term);
  }
  assert.equal(hits('XYZ无关问题').length,0);
});
