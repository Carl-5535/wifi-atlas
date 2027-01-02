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
function lessonCard(id,gen) {
  const heading=`<strong>${icon(id,24)}${features[id][0]}</strong>`;
  const title=(['mapc','uhr'].includes(id)?'草案 · ':'')+generationCaption(id,gen);
  const prompt=gen?'':`<em>${primers[id].question}</em>`;
  if (id==='ftm') return `<a class="topic-card ftm-card" href="#features/ftm">
    <div>${heading}<span>${title}${prompt}</span></div>
    <small>${icon('waves',15)} Beacon 对照</small>
    <div class="ftm-sketch" aria-hidden="true">${icon('waves',28)}<span>40 ns 往返</span>${icon('phone',28)}</div>
    ${icon('right',18)}
  </a>`;
  return `<a href="#features/${id}" class="topic-card">
    <div>${heading}${icon('right',18)}</div><span>${title}${prompt}</span>
    <small>${beaconTopics.has(id)?icon('waves',15)+' Beacon 对照':icon('tune',15)+' 交互演示'}</small>
  </a>`;
}
function catalog(section) {
  const state=readCatalog(location.hash);
  return `<div class="catalog">
    <div class="catalog-heading">
      <h1>${section?section[1]:'技术图谱'}</h1>
      <p>${section?section[3]:'按主题或代际选一项技术，先看它解决什么问题。'}</p>
      <button class="btn secondary" data-action="search">${icon('search',18)}搜索技术</button>
    </div>
    ${!section&&!state.gen&&!state.explicit?shelfView():''}
    ${catalogHeader(state)}
    ${!section&&!state.gen?'<nav class="catalog-jump" aria-label="主题定位"><select aria-label="跳到主题"></select><button data-fold-all>全部收起</button></nav>':''}
    <p class="no-results" hidden>当前分类没有 Beacon 对照。切换到「全部」可查看其他演示。</p>
    ${state.gen?generationCards(state.gen):(section?[section]:syllabus).map(([key,name,symbol,description,ids])=>`<section class="topic-group">
      ${section?'':`<header><a href="#features/group/${key}">${icon(symbol,21)}<h2>${name}</h2>${icon('external',15)}</a><span>${description}</span></header>`}
      <div class="topic-grid" data-group="${key}">${ids.map(id=>lessonCard(id)).join('')}</div></section>`).join('')}
  </div>`;
}
function lessonNavigation(id) {
  const starter=starterLesson(id);
  if(starter)return starterNavigation(starter);
  const path=studyPaths[currentPath];
  const sequence=path?readingOrder(currentPath,catalogOrigin):catalogSequence(id)||courseOrder;
  const index=sequence.indexOf(id);
  const link=dir=>{
    const next=index+dir,target=sequence[next];
    if (!target) return path?`<a class="path-end" href="${catalogOrigin}">${icon('grid',16)}返回${path[0]}</a>`:
      catalogSequence(id)?catalogReturn():`<a href="#features">${dir<0?'全部技术':'返回技术图谱'}</a>`;
    const hint=path?(dir<0?'上一步':'下一步')+' · '+stepCaptions[target]:dir<0?'上一项':'下一项';
    return `<a href="${pathLink(currentPath,target)}">${dir<0?icon('left',17):''}<span><small>${hint}</small>${features[target][0]}</span>${dir>0?icon('right',17):''}</a>`;
  };
  return `<footer class="lesson-nav">${link(-1)}${link(1)}</footer>`;
}
function lesson(id,linked,sample) {
  const [name,title,,body,example]=features[id];
  const [key,group,,,ids]=chapters[id];
  const path=studyPaths[currentPath];
  const starter=starterLesson(id);
  const sequence=path?readingOrder(currentPath,catalogOrigin):catalogSequence(id)||ids;
  const related=stageTopics(id);
  const proof=trailIndex[id]?.[0]||'邻居记录与信道提示';
  const hasPacket=packetExamples[id]||extraLessons[id]?.wire||evidenceModes[id]?.wire||['fd','upr','csma'].includes(id);
  return `<article class="lesson interactive-lesson" data-lesson="${id}">
    <div class="crumbs">${catalogReturn()}${catalogOrigin.split('/').slice(0,3).join('/')==='#features/group/'+key?'':` / <a href="#features/group/${key}">${group}</a>`}
      <span>${starter?pad(starter.index+1)+' / '+pad(starter.stage.topics.length):(path?'路径 ':'')+pad(sequence.indexOf(id)+1)+' / '+pad(sequence.length)}</span>${starButton(id)}</div>
    <header class="lesson-heading"><div class="lesson-title">${icon(id,38)}<h1>${name}<span>${title}</span></h1></div><p>${primers[id].intro}</p>
      ${id==='band6'?band6Notice:''}
    </header>
    ${['uhr','mapc'].includes(id)?`<div class="draft-notice">Wi-Fi 8 · P802.11bn 草案示意 · ${draftSource}</div>`:''}
    <nav class="reading-bar" aria-label="本页定位">
      <button data-readpart="brief">原理演示</button><button data-readpart="lab">参数实验</button>
      <button data-readpart="process">${hasPacket?'收发过程':'过程依据'}</button>
      ${hasPacket?'<button data-readpart="packet">报文解析</button>':''}
      <button data-readpart="top" aria-label="回到顶部" title="回到顶部">↑</button>
    </nav>
    ${primerView(id,sample)}
    <details class="lesson-level experiment-level" ${linked?'open':''}>
      <summary>${icon('tune',19)}参数实验<small>独立设置与演示</small>${icon('down',18)}</summary>
      <p class="level-intro">${body}</p>
      <small class="lab-scope">本实验单独设置参数，与上方示例互不影响。</small>
      ${lessonTools(id)}
      ${radioLinks(id)}
      ${rateLinks(id)}
      ${aggregationLinks(id)}
      ${['ofdm','ofdma','mu','rts','qam64','qam256','qam1024','qam4096'].includes(id)?`<nav class="lab-nav" aria-label="实验内定位">
        <button data-lab-section="controls">调参数</button><button data-lab-section="diagram">看图</button><button data-lab-section="result">看结果</button>
      </nav>`:''}
      <section class="lab" aria-label="交互演示">${labFor(id)}</section>
      ${radioModel(id)}
      ${radioLessons[id]?`<section class="radio-panel">${radioLessons[id].detail()}</section>`:''}
    </details>
    <details class="lesson-level evidence-level">
      <summary>${icon('book',19)}${hasPacket?'收发过程与报文':'过程与依据'}<small>${proof}</small>${icon('down',18)}</summary>
      ${needsPacketData(id)?'<div data-process><p role="status">正在读取本地报文资料…</p></div>':lessonEvidencePanels(id)}
      <div class="beacon-view">${beaconView(id)}</div>
      ${observationFor(id)}
      ${radioNotes(id)}
      ${rateNotes(id)}
      ${aggregationNotes(id)}
      ${id==='csma'?csmaNotes():''}
      ${id==='rts'?rtsNotes():''}
      ${id==='ftm'?ftmObservations():''}
      <div class="lesson-copy"><h2>${icon('book',19)}原理与应用</h2><p>${example}</p>
      ${related.length?`<div class="milestones">相关节点 ${related.map(g=>`<a href="#timeline/${g.id}">${g.name} ${icon('external',13)}</a>`).join('')}</div>`:''}</div>
    </details>
    ${lessonConnections(id)}
    ${lessonNavigation(id)}
  </article>`;
}
function needsPacketData(id){
  const lesson=extraLessons[id];
  return typeof packetRoots==='undefined'&&(!lesson||lesson.wire||evidenceModes[id]?.wire||packetExamples[id]||separateCase(id));
}
function lessonEvidencePanels(id){
  return `
      ${extraLessons[id]&&!separateCase(id)?'':caseJump(id)}
      ${trailIndex[id]?`<section class="case-panel protocol-trail" tabindex="-1" aria-label="${trailIndex[id][0]}">${trailView(id,{})}</section>`:''}
      ${separateCase(id)?`<details class="case-extension"><summary>延伸算例 · ${separateCase(id)[1]}</summary>
        <section class="case-panel worked-example" tabindex="-1" aria-label="配套实验"></section></details>`:''}
      ${['fd','upr'].includes(id)?'<section class="case-panel discovery-reader" aria-label="发现帧逐字段解读"></section>':''}
      ${morePackets(id)}`;
}

