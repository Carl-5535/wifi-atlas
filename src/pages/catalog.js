// This index describes changes, independently of the timeline's three hotspots.
// The topic ID and its model stay unique across every route.
const generationGuide={
  n:{name:'Wi-Fi 4',standard:'802.11n',summary:'一个终端可同时接收多条空间流。合并相邻信道增加带宽，聚合报文分摊每次发送的固定开销。',
    first:['beam','smps','stbc','mimo','bond','amsdu','ampdu','mcs','nss'],enhanced:['gi','blockack']},
  ac:{name:'Wi-Fi 5',standard:'802.11ac',summary:'5 GHz 支持 80 MHz、可选 160 MHz 和 256-QAM。下行 MU-MIMO 让 AP 同时向多台终端发送数据。',
    first:['wide','qam256','mu','sounding'],enhanced:['beam','mimo','ampdu','mcs','nss']},
  ax:{name:'Wi-Fi 6',standard:'802.11ax',summary:'OFDMA 按频率分配资源。MU-MIMO 增加上行方向，AP 也可以同时接收多台终端的数据。TWT 把约定唤醒的机制带到更多网络。',
    first:['ofdma','qam1024','uora','dcm','bsr','ulpower','trigger','color','obss'],enhanced:['mu','twt','gi','mbssid','mcs']},
  axe:{name:'Wi-Fi 6E',standard:'802.11ax',summary:'沿用 Wi-Fi 6 的物理层，扩展到 6 GHz。先用 PSC 缩小扫描范围，结合低频段 RNR 和目标信道上的发现帧寻找网络。',
    first:['band6','psc','upr'],enhanced:['rnr','fd','mbssid']},
  be:{name:'Wi-Fi 7',standard:'802.11be',summary:'多链路操作把多条链路纳入同一次连接。320 MHz 扩展带宽，4096-QAM 提高每个符号的比特数，Multi-RU 允许一个用户使用多个资源单元。',
    first:['mlo','bw320','qam4096','mru','rtwt','ehtdup','emlsr','tidmap'],enhanced:['ofdma','mcs','ampdu']},
  bn:{name:'Wi-Fi 8',standard:'P802.11bn',summary:'研究重点是减少丢包和偶发长延迟。多 AP 协同示例用简化时隙解释思路，具体行为须以正式标准为准。',
    first:['uhr','mapc'],enhanced:[],draft:true}
};
const sharedMechanisms=['bss','roam','csma','rts','phy','throughput','ofdm','siso','qam64','acs','dfs','csa','band5','dual','rsn','wpa2','legacy','compat','dsss','cck',
  'budget','pathloss','overlap','interference','fairness','mesh','tsf','retry','macaddr','multicast',
  'preamble','equalizer','fec','evm','fading','csi','cca','fcs','reorder','qosmap','hwmp','cfo','interleave','direct','aware','neighbor','btm','ft','pmksa','edca','txop','tim','pspoll','uapsd','autorate','addba','dot1x','fourway'];
// Companion amendments and security profiles are not inventions of a PHY generation.
const companionTopics={n:['pmf'],ac:['ftm','passpoint','fils','gcr'],ax:['wpa3','dpp','puncture','owe','wur'],axe:['afc'],be:['privacy','sensing','ranging']};
const generationKeys=Object.keys(generationGuide);
const generationRefs={
  n:['IEEE 802.11n-2009','https://standards.ieee.org/ieee/802.11n/3952/'],
  ac:['IEEE 802.11ac-2013','https://standards.ieee.org/ieee/802.11/4473/'],
  ax:['IEEE 802.11ax-2021','https://standards.ieee.org/ieee/802.11ax/7180/'],
  axe:['Wi-Fi Alliance · 6E 认证公告',sources[4][2]],
  be:['IEEE 802.11be-2024','https://standards.ieee.org/ieee/802.11be/7516/']
};
const scenarioIds=['packets','airtime','users','discovery','roam','sleep','dense','slow','signal','security','links','latency',
  'coverage','overlapping','relay','errors','wave','join','missing6','offline','full','oneband','narrow','late','cast','antennas'];
const scenarioIcons={packets:'ampdu',airtime:'clock',users:'users',discovery:'search',roam:'roam',sleep:'twt',
  dense:'mapc',slow:'downlink',signal:'pulse',security:'shield',links:'mlo',latency:'uhr',
  coverage:'budget',overlapping:'overlap',relay:'mesh',errors:'fec',wave:'csi',join:'passpoint',
  missing6:'psc',offline:'bss',full:'cca',oneband:'emlsr',narrow:'puncture',late:'tim',cast:'direct',antennas:'mimo'};
