// Process and calculation views share navigation without changing main lab state.
// Each lesson offers only the modes it owns: the lesson's initial mode, plus any mode it lists
// as a fourth entry when a shared model has modes without a page of their own.
// Keep the established packet cases addressable as advanced modes. The default
// view isolates the decision owned by this lesson using the same frame bytes.
function focusedTrail(build,slot,label,explain){
  return (mode,condition)=>{
    const original=build(mode===slot?0:mode,mode===slot?0:condition);
    const modes=[...original.modes,label];
    if(mode!==slot)return {...original,modes};
    return {modes,conditions:[],condition:0,ledger:true,refs:original.refs,...explain(condition)};
  };
}
function identityCheck(){
  const [ask,reply]=associationTrail(0,0).steps;
  return {scope:'独立跟踪 Studio 的 …:01，不随实验中的候选改变。先看主动探测的前两帧。',figure:'从名称到具体接入点',
    steps:[
      trailStep('找网名',ask.role,'Studio','请求里的 SSID 指明要找的网名。此时还没有选定某一个接入点。',ask.frame,'ssid'),
      trailStep('核对名称',reply.role,'Studio','响应中的 SSID 与目标一致。同名的多个接入点都可能回应。',reply.frame,'ssid'),
      trailStep('认地址',reply.role,'尾字节 01','再读同一份响应的 BSSID，给这一条候选记录标上地址。',reply.frame,'bssid')],
    result:'同名的候选可以有不同地址。用 SSID 找一组网络，再用 BSSID 识别这一条记录。',limit:'这里只识别候选。要看后续接入结果，可打开主动或被动扫描的完整例帧。'};
}
function reassociationCheck(){
  const [, , , , ,request,reply]=handoffTrail(0,0).steps;
  return {scope:'手机已选定同名网络的 AP B。只截取重关联请求和回应，前置交换已完成。',figure:'原 AP A → 目标 AP B',
    steps:[
      trailStep('读原地址',request.role,'原 AP A','请求体里的 Current AP Address 指出手机原来接入的 A。',request.frame,'current'),
      trailStep('认目标',request.role,'目标 AP B','同一份请求的帧头 BSSID 是目标 B。比较它和刚才的原地址。',request.frame,'bssid'),
      trailStep('查回应',reply.role,'状态 0','B 接纳了重关联。再检查终端是否成功验证并恢复数据。',reply.frame,'status')],
    result:'目标地址发生变化且重关联被接纳。本例随后观察到 B 上的数据，确认切换完成。',limit:'两次读请求只对应一帧。完整的两种 FT 交换见 802.11r。'};
}
function suiteCheck(condition=0){
  const conditions=['企业接入','A · 手机仅 CCMP','B · 手机仅 CCMP','B · 手机支持两种'];
  if(condition){
    const profile=condition===1?'A':'B',supports=condition===3?[4,9]:[4];
    const sample=kind=>accessFrame(1,kind,profile==='B'?9:4);
    const frame=sample('beacon'),selector=key=>frame.fields.find(f=>f.key===key).octets[3];
    const cipher=selector('pairCipher'),akm=selector('akm'),ok=akm===8&&supports.includes(cipher);
    const steps=[
      trailStep('读认证','AP → 全部','AKM '+akm+' · SAE','先按列表数量找到 AKM。选择器的前三字节为 00 0F AC，最后一字节 08 表示 SAE。三种对照中的手机均支持 SAE 和必需的管理帧保护。',frame,'akm'),
      trailStep('读单播','同一份信标','类型 '+cipher+' · '+(cipher===9?'GCMP-256':'CCMP-128'),'Pairwise Cipher Count 为 1，随后只有一项。看第 4 字节。前面的 Group Data Cipher 仍为 4，组播套件不能补入单播清单。',frame,'pairCipher'),
      trailStep('求交集','手机 · 能力记录',ok?'共同类型 '+cipher:'无共同类型','手机支持的成对套件为 '+supports.join('、')+'。'+(ok?'满足本例的筛选条件，继续认证。':'双方都支持 SAE，但无法选出共同的单播套件。手机在认证前停止，没有发出关联请求。'),null,'',!ok)];
    if(ok)steps.push(trailStep('查请求','手机 → AP','选择类型 '+cipher,'假定 SAE 已通过。关联请求只列选中的套件，再核对目标 BSSID 和 AKM。是否接纳仍要看响应。',sample('assoc'),'pairCipher'));
    return {conditions,condition,steps,scope:'5 GHz · 对应参数实验的 WPA3 方案 '+profile+'。A 与 B 只改变成对套件。手机均支持组数据 CCMP-128。',
      figure:'逐项匹配认证方式与成对套件',result:ok?'两项都有交集，已看到关联请求。仅凭请求无法确认接入成功。':'B 的单播套件只有 GCMP-256。只支持 CCMP-128 的手机在本地停止，AP 没有返回拒绝码。',
      limit:'终端能力来自教学记录。匹配分支省略 SAE 消息，未验证口令或数据传输。',refs:{'Linux 6.12 · 成对套件与 AKM':wlanSource+'#L4284-L4314'}};
  }
  const [advert,join,reply]=accessTrail(2,0).steps;
  return {conditions,condition,scope:'企业网络示例。只核对公告、关联请求与关联回应。',figure:'从通告到选择',
    steps:[
      trailStep('看加密',advert.role,'CCMP','读成对数据加密套件。组数据套件在另一个字段中。',advert.frame,'pairCipher'),
      trailStep('看认证',advert.role,'802.1X','同一个 RSN 元素还列出了认证与密钥管理方式。',advert.frame,'akm'),
      trailStep('看选择',join.role,'类型 1','手机的关联请求选用公告中支持的 802.1X。若没有共同套件，就不能按这个配置继续。',join.frame,'akm'),
      trailStep('看接纳',reply.role,'状态 0','AP 接受本次关联。这条状态码不能证明用户身份验证已通过。',reply.frame,'status')],
    result:'套件有交集，双方才能按同一安全配置继续。身份验证和密钥握手另见安全专题。',limit:'固定一组匹配结果。参数实验可改变双方能力。'};
}
function contentionCheck(){
  const beacon=queueTrail(0,0).steps[0].frame;
  return {scope:'两台设备用同一类普通业务。示例省略帧时长，甲抽到 2 格，乙抽到 5 格。',figure:'两台设备争同一条信道',
    steps:[
      trailStep('听信道','甲、乙','等待空闲','先从公告读出普通队列的竞争参数。信道持续空闲达到等待要求，才开始倒数。',beacon,'ac0'),
      trailStep('退避','甲、乙','甲 0 · 乙 3','经过两个完整空闲时隙，甲先到零，乙还剩三格。'),
      trailStep('冻结','乙','保留 3 格','甲开始发送。乙检测到忙，暂停计数，不重新抽签。'),
      trailStep('继续','乙','3 → 0','本轮交换结束，乙再等够空闲间隔，继续倒数三格后尝试发送。')],
    result:'中途有人发送，剩下的格数会保留。两台设备一起归零时可能发生碰撞。',limit:'倒数来自教学记录，不能从公告直接读出。设备内部不同队列的比较见语音专题。'};
}
const trailIndex={
  rnr:['从信道提示到确认目标',rnrTrail,0],
  psc:['从扫描清单到目标信标',scanTrail,0],band6:['从低频段找到 6 GHz',bandTrail,0],
  upr:['一份响应里能读到什么？',scanTrail,1],fd:['短提示还缺什么？',scanTrail,2],
  ftm:['从四个时刻算距离',rangeTrail,0],
  csa:['切换公告与新信道',switchTrail,0,[0]],dfs:['从雷达检测记录到换台信标',switchTrail,1,[1]],band5:['两段频率怎么选',switchTrail,3,[3,2]],
  dual:['同名网络的接入选择',identityTrail,0],mbssid:['跨两个周期还原配置',identityTrail,1],
  bond:['辅助信道忙时怎样发送',widthTrail,0],wide:['宽度变化与实际发送',widthTrail,1],
  bw320:['从位图数可用频块',widthTrail,2],mru:['分配索引与用户归属',widthTrail,3],
  acs:['比较候选信道的忙时和重试',reuseTrail,0,[0]],
  legacy:['速率和成员资格',erpTrail,0],compat:['ERP 保护如何生效',erpTrail,1],
  csma:['侦听、退避与冻结',focusedTrail(queueTrail,3,'设备争用',contentionCheck),3,[3]],rts:['预约时长与超时',queueTrail,2,[2]],
  twt:['手机怎样约好唤醒时间',wakeTrail,3,[3,4]],
  dsss:['解扩和差分判决',spreadTrail,0,[0]],cck:['从相位生成码字',spreadTrail,2,[1,2]],
  ofdm:['频偏与相邻载波泄漏',leakageTrail,0],
  qam64:['64-QAM 的判决余量',evmTrail,0],qam256:['256-QAM 的判决余量',evmTrail,1],
  qam1024:['1024-QAM 的判决余量',evmTrail,2],qam4096:['4096-QAM 的判决余量',evmTrail,3],
  siso:['单路接收与分集',matrixTrail,0],mimo:['从两路观测恢复数据',matrixTrail,1],nss:['从能力表到实际流数',matrixTrail,2],
  gi:['从接收记录读 GI 和 LTF',rateTrail,0],phy:['从符号数算发送时长',rateTrail,1],
  mcs:['试发与速率回退',rateTrail,2],throughput:['链路瓶颈与排队',rateTrail,3],
  mapc:['协调开销与并发收益',coordinationTrail,0,[0,1]],uhr:['慢包与丢包的代价',coordinationTrail,2,[2]],
  wpa2:['从 PSK 到数据帧',accessTrail,0,[0]],wpa3:['SAE 与安全能力',accessTrail,1,[1]],
  rsn:['安全套件怎样选定',focusedTrail(accessTrail,5,'套件选择',suiteCheck),5,[5]],pmf:['管理帧如何受保护',accessTrail,4,[4]],
  amsdu:['子帧与重传范围',aggregateTrail,0],ampdu:['分隔符与错误恢复',aggregateTrail,1],
  blockack:['窗口与多 TID 确认',ackTrail,0],
  ofdma:['用 RU 看懂上下行分频',scheduleTrail,0,[0,2]],mu:['从反馈判断两路能否分开',scheduleTrail,3,[1,3]],
  mlo:['核对各链路的建链结果',multiLinkTrail,0,[0]],
  bss:['从 SSID 认出具体 BSS',focusedTrail(associationTrail,2,'识别网络',identityCheck),2,[2,0,1]],
  roam:['用重关联确认切换',focusedTrail(handoffTrail,2,'核对切换',reassociationCheck),2,[2]],
  ...Object.fromEntries(Object.entries(extraLessons).map(([id,p])=>[id,[id==='fourway'?'按消息编号核对四次握手':p.heading,lessonTrailBuilder(id,p),0]]))
};
function trailStep(label,role,value,note,frame=null,key='',warn=false) {
  return {label,role,value,note,frame,key,warn};
}
function trailModel(id,state={}) {
  const [heading,build,initial]=trailIndex[id];
  const mode=state.mode??initial;
  const result=build(mode,state.condition);
  const title=mode===initial?heading:result.modes[mode]+(result.calculation?' · 计算过程':' · 收发过程');
  // A new sequence always starts at its first step, even before a frame is sent.
  const index=state.index??0;
  return {...result,mode,title,index,active:result.steps[index]};
}
// Owner of a mode for the heading icon: the lesson that starts on it.
function trailTopic(id,mode) {
  const [,build,initial]=trailIndex[id];
  if(mode===initial)return id;
  return Object.keys(trailIndex).find(key=>trailIndex[key][1]===build&&trailIndex[key][2]===mode)||id;
}
// A lesson offers only its own modes. Modes of other lessons stay on their pages;
// a model used by one lesson keeps every mode.
function trailOffers(id,mode) {
  const own=trailIndex[id][3];
  return own?own.includes(mode):trailTopic(id,mode)===id;
}
function trailChoices(name,items,picked,id) {
  const indices=[...items.keys()];
  const shown=name==='mode'?(trailIndex[id][3]??indices.filter(i=>trailOffers(id,i))):indices;
  if(shown.length<2)return '';
  const buttons=list=>list.map(i=>`<button data-trail-${name}="${i}" aria-pressed="${i===picked}">${items[i]}</button>`).join('');
  return `<div class="wire-flags" role="group" aria-label="${name==='mode'?'过程选择':name==='budget'?'计算参数':'对照条件'}">${buttons(shown)}</div>`;
}
// Only named radio endpoints get device graphics. Arrows also occur in
// calculations (for example c0 → c7), where the whole label stays intact.
const trailDevices={
  AP:'router','AP A':'router','AP B':'router',STA:'phone','终端':'phone','终端 A':'phone',A:'phone',B:'phone',
  '全部':'users','组':'users','A、B':'users','链路 1':'mlo'
};
function trailParties(role) {
  const [from,arrow,to]=role.split(/ (→|↔) /);
  if(!trailDevices[from]||!trailDevices[to])return null;
  return {from,arrow,to};
}
function trailRole(role) {
  const parties=trailParties(role);
  if(!parties){
    const device=trailDevices[role.split(/[ ·]/)[0]];
    return device?icon(device,19)+role:role;
  }
  const {from,arrow,to}=parties;
  return `<span>${icon(trailDevices[from],19)}${from}</span> ${arrow} <span>${icon(trailDevices[to],19)}${to}</span>`;
}
const stepIcons={
  '能力':'waves','通告':'waves','读信标':'waves','读通告':'waves','被动监听':'waves','探测通知':'waves',
  '指定队列':'queue','累积队列':'queue','触发':'trigger','预约':'clock','倒计时':'clock','核对时长':'clock',
  '第一周期':'clock','第二周期':'clock','服务机会':'clock','扣除等待':'clock',
  'SAE':'swap','建立保护':'shield','保护要求':'shield','认证请求':'shield','认证回应':'shield',
  '主动探测':'search','信道探测':'pulse','找边界':'search','找位':'search','选信道':'search','列出 PSC':'grid','监听 CH 5':'search','读主信道':'field','核对信道':'field','低频段线索':'waves','定向监听':'search',
  '监听信标':'waves','核对主信道':'field',
  '查位图':'grid','数频块':'grid','匹配用户':'users','查用户':'users','读参数':'tune','读元数据':'field',
  '发起调度':'timeline','安排发送':'timeline','装入交换':'timeline','交换意向':'swap','内部仲裁':'compare',
  '补发':'reset','封装':'layers','查分配':'layers','数据':'layers','叠加':'layers','分离':'compare',
  '选路':'compare','选下一档':'compare','比较上限':'compare','比较分数':'compare','是否分流':'compare',
  '归一化':'calculate','加相位误差':'pulse','最近点判决':'locate','整图统计':'chart',
  '定频格':'grid','加频偏':'pulse','读相邻格':'chart','求相关':'calculate','扩频':'pulse','判决':'locate',
  '差分相位':'pulse','码字相位':'pulse','生成码片':'grid','核对速率':'speed','读功率':'chart','试发':'waves',
  '发送':'pulse','输入':'queue','接收':'chart','补整符号':'layers','发送清单':'queue','已送达':'chart',
  '应用结果':'clock','停止注入':'pause','实际使用':'eye','忙时采样':'chart','核对重试':'reset'
};
function trailStepIcon(step,calculation) {
  if(step.warn)return 'alert';
  if(stepIcons[step.label])return stepIcons[step.label];
  const parties=trailParties(step.role);
  if(parties) {
    if(parties.arrow==='↔')return 'swap';
    if(trailDevices[parties.to]==='users')return 'waves';
    return trailDevices[parties.from]==='router'?'downlink':'uplink';
  }
  return step.frame?'field':calculation?'calculate':'eye';
}
function trailButton(step,i,trail) {
  const number=String(i+1).padStart(2,'0');
  if(trail.ledger){
    const status=step.warn?' · 异常':'';
    return `<button data-trail-step="${i}" aria-pressed="${trail.index===i}" class="${step.warn?'interrupted':''}">
      <span>${icon(trailStepIcon(step,trail.calculation),15)}${number}</span>
      <b>${step.label}${step.frame?icon('field',14):''}</b><small>${step.role}</small>
      <em>${step.value}${status}</em></button>`;
  }
  const warning=step.warn?`class="interrupted" aria-label="${number} ${step.label}，异常"`:'';
  return `<button data-trail-step="${i}" aria-pressed="${trail.index===i}" ${warning}>
    <span>${icon(trailStepIcon(step,trail.calculation),15)}${number}</span>${step.label}</button>`;
}
// Extend the same walkthrough with a timing budget. No second scenario selector.
function trailBudget(id,t,state){
  const scan=id==='bss'&&t.mode!==2;
  if(!scan&&!(id==='ofdma'&&t.mode===0))return '';
  const example=studyCase(id,scan?{scan:1-t.mode,station:t.condition,silent:state.budget}:
    {miss:t.condition,payload:state.budget});
  const {label,labels,value}=example.controls.at(-1);
  const note=scan?example.stages[0][2]+' 下方从成功收到的发现帧所在轮次开始核对。':
    '每台各用一个 106-tone RU，单流 MCS 1。载荷用于估算时长，报文仍使用短样例。';
  const summary=scan?example.stats.slice(0,2):example.stats.slice(1);
  return '<div class="trail-budget"><b>'+label+'</b>'+trailChoices('budget',labels,value)+
    trailReadings(summary)+'<p>'+note+'</p><details><summary>展开时间计算和假设</summary><p>'+example.formula+' '+example.note+'</p>'+caseSources(example.sources)+'</details></div>';
}
function trailView(id,state) {
  const t=trailModel(id,state),{active:a,index,steps,mode}=t;
  const frame=a.frame,show=state.inspect&&frame;
  const field=frame?.fields.find(f=>f.key===a.key);
  const focus=field&&wireTreeModel(frame).rows.find(r=>r.f===field);
  const decoded=focus&&(focus.parts[focus.prefer]?.display||focus.display);
  return `<header><h3>${icon(trailTopic(id,mode),26)}${t.title}</h3><button class="trail-reset" data-trail-reset aria-label="重置过程">${icon('reset',15)}<span>重置<span>过程</span></span></button></header>
    <p class="wire-note">独立合成示例 · ${t.scope}</p>
    ${t.story?`<p class="wire-story"><b>主线</b>${t.story}</p>`:''}
    <div class="trail-options">${trailChoices('mode',t.modes,mode,id)}${trailChoices('condition',t.conditions,t.condition)}</div>
    ${trailBudget(id,t,state)}
    <div class="trail-canvas">
      ${t.seq?trailSequence(t):''}
      ${t.ledger?`<div class="ledger-title"><b>${t.figure}</b><small>点选步骤${steps.some(s=>s.frame)?' · '+icon('field',14)+' 可查报文':''}</small></div>`:t.figure}
      <div class="trail-route${t.ledger?' ledger-steps':''}" role="group" aria-label="按先后选择步骤">${steps.map((s,i)=>trailButton(s,i,t)).join('')}</div>
      <div class="trail-nav"><button aria-label="上一步" data-trail-move="-1" ${index===0?'disabled':''}>${icon('left',16)}</button>
        <span>${index+1} / ${steps.length}</span>
        <button aria-label="下一步" data-trail-move="1" ${index===steps.length-1?'disabled':''}>${icon('right',16)}</button>
        ${frame?`<button data-trail-inspect aria-expanded="${!!show}">${show?'收起解析':'报文解析'} · ${frame.bytes.length} B ${icon('down',14)}</button>`:t.calculation?'': `<small>${a.excerpt?'字段摘录':'此步无报文字节'}</small>`}
      </div>
      <div class="trail-detail" role="status">
        <div class="trail-stamp"><b>${trailRole(a.role)}</b><span>${a.value}</span></div>
        <p>${a.note}</p>
        ${a.excerpt?`<div class="trail-focus"><span>${icon('field',14)}${wireEscape(a.excerpt.label)}</span><code>${wireEscape(a.excerpt.raw)}</code></div>`:''}
        ${field?`<div class="trail-focus"><span>${icon('field',16)}${wireEscape(decoded.name)}</span>
          <code>${wireEscape(decoded.value)}</code>
          <span class="trail-offset">${fieldPosition(field,frame.bytes.length)}偏移 ${offsetLabel(field)}</span></div>`:''}
      </div>
    </div>
    ${show?`<div class="trail-reader">${wireInspector(frame,state.field||a.key,state.selectedOctet??a.byte,state.wirePart)}</div>`:''}
    ${t.costs?trailCosts(t):''}
    <div class="case-takeaway">${icon('info',19)}${t.result}</div>
    <p class="wire-note">${t.limit}</p>${t.basis?`<p class="wire-note"><b>查阅依据</b>　${t.basis}</p>`:''}${caseSources(t.refs)}`;
}
function handleTrail(root,el,keyboard) {
  const expanded=root.querySelector('.trail-budget details[open]');
  const host=root.querySelector('.protocol-trail'),d=el.dataset,id=root.dataset.lesson;
  if ('jumpTrail' in d) {
    host.focus({preventScroll:true});
    host.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    return;
  }
  const old=el.getBoundingClientRect().top,view=captureWire(host);
  const s=root.trail??={};
  let target;
  if (d.field||el.matches('[data-wire-select]')) {
    target=wireSelection(el,s);
    const active=trailModel(id,s).active;
    if(d.byte===undefined&&!d.at&&s.field===active.key)s.selectedOctet=active.byte;
  }
  else if ('trailInspect' in d) {
    s.inspect=!s.inspect;
    target='[data-trail-inspect]';
  } else if('trailBudget' in d){
    s.budget=Number(d.trailBudget);
    target='[data-trail-budget][aria-pressed=true]';
  } else {
    delete s.field;delete s.selectedOctet;delete s.wirePart;
    if('trailReset' in d) {
      root.trail={};
      target='[data-trail-reset]';
    } else if('trailMode' in d||'trailCondition' in d) {
      const mode='trailMode' in d;
      if(mode){
        const prior=trailModel(id,s);
        s.mode=Number(d.trailMode);
        delete s.condition;
        const next=trailModel(id,{mode:s.mode});
        const same=next.conditions.indexOf(prior.conditions[prior.condition]);
        if(same!==-1)s.condition=same;
      }
      else s.condition=Number(d.trailCondition);
      delete s.index;
      target=mode?'[data-trail-mode][aria-pressed=true]':'[data-trail-condition][aria-pressed=true]';
    } else if('trailStep' in d) {
      // Discovery steps appear both in the message diagram and in the step bar.
      // Match the control that was used, not the first copy in document order.
      s.index=Number(d.trailStep);
      const area=el.closest('.trail-seq')?'.trail-seq':'.trail-route';
      target=`${area} [data-trail-step="${s.index}"]`;
    } else if('trailMove' in d) {
      s.index=trailModel(id,s).index+Number(d.trailMove);
      target=`[data-trail-move="${d.trailMove}"]:enabled`;
    } else return;
  }
  host.innerHTML=trailView(id,root.trail);
  markTerms(host);
  if(expanded&&!('trailReset' in d))host.querySelector('.trail-budget details')?.setAttribute('open','');
  restoreWire(host,view,'trailCondition' in d);
  // Navigation stays above the variable-height explanation. At either end
  // keep focus on the other arrow without scrolling to a different control.
  if('trailStep' in d||'trailMove' in d) {
    const control=host.querySelector(target)||host.querySelector('[data-trail-move]:enabled');
    control?.focus({preventScroll:true});
    return;
  }
  positionReader(host,target,old,keyboard);
}
function trailCosts({costs,modes,mode}) {
  const max=Math.max(...costs.map(x=>x?x[0]+x[1]:0));
  return `<div class="trail-cost"><div>交付同一批 12 B 载荷 <span>首发</span><span>补发</span></div>
    ${costs.map((x,i)=>`<div class="trail-cost-row ${i===mode?'picked':''}"><b>${modes[i]}</b>${x?
      `<div aria-hidden="true"><i style="width:${100*x[0]/max}%"></i><i style="width:${100*x[1]/max}%"></i></div><span>${x[0]} + ${x[1]} B</span>`:
      '<span>无分隔符，不适用</span>'}</div>`).join('')}</div>`;
}
// Discovery walkthroughs add a message-order view: one arrow per distinct frame,
// with the steps that read that frame as chips on the arrow.
function trailSequence(t) {
  const {steps}=t,lane=frame=>frame.bytes[15]===3?'AP B · 6 GHz':'AP A · 5 GHz';
  const tickOf=frame=>{const tsf=frame.fields.find(f=>f.key==='tsf');return tsf?tsf.octets.reduceRight((v,b)=>v*256+b,0)/1024:null;};
  const rows=[];
  for(let i=0;i<steps.length;i++){
    const frame=steps[i].frame;
    if(frame){let j=i;while(j+1<steps.length&&steps[j+1].frame===frame)j++;
      rows.push({msg:true,from:lane(frame),name:frame.bytes[0]===128?'Beacon':frame.bytes[0]===80?'Probe Response':'动作帧',tick:tickOf(frame),start:i,end:j});i=j;}
    else rows.push({from:steps[i].role,label:steps[i].label,value:steps[i].value,start:i,end:i,warn:steps[i].warn});
  }
  const chip=(label,i)=>`<button type="button" data-trail-step="${i}" aria-pressed="${t.index===i}">${label}</button>`;
  return `<div class="trail-seq" role="group" aria-label="发现过程时序图：消息按步骤顺序排列，点击步骤标签跳到对应步骤">
    <div class="seq-head"><span>时刻</span><span>发送方</span><span>消息 → 终端</span></div>
    ${rows.map(r=>{
      const on=r.start<=t.index&&t.index<=r.end;
      const flow=r.msg?`<b>${r.name}</b><span class="seq-chips">${Array.from({length:r.end-r.start+1},(_,k)=>chip(steps[r.start+k].label,r.start+k)).join('')}</span>`
        :`${r.warn?icon('alert',15):''}<b>${r.label}</b><span>${r.value}</span>`;
      const from=r.msg?icon('router',15)+r.from:r.from;
      const time=r.msg&&r.tick!=null?`${r.tick} TU`:'—';
      return `<div class="seq-row ${r.msg?'msg':'note'} ${r.warn?'interrupted':''} ${on?'on':''}">
        <span class="seq-time">${time}</span><span class="seq-actor">${from}</span><div class="seq-flow">${flow}</div></div>`;
    }).join('')}</div>`;
}
function trailStrips(rows) {
  return `<div class="trail-strips">${rows.map(([label,parts])=>`<div><b>${label}</b><div>${parts.map(([text,weight=1,tone=''])=>`<span style="flex-grow:${weight}" class="${tone}">${text}</span>`).join('')}</div></div>`).join('')}</div>`;
}
function trailReadings(items) {
  return `<dl class="trail-readings">${items.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}
// Copy selected field groups without the previous FCS, always recomputing the offsets.
function trailCopy(packet,test=()=>true) {
  const out=wireFrame();
  for(const f of packet.fields) if(f.key!=='fcs'&&test(f))out.add(f.group,f.key,f.name,f.octets,f.note,f.format,f.bitBase);
  return out;
}
