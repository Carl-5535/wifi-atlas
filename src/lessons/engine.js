// All three reading levels draw from the same model. The primer and trace
// use fixed inputs, so exploring either leaves the live experiment untouched.
const extraLessons={...airLessons,...signalLessons,...serviceLessons};
const extraRefs={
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
  if(!parts||parts.length!==(p.second?3:2)||parts.some(s=>!/^\d{1,4}$/.test(s)))return {};
  const [variant,setting,secondary]=parts.map(Number);
  const [min,max]=p.range||[0,p.values.length-1];
  if(variant>=p.options.length||setting<min||setting>max||p.second&&secondary>=p.second[1].length)return {};
  return p.second?{variant,setting,secondary}:{variant,setting};
}
function saveLessonSettings(id){
  const p=extraLessons[id];
  if(!p)return;
  const values=[p.start??1,p.setting],current=[pick('variant',p.start??1),pick('setting',p.setting)];
  if(p.second){values.push(p.second[2]);current.push(pick('secondary',p.second[2]))}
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
      note('同样的 24 ms，按时间给两台设备分段。每段对应一份 1500 字节的数据。')+m.diagram;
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
    return m.diagram+table(['邻居','中心频率','重叠比例'],modes((x,name)=>[name,stat(x,1),stat(x,2)]));
  }
  if(p===signalLessons.equalizer){
    return table(['增益','直接读','校正后','校正误差'],settings((x,name,j)=>{
      const corrected=p.run(1,j);
      return [name,stat(p.run(0,j),1),stat(corrected,1),stat(corrected,2)];
    }),v)+note('原值是 4，接收时都多了 0.1。增益越小，除回去时连这 0.1 也会被放大。');
  }
  if(p===signalLessons.evm){
    return m.diagram+table(['偏移情形','EVM','越界点'],modes((x,name)=>[name,x.result.replace('误差 ',''),stat(x,2)]))+
      note('空心圈是目标，实心点是收到的位置。误差非零时，点也可能仍在正确区域。');
  }
  if(p===signalLessons.stbc){
    return table(['接收条件','时刻 1','时刻 2','恢复'],settings((x,name,j)=>{
      const observed=(a,b)=>[a+'、'+b,a,b][j];
      return [name,observed('1','2'),i?observed('−2','1'):'—',stat(x,2)];
    }),v)+note('取实数 A = 1、B = 2。两路都在时按甲、乙顺序读。'+(i?'只剩甲时，第二个时刻的 −2 取反就能得到 B。':'只发一个时刻，缺一路就会少一份。'));
  }
  if(p===signalLessons.fec){
    return table(['发几次','收到的位','判决','冗余'],[1,3,5].map(n=>{
      const errors=Math.min(i,n),bits=Array.from({length:n},(_,j)=>j<errors?1-v:v);
      const right=errors*2<n;
      return [n+' 次',bits.join(''),(right?v:1-v)+(right?' ✓':' ×'),(n-1)+' bit'];
    }),1)+note((i?'从左往右翻错前 '+i+' 位，只有一位时最多翻错一位。':'三种发法都能读对。')+'重复五次能容忍两位错，代价是多发四位。');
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
  const {result,reason}=trial??m;
  return experiment(p.ask,control,slider+drawing+calculation,'<b>'+prefix+result+'</b>　'+reason);
}
function lessonProcess(p,condition=p.start??1) {
  const m=p.run(condition,p.setting);
  const coding=p===signalLessons.fec;
  const sequence=m.trace.map(([label,role,value,note,frame,key,warn])=>trailStep(label,role,value,note,
    frame?lessonPacket(...frame):null,key,warn));
  return {modes:[p.heading],conditions:coding?[]:p.options,condition,scope:p.scope,
    ledger:true,figure:coding?'两份独立的 HE 接收记录':p.ledger??m.result,steps:sequence,calculation:!sequence.some(s=>s.frame),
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
