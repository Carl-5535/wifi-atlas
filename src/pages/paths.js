const pathCategories=[
  ['连接与认证','discovery missing6 security offline join'],
  ['速度与覆盖','slow full signal coverage antennas'],
  ['干扰与容量','dense overlapping narrow users links oneband'],
  ['延迟与省电','latency airtime roam sleep late'],
  ['组网与应用','relay cast packets errors wave']
];
function scenarioGraphic(branch){
  const cells=branch.chain.split('|').map(item=>'<li>'+item+'</li>').join('');
  return '<ol class="route-chain" aria-label="一组示例">'+cells+'</ol>';
}
function pathAnswer(id,n){
  const i=scenarioIds.indexOf(id),branch=scenarios[id].branches[n],topics=routeTopics(branch);
  const other=studyPaths[i][3].filter(key=>!topics.includes(key));
  const links=branchStories(branch).map(key=>{
    const story=storyDefs.find(d=>d.id===key.split('/')[0]);
    return '<a class="story-more primary-story" href="#stories/'+key+'">'+icon('layers',18)+' 看专题 · '+story.title+icon('right',16)+'</a>';
  }).join('');
  return `<div class="route-reason"><strong>可能的原因</strong><p>${branch.why}</p>${scenarioGraphic(branch)}</div>
    <h3>按顺序看这 ${topics.length} 项</h3>${pathCards(i,topics)}
    ${links}
    ${other.length?'<details class="route-extra"><summary>其他相关技术（'+other.length+'）</summary><div class="story-topics">'+other.map(key=>'<a href="#features/'+key+'">'+features[key][0]+'</a>').join('')+'</div></details>':''}`;
}
function pathGuide(id,n){
  const {question,answer,branches}=scenarios[id];
  return `<h1>${question}</h1><p>${answer}</p>
    ${id==='missing6'?band6Notice:''}
    <div class="route-options" role="group" aria-label="选择现象">${branches.map((b,j)=>
      '<button data-branch-choice="'+j+'" aria-pressed="'+(n===j)+'">'+b.label+'</button>').join('')}</div>
    <div class="route-answer" aria-live="polite">${pathAnswer(id,n)}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-branch-choice]');
  if(!b||b.getAttribute('aria-pressed')==='true')return;
  const id=location.hash.split('/')[1],n=Number(b.dataset.branchChoice);
  const top=b.getBoundingClientRect().top;
  pickExplore(b);
  history.replaceState(null,'',scenarioHash(id,n));
  app.querySelector('.route-answer').innerHTML=pathAnswer(id,n);
  markTerms(app.querySelector('.route-answer'));
  window.scrollBy(0,b.getBoundingClientRect().top-top);
});
function relatedPaths(test){
  const links=[];
  for(const id of scenarioIds){
    const n=scenarios[id].branches.findIndex(test);
    if(n>=0)links.push('<a href="'+scenarioHash(id,n)+'">'+scenarios[id].name+'</a>');
  }
  return links.length?'<div class="story-topics related-paths"><b>相关场景</b>'+links.join('')+'</div>':'';
}
function lessonConnections(id){
  const stories=storyDefs.filter(d=>d.subjects.split(' ').includes(id));
  const links=stories.map(d=>'<a href="#stories/'+d.id+'">'+d.title+'</a>').join('');
  const paths=relatedPaths(b=>routeTopics(b).includes(id)||relatedTopics(b).includes(id));
  return links||paths?'<details class="connections"><summary>相关专题与场景</summary>'+
    (links?'<div class="story-topics"><b>技术专题</b>'+links+'</div>':'')+paths+'</details>':'';
}
function pathsPage(){
  const key=location.hash.split('/')[1],index=scenarioIds.indexOf(key);
  const category=pathCategories.findIndex(([,ids])=>ids.split(' ').includes(key));
  const head='<header><h1>场景路径</h1><p>选一个问题，再选最接近的现象。每条分支用两三项技术解释可能的原因。</p></header>';
  const cards=(ids)=>ids.split(' ').map(id=>{
    const i=scenarioIds.indexOf(id),[title,question]=studyPaths[i];
    return `<a href="#paths/${id}" ${i===index?'aria-current="true"':''}>${icon(scenarioIcons[id])}<span><b>${title}</b><small>${question}</small></span><em>${icon("right",16)}</em></a>`;
  }).join('');
  const body=index<0?pathCategories.map(([name,ids],j)=>'<section id="journey-path-'+j+'" class="journey-group"><h2>'+name+'</h2><div class="path-cards">'+cards(ids)+'</div></section>').join(''):
    `<div class="story-back"><a href="#paths">${icon('left',15)}全部场景</a>${pathCategories[category][0]}</div>
      <section class="path-feature"><div class="path-content">${pathGuide(key,scenarioChoice(key,location.hash))}</div></section>
      <h2>同类问题</h2><div class="path-cards">${cards(pathCategories[category][1].split(' ').filter(x=>x!==key).join(' '))}</div>`;
  app.innerHTML='<article class="wrap story-page path-page">'+(index<0?head:'')+body+'</article>';
  if(index<0)app.querySelector('.path-page header').insertAdjacentHTML('afterend','<div class="story-topics">'+pathCategories.map(([name],i)=>'<button data-jump="path-'+i+'">'+name+'</button>').join('')+'</div>');
  if(index>=0)document.title=studyPaths[index][0]+' · 场景路径 · Wi-Fi 演进图鉴';
}
document.addEventListener('click',event=>{
  const jump=event.target.closest('.story-page [data-jump]');
  if(!jump)return;
  const target=document.getElementById('journey-'+jump.dataset.jump);
  if(!target)return;
  if(jump.dataset.jump==='controls')target.closest('.story-stage').querySelector('[data-settings-toggle][aria-expanded=false]')?.click();
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
});
