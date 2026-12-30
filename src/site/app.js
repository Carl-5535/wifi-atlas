'use strict';
const app = document.querySelector('#app');
const panel = document.querySelector('#panel');
const byId = id => timeline.find(g => g.id === id);
const initial = byId('be');
const pad = n => String(n).padStart(2, '0');
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon, 19));
if (/Mac/.test(navigator.platform)) document.querySelector('kbd').textContent = '⌘ K';

let page, current = initial, playTimer = null, paused = false;
let compareIds = ['ax', 'be'];
let branch = branches[0];
const pageNames = {timeline: '演进历程', features: '技术图谱', paths: '场景路径', stories: '技术专题', compare: '代际对比', branches: '应用分支'};
const sprite = g => `<span class="device sprite-${g.art}" style="--x:${g.art%3*50}%;--y:${Math.floor(g.art/3)*50}%" aria-hidden="true"></span>`;
const hotPositions = [
  [[327,175],[474,182],[412,306]], [[319,242],[466,193],[378,309]],
  [[248,264],[484,159],[413,310]], [[330,150],[500,165],[424,303]],
  [[294,139],[482,171],[445,311]], [[249,174],[461,159],[426,314]],
  [[259,212],[474,143],[415,303]], [[278,148],[523,173],[445,334]],
  [[271,164],[467,188],[428,331]]
];
function diagram(g) {
  const rings = [350, 299, 248, 197].map((r, i) =>
    `<ellipse class="ring r${i}" cx="360" cy="291" rx="${r}" ry="${r*.45}"/>`).join('');
  const marks = [[48,45],[675,45],[48,457],[675,457],[360,457]].map(([x,y]) =>
    `<path d="M${x-5} ${y}h10m-5-5v10"/>`).join('');
  const points = [[82,195],[198,430.7],[649,325.5],[535,154.6],[117,263]].map(([x,y]) =>
    `<circle cx="${x}" cy="${y}" r="3.6"/>`).join('');
  // The plate highlights up to three topics. The detail view includes every linked topic.
  const highlights = g.features.slice(0,3);
  const pins = hotPositions[g.art].slice(0,highlights.length);
  const labels = [[39, 94, 175], [569, 110, 577], [550, 446, 535]];
  const wires = pins.map(([x,y], i) => {
    const [tx,ty,elbow] = labels[i];
    return `<path d="M${x} ${y} L${elbow} ${ty} H${i ? tx+126 : tx}"/><circle cx="${x}" cy="${y}" r="9" class="pin-outer"/><circle cx="${x}" cy="${y}" r="5" class="pin"/>`;
  }).join('');
  return `<div class="plate" role="group" aria-label="${g.device}示意图与技术标注">
    <svg viewBox="0 0 720 500" class="orbits" aria-hidden="true">
      <g fill="none">${rings}</g>
      <g stroke="#828584">${marks}</g><g fill="var(--orange)">${points}</g>
    </svg>
    <div class="device-shadow"></div>
    ${g.id === 'be' ? '<img class="main-device" src="assets/router.webp" alt="">' : `<span class="underlay sprite-${g.art}"></span>` + sprite(g)}
    <svg class="wires" viewBox="0 0 720 500" aria-hidden="true">${wires}</svg>
    ${highlights.map((id,i) => `<button class="pin-label pin-${i}" data-feature="${id}" style="left:${labels[i][0]/7.2}%;top:${labels[i][1]/5}%" title="${features[id][1]}">${features[id][0]} ${icon('plus',15)}</button><button data-feature="${id}" tabindex="-1" class="pin-hit" aria-label="${features[id][1]}" style="left:${pins[i][0]/7.2}%;top:${pins[i][1]/5}%"></button>`).join('')}
  </div>`;
}
function value(v) {
  const idx = v.lastIndexOf(' ');
  return idx < 0 ? v : `${v.slice(0,idx)} <small>${v.slice(idx+1)}</small>`;
}
function heroContent(g) {
  const metrics = [
    ['speed','单链路理论峰值',g.rate],
    ['bandwidth', '最大信道带宽',g.width],
    ['waves','工作频段',g.bands+' GHz']
  ];
  return `<div class="hero-text">
    <div class="eyebrow"><span>${g.draft ? '研发中 · 草案' : g.year}</span><i></i>IEEE ${g.standard}</div>
    <h1 class="${g.name.length>7 ? 'long' : ''}">${g.name.replace(/^Wi-Fi (.+)$/,'Wi-Fi <em>$1</em>')}</h1>
    <h2>${g.title}</h2>
    <p class="intro">${g.intro}</p>
    <dl class="metrics">${metrics.map(([ic,label,v]) => `<div><dt>${icon(ic,17)}${label}</dt><dd class="${v.length>12?'compact':''}">${value(v)}${g.draft?'<small class="draft-tag">草案</small>':''}</dd></div>`).join('')}</dl>
    <div class="actions">
      <button class="btn primary" data-action="detail">探索技术特性 ${icon('right',19)}</button>
      <button class="btn secondary" data-action="compare">${icon('compare',18)} 代际对比</button>
    </div>
    </div>
    <div class="hero-visual">${diagram(g)}</div>`;
}
function learningEntries(){
  const shortcuts=[
    ['features','grid','弄懂一项技术',['ofdma','mlo','twt'].map(id=>`<a href="#features/${id}">${features[id][0]}</a>`).join('')],
    ['stories','layers','看懂完整流程',`<a href="#stories/connect">${storyDefs.find(d=>d.id==='connect').title}</a>`],
    ['paths','search','解决实际问题',`<a href="#paths/full">${scenarios.full.question}</a>`]
  ];
  return `<section class="study-entry" aria-labelledby="study-question"><div class="wrap">
    <div class="study-intro"><h2 id="study-question">你想了解什么？</h2>
      <a href="#features/start/1">${icon('book',16)}新手入门 · 六步学 Wi-Fi ${icon('right',15)}</a></div>
    ${shortcuts.map(([route,symbol,label,examples])=>`<div class="study-route">
      <a class="study-link" href="#${route}">${icon(symbol,19)}<strong>${label}</strong><span>${pageNames[route]} ${icon('right',15)}</span></a>
      <div class="study-examples">${examples}</div>
    </div>`).join('')}
  </div></section>`;
}
function timelinePage() {
  app.innerHTML = `<section class="hero"><div class="wrap hero-inner"></div></section>
    ${learningEntries()}
    <section class="track" aria-label="演进时间轴">
      <div class="wrap track-head">
        <h2>${icon('timeline',24)}演进时间轴</h2>
        <span class="counter" aria-live="polite"></span>
        <button class="chart-toggle" data-explore="trend" aria-label="规格趋势" aria-expanded="false">${icon('speed',17)}<span>规格趋势</span></button>
        <div class="controls">
          <button class="play" data-action="play"></button>
          <button class="round" data-action="prev" aria-label="上一代" title="上一代 (←)">${icon('left',19)}</button>
          <button class="round" data-action="next" aria-label="下一代" title="下一代 (→)">${icon('right',19)}</button>
        </div>
      </div>
      <div class="wrap trend-view" hidden></div>
      <div class="track-scroll wrap">
        <div class="track-items" style="--count:${timeline.length}">
          ${timeline.map(g => `<button data-era="${g.id}" class="era" aria-label="${g.year} ${g.name}">
            ${sprite(g)}<span class="ruler"></span><b>${g.year}</b><span class="era-name">${g.name}</span>
          </button>`).join('')}
        </div>
      </div>
    </section>`;
  showEra(current, false);
  updatePlay();
  let startPoint;
  const visual = app.querySelector('.hero-inner');
  visual.addEventListener('touchstart', e => { startPoint = e.touches[0]; }, {passive:true});
  visual.addEventListener('touchend', e => {
    if (!startPoint) return;
    const dx = e.changedTouches[0].clientX - startPoint.clientX;
    const dy = e.changedTouches[0].clientY - startPoint.clientY;
    if (Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*2) step(dx>0 ? -1 : 1);
    startPoint = null;
  });
}
function showEra(g, animate = true) {
  current = g;
  const hero = app.querySelector('.hero-inner');
  // A longer headline above the controls must not move the next tap target.
  const controls=app.querySelector('.track-head');
  const top=Math.round(controls.getBoundingClientRect().top);
  const keepPosition=hero.hasChildNodes()&&scrollY>0&&top>=0&&top<innerHeight;
  hero.innerHTML = heroContent(g);
  if (animate) {
    hero.classList.remove('enter');
    void hero.offsetWidth;
    hero.classList.add('enter');
  }
  document.title = g.name + ' · Wi-Fi 演进图鉴';
  app.querySelector('.counter').innerHTML = `<strong>${pad(timeline.indexOf(g)+1)}</strong> / ${pad(timeline.length)}`;
  app.querySelectorAll('.era').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.era === g.id);
  });
  refreshTrend();
  revealSelection(animate);
  if(keepPosition)window.scrollBy(0,Math.round(controls.getBoundingClientRect().top)-top);
  if (animate) history.replaceState(null, '', '#timeline/' + g.id);
}
function revealSelection(animate) {
  const target = app.querySelector('.era[aria-pressed=true]');
  if (!target) return;
  const scroller = app.querySelector('.track-scroll');
  const delta = target.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
  if (delta < 0 || delta + target.offsetWidth > scroller.clientWidth) {
    scroller.scrollTo({left: scroller.scrollLeft + delta - (scroller.clientWidth - target.offsetWidth)/2,
      behavior: animate && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant'});
  }
}
function step(delta) {
  stopPlay();
  const index = (timeline.indexOf(current) + delta + timeline.length) % timeline.length;
  showEra(timeline[index]);
}
function updatePlay() {
  const button = app.querySelector('.play');
  if (!button) return;
  button.innerHTML = playTimer ? icon('pause',14)+'暂停播放' : icon('play',14)+(paused ? '继续播放' : '自动播放');
  button.title = playTimer ? '暂停播放' : paused ? '从当前节点继续播放' : '从 1997 年开始播放';
}
function stopPlay(keepPosition = false) {
  paused = keepPosition && (paused || playTimer !== null);
  clearInterval(playTimer);
  playTimer = null;
  updatePlay();
}
function togglePlay() {
  if (playTimer) return stopPlay(true);
  let index = paused ? timeline.indexOf(current) : 0;
  if (!paused) showEra(timeline[index]);
  paused = false;
  playTimer = setInterval(() => {
    showEra(timeline[++index]);
    if (index === timeline.length-1) stopPlay();
  }, 6500);
  updatePlay();
}

function libraryTitle(title, subtitle) {
  return `<div class="page-heading"><h1>${title}</h1><p>${subtitle}</p></div>`;
}
function comparePage(differences=false) {
  const pair = compareIds.map(byId);
  const specs = [
    ['节点年份',g=>g.year], ['IEEE 标准',g=>g.standard], ['单链路峰值',g=>g.rate],
    ['最大带宽',g=>g.width], ['工作频段',g=>g.bands+' GHz'], ['调制方式',g=>g.modulation],
    ['天线技术',g=>g.antennas], ['代表性特性',g=>g.features.map(id => `<button class="tech-link" data-feature="${id}">${features[id][0]}</button>`).join('')]
  ];
  const rows = specs.map(([label, get])=>{
    const [a,b] = pair.map(get);
    return `<tr class="${a !== b?'diff':''}"><th scope="row">${label}</th>${[a,b].map((value,i)=>'<td>'+value+(pair[i].draft?'<small class="draft-tag">草案</small>':'')+'</td>').join('')}</tr>`;
  }).join('');
  app.innerHTML = `<section class="wrap subpage compare-page${differences?' differences':''}">
    ${libraryTitle('代际对比','选择任意两个时间节点，对照无线规格和代表性技术。')}
    ${compareControls(pair,differences)}
    <div class="compare-box">
      <table><thead><tr><th scope="col"><button class="btn secondary" data-action="swap">${icon('swap',18)} 交换<span>位置</span></button></th>
      ${pair.map((g,i)=>`<th scope="col">${sprite(g)}<div class="select-wrap"><select data-compare="${i}" aria-label="选择第 ${i+1} 项标准">${timeline.map(t=>`<option value="${t.id}" ${t===g?'selected':''}>${t.name}</option>`).join('')}</select>${icon('down',17)}</div></th>`).join('')}
      </tr></thead><tbody>${rows}</tbody></table>
    </div>
    <div class="notes">${pair.filter(g=>g.note).map(g=>`<p><b>${g.name}</b>　${g.note}</p>`).join('')}
    <p>速率为理想配置下的物理层峰值，实际吞吐量受设备、干扰和协议开销影响。频段可用性因地区而异。</p></div>
  </section>`;
}
function branchesPage() {
  const b = branch;
  app.innerHTML = `<section class="wrap subpage">
    ${libraryTitle('应用分支','从家庭到车联网，四种使用场景带来了不同的无线设计。')}
    <div class="branch-nav">${branches.map(t=>`<button data-branch="${t.id}" aria-pressed="${b===t}">${icon(t.icon,22)}${t.name}</button>`).join('')}</div>
    <div class="branch-intro"><h2>${b.headline}</h2><p>${b.intro}</p></div>
    ${branchStudy(b)}
    ${!b.rows ? `<div class="home-grid">${timeline.map(g=>`<a href="#timeline/${g.id}">${sprite(g)}<div><strong>${g.name}</strong><small>${g.title}</small></div>${icon('external',16)}</a>`).join('')}</div>` :
    `<div class="branch-rows">${b.rows.map(([code,title,bands,width,summary])=>`<article><div><h3>${code}</h3><b>${title}</b></div><dl><dt>工作频段</dt><dd>${bands}</dd></dl><dl><dt>信道带宽</dt><dd>${width}</dd></dl><p>${summary}</p></article>`).join('')}</div>`}
  </section>`;
}

function openPanel(title, html, variant='') {
  stopPlay(true);
  panel.className = variant;
  panel.innerHTML = `<div class="panel-head"><h2 id="panel-title">${title}</h2><button aria-label="关闭" class="round" data-action="close">${icon('close',20)}</button></div><div class="panel-body">${html}</div>`;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel.querySelector('input, [autofocus]')?.focus();
}
function refsPanel() {
  openPanel('参考资料', `<p>图鉴以罗德与施瓦茨的技术海报为主线，结合 IEEE 标准记录和 Wi-Fi 联盟的认证公告整理。设备插图为示意图。</p>
  <h3>如何读速率</h3><p>时间轴按单链路物理层理论速率比较。Wi-Fi 7 按海报的 8 条空间流、320 MHz 信道估算，约为 23 Gbps。其他资料中常见的 46 Gbps 按 16 条空间流估算。两者都不代表日常下载速度。</p>
  <h3>如何读时间轴</h3><p>早期节点采用 IEEE 标准批准年份。Wi-Fi 6、6E 和 7 采用联盟认证启动年份。Wi-Fi 8 展示研发方向，参数仍可能改变。</p>
  <h3>原始资料与延伸阅读</h3><div class="ref-list">${sources.map(([publisher,title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer"><span><small>${publisher}</small>${title}</span>${icon('external',17)}</a>`).join('')}</div>`);
}
function demo(key) {
  const [label,,,,,type] = features[key];
  if (!type) return '';
  const options = {bandwidth: [20,40,80,160,320], qam: [64,256,1024,4096], links: ['单链路','多链路']};
  const defaultValue = type === 'links' ? '多链路' : parseInt(label);
  const suffix = type === 'bandwidth' ? ' MHz' : type === 'qam' ? '-QAM' : '';
  return `<div class="demo" data-type="${type}">
    <div class="demo-view">${demoView(type,defaultValue)}</div>
    <div class="demo-actions">${options[type].map(val=>`<button data-demo="${val}" aria-pressed="${defaultValue===val}">${val}${suffix}</button>`).join('')}</div>
  </div>`;
}
function demoView(type, value) {
  if (type==='bandwidth') {
    return `<div class="bands">${Array.from({length:16},(_,i)=>`<i class="${i<value/20?'active':''}"></i>`).join('')}</div>
      <p>${value} MHz 相当于 ${value/20} 个 20 MHz 信道的宽度。</p>`;
  }
  if (type==='qam') {
    const size = Math.sqrt(value);
    return `<div class="qam" style="--n:${size};--r:${Math.min(size*.014,.44)}"></div>
      <p>${size} × ${size} 个信号点，每个符号可表示 ${Math.log2(value)} 比特。</p>`;
  }
  const dual = value==='多链路';
  return `<div class="links ${dual?'dual':''}"><span>5 GHz</span><div><i></i><i></i><i></i></div>
    <span>6 GHz</span><div><i></i><i></i><i></i></div></div>
    <p>${dual?'两条链路并行发送数据，示意支持同时收发的模式。':'设备只通过 5 GHz 链路发送数据。'}</p>`;
}
function featureArticle(id) {
  const [, title, , body, example] = features[id];
  return `<h3>${title}</h3><p>${primers[id].intro}</p>${demo(id)}
    <details class="article-note"><summary>原理与应用</summary><p>${body}</p><p>${example}</p></details>`;
}
function detailPanel(g, selected = g.features[0]) {
  const f = features[selected];
  openPanel(g.name+' 技术特性', `<div class="chapter-note">${g.year}　 /　IEEE ${g.standard}</div>
    <div class="filters detail-tabs">${g.features.map(k=>`<button data-tab="${k}" aria-pressed="${k===selected}">${features[k][0]}</button>`).join('')}</div>
    <article class="article"><h2>${f[0]}</h2>${featureArticle(selected)}</article>
    ${g.note ? `<div class="note">${g.note}</div>` : ''}
    <a class="inline-link" href="#features/${selected}" data-dismiss>查看 ${f[0]} 交互演示 ${icon('right',18)}</a><br><a class="inline-link" href="#features" data-dismiss>查看完整技术图谱 ${icon('right',18)}</a>`);
}
function searchPanel() {
  const existing=panel.open&&panel.querySelector('.search-field input');
  if(existing){
    panel.scrollTop=0;
    existing.focus({preventScroll:true});
    return;
  }
  openPanel('搜索图鉴', `<label class="search-field">${icon('search',21)}<input type="search" placeholder="搜问题、技术或标准，如隔墙网速慢" aria-label="搜索图鉴" autocomplete="off"></label>
    <div class="search-hints"></div>
    <div class="results" aria-live="polite"></div>`, 'search-panel');
  const input = panel.querySelector('input');
  const results = panel.querySelector('.results');
  const index=searchIndex();
  const hints=panel.querySelector('.search-hints');
  hints.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    input.value=button.textContent;
    input.focus();
    filterResults();
  });
  function filterResults() {
    const matches=searchMatches(index,input.value);
    const near=matches.length?[]:nearbyTerms(index,input.value);
    hints.innerHTML=[...new Set([...near,'网速慢','新手入门','穿墙信号差','走动掉线','待机耗电','OFDM 与 OFDMA 区别'])].slice(0,6)
      .map(label=>`<button>${label}</button>`).join('');
    hints.hidden=Boolean(input.value.trim())&&matches.length>0;
    results.innerHTML = groupedResults(matches).map(({name,rows})=>
      '<h3 class="result-group">'+name+'</h3>'+rows.map(([,title,caption,attr])=>{
        const tag=attr.startsWith('href')?'a':'button';
        return `<${tag} ${attr}><span><strong>${title}</strong><small>${caption}</small></span>${icon('right',16)}</${tag}>`;
      }).join('')).join('') || '<p class="empty">没找到相关内容。试试上面的常见问题，或输入技术名称和标准编号。</p>';
  }
  input.addEventListener('input',filterResults);
  input.addEventListener('keydown', e=>{
    if (e.key==='Enter' && !e.isComposing) {
      e.preventDefault();
      results.querySelector('a,button')?.click();
    }
  });
  filterResults();
}

const render = {timeline: timelinePage, features: featuresPage, paths: pathsPage, stories: storiesPage, compare: comparePage, branches: branchesPage};
// Keep a slot for each file so a failed stylesheet can be replaced in place.
// Over HTTP, fetch scripts in parallel but execute each only after its dependencies.
let lessonReady=false,lessonLoading,routeVersion=0;
const lessonAssets=[];
function prepareLessonAssets(){
  for(const group of document.querySelectorAll('template[data-lesson-assets]')){
    for(const source of group.content.children){
      const script=source.tagName==='SCRIPT',path=source.getAttribute(script?'src':'href');
      let slot=document.createComment(path);
      if(script&&location.protocol!=='file:'){
        slot=document.createElement('link');
        slot.rel='preload';
        slot.as='script';
        slot.href=path;
      }
      group.before(slot);
      lessonAssets.push({script,path,slot});
    }
  }
}
function loadLessonFile(asset){
  if(asset.job)return asset.job;
  const node=document.createElement(asset.script?'script':'link');
  asset.job=new Promise((resolve,reject)=>{
    node.onload=()=>resolve();
    node.onerror=()=>{
      asset.job=null;
      reject(new Error(asset.path));
    };
  });
  if(asset.script)node.src=asset.path;
  else {
    node.rel='stylesheet';
    node.href=asset.path;
  }
  asset.slot.replaceWith(node);
  asset.slot=node;
  return asset.job;
}
function loadLessonAssets(){
  if(lessonLoading)return lessonLoading;
  if(!lessonAssets.length)prepareLessonAssets();
  const styles=[];
  let scripts=Promise.resolve();
  for(const asset of lessonAssets){
    if(asset.script)scripts=scripts.then(()=>loadLessonFile(asset));
    else styles.push(loadLessonFile(asset));
  }
  lessonLoading=Promise.all([...styles,scripts]).then(()=>{lessonReady=true})
    .catch(error=>{lessonLoading=null;throw error});
  return lessonLoading;
}
function route(moveFocus=true) {
  const version=++routeVersion;
  if(lessonReady){stopCsma();stopMu()}
  stopPlay();
  if (panel.open) panel.close();
  const [name,id] = location.hash.slice(1).split('/');
  if(!lessonReady&&name==='features'&&(id==='802.11mc'||Object.hasOwn(chapters,id))){
    app.innerHTML='<p class="wrap subpage" role="status">正在打开技术演示…</p>';
    loadLessonAssets().then(()=>{if(version===routeVersion)route(moveFocus)},error=>{
      if(version!==routeVersion)return;
      app.innerHTML='<div class="wrap subpage"><p role="alert">未能加载 <code></code>，请检查本地文件或网络后重试。</p><button class="btn secondary" data-action="retryLesson">重新加载演示</button></div>';
      app.querySelector('code').textContent=error.message;
      app.querySelector('button').focus();
    });
    return;
  }
  enterLesson(name==='features'?id:null);
  page = Object.hasOwn(render,name) ? name : 'timeline';
  if (page==='timeline' && byId(id)) current = byId(id);
  if (page==='branches') branch = branches.find(b=>b.id===id) || branches[0];
  if (page==='compare' && id) {
    const pair = id.split(',');
    if (pair.length===2 && pair.every(byId) && pair[0]!==pair[1]) compareIds = pair;
  }
  document.title = pageNames[page]+' · Wi-Fi 演进图鉴';
  document.querySelectorAll('nav a').forEach(item => {
    if (item.dataset.page===page) item.setAttribute('aria-current','page');
    else item.removeAttribute('aria-current');
  });
  const view=resumeList();
  if(page==='compare')comparePage(studySettings().differences);
  else render[page]();
  markTerms(app);
  const experiment=app.querySelector('.experiment-level[open]');
  if (experiment) {
    experiment.scrollIntoView({block:'start'});
    if(moveFocus)experiment.querySelector('summary').focus({preventScroll:true});
  }
  else if(view)restorePosition(view);
  else {
    window.scrollTo(0,0);
    const heading=app.querySelector('h1');
    if(moveFocus&&heading){
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
  }
}
function updateCompare() {
  const saved=studySettings();
  history.replaceState(saved, '', '#compare/'+compareIds.join(','));
  comparePage(saved.differences);
  markTerms(app);
}
const actions = {
  retryLesson:()=>route(),
  play:togglePlay, next:()=>step(1), prev:()=>step(-1),
  search:searchPanel, refs:refsPanel, detail:()=>detailPanel(current), close:()=>panel.close(),
  compare:()=>{
    const i = timeline.indexOf(current);
    const other = i===0 ? 1 : i-1;
    location.hash = 'compare/'+[timeline[Math.min(i,other)].id,timeline[Math.max(i,other)].id].join(',');
  },
  swap:()=>{ compareIds.reverse(); updateCompare(); app.querySelector('[data-action="swap"]').focus({preventScroll:true}); }
};
document.addEventListener('click',e=>{
  const btn = e.target.closest('button, a');
  if (!btn) return;
  const d = btn.dataset;
  if(d.term!==undefined){
    panel.termSource=btn;
    panel.addEventListener('close',()=>{panel.termSource=null},{once:true});
    return explainTerm(Number(d.term));
  }
  if ('dismiss' in d) panel.close();
  if (d.searchCompare) return showComparison(d.searchCompare,true,Number(d.group));
  if (d.concept) return showComparison(d.concept,d.source==='search',Number(d.group));
  if (d.action) return actions[d.action]();
  if (d.era) {
    stopPlay();
    showEra(byId(d.era));
  } else if (d.feature) {
    location.hash='features/'+d.feature;
  } else if (d.tab) {
    detailPanel(current,d.tab);
    panel.querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});
  } else if (d.demo) {
    const demo = btn.closest('.demo');
    demo.querySelectorAll('[data-demo]').forEach(x=>x.setAttribute('aria-pressed',x===btn));
    demo.querySelector('.demo-view').innerHTML = demoView(demo.dataset.type,d.demo);
  } else if (d.branch) {
    branch = branches.find(b=>b.id===d.branch);
    history.replaceState(null,'','#branches/'+d.branch);
    branchesPage();
    markTerms(app);
    app.querySelector('[data-branch][aria-pressed=true]').focus({preventScroll:true});
  }
});
app.addEventListener('change',e=>{
  if (!e.target.matches('[data-compare]')) return;
  const index = Number(e.target.dataset.compare);
  if (compareIds[1-index]===e.target.value) compareIds.reverse();
  else compareIds[index] = e.target.value;
  updateCompare();
  app.querySelector(`[data-compare="${index}"]`).focus({preventScroll:true});
});
panel.addEventListener('click',e=>{
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) panel.close();
});
document.addEventListener('keydown',e=>{
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
    e.preventDefault();
    searchPanel();
  }
  if (e.metaKey || e.ctrlKey || e.altKey || panel.open || page!=='timeline') return;
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    step(e.key==='ArrowRight'?1:-1);
    if (e.target.matches('.era')) app.querySelector('.era[aria-pressed=true]').focus({preventScroll:true});
  }
});
document.addEventListener('visibilitychange',()=>{ if (document.hidden) stopPlay(true); });
window.addEventListener('hashchange',()=>route());
window.addEventListener('resize',()=>revealSelection(false));
route(false);
