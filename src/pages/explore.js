// Overview pages use the same topic IDs and generation data as the lessons.
const studyPaths=[
  ['聚合与重传','一个报文出错，为什么有时要重发八份？','八份数据一起发，能单独检查就只补漏掉的部分。共用一次校验时，可能整组都要重发。',['amsdu','ampdu','blockack','throughput','fcs','reorder','addba']],
  ['信道竞争','语音和下载争用信道，谁能先发？','语音通常等得更短，但下载也有机会先发。两台设备互相听不到时，还可能一起发、一起失败。',['csma','rts','throughput','cca','qosmap','edca','txop']],
  ['多用户传输','多台设备怎样同时收到数据？','路由器既能把频率分给不同手机，也能利用信号路径的差异，让手机共用同一段频率。',['ofdm','ofdma','mu','mru','uora','bsr','ulpower','trigger']],
  ['发现与接入','手机怎样找到网络并连上？','手机先找到信道。接下来比较两种广播方式，FD 先给线索，UPR 通常能直接给出接入条件。条件匹配后再认证、关联。',['psc','rnr','fd','upr','bss','afc']],
  ['漫游断音','从会议室走到走廊，通话为什么中断？','手机要找到新接入点，再重新接入。找得慢或重新验证花得久，都可能让通话短暂断音。',['roam','bss','rsn','neighbor','btm','ft','pmksa']],
  ['待机耗电','手机睡眠时，接入点怎样通知它取数据？','路由器可以先替手机存着消息。约好时间再取，手机能多睡一会儿，消息也可能多等一会儿。',['twt','bss','smps']],
  ['密集部署','相邻接入点共用信道时，谁需要等待？','能听见邻居时，设备会先等一等。听不见彼此时，反而可能同时发送，互相干扰。',['acs','csma','rts','mapc','color','obss']],
  ['下载慢','连接速率有 1201 Mbps，为什么下载慢？','1201 Mbps 只算传数据时的速率。等信道、等确认和补发也花时间，应用拿到的新数据就少了。',['phy','throughput','ampdu']],
  ['信号变弱','隔了一面墙，连接速率为什么降低？','信号变弱，高速发送更容易失败。换个更稳的档位、减少同时传送的数据流，有时能少重试。',['mcs','nss','mu','phy','beam']],
  ['安全接入','家庭、企业和公共热点怎样完成接入？','家庭网络常用口令，企业可以逐人验证，公共热点也可以免口令加密。先看双方都支持哪种方式。',['rsn','wpa2','wpa3','pmf','fils']],
  ['双频并发','两条链路都关联了，能同时收发吗？','连上两条链路，只说明两条路可用。能否一边发、一边收，还取决于双方的能力和时机。',['mlo','dual','throughput']],
  ['通话卡顿','平均时延很低，视频通话为什么还会卡顿？','少数消息如果来得太晚，就会错过播放时间。还要看路由器如何协调、设备等了多久。',['uhr','mapc','csma','rtwt']],
  ['双向覆盖','为什么能看到网络，消息却发不出去？','隔墙和距离会削弱信号。路由器发得远，手机未必回得去。反射还会让附近两个位置的信号强弱不同。',['pathloss','budget','fading']],
  ['邻频干扰','两家用不同信道，为什么还会互相影响？','先看各自占了哪段频率，再分别看路由器能否避让、手机能否听清，最后看接入点如何选信道。',['overlap','interference','acs']],
  ['中继降速','加了节点，为什么信号变好却更慢？','手机到节点只是第一段。数据可能需要再占一次信道，还要跟其他设备分时间。给一组人发时，副本数也会变。',['mesh','macaddr','fairness','multicast','hwmp']],
  ['传输出错','听错一部分，还能读出完整消息吗？','先看信号偏了多少。可以靠冗余纠错，或利用不同频率和天线多留一份线索。仍收不全时，再看确认和补发。',['evm','fec','dcm','stbc','retry','interleave','ehtdup']],
  ['信号变化','信号变形，手机怎么读懂，还能感知环境吗？','接收机先认出熟悉的开头，再估算沿途的变化。这个结果既能用来还原数据，也能拿来对比环境变化。',['preamble','csi','equalizer','sensing','cfo','ranging']],
  ['自动入网','没有键盘的设备怎么配网，手机又怎么挑热点？','先听网络公告。给新设备交付配置和用已有资料找热点是两种情形。接入时再看终端用了哪个地址。',['tsf','dpp','passpoint','privacy','direct','aware']],
  ['找不到 6 GHz','为什么搜不到 6 GHz 网络？','先看终端能否监听目标频段，再看它会去哪条信道听、能否收到完整公告。能看到网名后才检查接入要求。',['band6','rnr','psc','fd','upr','rsn']],
  ['已连无网','连上 Wi-Fi 为什么还不能上网？','从关联、身份和握手查到第一份成功交付的数据。无线链路可用后，地址分配或上游仍可能有问题，超出这里的无线流程。',['bss','rsn','dot1x','owe','fourway','retry']],
  ['满格仍慢','信号满格，速度为什么还很慢？','信号格只反映一侧的接收情况。先分清等了很久、经常出错还是选速过高，再看真正交付了多少。',['cca','interference','retry','autorate','throughput']],
  ['单链路忙','Wi-Fi 7 为什么没用上两条链路？','从实际建成的链路开始，再看哪些业务允许使用、是否能同时工作，以及切换需要多久。',['dual','mlo','tidmap','emlsr']],
  ['带宽缩水','320 MHz 为什么只用了一部分？','配置宽度是上限。核对主信道和禁用块，再区分整个网络能用的频谱与某台设备获分的部分。',['bw320','bond','puncture','mru']],
  ['消息晚到','待机时为什么收消息很慢？','先分清单播和组播，再看设备多久才检查缓存、能否主动触发交付，或何时到达约定窗口。',['tim','pspoll','uapsd','twt','wur']],
  ['投屏卡顿','无线投屏为何突然卡住？','先辨认实际连接和交付方式。直连和经 AP 转发都可能遇到争用。只有使用组播的流量才需要检查组播策略。',['direct','multicast','gcr','qosmap','edca','retry']],
  ['天线增多','天线翻倍为什么速度没翻倍？','能否送两路独立数据，取决于两端能力和路径能否分开。多余的天线也可用于增强同一份信号。',['mimo','nss','sounding','csi','beam','stbc']]
];
const pathSteps=[
  ['整组检查', '逐帧检查', '一次确认', '比较速度','查校验','等缺口','建立会话'],
  ['谁先发', '避免碰撞', '等待的代价','核对忙闲','看入队','看竞争','连发多久'],
  ['拆分数据', '分给多台', '共用频率', '多分一块', '自己选块','看上报','调功率','读通知'],
  ['先去哪里', '谁来指路', 'FD 先筛选', 'UPR 直接核对', '认证和关联','查频率权限'],
  ['切换耗时', '辨认同名网络', '核对接入条件','找候选','看建议','快速过渡','查缓存'],
  ['约好唤醒', '辨认信标','看接收链'],
  ['避开忙信道', '排队等待', '隐藏节点', '协调发送','认出邻居','判断门限'],
  ['看连接速率', '看下载速度', '少补发数据'],
  ['调整档位', '减少并行流', '区分信号', '换算速率','调相位'],
  ['选接入方式', '确认密钥', '提前验证', '保护通知','快速接入'],
  ['看链路', '分清双频', '看实际速度'],
  ['找迟到消息', '错开发送', '查看等待', '约好时段'],
  ['看墙损', '核对上下行', '看反射'],
  ['比频谱', '看收发', '选信道'],
  ['数转发', '认地址', '分时间', '数副本','找路径'],
  ['量偏差', '补错位', '分频率', '用两路', '再确认','分散错误','看副本'],
  ['找起点', '测变化', '还原数据', '对比环境','校频偏','看测距'],
  ['听公告', '交配置', '选热点', '看地址','设备建组','发现服务'],
  ['频段条件','邻居指路','扫描范围','短提示','完整公告','接入条件'],
  ['确认关联','看安全条件','企业身份','免口令加密','密钥就绪','数据确认'],
  ['等空闲','查干扰','查补发','看选速','有效交付'],
  ['双频能力','建立链路','筛选可用链路','查看切换'],
  ['数频块','看主信道','去掉受扰段','用户分配'],
  ['谁有消息','传统取件','主动触发','周期唤醒','低功耗守听'],
  ['连接方式','核对收件人','组播可靠性','业务分类','排队机会','重试代价'],
  ['路径分离','流数上限','训练探测','看反馈','集中信号','多一份线索']
];
function pathLink(i,id) {
  return scenarioIds[i]==='slow'&&studyPaths[i][3].includes(id)?({phy:'#features/phy/6-80-11-2-0.8/512-8-4-100-2',throughput:'#features/throughput/512-8-4-100-2',ampdu:'#features/ampdu/512-8-4-100-2'})[id]:'#features/'+id;
}
function pathContent(i) {
  const [,question,text,topics]=studyPaths[i];
  return `<h2>${question}</h2><p>${text}</p><div class="path-links">${topics.map((id,j)=>`<a href="${pathLink(i,id)}"><small>${pad(j+1)}</small><b>${icon(id,18)}${features[id][0]}</b><span>${pathSteps[i][j]}</span>${icon('right',14)}</a>`).join('')}</div>${typeof storyPathLink==='function'?storyPathLink(i):''}`;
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
  const {explore,path,library,trend,node,pair,use}=b.dataset;
  if (path!==undefined) {
    pickExplore(b);
    saveCatalog({path:Number(path),explicit:true});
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
