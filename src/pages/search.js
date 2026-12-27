// Common questions lead to an existing path and a few concrete mechanisms.
// These patterns suggest reading, not a diagnosis of a network.
const everydayQuestions=[
  ['signal',/穿墙|隔.{0,3}墙|信号.{0,3}(?:差|弱|不好|不稳|变低)|距离远|离.{0,3}远|隔壁房间|信号格/,['mcs','nss','phy']],
  ['roam',/漫游|走动|换房间|切换.{0,4}(?:断|卡)|走廊|断音|掉线|断流|断连|掉线重连|总是断/,['roam','bss']],
  ['slow',/网速|下载.{0,4}(?:慢|速度|不快)|跑不满|满格|速度.{0,3}慢|带宽.{0,4}(?:不足|跑不满)|测速|上网慢|传得慢/,['throughput','phy','ampdu']],
  ['latency',/卡顿|延迟|时延|卡住|卡死|游戏卡|视频.{0,3}卡|抖动|ping高|打游戏|丢包率/,['uhr','csma']],
  ['sleep',/省电|耗电|费电|待机|电池|续航|休眠|唤醒|掉电/,['twt']],
  ['security',/密码|口令|加密|认证失败|公共热点|身份验证|企业网|连不上|连接失败|无法连接/,['rsn','wpa2','wpa3','pmf','bss']],
  ['discovery',/搜不到|找不到|看不到|搜不出|扫不到|找网络|无线名称|连上网|怎么连|隐藏网络|网络名/,['bss','psc','rnr','fd','upr']],
  ['dense',/邻居|拥挤|拥堵|同频|干扰|选频|选信道|信道选择|人太多|路由器多/,['acs','csma','rts']],
  ['users',/多设备|设备.{0,3}多|多人|多用户|同时上网|一起上网|多台|同时下载|抢带宽/,['ofdma','mu','mru']],
  ['airtime',/抢网|抢信道|排队|优先级|语音优先|谁先发|冲突|碰撞|退避/,['csma','rts']],
  ['packets',/丢包|补发|重传|重发|打包|聚合|确认丢失/,['amsdu','ampdu','blockack']],
  ['links',/双频|多链路|多频|两个频段|同时收发|双路|双连接/,['mlo','dual']]
];
function searchText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s.‑—–_/?？！，、。-]/g,'');
}
function searchIndex() {
  return [
    ...timeline.map(g=>['演进历程',g.name,g.year+' · IEEE '+g.standard,`href="#timeline/${g.id}" data-dismiss`,g.title+' '+(g.id==='ab'?'802.11b':'')]),
    ...courseOrder.map(id=>[features[id][2],features[id][0],features[id][1]+(caseIndex[id]?' · '+caseIndex[id][1]:''),`href="#features/${id}" data-dismiss`,
      [id,protocolTopics[id]?.[5],caseIndex[id]?.[2],trailKeywords[id],observationNotes[id][0],beaconTopics.has(id)?'Beacon 信标':'',primers[id].question,primers[id].intro].join(' ')]),
    ...searchRoutes(),
    ...branches.map(b=>['应用分支',b.name,b.rows?.map(r=>r[0]).join(' · ')||b.headline,`href="#branches/${b.id}" data-dismiss`,b.rows?.flat().join(' ')||''])
  ];
}
function searchMatches(index,query) {
  const term=searchText(query);
  if (!term) return index;
  const suggestions=new Set();
  for (const [path,re,ids] of everydayQuestions) {
    if(!re.test(term)) continue;
    suggestions.add('#features/path/'+path);
    ids.forEach(id=>suggestions.add('#features/'+id));
  }
  const ranked=Array.from(suggestions);
  return index.map(row=>{
    const [group,name,caption,attr,keywords]=row;
    const rank=ranked.indexOf(attr.split('"')[1]);
    const title=searchText(name);
    const score=title===term?1000:searchText(caption.split(' · ')[0])===term?950:rank>=0?900-rank:title.includes(term)?700:
      searchText(caption).includes(term)?600:searchText(group).includes(term)?500:searchText(keywords).includes(term)?400:0;
    return {row,score};
  }).filter(hit=>hit.score).sort((a,b)=>b.score-a.score).map(hit=>hit.row);
}
