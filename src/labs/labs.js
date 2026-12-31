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
  const busy=legacy?pick('occupied',1):0;
  const removed=id==='bw320'&&width===320?pick('puncture',1)*2:0;
  const low=primary<channels[count/2];
  const excluded=i=>low?i>=count-removed:i<removed;
  const blocked=i=>busy===2?channels[i]===primary:busy===1&&low!==(i<count/2);
  const flags=channels.map((n,i)=>excluded(i)?'已打孔':blocked(i)?'忙':legacy&&busy===2?'等待':legacy?'本次使用':'');
  const block = `<div class="spectrum">
    <div class="scope-line"><span>${legacy?5:6} GHz</span><span>选择下方任一主 20 MHz 信道</span></div>
    <div class="spectrum-bracket"><span>${width} MHz</span></div>
    <div class="spectrum-strip ${count>8?'wide-strip':''}" style="--count:${count}">${channels.map((n,i)=>`<button data-choice="primary" data-value="${i}" class="${isPSC(n)?'preferred':''}" aria-pressed="${n===primary}" data-state="${flags[i]}" aria-label="主信道 ${n} ${isPSC(n)?'PSC':''} ${flags[i]}">${n}</button>`).join('')}</div>
    <div class="freq-cap">中心 CH ${center} · ${base+center*5} MHz</div>
    <div class="symbol-key"><span>选定的主信道</span>${legacy?'':'<span>优先扫描信道 PSC</span>'}</div></div>`;
  if(legacy){
    const used=busy===2?0:busy===1?width/2:width;
    const label=id==='bond'?'主信道和辅助信道怎样组成 40 MHz？':'同一块宽信道，这次能发多宽？';
    return experiment(label,controls+choices('occupied','本轮侦听',['全部空闲',id==='bond'?'辅助忙':'另一半忙','主信道忙'],1),
      block+measuredRows([['配置宽度',[[width,'extra']],width+' MHz'],['本次发送',[[used,'gain']],used?used+' MHz':'等待']],width,1)+
      trialNote('斜纹标出忙的信道。蓝条是配置上限，绿条是这次实际使用的连续带宽。')+
      metrics(['主信道','CH '+primary],['频块中心','CH '+center],['本次使用',used?used/20+' × 20 MHz':'等待']),
      (busy===2?'主信道忙，等下一次机会。':busy?'只使用包含主信道的那一半，从 '+width+' MHz 退到 '+used+' MHz。':'全部空闲，整块一起使用。')+
      '同一频块内换主信道，中心仍是 CH '+center+'（'+(base+center*5)+' MHz）。本例不打孔。'+(channels.at(-1)>=52?'覆盖示例 DFS 信道。':''));
  }
  const facts = metrics(['主信道','CH '+primary],['主频率',5950+primary*5+' MHz'],['PSC 匹配',isPSC(primary)?'是':'否'])+
    '<span hidden data-summary="中心 CH '+center+' · '+count+' 个频块"></span>';
  if(id==='psc') {
    const rank=pscChannels.indexOf(primary)+1;
    return experiment('只扫优先信道，哪一次能听到？',controls,block+facts,
      (rank?`CH ${primary} 在优先清单里排第 ${rank}。按编号从小到大听，若每次都能收到信标，第 ${rank} 次就能发现目标。`:
        `CH ${primary} 不在清单里。只听这 15 条会漏掉它。可扩大搜索范围，或按 <a href="#features/rnr">RNR 提示</a>直接来这里听。`)+
      '判断时看主 20 MHz 信道。换主信道不会改变整块中心。');
  }
  if(id==='band6'){
    const rooms=Math.floor(59/count),prior=Number(width<=160);
    return experiment('两家各要一条宽信道，还能分开吗？',controls,block+
      measuredRows([['原有频段',[[prior,'extra']],prior+' 条'],['加入 6 GHz',[[prior,'extra'],[rooms,'gain']],(rooms+prior)+' 条']],30)+facts+
      '<span hidden data-summary="加入后可放 '+(rooms+prior)+' 条"></span>'+trialNote('假设原有频段只剩一条可用位置（蓝色），不支持 320 MHz。绿色只数新增频谱里能同时放下的、不重叠的完整信道。'),
      '完整频谱示例有 59 个 20 MHz 频块。每 '+count+' 块组成一条，能另放 '+rooms+' 条，足够两家分开。实际可用频谱取决于当地许可和干扰。');
  }
  return experiment('屏蔽一部分频率后，还能用多少？',
    controls+(width===320?choices('puncture','远离主信道的一端',['不打孔','禁用 40 MHz','禁用 80 MHz'],1):''),
    block+(removed?trialNote('斜纹表示本次打孔。主信道不能被打孔，换到另一半时，示例会把打孔位置移到另一端。'):'')+facts+
    '<span hidden data-summary="可用 '+(count-removed)*20+' MHz"></span>',
    '名义宽度 '+width+' MHz，'+(count-removed)+' 格可用，共 '+(count-removed)*20+' MHz。'+
    (width===320?'本例只屏蔽远离主信道的边缘，不改变频块中心。可用带宽无法直接换算成吞吐量。':'选 320 MHz 可比较两种打孔范围。'));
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
  const {loads,channels,index}=acsChoice(pick('busy',0));
  return {loads,selections:[0,labState.draw??2,index],channels};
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
    if(id==='bss'){
      const selected=Math.min(pick('network',0),n-1);
      return experiment('手机显示几个名字，实际选中谁？',
        choices('n','候选数',['1 个 BSS','2 个 BSS','3 个 BSS'],1)+(n>1?choices('same','名称',['各自命名','共用 SSID']):''),
        '<div class="bss-cards">'+cards+'</div>'+metrics(['列表名称',same?1:n],['不同地址',n],['选择','…:0'+(selected+1)]),
        '选中候选 …:0'+(selected+1)+' 只表示准备尝试连接。要确认接纳，需在关联响应中核对同一个 BSSID 和状态码。下方独立例帧固定跟踪 …:01。'+(selected?'它不能证明 …:0'+(selected+1)+' 已接纳手机。':''));
    }
    return experiment('合并通告能省几次信标发送？',
      choices('n','同一无线电',['1 个 BSS','2 个 BSS','3 个 BSS'],1)+choices('multi','通告方式',['分别发送','MBSSID'],1),
      strip([['分别发',Array.from({length:n},(_,j)=>['帧 '+(j+1),'blue'])],['合并发',[['一帧带 '+n+' 个网络','green']]]])+
      '<div class="bss-cards">'+cards+'</div>'+metrics(['独立地址',n],['每周期信标',multi?1:n],['少发',multi?n-1:0]),
      n===1?'只有一个 BSS，无需合并。':multi?'示例中每周期发一次，其他网络可继承共同字段。信标本身会变长，省下的时间不能只按帧数算。':'每个网络各发一帧，各自携带完整配置。');
  }
  if(id==='compat'){
    const old=pick('legacy',1),size=[300,1500][pick('size',1)],duration=Math.ceil(size*8/24);
    const method=pick('protection',1),options=['直接发','CTS 预约','RTS / CTS'];
    const extra=[0,60,130];
    const rows=options.map((label,j)=>[label,[[extra[j],'cost'],[duration,'gain']],(duration+extra[j])+' μs']);
    return experiment('旧设备什么时候知道要等？',
      choices('legacy','网络环境',['仅 OFDM','有 11b 设备'],1)+choices('size','有效载荷',['300 字节','1500 字节'],1)+choices('protection','发送前的提醒',options,1),
      measuredRows(rows,630,method)+trialNote('橙色是预约，绿色是数据。按 24 Mbps 发数据，两种预约含间隔分别假设为 60、130 μs。')+
      labTable(['方式','谁先提醒','旧设备的依据'],options.map((name,j)=>[name,['无人','发送方','收发双方'][j],!old?'无旧设备':j?'读到预约时长':'只能靠侦听']),method)+
      metrics(['预约开销',extra[method]+' μs'],['本轮用时',duration+extra[method]+' μs'],['旧设备',!old?'无':method?'可读预约':'只侦听']),
      !old?'没有旧设备时，本例额外预约只增加用时。':!method?'旧设备可能感到信道忙，却读不懂新格式的时长。':(method===1?'发送方先用旧设备能读的格式发 CTS-to-self。':'发送方先发 RTS，接收方再回 CTS。听不到发送方的设备也可能听到回复。')+'听清预约的旧设备按时长退让，数据仍用新格式发送。');
  }
  if (id==='legacy') {
    const mixed = pick('legacy',1), size = [300,1500][pick('size',1)];
    const rates = mixed?[1,2,5.5,11,6,12,24,54]:[6,12,24,54];
    return experiment('比较发送同一份数据的空口时间',
      choices('legacy','2.4 GHz 速率集',['仅 OFDM','兼容 11b'],1)+choices('size','有效载荷',['300 字节','1500 字节'],1),
      bars(rates.map(r=>[r+' Mbps',100*size/1500/r,(size*8/r).toFixed(0)+' μs',[1,2,5.5,11].includes(r)]))+trialNote('各档共用 12,000 μs 的满格，换载荷时刻度不变。'),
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
      labTable(['通告','认证','数据套件','结果'],rows,profile)+
      steps(['要求认证',profile?'SAE':'PSK'],['要求套件',profile===2?'GCMP-256':'CCMP-128'],['两项都匹配？',rows[profile][3]==='停止'?'停止':'可尝试接入',rows[profile][3]==='停止'?'orange':'green'])+
      metrics(['共同认证',rows[profile][1]==='匹配'?(profile?'SAE':'PSK'):'无'],['共同套件',rows[profile][2]==='匹配'?(profile===2?'GCMP-256':'CCMP-128'):'无']),
      (rows[profile][1]!=='匹配'?'手机和路由器没有共同的认证方式。':rows[profile][2]!=='匹配'?'双方都能用 SAE，但手机不支持 B 要求的 GCMP-256。':'认证与数据套件都有交集，还要完成实际认证和握手。')+
      '三款手机都支持组播 CCMP-128。只有第三款还支持单播 GCMP-256。下方收发过程可对照 A、B 两份信标。');
  }
  const start=id==='wpa3'?1:0,auth=pick('auth',start),band=pick('band',start),phone=pick('phone',start);
  const modes=['WPA2-PSK','WPA3-SAE','过渡模式'];
  const outcome=(m,p)=>band&&m!==1?'不适用':m===1&&!p?'不兼容':m&&p?'SAE':'PSK';
  const method=outcome(auth,phone),sae=method==='SAE',ok=sae||method==='PSK';
  const mismatch=pick('credential',0),failed=mismatch?(sae?0:2):-1;
  const credential=choices('credential','个人口令',['一致','不一致']);
  const phases=[sae?'SAE 认证':'开放系统认证','关联','四次握手','发数据'];
  const progress=ok?steps(...phases.map((phase,j)=>[phase,failed===j?'停止':mismatch&&j>failed?'未到达':'通过',
    failed===j?'orange':mismatch&&j>failed?'idle':'green'])):'';
  const status=!ok?'无法选定认证':mismatch?(sae?'SAE 未通过':'握手未完成'):'可以传数据';
  return experiment('口令不一致，连接会停在哪一步？',
    choices('band','工作频段',['2.4 / 5 GHz','6 GHz'],start)+choices('auth','路由器模式',modes,start)+
    choices('phone','手机能力',['仅 PSK','PSK 与 SAE'],start)+
    (ok?credential:'<fieldset class="lesson-inactive" disabled>'+credential+'<p>先选择兼容的模式和手机。</p></fieldset>'),
    labTable(['路由器','仅 PSK','两者都支持'],modes.map((m,i)=>[m,outcome(i,0),outcome(i,1)]),auth)+
    progress+metrics(['可选认证',method],['本轮结果',status]),
    ({'不适用':'本例 6 GHz 个人口令网络只用 WPA3。','不兼容':'网络要求 SAE，手机只支持 PSK。',
      PSK:'开放系统认证和关联都不检查共享口令。'+(mismatch?'本例已知两端凭据不同，四次握手无法完成。只看到缺少 M4 时还不能确定原因。':'双方在四次握手中确认密钥并建立保护。'),
      SAE:(mismatch?'双方在关联前的 SAE 认证就无法确认彼此。':'先通过 SAE，再关联，仍要靠四次握手建立数据保护。')})[method]+
    '假设频段硬件可用，SAE 手机具备 H2E 和 PMF，其余条件满足。');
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
  const plans=[['普通串行',0,1200,2],['直接并发',0,600,close?1:2],['协调错开',cost,1200,2],['协调并发',cost,600,close?1:2]];
  const rates=plans.map(([,c,t,n])=>Number((12000*n/(c+t)).toFixed(1)));
  return experiment('协调花掉的时间，能换来更多交付吗？',
    choices('close','同时发送',['互不影响','一份受扰'],1)+choices('overhead','协调耗时',['80 μs','900 μs']),
    labTable(['方案','总用时','送达'],plans.map(([name,c,t,n])=>[name,(c+t)+' μs',n+' 份']))+
    bars(plans.map(([name],i)=>[name,rates[i]/40*100,rates[i]+' Mbps',i===2]))+
    '<span hidden data-summary="'+plans.map(([name],i)=>name+' '+rates[i]+' Mbps').join(' / ')+'"></span>',
    '每台各发 1500 字节，用时 600 μs。普通串行先后发，两份用 1200 μs，合计 20 Mbps。其他方案也按送达比特数除以总用时。'+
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
function linkPlan({links=1,busy=0,policy=0}={}){
  const allowed=links&&policy!==1&&policy!==2;
  const six=allowed&&(policy!==3||busy);
  const bands=[...(!busy?[5]:[]),...(six?[6]:[])];
  const label=!links?'未建立':policy===1?'未获准':policy===2?'业务受限':six?'传输中':'等轮换';
  return {bands,label,slots:bands.length?8/bands.length:null};
}
function streamsLab(id) {
  if (id==='mlo') {
    const links=pick('links',1),busy=pick('busy',0),policy=pick('policy',0);
    const {bands,label,slots}=linkPlan(labState);
    const controls=choices('policy','第二条链路',['允许并发','建立被拒','本业务仅限 5 GHz','只能轮流发']);
    return experiment('两条链路都看得见，八份数据能同时分给两条吗？',
      choices('links','连接方式',['单链路 SLO','多链路 MLO'],1)+choices('busy','5 GHz 状态',['空闲','繁忙'])+
      (links?controls:'<fieldset class="lesson-inactive" disabled>'+controls+'<p>单链路只连接 5 GHz。</p></fieldset>'),
      `<div class="paths"><div>${icon('waves',34)}<b>AP</b></div><section>${[5,6].map(freq=>
        `<div class="${bands.includes(freq)?'':'muted-path'}"><small>${freq} GHz · ${freq===6?label:busy?'繁忙':'传输中'}</small><span><i></i><i></i><i></i></span></div>`).join('')}</section><div>${icon('screen',34)}<b>STA</b></div></div>`+
      metrics(['当前可发',bands.length?bands.join(' + ')+' GHz':'无'],['发完八份',slots?slots+' 个时段':'等待']),
      (!links?'只建立 5 GHz。':['两端允许同时收发，本业务可走任一条已建立链路。','6 GHz 未获接纳，只有 5 GHz 建立成功。','两条都已建立，但该业务的 TID 只映射到 5 GHz。','两条都能用，同一时段只用一条。本例优先用空闲的 5 GHz。'][policy])+
      (busy?bands.length?'5 GHz 正忙，本轮改走 6 GHz。':'5 GHz 正忙，本轮只能等。':'假设 6 GHz 始终空闲。'));
  }
  const initial={siso:0,mimo:1}[id];
  const mode=pick('streams',initial), limit=mode?pick('limit',1):1;
  const n=mode===0||!limit?1:2;
  const targets=mode===2&&limit?2:1;
  const dimensions=choices('limit','可分离空间维度',['1','2'],1);
  const labels=['SISO','SU-MIMO','MU-MIMO'];
  return experiment('两份数据，给谁发、要几轮？',choices('streams','传输方式',labels,initial)+
    (mode?dimensions:'<fieldset class="lesson-inactive" disabled><p>单发单收固定一条流。选 MIMO 再改变路径条件。</p></fieldset>'),
    flow([mode?'两根发射天线':'单根发射天线',n+' 条空间流',targets===2?'终端 A + B':'终端 A'])+
    labTable(['方案','第一轮','第二轮'],[['SISO','A₁','A₂'],['SU-MIMO',limit?'A₁ + A₂':'A₁',limit?'完成':'A₂'],['MU-MIMO',limit?'A₁ + B₁':'A₁',limit?'完成':'B₁']],mode)+
    trialNote('字母表示手机，下标是消息编号。每条流每轮送一份。'+(!mode?'下两行假设能分开两路。':''))+
    metrics(['并行空间流',n],['同时服务终端',targets],['送完两份',3-n+' 轮']),
    !mode?'一根接收天线先后收两份。增加接收天线可提供备用观测，发送端仍只有一路。':!limit?'两条路径太相似，手机无法分开两路。'+(mode===2?'先发给 A，下一轮再发给 B。':'同一台手机分两轮收。'):mode===1?'同一台手机能分开两条流，一轮收下两份。':'同时发给两台手机，各收一份。');
}
function chipButtons(key,values,flipped){
  return '<div class="chip-buttons" style="--chips:'+values.length+'">'+values.map((v,k)=>
    '<button data-flip="'+key+'" data-index="'+k+'" aria-label="翻转第 '+(k+1)+' 位，现在为 '+v+'" aria-pressed="'+!!(flipped&(1<<k))+'">'+v+'</button>').join('')+'</div>';
}
function spreadExperiment(){
  const bit=pick('bit',0),flips=pick('flips',0);
  const ref=[1,-1,1,1,-1,1,1,1,-1,-1,-1],sent=ref.map(v=>bit?-v:v);
  const heard=sent.map((v,k)=>flips&(1<<k)?-v:v);
  const sum=heard.reduce((acc,v,k)=>acc+v*ref[k],0);
  const wrong=heard.filter((v,k)=>v!==sent[k]).length,answer=Number(sum<0);
  const signs=xs=>xs.map(v=>v>0?'+':'−');
  return experiment('翻错几个码片，接收端还认得出吗？',choices('bit','输入比特',['0','1']),
    trialNote('上一符号为正。两行从左到右一一对齐，点下排模拟干扰，再点一次恢复。')+
    '<div class="chip-label">本地参照 · 11 码片</div><div class="chip-reference">'+signs(ref).map(v=>'<b>'+v+'</b>').join('')+'</div>'+
    '<div class="chip-label">收到的序列 · 橙色为翻错</div>'+chipButtons('flips',signs(heard),flips)+
    measuredRows([['与参照同号',[[(11+sum)/2,'gain']],(11+sum)/2+' 个'],['与参照反号',[[(11-sum)/2,'cost']],(11-sum)/2+' 个']],11)+
    metrics(['翻错',wrong+' 个'],['相关和',String(sum)],['读为',String(answer)]),
    (answer===bit?'还能读对。':'已经读错。')+'同号加一，反号减一。上一符号的相关和是 +11，这次为 '+sum+'，所以判为 '+answer+'。这里只模拟正负翻转，实际还要同步。');
}
function codewordExperiment(){
  const fast=pick('fast',1),mask=pick('codebits',0);
  const before='01001100'.slice(0,fast?8:4);
  const bits=[...before].map((v,i)=>Number(v)^((mask>>i)&1));
  const base=cckSymbol(before,false).chips,now=cckSymbol(bits,false).chips;
  const count=now.filter((v,i)=>v!==base[i]).length;
  const row=chips=>chips.map((c,i)=>[['→','↑','←','↓'][c],c!==base[i]?'orange':'green']);
  return experiment('改一位信息，哪些码片会跟着转？',choices('fast','调制模式',['5.5 Mbps','11 Mbps'],1),
    trialNote('点选输入位翻转 0 和 1。箭头表示码片的相位，每转一格是 90°。')+
    chipButtons('codebits',bits,mask)+strip([['原来',row(base)],['现在',row(now)]],'compact')+
    metrics(['信息位',bits.length+' 位'],['变化',count+' / 8'],['符号率','1.375 Msym/s']),
    (count?'橙色箭头和原来不同。':'试着点第 3 位。')+'一组输入共同确定 8 个码片，不能按列直接读回比特。按偶数符号、前一相位为零计算，'+bits.length+' × 1.375 = '+bits.length*1.375+' Mbps。');
}
function cornerComparison(sizes,n){
  const angle=pick('rotation',2);
  const panels=sizes.map((size,j)=>{
    const {edge,x,y,wrong,margin}=cornerDecision(size,angle);
    const dots=Array.from({length:16},(_,k)=>plotDot(90-18*(k%4),64+18*Math.floor(k/4),'#819690',2.6)).join('');
    const rx=90+9*(x-edge),ry=64-9*(y-edge);
    const svg=lessonPlot(size+' 阶，偏转 '+angle+' 度，'+(wrong?'越界':'正确'),
      '<path d="M81 4V122 M63 4V122 M45 4V122 M22 73H106 M22 91H106 M22 109H106" stroke="#a7b7ac" stroke-dasharray="3 3"/>'+
      dots+'<circle cx="90" cy="64" r="6" fill="none" stroke="#146e60" stroke-width="2"/>'+
      plotLine([[90,64],[rx,ry]],'#b43c0c',2)+plotDot(rx,ry,'#b43c0c',4),125,120);
    return '<div aria-current="'+(n===size)+'"><b>'+size+'-QAM</b>'+svg+'<small>半格 '+concise(margin,3)+'</small><strong class="'+(wrong?'miss':'')+'">'+(wrong?'越界':'正确')+'</strong></div>';
  }).join('');
  return studioSlider('rotation','统一旋转角度',0,5,angle,angle+'°')+
    '<div class="corner-grid">'+panels+'</div>'+trialNote('每图放大右上角，绿圈是发送点，橙点是收到的位置。越过左侧虚线就会认成别的点。下方数字是统一平均功率后的半格距离。')+
    '<span hidden data-summary="'+angle+'° · '+sizes.filter(s=>cornerDecision(s,angle).wrong).length+' 种越界"></span>';
}
function modulationLab(id) {
  if (id.startsWith('qam')) {
    const sizes=[64,256,1024,4096], start=sizes.indexOf(Number(id.slice(3)));
    const n=sizes[pick('qam',start)];
    const picker='<div class="demo-view">'+demoView('qam',n)+'</div>';
    const rotation=cornerComparison(sizes,n),mapping=id==='qam64';
    return experiment(mapping?'移动一个点，横纵编码怎样变？':'同样偏一点，哪种星座先认错？',choices('qam','选点与比特',sizes.map(v=>v+'-QAM'),start),
      mapping?picker+'<details class="lab-derivation rotation-details"><summary>比较四档星座的旋转偏差</summary>'+rotation+'</details>':
        rotation+'<details class="lab-derivation iq-picker"><summary>在 '+n+' 个点中选一个，读出横纵编码</summary>'+picker+'</details>',
      `每个点代表一种幅度和相位组合。${Math.log2(n)} 个比特可表示 ${n} 种状态。相同平均功率下，阶数越高，相邻点越难区分。${toRate('mcs','查看 '+n+'-QAM 的 MCS 档位',{gen:n===4096?7:6,mcs:mcsTable.findIndex(row=>row.bits===Math.log2(n))})}`);
  }
  if(id==='dsss')return spreadExperiment();
  if(id==='cck')return codewordExperiment();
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
  const channels=band?[36,40,44,48]:[1,6,11],j=pick('channel',0),ch=channels[j];
  const frequencies=cells(channels,k=>k===j)+metrics(['主信道','CH '+ch],['中心频率',((band?5000:2407)+ch*5)+' MHz']);
  if(id==='dual'){
    const prefer=pick('prefer',0),weak=pick('weak',0),pick5=!prefer&&!weak;
    return experiment('同一个网名，手机按什么条件选？',
      choices('prefer','手机偏好',['优先 5 GHz','信号更强'])+choices('weak','5 GHz 信号',['−64 dBm','−74 dBm'])+
      choices('band','查看候选的信道',['2.4 GHz','5 GHz']),
      labTable(['同名候选','接收功率','本例选择'],[['2.4 GHz','−57 dBm',pick5?'备选':'连接'],['5 GHz',weak?'−74 dBm':'−64 dBm',pick5?'连接':'备选']],Number(pick5))+
      frequencies+'<span hidden data-summary="连接 '+(pick5?'5':'2.4')+' GHz"></span>',
      (prefer?'只比接收功率，2.4 GHz 更强。':weak?'5 GHz 低于本例的 −67 dBm 门限，回到 2.4 GHz。':'5 GHz 达到 −67 dBm 的要求，优先选它。')+'下方信道编号只用于查看频率，不改变选择策略。');
  }
  const congested=pick('congested',0),busy=congested?90:20;
  return experiment('换到 5 GHz，空闲时间会变多吗？',
    choices('band','工作频段',['2.4 GHz','5 GHz'],1)+choices('congested','5 GHz 环境',['较空','繁忙']),
    measuredRows([['2.4 GHz',[[70,'cost'],[30,'gain']],'空 30 ms'],['5 GHz',[[busy,'cost'],[100-busy,'gain']],'空 '+(100-busy)+' ms']],100,band)+
    trialNote('每段各听 100 ms，橙色忙，绿色空。各候选信道沿用本频段的示例读数。')+frequencies+
    '<span hidden data-summary="空闲 '+(band?100-busy:30)+' ms"></span>',
    '两段信号都够用。换到 5 GHz，空闲时间'+(congested?'少 20':'多 50')+' ms。要先看现场忙闲，不能只看频率高低。');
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
    note+=count===1?'接入点会在下一个 TBTT 到来前切换，无需再发 Count 为 0 的信标。例如以当前 TBTT 为 0 ms，教学日志在 80 ms 记下换台，早于下一次的 102.4 ms。仅凭公告读不出这个 80 ms。':`按 ${count} 个标称间隔计算到目标 TBTT 的跨度。信标可能推迟发送，从收到它到换台还剩多久，不能直接从 Count 得出。`;
  }
  if (active) note+=mode?'Mode 为 1，收到公告的终端须暂停发送，直到切换。':'Mode 为 0，公告未对终端发送增加限制。';
  return experiment('终端何时跟着接入点换信道？',controls,
    timeline+metrics(['当前信道','CH '+(phase===last?target:36)],[count>0?'标称间隔合计':'切换状态',wait],['终端发送',active&&mode?'暂停':'正常']),note);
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
  // Lab ownership stays stable when the reading directory changes.
  if (['rnr','fd','upr'].includes(id)) return discoveryLab(id);
  if (['rsn','wpa2','wpa3','pmf'].includes(id)) return securityLab(id);
  if (['mapc','mru','twt'].includes(id)) return schedulingLab(id);
  if (['siso','mimo','mlo'].includes(id)) return streamsLab(id);
  if (['dsss','cck','qam64','qam256','qam1024','qam4096'].includes(id)) return modulationLab(id);
  throw new Error('Missing experiment for '+id);
}
