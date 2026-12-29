// Common questions lead to an existing path and a few concrete mechanisms.
// These patterns suggest reading, not a diagnosis of a network.
const everydayQuestions=[
  ['missing6',/6g.*(搜不到|看不到|找不到)|(搜不到|看不到|找不到).*6g/],
  ['offline',/上不了网|上不去网|无互联网|没网|无法上网|不能上网|无网|没.*网络.*连接|连.*没有网络/],
  ['full',/满格.*慢|慢.*满格/],
  ['oneband',/(wifi7|多链路|mlo).*(只连|只用|只有|没有|没用|一条|单链|没同时)/],
  ['narrow',/320.*(只|部分|缩|没|窄|降)/],
  ['late',/(消息|通知|待机).*(慢|延迟|迟到|晚到)/],
  ['cast',/投屏|无线显示/],
  ['antennas',/天线.*(翻倍|速度|增加|增多|没|多)|加.*天线/],
  ['coverage',/双向覆盖|能连上.*不能传|上传慢|隔墙.*上行|发不出去|看得见.*连不上|看得到.*连不上|能搜到.*连不上|隔墙.*连不上|穿墙衰减|发射功率|手机回不去|上行弱|几堵墙/],
  ['overlapping',/邻频|信道重叠|邻居.*干扰|信道.*互相|1[,，、]?6[,，、]?11/],
  ['relay',/中继|加了.*节点|回程|转发.*慢|组网.*慢|mesh.*慢|慢设备|拖累|拖慢/],
  ['errors',/发了两次|传错|纠错|信号偏|认错|传输出错/],
  ['wave',/感知|有人经过|人走过|反射|还原信号|信号变形|解调|回波/],
  ['join',/智能灯|自动入网|自动连|入网配置|配网|扫码|二维码|无屏|没有键盘|地址变|私有地址|公共热点.*自动/],
  ['signal',/穿墙|隔.{0,3}墙|信号.{0,3}(?:差|弱|不好|不稳|变低)|距离远|离.{0,3}远|隔壁房间|信号格/],
  ['roam',/漫游|走动|换房间|切换.{0,4}(?:断|卡)|走廊|断音|掉线|断流|断连|掉线重连|总是断|老是断|经常断|断断续续/],
  ['slow',/(?:wifi|无线网|上网|网络|家里网)(?:有点|非常|太|很|特别|好)?慢|网速|下载.{0,4}(?:慢|速度|不快)|跑不满|满格|速度.{0,3}慢|带宽.{0,4}(?:不足|跑不满)|测速|上网慢|传得慢/],
  ['latency',/卡顿|延迟|时延|卡住|卡死|游戏卡|视频.{0,3}卡|抖动|很卡|一直卡|缓冲|ping.{0,2}高|打游戏|丢包率/],
  ['sleep',/省电|耗电|费电|待机|电池|续航|休眠|唤醒|掉电/],
  ['security',/密码|口令|加密|认证失败|公共热点|身份验证|企业网|连不上|连接不上|连接失败|无法连接/],
  ['discovery',/搜不到|找不到|看不到|搜不出|扫不到|找网络|无线名称|连上网|怎么连|隐藏网络|网络名/],
  ['dense',/邻居|拥挤|拥堵|同频|干扰|选频|选信道|信道选择|人太多|路由器多/],
  ['users',/多设备|设备.{0,3}多|多人|多用户|同时上网|一起上网|多台|多部|同时下载|抢带宽/],
  ['airtime',/抢网|抢信道|排队|优先级|语音优先|谁先发|冲突|碰撞|退避/],
  ['packets',/丢包|补发|重传|重发|打包|聚合|确认丢失/],
  ['links',/双频|多链路|多频|两个频段|同时收发|双路|双连接/]
];
function searchText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s.‑—–_/?？！，、。-]/g,'');
}
function searchIndex() {
  const caseFor=id=>caseIndex[typeof studyKeys==='undefined'?id:studyKeys[id]];
  const aliases={edca:['WMM','EDCAF'],fourway:['EAPOL','EAPOL-Key'],ft:['FTIE','MDIE'],dot1x:['EAP'],obss:['Non-SRG']};
  return [
    ...timeline.map(g=>['演进历程',g.name,g.year+' · IEEE '+g.standard,`href="#timeline/${g.id}" data-dismiss`,g.title+' '+(g.id==='ab'?'802.11b':'')]),
    ...courseOrder.map(id=>[features[id][2],features[id][0],features[id][1]+(caseFor(id)?' · '+caseFor(id)[1]:''),`href="#features/${id}" data-dismiss`,
      [id,protocolTopics[id]?.[5],caseFor(id)?.[2],trailKeywords[id],observationNotes[id][0],beaconTopics.has(id)?'Beacon 信标':'',primers[id].question,primers[id].intro].join(' '),[id,features[id][1],extraLessons[id]?.term,...(aliases[id]||[])].filter(Boolean)]),
    ...searchRoutes(),
    ['新手入门','六步学 Wi-Fi','从认识网络到改善体验，按顺序看单项技术和完整流程','href="#features/start/1" data-dismiss','零基础 入门指南 新手入门 初学者 学习顺序 从哪里开始',['新手入门','怎么学 Wi-Fi','Wi-Fi 入门','新手','入门','初学者','学习顺序']],
    ['场景路径','场景路径','按实际问题查找技术和专题','href="#paths" data-dismiss','使用场景',['场景路径']],
    ...(typeof storySearch==='function'?storySearch():[]),
    ...branches.map(b=>['应用分支',b.name,b.rows?.map(r=>r[0]).join(' · ')||b.headline,`href="#branches/${b.id}" data-dismiss`,b.rows?.flat().join(' ')||''])
  ];
}
// Direct questions can name a flow, a symptom, or a specific branch.
const searchIntents=[
  [/(老|旧|慢速)设备.*(慢|影响|占)|拖慢.*网络/,'#stories/legacyair','users',2],
  [/选.*频段|频段.*(选|好)|24g.*5g.*6g/,'#stories/bands','signal',2],
  [/快速(初始)?接入|发现.*认证|fils.*(区别|接入)/,'#stories/quickjoin','missing6',1],
  [/调制.*演进|1mbps.*54mbps|扩频.*多载波/,'#stories/evolution','slow',1],
  [/4096.*(信号|要求|误差|偏差)|星座.*(越界|间距)/,'#stories/denseqam','errors',0],
  [/没(有)?路由器|直连.*服务|direct.*aware/,'#stories/nearby','join',2],
  [/6g.*(发现|怎么连|如何连|如何接入|怎样连)|(连接|连上|接入|发现).*6g/,'#stories/find6','missing6',0],
  [/(80211)?k(?:80211)?v(?:80211)?r|快速漫游/,'#stories/roam','roam',2],
  [/企业.*(登录|认证|账号|连不上)/,'#stories/security','security',1],
  [/公共热点.*(加密|安全)/,'','security',2],
  [/直接连接|设备互相发现/,'','join',2],
  [/定位|测距不准/,'#stories/locate','wave',2],
  [/(同时|多台|多部|很多|多人|多用户).*(下载|接收|收到|下行)|下行ofdma/,'#stories/downlink','users',0],
  [/(同时|多台|多人|多用户).*(上传|上行)|上行ofdma/,'#stories/upload','users',1],
  [/语音.*(优先|先发|抢|下载)/,'#stories/voice','airtime',0],
  [/(连接不上|连不上|无法连接|认证失败|连接失败)/,'','security',0],
  [/(怎么|如何|怎样).*(连接|连上|接入)|连接流程|手机连接wifi/,'#stories/connect','discovery',0],
  [/(选|换|切换)信道/,'#stories/channel','narrow',2],
  [/省电机制|如何省电|怎么省电/,'#stories/sleep','sleep',0],
  [/速率.*(计算|怎么算)/,'#stories/rate','slow',1],
];
// Match names at their actual positions. In "OFDM 与 OFDMA" the longer
// second name must not suppress the separate first occurrence of OFDM.
const comparisonQuestion=/区别|对比|比较|vs|差异|不同|差别|怎么选/;
function comparisonTopics(term){
  if(!comparisonQuestion.test(term))return [];
  const aliases={fd:['FILS','FD'],wpa2:['WPA2'],wpa3:['WPA3'],overlap:['2.4G'],band5:['5G'],band6:['6G'],
    cca:['CCA','NAV'],tim:['TIM','DTIM'],bsr:['BSR','BSRP'],trigger:['Trigger'],phy:['PHY 速率','连接速率'],throughput:['吞吐量'],
    neighbor:['11k'],btm:['11v'],ft:['11r'],beam:['波束成形'],mru:['Multi RU'],retry:['普通确认'],blockack:['块确认']};
  const words=courseOrder.flatMap(id=>[features[id][0],...(aliases[id]||[])].map(name=>[searchText(name),id]))
    .sort(([a],[b])=>b.length-a.length);
  const ids=new Set();
  for(let i=0;i<term.length;){
    const hit=words.find(([word])=>term.startsWith(word,i));
    if(!hit){i++;continue}
    ids.add(hit[1]);
    i+=hit[0].length;
  }
  return Array.from(ids);
}
function comparisonMatch(term,hits=comparisonTopics(term)){
  if(!comparisonQuestion.test(term))return;
  const generations=Array.from(term.matchAll(/(?:wifi)?([4567]e?|8)(?![g0-9])/g),m=>m[1]);
  if(term.includes('wifi')&&generations.length===2&&hits.length<2){
    const ids=generations.map(g=>generationKeys.find(key=>searchText(generationGuide[key].name)==='wifi'+g));
    if(ids.every(Boolean)&&ids[0]!==ids[1])return ['代际对比',ids.map(k=>generationGuide[k].name).join(' 与 '),'对照规格和技术变化','href="#compare/'+ids.join(',')+'" data-dismiss'];
  }
  const directions=term.includes('上行')&&term.includes('下行')&&term.includes('ofdma');
  if(directions)hits=['ofdma','trigger'];
  if(hits.length<2)return;
  const candidates=topicComparisons.filter(([, ,rows])=>hits.every(id=>rows.some(([key])=>key===id)));
  // Prefer the closest comparison. Discovery vs UPR needs the scan sequence.
  const group=hits.includes('fd')&&hits.includes('upr')&&!hits.includes('fils')?
    candidates.find(([, ,rows])=>rows.some(([key])=>key==='psc')):candidates.sort((a,b)=>a[2].length-b[2].length)[0];
  const name=directions?'上行与下行 OFDMA':hits.map(id=>features[id][0]).join(' 与 ');
  if(group)return ['概念对照',name,group[1],'data-search-compare="'+hits[0]+'" data-group="'+topicComparisons.indexOf(group)+'"'];
}
function searchMatches(index,query) {
  const term=searchText(query);
  if (!term) return index;
  const suggestions=new Set(),routes=new Map();
  const compared=comparisonTopics(term);
  if(compared.length>1)for(const id of compared)suggestions.add('#features/'+id);
  const branchMatch=scenarioIds.map(key=>[key,scenarios[key].branches.findIndex(b=>searchText(b.label)===term)]).find(([,n])=>n!==-1);
  function recommend(key,n=0){
    const branch=scenarios[key].branches[n],url='#paths/'+key;
    if(!routes.has(url))routes.set(url,scenarioHash(key,n));
    suggestions.add(url);
    branchStories(branch).forEach(key=>suggestions.add('#stories/'+key.split('/')[0]));
    routeTopics(branch).forEach(id=>suggestions.add('#features/'+id));
  }
  const focused=/搜不到|找不到|看不到|隔墙|看得见|能搜到|看得到|配网|上不了网|上不去网|没网|不能上网|无法上网|无网/;
  if(branchMatch)recommend(...branchMatch);
  else if(!focused.test(term)){
    const intent=searchIntents.find(([pattern])=>pattern.test(term));
    if(intent){
      const [,story,path,n]=intent;
      if(story)suggestions.add(story);
      recommend(path,n);
    }
  }
  const gen=generationKeys.find(key=>term.startsWith(searchText(generationGuide[key].name))&&/技术|特性|新增|能力/.test(term)&&
    !term.startsWith(searchText(generationGuide[key].name)+'e'));
  if(gen)suggestions.add('#features/gen/'+gen);
  for(const [key,pattern] of everydayQuestions)if(pattern.test(term))recommend(key);
  const ranked=Array.from(suggestions);
  const matches=index.map(row=>{
    const [group,name,caption,attr,keywords,exact=[]]=row;
    const href=attr.split('"')[1],rank=ranked.indexOf(href),title=searchText(name);
    const score=title===term?1000:exact.some(x=>searchText(x)===term)?980:searchText(caption.split(' · ')[0])===term?950:rank>=0?900-rank:title.includes(term)?700:
      searchText(caption).includes(term)?600:searchText(group).includes(term)?500:searchText(keywords).includes(term)?400:0;
    if(routes.has(href)&&routes.get(href)!==href){
      row=row.slice();
      row[3]=attr.replace(href,routes.get(href));
      const [,key,n]=routes.get(href).split('/');
      row[2]=scenarios[key].branches[n].label+' · '+caption;
    }
    return {row,score};
  }).filter(hit=>hit.score).sort((a,b)=>b.score-a.score).map(hit=>hit.row);
  const compare=comparisonMatch(term,compared);
  if(compare)matches.unshift(compare);
  return matches;
}
function groupedResults(matches){
  const groups=new Map();
  for(const row of matches){
    const attr=row[3];
    const name=attr.includes('#features/start/')?row[0]:attr.includes('#features/gen/')?'代际目录':attr.includes('#features/')?'单项技术':row[0];
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(row);
  }
  return Array.from(groups,([name,rows])=>({name,rows}));
}
