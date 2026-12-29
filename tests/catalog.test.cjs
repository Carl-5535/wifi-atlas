const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts(
  'site/icons','content/data',...lessonFiles,'content/topics','labs/beacon','content/scenarios','pages/explore','pages/catalog',
  'labs/rate','labs/aggregation','labs/labs','content/observations','pages/primer'
);
const {stageTopics,spectrumPlan,generationKeys,generationGroups,catalogHash,readCatalog,catalogIds,courseOrder,beaconTopics,
  studyPaths,scenarioIds,features,chapters,searchRoutes,pathContent,aggregationState,trafficLink,linkKey,pscChannels,pscPlace}=runInNewContext(
  source+'\n({stageTopics,spectrumPlan,generationKeys,generationGroups,catalogHash,readCatalog,catalogIds,courseOrder,beaconTopics,studyPaths,scenarioIds,features,chapters,searchRoutes,pathContent,aggregationState,trafficLink,linkKey,pscChannels,pscPlace})',
  {document:{addEventListener(){}},pad:n=>n}
);
test('one canonical topic per lesson with explicit introduction, enhancements and generic mechanisms',()=>{
  assert.deepEqual(Array.from(generationKeys),['n','ac','ax','axe','be','bn']);
  const collect=new Set();
  for (const key of generationKeys) {
    const ids=catalogIds({gen:key});
    assert.equal(ids.length,new Set(ids).size);
    assert.ok(ids.includes('roam'));
    for(const id of ids) {
      assert.ok(chapters[id]&&features[id],id);
      collect.add(id);
    }
  }
  assert.deepEqual(collect,new Set(courseOrder));
  assert.equal(courseOrder.length,collect.size);
  for (const [key,must] of Object.entries({n:['mimo','bond','amsdu','ampdu'],ac:['wide','qam256','mu'],ax:['ofdma','mu','qam1024','twt'],axe:['psc','rnr','fd','upr'],be:['mlo','bw320','qam4096','mru'],bn:['uhr','mapc']})) {
    const changes=generationGroups(key).filter(([name])=>!['继续沿用','通用'].includes(name)).flatMap(([,ids])=>ids);
    for(const id of must) assert.ok(changes.includes(id),key+' '+id);
  }
  assert.ok(generationGroups('ac')[0][1].includes('mu'));
  assert.ok(generationGroups('ax')[1][1].includes('mu'));
  assert.ok(!catalogIds({gen:'n'}).includes('mu'));
  assert.ok(!catalogIds({gen:'ax'}).includes('psc'));
  assert.ok(catalogIds({gen:'ax'}).filter(id=>beaconTopics.has(id)).includes('ofdma'));
});
test('OFDM links to its early milestones and the published generations in timeline order',()=>{
  assert.deepEqual(Array.from(stageTopics('ofdm'),g=>g.id),['ab','g','n','ac','ax','axe','be']);
  for(const gen of ['n','ac','ax','axe','be']) assert.ok(catalogIds({gen}).includes('ofdm'));
});
test('every topic has a reproducible example, limitations and a source link',()=>{
  const {observationNotes,observationFor}=runInNewContext(source+'\n({observationNotes,observationFor})',{document:{addEventListener(){}}});
  assert.deepEqual(new Set(Object.keys(observationNotes)),new Set(courseOrder));
  for(const id of courseOrder) {
    assert.match(observationFor(id),/href="https:\/\//);
    assert.ok(observationNotes[id].slice(1,4).every(v=>v.length>15));
  }
});
test('all topics and scenario routes have local drawings and keep their visible names',()=>{
  const {topicIcons,catalogHeader}=runInNewContext(source+'\n({topicIcons,catalogHeader})',
    {document:{addEventListener(){}},pad:n=>n});
  assert.deepEqual(new Set(Object.keys(topicIcons)),new Set(courseOrder));
  for(const id of courseOrder) assert.match(topicIcons[id],/<(path|circle) /,id);
  const catalog=catalogHeader(readCatalog('#features'));
  assert.doesNotMatch(catalog,/undefined|NaN/);
  for(const [i,[name,,,topics]] of studyPaths.entries()){
    assert.doesNotMatch(catalog,/data-path=|class="path-select"/);
    assert.ok(catalogHeader(readCatalog('#features/path/'+scenarioIds[i])).includes('href="#paths/'+scenarioIds[i]+'"'),name);
    for(const id of topics)assert.ok(pathContent(i).includes(topicIcons[id]+'</svg>'+features[id][0]));
  }
});
test('catalog filters and compact mode survive serialization for generation, topic or scenario',()=>{
  for (const path of ['#features','#features/start/4','#features/group/access','#features/gen/ax','#features/path/slow','#features/path/roam']) {
    for (const beacon of [true,false]) for (const compact of [true,false]) {
      const state={...readCatalog(path),beacon,compact};
      assert.deepEqual({...readCatalog(catalogHash(state))},state);
    }
  }
  assert.equal(readCatalog('#features/gen/__proto__').gen,'');
  assert.equal(readCatalog('#features/path/bad').path,0);
  assert.equal(scenarioIds.length,studyPaths.length);
  for(const [, , ,ids] of studyPaths) for(const id of ids) assert.ok(chapters[id],id);
  for(const item of searchRoutes()) assert.match(item[3],/^href="#(features\/gen|paths)\//);
});
test('5 GHz bonding examples and overlapping 6 GHz plans use separate grids',()=>{
  for (const [id,first,center,mhz,blocks] of [['bond',36,38,5190,4],['wide',36,50,5250,1],['psc',1,7,5985,14],['bw320',1,31,6105,6]]) {
    const p=spectrumPlan(id,{});
    assert.deepEqual([p.first,p.center,p.base+p.center*5,p.blocks],[first,center,mhz,blocks]);
  }
  assert.equal(spectrumPlan('wide',{width:1,offset:1}).center,58);
  assert.equal(spectrumPlan('bw320',{offset:1}).center,63);
});
test('preferred scanning channels follow 5 + 16n and jump into a block of the current width',()=>{
  assert.deepEqual(Array.from(pscChannels),[5,21,37,53,69,85,101,117,133,149,165,181,197,213,229]);
  for (const width of [0,1,2,3]) for (const ch of pscChannels) {
    const place=pscPlace(ch,{width});
    // CH 225–233 leave 60 MHz, so the last PSC is only a primary at 40 MHz.
    if (ch===229&&width) {assert.equal(place,null);continue}
    assert.ok(place,ch+' @ '+width);
    const plan=spectrumPlan('psc',{width,offset:place.block,primary:place.slot});
    assert.equal(plan.first+4*place.slot,ch);
    assert.equal(plan.offset,place.block);
  }
  // 320 MHz blocks overlap by 160 MHz: CH 197 sits in the last block, nine slots in.
  assert.deepEqual({...pscPlace(197,{width:3})},{block:5,slot:9});
  assert.deepEqual({...pscPlace(21,{})},{block:1,slot:1});
  // Any raster channel can be located; only 5 + 16n is a PSC.
  assert.deepEqual({...pscPlace(9,{})},{block:0,slot:2});
  for (const ch of [6,0,237]) assert.equal(pscPlace(ch,{}),null);
});
test('slow download path opens the exact same radio and batch settings',()=>{
  const urls=Array.from(pathContent(scenarioIds.indexOf('slow')).matchAll(/href="([^"]+)"/g),m=>m[1].split('/'));
  const [phy,tp,agg]=urls;
  assert.deepEqual(urls.slice(0,3).map(a=>a[1]),['phy','throughput','ampdu']);
  for(const link of urls.slice(3))assert.equal(link.length,2);
  assert.equal(phy[3],tp[2]);
  assert.equal(tp[2],agg[2]);
  assert.equal(phy[2],linkKey(trafficLink(aggregationState(tp[2],'throughput'))));
});
test('each use case links to its canonical worked examples, including security and link choices',()=>{
  const {trailIndex}=require('./trail-samples.cjs');
  assert.deepEqual(new Set(Object.keys(trailIndex)),new Set(courseOrder));
  const expected={discovery:'bss',airtime:'csma',dense:'acs',signal:'mcs',users:'ofdma',sleep:'twt',
    roam:'roam',security:'rsn',links:'mlo',latency:'uhr',slow:'throughput',packets:'ampdu',
    coverage:'budget',overlapping:'overlap',relay:'mesh',errors:'fec',wave:'sensing',join:'dpp',
    missing6:'psc',offline:'bss',full:'cca',oneband:'emlsr',narrow:'puncture',late:'tim',cast:'direct',antennas:'mimo'};
  assert.deepEqual(new Set(scenarioIds),new Set(Object.keys(expected)));
  for(const [name,lesson] of Object.entries(expected)){
    const index=scenarioIds.indexOf(name);
    assert.equal(readCatalog('#features/path/'+name).path,index);
    assert.ok(pathContent(index).includes('href="#features/'+lesson));
    assert.ok(studyPaths[index][3].includes(lesson));
  }
});