// Classic scripts work over file:// as well as GitHub Pages. Share one request
// between lessons, but never mount a result in a page the reader has left.
let packetLoading;
function loadPacketData(){
  if(!packetLoading)packetLoading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=document.querySelector('meta[name="packet-data"]').content;
    script.onload=()=>typeof packetRoots==='undefined'?reject():resolve();
    script.onerror=()=>{script.remove();reject()};
    document.head.append(script);
  }).catch(error=>{packetLoading=null;throw error});
  return packetLoading;
}
function prepareProcess(root){
  const section=root.querySelector('.evidence-level'),host=section.querySelector('[data-process]');
  if(!host)return;
  const load=async()=>{
    if(!section.open||host.dataset.loading)return;
    host.dataset.loading='true';
    try{await loadPacketData()}
    catch{
      delete host.dataset.loading;
      host.innerHTML='<p role="alert">没有读到本地报文资料。请检查 src/frames/packet-pdml.js，收起再展开即可重试。</p>';
      return;
    }
    section.removeEventListener('toggle',load);
    if(!root.isConnected)return;
    host.innerHTML=lessonEvidencePanels(root.dataset.lesson);
    mountStudio(root);
    mountExample(root);
    markTerms(host);
    if(root.pendingPacket&&section.open)jumpLesson(root,'packet');
  };
  section.addEventListener('toggle',load);
}
// A shortcut opens the characteristic frame. Process playback always starts
// at step 01, and an explicit reader selection takes priority over this map.
const packetFocus={
  wur:'ra',rtwt:'dlMap',addba:'delbaSet',aware:'publishId',direct:'goIntent',
  cca:'duration',color:'color',obss:'maxOffset',sounding:'ndpaToken',
  bsr:'bsrControl',pmksa:'cacheId',fils:'algo',gcr:'bitmap',hwmp:'prep_targ_sn',qosmap:'dsByte',smps:'flags',
  fd:'control',upr:'da',ft:'ft',wpa3:'saeGroup',wpa2:'info',dot1x:'code',owe:'group',
  pspoll:'aid',uapsd:'qos',tidmap:'tid6',emlsr:'links',csa:'ecsa',band6:'primary'
};
function packetStep(id,state){
  const {steps}=trailModel(id,state);
  const preferred=steps.findIndex(s=>s.frame&&s.key===packetFocus[id]&&
    (id!=='uapsd'||s.label==='触发'));
  return preferred>=0?preferred:steps.findIndex(s=>s.frame);
}
function jumpLesson(root,part){
  root.pendingPacket=false;
  if(part==='top'){
    root.querySelector('.crumbs a')?.focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  let target=root.querySelector(part==='brief'?'.brief':part==='lab'?'.experiment-level':'.evidence-level');
  if(target.tagName==='DETAILS')target.open=true;
  if(part==='packet'){
    if(target.querySelector('[data-process] > [role=status],[data-process] > [role=alert]'))root.pendingPacket=true;
    else{
      const trail=target.querySelector('.protocol-trail');
      if(trail){
        const id=root.dataset.lesson;
        let first=packetStep(id,root.trail);
        if(first<0){
          const example=[...trail.querySelectorAll('[data-trail-mode]')].find(b=>
            packetStep(id,{mode:Number(b.dataset.trailMode)})>=0);
          example?.click();
          first=packetStep(id,root.trail);
        }
        const selected=root.trail?.index!=null||root.trail?.inspect;
        if(!selected||!trail.querySelector('[data-trail-inspect]'))
          trail.querySelector('.trail-route [data-trail-step="'+first+'"][aria-pressed=false]')?.click();
      }
      trail?.querySelector('[data-trail-inspect][aria-expanded=false]')?.click();
      const reader=target.querySelector('.trail-reader,.discovery-reader,.extra-wire,.sample-wire,.wire-inspector');
      if(reader){
        for(let el=reader;el!==target;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
        target=reader;
      }
    }
  }
  const heading=target.querySelector(':scope > summary')||target;
  if(heading.tagName!=='SUMMARY')heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  window.scrollBy(0,target.getBoundingClientRect().top-root.querySelector('.reading-bar').offsetHeight-10);
}
function featuresPage() {
  const [,route,rawKey]=location.hash.split('/');
  const id=route==='802.11mc'?'ftm':Object.hasOwn(chapters,route)?route:null;
  const sample=id?lessonExample(id,catalogOrigin):null,key=rawKey||sample?.labKey;
  const section=id?chapters[id]:route==='group'?syllabus.find(t=>t[0]===key):null;
  labState=extraLessons[id]?lessonSettings(extraLessons[id],key):id==='rts'?rtsState(key):id==='csma'?csmaState(key):Object.hasOwn(rateLessons,id)?rateState(id,key):isAggregation(id)?aggregationState(key,id):{};
  document.title=(id?features[id].slice(0,2).join(' '):section?.[1]||'技术图谱')+' · Wi-Fi 演进图鉴';
  app.innerHTML=`<div class="wrap learn-wrap">${directory(section?.[0],id)}${id?lesson(id,Boolean(rawKey)&&currentPath<0,sample):catalog(section)}</div>`;
  if (!id) filterCatalog(readCatalog(location.hash));
  if (Object.hasOwn(rateLessons,id)) syncRateLinks(id);
  if (isAggregation(id)) syncAggregationLinks(id);
  if (id==='csma'||id==='rts') mountCsma();
  if (id==='ofdm') paintOfdm(app.querySelector('.lab'),false);
  if (id) {
    rememberLesson(id);
    app.querySelector('.lesson').sample=sample;
    const label=app.querySelector('.lab-head h2')?.textContent;
    if (label) app.querySelector('.experiment-level summary small').textContent=label;
    mountStudio(app.querySelector('.lesson'));
    mountExample(app.querySelector('.lesson'));
    prepareProcess(app.querySelector('.lesson'));
  }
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
window.addEventListener('resize',()=>{
  revealChapter();
  const feedback=document.querySelector('.brief-feedback[data-width]');
  if(feedback&&feedback.getBoundingClientRect().width!==Number(feedback.dataset.width)){
    feedback.style.removeProperty('min-height');
    feedback.closest('.brief-live').style.minHeight='';
    delete feedback.dataset.width;
  }
});
document.addEventListener('change',event=>{
  const root=event.target.closest('[data-tim]')?.closest('.lesson');
  if(root)changePrimer(root,root.querySelector('[data-brief][aria-pressed=true]'));
});
document.addEventListener('click',event=>{
  const button=event.target.closest('.lesson button');
  if (!button) return;
  const root=button.closest('.lesson'), id=root.dataset.lesson, d=button.dataset;
  if ('term' in d)return;
  if (d.labSection){
    const section={controls:'.lab',diagram:'.lab .corner-grid,.lab .demo-view,.lab .drawing:not(.standard-board)',result:'.lab .of-result,.lab .multi-summary,.lab .rts-compare,.lab .conclusion'};
    const target=root.querySelector(section[d.labSection]);
    if(!target)return;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    window.scrollBy(0,target.getBoundingClientRect().top-root.querySelector('.reading-bar').offsetHeight-button.parentElement.offsetHeight-10);
    return;
  }
  if (d.readpart)return jumpLesson(root,d.readpart);
  if ('briefCompare' in d) return showComparison(id);
  if ('brief' in d) return changePrimer(root,button);
  // Linked panels may be collapsed when a shortcut or a timeline frame is selected.
  if (d.studio==='beacon'||'tick' in d) root.querySelector('.evidence-level').open=true;
  if ('wireProof' in d) return jumpWireProof(button);
  if ('jumpTrail' in d||button.closest('.protocol-trail')) {
    handleTrail(root,button,event.detail===0);
    return;
  }
  if (button.closest('.extra-wire')) {
    handlePacket(root,button,event.detail===0);
    return;
  }
  if ('jumpCase' in d || 'jumpWire' in d || button.closest('.worked-example')) {
    handleExample(root,button,event.detail===0);
    return;
  }
  if (button.matches('[data-tick]')||button.closest('.discovery-reader')) {
    changeReader(root,button,event.detail===0);
    return;
  }
  if (studioAction(root,button,event.detail===0)) return;
  if ((id==='mu'||id==='ofdma') && button.closest('.lab')) {
    if (id==='mu' && 'reset' in d) stopMu();
    if (!('reset' in d)) {
      changeMultiuser(id,button,event);
      return;
    }
  }
  if (id==='ofdm' && button.closest('.lab') && !('reset' in d)) {
    changeOfdm(button);
    return;
  }
  if (id==='throughput' && d.compare!==undefined) {
    compareThroughput(root.querySelector('.lab'),button,event.detail===0);
    return;
  }
  if (id==='csma'||id==='rts') {
    controlCsma(button,event.detail===0);
    return;
  }
  if (isAggregation(id)) {
    changeAggregation(root,button,event.detail===0);
    return;
  }
  if (Object.hasOwn(rateLessons,id)) {
    changeRate(root,button,event.detail===0);
    updateReference(root);
    return;
  }
  if(d.flip){
    const {flip,index}=d;
    labState[flip]=pick(flip,0)^(1<<Number(index));
    renderStudio(root);
    if(event.detail===0)root.querySelector('[data-flip="'+flip+'"][data-index="'+index+'"]').focus({preventScroll:true});
    return;
  }
  if('tone' in d && id==='dcm'){
    const mask=dcmMasks[pick('setting',0)]^(1<<Number(d.tone));
    labState.setting=dcmMasks.indexOf(mask);
  } else if (d.psc) {
    const {block,slot}=pscPlace(Number(d.psc));
    labState.offset=block;
    labState.primary=slot;
  } else if (d.choice) {
    if (d.choice==='uplink') labState.stage=0;
    if (d.choice==='anytime' && pick('anytime',0)!==Number(d.value)) delete labState.phase;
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
  if (!local && (!tableSwitch || !detail)) {
    const expanded=lab.querySelector('.lab-derivation[open]')&& !('reset' in d);
    lab.innerHTML=labFor(id);
    if(expanded)lab.querySelector('.lab-derivation').open=true;
    if (id==='ofdm') paintOfdm(lab,false);
  }
  if (!local) root.querySelector('.beacon-view').innerHTML=beaconView(id);
  if (!local) mountStudio(root);
  saveLessonSettings(id);
  if (keyboard) {
    const selector=d.tone?`[data-tone="${d.tone}"]`:d.psc?`[data-psc="${d.psc}"]`:d.choice?`[data-choice="${d.choice}"][aria-pressed=true]`:'draw' in d?'[data-draw]':'[data-reset]';
    const focus=button.matches('.csa-next') ? lab.querySelector('.csa-next')
      : button.closest('.ftm-octet') ? root.querySelector(`.ftm-octet [data-choice="${d.choice}"]`)
      : (local||(tableSwitch&&root.querySelector('.beacon-view'))||lab).querySelector(selector)||lab.querySelector('[data-choice=offset]:enabled');
    focus?.focus({preventScroll:true});
  }
});
