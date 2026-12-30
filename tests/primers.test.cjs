const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readScripts,lessonFiles}=require('./site-files.cjs');

const source=readScripts('frames/frames','site/icons','content/data',...lessonFiles,'content/topics','labs/labs','labs/rate',
  'labs/aggregation','labs/throughput','labs/multiuser','labs/beacon','content/observations','cases/case-models',
  'content/scenarios','pages/explore','pages/catalog','pages/primer','content/primers','pages/search');
const api=runInNewContext(source+'\n({timTimeline,features,comparisonMatch,wakeSchedule,neighborSearch,dfsPlans,dfsLab,beaconView,primers,courseOrder,primerView,primerScene,comparisonFor,topicComparisons,studyPaths,pathSteps,scenarioIds,pathLink,searchIndex,searchMatches,searchText,readCatalog,catalogHash})',
  {document:{addEventListener(){}},trailKeywords:{},labState:Object.freeze({})});
const {primers,courseOrder,primerView,primerScene,comparisonFor,topicComparisons,studyPaths,pathSteps,scenarioIds,pathLink}=api;

test('首屏先展示题目要求观察的条件，收发步骤独立',()=>{
  for(const [id,pattern] of Object.entries({
    rsn:/缺少共同/,wpa2:/停在握手/,wpa3:/关联前/,fourway:/等 M4/,roam:/从 A 切到 B/,
    mlo:/改走 6 GHz/,trigger:/不发/,obss:/通过门限.*仍要等/,tsf:/204.8/,csa:/换到 44/,
    ft:/60 ms/,pmf:/无法满足/,dpp:/只认出设备/,edca:/下载先/,color:/同色/,uora:/0 台/,
    bsr:/已知 1500 B/,sounding:/再探测/,beam:/幅度 0/,preamble:/没找到/,tidmap:/等待/,reorder:/已交 2/
  })){
    const p=primers[id],scene=p.show(p.start);
    assert.match(scene.result,pattern,id);
  }
  for(const [id,words] of Object.entries({tsf:['102.4','204.8','307.2','漏听'],mlo:['未建链','此类禁用','走 6 GHz'],
    trigger:['AID 3','左块','右块','不发'],csa:['只收信标','全部漏收','重找'],obss:['无预约','预约未到期','仍等待']})){
    const p=primers[id];
    for(const word of words)assert.ok(p.show(p.start).diagram.includes(word),id+' '+word);
  }
});

