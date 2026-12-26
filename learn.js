// Hash routes: #features, #features/group/<group>, #features/<topic>
function directory(selected, active) {
  return `<aside class="directory" aria-label="技术目录">
    <a class="directory-home" href="#features">${icon('grid',17)} 全部技术 <span>${courseOrder.length}</span></a>
    ${syllabus.map(([key,name,symbol,,ids])=>`<div class="chapter ${key===selected?'selected':''}">
      <a href="#features/group/${key}" ${key===selected&&!active?'aria-current="page"':''}>${icon(symbol,18)}${name}<span>${ids.length}</span></a>
      ${key===selected?`<div class="chapter-items">${ids.map(id=>`<a href="#features/${id}" ${id===active?'aria-current="page"':''}>${features[id][0]}</a>`).join('')}</div>`:''}
    </div>`).join('')}
  </aside>`;
}
function lessonCard(id) {
  const [name,title]=features[id];
  if (id==='ftm') return `<a class="topic-card ftm-card" href="#features/ftm">
    <div><strong>${name}</strong><span>${title}</span></div>
    <small>${icon('waves',15)} Beacon 对照</small>
    <div class="ftm-sketch" aria-hidden="true">${icon('waves',28)}<span>40 ns 往返</span>${icon('phone',28)}</div>
    ${icon('right',18)}
  </a>`;
  return `<a href="#features/${id}" class="topic-card">
    <div><strong>${name}</strong>${icon('right',18)}</div><span>${title}</span>
    <small>${beaconTopics.has(id)?icon('waves',15)+' Beacon 对照':icon('tune',15)+' 交互演示'}</small>
  </a>`;
}
function catalog(section) {
  return `<div class="catalog">
    <div class="catalog-heading">
      <h1>${section?section[1]:'技术图谱'}</h1>
      <p>${section?section[3]:'点开一项技术，看看设备如何发现彼此、建立连接和传送数据。'}</p>
      <button class="btn secondary" data-action="search">${icon('search',18)}搜索技术</button>
    </div>
    ${section?'':`<a class="lead-course" href="#features/psc">
      <div><small>6 GHz 发现　 /　 PSC</small><h2>手机怎样找到 6 GHz 网络？</h2>
      <p>有些信道会被优先扫描，换一条主信道就能看出区别。</p><b>查看频谱图 ${icon('right',17)}</b></div>
      <div class="lead-art" aria-hidden="true"><span class="device sprite-6" style="--x:0%;--y:100%"></span>${icon('waves',105)}</div>
    </a>`}
    ${(section?[section]:syllabus).map(([key,name,symbol,description,ids])=>`<section class="topic-group">
      ${section?'':`<header><a href="#features/group/${key}">${icon(symbol,21)}<h2>${name}</h2>${icon('external',15)}</a><span>${description}</span></header>`}
      <div class="topic-grid" data-group="${key}">${ids.map(lessonCard).join('')}</div></section>`).join('')}
  </div>`;
}
function lesson(id) {
  const [name,title,,body,example]=features[id];
  const [key,group,,,ids]=chapters[id];
  const number=courseOrder.indexOf(id);
  const related=stageTopics(id);
  const arrowLink=(t,dir)=>`<a href="#features/${t}">${dir<0?icon('left',17):''}<span><small>${dir<0?'上一项':'下一项'}</small>${features[t][0]}</span>${dir>0?icon('right',17):''}</a>`;
  return `<article class="lesson" data-lesson="${id}">
    <div class="crumbs"><a href="#features">技术图谱</a> / <a href="#features/group/${key}">${group}</a>
      <span>${pad(ids.indexOf(id)+1)} / ${pad(ids.length)}</span></div>
    <header class="lesson-heading"><h1>${name}<span>${title}</span></h1><p>${body}</p></header>
    ${radioLinks(id)}
    ${rateLinks(id)}
    ${aggregationLinks(id)}
    <section class="lab" aria-label="交互演示">${labFor(id)}</section>
    ${radioModel(id)}
    ${radioLessons[id]?`<section class="radio-panel">${radioLessons[id].detail()}</section>`:''}
    <div class="beacon-view">${beaconView(id)}</div>
    ${radioNotes(id)}
    ${rateNotes(id)}
    ${aggregationNotes(id)}
    ${id==='csma'?csmaNotes():''}
    ${id==='ftm'?ftmObservations():''}
    <div class="lesson-copy"><h2>原理与应用</h2><p>${example}</p>
    ${related.length?`<div class="milestones">相关节点 ${related.map(g=>`<a href="#timeline/${g.id}">${g.name} ${icon('external',13)}</a>`).join('')}</div>`:''}</div>
    <footer class="lesson-nav">${number?arrowLink(courseOrder[number-1],-1):'<a href="#features">全部技术</a>'}
    ${number===courseOrder.length-1?'<a href="#features">返回技术图谱</a>':arrowLink(courseOrder[number+1],1)}</footer>
  </article>`;
}
function featuresPage() {
  const [,route,key]=location.hash.split('/');
  const id=route==='802.11mc'?'ftm':Object.hasOwn(chapters,route)?route:null;
  const section=id?chapters[id]:route==='group'?syllabus.find(t=>t[0]===key):null;
  labState=id==='csma'?csmaState(key):Object.hasOwn(rateLessons,id)?rateState(id,key):isAggregation(id)?aggregationState(key,id):{};
  document.title=(id?features[id].slice(0,2).join(' '):section?.[1]||'技术图谱')+' · Wi-Fi 演进图鉴';
  app.innerHTML=`<div class="wrap learn-wrap">${directory(section?.[0],id)}${id?lesson(id):catalog(section)}</div>`;
  if (Object.hasOwn(rateLessons,id)) syncRateLinks(id);
  if (isAggregation(id)) syncAggregationLinks(id);
  if (id==='csma') mountCsma();
  revealChapter();
}
function revealChapter() {
  const menu=app.querySelector('.directory');
  const target=menu?.querySelector('.selected');
  if (!target) return;
  if (menu.scrollHeight>menu.clientHeight) {
    const item=target.offsetHeight>menu.clientHeight ? target.querySelector('[aria-current]') : target;
    const top=item.getBoundingClientRect().top-menu.getBoundingClientRect().top;
    if (top<0) menu.scrollTop+=top;
    else if (top+item.offsetHeight>menu.clientHeight) menu.scrollTop+=top+item.offsetHeight-menu.clientHeight;
  }
  if (menu.scrollWidth<=menu.clientWidth) return;
  const left=target.getBoundingClientRect().left-menu.getBoundingClientRect().left;
  if (left<0||left+target.offsetWidth>menu.clientWidth) {
    menu.scrollLeft+=left-(menu.clientWidth-target.offsetWidth)/2;
  }
}
window.addEventListener('resize',revealChapter);
document.addEventListener('click',event=>{
  const button=event.target.closest('.lesson button');
  if (!button) return;
  const root=button.closest('.lesson'), id=root.dataset.lesson, d=button.dataset;
  if (id==='csma') {
    controlCsma(button,event.detail===0);
    return;
  }
  if (isAggregation(id)) {
    changeAggregation(root,button,event.detail===0);
    return;
  }
  if (Object.hasOwn(rateLessons,id)) {
    changeRate(root,button,event.detail===0);
    return;
  }
  if (d.choice) {
    if (d.choice==='plan' && pick('plan',1)!==Number(d.value)) labState.unit=0;
    if (d.choice==='anytime' && pick('anytime',0)!==Number(d.value)) labState.phase=1;
    labState[d.choice]=Number(d.value);
    if(d.choice==='width') {
      labState.offset=0;
      labState.primary=1;
    }
  } else if ('reset' in d) labState={};
  else if ('draw' in d) labState.draw=Math.floor(Math.random()*3);
  else return;
  const lab=root.querySelector('.lab');
  const detail=root.querySelector('.radio-panel'), model=root.querySelector('.model-body');
  const tableSwitch=button.closest('.beacon-view');
  const keyboard=event.detail===0;
  const local=button.closest('.model-body,.radio-panel');
  if (model && (local===model || 'reset' in d)) model.innerHTML=radioLessons[id].model();
  if (detail && (local===detail || 'reset' in d)) detail.innerHTML=radioLessons[id].detail();
  if (!local && (!tableSwitch || !detail)) lab.innerHTML=labFor(id);
  if (!local) root.querySelector('.beacon-view').innerHTML=beaconView(id);
  if (keyboard) {
    const selector=d.choice?`[data-choice="${d.choice}"][aria-pressed=true]`:'draw' in d?'[data-draw]':'[data-reset]';
    const focus=button.matches('.csa-next') ? lab.querySelector('.csa-next')
      : button.closest('.ftm-octet') ? root.querySelector(`.ftm-octet [data-choice="${d.choice}"]`)
      : (local||tableSwitch||lab).querySelector(selector)||lab.querySelector('[data-choice=offset]:enabled');
    focus?.focus({preventScroll:true});
  }
});
