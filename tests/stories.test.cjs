const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');
const source=readScripts('site/icons','content/data',...lessonFiles,'content/topics','labs/labs',
  'labs/rate','labs/aggregation','labs/throughput','frames/frames','pages/primer','pages/stories');
const {storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
  features,mechanismLessons,throughputModel,aggregationState}=runInNewContext(source+`
  ({storyDefs,storyDrafts,storyState,storyHash,storyBody,storyReturn,storySearch,storyResearch,
    features,mechanismLessons,throughputModel,aggregationState})`,
  {document:{addEventListener(){}},pad:n=>String(n).padStart(2,'0')});

test('每条专题分支都可定位，步骤链接对应独立技术，非法参数回到起点',()=>{
  assert.equal(storyDefs.length,5);
  let branches=0;
  for(const def of storyDefs){
    const ids=def.subjects.split(' ');
    ids.forEach(id=>assert.ok(features[id],id));
    assert.equal(storyState('#stories/'+def.id+'/9-9-9').index,0);
    for(let a=0;a<def.controls[0].length-1;a++)for(let b=0;b<def.controls[1].length-1;b++){
      branches++;
      const {list}=def.model(a,b);
      list.forEach((step,j)=>{
        assert.ok(ids.includes(step.topic),step.topic);
        const hash=storyHash(def,[a,b],j),state=storyState(hash);
        assert.equal(state.hash,hash);
        const html=storyBody(state);
        assert.ok(html.includes('data-story="go-'+j+'" aria-pressed="true"'));
        assert.ok(html.includes('href="#features/'+step.topic+'"'));
        assert.doesNotMatch(html,/NaN|undefined|Infinity/);
      });
    }
  }
  assert.equal(branches,34);
  assert.doesNotMatch(storyReturn('#stories/connect/"onclick='),/onclick/);
});

test('三项草案储备可查找且不进入技术图谱',()=>{
  assert.equal(Object.keys(features).length,89);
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