test('all 113 introductions include a distinct usable drawing, feedback and a boundary',()=>{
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
test('任意两个对照行都能按名称双向查找，搜索结果指向实际包含两者的组',()=>{
  const check=(q,a,b)=>{
    const row=api.comparisonMatch(api.searchText(q));
    assert.equal(row?.[0],'概念对照',q);
    const group=topicComparisons[Number(row[3].match(/data-group="(\d+)"/)[1])];
    assert.ok([a,b].every(id=>group[2].some(([key])=>key===id)),q);
  };
  for(const [,,rows] of topicComparisons){
    assert.equal(new Set(rows.map(([id])=>id)).size,rows.length);
    for(const [a] of rows)for(const [b] of rows)if(a!==b)
      check(api.features[a][0]+' 和 '+api.features[b][0]+' 的区别',a,b);
  }
  for(const [q,a,b] of [['FILS 与 UPR 有什么区别','fd','upr'],['WPA2 vs WPA3','wpa2','wpa3'],
    ['5G 和 2.4G 差别','band5','overlap'],['上行和下行 OFDMA 区别','ofdma','trigger'],
    ['MIMO 和 MU-MIMO 区别','mimo','mu']])check(q,a,b);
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
const compareRows=id=>Array.from(primers[id].show(0).diagram.matchAll(/<tr[^>]*><th scope="row">.*?<\/th>(.*?)<\/tr>/g),row=>row[1]);
test('all eight comparisons keep every row and move only the current marker',()=>{
  for(const id of ['psc','rnr','dfs','csa','roam','multicast','uhr','privacy']){
    const {choices,show}=primers[id];
    const stable=show(0).diagram.replace(' aria-current="true"','');
    assert.equal(compareRows(id).length,choices.length,id);
    for(const i of choices.keys()){
      const {diagram}=show(i);
      assert.equal(diagram.replace(' aria-current="true"',''),stable,id);
      const body=diagram.split('<tbody>')[1].split('</tbody>')[0];
      assert.equal(body.split('<tr aria-current="true">')[0].split('</tr>').length-1,i,id);
    }
  }
});
test('DCM compares the same erased frequencies across both mappings',()=>{
  const intro=primers.dcm;
  assert.equal(intro.start,0);
  for(const [i,expected] of [['C D','A B'],['B D','B'],['A B C D','A B']].entries()){
    const html=intro.show(i).diagram;
    assert.deepEqual(Array.from(html.matchAll(/class="tone-result">([^<]+)/g),m=>m[1]),expected);
    const lost=Array.from(html.matchAll(/第 (\d) 格 \w 被挡住/g),m=>Number(m[1]));
    assert.deepEqual(lost,[[1,2,1,2],[1,3,1,3],[]][i]);
  }
});
test('WPA3 stops before association when SAE fails, WPA2 reaches the handshake',()=>{
  const stages=i=>Array.from(primers.wpa3.show(i).diagram.matchAll(/<td[^>]*>(.*?)<\/td>/g),m=>m[1].replace(/<[^>]*>/g,''));
  assert.deepEqual(stages(0),['开放认证不查口令','成功','四次握手✓ 通过','加密','SAE✓ 通过','成功','四次握手完成','加密']);
  assert.deepEqual(stages(1),['开放认证不查口令','成功','四次握手× 失败','未进行','SAE× 失败','未进行','未进行','未进行']);
});
test('BSS names may merge without losing an identity, silence is not a negative provider reply',()=>{
  for(const i of [0,1]){
    const {diagram}=primers.bss.show(i);
    assert.equal((diagram.match(/BSSID …0[12]/g)||[]).length,2);
    assert.equal(diagram.split('hotspot-entries')[1].match(/<b>/g).length,2-i);
  }
  const replies=[0,1,2].map(i=>primers.passpoint.show(i).diagram);
  assert.equal(replies[0].match(/× 不匹配/g).length,2);
  assert.match(replies[1],/回复 home.test.*✓ 匹配.*尝试认证/s);
  assert.match(replies[2],/没有回复/);
  assert.match(replies[2],/未知/);
  assert.doesNotMatch(replies[2],/尝试认证/);
});
test('MAC direction changes the wireless hop independently of the original endpoints',()=>{
  const directions=['手机甲 → 路由器 → 电脑','电脑 → 路由器 → 手机甲','手机甲 → 桥甲 → 桥乙 → 电脑'];
  for(const [i,label] of directions.entries()){
    const {diagram}=primers.macaddr.show(i);
    assert.ok(diagram.includes(label));
    assert.equal(diagram.includes('device-path reverse'),i===1);
    assert.equal(diagram.match(/class="hop-line /g).length,i===2?3:2);
  }
  assert.deepEqual(compareRows('macaddr').map(r=>r.replace(/<[^>]+>/g,'')),
    ['路由器手机甲起点电脑终点–','手机甲终点路由器电脑起点–','桥乙桥甲电脑终点手机甲起点']);
});
test('Mesh schedules serialize on one channel and overlap only different messages on independent links',()=>{
  const slots=compareRows('mesh').map(row=>Array.from(row.matchAll(/class="relay-slot">(.*?)<\/td>/g),m=>m[1].replace(/<[^>]+>/g,'')));
  assert.deepEqual(slots[0],['1','2','3','–','–','–']);
  assert.deepEqual(slots[1],['1–','–1','2–','–2','3–','–3']);
  assert.deepEqual(slots[2],['1–','21','32','–3','––','––']);
  assert.deepEqual(slots[3],slots[2]);
  assert.match(primers.mesh.show(2).diagram,/信道 B/);
  assert.match(primers.mesh.show(3).diagram,/网线/);
});
test('UORA separates eligibility from a successful random block selection',()=>{
  const attempts=[0,1,2].map(i=>primers.uora.show(i));
  assert.deepEqual(attempts.map(s=>s.result),['2 台发成功','0 台发成功','1 台发成功']);
  assert.match(attempts[1].diagram,/乙　2 → 0/);
  assert.match(attempts[2].diagram,/乙　5 → 3/);
  assert.equal(attempts[2].diagram.match(/class="pending"/g).length,3);
  assert.deepEqual(compareRows('uora').map(r=>r.replace(/<[^>]+>/g,'')),['甲乙','甲乙相撞空','甲空']);
});
test('fixed channel columns distinguish a skipped target, an early radar hit and a missed reminder',()=>{
  const cells=id=>compareRows(id).map(row=>row.replace(/<[^>]+>/g,''));
  assert.deepEqual(cells('psc'),['找到–––','先听跳过再听继续听','先听找到––']);
  assert.deepEqual(cells('rnr'),['5 号21 号37 号 ✓','37 号 ✓省 204.8 ms']);
  assert.match(compareRows('rnr')[1],/colspan="2"/);
  assert.deepEqual(cells('dfs'),['通过已连接无雷达留在 52','有雷达未接入–另选','通过已连接有雷达换到 44']);
  assert.deepEqual(cells('csa'),['收到收到去 44跟上','收到漏收去 44跟上','漏收漏收留在 36重找','收到收到去不了重找']);
  assert.match(primers.csa.show(1).result,/44/);
  assert.match(primers.csa.show(2).result,/失联/);
});
test('one roaming comparison tracks BSSID changes alongside the time scale for each unicast reply',()=>{
  const widths=id=>compareRows(id).map(row=>Array.from(row.matchAll(/width:([\d.]+)%/g),m=>Number(m[1])));
  assert.deepEqual(compareRows('roam').map(row=>row.replace(/<[^>]+>/g,'')),['A够强A','A接近A','AB 更好B']);
  const [broadcast,group,individual]=widths('multicast');
  assert.deepEqual(broadcast,[100]);
  assert.deepEqual(group,[100]);
  assert.equal(individual.length,6);
  individual.forEach((n,i)=>assert.ok(Math.abs(n*20-(i%2?50:12000/54))<1e-8));
  assert.match(compareRows('multicast')[2],/省 1183 μs/);
});
test('one UHR deadline separates just the late sample, and each address keeps its identity',()=>{
  const groups=compareRows('uhr').map(row=>Array.from(row.matchAll(/--limit:([\d.]+)%.*?height:([\d.]+)%.*?<\/div>(\d+)/g),
    ([,limit,height,ms])=>{
      assert.ok(Math.abs(height/limit-Number(ms)/20)<1e-8);
      return Number(ms);
    }));
  assert.deepEqual(groups,[Array(10).fill(11),[5,5,5,5,5,5,5,5,5,65]]);
  assert.deepEqual(compareRows('privacy').map(row=>row.replace(/<[^>]+>/g,'')),['AAA','ABA','ABC']);
});
test('R-TWT moves both reservations together while the ordinary download stays fixed',()=>{
  const p=primers.rtwt;
  assert.equal(p.start,1);
  const expected=[
    ['下载下载下载下载语音','下载语音–––','下载干扰语音––'],
    ['下载下载下载下载语音','下载下载语音––','下载下载干扰语音–'],
    ['下载下载下载下载语音','下载下载下载语音–','下载下载下载干扰语音']
  ];
  for(const [i,slots] of expected.entries()){
    const {diagram}=p.show(i);
    assert.match(diagram,/1 毫秒到达，3 毫秒截止/);
    const rows=[...diagram.matchAll(/<tr><th scope="row">([\s\S]*?)<\/tr>/g)].map(match=>match[1]);
    assert.deepEqual(rows.map(row=>row.split('<small>')[0]),['普通竞争','约好时段','外来干扰']);
    assert.deepEqual(rows.map(row=>[...row.matchAll(/<td class="\w+">([^<]+)<\/td>/g)].map(cell=>cell[1]).join('')),slots);
    const spent=[4,i+1,i+2];
    for(const [j,row] of rows.entries()){
      assert.ok(row.includes(spent[j]===1?'不用等':'等 '+(spent[j]-1)+' ms'));
      assert.ok(row.includes(spent[j]+' ms<small>'+(spent[j]<=2?'按时':'迟到')));
    }
  }
});
test('TWT aligns every schedule with one arrival and displays each sleeping, waiting and receiving slot',()=>{
  const p=primers.twt;
  assert.equal(p.start,0);
  const expected=[
    ['醒收醒醒醒醒醒醒','醒等收睡醒睡醒睡','醒等等等收睡睡睡'],
    ['醒醒收醒醒醒醒醒','醒睡收睡醒睡醒睡','醒睡等等收睡睡睡'],
    ['醒醒醒收醒醒醒醒','醒睡醒等收睡醒睡','醒睡睡等收睡睡睡']
  ];
  for(const [i,rows] of expected.entries()){
    const {diagram}=p.show(i);
    assert.ok(diagram.includes('第 '+(i+2)+' 格，消息到达'));
    const actual=[...diagram.matchAll(/<tr>(.*?)<\/tr>/g)].slice(1).map(row=>
      [...row[1].matchAll(/<td [^>]+>(.)<\/td>/g)].map(cell=>cell[1]).join(''));
    assert.deepEqual(actual,rows);
  }
});
test('every arrival has a visible wake slot, including the next cycle',()=>{
  for(let i=0;i<3;i++)for(let a=0;a<8;a++){
    const {period,wait,wake}=api.wakeSchedule(i,a);
    assert.ok(wake>=a+1&&wake<=9);
    assert.equal((wake-1)%period,0);
    assert.equal(wait,wake-a-1);
    assert.ok(wait<period);
  }
  assert.equal(api.wakeSchedule(2,7).wake,9);
});
test('an RNR hint changes the search path and dwell time to the same target',()=>{
  const blind=api.neighborSearch(false),hint=api.neighborSearch(true);
  assert.deepEqual(Array.from(blind.path),[5,21,37]);
  assert.deepEqual(Array.from(hint.path),[37]);
  assert.deepEqual([blind.tu,hint.tu,blind.ms,hint.ms],[300,100,'307.2','102.4']);
  assert.match(primers.rnr.show(0).result,/307.2/);
  assert.match(primers.rnr.show(1).result,/102.4/);
});
test('DFS compares fixed 20 MHz positions without replaying the radar walkthrough',()=>{
  const html=api.dfsLab();
  assert.doesNotMatch(html,/data-choice="radar"|class="steps"|静默检查|迁移/);
  assert.deepEqual(Array.from(api.dfsPlans,p=>[p.primary,p.width,Array.from(p.affected)]),[
    [36,80,[]],[36,160,[52,56,60,64]],[52,80,[52,56,60,64]]
  ]);
  assert.deepEqual(Array.from(html.matchAll(/<tr[^>]*><th scope="row">.*?<\/th>(.*?)<\/tr>/g),
    row=>row[1].replace(/<[^>]+>/g,'')),['用用用用––––','用用用用查查查查','––––查查查查']);
  assert.match(html,/4 \/ 8 格/);
  const beacon=api.beaconView('dfs');
  assert.deepEqual(Array.from(beacon.matchAll(/<td[^>]*>(\d+)<\/td>/g),m=>Number(m[1])),
    [36,36,52,1,1,1,42,42,58,0,50,0]);
});
test('图中读数随条件改变，保留失收位置和业务限制',()=>{
  const chart=(id,i)=>primers[id].show(i).diagram;
  assert.match(chart('ofdm',0),/混入的蓝线 B<\/span><b>0</);
  assert.match(chart('ofdm',1),/混入的蓝线 B<\/span><b>0\.18</);
  assert.match(chart('mu',1),/A \+ B/);
  assert.match(chart('ofdma',1),/106 子载波.*26 子载波.*106 子载波/);
  assert.match(chart('cfo',1),/18°.*36°/);
  assert.match(chart('beam',2),/180°.*叠在一起.*<small>0</);
  assert.match(chart('interleave',1),/0 对双错/);
  assert.match(chart('fourway',0),/M2.*AP 尚未收到.*M3.*还未进行/);
  assert.match(chart('fourway',2),/M3.*手机核对.*M4.*AP 尚未收到/);
  assert.doesNotMatch(chart('fourway',1),/尚未收到|还未进行/);
  assert.match(primers.mlo.show(2).reason,/业务只允许/);
});
test('intro comparisons agree with the selected example and its units',()=>{
  const results=id=>Array.from(primers[id].choices,(_,i)=>primers[id].show(i).result);
  assert.deepEqual(results('ofdma'),['3 轮发给 3 台','1 轮发给 3 台']);
  assert.deepEqual(results('twt'),['每四格醒，多等 2 格','每四格醒，多等 2 格','两种计划都在第 5 格收']);
  assert.deepEqual(results('roam'),['保持 A','暂不切换','从 A 切到 B']);
  assert.deepEqual(results('ftm'),['约 3 米','约 6 米']);
  assert.deepEqual(results('mcs'),['优先用高档','优先用低档']);
  assert.deepEqual(results('phy'),['573.5 Mbps','1201 Mbps','600.5 Mbps','1020.8 Mbps']);
  assert.deepEqual(results('throughput'),['130.9 Mbps','70.1 Mbps']);
  assert.deepEqual(results('blockack'),['补发 1 份','补发 2 份']);
  assert.deepEqual(results('amsdu'),['补发 8 份','补发 1 份']);
  assert.deepEqual(results('ampdu'),results('amsdu'));
  assert.deepEqual(results('uhr'),['10 份按时到','9 份按时到']);
  for(const bits of [6,8,10,12]) assert.equal(results('qam'+2**bits)[1],'每次 '+bits+' 比特');
});
test('every lesson has a default comparison and all neighbors resolve',()=>{
  const keys=topicComparisons.flatMap(([ids])=>ids.split(' ')).filter(Boolean);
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
    assert.equal(hits(query)[0],'#paths/'+path,query);
  }
  for(const [term,id] of Object.entries({'OFDMA':'ofdma','mu mimo':'mu','802.11mc':'ftm','A-MPDU':'ampdu','CSMA/CA':'csma','MCS':'mcs','双频':'dual'})){
    assert.equal(hits(term)[0],'#features/'+id,term);
  }
  assert.equal(hits('XYZ无关问题').length,0);
});

test('六次信标中，单播取件和组播 DTIM 各走自己的时钟',()=>{
  for(const period of [2,3])for(let arrival=1;arrival<=4;arrival++)for(let wake=1;wake<=6;wake++)for(let i=0;i<3;i++){
    const x=api.timTimeline(i,{period,arrival,wake});
    assert.deepEqual([...x.counts],period===3?[2,1,0,2,1,0]:[1,0,1,0,1,0]);
    assert.equal(x.group,i===0?0:x.counts.findIndex((v,j)=>!v&&j+1>=arrival)+1);
    assert.equal(x.unicast,i===1?0:Math.max(arrival,wake));
    assert.equal((primerScene(x).match(/>收</g)||[]).length,i===2?2:1);
  }
});
test('四档 QAM 区分两轴编码、位数、同等偏移和角点越界',()=>{
  const html=(n,i)=>primerScene(primers['qam'+n].show(i));
  assert.match(html(64,0),/I 横轴 001[\s\S]*Q 纵轴 111/);
  assert.match(html(64,1),/I 横轴 101[\s\S]*Q 纵轴 111/);
  assert.match(html(256,1),/6 位增到 8 位/);
  for(const n of [1024,4096]){
    assert.match(html(n,0),/仍在原格/);
    assert.match(html(n,1),/越过分界/);
  }
  assert.match(html(4096,2),/越过分界/);
  assert.notEqual(html(4096,1).match(/ L[0-9.]+ [0-9.]+/)[0],html(4096,2).match(/ L[0-9.]+ [0-9.]+/)[0]);
});
