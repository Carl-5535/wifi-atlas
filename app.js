'use strict';
const app = document.querySelector('#app');
const panel = document.querySelector('#panel');
const byId = id => timeline.find(g => g.id === id);
const initial = byId('be');
const pad = n => String(n).padStart(2, '0');
const iconPaths = {
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M12 6Q8 3 2 4.5v15Q8 18 12 21q4-3 10-1.5v-15Q16 3 12 6v15"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  play: '<path fill="currentColor" d="M6 4.5v15l13-7.5z"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  compare: '<path d="M9 5H3v14h6M15 5h6v14h-6M12 2v20"/>',
  swap: '<path d="M3 8h18l-5-5M21 16H3l5 5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  speed: '<path d="M3.3 18a10 10 0 1 1 17.4 0H3.3ZM12 14l4-5"/><circle cx="12" cy="14" r="1"/>',
  bandwidth: '<path d="M2 5v14M22 5v14M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
  waves: '<circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  timeline: '<path d="M2 12h3m4 0h6m4 0h3M7 6v4m10 4v4"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/>',
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3M9 9h6v6H9z"/>',
  screen: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M9 21h6m-3-3v3"/>',
  car: '<path d="M3 11h18l-3-6H6zM3 11l-1 2v5h20v-5l-1-2M5 18v2M19 18v2M5 14h2m10 0h2"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>'
};
function icon(id, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[id]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon, 19));
if (/Mac/.test(navigator.platform)) document.querySelector('kbd').textContent = '⌘ K';

