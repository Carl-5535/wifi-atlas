// Overview pages use the same topic IDs and generation data as the lessons.
function pathLink(i,id) {
  return scenarioIds[i]==='slow'&&['phy','throughput','ampdu'].includes(id)?({phy:'#features/phy/6-80-11-2-0.8/512-8-0-100-2',throughput:'#features/throughput/512-8-0-100-2',ampdu:'#features/ampdu/512-8-0-100-2'})[id]:'#features/'+id;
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
  return branchScene(key,i,rows)+lanes.join('')+`<p class="study-copy">${copy}</p><small>${note}</small>`;
}
// A breadcrumb brings back the list snapshot. Edits on this entry take
// precedence over that snapshot until the next departure.
function studySettings(){
  const state=history.state||{},view=state.view;
  return {
    study:state.study??view?.study,
    common:state.common??view?.common,
    differences:state.differences??view?.differences??false
  };
}
function saveStudy(change){
  history.replaceState({...history.state,...change},'');
}
function studyView(key,reverse=false){
  if(!studyChoices[key])return '';
  const [question,...options]=studyChoices[key],order=reverse?[1,0]:[0,1];
  const saved=studySettings().study;
  const index=saved?.key===key&&options[saved.i]?saved.i:0;
  return `<section class="study-demo" data-study="${key}" data-reverse="${reverse}">
    <header><h3>${question}</h3><span>教学示例</span></header>
    <div class="explore-picks">${options.map((option,j)=>`<button data-setting="${j}" aria-pressed="${index===j}">${option}</button>`).join('')}</div>
    <div class="study-figure" aria-live="polite">${studyFigure(key,index,order)}</div>
    ${commonStudy(key,order)}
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
    saveStudy({study:{key,i}});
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
    else {
      app.querySelector('.compare-page').classList.toggle('differences',pressed);
      saveStudy({differences:pressed});
    }
  }
});

// Hold the traffic model constant across both sides. The preset above is independent.
const commonFields=[
  ['streams','终端能力',['1×1','2×2','4×4'],1],
  ['band','申请带宽',['20 MHz','40 MHz','80 MHz','160 MHz','320 MHz'],2],
  ['signal','信号条件',['良好','一般','较差'],0],
  ['users','活跃终端',['1 台','4 台','8 台','16 台'],0],
  ['traffic','每台业务',['大文件','小消息','实时语音'],0],
  ['busy','信道占用',['空闲','一般','拥挤'],0]
];
function generationEstimate(id,{streams=1,band=2,signal=0,users=0,traffic=0,busy=0,high=false}={}){
  const nss=[1,2,4][streams],requested=20*2**band;
  const bw=Math.min(requested,{n:40,ac:160,ax:160,axe:160,be:320,bn:320}[id]);
  const modern=id!=='n'&&id!=='ac';
  const best=id==='n'?7:id==='ac'?(bw===20?8:9):high&&(id==='be'||id==='bn')?13:11;
  const mcs=[best,5,1][signal],{bits,num,den,mod}=mcsTable[mcs];
  const rate=modern?phyRate({bw,mcs,nss,gi:0.8}).mbps:
    ({20:52,40:108,80:234,160:468}[bw]*bits*num*nss/den/4);
  const count=[1,4,8,16][users],bytes=[12000,300,160][traffic],occupied=[0,0.3,0.7][busy];
  const turn=bytes*8/rate+150,round=turn*count/(1-occupied);
  return {nss,bw,requested,mod,num,den,rate,bytes,occupied,round,goodput:bytes*8/round};
}
function commonResult(key,order,settings){
  const pair=key.split('-'),items=order.map(j=>generationEstimate(pair[j],settings));
  const max=Math.max(...items.map(x=>x.goodput)),sample=items[0];
  const rows=items.map((x,k)=>{
    const id=pair[order[k]];
    return '<article><b>'+byId(id).name+(id==='bn'?' · 沿用 7 作参照':'')+'</b><span>'+
      x.bw+' MHz'+(x.bw<x.requested?'（受限）':'')+' · '+x.nss+' 流 · '+x.mod+' '+x.num+'/'+x.den+
      '</span><span>连接速率 '+rateNumber(x.rate)+' Mbps · 一轮 '+(x.round/1000).toFixed(2)+' ms</span>'+
      '<div><i style="width:'+100*x.goodput/max+'%"></i></div><strong>每台 '+x.goodput.toFixed(2)+' Mbps</strong></article>';
  }).join('');
  const equal=items[0].rate===items[1].rate;
  const hint=key==='be-bn'?'两侧使用同一套 Wi-Fi 7 速率参数。Wi-Fi 8 草案不作速率预测，尾部等待见上方示例。':
    key==='ax-axe'?'6E 增加可用频段。同样宽度和占用下，单链路速率相同。':
    equal?'两侧在这些条件下速率相同。':'比较两侧实际用上的带宽和调制。小包用来传数据的时间短，固定开销占比更大。';
  return '<div class="common-bars">'+rows+'</div><p>'+hint+'</p><small>教学估算 · 每台轮流发 '+sample.bytes+
    ' B，每次另花 150 μs，信道有 '+Math.round(100*sample.occupied)+'% 时间被占用。每台吞吐量 = 一份数据的比特数 ÷ 全员一轮时间。按持续有数据计算，语音只模拟包长。假设都能用所选流数，信号档位指定调制和编码，保护间隔 0.8 μs。忽略重传、多用户调度和多链路。</small>';
}
function commonStudy(key,order){
  if(!key.includes('-'))return '';
  const settings=studySettings().common||{};
  const selects=commonFields.map(([name,title,options,initial])=>'<label>'+title+'<select data-common="'+name+'">'+
    options.map((label,j)=>'<option value="'+j+'"'+((settings[name]??initial)===j?' selected':'')+'>'+label+'</option>').join('')+'</select></label>').join('');
  const high=key.includes('be')?'<label><input type="checkbox" data-common="high"'+(settings.high?' checked':'')+'> 良好信号下允许 Wi-Fi 7 用 4096-QAM</label>':'';
  return '<details class="common-study"'+(settings.open?' open':'')+'><summary>同条件试算 · 换成你的终端和业务</summary>'+
    '<p>两侧同时改，观察每台分到多少。试算独立于上方示例。</p><div class="common-controls">'+selects+'</div>'+high+
    '<div class="common-result" aria-live="polite">'+commonResult(key,order,settings)+'</div></details>';
}
document.addEventListener('toggle',e=>{
  if(!e.target.matches('.common-study')||!e.target.isConnected)return;
  const common=studySettings().common;
  if(e.target.open!==!!common?.open)saveStudy({common:{...common,open:e.target.open}});
},true);
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-common]'))return;
  const host=e.target.closest('.study-demo'),common={...studySettings().common,open:true};
  host.querySelectorAll('[data-common]').forEach(el=>common[el.dataset.common]=el.type==='checkbox'?el.checked:Number(el.value));
  host.querySelector('.common-result').innerHTML=commonResult(host.dataset.study,host.dataset.reverse==='true'?[1,0]:[0,1],common);
  saveStudy({common});
});
function branchScene(key,i,rows){
  if(key.includes('-'))return '';
  const ink='#186f62',loss='#ae482c',pale='#cedbd6';
  const line=(d,color=ink,width=3,dash='')=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-dasharray="'+dash+'"/>';
  const label=(x,y,s,color='#233d39')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle">'+s+'</text>';
  const node=(x,y,color=ink,r=7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  let art,legend;
  if(key==='home'){
    const x=i?288:122,relay=i>=2;
    legend=['近处直连','直达路径被墙挡住','沿走廊分两跳转发','两人共用一条无线回程'][i];
    art=line('M12 12H348V140H12Z M180 62V140 M12 62H74 M135 62H231 M298 62H348',pale,5)+
      label(62,39,'走廊')+label(54,131,'客厅 AP')+label(311,131,'卧室')+
      (relay?line('M54 99L180 30L288 99')+node(180,30)+label(128,25,'回程')+label(235,26,'Mesh')+
      (i===3?line('M180 30L235 104',ink,2,'4 4')+node(235,104)+label(235,130,'乙'):''):
      line('M54 99H'+x,i?loss:ink,3,i?'5 5':'')+(i?label(180,104,'✕',loss):''))+
      node(54,99)+node(x,99,i===1?loss:ink)+label(x,87,'甲');
  }else if(key==='iot'){
    const slots=rows[0][1];
    let energy=6,points='M34 38',marks='';
    slots.forEach(([,name],j)=>{
      const x=34+(j+1)*37;
      if(name!=='休')energy--;
      const y=122-energy*14;
      points+=' H'+x+' V'+y;
      marks+=node(x,y,name==='重'?loss:name==='休'?pale:ink,4)+label(x,144,j+1);
    });
    legend='8 格后剩 '+energy+' / 6 份电量，重发 '+slots.filter(([,n])=>n==='重').length+' 次';
    art=label(98,22,'剩余电量（示意）')+label(16,43,6)+label(16,128,0)+
      line('M34 32V122H340',pale,2)+line(points)+marks+label(285,22,'每发一次扣 1');
  }else if(key==='mmwave'){
    const x=i?180:118,y=i?94:48;
    legend=['波束直达','行人走进直达路径','改向墙面，绕开行人'][i];
    art=line('M58 17H302',pale,7)+label(273,39,'墙面')+
      line('M34 96H326',i?pale:ink,3,'4 4')+
      line(i===2?'M34 96L180 17L326 96':i?'M34 96H164':'M34 96H326',i===1?loss:ink,5)+
      node(34,96)+node(326,96,i===1?loss:ink)+label(35,135,'发射端')+label(324,135,'接收端')+
      node(x,y-20,loss,9)+line('M'+x+' '+(y-6)+'v18m-10 16l10 -16l10 16m-20 -24h20',loss,6);
  }else{
    const deadline=rows[0][1][0][0],finish=rows[1][1].reduce((sum,[n])=>sum+n,0);
    const pos=108+144*finish/deadline;
    legend=finish+' ms 时相对移动 '+(finish*2/deadline).toFixed(1)+' m，'+(finish>deadline?'已离开范围':'仍在范围内');
    const car=(x,y,c)=>'<rect x="'+(x-20)+'" y="'+(y-12)+'" width="40" height="24" rx="7" fill="'+c+'"/>'+line('M'+(x-9)+' '+y+'h18','#fff',6);
    art='<rect x="108" y="34" width="144" height="90" fill="#dbece6"/>'+label(180,22,'相对可通信范围 2 m')+
      line('M14 79H346',pale,2,'6 4')+line('M252 33V128',loss,2,'4 4')+
      label(52,60,'甲作参照')+car(180,55,ink)+label(48,108,'乙 →')+
      line('M108 103H'+pos,ink,3)+node(108,103)+car(pos,103,finish>deadline?loss:ink)+
      label(108,144,'进入')+label(252,144,deadline+' ms 截止',loss);
  }
  return '<figure class="branch-visual"><svg role="img" aria-label="'+legend+'" viewBox="0 0 360 154">'+art+'</svg><figcaption>'+legend+'</figcaption></figure>';
}
