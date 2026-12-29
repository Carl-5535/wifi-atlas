// Overview pages use the same topic IDs and generation data as the lessons.
function pathLink(i,id) {
  return scenarioIds[i]==='slow'&&['phy','throughput','ampdu'].includes(id)?({phy:'#features/phy/6-80-11-2-0.8/512-8-4-100-2',throughput:'#features/throughput/512-8-4-100-2',ampdu:'#features/ampdu/512-8-4-100-2'})[id]:'#features/'+id;
}
function pathCards(i,ids){
  return '<div class="path-links">'+ids.map((id,j)=>
    `<a href="${pathLink(i,id)}"><small>${pad(j+1)}</small><b>${icon(id,18)}${features[id][0]}</b><span>${stepCaptions[id]}</span>${icon('right',14)}</a>`).join('')+'</div>';
}
// Old #features/path links retain their full reading sequence.
function pathContent(i){
  const [,question,text,topics]=studyPaths[i];
  return `<h2>${question}</h2><p>${text}</p>${pathCards(i,topics)}`;
}
function specValue(g,key) {
  const label=specLabel(g,key);
  return parseFloat(label)*(label.includes('Gbps')?1000:1);
}
function specLabel(g,key) {
  const label=g[key];
  if (!label.includes('/')) return label;
  const unit=label.split(' ').at(-1);
  return Math.max(...label.split('/').map(parseFloat))+' '+unit;
}
function refreshTrend() {
  const host=app.querySelector('.trend-view');
  if (!host||host.hidden) return;
  const key=host.dataset.metric||'rate',width=key==='width';
  const max=Math.max(...timeline.map(g=>specValue(g,key)||0));
  host.innerHTML=`<div class="trend-options"><div class="explore-picks">
      <button data-trend="rate" aria-pressed="${!width}">峰值速率</button>
      <button data-trend="width" aria-pressed="${width}">信道宽度</button>
    </div><span>${width?'按最大宽度线性绘制':'速率采用对数刻度 log(1 + Mbps)'} · a/b 取较大值 · 研发中参数仅作示意</span></div>
    <div class="trend-columns">${timeline.map(g=>{
      const n=specValue(g,key),ratio=!n?0:width?n/max:Math.log1p(n)/Math.log1p(max);
      return `<button data-node="${g.id}" aria-pressed="${g===current}" aria-label="${g.name} · ${specLabel(g,key)}">
        <small>${specLabel(g,key)}</small><span><i style="--proportion:${ratio*100}%;height:var(--proportion)"></i></span><b>${g.name}</b></button>`;
    }).join('')}</div>`;
}
function compareControls(pair,differences) {
  const presets=[['ac','ax'],['ax','axe'],['ax','be'],['be','bn']];
  const controls=presets.map(([a,b])=>`<button data-pair="${a},${b}" aria-pressed="${pair[0].id===a&&pair[1].id===b}">${byId(a).name} / ${byId(b).name.replace('Wi-Fi ','')} </button>`).join('');
  const charts=['rate','width'].map(key=>{
    const values=pair.map(g=>specValue(g,key)),max=Math.max(1,...values.map(n=>n||0));
    return `<section><h3>${key==='rate'?'单链路理论峰值':'最大信道宽度'}</h3>
      ${pair.map((g,i)=>`<div><b>${g.name}</b><span><i style="width:${100*(values[i]||0)/max}%"></i></span><strong>${specLabel(g,key)}</strong></div>`).join('')}</section>`;
  }).join('');
  return `<div class="library-controls"><div class="explore-picks">${controls}</div>
    <button data-explore="differences" aria-pressed="${differences}">${icon('compare',16)}只看差异</button></div>
    <div class="comparison-bars">${charts}</div>
    ${pair.some(g=>g.id==='ab'||g.draft)?'<p class="chart-note">a/b 的峰值和宽度分别取两项较大值。研发中参数为示意，待定项不绘制长度。</p>':''}`;
}
const branchTopics={
  home:[['多台设备同时联网','ofdma'],['多房间切换','roam'],['下载速度','throughput']],
  iot:[['休眠与唤醒','twt'],['小报文并发','ofdma'],['低速率占用','legacy']],
  mmwave:[['信道宽度','wide'],['并行空间流','nss'],['频率与速率','phy']],
  vehicle:[['时延波动','uhr'],['接入等待','csma'],['多链路选择','mlo']]
};
function branchStudy(b) {
  return `<section class="branch-study"><div><small>${icon(b.icon,17)}相关原理</small>
    <div class="path-select">${branchTopics[b.id].map(([name],i)=>`<button data-use="${i}" aria-pressed="${i===0}">${name}</button>`).join('')}</div></div>
    <div class="branch-topic">${branchContent(b,0)}</div></section>`;
}
function branchContent(b,i) {
  const id=branchTopics[b.id][i][1];
  return `<a href="#features/${id}">${features[id][0]} · ${features[id][1]} ${icon('right',16)}</a>
    <p>${primers[id].intro}</p>${b.rows?'<small>借助通用 Wi-Fi 示例理解原理。下表列出该分支的标准和参数。</small>':''}`;
}
function pickExplore(button) {
  button.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===button));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#app button');
  if (!b) return;
  const {explore,library,trend,node,pair,use}=b.dataset;
  if (b.dataset.stage) selectStage(b);
  else if (library) {
    pickExplore(b);
    saveCatalog({beacon:library==='beacon'});
  } else if (trend||node) {
    if (node) {stopPlay();showEra(byId(node),false);history.replaceState(null,'','#timeline/'+node)}
    else {app.querySelector('.trend-view').dataset.metric=trend;refreshTrend()}
    if (e.detail===0) app.querySelector(node?'[data-node][aria-pressed=true]':'[data-trend][aria-pressed=true]').focus({preventScroll:true});
  } else if (pair) {
    compareIds=pair.split(',');
    updateCompare();
    if (e.detail===0) app.querySelector('[data-pair][aria-pressed=true]').focus({preventScroll:true});
  } else if (use!==undefined) {
    pickExplore(b);
    app.querySelector('.branch-topic').innerHTML=branchContent(branch,Number(use));
  } else if (explore==='trend') {
    const view=app.querySelector('.trend-view');
    view.hidden=!view.hidden;
    b.setAttribute('aria-expanded',!view.hidden);
    app.querySelector('.track-scroll').hidden=!view.hidden;
    if (view.hidden) revealSelection(false);
    else refreshTrend();
  } else if (explore==='list'||explore==='differences') {
    const pressed=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed',pressed);
    if (explore==='list') saveCatalog({compact:pressed});
    else app.querySelector('.compare-page').classList.toggle('differences',pressed);
  }
});
