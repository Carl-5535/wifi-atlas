const pathCategories=[
  ['发现与连接','discovery missing6 offline security join roam'],
  ['性能与覆盖','slow signal full coverage antennas relay'],
  ['信道与链路','overlapping dense narrow links oneband'],
  ['时延与省电','latency airtime sleep late cast'],
  ['传输与信号','users packets errors wave']
];
function pathsPage(){
  const key=location.hash.split('/')[1],index=scenarioIds.indexOf(key);
  const category=pathCategories.findIndex(([,ids])=>ids.split(' ').includes(key));
  const head='<header><h1>场景路径</h1><p>从现象出发，先看可能原因，再按编号读单项技术，或打开专题看完整流程。</p></header>';
  const cards=(ids)=>ids.split(' ').map(id=>{
    const i=scenarioIds.indexOf(id),[title,question,,topics]=studyPaths[i];
    return `<a href="#paths/${id}" ${i===index?'aria-current="true"':''}>${icon(scenarioIcons[id])}<span><b>${title}</b><small>${question}</small></span><em>${topics.length} 项</em></a>`;
  }).join('');
  const body=index<0?pathCategories.map(([name,ids],j)=>'<section id="journey-path-'+j+'" class="journey-group"><h2>'+name+'</h2><div class="path-cards">'+cards(ids)+'</div></section>').join(''):
    `<div class="story-back"><a href="#paths">${icon('left',15)}全部场景</a>${pathCategories[category][0]}</div>
      <section class="path-feature"><div class="path-content">${pathContent(index)}</div></section>
      <h2>同类问题</h2><div class="path-cards">${cards(pathCategories[category][1])}</div>`;
  app.innerHTML='<article class="wrap story-page path-page">'+(index<0?head:'')+body+'</article>';
  if(index<0)app.querySelector('.path-page header').insertAdjacentHTML('afterend','<div class="story-topics">'+pathCategories.map(([name],i)=>'<button data-jump="path-'+i+'">'+name+'</button>').join('')+'</div>');
  if(index>=0)document.title=studyPaths[index][0]+' · 场景路径 · Wi-Fi 演进图鉴';
}
document.addEventListener('click',event=>{
  const jump=event.target.closest('[data-jump]');
  if(!jump)return;
  const target=document.getElementById('journey-'+jump.dataset.jump);
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
});
