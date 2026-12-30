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
// Stages curate existing lessons. A caption describes what to look for in each one.
const starterStages=[
  {title:'认识网络',question:'同名的 Wi-Fi，怎么分清是哪台路由器发的？',
    topics:[['bss','分清网名和接入点'],['tsf','听路由器报出身份'],['band5','认识频段'],['overlap','看信道怎么排']],
    stories:['bands']},
  {title:'建立连接',question:'从扫描到连上 Wi-Fi，手机在哪一步验证口令？',
    topics:[['rsn','先看安全要求'],['wpa2','关联后验证口令'],['wpa3','关联前验证口令'],['fourway','确认本次连接的密钥']],
    stories:['connect']},
  {title:'发送数据',question:'手机什么时候可以发？没等到确认怎么办？',
    topics:[['cca','听信道忙不忙'],['csma','随机等一会儿再发'],['retry','等确认，超时再试']],
    stories:['send']},
  {title:'提高速率',question:'同样一秒钟，怎样把更多信息送过去？',
    topics:[['ofdm','让多个频率一起传'],['qam64','一个点带几位'],['mcs','选调制和编码档位'],['nss','数并行的数据流'],['bond','增加信道带宽']],
    stories:['rate']},
  {title:'多用户传输',question:'几台手机一起收发时，路由器怎么分配资源？',
    topics:[['ofdma','分开频率'],['mu','利用空间差异'],['trigger','通知谁在何时上传']],
    stories:['upload','downlink']},
  {title:'改善体验',question:'走动、待机或邻居网络很忙时，哪些机制能帮上忙？',
    topics:[['roam','走动时换接入点'],['twt','约好时间再醒来'],['mlo','让数据换条链路'],['obss','能否和邻居同时发']],
    stories:['reuse','roam','sleep','links']}
];
function starterStep(hash){
  const [page,route,n]=hash.split('/');
  return page==='#features'&&route==='start'&&/^[1-9]\d?$/.test(n)&&Number(n)<=starterStages.length?Number(n):0;
}
function starterBody(step){
  const stage=starterStages[step-1];
  if(!stage)return '';
  const lessons=stage.topics.map(([id,caption],i)=>`<li><a href="#features/${id}">
    <strong><small>${i+1}</small>${features[id][0]}</strong><span>${caption}</span></a></li>`).join('');
  const stories=stage.stories.map(key=>`<a class="primary-story" href="#stories/${key}">${storyDefs.find(d=>d.id===key).title}${icon('right',15)}</a>`).join('');
  return `<h3>${stage.question}</h3><ol>${lessons}</ol>
    <div class="starter-stories"><b>${icon('layers',16)}看专题</b>${stories}</div>`;
}
function starterGuide(step){
  return `<section class="starter" aria-labelledby="starter-title">
    <div class="starter-heading"><h2 id="starter-title">${icon('book',19)}新手入门</h2><span>按顺序学，或选一个感兴趣的阶段</span></div>
    <div class="starter-steps">${starterStages.map(({title},i)=>`<button data-stage="${i+1}" aria-expanded="${step===i+1}" aria-controls="starter-content"><small>${pad(i+1)}</small>${title}</button>`).join('')}</div>
    <div id="starter-content" aria-live="polite"${step?'':' hidden'}>${starterBody(step)}</div>
  </section>`;
}
function selectStage(button){
  const guide=button.closest('.starter'),body=guide.querySelector('#starter-content');
  const step=button.getAttribute('aria-expanded')==='true'?0:Number(button.dataset.stage);
  for(const b of guide.querySelectorAll('[data-stage]'))b.setAttribute('aria-expanded',step&&b===button?'true':'false');
  body.hidden=!step;
  body.innerHTML=starterBody(step);
  saveCatalog({step});
}
function starterLesson(id){
  const step=starterStep(catalogOrigin),stage=starterStages[step-1];
  const index=stage?.topics.findIndex(([key])=>key===id)??-1;
  return index<0?null:{step,stage,index};
}
function starterNavigation({step,stage,index}){
  const link=dir=>{
    const target=stage.topics[index+dir];
    if(!target){
      if(dir<0)return `<a href="${catalogOrigin}">${icon('left',16)}返回本阶段</a>`;
      const key=stage.stories[0];
      return `<a class="primary-story" href="#stories/${key}"><span><small>接着看专题</small>${storyDefs.find(d=>d.id===key).title}</span>${icon('right',17)}</a>`;
    }
    const [id,caption]=target;
    return `<a href="#features/${id}">${dir<0?icon('left',17):''}<span><small>${dir<0?'上一项':'下一项'} · ${caption}</small>${features[id][0]}</span>${dir>0?icon('right',17):''}</a>`;
  };
  return `<footer class="lesson-nav starter-nav" aria-label="入门阶段 ${pad(step)}">${link(-1)}${link(1)}</footer>`;
}
// The URL owns explicit filters. Only the plain directory uses a saved layout.
const shelfKey='wifi-atlas.reading.v1';
function readShelf(){
  try{
    const data=JSON.parse(localStorage.getItem(shelfKey));
    const ids=list=>Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&courseOrder.includes(id)))]:[];
    return {recent:ids(data.recent).slice(0,6),stars:ids(data.stars),compact:data.compact===true};
  }catch{return {recent:[],stars:[],compact:false}}
}
const shelf=readShelf();
function saveShelf(){
  try{localStorage.setItem(shelfKey,JSON.stringify(shelf))}catch{/* Private browsing can still use the current tab. */}
}
function rememberLesson(id){
  if(shelf.recent[0]===id)return;
  shelf.recent=[id,...shelf.recent.filter(key=>key!==id)].slice(0,6);
  saveShelf();
}
function shelfView(){
  const links=ids=>ids.map(id=>'<a href="#features/'+id+'">'+features[id][0]+'</a>').join('');
  if(!shelf.recent.length&&!shelf.stars.length)return '';
  return `<details class="reading-shelf"><summary>最近阅读 · ${shelf.recent.length}　收藏 · ${shelf.stars.length}</summary>
    <div><b>继续阅读</b>${links(shelf.recent)}</div>
    <div><b>已收藏</b>${links(shelf.stars)||'点技术页上方的星标收藏'}</div></details>`;
}
function starButton(id){
  const saved=shelf.stars.includes(id);
  return '<button class="star-lesson" data-star="'+id+'" aria-label="收藏当前技术" aria-pressed="'+saved+'">'+(saved?'★':'☆')+'</button>';
}
function setGroup(group,open){
  group.querySelector('.topic-grid').hidden=!open;
  const button=group.querySelector('[data-fold-group]');
  button.setAttribute('aria-expanded',open);
  button.textContent=open?'收起':'展开';
}
function refreshJump(el){
  const bar=el.querySelector('.catalog-jump');
  if(!bar)return;
  const groups=[...el.querySelectorAll('.topic-group:not([hidden])')];
  bar.hidden=!groups.length;
  const select=bar.querySelector('select');
  select.innerHTML=groups.map((group,i)=>'<option value="'+i+'">'+group.querySelector('h2').textContent+'</option>').join('');
  bar.groups=groups;
  for(const group of groups){
    if(group.querySelector('[data-fold-group]'))continue;
    group.querySelector('header').insertAdjacentHTML('beforeend','<button data-fold-group aria-expanded="true">收起</button>');
  }
  select.onchange=()=>{
    const group=groups[select.selectedIndex];
    setGroup(group,true);
    group.scrollIntoView({block:'start'});
    updateFolds(bar);
  };
  updateFolds(bar);
}
function updateFolds(bar){
  bar.querySelector('button').textContent=bar.groups.some(g=>!g.querySelector('.topic-grid').hidden)?'全部收起':'全部展开';
}
document.addEventListener('scroll',()=>{
  const bar=document.querySelector('.catalog-jump:not([hidden])');
  if(!bar?.groups?.length)return;
  const select=bar.querySelector('select');
  const current=bar.groups.findIndex(g=>g.getBoundingClientRect().bottom>bar.offsetHeight+12);
  select.selectedIndex=current<0?bar.groups.length-1:current;
},{passive:true});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-star],[data-fold-group],[data-fold-all]');
  if(!button)return;
  const id=button.dataset.star;
  if(id){
    const saved=shelf.stars.includes(id);
    shelf.stars=saved?shelf.stars.filter(key=>key!==id):[id,...shelf.stars];
    saveShelf();
    button.setAttribute('aria-pressed',!saved);
    button.textContent=saved?'☆':'★';
    return;
  }
  const bar=button.closest('.catalog').querySelector('.catalog-jump');
  const group=button.closest('.topic-group');
  if(group)setGroup(group,button.getAttribute('aria-expanded')==='false');
  else{
    const open=bar.groups.every(g=>g.querySelector('.topic-grid').hidden);
    for(const g of bar.groups)setGroup(g,open);
    bar.scrollIntoView({block:'start'});
  }
  updateFolds(bar);
});
function readCatalog(hash) {
  const [,route,key,...flags]=hash.split('/');
  const gen=route==='gen'&&Object.hasOwn(generationGuide,key)?key:'';
  const section=route==='group'?syllabus.find(t=>t[0]===key):null;
  const path=route==='path'?Math.max(0,scenarioIds.indexOf(key)):0;
  const filters=route==='all'?[key,...flags]:flags;
  return {step:starterStep(hash),gen,section,path,explicit:route==='path'&&scenarioIds.includes(key),beacon:filters.includes('beacon'),compact:filters.includes('compact')};
}
function catalogHash({gen,section,path,explicit,step,beacon,compact}) {
  const base=gen?'gen/'+gen:section?'group/'+section[0]:path||explicit?'path/'+scenarioIds[path]:step?'start/'+step:beacon||compact?'all':'';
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
    `<a href="${catalogHash({...state,gen:id,step:0,path:0,explicit:false})}" ${id===gen?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`;
  const intro=g?`<section class="gen-intro"><h2>${g.name} · ${g.standard}${g.draft?' · 草案':''}</h2>
    <p>${g.summary}</p><small>${g.draft?draftNotice:`按相邻代际比较。设备是否支持各项功能需单独核对。 <a target="_blank" rel="noopener noreferrer" href="${generationRefs[gen][1]}">${generationRefs[gen][0]} ${icon('external',13)}</a>`}</small>${gen==='bn'?'<a class="story-more" href="#stories/research/0">查看 Wi-Fi 8 草案储备 →</a>':''}</section>`:section?'':`
    <a class="catalog-help" href="#paths${state.explicit?'/'+scenarioIds[path]:''}">${icon('search',17)}
      ${state.explicit?'按现象分析 · '+studyPaths[path][0]:'从实际问题找技术 · 查看全部场景路径'} ${icon('right',14)}</a>
    ${state.explicit?'<section class="path-feature legacy-path"><div class="path-content">'+pathContent(path)+'</div></section>':''}`;
  return (!section&&!gen&&!state.explicit?starterGuide(state.step):'')+nav+intro+`<div class="library-controls"><div class="explore-picks" role="group" aria-label="筛选演示">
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
  const compact=state.compact||location.hash==='#features'&&shelf.compact;
  el.querySelector('[data-explore=list]').setAttribute('aria-pressed',compact);
  el.dataset.origin=state.gen||state.section||state.path||state.explicit||state.beacon||state.compact?catalogHash({...state,step:0}):'';
  for (const group of el.querySelectorAll('.topic-group')) {
    for(const card of group.querySelectorAll('.topic-card')) {
      card.hidden=state.beacon&&!beaconTopics.has(card.hash.split('/')[1]);
    }
    group.hidden=!group.querySelector('.topic-card:not([hidden])');
  }
  el.querySelector('.no-results').hidden=!!el.querySelector('.topic-card:not([hidden])');
  el.classList.toggle('compact',compact);
  refreshJump(el);
}
function saveCatalog(change) {
  if('compact' in change){shelf.compact=change.compact;saveShelf()}
  const state={...readCatalog(location.hash),compact:app.querySelector('.catalog').classList.contains('compact'),...change};
  history.replaceState(null,'',catalogHash(state));
  filterCatalog(state);
  app.querySelectorAll('.gen-select a').forEach((a,i)=>a.href=catalogHash({...state,step:0,gen:generationKeys[i-1]||'',path:0,explicit:false}));
}
// A canonical lesson link stays shareable. Its breadcrumb remembers the list
// used to enter it without appending a filter to the lesson's numeric arguments.
let catalogOrigin='',currentPath=-1,nextLesson=null;
let pendingReturn=null;
const hubViews=new Map();
const readingLists='.catalog,.branch-study,.compare-page,.story-page';
function catalogSequence(id){
  if(!catalogOrigin.startsWith('#features'))return null;
  const state=readCatalog(catalogOrigin);
  if(!state.gen&&!state.section&&!state.beacon)return null;
  const ids=catalogIds(state).filter(key=>!state.beacon||beaconTopics.has(key));
  return ids.includes(id)?ids:null;
}
function catalogCardOrigin(){
  // Cards below an expanded starter are still part of the ordinary directory.
  return history.state?.guide?.view?.hash?.startsWith('#features/start/')&&!starterStep(catalogOrigin)
    ?history.state.guide.view.hash:catalogOrigin;
}
// Store the clicked card's viewport offset so a reflow can be corrected on return.
function rememberList(link){
  const root=link.closest(readingLists)||(link.closest('.study-demo')&&app.querySelector('.branch-study'));
  if(!root)return null;
  const view={hash:location.hash,top:link.getBoundingClientRect().top,y:scrollY,
    catalogLink:root.matches('.catalog')?{hash:link.hash,shelf:!!link.closest('.reading-shelf'),card:link.matches('.topic-card')}:null,
    settingsFolded:root.querySelector('.story-stage')?.dataset.folded==='true',
    folded:[...root.querySelectorAll('.topic-grid[hidden]')].map(grid=>grid.dataset.group),
    index:[...root.querySelectorAll('a,.tech-link')].indexOf(link),
    study:history.state?.study??history.state?.view?.study,
    common:history.state?.common??history.state?.view?.common,
    differences:root.classList.contains('differences'),
    use:Number(root.querySelector('[data-use][aria-pressed=true]')?.dataset.use||0)};
  history.replaceState({...history.state,view},'');
  return view;
}
function resumeList(){
  if(pendingReturn?.hash===location.hash)history.replaceState({...history.state,view:pendingReturn},'');
  pendingReturn=null;
  const view=history.state?.view;
  return view?.hash===location.hash?view:null;
}
function restorePosition(view){
  const root=app.querySelector(readingLists);
  if(view.settingsFolded)root?.querySelector('[data-settings-toggle][aria-expanded=true]')?.click();
  let link=root?.querySelectorAll('a,.tech-link')[view.index];
  if(view.catalogLink){
    const {hash,shelf,card}=view.catalogLink;
    const selector=shelf?'.reading-shelf a':card?'.topic-card':'a';
    link=[...root.querySelectorAll(selector)].find(a=>a.hash===hash)||link;
    const bar=root.querySelector('.catalog-jump');
    if(bar){
      for(const group of bar.groups)if(!group.contains(link)&&view.folded?.includes(group.querySelector('.topic-grid').dataset.group))setGroup(group,false);
      updateFolds(bar);
    }
  }
  const section=link?.closest('details');
  if(section)section.open=true;
  link?.focus({preventScroll:true});
  window.scrollTo(0,link?scrollY+link.getBoundingClientRect().top-view.top:view.y);
}
// Keep the entry context on the history entry, never in a numeric lab argument.
// A regular topic card below a selected path is still a catalog link.
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="#"],.tech-link[data-feature]');
  if (!a||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
  const hash=a.hash||'#features/'+a.dataset.feature;
  if(hash===location.hash)return;
  const guide=history.state?.guide;
  if(a.closest('.story-back')&&hubViews.get(hash)?.item===location.hash.split('/')[1]){
    pendingReturn=hubViews.get(hash);
  }
  if(['#stories','#paths'].includes(location.hash)&&a.closest('.journey-group')){
    hubViews.set(location.hash,{...rememberList(a),item:hash.split('/')[1]});
  }
  if(a.closest('.crumbs,.lesson-nav')&&guide?.view){
    const view=guide.view;
    if(hash===view.hash)pendingReturn=view;
    else if(view.hash.startsWith('#stories/')&&storyState(view.hash).hash===hash)pendingReturn={...view,hash};
  }
  if(!hash.startsWith('#features/'))return;
  const id=hash.split('/')[1];
  if (!Object.hasOwn(chapters,id)) return;
  let path=-1,origin='',sourcePath='';
  const source=a.closest('.term-panel')&&panel.termSource||a;
  let view=rememberList(source);
  if(source.closest('.path-page')){
    origin=pathSource(location.hash);
    if(source.closest('.path-links'))path=scenarioIds.indexOf(origin.split('/')[1]);
  }else if(source.closest('.story-page')){
    origin=location.hash;
    sourcePath=studySource(history.state?.sourcePath);
  }else if(source.closest('.catalog')){
    origin=source.closest('.catalog').dataset.origin||'#features';
    if(source.closest('.starter'))origin=catalogHash(readCatalog(location.hash));
    if(source.closest('.path-links'))path=readCatalog(location.hash).path;
  }else if(source.closest('.branch-study,.study-demo,.compare-page')){
    origin=location.hash;
  }else if(source.closest('.lesson,.brief-compare')){
    view=guide?.view;
    origin=catalogOrigin;
    path=currentPath;
    sourcePath=studySource(history.state?.guide?.sourcePath);
  }
  nextLesson={hash,view,origin,sourcePath,path:readingOrder(path,origin).includes(id)?path:-1};
},true);
function enterLesson(id) {
  const pending=nextLesson;
  nextLesson=null;
  const clicked=pending?.hash===location.hash;
  const context=clicked?pending:history.state?.guide;
  catalogOrigin=context?.origin||'';
  currentPath=readingOrder(context?.path,catalogOrigin).includes(id)?context.path:-1;
  if (clicked) history.replaceState({...history.state,guide:context},'');
}
function catalogReturn() {
  if (!catalogOrigin) return '<a href="#features">技术图谱</a>';
  if(/^#(?:branches|compare)(?:\/|$)/.test(catalogOrigin))return `<a href="${catalogOrigin}">${icon('left',13)} ${catalogOrigin.startsWith('#branches')?'应用分支':'代际对比'}</a>`;
  if (catalogOrigin.startsWith('#stories/')) return storyReturn(catalogOrigin);
  const step=starterStep(catalogOrigin);
  if(step)return `<a href="${catalogHash(readCatalog(catalogOrigin))}">${icon('left',13)} 入门 ${pad(step)} · ${starterStages[step-1].title}</a>`;
  if (catalogOrigin.startsWith('#paths/')){
    const key=catalogOrigin.split('/')[1];
    if(Object.hasOwn(scenarios,key))return `<a href="${scenarioHash(key,scenarioChoice(key,catalogOrigin))}">${icon('left',13)} ${scenarios[key].name}</a>`;
  }
  const {gen,section,path,beacon}=readCatalog(catalogOrigin);
  const title=gen?catalogTitle(gen):section?.[1]||(currentPath>=0?studyPaths[path][0]:'技术图谱');
  return `<a href="${catalogCardOrigin()}">${icon('left',13)} ${title}${beacon?' · Beacon':''}</a>`;
}
function searchRoutes() {
  return [
    ...generationKeys.map(key=>['代际目录',generationGuide[key].name+' 技术',generationGuide[key].standard,`href="#features/gen/${key}" data-dismiss`,'按代际查找']),
    ...studyPaths.map(([name,question],i)=>['场景路径',name,question,`href="#paths/${scenarioIds[i]}" data-dismiss`,''])
  ];
}
