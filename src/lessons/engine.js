// All three reading levels draw from the same model. The primer and trace
// use fixed inputs, so exploring either leaves the live experiment untouched.
const extraLessons={...airLessons,...signalLessons,...serviceLessons,...mechanismLessons,...conceptLessons};
const extraRefs={
  ...mechanismRefs,...conceptRefs,
  preamble:['MathWorks · 非 HT 前导结构','https://www.mathworks.com/help/wlan/gs/non-ht-ppdu-structure.html'],
  stbc:['MathWorks · 正交空时编码矩阵','https://www.mathworks.com/help/comm/ref/comm.ostbcencoder-system-object.html'],
  radiotap:['Radiotap · HE 字段','https://radiotap.org/fields/HE'],
  mac:['IEEE 802.11-2024 · MAC 与 PHY','https://standards.ieee.org/ieee/802.11/10548/'],
  htCode:['IEEE 802.11n-2009 · HT','https://standards.ieee.org/ieee/802.11n/3952/'],
  he:['IEEE 802.11ax-2021 · HE','https://standards.ieee.org/ieee/802.11ax/7180/'],
  eht:['IEEE 802.11be-2024 · EHT','https://standards.ieee.org/ieee/802.11be/7516/'],
  rf:['Cisco · 射频与信道规划','https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/technical-reference/wireless-rf-reference-guide.html'],
  link:['Cisco · 双向链路预算','https://www.cisco.com/c/en/us/td/docs/wireless/technology/mesh/7-3/design/guide/Mesh/Mesh_chapter_0100.html'],
  loss:['ITU-R P.525-5 · 自由空间衰减','https://www.itu.int/rec/R-REC-P.525/en'],
  fair:['USENIX ATC 2017 · 空口调度实验','https://www.usenix.org/conference/atc17/technical-sessions/presentation/hoilan-jorgesen'],
  mesh:['Cisco · 同频无线回程示例','https://www.cisco.com/en/US/docs/solutions/Enterprise/Mobility/emob30dg/WiMesh.html'],
  address:['MathWorks · 802.11 MAC 帧结构','https://www.mathworks.com/help/wlan/gs/wlan-mac-frame-structure.html'],
  multicast:['RFC 9119 · 第 3、4 节','https://www.rfc-editor.org/rfc/rfc9119.html#section-3'],
  beacon:['MathWorks R2023b · 信标与时间单位','https://www.mathworks.com/help/releases/r2023b/pdf_doc/wlan/wlan_ug.pdf#page=134'],
  recover:['MathWorks · HE 接收步骤','https://www.mathworks.com/help/wlan/ug/recovery-procedure-for-an-802-11ax-packet.html'],
  coding:['MathWorks · HE SU 参数','https://www.mathworks.com/help/wlan/ref/wlanhesuconfig.html'],
  paths:['MathWorks · 多径叠加与频率响应','https://www.mathworks.com/help/comm/ref/wirelesschanneldesigner-app.html'],
  evm:['MathWorks · EVM 归一化','https://www.mathworks.com/help/comm/ref/comm.evm-system-object.html'],
  random:['IEEE · UORA 退避研究','https://ieeexplore.ieee.org/abstract/document/9669929'],
  heRandom:['IEEE 802.11be-2024 · HE 用户表 9-46j、图 9-90h','https://ieeexplore.ieee.org/document/11090080'],
  rtwt:['Cisco · Wi-Fi 7 受限唤醒','https://www.cisco.com/c/en/us/products/collateral/networking/wireless/wifi7-future-of-wireless-dg.html'],
  dpp:['Wi-Fi Easy Connect · DPP 过程','https://source.android.com/docs/core/connect/wifi-easy-connect'],
  passpoint:['Passpoint · ANQP 匹配示例','https://source.android.com/docs/core/connect/wifi-passpoint'],
  privacy:['IEEE 802.11bh-2024 · 变化地址','https://standards.ieee.org/ieee/802.11bh/10525/'],
  sensing:['IEEE 802.11bf-2025 · 无线感知','https://standards.ieee.org/ieee/802.11bf/11574/'],
  bfLog:['802.11bf 测量示例 · 图 6','https://arxiv.org/pdf/2207.04859#page=9'],
  measurements:['IEEE TGbf · 测量建立与反馈','https://ieee802.org/11/Reports/tgbf_update.htm']
};
function extraTopic(p) {
  return [p.name,p.title,p.term+'。'+p.body,p.application,p.gen||[],p.term+' '+p.tags];
}
function extraPrimer(p) {
  return primer(p.intro,p.question,p.introChoices??p.options,
    i=>p.introScene?p.introScene(i):p.run(i,p.setting),...p.more,p.introStart??p.start??1);
}
function extraExample(p) {
  return [p.heading,p.scope,p.example,p.limit,p.refs[0]];
}
function lessonResult(label,guide,diagram,result,reason,stats,math,trace) {
  return {label,guide,diagram,result,reason,stats,math,trace};
}
function lessonFigure(m) {
  return `<div class="brief-board lesson-chart"><div class="brief-key"><b>${m.label}</b><span>${m.guide}</span></div>${m.diagram}</div>`;
}
// Each row shares the same origin and scale. Segment lengths come from unrounded values.
function measuredRows(rows,scale,selected=-1,marker=null){
  const mark=marker===null?'':'<span class="scale-mark" style="left:'+100*marker/scale+'%"></span>';
  return '<div class="trial-scale">'+rows.map(([label,parts,value],j)=>{
    const bars=parts.map(([amount,tone])=>'<i class="'+tone+'" style="width:'+100*amount/scale+'%"></i>').join('');
    return '<div'+(j===selected?' aria-current="true"':'')+'><span>'+label+'</span>'+
      '<div aria-hidden="true">'+bars+mark+'</div><strong>'+value+'</strong></div>';
  }).join('')+'</div>';
}
function trialNote(text){
  return '<p class="trial-note">'+text+'</p>';
}
// Fixed, integer inputs only. The selected scenario stays in browser history.
function lessonSettings(p,key){
  const parts=key?.split('-');
  const erasure=p===signalLessons.fec&&parts?.length===3;
  if(!parts||(!erasure&&parts.length!==(p.second?3:2))||parts.some(s=>!/^\d{1,4}$/.test(s)))return {};
  const [variant,setting,secondary]=parts.map(Number);
  const [min,max]=p.range||[0,p.values.length-1];
  if(variant>=p.options.length||setting<min||setting>max||p.second&&secondary>=p.second[1].length)return {};
  if(erasure)return secondary<=2?{variant,setting,erasure:secondary}:{};
  return p.second?{variant,setting,secondary}:{variant,setting};
}
function saveLessonSettings(id){
  const p=extraLessons[id];
  if(!p)return;
  const values=[p.start??1,p.setting],current=[pick('variant',p.start??1),pick('setting',p.setting)];
  if(p.second){values.push(p.second[2]);current.push(pick('secondary',p.second[2]))}
  if(p===signalLessons.fec&&pick('erasure',0))current.push(pick('erasure',0));
  const suffix=current.every((x,j)=>x===values[j])?'':'/'+current.join('-');
  const hash='#features/'+id+suffix;
  if(location.hash!==hash)history.replaceState(history.state,'',hash);
}
// Only compare observations that use the same inputs. The primer keeps its fixed illustration.
function trialFigure(p,i,v,m){
  const table=(headers,rows,current=i)=>labTable(headers,rows,current);
  const modes=fn=>p.options.map((name,j)=>fn(p.run(j,v),name,j));
  const settings=fn=>p.values.map((name,j)=>fn(p.run(i,j),name,j));
  const stat=(x,k)=>x.stats[k][1];
  const note=trialNote;
  if(p===airLessons.retry){
    return table(['首次交换','发送','去重','交付'],modes((x,name)=>[name,stat(x,0),stat(x,2),x.result.replace('交付 ','')]))+
      note('数据没到和回话没到，发送方看到的都是超时。假定若有第二次机会就能成功。');
  }
  if(p===airLessons.fairness){
    return table(['分配','快端','慢端','总速率'],modes((x,name)=>[name,stat(x,0),stat(x,1),stat(x,2)]))+
      note('同样的 24 ms，快端（绿）和慢端（蓝）各送到几份？每份 1500 字节。')+
      measuredRows(modes((x,name)=>[name,[[x.fast,''],[x.slow,'extra']],x.fast+' + '+x.slow+' 份']),12,i);
  }
  if(p===airLessons.interference){
    return table(['邻居位置','路由器','手机'],settings((x,name)=>[name,stat(x,0)==='2 格'?'先等候':'直接发',x.trace[2][2]]),v)+
      note('路由器先判断能不能发，手机再判断听不听得清。两端的位置不同，看到的干扰也不同。');
  }
  if(p===airLessons.macaddr){
    return table(['方向','方向位','手机位置','帧头'],modes((x,name,j)=>{
      const {route,phone}=frameAddresses(j,v);
      return [name,stat(x,0),'地址 '+(route.indexOf(phone)+1),stat(x,2)];
    }))+note('方向位依次为 To DS 和 From DS。每格是一个 6 字节地址。桥接时多出一块，位于序列控制之后。')+
      strip([['地址',frameAddresses(i,v).route.map((x,j)=>[x,j===3?'orange':'green'])]]);
  }
  if(p===airLessons.overlap){
    const gap=Math.abs([2,6,11][i]-v);
    return table(['邻居','中心频率','重叠比例'],modes((x,name)=>[name,stat(x,1),stat(x,2)]))+
      note('两个中心每隔一个信道号就相距 5 MHz。橙色表示两段 20 MHz 频带的交集。')+
      measuredRows([20,15,10,5,0].map((w,j)=>[j===4?'差 4 号以上':'差 '+j+' 号',[[w,'cost']],w+' MHz']),20,Math.min(4,gap));
  }
  if(p===signalLessons.equalizer){
    const h=[.25,.5,1][v];
    return steps(['发训练值','2'],['收到',String(2*h),'blue'],['估计增益',2*h+' ÷ 2 = '+h,'green'])+
      table(['增益','直接读','校正后','校正误差'],settings((x,name,j)=>{
      const corrected=p.run(1,j);
      return [name,stat(p.run(0,j),1),stat(corrected,1),stat(corrected,2)];
    }),v)+note('原值是 4，接收时都多了 0.1。增益越小，除回去时连这 0.1 也会被放大。');
  }
  if(p===signalLessons.evm){
    return table(['偏移情形','EVM','越界点'],modes((x,name)=>[name,x.result.replace('误差 ',''),stat(x,2)]))+
      note('同一组四个点，横条越长，整体偏离越大。橙色表示已有点越界。')+
      measuredRows(modes((x,name)=>[name,[[x.evm,parseInt(stat(x,2))?'cost':'']],concise(x.evm)+'%']),150,i);
  }
  if(p===signalLessons.stbc){
    return table(['接收条件','时刻 1','时刻 2','恢复'],settings((x,name,j)=>{
      const observed=(a,b)=>[a+'、'+b,a,b][j];
      return [name,observed('1','2'),i?observed('−2','1'):'—',stat(x,2)];
    }),v)+note('取实数 A = 1、B = 2。两路都在时按甲、乙顺序读。'+(i?'只剩甲时，第二个时刻的 −2 取反就能得到 B。':'只发一个时刻，缺一路就会少一份。'));
  }
  if(p===signalLessons.fec){
    const loss=pick('erasure',0),parity=v^1;
    const known=loss===2?'? ?':loss?' '+v+' ?':'? 1';
    return table(['发几次','收到的位','判决','冗余'],[1,3,5].map(n=>{
      const errors=Math.min(i,n),bits=Array.from({length:n},(_,j)=>j<errors?1-v:v);
      const right=errors*2<n;
      return [n+' 次',bits.join(''),(right?v:1-v)+(right?' ✓':' ×'),(n-1)+' bit'];
    }),1)+note((i?'从左往右翻错前 '+i+' 位，只有一位时最多翻错一位。':'三种发法都能读对。')+'重复五次能容忍两位错，代价是多发四位。')+
      note('再试一种办法。发送 '+v+' 和 1，补一位 '+parity+' 使 1 的总数为偶数。现在只知道哪些位置丢了。')+
      choices('erasure','数据缺失',['缺左位','缺右位','两位都缺'])+
      '<span hidden data-summary="三次表决 '+m.result+' / 校验 '+known+' → '+(loss===2?'无法唯一恢复':v+'1')+'"></span>'+
      table(['收到数据','校验位','可能的原数据'],[[known,parity,loss===2?(parity?'01 或 10':'00 或 11'):v+'1']])+
      note(loss===2?'两种答案都符合校验，无法唯一恢复。':'只缺一位，填入 '+(loss?1:v)+' 才能凑成偶数个 1。实际 BCC 和 LDPC 使用更多校验关系。');
  }
  if(p===signalLessons.dcm){
    const mask=dcmMasks[v];
    const buttons=[0,1,2,3].map(j=>{
      const lost=!!(mask&(1<<j));
      return '<button type="button" data-tone="'+j+'" aria-pressed="'+lost+'">'+(j+1)+' · '+(i?'ABAB':'ABCD')[j]+'<br>'+(lost?'遮挡':'可读')+'</button>';
    }).join('');
    return '<div class="tone-toggles" role="group" aria-label="逐格切换遮挡">'+buttons+'</div>'+
      table(['放法','还能读到','保留比例'],modes((x,name,j)=>[name,[...dcmObservation(j,v).ok].join('、')||'无',stat(x,2)]))+
      note('每格标有编号和发送的字母。配对时，两个副本都被遮住才会失去这个字母。');
  }
  if(p===serviceLessons.rtwt){
    const unit=[.5,1,2][v];
    return table(['信道安排','等候','发完用时','2 ms 内'],modes((x,name)=>[name,stat(x,0),stat(x,1),stat(x,2)]))+
      note('每份语音占 '+unit+' ms。横条从语音到达时算起，虚线是 2 ms 期限。')+
      '<div class="voice-budget">'+modes((x,name)=>'<div><span>'+name+'</span><div><i style="width:'+x.wait/8*100+'%"></i><b style="width:'+unit/8*100+'%"></b></div></div>').join('')+'</div>'+note('浅色是等候，深色是发送。');
  }
  if(p===serviceLessons.dpp){
    return table(['目标网络','交付配置','接入结果'],settings((x,name)=>[name,stat(x,1),stat(x,1)==='完成'?stat(x,2):'未开始']),v)+
      note('手机负责交付设置，灯泡拿到设置后才自己连接路由器。没有接入记录时，不能只凭扫码结果判断。');
  }
  if(p===serviceLessons.passpoint){
    return table(['认证条件','候选','实际接入'],settings((x,name,j)=>[j?'凭据被拒':'凭据有效',stat(x,1),i===1?stat(x,2):'未尝试']),v)+
      note('先看有没有候选。只有乙回复匹配的服务域名时，才比较同一个热点的两种认证结果。');
  }
  if(p===serviceLessons.privacy){
    return table(['回家时间','第一次','再回家','不同地址'],settings((x,name,j)=>{
      const ids=addressVisits(i,j);
      return [name,'A','ABC'[ids[2]],stat(x,1)];
    }),v)+note('中间还去过一次公司。按网络固定时，换期不会改变家里的地址。');
  }
  if(p===serviceLessons.sensing){
    const levels=v<=3?[v,6,9]:v>=7?[1,6,v]:[1,v,9];
    return table(['反射幅度','有效报告','平均变化'],levels.map(level=>{
      const x=p.run(i,level);
      return [level+' 成',stat(x,1),stat(x,2)];
    }),levels.indexOf(v))+note('同一组五个频点按顺序配对，比较幅度差的绝对值。')+m.detail;
  }
  return '';
}
function trialReason(p,i,v,m){
  const [a,b,c]=m.stats.map(row=>row[1]);
  if(p===airLessons.retry)return '发送 '+a+'，收到确认 '+b+'，接收端去掉重复帧 '+c+'。'+(i===2?'确认丢失时，发送方无法凭超时判断对方是否已经收到。':'');
  if(p===airLessons.macaddr){
    const {route,phone}=frameAddresses(i,v);
    return '从地址 '+(route.indexOf(phone)+1)+' 找到手机。方向位为 '+a+'，本例帧头占 '+c+'。';
  }
  if(p===airLessons.interference)return '先等 '+a+'，与邻居同时发送 '+b+'。手机第一次收到 '+c+'。';
  if(p===airLessons.overlap)return '两中心相距 '+5*Math.abs([2,6,11][i]-v)+' MHz，交集占每条信道的 '+c+'。';
  if(p===airLessons.fairness)return '快端拿到 '+m.fast/2+' Mbps，慢端拿到 '+m.slow/2+' Mbps。'+(v===2?'速率相同时两种分法等效。':'比较合计速率时也要看慢端少拿了多少。');
  if(p===signalLessons.equalizer)return '和原值 4 相差 '+c+'。'+(i?'校正把 0.1 的干扰也除以了增益。':'换成先校正，比较同一行的误差。');
  if(p===signalLessons.evm)return '越界 '+c+'。整体偏离量按四点一起算，判错要逐点看有没有跨过分界。';
  if(p===signalLessons.stbc)return !i?'第一时刻后就结束，无法补回没听见的那一路。':v===1?'甲先收到 1，再把 −2 取反得到 2。':v===2?'乙先收到 2，再收到 1，按原顺序排回 1、2。':'两路都在，第二时刻又得到一组带符号的副本。';
  if(p===signalLessons.fec)return '三次表决多发两位。'+(i===2?'本轮错了两位，需要五次才有正确多数。':'本轮翻错 '+i+' 位，正确票仍过半。');
  if(p===serviceLessons.dpp)return '配置'+b+'，接入'+c+'。'+(b==='完成'?'接下来查灯泡和目标网络的连接记录。':'先完成设备身份核对。');
  if(p===serviceLessons.passpoint)return '收到 '+a+'回复，找到 '+b+'候选，认证通过 '+c+'。';
  if(p===serviceLessons.sensing)return '有效报告 '+b+'。'+(c==='缺数据'?'少一次测量，不能把变化记成零。':'五对幅度差的绝对值取平均为 '+c+'。');
  return m.reason;
}
function extraLab(p) {
  const i=pick('variant',p.start??1),v=pick('setting',p.setting);
  const m=p.run(i,v,p.second?pick('secondary',p.second[2]):undefined),knob=p.range;
  const why=p.inactive?.(i);
  const adjust=knob?studioSlider('setting',p.adjust,knob[0],knob[1],v,v+' '+knob[2]):choices('setting',p.adjust,p===signalLessons.dcm?p.values.slice(0,3):p.values,p.setting);
  const setting=why?`<fieldset class="lesson-inactive" disabled aria-label="${p.adjust}">${adjust}<p role="status">${why}</p></fieldset>`:adjust;
  const control=choices('variant',p.variable,p.options,p.start??1)+(p.second?choices('secondary',...p.second):'')+(knob?'':setting);
  const slider=knob?setting:'';
  const trial=p.trial?.(i,v,m);
  const drawing=trial?lessonFigure(trial):trialFigure(p,i,v,m);
  const calculation=[serviceLessons.dpp,serviceLessons.passpoint,serviceLessons.privacy].includes(p)?'':
    '<details class="lab-derivation"><summary>查看计算依据</summary><p>'+m.math+'</p></details>';
  const prefix=p===signalLessons.fec?'三次表决 · ':'';
  const result=trial?.result??m.result,reason=trial?.reason??trialReason(p,i,v,m);
  return experiment(p.ask,control,slider+drawing+calculation,'<b>'+prefix+result+'</b>　'+reason);
}
function lessonModes(p){
  if(p.packetCases)return ['按条件追踪',...p.packetCases.map(([title])=>title)];
  return p.sample&&p!==conceptLessons.fourway?['按条件追踪','独立例帧']:[p.heading];
}
function lessonProcess(p,condition,mode=0) {
  const modes=lessonModes(p);
  if(p.packetCases&&mode>0){
    const [,build]=p.packetCases[mode-1];
    const packet=build(condition);
    return {...packet,modes};
  }
  condition??=p.start??1;
  const m=p.run(condition,p.setting);
  const coding=p===signalLessons.fec;
  const sequence=m.trace.map(([label,role,value,note,frame,key,warn],index)=>trailStep(label,role,value,note,
    frame?lessonPacket(...frame):p.packet?.(index)??null,key,warn));
  const handshake=p===conceptLessons.fourway;
  let steps=sequence,scope=p.scope,figure=coding?'两份独立的 HE 接收记录':p.ledger??m.result;
  if(handshake){
    const received=m.stats[0][1];
    steps=p.sample().slice(0,received);
    if(received<4)steps.push(trailStep('等待 M'+(received+1),'AP','未收到','本轮收件记录到此为止。只能确认 AP 还在等回应，不能据此断定手机没有发送。',null,'',true));
    scope='按收件顺序核对消息。缺少回应时停止，不补入后续例帧。';
  }else if(mode===1&&p.sample){
    steps=p.sample();
    scope='固定报文，独立于参数实验和条件分支。点选步骤，核对协议字段与原始字节。';
    figure=p.name+' · 报文节选';
  }
  return {modes,conditions:coding||mode===1?[]:p.options,condition,scope,
    ledger:true,figure,steps,calculation:!steps.some(s=>s.frame),
    result:p.check,limit:p.limit,basis:p.basis,refs:Object.fromEntries(p.refs.map(ref=>extraRefs[ref]))};
}
// Signed decimals are formatted only for display. Never use rounded text in the model.
const concise=(n,digits=2)=>String(Number(n.toFixed(digits)));
function lessonPlot(label,body,height=120,width=340) {
  return `<svg class="lesson-plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${body}</svg>`;
}
function plotLine(points,color='#146e60',size=2) {
  return `<polyline fill="none" stroke="${color}" stroke-width="${size}" stroke-linejoin="round" points="${points.map(pt=>pt.map(n=>n.toFixed(2)).join(',')).join(' ')}"/>`;
}
function plotLabel(x,y,text,color='#343833',anchor='middle') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${text}</text>`;
}
function plotDot(x,y,color='#146e60',r=4) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
}
function lessonTable(headers,rows,current=-1) {
  return `<table class="lesson-values"><thead><tr>${headers.map(name=>`<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr${i===current?' aria-current="true"':''}>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
