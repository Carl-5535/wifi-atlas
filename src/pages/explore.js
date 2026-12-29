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
        <small>${g.draft?'草案 ':''}${specLabel(g,key)}</small><span><i style="--proportion:${ratio*100}%;height:var(--proportion)"></i></span><b>${g.name}</b></button>`;
    }).join('')}</div>`;
}
// Each study uses one scale for both rows. The specification table below
// the controls is independent of the selected teaching conditions.
const generationPairs=[['n','ac'],['ac','ax'],['ax','axe'],['ax','be'],['be','bn']];
const studyChoices={
  'n-ac':['一条空间流，每秒能送多少比特？','同为 40 MHz','提高调制阶数','再加宽到 80 MHz'],
  'ac-ax':['三份小消息，能不能一起发？','都轮流发','分频同时发','只剩一台'],
  'ax-axe':['5 GHz 拥挤时，还能去哪？','仅支持 5 GHz','双方支持 6 GHz','没有邻居线索'],
  'ax-be':['换成 Wi-Fi 7，哪个条件起了作用？','同样配置','320 MHz','再用 4096-QAM','另一链路空闲'],
  'be-bn':['平均都是 5 ms，通话就一样稳吗？','看平均','看第 99 百分位'],
  home:['客厅到卧室，怎样接力？','近处直连','隔墙太远','同信道中继','两人同时用'],
  iot:['传 20 字节，需要醒多久？','每两格醒','每四格醒','远处需重发'],
  mmwave:['宽信道遇到遮挡会怎样？','波束对准','直达被挡','找到反射路径'],
  vehicle:['两车交会，消息还来得及吗？','正常通过','相对速度翻倍','忙时再试']
};
function studyModel(key,i){
  const bar=(name,value,max,unit)=>[name,[[value,'','ok']],value+unit,max];
  const rate=(name,n,max)=>bar(name,n,max,' Mbps');
  if(key==='n-ac'){
    const tones=i===2?234:108,bits=i?8:6;
    return [[rate('40 MHz · 64-QAM',135,390),rate((i===2?80:40)+' MHz · '+2**bits+'-QAM',tones*bits*5/6/4,390)],
      i===0?'手机只能用同一档，两条链路一样快。':i===1?'每个数据子载波从装 6 比特变成 8 比特。':'除了每次装得更多，数据子载波也从 108 个增加到 234 个。',
      '单流，编码率 5/6，含保护间隔的符号长 4 μs。速率 = 数据子载波数 × 每载波比特 × 编码率 ÷ 符号时长。'];
  }
  if(key==='ac-ax'){
    const serial=(i===2?['甲']:['甲','乙','丙']).flatMap(name=>[[1,'开销','wait'],[1,name]]);
    return [[['逐台发送',serial,serial.length+' 格',6],i===0?['逐台发送',serial,'6 格',6]:
      ['OFDMA',[[2,'调度','wait'],[i===2?1:3,i===2?'甲':'甲乙丙并行']],i===2?'3 格':'5 格',6]],
      ['本例关闭空间多用户传输，两边都逐一发给手机。','分成三块后，每台占的频率变窄，发送时间拉长，但能合用一次调度。','只有一份数据时，调度开销反而多占了一格。'][i],
      '等量下行。整带发一份用 1 格，单次开销 1 格，共同调度开销 2 格，均为假设。Wi-Fi 5 也可用下行 MU-MIMO。'];
  }
  if(key==='ax-axe'){
    const five=['5 GHz',[[3,'信道忙','wait'],[1,'发']],'等 3 格',4];
    return [[five,i===0?five:['6 GHz',[[i===1?1:3,i===1?'RNR':'扫描','wait'],[1,'发']],'找 '+(i===1?1:3)+' 格',4]],
      ['接入点支持 6 GHz，手机不支持，仍要一起等。','邻居报告给出目标信道，手机可以更快地找到另一条空闲信道。','失去提示后，手机先扫优选信道。本例找网的时间抵消了少排队的好处。'][i],
      '只对照找信道或等空闲的时间，省略认证和关联。假设当地允许使用 6 GHz，目标在优选信道上。同配置的 6 和 6E 使用相同的速率公式。'];
  }
  if(key==='ax-be'){
    if(i===3)return [[['单链路',[[3,'5 GHz 忙','wait'],[1,'发']],'等 3 格',4],['多链路',[[1,'发']],'等 0 格',4]],
      '两条链路都已建立。5 GHz 忙时，这份消息可以先走空闲的 6 GHz。','假设该业务可以任选链路，忽略切换开销。这里比等待时间，不把两条链路的速率相加。'];
    const row=(bw,mcs)=>rate(bw+' MHz · MCS '+mcs,+phyRate({bw,mcs,nss:2,gi:0.8}).mbps.toFixed(1),5800);
    return [[row(80,11),row(i?320:80,i===2?13:11)],
      ['双方都只用 80 MHz 和 1024-QAM，单链路速率相同。','在 6 GHz 有足够连续频谱且双方支持时，加宽信道能装下更多数据子载波。','信号足够好时，每个数据子载波从 10 比特增加到 12 比特。'][i],
      '两条空间流，保护间隔 0.8 μs，编码率 5/6。这里只算 PHY Rate，实际传文件还要扣除开销。'];
  }
  if(key==='be-bn'){
    return [[bar('样本甲',i?54:5,54,' ms'),bar('样本乙',i?5:5,54,' ms')],
      i?'按耗时排序，第 99 个包在甲组用了 54 ms，乙组只用 5 ms。少数慢包也会让通话卡顿。':'甲组有 98 包用 4 ms、2 包用 54 ms。乙组 100 包都用 5 ms。平均值看不出差异。',
      'Wi-Fi 8 草案关注可靠性。甲乙是解释指标的两组假设样本，与两代产品没有一一对应关系，也不代表性能承诺。'];
  }
  if(key==='home'){
    const near=i===0,relay=i>=2;
    return [[[relay?'客厅 → 走廊':'客厅 → 卧室',relay?[[1,'甲'],...(i===3?[[1,'等','wait'],[1,'乙']]:[])]:[[1,'直达',near?'ok':'loss']],relay?'回程':near?'收到':'太弱',4],
      ['卧室接入',relay?[[1,'等','wait'],[1,'甲'],...(i===3?[[1,'等','wait'],[1,'乙']]:[])]:[],relay?i===3?'两人收到':'甲收到':'无中继',4]],
      ['离得近时，手机可以直接收。','隔墙后信号太弱，发了也没收到。','走廊的 Mesh 节点先收再发。同一份数据占两段空口时间。','两部手机同时有需求。这个节点在同一信道上轮流回程和转发，乙要多等一轮。'][i],
      '从左往右，每发一跳占一格。甲、乙代表两部手机的数据。假设中继只有一部无线电，同信道半双工。'];
  }
  if(key==='iot'){
    const period=i?4:2,tries=i===2?2:1;
    const slots=Array.from({length:8},(_,k)=>[1,k%period===0?'发':k%period<tries?'重':'休',k%period===0?'ok':k%period<tries?'loss':'idle']);
    return [[['传感器',slots,8/period+' 次唤醒',8],bar('活跃时间',8/period*tries,8,' 格')],
      ['醒得勤，读数送得快，也要多次开机。','把读数攒到下次再报，节省活跃时间，最新读数可能晚到。','假设远处信号弱，每次都要再发一次，节省的活跃时间被重发用掉了。'][i],
      '每次报告最新的 20 字节，发一次占一格。这里只用活跃时间估算耗电趋势，忽略休眠功耗和启动能量。'];
  }
  if(key==='mmwave'){
    return [[['路径',i===2?[[1,'发射'],[1,'反射','wait'],[1,'接收']]:[[1,'发射'],[1,i?'遮挡':'直达',i?'loss':'ok'],[1,i?'失联':'接收',i?'idle':'ok']],i===1?'中断':'可达',3],
      ['宽信道',i===1?[]:Array.from({length:4},()=>[1,'数据'] ),i===1?'没收到':'并行传送',4]],
      ['波束对准接收方，宽信道可以同时承载更多数据。','人挡住了这条方向，带宽再大也送不过去。','重新寻找方向，若墙面反射足够强，数据就能绕过遮挡。'][i],
      '上图按路径先后排列，下图四格表示频率资源。假设 60 GHz 定向通信，不推算反射损耗和实际速率。'];
  }
  const windowMs=i?50:100,done=i===2?60:40;
  return [[[ '通信范围',[[windowMs,'可通信']],windowMs+' ms',100],
    ['送达时间',[[30,'等候','wait'],[10,'发',i===2?'loss':'ok'],...(i===2?[[20,'再试','loss']]:[])],done+' ms',100]],
    ['车还在通信范围内，第一份消息赶上了。','相对速度翻倍，窗口缩短一半，只剩 10 ms 余量。','第一次没收到。等到重发完成，两车已经错过，超过窗口 10 ms。'][i],
    '假设有效路段长 2 m，相对速度从 20 变为 40 m/s。两行用同一时间轴，距离和等待时间仅用于演示。'];
}
function studyFigure(key,i,order){
  const [rows,copy,note]=studyModel(key,i);
  const lanes=order.map(j=>{
    const [name,parts,result,max]=rows[j];
    const label=generationPairs.find(pair=>pair.join('-')===key)?.[j];
    const gen=label&&key!=='be-bn'?byId(label).name+' · ':'';
    return `<div class="study-row"><b>${gen}${name}</b><div>${parts.map(([n,text,tone])=>
      `<span class="${tone||'ok'}" style="width:${100*n/max}%">${text}</span>`).join('')}</div><strong>${result}</strong></div>`;
  });
  return lanes.join('')+`<p class="study-copy">${copy}</p><small>${note}</small>`;
}
function studyView(key,reverse=false){
  if(!studyChoices[key])return '';
  const [question,...options]=studyChoices[key],order=reverse?[1,0]:[0,1];
  const saved=history.state?.view?.study??history.state?.study;
  const index=saved?.key===key&&options[saved.i]?saved.i:0;
  return `<section class="study-demo" data-study="${key}" data-reverse="${reverse}">
    <header><h3>${question}</h3><span>教学示例</span></header>
    <div class="explore-picks">${options.map((option,j)=>`<button data-setting="${j}" aria-pressed="${index===j}">${option}</button>`).join('')}</div>
    <div class="study-figure" aria-live="polite">${studyFigure(key,index,order)}</div>
  </section>`;
}
function compareStudy(pair){
  const ids=pair.map(g=>g.id);
  const found=generationPairs.find(set=>set.every(id=>ids.includes(id)));
  return found?studyView(found.join('-'),found[0]!==ids[0]):'';
}
function compareControls(pair,differences) {
  const presets=generationPairs;
  const controls=presets.map(([a,b])=>`<button data-pair="${a},${b}" aria-pressed="${pair.every(g=>g.id===a||g.id===b)}">${byId(a).name} / ${byId(b).name.replace('Wi-Fi ','')} </button>`).join('');
  const charts=['rate','width'].map(key=>{
    const values=pair.map(g=>specValue(g,key)),max=Math.max(1,...values.map(n=>n||0));
    return `<section><h3>${key==='rate'?'单链路理论峰值':'最大信道宽度'}</h3>
      ${pair.map((g,i)=>`<div><b>${g.name}</b><span><i style="width:${100*(values[i]||0)/max}%"></i></span><strong>${g.draft?'草案 ':''}${specLabel(g,key)}</strong></div>`).join('')}</section>`;
  }).join('');
  return `<div class="library-controls"><div class="explore-picks">${controls}</div>
    <button data-explore="differences" aria-pressed="${differences}">${icon('compare',16)}只看差异</button></div>
    <div class="comparison-bars">${charts}</div>
    ${pair.some(g=>g.id==='ab'||g.draft)?'<p class="chart-note">a/b 的峰值和宽度分别取两项较大值。研发中参数为示意，待定项不绘制长度。</p>':''}
    ${compareStudy(pair)}`;
}
const branchTopics={
  home:[['多台设备同时联网','ofdma'],['多房间切换','roam'],['下载速度','throughput']],
  iot:[['休眠与唤醒','twt'],['小报文并发','ofdma'],['低速率占用','legacy']],
  mmwave:[['信道宽度','wide'],['并行空间流','nss'],['频率与速率','phy']],
  vehicle:[['时延波动','uhr'],['接入等待','csma'],['多链路选择','mlo']]
};
function branchStudy(b) {
  const use=history.state?.view?.use||0;
  return `${studyView(b.id)}<section class="branch-study"><div><small>${icon(b.icon,17)}相关原理</small>
    <div class="path-select">${branchTopics[b.id].map(([name],i)=>`<button data-use="${i}" aria-pressed="${i===use}">${name}</button>`).join('')}</div></div>
    <div class="branch-topic">${branchContent(b,use)}</div></section>`;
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
  if (b.dataset.setting!==undefined){
    const host=b.closest('.study-demo'),key=host.dataset.study,i=Number(b.dataset.setting);
    pickExplore(b);
    const figure=host.querySelector('.study-figure');
    figure.innerHTML=studyFigure(key,i,host.dataset.reverse==='true'?[1,0]:[0,1]);
    markTerms(figure);
    const study={key,i},view=history.state?.view;
    history.replaceState({...history.state,study,view:view?{...view,study}:view},'');
  } else if (b.dataset.stage) selectStage(b);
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
    markTerms(app.querySelector('.branch-topic'));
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
