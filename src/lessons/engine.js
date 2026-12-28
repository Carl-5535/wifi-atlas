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
function extraLab(p) {
  const i=pick('variant',p.start??1),v=pick('setting',p.setting);
  const m=p.run(i,v,p.second?pick('secondary',p.second[2]):undefined),knob=p.range;
  const why=p.inactive?.(i);
  const adjust=knob?studioSlider('setting',p.adjust,knob[0],knob[1],v,v+' '+knob[2]):choices('setting',p.adjust,p.values,p.setting);
  const setting=why?`<fieldset class="lesson-inactive" disabled aria-label="${p.adjust}">${adjust}<p role="status">${why}</p></fieldset>`:adjust;
  const control=choices('variant',p.variable,p.options,p.start??1)+(p.second?choices('secondary',...p.second):'')+(knob?'':setting);
  const slider=knob?setting:'';
  return experiment(p.ask,control,slider+lessonFigure(m)+(m.detail||'')+metrics(...m.stats)+
    `<div class="lesson-math"><b>${icon('calculate',16)}怎么算</b><p>${m.math}</p></div>`,`<b>${m.result}</b>　${m.reason}`);
}
function lessonProcess(p,condition=p.start??1) {
  const m=p.run(condition,p.setting);
  const sequence=m.trace.map(([label,role,value,note,frame,key,warn])=>trailStep(label,role,value,note,
    frame?lessonPacket(...frame):null,key,warn));
  return {modes:[p.heading],conditions:p.options,condition,scope:p.scope,
    ledger:true,figure:m.result,steps:sequence,calculation:!sequence.some(s=>s.frame),
    result:m.math+' '+m.reason,limit:p.limit,basis:p.basis,refs:Object.fromEntries(p.refs.map(ref=>extraRefs[ref]))};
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
function lessonTable(headers,rows) {
  return `<table class="lesson-values"><thead><tr>${headers.map(name=>`<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