let page, current = initial, playTimer = null, paused = false;
let compareIds = ['ax', 'be'];
let filter = '全部';
let branch = branches[0];
const pageNames = {timeline: '演进历程', features: '技术图谱', compare: '代际对比', branches: '应用分支'};
const sprite = g => `<span class="device sprite-${g.art}" style="--x:${g.art%3*50}%;--y:${Math.floor(g.art/3)*50}%" aria-hidden="true"></span>`;
const groups = ['全部', ...new Set(Object.values(features).map(f => f[2]))];
const groupIcons = { '天线与链路': 'waves', '调制与编码': 'grid', '频谱与带宽': 'bandwidth', '信道接入': 'layers' };
const stagesOf = key => timeline.filter(g => g.features.includes(key));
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
    ${g.id === 'be' ? '<img class="main-device" src="assets/router.png" alt="">' : `<span class="underlay sprite-${g.art}"></span>` + sprite(g)}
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
    <div class="eyebrow"><span>${g.draft ? '研发中' : g.year}</span><i></i>IEEE ${g.standard}</div>
    <h1 class="${g.name.length>7 ? 'long' : ''}">${g.name.replace(/^Wi-Fi (.+)$/,'Wi-Fi <em>$1</em>')}</h1>
    <h2>${g.title}</h2>
    <p class="intro">${g.intro}</p>
    <dl class="metrics">${metrics.map(([ic,label,v]) => `<div><dt>${icon(ic,17)}${label}</dt><dd class="${v.length>12?'compact':''}">${value(v)}</dd></div>`).join('')}</dl>
    <div class="actions">
      <button class="btn primary" data-action="detail">探索技术特性 ${icon('right',19)}</button>
      <button class="btn secondary" data-action="compare">${icon('compare',18)} 代际对比</button>
    </div>
    </div>
    <div class="hero-visual">${diagram(g)}</div>`;
}
function timelinePage() {
  app.innerHTML = `<section class="hero"><div class="wrap hero-inner"></div></section>
    <section class="track" aria-label="演进时间轴">
      <div class="wrap track-head">
        <h2>${icon('timeline',24)}演进时间轴</h2>
        <span class="counter" aria-live="polite"></span>
        <div class="controls">
          <button class="play" data-action="play"></button>
          <button class="round" data-action="prev" aria-label="上一代" title="上一代 (←)">${icon('left',19)}</button>
          <button class="round" data-action="next" aria-label="下一代" title="下一代 (→)">${icon('right',19)}</button>
        </div>
      </div>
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
  revealSelection(animate);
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
function featuresPage() {
  const items = Object.entries(features).filter(([, f]) => filter === '全部' || filter === f[2]);
  app.innerHTML = `<section class="wrap subpage">
    ${libraryTitle('技术图谱','从最初的单天线到多链路操作，按技术方向探索 Wi-Fi 的演进。')}
    <div class="filters">${groups.map(group => `<button data-filter="${group}" aria-pressed="${filter === group}">${group}</button>`).join('')}</div>
    <div class="features-grid">${items.map(([id, f]) => `<button class="feature-card" data-feature="${id}">
      <span class="meta">${icon(groupIcons[f[2]],18)}${f[2]}${icon('external',18)}</span>
      <strong>${f[0]}</strong>${f[1]}
      <small>${stagesOf(id).map(g=>g.name).join(' · ')}${f[5]?' · 交互演示':''}</small>
    </button>`).join('')}</div>
  </section>`;
}
function comparePage() {
  const pair = compareIds.map(byId);
  const specs = [
    ['节点年份',g=>g.year], ['IEEE 标准',g=>g.standard], ['单链路峰值',g=>g.rate],
    ['最大带宽',g=>g.width], ['工作频段',g=>g.bands+' GHz'], ['调制方式',g=>g.modulation],
    ['天线技术',g=>g.antennas], ['代表性特性',g=>g.features.map(id => `<button class="tech-link" data-feature="${id}">${features[id][0]}</button>`).join('')]
  ];
  const rows = specs.map(([label, get])=>{
    const [a,b] = pair.map(get);
    return `<tr class="${a !== b?'diff':''}"><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`;
  }).join('');
  app.innerHTML = `<section class="wrap subpage compare-page">
    ${libraryTitle('代际对比','选择任意两个时间节点，对照无线规格和代表性技术。')}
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
  return `<h3>${title}</h3><p>${body}</p>${demo(id)}<p>${example}</p>`;
}
function detailPanel(g, selected = g.features[0]) {
  const f = features[selected];
  openPanel(g.name+' 技术特性', `<div class="chapter-note">${g.year}　 /　IEEE ${g.standard}</div>
    <div class="filters detail-tabs">${g.features.map(k=>`<button data-tab="${k}" aria-pressed="${k===selected}">${features[k][0]}</button>`).join('')}</div>
    <article class="article"><h2>${f[0]}</h2>${featureArticle(selected)}</article>
    ${g.note ? `<div class="note">${g.note}</div>` : ''}
    <a class="inline-link" href="#features" data-dismiss>查看完整技术图谱 ${icon('right',18)}</a>`);
}
function featurePanel(id) {
  const f = features[id];
  if (page==='features') history.replaceState(null,'','#features/'+id);
  openPanel(f[2], `<article class="article standalone"><h2>${f[0]}</h2>${featureArticle(id)}</article>
    <h3>相关时间节点</h3><div class="filters">${stagesOf(id).map(g=>`<a href="#timeline/${g.id}" data-dismiss>${g.name} ${icon('right',16)}</a>`).join('')}</div>`);
}

function searchPanel() {
  openPanel('搜索图鉴', `<label class="search-field">${icon('search',21)}<input type="search" placeholder="搜索代际、标准或技术，如 MLO" aria-label="搜索图鉴" autocomplete="off"></label><div class="results" aria-live="polite"></div>`, 'search-panel');
  const input = panel.querySelector('input');
  const results = panel.querySelector('.results');
  const index = [
    ...timeline.map(g=>['演进历程',g.name,g.year+' · IEEE '+g.standard,`href="#timeline/${g.id}" data-dismiss`,g.title+' '+(g.id==='ab'?'802.11b':'')]),
    ...Object.entries(features).map(([id,f])=>['技术图谱', f[0],f[1],`data-result="${id}"`,f[2]]),
    ...branches.map(b=>['应用分支', b.name, b.rows?.map(r=>r[0]).join(' · ') || b.headline, `href="#branches/${b.id}" data-dismiss`,b.rows?.flat().join(' ') || ''])
  ];
  const normalize = v => v.toLowerCase().replace(/[\s.‑-]/g,'');
  function filterResults() {
    const term = normalize(input.value);
    const matches = index.filter(([group,name,caption,,keywords])=>normalize(group+name+caption+keywords).includes(term));
    results.innerHTML = matches.map(([group,name,caption,attr])=>{
      const tag = attr.startsWith('href')?'a':'button';
      return `<${tag} ${attr}><span><strong>${name}</strong><small>${caption}</small></span><span>${group} ${icon('right',16)}</span></${tag}>`;
    }).join('') || '<p class="empty">未找到匹配内容，试试标准编号或技术缩写。</p>';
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

const render = {timeline: timelinePage, features: featuresPage, compare: comparePage, branches: branchesPage};
function route() {
  stopPlay();
  if (panel.open) panel.close();
  const [name,id] = location.hash.slice(1).split('/');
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
  render[page]();
  if (page==='features' && Object.hasOwn(features,id)) featurePanel(id);
  window.scrollTo(0,0);
}
function updateCompare() {
  history.replaceState(null, '', '#compare/'+compareIds.join(','));
  comparePage();
}
const actions = {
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
  if ('dismiss' in d) panel.close();
  if (d.action) return actions[d.action]();
  if (d.era) {
    stopPlay();
    showEra(byId(d.era));
  } else if (d.filter) {
    filter = d.filter;
    featuresPage();
    app.querySelector('[data-filter][aria-pressed=true]').focus({preventScroll:true});
  } else if (d.feature) {
    if (page==='timeline') detailPanel(current,d.feature);
    else featurePanel(d.feature);
  } else if (d.tab) {
    detailPanel(current,d.tab);
    panel.querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});
  } else if (d.demo) {
    const demo = btn.closest('.demo');
    demo.querySelectorAll('[data-demo]').forEach(x=>x.setAttribute('aria-pressed',x===btn));
    demo.querySelector('.demo-view').innerHTML = demoView(demo.dataset.type,d.demo);
  } else if (d.result) {
    featurePanel(d.result);
    panel.querySelector('.round').focus();
  } else if (d.branch) {
    branch = branches.find(b=>b.id===d.branch);
    history.replaceState(null,'','#branches/'+d.branch);
    branchesPage();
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
panel.addEventListener('close',()=>{
  if (!panel.open && page==='features' && location.hash.startsWith('#features/')) {
    history.replaceState(null,'','#features');
  }
});
document.addEventListener('visibilitychange',()=>{ if (document.hidden) stopPlay(true); });
window.addEventListener('hashchange',route);
window.addEventListener('resize',()=>revealSelection(false));
route();
