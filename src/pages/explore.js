// Overview pages use the same topic IDs and generation data as the lessons.
const studyPaths=[
  ['聚合与重传','一个报文出错，为什么有时要重发八份？','用同一批报文比较整帧重传和选择性补发，再看应用层速率。',['amsdu','ampdu','blockack','throughput']],
  ['信道竞争','语音和下载争用信道，谁能先发？','对照 WMM 的两套队列，再看两个终端互相听不到时怎样碰撞和重试。',['csma','rts','throughput']],
  ['多用户传输','多台设备怎样同时收到数据？','从子载波叠加开始，比较频率分配和空间复用，再跟踪上行触发和多站确认。',['ofdm','ofdma','mu','mru']],
  ['发现与接入','手机怎样找到网络并连上？','从 6 GHz 的扫描信道和邻居提示追到发现帧，再用 BSS 示例核对认证和关联。',['psc','rnr','fd','upr','bss']],
  ['漫游断音','从会议室走到走廊，通话为什么中断？','分别改变候选信道、切换建议和快速过渡，定位扫描与重新接入的耗时。',['roam','bss','rsn']],
  ['待机耗电','手机睡眠时，接入点怎样通知它取数据？','对照唤醒周期与数据到达时刻，检查等待时间和唤醒次数。',['twt','bss']],
  ['密集部署','相邻接入点共用信道时，谁需要等待？','先比较各信道的忙碌程度，再检查退避、隐藏节点和协同调度。',['acs','csma','rts','mapc']],
  ['下载慢','连接速率有 1201 Mbps，为什么下载慢？','固定 Wi-Fi 6、80 MHz、MCS 11、两条流和 0.8 μs GI，比较物理层速率与应用吞吐量。',['phy','throughput','ampdu']],
  ['信号变弱','隔了一面墙，连接速率为什么降低？','比较相同带宽下两档 MCS 的试发结果，检查信噪比、空间流与探测反馈。',['mcs','nss','mu','phy']],
  ['安全接入','家庭、企业和公共热点怎样完成接入？','从 RSN 的套件选择跟到 EAPOL 握手，比较 SAE、企业认证、OWE 与管理帧保护。',['rsn','wpa2','wpa3','pmf']],
  ['双频并发','两条链路都关联了，能同时收发吗？','核对每条链路的关联状态、业务映射和 EMLSR 模式，再用收发时间判断是否重叠。',['mlo','dual','throughput']],
  ['通话卡顿','平均时延很低，视频通话为什么还会卡顿？','把四份慢包中的三份改成丢失，再看 P99、按时送达率和多接入点协调成本。',['uhr','mapc','csma']]
];
function pathContent(i) {
  const [,question,text,topics]=studyPaths[i];
  const link=id=>scenarioIds[i]==='slow'?({phy:'#features/phy/6-80-11-2-0.8/512-8-4-100-2',throughput:'#features/throughput/512-8-4-100-2',ampdu:'#features/ampdu/512-8-4-100-2'})[id]:'#features/'+id;
  return `<h2>${question}</h2><p>${text}</p><div class="path-links">${topics.map((id,j)=>`<a href="${link(id)}"><small>${pad(j+1)}</small>${icon(id,18)}${features[id][0]} ${icon('right',14)}</a>`).join('')}</div>`;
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
    <p>${features[id][3]}</p>${b.rows?'<small>借助通用 Wi-Fi 示例理解原理。下表列出该分支的标准和参数。</small>':''}`;
}
function pickExplore(button) {
  button.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===button));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#app button');
  if (!b) return;
  const {explore,path,library,trend,node,pair,use}=b.dataset;
  if (path!==undefined) {
    pickExplore(b);
    saveCatalog({path:Number(path)});
    app.querySelector('.path-content').innerHTML=pathContent(Number(path));
  } else if (library) {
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