const catalogTitle=key=>generationGuide[key]?.name||'技术图谱';
const draftSource=`<a href="https://www.ieee802.org/11/email/stds-802-11-tgbn/msg06422.html" target="_blank" rel="noopener noreferrer">IEEE TGbn · D2.2 发布通知 ${icon('external',13)}</a>`;
const draftNotice=`${draftSource} · 2026-12-26 核对。版本信息仅用于说明制定进度。`;
function generationGroups(key) {
  const g=generationGuide[key],earlier=[];
  for (const id of generationKeys) {
    if (id===key) break;
    earlier.push(...generationGuide[id].first,...generationGuide[id].enhanced);
  }
  const seen=new Set();
  const rows=[[g.draft?'草案研究方向':'首次引入',g.first],['本代增强',g.enhanced],['继续沿用',earlier],
    ['通用',sharedMechanisms.concat(generationKeys.slice(0,generationKeys.indexOf(key)+1).flatMap(k=>companionTopics[k]||[]))]];
  return rows.map(([label,ids])=>[label,ids.filter(id=>!seen.has(id)&&seen.add(id))]).filter(([,ids])=>ids.length);
}
function readCatalog(hash) {
  const [,route,key,...flags]=hash.split('/');
  const gen=route==='gen'&&Object.hasOwn(generationGuide,key)?key:'';
  const section=route==='group'?syllabus.find(t=>t[0]===key):null;
  const path=route==='path'?Math.max(0,scenarioIds.indexOf(key)):0;
  const filters=route==='all'?[key,...flags]:flags;
  return {gen,section,path,explicit:route==='path'&&scenarioIds.includes(key),beacon:filters.includes('beacon'),compact:filters.includes('compact')};
}
function catalogHash({gen,section,path,explicit,beacon,compact}) {
  const base=gen?'gen/'+gen:section?'group/'+section[0]:path||explicit?'path/'+scenarioIds[path]:beacon||compact?'all':'';
  return ['#features',base,beacon?'beacon':'',compact?'compact':''].filter(Boolean).join('/');
}
function catalogIds(state) {
  return state.gen?generationGroups(state.gen).flatMap(([,ids])=>ids):state.section?.[4]||courseOrder;
}
function catalogHeader(state) {
  const {gen,section,path,beacon,compact}=state,g=generationGuide[gen];
  const ids=catalogIds(state),count=ids.filter(id=>beaconTopics.has(id)).length;
  const links=[['','按主题'],...generationKeys.map(k=>[k,generationGuide[k].name])];
  const nav=section?'':`<nav class="gen-select" aria-label="按代际查找">${links.map(([id,title])=>
    `<a href="${catalogHash({...state,gen:id,path:0,explicit:false})}" ${id===gen?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`;
  const intro=g?`<section class="gen-intro"><h2>${g.name} · ${g.standard}${g.draft?' · 草案':''}</h2>
    <p>${g.summary}</p><small>${g.draft?draftNotice:`按相邻代际比较。设备是否支持各项功能需单独核对。 <a target="_blank" rel="noopener noreferrer" href="${generationRefs[gen][1]}">${generationRefs[gen][0]} ${icon('external',13)}</a>`}</small>${gen==='bn'?'<a class="story-more" href="#stories/research/0">查看 Wi-Fi 8 草案储备 →</a>':''}</section>`:section?'':`<details class="path-quick" ${state.explicit?'open':''}><summary>按场景找技术 · ${studyPaths.length} 条路径</summary><section class="lead-course">
    <a class="story-more" href="#paths">按实际问题查找 · 全部场景路径 →</a>
    <div class="path-select" role="group" aria-label="选择使用场景">${studyPaths.map(([title],i)=>`<button data-path="${i}" aria-pressed="${i===path}">${icon(scenarioIcons[scenarioIds[i]],17)}${title}</button>`).join('')}</div>
    <div class="path-content" aria-live="polite">${pathContent(path)}</div>
    <div class="lead-art" aria-hidden="true"><span class="device sprite-6" style="--x:0%;--y:100%"></span>${icon('waves',105)}</div>
  </section></details>`;
  return nav+intro+`<div class="library-controls"><div class="explore-picks" role="group" aria-label="筛选演示">
    <button data-library="all" aria-pressed="${!beacon}">全部 ${ids.length}</button>
    ${count&&count<ids.length||beacon?`<button data-library="beacon" aria-pressed="${beacon}">Beacon 对照 ${count}</button>`:''}
    </div><button data-explore="list" aria-pressed="${compact}">${icon('layers',16)}紧凑列表</button></div>`;
}
function generationCards(key) {
  return generationGroups(key).map(([label,ids])=>`<section class="topic-group">
    <header><h2>${label}</h2></header><div class="topic-grid">${ids.map(id=>lessonCard(id,key)).join('')}</div>
  </section>`).join('');
}
function generationCaption(id,gen) {
  if (id==='mu'&&gen) return gen==='ac'?'下行 MU-MIMO · AP 同时发送':'上下行 MU-MIMO · 多终端并发';
  if (gen==='n'&&id==='bond') return '40 MHz · 绑定两个 20 MHz 信道';
  if (gen==='ac'&&id==='wide') return '80 / 160 MHz 信道';
  if (gen==='n'&&id==='mimo') return '单用户 MIMO';
  return features[id][1];
}
function filterCatalog(state) {
  const el=app.querySelector('.catalog');
  if (!el) return;
  el.dataset.origin=state.gen||state.section||state.path||state.explicit||state.beacon||state.compact?catalogHash(state):'';
  for (const group of el.querySelectorAll('.topic-group')) {
    for(const card of group.querySelectorAll('.topic-card')) {
      card.hidden=state.beacon&&!beaconTopics.has(card.hash.split('/')[1]);
    }
    group.hidden=!group.querySelector('.topic-card:not([hidden])');
  }
  el.querySelector('.no-results').hidden=!!el.querySelector('.topic-card:not([hidden])');
  el.classList.toggle('compact',state.compact);
}
function saveCatalog(change) {
  const state={...readCatalog(location.hash),...change};
  history.replaceState(null,'',catalogHash(state));
  filterCatalog(state);
  app.querySelectorAll('.gen-select a').forEach((a,i)=>a.href=catalogHash({...state,gen:generationKeys[i-1]||'',path:0,explicit:false}));
}
// A canonical lesson link stays shareable. Its breadcrumb remembers the list
// used to enter it without appending a filter to the lesson's numeric arguments.
let catalogOrigin='',currentPath=-1,nextLesson=null;
// Keep the entry context on the history entry, never in a numeric lab argument.
// A regular topic card below a selected path is still a catalog link.
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="#features/"]');
  if (!a||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||a.hash===location.hash) return;
  const id=a.hash.split('/')[1];
  if (!Object.hasOwn(chapters,id)) return;
  const catalog=a.closest('.catalog');
  const fromPath=!!a.closest('.path-links');
  const path=fromPath?a.closest('.path-page')?scenarioIds.indexOf(location.hash.split('/')[1]):readCatalog(location.hash).path:a.closest('.lesson,.brief-compare')?currentPath:-1;
  const origin=a.closest('.story-page')?location.hash:catalog?catalog.dataset.origin:a.closest('.lesson,.brief-compare')?catalogOrigin:'';
  nextLesson={hash:a.hash,origin:fromPath&&!origin?'#features/path/'+scenarioIds[path]:origin,
    path:studyPaths[path]?.[3].includes(id)?path:-1};
});
function enterLesson(id) {
  const pending=nextLesson;
  nextLesson=null;
  const clicked=pending?.hash===location.hash;
  const context=clicked?pending:history.state?.guide;
  catalogOrigin=context?.origin||'';
  currentPath=studyPaths[context?.path]?.[3].includes(id)?context.path:-1;
  if (clicked) history.replaceState({...history.state,guide:context},'');
}
function catalogReturn() {
  if (!catalogOrigin) return '<a href="#features">技术图谱</a>';
  if (catalogOrigin.startsWith('#stories/')) return storyReturn(catalogOrigin);
  if (catalogOrigin.startsWith('#paths/')&&studyPaths[currentPath]) return `<a href="#paths/${scenarioIds[currentPath]}">${icon('left',13)} ${studyPaths[currentPath][0]}</a>`;
  const {gen,section,path,beacon}=readCatalog(catalogOrigin);
  const title=gen?catalogTitle(gen):section?.[1]||(currentPath>=0?studyPaths[path][0]:'技术图谱');
  return `<a href="${catalogOrigin}">${icon('left',13)} ${title}${beacon?' · Beacon':''}</a>`;
}
function searchRoutes() {
  return [
    ...generationKeys.map(key=>['代际目录',generationGuide[key].name+' 技术',generationGuide[key].standard,`href="#features/gen/${key}" data-dismiss`,'按代际查找']),
    ...studyPaths.map(([name,question],i)=>['场景路径',name,question,`href="#paths/${scenarioIds[i]}" data-dismiss`,''])
  ];
}
