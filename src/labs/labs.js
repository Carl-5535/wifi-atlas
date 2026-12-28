// Each diagram is a pure function of the local selections. Units shown are illustrative.
const pick = (key,i) => Number(labState[key] ?? i);
let labState = {};
function choices(key,label,items,initial=0) {
  return `<div class="choice-row" role="group" aria-label="${label}"><b>${label}</b><div>${items.map((v,i)=>`<button type="button" data-choice="${key}" data-value="${i}" aria-pressed="${pick(key,initial)===i}">${v}</button>`).join('')}</div></div>`;
}
function flow(items) {
  return `<div class="steps">${items.map((item,i)=>`${i?icon('right',16):''}<span>${item}</span>`).join('')}</div>`;
}
function metrics(...list) {
  return `<dl class="readings">${list.map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
const cells = (labels,on) => `<div class="blocks">${labels.map((label,i)=>`<span class="${on(i)?'on':''}">${label}</span>`).join('')}</div>`;
function bars(rows) {
  return `<div class="meters">${rows.map(([label,n,value,mark])=>`<div><b>${label}</b><span><i class="${mark?'mark':''}" style="width:${n}%"></i></span><strong>${value}</strong></div>`).join('')}</div>`;
}
function experiment(title,control,drawing,result) {
  return `<div class="lab-head"><h2>${icon('tune',20)}${title}</h2><button data-reset>${icon('reset',16)}重置</button></div>
  <div class="lab-controls">${control}</div>
  <div class="drawing">${drawing}</div>
  <div class="conclusion" role="status"><span>${icon('eye',19)}</span><p>${result}</p></div>`;
}

function spectrumPlan(id,s) {
  const legacy=id==='bond'||id==='wide';
  const idx=s.width??({psc:1,band6:1,bw320:3,wide:2,bond:0}[id]);
  const count=2**(idx+1),total=legacy?8:59,stride=count===16?8:count;
  const blocks=Math.floor((total-count)/stride)+1;
  const offset=Math.min(s.offset??0,blocks-1),first=(legacy?36:1)+4*offset*stride;
  const base=legacy?5000:5950,center=first+2*(count-1);
  return {legacy,count,total,blocks,stride,offset,first,center,base};
}
// Preferred scanning channels: 5 + 16n over the 59-channel 6 GHz example table.
const pscChannels=Array.from({length:15},(_,i)=>5+16*i);
// Both paths start just after the low-band Beacon. Our target transmits at
// the end of each 100 TU window. Stop at the first successful reception.
function neighborSearch(hint) {
  const target=37, path=hint?[target]:pscChannels.slice(0,pscChannels.indexOf(target)+1);
  const count=path.length,tu=count*100;
  return {path,count,tu,ms:(tu*1.024).toFixed(1)};
}
// Where a 6 GHz channel sits in the current width, or null when no shown block contains it.
// 320 MHz blocks overlap by 160 MHz, so a channel can sit in a block that starts before its own stride.
function pscPlace(ch,s=labState) {
  const count=2**((s.width??1)+1),stride=count===16?8:count,blocks=Math.floor((59-count)/stride)+1;
  const cell=(ch-1)/4,block=Math.min(Math.floor(cell/stride),blocks-1);
  return ch%4===1&&cell<block*stride+count?{block,slot:cell-block*stride}:null;
}
function spectrumLab(id) {
  const initial = {psc:1,band6:1,bw320:3,wide:2,bond:0}[id];
  const {legacy,count,blocks:blockCount,offset,first,center,base}=spectrumPlan(id,labState);
  const width=count*20;
  const channels = Array.from({length:count},(_,i)=>first+4*i);
  const primary = channels[Math.min(pick('primary',1),count-1)];
  const isPSC = n=>!legacy&&n%16===5;
  const widths=id==='bond'?[40]:legacy?[40,80,160]:[40,80,160,320];
  const controls = (id==='bond'?'':choices('width','信道宽度',widths.map(v=>v+' MHz'),initial))+
    `<div class="choice-row"><b>频块位置</b><div class="block-step"><button data-choice="offset" data-value="${offset-1}" aria-label="上一个频块" ${offset?'':'disabled'}>${icon('left',17)}</button><strong>CH ${first} – ${channels.at(-1)}</strong><button data-choice="offset" data-value="${offset+1}" aria-label="下一个频块" ${offset===blockCount-1?'disabled':''}>${icon('right',17)}</button></div></div>`;
  const block = `<div class="spectrum">
    <div class="scope-line"><span>${legacy?5:6} GHz</span><span>选择下方任一主 20 MHz 信道</span></div>
    <div class="spectrum-bracket"><span>${width} MHz</span></div>
    <div class="spectrum-strip ${count>8?'wide-strip':''}" style="--count:${count}">${channels.map((n,i)=>`<button data-choice="primary" data-value="${i}" class="${isPSC(n)?'preferred':''}" aria-pressed="${n===primary}" aria-label="主信道 ${n} ${isPSC(n)?'PSC':''}">${n}</button>`).join('')}</div>
    <div class="freq-cap">中心 CH ${center} · ${base+center*5} MHz</div>
    <div class="symbol-key"><span>选定的主信道</span>${legacy?'':'<span>优先扫描信道 PSC</span>'}</div></div>`;
  if (legacy) return experiment(id==='bond'?'绑定两个 20 MHz 信道':'主信道与宽信道中心',controls,
    block+metrics(['主信道','CH '+primary],['主频率',base+primary*5+' MHz'],['子信道',count+' × 20 MHz']),
    `将主信道从 CH ${channels[0]} 换到 CH ${channels.at(-1)}，中心仍是 CH ${center}。中心频率 = 5000 + 5 × ${center} = ${base+center*5} MHz。这里只展示 5 GHz 的 CH 36～64。${channels.at(-1)>=52?'此频块覆盖 CH 52 或更高的示例 DFS 信道，应核对当地要求。':'能否使用完整带宽还取决于终端能力和信道忙闲。'}`);
  const facts = metrics(['主信道','CH '+primary],['主频率',5950+primary*5+' MHz'],['PSC 匹配',isPSC(primary)?'是':'否']);
  if(id==='psc') {
    const rank=pscChannels.indexOf(primary)+1;
    return experiment('只扫优先信道，哪一次能听到？',controls,block+facts,
      (rank?`CH ${primary} 在优先清单里排第 ${rank}。按编号从小到大听，若每次都能收到信标，第 ${rank} 次就能发现目标。`:
        `CH ${primary} 不在清单里。只听这 15 条会漏掉它。可扩大搜索范围，或按 <a href="#features/rnr">RNR 提示</a>直接来这里听。`)+
      '判断时看主 20 MHz 信道。换主信道不会改变整块中心。');
  }
  return experiment('主信道与频块中心',controls,block+facts,
    `${isPSC(primary)?'CH '+primary+' = 5 + 16 × '+((primary-5)/16)+'，是 15 个 PSC 中的第 '+((primary-5)/16+1)+' 个。':'CH '+primary+' 不在优先扫描序列中。只扫 PSC 的终端可能错过它。'}整个频块由 ${count} 个 20 MHz 子信道组成，换主信道不会移动频块中心。这里用完整 6 GHz 频谱举例，实际部署须检查当地规则。`);
}
function discoveryLab(id) {
  if (id==='rnr') {
    const enabled = pick('broadcast',1);
    const same = pick('ssid',0);
    const high = same?'Studio':'Studio-6';
    return experiment('看到邻居记录，能确定是想找的网络吗？',
      choices('broadcast','RNR 元素',['不携带','携带'],1)+choices('ssid','网络名称',['不同名','同名']),
      labTable(['核对项','5 GHz 来源','6 GHz 目标'],[['网名','Studio',high],['接入点','AP A','AP B'],['角色',enabled?'提供线索':'没有线索','核对目标']])+
      metrics(['信道提示',enabled?'37 号':'无'],['Same SSID',enabled?same:'缺失'],['目标网名',high]),
      (enabled?(same?'同名位为 1，但两台接入点的地址不同。':'同名位为 0，仍能获知目标信道。'):'没有邻居记录就没有同名位。手机得自行扫描，才能核对右栏信息。')+
      '手机要在目标信标里确认网名、地址和接入条件。');
  }
  const start = id==='fd'?1:2;
  const {mode,step,ticks:entries,arrival,next,ready,first}=discoverySchedule(id,labState);
  const label = ['Beacon','FD','UPR'][mode];
  const plot = `<div class="time-diagram"><div class="scope-line"><span>${mode?label+' 每 '+step+' TU':'仅信标'}</span><span>信标每 100 TU</span></div><div class="time-strip">${entries.map(t=>`<i style="left:calc((100% - 26px) * ${t/100})" class="${t%100?'pulse p'+mode:'beacon'}"><small>${t}</small><button data-tick="${t}" aria-label="查看 ${t} TU 的 ${t%100?label:'Beacon'}"></button></i>`).join('')}</div><p>点选帧查看字段，不改变等待时间。</p></div>`;
  const result=first==='fd'?`${next} TU 先听到短提示。还缺完整安全信息，再等 ${ready-next} TU，从 ${ready} TU 的信标补齐。`
    :first==='upr'?`${next} TU 的广播探测响应已带齐接入信息，无需等到 100 TU 的信标。`
    :`${next} TU 先听到的就是信标，直接用这份信息核对接入条件。`;
  return experiment('等多久才能开始认证？',
    choices('mode','广播方式',['仅信标','FILS Discovery','UPR'],start)+(mode?choices('interval','示意间隔',['10 TU','20 TU'],1):''),
    plot+metrics(['等到第一帧',(next-arrival)+' TU'],['再等信标',(ready-next)+' TU'],['合计等待',((ready-arrival)*1.024).toFixed(3)+' ms']),
    result+' 只计算等到帧起点的时间，不含收帧、认证和关联。');
}
function channelScenario() {
  const loads = [[71,22,48],[15,81,36],[40,62,16]][pick('busy',0)];
  const selections = [0, labState.draw??2, loads.indexOf(Math.min(...loads))];
  return {loads,selections,channels:[1,6,11]};
}
// The lab compares occupied frequencies. Radar events belong to dfsTrail.
const dfsChannels=[36,40,44,48,52,56,60,64];
const dfsPlans=[[36,80],[36,160],[52,80]].map(([primary,width])=>{
  const first=dfsChannels.indexOf(primary);
  const range=dfsChannels.slice(first,first+width/20);
  const affected=range.filter(ch=>ch>=52);
  return {primary,width,range,affected};
});
function dfsLab(){
  const index=pick('plan',1);
  const {range,affected}=dfsPlans[index];
  const labels=dfsPlans.map(({primary,width})=>primary+' · '+width+' MHz');
  const rows=dfsPlans.map(({primary,width,range,affected})=>{
    const cells=dfsChannels.map(ch=>!range.includes(ch)?['–','outside']:
      affected.includes(ch)?['查','waiting']:['用','awake']);
    return [primary+' 号',cells,width+' MHz'];
  });
  const grid=scenarioTable(index,'每列一条 20 MHz 子信道，查表示占用且涉及 DFS',
    ['主信道',...dfsChannels],rows,'dfs-grid');
  const key='<div class="dfs-key"><span>用 · 占用，无需 DFS</span><span>查 · 占用，需 DFS</span><span>– · 未占用</span></div>';
  const result=[
    '主信道是 36 号，80 MHz 只用到 36、40、44、48 号。这四条在本例中都无需 DFS。',
    '主信道仍是 36 号。带宽加倍后，新占用的 52、56、60、64 号都涉及 DFS，所以启用前要检查雷达。',
    '同样是 80 MHz，换到 52 号后，四条子信道全部落在需要检查雷达的范围内。'
  ][index];
  return experiment('哪些子信道需要查雷达？',
    choices('plan','主信道与带宽',labels,1),
    '<div class="studio-line"><b>5 GHz · 信道编号</b><span>每格 20 MHz</span></div>'+grid+key+
    metrics(['占用范围',range[0]+'–'+range.at(-1)+' 号'],['涉及 DFS',affected.length+' / '+range.length+' 格'],['启用前检查',affected.length?'需要':'无需']),
    result);
}
function networkLab(id) {
  if (id==='bss'||id==='mbssid') {
    const n=pick('n',1)+1, same=pick('same',0), multi=pick('multi',id==='mbssid'?1:0);
    const cards = Array.from({length:n},(_,i)=>`<div><span>${icon('waves',18)} BSS ${i+1}</span><b>${same?'Studio':['Studio','Guest','IoT'][i]}</b><small>BSSID …:0${i+1}</small><em>${multi&&i?'非发送配置':'发送 Beacon'}</em></div>`).join('');
    return experiment('数一数网络和信标',
      choices('n','同一无线电',['1 个 BSS','2 个 BSS','3 个 BSS'],1)+choices('same','名称',['各自命名','共用 SSID'])+choices('multi','通告方式',['分别发送','MBSSID'],id==='mbssid'?1:0),
      `<div class="bss-cards">${cards}</div>`+metrics(['不同 SSID',same?1:n],['BSSID',n],['每周期 Beacon',multi?1:n]),
      `同一信道上存在 ${n} 个 BSS。${multi&&n>1?'其余配置被放入发送 BSSID 的信标，终端仍可区分各个 BSS。':'每个 BSS 独立发送信标。'}仅修改名称不会改变信标数量。`);
  }
  if (id==='legacy'||id==='compat') {
    const mixed = pick('legacy',1), size = [300,1500][pick('size',1)];
    const rates = mixed?[1,2,5.5,11,6,12,24,54]:[6,12,24,54];
    return experiment('比较发送同一份数据的空口时间',
      choices('legacy','2.4 GHz 速率集',['仅 OFDM','兼容 11b'],1)+choices('size','有效载荷',['300 字节','1500 字节'],1),
      bars(rates.map(r=>[r+' Mbps',100/r,(size*8/r).toFixed(0)+' μs',[1,2,5.5,11].includes(r)])),
      `图中选取部分速率，纯载荷时间 = 字节数 × 8 ÷ 速率。${mixed?'允许低速率会保留旧终端的接入机会，但慢帧占用时间更长。':'移除全部 11b 速率后，仅支持 11b 的终端无法接入。'}未计入前导、保护、竞争和重传。`);
  }
  const policy=pick('policy',2);
  const {loads,selections,channels}=channelScenario();
  const best=selections[policy];
  return experiment('比较不同选频策略',choices('policy','选频方式',['固定','随机示意','ACS 示意'],2)+choices('busy','信道环境',['环境 A','环境 B','环境 C'])+(policy===1?'<button class="reroll" data-draw>重新抽取</button>':''),
    bars(loads.map((v,i)=>['CH '+channels[i],v,v+'% 忙碌',best===i]))+metrics(['选中信道','CH '+channels[best]]),
    ['固定使用 CH 1，调整环境对它没有影响。','从三个候选信道中等概率抽取。再次抽到同一个信道也正常。','示意算法只取忙碌比例最低者。改变环境，观察它如何重新选择。'][policy]+' 这些是 2.4 GHz 的教学样本。');
}

// Keep the same units across rows, with an explicit marker for the selected case.
function labTable(head,rows,current=-1){
  return '<table class="lesson-values lab-compare"><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(([name,...values],i)=>'<tr'+(i===current?' aria-current="true"':'')+'><th scope="row">'+name+'</th>'+
      values.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function securityLab(id){
  if(id==='pmf'){
    const ap=pick('ap',2),client=pick('client',1);
    const policy=['关闭','可选','必需'];
    const outcome=(p,c)=>!p?'不启用':c?'启用':p===2?'拒绝':'不启用';
    return experiment('路由器的要求改变，哪类手机会被拒绝？',
      choices('ap','路由器策略',policy,2)+choices('client','手机支持 PMF',['否','是'],1),
      labTable(['策略','不支持','支持'],policy.map((s,p)=>[s,outcome(p,0),outcome(p,1)]),ap)+
      metrics(['具备 MFPC',Number(ap>0)],['要求 MFPR',Number(ap===2)],['这台手机',outcome(ap,client)]),
      (ap===2&&!client?'手机缺少必需的保护能力，无法关联。':ap&&client?'双方都支持，建立密钥后启用管理帧保护。':'本例允许手机在不启用 PMF 的情况下接入。')+
      '只看 2.4 / 5 GHz 的 WPA2 示例。下方可查解除认证时如何验证保护。');
  }
  if(id==='rsn'){
    const profile=pick('profile',1),device=pick('device',1);
    const names=['WPA2','WPA3 · A','WPA3 · B'];
    const clients=['仅 PSK','SAE + CCMP','SAE + 两种套件'];
    const rows=names.map((name,j)=>{
      const auth=!!j===!!device,cipher=j!==2||device===2;
      return [name,auth?'匹配':'不匹配',cipher?'匹配':'不匹配',auth&&cipher?'可继续':'停止'];
    });
    return experiment('认证方式相同，为什么还可能连不上？',
      choices('profile','路由器通告',names,1)+choices('device','手机能力',clients,1),
      labTable(['通告','认证','数据套件','结果'],rows,profile),
      (rows[profile][1]!=='匹配'?'手机和路由器没有共同的认证方式。':rows[profile][2]!=='匹配'?'双方都能用 SAE，但手机不支持 B 要求的 GCMP-256。':'认证与数据套件都有交集，还要完成实际认证和握手。')+
      '前两款手机只支持 CCMP-128，第三款还支持 GCMP-256。下方信标表列出名称与编号。');
  }
  const start=id==='wpa3'?1:0,auth=pick('auth',start),band=pick('band',start),phone=pick('phone',start);
  const modes=['WPA2-PSK','WPA3-SAE','过渡模式'];
  const outcome=(m,p)=>band&&m!==1?'不适用':m===1&&!p?'不兼容':m&&p?'SAE':'PSK';
  const method=outcome(auth,phone);
  return experiment('换频段或换手机，双方能选哪种认证方式？',
    choices('band','工作频段',['2.4 / 5 GHz','6 GHz'],start)+choices('auth','路由器模式',modes,start)+
    choices('phone','手机能力',['仅 PSK','PSK 与 SAE'],start),
    labTable(['路由器','仅 PSK','两者都支持'],modes.map((m,i)=>[m,outcome(i,0),outcome(i,1)]),auth)+
    metrics(['可选认证',method],['频段检查',band&&auth!==1?'不适用':'匹配']),
    ({'不适用':'6 GHz 个人口令网络在本例中只用 WPA3，另需 H2E 和 PMF。','不兼容':'网络要求 SAE，手机只支持 PSK。',PSK:'双方可选 PSK。共享凭据还要通过后续握手验证。',SAE:'本例支持两种方式的手机优先选 SAE。认证后还需要关联和四次握手。'})[method]+
    '这里只比较认证条件，假定频段硬件可用，支持 SAE 的手机也具备 H2E 和 PMF。');
}
function allocationTrial(mode,need){
  // One idealized unit per tile. A single-user transmission spans the whole channel.
  const groups=[Array(4).fill('A'),['A','B','C','—'],['A','B','C',need>1?'A':'—']][mode];
  const used=groups.map((x,j)=>mode===0&&j>=need?'—':x);
  const total=used.filter(x=>x!=='—').length;
  return {used,total,left:4-total};
}
function multiRuLab(){
  const policies=['单用户','OFDMA','Multi-RU'],mode=pick('ru',2),need=[1,2,4][pick('need',1)];
  const plans=policies.map((label,i)=>allocationTrial(i,need)),plan=plans[mode];
  return experiment('多给 A 一块，能多送几份数据？',
    choices('need','A 等待的数据',['1 份','2 份','4 份'],1)+choices('ru','查看分配',policies,2),
    labTable(['方案','有效承载','送达','闲置'],plans.map((p,i)=>[policies[i],p.used.join(''),p.total+' 份',p.left+' 格']),mode)+
    metrics(['A 收到',plan.used.filter(x=>x==='A').length+' 份'],['仍在排队',need+2-plan.total+' 份']),
    'B、C 各等一份。每格能送一份，横线表示没有有效数据。'+(need===1?'A 只有一份需求，额外资源不会增加交付量。':'本例允许把第 1、4 格合给 A，最多多交付一份。')+
    '单用户独占全带宽。格子只表示容量，实际组合受标准限制。');
}
function mapcLab(){
  const close=pick('close',1),cost=[80,900][pick('overhead',0)];
  const plans=[['直接并发',0,600,close?1:2],['协调错开',cost,1200,2],['协调并发',cost,600,close?1:2]];
  const rates=plans.map(([,c,t,n])=>Number((12000*n/(c+t)).toFixed(1)));
  return experiment('协调花掉的时间，能换来更多交付吗？',
    choices('close','同时发送',['互不影响','一份受扰'],1)+choices('overhead','协调耗时',['80 μs','900 μs']),
    labTable(['方案','总用时','送达'],plans.map(([name,c,t,n])=>[name,(c+t)+' μs',n+' 份']))+
    bars(plans.map(([name],i)=>[name,rates[i]/40*100,rates[i]+' Mbps',i===1])),
    '每台各发 1500 字节，用时 600 μs。实际速率按送达比特数除以总用时计算。'+
    (close?'错开能保住两份，但需要两段发送时间。':'两份本来都能收到，协调只增加了等待。')+'本例只计一轮，未计重试。');
}
function deadlineLab(){
  const drop=pick('drop',0),deadline=pick('deadline',40);
  let onTime;
  const rows=[0,1,2,3,4].map(n=>{
    const sample=tailModel(true,n);
    const late=sample.received.filter(x=>x>deadline).length;
    if(n===drop)onTime=sample.received.length-late;
    return [n+' 份',sample.p99+' ms',late+' 份',(late+n)+' / 200'];
  });
  return experiment('丢掉最慢的几份，P99 会变好吗？',
    choices('drop','末尾丢失',['0 份','1 份','2 份','3 份','4 份']),
    studioSlider('deadline','播放期限',5,120,deadline,deadline+' ms')+
    labTable(['丢失','送达 P99','迟到','没赶上'],rows,drop)+
    metrics(['送达样本',200-drop+' 份'],['按时到达',onTime+' 份']),
    '前 196 份用 8 ms，末四份原本要 108 ms。P99 只统计已送达的消息，没赶上则包含迟到和丢失。'+
    (deadline<8?'期限比最快的消息还短。':deadline<108?'最后四份无论迟到还是丢失，都赶不上播放。':'期限足够长，只有丢失的消息赶不上。'));
}
function streamsLab(id) {
  if (id==='mlo') {
    const links=pick('links',1), busy=pick('busy',0);
    return experiment('选择可用链路',choices('links','连接方式',['单链路 SLO','多链路 MLO'],1)+choices('busy','5 GHz 状态',['空闲','繁忙']),
      `<div class="paths"><div>${icon('waves',34)}<b>AP</b></div><section>${['5 GHz','6 GHz'].map((v,i)=>{
        const off=i?!links:busy;
        return `<div class="${off?'muted-path':''}"><small>${v} · ${off?(i?'未建立':'等待'):'传输中'}</small><span><i></i><i></i><i></i></span></div>`;
      }).join('')}</section><div>${icon('screen',34)}<b>STA</b></div></div>`,
      busy?(links?'5 GHz 正忙。这里的多链路设备可以继续使用 6 GHz。':'单链路终端只能等待当前信道空闲。'):(links?'示例中的两端均支持并行传输。MLO 的链路属于同一个多链路设备（MLD），同名双频网络不一定有这项能力。':'这里仅建立 5 GHz 链路。切换为多链路，再模拟 5 GHz 繁忙。'));
  }
  const initial={siso:0,mimo:1}[id];
  const mode=pick('streams',initial), limit=pick('limit',1);
  const n=mode===0||!limit?1:2;
  const targets=mode===2&&limit?2:1;
  return experiment('区分天线、空间流和用户',choices('streams','传输方式',['SISO','SU-MIMO','MU-MIMO'],initial)+choices('limit','可分离空间维度',['1','2'],1),
    flow([mode?'两根发射天线':'单根发射天线',n+' 条空间流',targets===2?'终端 A + B':'终端 A'])+metrics(['并行空间流',n],['同时服务终端',targets]),
    mode===0?'单天线只使用一条流。':!limit?'本例只有一个可用空间维度，两根天线也无法分离两条独立数据流。':mode===1?'同一个终端同时接收两条流。两端都要具备所需的天线与处理能力。':'两台终端各接收一条流，在相同的时频资源中复用空间。');
}
function modulationLab(id) {
  if (id.startsWith('qam')) {
    const sizes=[64,256,1024,4096], start=sizes.indexOf(Number(id.slice(3)));
    const n=sizes[pick('qam',start)];
    return experiment('观察星座图的密度',choices('qam','调制阶数',sizes.map(v=>v+'-QAM'),start),
      `<div class="demo-view">${demoView('qam',n)}</div>`,
      `每个点代表一种幅度和相位组合。${Math.log2(n)} 个比特可表示 ${n} 种状态。相同平均功率下，阶数越高，相邻点越难区分。${toRate('mcs','查看 '+n+'-QAM 的 MCS 档位',{gen:n===4096?7:6,mcs:mcsTable.findIndex(row=>row.bits===Math.log2(n))})}`);
  }
  if(id==='dsss') {
    const bit=pick('bit',0);
    const chips=[1,-1,1,1,-1,1,1,1,-1,-1,-1];
    return experiment('一个比特怎样展开成码片',choices('bit','输入比特',['0','1']),
      cells(chips.map(x=>(bit?-x:x)>0?'+':'−'),i=>(bit?-chips[i]:chips[i])>0)+metrics(['示例比特率','1 Mbps'],['码片速率','11 Mchip/s']),
      '这里用一对互为反相的 11 码片序列说明扩频。改变比特会翻转示意极性，码片数量不变。实机还会进行差分编码。');
  }
  if(id==='cck') {
    const fast=pick('fast',1);
    return experiment('比较 CCK 的两档速率',choices('fast','调制模式',['5.5 Mbps','11 Mbps'],1),
      cells(Array.from({length:8},(_,i)=>'b'+i),i=>fast||i<4)+metrics(['每符号有效比特',fast?8:4],['符号率','1.375 Msym/s']),
      '绿色表示当前使用的信息位，橙色标出选中的格子。两档 CCK 每符号都有 8 个码片。在相同符号率下，信息位从 4 增至 8，速率翻倍。');
  }
}
// Arrival is a zero-based button index. The drawing and narration count from 1.
function wakeSchedule(index,arrival) {
  const period=2**index,wait=(period-arrival%period)%period;
  return {period,wait,wake:arrival+wait+1};
}
function schedulingLab(id) {
  if(id==='mru')return multiRuLab();
  if(id==='twt'){
    const arrival=pick('arrival',1);
    const {period,wait,wake}=wakeSchedule(pick('period',2),arrival);
    const slots=Array.from({length:9},(_,i)=>{
      const tag=i===8?'div':'button',receive=wake===i+1;
      const state=i%period?'睡':'醒';
      const action=i===arrival?wait?'到':'收':receive?'收':i>arrival&&i<wake-1?'等':'';
      const attrs=i===8?'':`type="button" data-choice="arrival" data-value="${i}" aria-pressed="${i===arrival}" aria-label="第 ${i+1} 格到达，手机${state}"`;
      return `<${tag} ${attrs} class="${receive?'receive':''}"><small>${i+1}</small><b>${state}</b><span>${action}</span></${tag}>`;
    }).join('');
    const arrivals=[0,3,arrival];
    const totals=[0,1,2].map(i=>{
      const delays=arrivals.map(t=>wakeSchedule(i,t).wait);
      return [['每格','每 2 格','每 4 格'][i],8/(2**i)+' 格',delays.join(' / '),Math.max(...delays)+' 格'];
    });
    return experiment('三条消息，睡得久要多等几格？',choices('period','查看唤醒计划',['每格','每 2 格','每 4 格'],2),
      '<div class="studio-line"><b>点第 1～8 格移动第三条消息</b><span>虚线后是第 9 格</span></div>'+
      `<div class="wake-grid">${slots}</div>`+
      '<p class="trial-note">前两条固定在第 1、4 格到达，第三条在第 '+(arrival+1)+' 格到达。下表按这三条消息的顺序列出等待时间。</p>'+
      labTable(['周期','清醒','各等几格','最长'],totals,pick('period',2))+
      metrics(['前 8 格休眠',8-8/period+' 格'],['第三条等待',wait+' 格'],['第三条收取','第 '+wake+' 格']),
      `第 ${arrival+1} 格到达的消息`+(wait?`要等到第 ${wake} 格唤醒时才交付。`:'可以马上收取。')+
      '每次醒一格，可取走多条消息。按格的起点计时，未计争用和发送耗时。');
  }
  return mapcLab();
}
function callDelays(late) {
  return late?[5,5,5,5,5,5,5,5,5,65]:Array(10).fill(11);
}
function contextLab(id) {
  if(id==='uhr')return deadlineLab();
  if(id==='roam'){
    const position=labState.position??[0,50,100][pick('pos',1)];
    const pos=position>55?2:position>45?1:0;
    const [a,b]=roamSignal(position);
    return experiment('终端移动时的切换选择',choices('pos','终端位置',['会议室','门口','走廊'],1),
      bars([['AP A',100+a,a+' dBm',pos!==2],['AP B',100+b,b+' dBm',pos===2]]),
      pos===1?'两侧信号接近，示例终端暂时保持连接。真实漫游决策可能还会考虑滞回、负载和历史表现。':'当前倾向 AP '+(pos===0?'A':'B')+'。同名网络下改变关联 BSSID 也属于漫游。');
  }
  const band=pick('band',id==='band5'?1:0);
  return experiment('对照两个常见频段',choices('band','连接频段',['2.4 GHz','5 GHz'],id==='band5'?1:0),
    cells(band?[36,40,44,48]:[1,6,11],i=>i===0)+metrics(['示意主信道',band?'CH 36':'CH 1'],['中心频率',band?'5180 MHz':'2412 MHz']),
    '这里列出部分常用的 20 MHz 候选信道。双频能力提供更多选择，单链路终端一次使用一条链路。实际可用频率取决于监管域。');
}
// One FTM/ACK pair. Durations use ns, propagation speed is rounded to 0.30 m/ns.
function ftmLab() {
  const distance=labState.meters??[3,6,12][pick('distance',1)];
  const detour=pick('reflection',0)?3:0;
  const flight=Number(((distance+detour)/0.30).toFixed(3));
  const turnaround=40000;
  const rtt=Number((2*flight).toFixed(2));
  const total=turnaround+rtt;
  const range=Number((rtt*0.30/2).toFixed(2));
  const controls=choices('distance','设备间直线距离',['3 m','6 m','12 m'],1)+
    choices('reflection','信号路径',['直达','单程绕行 3 m']);
  const timing=`<div class="ftm-timing">
    <div class="ftm-peers"><strong>${icon('waves',24)}接入点</strong><small>一次测距示意</small><strong>手机 ${icon('phone',23)}</strong></div>
    <div class="ftm-frame"><span>t₁ 发出</span><b>FTM · ${flight} ns</b><span>t₂ 收到</span></div>
    <div class="ftm-wait">手机收发间隔　t₃ − t₂ = 40 000 ns</div>
    <div class="ftm-frame returning"><span>t₄ 收到</span><b>ACK · ${flight} ns</b><span>t₃ 发出</span></div>
    <div class="ftm-equation">RTT = (t₄ − t₁) − (t₃ − t₂)<br>${total.toLocaleString('en-US')} − 40,000 = <strong>${rtt} ns</strong></div>
  </div>`;
  return experiment('信号往返一次，距离怎么算？',controls,
    timing+metrics(['信号往返时间',rtt+' ns'],['估算距离',range+' m'],['与直线距离之差',detour?'+'+detour+' m':'0 m']),
    `手机先请求测距，接入点在后续 FTM 帧中回报 t₁、t₄。手机扣除自己的收发间隔，再用 ${rtt} ns × 0.30 m/ns ÷ 2，得到 ${range} m。${detour?'这里来回都绕了远路，测得的距离比直线距离多 3 m。':'除以 2 是因为信号走了一个来回。'} <a href="${reading.ftm[1]}" target="_blank" rel="noopener noreferrer">时序原理 ${icon('external',13)}</a>`);
}
// The last Beacon is already on the new channel. Count 0 is a separate announcement.
function csaState() {
  const phase=pick('phase',0), mode=pick('mode',1);
  const target=[44,48][pick('target',0)], anytime=pick('anytime',0);
  const counts=anytime?[null,0,null]:[null,3,2,1,null];
  const count=counts[phase], last=counts.length-1;
  return {phase,mode,target,anytime,counts,count,last,active:count!==null};
}
function csaLab() {
  const {phase,mode,target,anytime,counts,count,last,active}=csaState();
  const controls=choices('target','目标信道',['CH 44','CH 48'])+
    choices('mode','发送限制 · Mode',['0 · 不限制','1 · 暂停'],1)+
    choices('anytime','切换时机',['倒计时','Count = 0']);
  const timeline=`<div class="csa-timeline">
    <div class="scope-line"><span>5 GHz · 20 MHz</span>
      <button data-choice="phase" data-value="${phase===last?0:phase+1}" class="csa-next">${phase===last?'重新演示':'下一帧'}${icon(phase===last?'reset':'right',16)}</button>
    </div>
    <div class="csa-stages" role="group" aria-label="选择一帧 Beacon">${counts.map((n,i)=>`
      <button data-choice="phase" data-value="${i}" aria-pressed="${phase===i}" class="${i<phase?'past':''}">
        <small>${i===0?'切换前':i===last?'切换后':'Count'}</small>
        <b>${n===null?icon(i===0?'waves':'bandwidth',20):n}</b>
        <span>CH ${i===last?target:36}</span>
      </button>`).join('')}
    </div>
  </div>`;
  let wait, note;
  if (phase===0) {
    wait='未公告';
    note=`接入点还在信道 36 上发送普通信标。点「下一帧」，查看它怎样提前通知终端转到信道 ${target}。`;
  } else if (phase===last) {
    wait='已切换';
    note=`接入点已在信道 ${target} 上发出信标。这一帧不再携带 CSA，跟随切换的终端可以在新信道上收发数据。`;
  } else if (count===0) {
    wait='随时';
    note='Count 为 0 时，接入点发完这帧后随时可以切换，无法据此计算剩余时间。';
  } else {
    const intervalMs=100*1.024;
    wait=(count*intervalMs).toFixed(1)+' ms';
    note=`Count 按目标信标发送时刻（TBTT）倒数。这里的信标间隔为 100 TU（${intervalMs} ms）。`;
    note+=count===1?'接入点会在下一个 TBTT 到来前切换，无需再发 Count 为 0 的信标。':`再过约 ${count} 个间隔，接入点就会切换到信道 ${target}。`;
  }
  if (active) note+=mode?'Mode 为 1，收到公告的终端须暂停发送，直到切换。':'Mode 为 0，公告未对终端发送增加限制。';
  return experiment('终端何时跟着接入点换信道？',controls,
    timeline+metrics(['当前信道','CH '+(phase===last?target:36)],['距离切换',wait],['终端发送',active&&mode?'暂停':'正常']),note);
}
function labFor(id) {
  if (Object.hasOwn(extraLessons,id)) return extraLab(extraLessons[id]);
  if (id==='csma') return csmaLab();
  if (id==='rts') return csmaLab(true);
  if (isAggregation(id)) return aggregationLab(id);
  if (Object.hasOwn(rateLessons,id)) return rateLessons[id].diagram();
  if (Object.hasOwn(radioLessons,id)) return radioLessons[id].diagram();
  if (id==='csa') return csaLab();
  if (id==='ftm') return ftmLab();
  if (['psc','band6','bw320','wide','bond'].includes(id)) return spectrumLab(id);
  if(id==='dfs')return dfsLab();
  if (['bss','mbssid','legacy','compat','acs'].includes(id)) return networkLab(id);
  if (['uhr','roam','dual','band5'].includes(id)) return contextLab(id);
  return ({discovery:discoveryLab,security:securityLab,spatial:streamsLab,resource:schedulingLab,modulation:modulationLab,access:schedulingLab})[chapters[id][0]](id);
}
