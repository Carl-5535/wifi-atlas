// Add an independent walkthrough after existing modes. The named conditions
// and their data stay in this layer. Lab settings and URLs never change.
const evidenceModes={
  wur:{name:'核对唤醒时刻',wire:true,build:wakeEvidence},
  rtwt:{name:'查成员与期限',wire:true,build:membershipEvidence},
  addba:{name:'按方向拆会话',wire:true,build:teardownEvidence},
  emlsr:{name:'追踪初始控制',wire:true,build:initialControlEvidence},
  aware:{name:'查数据路径响应',wire:true,build:awareEvidence},
  direct:{name:'核对组主裁决',wire:true,build:ownerEvidence},
  cca:{name:'从 CTS 算预约',wire:true,build:reservationEvidence},
  color:{name:'用地址核对颜色',wire:true,build:colorEvidence},
  obss:{name:'核对发射功率',wire:true,build:reusePowerEvidence},
  interference:{name:'对齐两端记录',build:interferenceEvidence},
  sounding:{name:'核对探测轮次',wire:true,build:soundingEvidence},
  preamble:{name:'从信令算时长',build:preambleEvidence},
  btm:{name:'核对目标响应',wire:true,build:transitionEvidence},
  neighbor:{name:'按清单扫描',wire:true,build:neighborEvidence},
  dpp:{name:'核对认证结果',wire:true,build:provisionEvidence},
  owe:{name:'对照两个入口',wire:true,build:hotspotEvidence},
  bsr:{name:'读轮询和报告',wire:true,build:queueEvidence},
  pmksa:{name:'核对缓存标识',wire:true,build:cacheEvidence},
  fils:{name:'核对认证和关联',wire:true,build:filsEvidence},
  ranging:{name:'核对单轮测距',build:rangingEvidence},
  gcr:{name:'逐成员查反馈',wire:true,build:groupEvidence},
  hwmp:{name:'对照两份 PREP',wire:true,build:pathEvidence},
  qosmap:{name:'从 IP 读到 TID',wire:true,build:markEvidence},
  autorate:{name:'逐次核对确认',build:attemptEvidence},
  trigger:{name:'复算上行时长',wire:true,build:durationEvidence},
  reorder:{name:'对齐位图与交付',wire:true,build:deliveryEvidence},
  smps:{name:'核对实际流数',wire:true,build:powerEvidence},
  puncture:{name:'查看单次发送',build:punctureEvidence},
  beam:{name:'核对反馈与权重',build:weightEvidence},
  ehtdup:{name:'识别本次模式',build:dupEvidence}
};
function lessonTrailBuilder(id,p){
  const extra=evidenceModes[id];
  if(!extra)return (mode,c)=>lessonProcess(p,c,mode);
  const modes=[...lessonModes(p),extra.name];
  return (mode,c)=>{
    if(mode!==modes.length-1)return {...lessonProcess(p,c,mode),modes};
    const t=extra.build(c??0);
    return {...t,modes,condition:c??0,ledger:true,calculation:!extra.wire,
      refs:{...Object.fromEntries(p.refs.map(ref=>extraRefs[ref])),...t.refs}};
  };
}
function wakeEvidence(c){
  const assigned=0x12d,bits=c===3?null:c===2?'000100101110':'000100101101';
  const target=bits===null?null:parseInt(bits,2),arrival=c===1?6:3;
  const boot=5,match=assigned===target,ready=match?boot:null,canReceive=match&&arrival>=ready;
  const packet=dataUnit([0],48,false,0,exampleSta,true);
  const id=x=>'0x'+x.toString(16).padStart(3,'0');
  return {conditions:['第 3 ms 发数据','第 6 ms 发数据','叫醒别人','漏听唤醒帧'],figure:'从唤醒帧结束到主无线电就绪',
    scope:'终端 …:02 已进入 WUR 模式。低功耗接收机负责守听，主无线电休眠。以 AP 唤醒帧结束为 0 ms，主无线电启动需 5 ms。',
    steps:[
      trailStep('查协商','此前 · WUR Mode Setup','本机 ID '+id(assigned),'AP …:01 给终端 …:02 分配 WUR ID '+assigned+'，双方已确认生效。此处读协商日志，不能把 MAC 地址末字节或关联标识当成 WUR ID。'),
      bits?{...trailStep('读目标','0 ms · 单播唤醒','目标 '+id(target),
        '普通 WUR Wake-up 帧包含 12 位 ID，换算为十进制是 '+target+'。'+(match?'与本机相符，开始启动。':'与本机不符，保持休眠。')),
        excerpt:{label:'WUR ID · 高位在左',raw:bits}}:
        trailStep('读目标','0 ms · 单播唤醒','未收到','终端没有收到有效唤醒帧，本轮没有启动事件。',null,'',true),
      trailStep('查启动','主无线电 · 本机日志',match?ready+' ms 才就绪':'未启动',match?'0 + '+boot+' = '+ready+' ms。启动期间，低功耗接收机无法代收普通 Wi-Fi 数据。':'没有本机唤醒事件，就没有本轮就绪时间。'),
      trailStep('对数据',arrival+' ms · AP 发送',canReceive?'可以接收':match?'早了 '+(ready-arrival)+' ms':'仍在睡眠','这是 AP 发往 …:02 的普通下行数据，序号 '+(evidenceValue(packet,'seq')>>4)+'。'+(canReceive?'发出时主无线电已就绪 '+(arrival-ready)+' ms。':match?'此时离就绪还差 '+(ready-arrival)+' ms，可能错过首发。':'此时主无线电仍在睡眠。'),packet,'ra',!canReceive)],
    result:canReceive?'已具备接收条件。要确认首发成功，仍要查接收或确认记录。':match?'叫对了终端，数据却早了 '+(ready-arrival)+' ms。应等主无线电就绪后再安排业务。':'本机没有被叫醒，无法接收这次普通数据。',
    limit:'前两步使用协商与帧头解码摘要，省略短唤醒、组播和完整性校验。报文字节只展示 AP 侧普通数据。5 ms 和提前发送均为教学条件。',
    refs:{'IEEE Access 2020 · WUR 帧头与单播标识':'https://doi.org/10.1109/ACCESS.2020.3013023'}};
}
function membershipEvidence(c){
  const beacon=lessonPacket('restricted'),id=evidenceValue(beacon,'wakeInfo')>>3&31;
  const start=2000,end=start+evidenceValue(beacon,'wakeMin')*256,deadline=3000;
  const members=[{name:'甲',addr:exampleSta,token:7,accept:true},{name:'乙',addr:[2,0,0,0,0,4],token:8,accept:false}];
  const data=dataUnit([0],52,false,c===3?0:6,c===2?members[1].addr:exampleSta,true);
  const recipient=members.find(m=>m.addr.every((b,i)=>b===data.bytes[4+i])),tid=evidenceValue(data,'qos')&15;
  const selected=!!(evidenceValue(beacon,'trafficFlags')&1&&evidenceValue(beacon,'dlMap')&(1<<tid));
  const eligible=recipient.accept&&selected;
  const tx=eligible?(c===1?2820:2300):3200,finish=tx+200,inside=tx>=start&&finish<=end;
  const onTime=finish<=deadline,count=+(eligible&&inside);
  return {conditions:['甲按时','甲遇到干扰','乙未获准','甲换成 TID 0'],figure:'同一份公告，分开查成员、业务和期限',
    scope:'本轮 AP 调度日志把服务期起点记为 2000 μs。数据在 1000 μs 入队，要求在 3000 μs 前发完，恰好到点也算按时。',
    steps:[
      trailStep('读公告','广播 TWT ID '+id,'下行 TID 6','下行有效位为 1，位图 0x40 选中 TID 6。最短时长 4 × 256 = 1024 μs。本轮按此安排，服务期为 '+start+'～'+end+' μs。',beacon,'dlMap'),
      ...members.map(m=>trailStep('查'+m.name+'的申请','…:'+frameHex(m.addr[5])+' · 令牌 '+m.token,m.accept?'允许加入':'拒绝加入',
        '协商记录中，'+m.name+'请求加入广播 TWT ID '+id+'。AP 在相同令牌下返回 '+(m.accept?'Accept TWT，甲成为本期成员。':'Reject TWT，乙仍可正常关联，但不享有该时段。'))),
      trailStep('对下行','AP → '+recipient.name,'TID '+tid,'Address 1 给出接收者，QoS Control 低四位给出 TID。'+(!recipient.accept?'乙的 TID 符合，成员资格却未获准。':!selected?'甲是成员，但该业务未被下行位图选中。':'甲的成员资格和 TID 都符合。'),data,'qos'),
      trailStep('对时段','发送 '+tx+'～'+finish+' μs','本期计 '+count+' 份',!eligible?'这份数据在服务期后按普通竞争发送，不计入本期。':(c===1?'邻居占用导致推迟。':'')+'整次发送在服务期内。是否按时还要与业务期限比较。'),
      trailStep('对期限','截止 '+deadline+' μs',onTime?'提前 '+(deadline-finish)+' μs':'迟到 '+(finish-deadline)+' μs','入队到发完用了 '+finish+' − 1000 = '+(finish-1000)+' μs，业务预算为 2000 μs。',null,'',!onTime)],
    result:!eligible?'本期只有甲获准使用下行 TID 6。选中的数据未计入本期。':onTime?'甲的这份语音在服务期内发完，也赶上了业务期限。':'仍在服务期内，却比业务期限晚了 20 μs。服务期结束与业务截止是两个时刻。',
    limit:'成员响应和时刻为合成日志，先前已完成协商。时钟以本轮为原点，未从短目标时刻单独推算 TSF。字节展示信标与一次下行中的一个 MPDU，未模拟整段占空与重传。',
    refs:{'Wireshark 4.6 · 受限业务位图':dissector+'#L59541-L59559'}};
}
function teardownEvidence(c){
  const request=agreementFrame(4),response=agreementFrame(5),del=deleteAgreement(c!==1,c===2?6:0);
  const token=evidenceValue(request,'token'),params=evidenceValue(response,'parameters');
  const tid=params>>2&15,size=params>>6,set=evidenceValue(del,'delbaSet'),origin=!!(set&0x800),released=set>>12;
  const source=evidenceValue(del,origin?'sa':'da'),up=source===evidenceValue(request,'sa');
  const kept=[tid,6].filter(x=>!up||x!==released);
  return {conditions:['终端拆 TID 0','AP 拆 TID 0','改拆 TID 6'],figure:'先对建约方向，再查哪条会话被拆掉',
    scope:'终端 …:02 向 AP …:01 发数据。此前已建立上行 TID 6，会话表还记录着独立的下行 TID 0。现在为上行 TID 0 建约。',
    steps:[
      trailStep('发请求','终端 → AP','令牌 '+token+' · TID '+tid,'ADDBA 请求的参数集 B2～5 指定业务。起始序号 100，立即块确认。',request,'parameters'),
      trailStep('查回应','AP → 终端','状态 '+evidenceValue(response,'status')+' · '+size+' 帧','ADDBA 响应令牌 '+evidenceValue(response,'token')+'，参数与请求一致。上行 TID 0 现在也有自己的接收窗口。',response,'status'),
      trailStep('读拆除',origin?'终端 → AP':'AP → 终端','B11 = '+Number(origin)+' · TID '+released,'动作码 2 是 DELBA。B11 为 '+Number(origin)+'，说明发送通知的是原数据'+(origin?'发起方终端。':'接收方 AP。')+'结合两端地址，可知要拆的是'+(up?'上行':'下行')+' TID '+released+'。',del,'delbaSet'),
      trailStep('查原因','同一份 DELBA','原因 '+evidenceValue(del,'delbaReason'),'25 00 按低字节在前读为 37，表示不再使用这项约定。DELBA 没有 ADDBA 对话令牌，不能靠令牌找会话。',del,'delbaReason'),
      trailStep('查会话','双方处理后','上行保留 TID '+kept.join('、'),'另一条上行会话仍然有效，反向的下行 TID 0 也没有被释放。')],
    result:'本例只释放上行 TID '+released+'。上行 TID '+kept[0]+' 和下行 TID 0 仍可按原约定使用块确认。',
    limit:'仅考虑同一对设备的单 TID 会话。假设通知有效、双方均已处理，省略保护封装和清理缓存的细节。',
    refs:{'Wireshark 4.6 · DELBA 位段':dissector+'#L46039-L46057','hostap · 原因 37':hostFields+'#274'}};
}
const nsDesign='https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/doc/source/wifi-design.rst';
function initialControlEvidence(c){
  const setup=setupLink(false),aid=evidenceValue(setupLink(true),'aid')&0x3fff;
  const capability=evidenceValue(setup,'eml'),recovery=[0,16,32,64,128,256][capability>>4&7];
  const notice=linkAction('eml',true,false),rts=initialMuRts(c===1?4:3),target=evidenceValue(rts,'muTarget')&4095;
  const hit=target===aid,ctsStart=68+16,ctsEnd=ctsStart+44,remaining=evidenceValue(rts,'duration')-16-44;
  const cts=hit&&c!==2?amendTrail(controlSample('rts',1),{
    ra:[targetAp,'回应链路 1 发起交换的 AP …:03。CTS 不携带终端的发送地址。'],
    duration:[wireLE(remaining,2),'原预约减去 16 μs 和 44 μs 的 CTS，剩 '+remaining+' μs。']
  }):null;
  const end=268;
  return {conditions:['链路 1 应答','叫到其他终端','未见 CTS'],figure:'链路先启用，再看谁被叫到、何时能回应',
    scope:'链路 0、1 已建立，本机 AID '+aid+'。链路 1 上 AP 地址 …:03，终端地址 …:04。以本轮 MU-RTS 开始为 0 μs，主收发资源起初在链路 0。',
    steps:[
      trailStep('查能力','此前 · 终端通告','恢复 '+recovery+' μs','EML 能力 B1～3 为 0，本例无需额外填充。B4～6 为 3，约定交换结束后的过渡时延。',setup,'eml'),
      trailStep('查模式','此前 · AP 通知','链路 0、1','令牌 8 对应此前终端的启用请求。位图低两位都为 1，假设模式已生效。哪条链路先用还要查初始控制帧。',notice,'links'),
      trailStep('初始控制','链路 1 · 0～68 μs','MU-RTS · AID '+target,'公共信息的触发类型为 3。不能只看广播地址。读 User Info 的低 12 位，'+(hit?'与本机 AID 一致，且本例介质检查通过。':'与本机 AID 不符，本机无需回应。'),rts,'muTarget'),
      trailStep('查切换','终端 · 主收发资源',hit?'80 μs 就绪':'仍在链路 0',hit?'终端日志记录从 68 μs 开始切换，12 μs 后可在链路 1 回应。切换记录与帧字节分开读取。':'初始控制没有选中本机，继续监听两条链路。'),
      ...(hit?[cts?trailStep('核对 CTS',ctsStart+'～'+ctsEnd+' μs','回应 …:03','帧尾 68 + SIFS 16 = 84 μs。终端发送日志与 AP 记录吻合。CTS 在 6 Mbps 下占 44 μs，剩余预约 200 − 16 − 44 = '+remaining+' μs。',cts,'ra'):
        trailStep('查应答','AP · 预期 84 μs','未见 CTS','终端已就绪，但 AP 没有收到对应 CTS。缺少发送记录，无法区分未发与丢失，不能按成功交换推算恢复时刻。',null,'',true)]:[]),
      ...(cts?[trailStep('恢复监听','交换结束 '+end+' μs',end+recovery+' μs 恢复','后续交换结束时刻取自日志。再留 '+recovery+' μs 过渡，'+end+' + '+recovery+' = '+(end+recovery)+' μs。不能从收到 MU-RTS 或发完 CTS 时开始算。')]:[])],
    result:!hit?'本机没有参与这轮交换，不扣本机的恢复预算。':!cts?'主收发资源已转到链路 1。仅凭这份记录无法确认整轮成功或何时恢复。':'80 μs 就绪，84 μs 开始回 CTS，332 μs 恢复监听。准备发送和恢复监听用的是两段时间。',
    limit:'20 MHz，MU-RTS 与 CTS 取 6 Mbps，SIFS 取 16 μs。只选中一台终端，交换起止与实际切换用时均为合成日志。CTS 只有 RA，不能单独识别应答终端。',
    refs:{'Linux 6.12 · EML 能力':wlanSource+'#L4975-L5018','ns-3.45 · 初始控制与恢复':nsDesign+'#L1232-L1262','CTS 速率与宽度':nsWifi+'he/he-frame-exchange-manager.cc#L1214-L1236'}};
}
const nanDissector='https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-wifi-nan.c';
function awareEvidence(c){
  const req=pathAttribute(false),reqFrame=nanPathFrame(false,req);
  const resp=c===2?null:pathAttribute(true,c===0),status=resp?resp[4]>>4:null;
  const rejected=status===2,available=status===1&&c===1;
  const paired=resp&&resp[3]===req[3]&&resp.slice(6,13).every((b,i)=>b===req[6+i]);
  const response=!resp?trailStep('等响应','…:03 → …:02','未收到','查不到匹配的响应。超时只能说明本机没收到结果，不能把它记成对方拒绝。',null,'',true):
    rejected?{...trailStep('读拒绝','…:03 → …:02','状态 '+status+' · 原因 '+resp[5],
      '属性号 10 后的 0b 00 表示属性体长 11 B。令牌 09 后的 21，低四位 1 为响应，高四位 2 为拒绝。下一字节 02 表示资源受限。',null,'',true),
      excerpt:{label:'NDP 属性 · 十六进制',raw:resp.map(frameHex).join(' ')}}:
    trailStep('读接受','…:03 → …:02','状态 '+status+' · 接受','类型与状态字节 0x11。响应者给出数据接口 …:13。对方同意后仍要核对数据路径是否已经可用。',nanPathFrame(true,resp),'ndpState');
  return {conditions:['资源不足被拒','接受并可用','未见响应','接受后待建立'],figure:'匹配两台，只向其中一台申请',
    scope:'订阅端 …:02 在同一 NAN 集群中找到两台打印设备。本例只跟踪一条 NAN 数据路径（NDP），用管理地址配对消息，用数据接口和编号识别路径。',
    steps:[
      trailStep('查匹配','服务发现日志','匹配 2 台','…:03 发布实例 7，…:04 发布实例 8。应用选择前者，匹配成功时还没有文件通道。'),
      trailStep('核请求','…:02 → …:03','申请 1 条','Publish ID 为 '+evidenceValue(reqFrame,'publishId')+'。对话令牌 '+req[3]+'，发起方数据接口 …:12，NDP ID '+req[12]+'。只向所选发布者申请。',reqFrame,'publishId'),
      response,
      ...(resp?[trailStep('对路径','同一对设备',paired?'令牌 9 · 路径 3':'无法配对','回查响应中的对话令牌、发起方数据地址 …:12 与 NDP ID。三项都与请求一致。'+(rejected?'拒绝时不携带响应者的数据接口。':'再查本机的路径可用事件。'))]:[]),
      trailStep('查可用','本机 · 路径事件','可用 '+Number(available)+' 条',available?'已记录本路径可用，可交给应用。':rejected?'请求已被拒绝。另一台也被发现，但没有自动重试。':'还没有可用事件，当前不能交付文件。')],
    result:available?'两台匹配，一条请求，一条路径可用。':rejected?'服务发现成功，失败发生在数据路径响应阶段。两台匹配，一条申请，零条可用。':resp?'对端同意，尚未确认路径可用。':'未见应答，无法判断对端是否拒绝。',
    limit:'仅展示 NDP 属性，省略其他调度和安全属性。'+(rejected?'TShark 4.6.0 会继续读取拒绝响应中不存在的地址，本步直接列出属性片段，未补造地址。':'未模拟实际文件传送。'),
    refs:{'Wireshark 4.6 · 类型与状态':nanDissector+'#L630-L690','NDP 属性与地址读取':nanDissector+'#L1518-L1561','状态位掩码':nanDissector+'#L2956-L2967'}};
}
const p2pDecision='https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/p2p/p2p_go_neg.c';
const p2pDissector='https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-wifi-p2p.c';
function ownerEvidence(c){
  const a=[8,8,15,12][c],b=c===2?15:8,bit=c===0?1:0;
  const request=ownerFrame(0,a,bit),response=ownerFrame(1,b,1-bit,a===15&&b===15?9:0);
  const x=evidenceValue(request,'goIntent'),y=evidenceValue(response,'goIntent');
  const left=x>>1&15,right=y>>1&15,go=directOwner(left,right,x&1),status=evidenceValue(response,'goStatus');
  const tie=left===right,failed=status!==0,confirm=failed?null:ownerFrame(2);
  const read=(who,value)=>who+' 的组主意愿属性值为 0x'+frameHex(value)+'。B1～4 取 '+(value>>1&15)+'，B0 为 '+(value&1)+'。';
  return {conditions:['双方 8 · 甲为 1','双方 8 · 甲为 0','双方坚持 15','甲 12 对乙 8'],figure:'先比意愿，再检查平局裁决位',
    scope:'新建 Wi-Fi Direct 组。甲 …:02 发起，乙 …:03 回应。只跟踪对话令牌 5。假设其他协商条件均满足。',
    steps:[
      trailStep('查请求','甲 → 乙','意愿 '+left+' · 位 '+(x&1),read('甲',x)+'先按位拆开，不能把整个字节当成意愿。',request,'goIntent'),
      trailStep('对响应','乙 → 甲','意愿 '+right+' · 位 '+(y&1),read('乙',y)+'响应中的裁决位与请求相反。',response,'goIntent'),
      trailStep('判角色','响应 · 令牌 '+evidenceValue(response,'goToken'),'状态 '+status,failed?'双方都选 15，状态 9 表示协商失败，裁决位不能打破这个冲突。':tie?'双方意愿都是 8。请求裁决位为 '+(x&1)+'，因此由'+go+'当组主。':'先比意愿，12 高于 8。即使请求裁决位为 0，也是甲当组主。',response,'goStatus',failed),
      confirm?trailStep('查确认','甲 → 乙',go+' 当组主','确认使用相同令牌，状态为 0。确认由请求者甲发送，无论谁胜出。组主身份由前两帧共同决定。',confirm,'goStatus'):
        trailStep('查结果','协商终止','没有组主','收到失败响应后停止本轮，不能再补一份成功确认。')],
    result:failed?'双方都要求当组主，本轮没有建组。':'甲的意愿 '+left+'，乙的意愿 '+right+'。'+go+' 成为组主，'+(go==='甲'?'乙':'甲')+' 仍需完成配置与入组。',
    limit:'只保留 P2P 公共动作中的相关属性，省略信道、设备能力和安全配置。裁决位为本轮示例值，不表示某台设备永久优先。',
    refs:{'hostap · 组主判断':p2pDecision+'#21','响应裁决位':p2pDecision+'#1097','双方坚持 15':hostFields+'#1790','Wireshark 4.6 · 属性掩码':p2pDissector+'#L1383-L1388'}};
}
function reservationEvidence(c){
  const cts=amendTrail(controlSample('rts',1),{duration:[wireLE(60,2),'从这帧结束起再预约 60 μs。旁听者用自己的接收时间计算到期点。']});
  const duration=evidenceValue(cts,'duration'),end=100,now=c===2?170:120,clear=[140,180,140][c];
  const expiry=end+duration,nav=Math.max(0,expiry-now),busy=Math.max(0,clear-now),wait=Math.max(nav,busy);
  return {conditions:['预约更久','信号更久','两者已过期'],figure:'以旁听者的时钟对齐两段等待',
    scope:'旁听终端收到发给 …:02 的 CTS。帧尾在 100 μs，当前读数为 '+now+' μs。帧尾和忙闲时刻均取自本机日志。',
    steps:[
      trailStep('读预约','CTS · Duration/ID',duration+' μs','3c 00 按低字节在前读取。接收地址不是本站，假设这次预约有效。起点取 CTS 帧尾，不能从现在重新计满 60 μs。',cts,'duration'),
      trailStep('算到期','旁听者 · 帧尾',expiry+' μs','帧尾 '+end+' + 预约 '+duration+' = '+expiry+' μs。这个时刻不随查看日志的时间改变。'),
      trailStep('查 NAV','当前 '+now+' μs','剩 '+nav+' μs','已过 '+(now-end)+' μs。剩余预约取 max(0, '+expiry+' − '+now+') = '+nav+' μs。'),
      trailStep('查 CCA','转闲 '+clear+' μs','剩 '+busy+' μs','从物理侦听记录回看，忙到 '+clear+' μs。与当前时刻相减，已经结束的等待按零计。'),
      trailStep('恢复竞争','两者都空闲','再等 '+wait+' μs','两只钟同时走，取 max('+nav+', '+busy+') = '+wait+' μs。若空闲持续，再按接入规则等待相应间隔、继续退避。')],
    result:wait?'从现在算，最早到 '+(now+wait)+' μs 才能开始累计竞争所需的空闲时间。':'现在已满足两项空闲条件。能否发送还要查先前的连续空闲时间和剩余退避。',
    limit:'只看一只 NAV，初值为零。忽略新预约、重置和空间复用例外。CCA 转闲时刻来自事后记录，实时侦听时无法预知。'};
}
function colorEvidence(c){
  const beacon=acsColorBeacon(11,c===4),info=evidenceValue(beacon,'color'),local=info&63;
  const rx=c===2?23:11,enabled=!(info&128),same=local===rx;
  const source=c===1?exampleAp:targetAp;
  const data=c===3?null:amendTrail(dataUnit([0],37,false,0,exampleSta,true),{
    ta:[source,'From DS 为 1，To DS 为 0。本例的第二地址同时是发射方与 BSSID。'],
    third:[source,'AP 自己产生这份数据，第三地址为源地址。']
  });
  const own=data&&evidenceValue(beacon,'bssid')===evidenceValue(data,'ta');
  const verdict=!data?'归属待查':own?'本 BSS':!enabled?'另一个 BSS':same?'同色异网':'异色异网';
  return {conditions:['同色异网','同色本网','异色异网','缺少地址','本地禁用'],figure:'先读本地信标，再跟踪同一个下行包',
    scope:'本机已关联 …:01，在同一信道旁听发给 …:02 的下行包。记录 #37 中的前导和地址来自同一包。两个 AP 各只有一个 BSSID。',
    steps:[
      trailStep('查本地','信标 · HE Operation',enabled?'颜色 '+local:'颜色禁用','信标的 Address 3 为 …:01。B0–5 读到 '+local+'，B7 为 '+(info>>7)+'。'+(enabled?'可与接收前导比较。':'即使低六位相同，也不能用它判断颜色冲突。'),beacon,'color'),
      trailStep('读前导','#37 · HE-SIG-A','收到 '+rx,!enabled?'本地禁用颜色，跳过比色，仍可核对地址。':same?'颜色与本地相同。两个网络也可能碰巧用同一编号，继续查地址。':'与本地颜色不同，提示该包可能来自另一个网络。'),
      data?trailStep('查地址','#37 · From DS','BSSID …:'+frameHex(data.bytes[15]),'这是普通下行数据帧，To DS = 0，From DS = 1。第二地址是 BSSID。与本地信标的第三地址逐字节比较。',data,'ta'):
        trailStep('查地址','#37 · MAC 头','没有记录','仅保留了前导日志，无法通过地址复核。',null,'',true),
      trailStep('判归属','颜色与地址',verdict,!data?'需要补齐同一包的地址。':own?'两份地址相同，本例与本网下行一致。':'第二地址 …:03 与本地 …:01 不同。'+(enabled&&same?'两个 BSS 恰好都用 11。':'可据地址识别邻居。'))],
    result:!data?'同色本身不足以确认来源。':enabled&&same&&!own?'颜色 11 撞号了。可记录冲突线索，不能把邻居包认成本地包。':verdict+'。判断是否可以复用还需另查策略与功率。',
    limit:'前导颜色来自独立的 PHY 日志，未把它写入 MAC 帧。省略多 BSSID、地址伪造、冲突报告与后续换色。',
    refs:{'Linux 6.12 · HE 颜色位':wlanSource+'#L2748-L2788'}};
}
function reusePowerEvidence(c){
  const frame=reuseBeacon(false),offset=evidenceValue(frame,'maxOffset'),minimum=-82,threshold=minimum+offset;
  const rx=c===2?-72:-78,plan=c===1?11:16,ref=21,cap=ref-(threshold-minimum),cut=Math.max(0,plan-cap);
  const weak=rx<threshold;
  return {conditions:['计划 16 dBm','降到 11 dBm','邻居达到门限'],figure:'分开核对听到的功率和准备发的功率',
    scope:'20 MHz、单天线收发。已确认本地颜色 11，邻居颜色 7，属于 Non-SRG。本机选择通告允许的最高门限。',
    steps:[
      trailStep('查通告','AP · SR Control','偏移 '+offset+' dB','B1 为 0，未禁止 Non-SRG 复用。B2 为 1，后面有最大偏移。',frame,'srControl'),
      trailStep('定门限','本机 · OBSS_PD',threshold+' dBm','从 '+minimum+' dBm 提高 '+offset+' dB，得到 '+threshold+' dBm。偏移的单位是 dB。',frame,'maxOffset'),
      trailStep('比接收','邻居到本机',rx+' dBm',rx+(weak?' < ':' ≥ ')+threshold+' dBm。'+(weak?'可继续检查自身发射限制。':'没有低于门限，本次不按弱邻居处理。'),null,'',!weak),
      ...(weak?[trailStep('算上限','SISO · 参考 '+ref+' dBm',cap+' dBm','按本例的单天线模型，上限 = 参考功率 − 门限提升量 = '+ref+' − ('+threshold+' − ('+minimum+')) = '+cap+' dBm。'),
        trailStep('查计划','准备发 '+plan+' dBm',cut?'需降 '+cut+' dB':'符合上限',cut?'计划高出 '+cut+' dB。若不能下调，就放弃本次复用。':'计划等于上限，仍要核对 NAV、其他忙信号和退避。',null,'',!!cut)]:[])],
    result:!weak?'收到的功率达到门限，本次等待。':cut?'邻居够弱，但按原计划发射会超出本例上限。降到 '+cap+' dBm 或更低，再查其他条件。':'本例通过接收和发射两项检查，仍须按规则竞争。',
    limit:'采用 ns-3.45 单天线模型的参考值，只算这次复用期间的限制。设备与当地功率限制另计，不能由此推断交付成功。',
    refs:{'Linux 6.12 · SR Control':wlanSource+'#L2964-L3000','ns-3.45 · 门限与参考功率':nsWifi+'he/obss-pd-algorithm.cc#L37-L51','功率约束':nsWifi+'he/obss-pd-algorithm.cc#L102-L109'}};
}
function interferenceEvidence(c){
  const wanted=-55,interferer=[-78,-64,null][c],fcs=[true,false,null][c],sir=interferer===null?null:wanted-interferer;
  return {conditions:['手机端干扰弱','手机端干扰强','漏记接收结果'],figure:'把同一时段的两端记录放在一起',
    scope:'两条 20 MHz 信道部分重叠，邻居占用 80～260 μs。AP 在 100～220 μs 首发序号 37。两端时钟已对齐，仅改变手机处的带内干扰。',
    steps:[
      trailStep('看侦听','AP · 发送前','CCA 空闲','邻居先发，但 AP 处未触发忙判定。假设 NAV 已清、间隔和退避已满足。'),
      trailStep('看首发','AP · 序号 37','额外等待 0 μs','计划和实际起点均为 100 μs。到 220 μs 发完，整段 120 μs 都与邻居重叠。'),
      trailStep('查功率','手机 · 100～220 μs',sir===null?'功率缺失':'SIR '+sir+' dB',sir===null?'缺少手机侧的带内功率，不能用 AP 的侦听结果代替。':
        '手机收到目标 '+wanted+' dBm，带内干扰 '+interferer+' dBm。信干比 SIR = '+wanted+' − ('+interferer+') = '+sir+' dB。'+(sir>=12?'高于':'低于')+'示例参考线 12 dB。'),
      trailStep('查首收','手机 · 同一时段',fcs===null?'结果未知':fcs?'FCS 通过':'FCS 失败',fcs===null?'没有接收日志，无法统计首次收对几份。':fcs?'手机记录序号 37 校验通过，首次收对 1 份。':'该时段仅有这一次目标发送。手机记录校验失败，首次收对 0 份。失败帧的序号也不可靠。',null,'',fcs!==true)],
    result:fcs===null?'只能确认 AP 按时发出，首次送达未知。':fcs?'两家同时发，手机仍收到这一份。':'AP 没有额外等待，手机却没收对。干扰增强与本次失败同时出现，单次记录不足以认定原因。',
    limit:'收发日志均为合成样本。SIR 忽略噪声，12 dB 仅为教学参考。FCS 结论独立取自接收日志，未据功率推算误包率或后续重传。'};
}
function soundingEvidence(c){
  const previous=soundingAnnouncement(11),current=soundingAnnouncement(12);
  const token=f=>evidenceValue(f,'ndpaToken')>>2,aid=evidenceValue(current,'ndpaSta3')&2047;
  const report=c===3?null:feedbackReport(c===1?11:12),stamp=c===1?400:1400,now=c===2?13400:2400;
  const reply=report&&Math.floor(evidenceValue(report,'mimo')/2**30)%64;
  const paired=report&&aid===3&&report.fields.find(f=>f.key==='sa').octets.every((b,i)=>b===exampleSta[i])&&
    evidenceValue(report,'da')===evidenceValue(current,'ta')&&reply===token(current);
  const age=(now-stamp)/1000,usable=paired&&age<=10;
  return {conditions:['本轮刚收到','刚收到上轮','本轮已过期','没有反馈'],figure:'先配对终端和轮次，再算反馈年龄',
    scope:'20 MHz HE 多用户探测。AP …:01 的关联表中，AID 3 对应终端 …:02。两次 NDPA 后均有 NDP 训练和反馈轮询。当前时刻 '+now+' μs。',
    steps:[
      trailStep('上轮公告','0 μs · AP 广播','令牌 '+token(previous),'查看令牌字节的 B2–7。后面两项 STA Info 分别列出 AID 3、4。终端 …:02 也参加了上一轮。',previous,'ndpaToken'),
      trailStep('本轮公告','1000 μs · AP 广播','令牌 '+token(current)+' · AID '+aid,'本轮仍有这两台终端。第一项低 11 位为 '+aid+'。要查 …:02 给本轮的反馈，还得记住令牌 '+token(current)+'。',current,'ndpaSta3'),
      report?trailStep('核对报告',stamp+' μs · …:02 → AP','返回令牌 '+reply,'按地址对上终端和 AP。MAC 序号 '+(evidenceValue(report,'seq')>>4)+' 标识报告帧。配对探测轮次要读 HE MIMO Control 的 B30–35，令牌 '+reply+' '+(paired?'与本轮一致。':'对应上轮公告。本轮还没有更新。'),report,'mimo',!paired):
        trailStep('查缓存','AP · 终端 …:02','没有反馈','已发出探测通知，查不到终端报告，无法计算年龄。',null,'',true),
      trailStep('查时效','示例时限 10 ms',report?'年龄 '+age+' ms':'年龄未知',report?
        '('+now+' − '+stamp+') ÷ 1000 = '+age+' ms。'+(!paired?'仍在时限内，但轮次不符。':usable?'在时限内，可作为本轮计算输入。':'已超过本例时限。'):'不把缺报当成刚收到。',null,'',!!report&&age>10)],
    result:!report?'缺少报告，无法按本轮反馈计算。':!paired?'报告来自同一台终端，令牌却属于上轮。继续等本轮反馈或重新探测。':usable?'终端、令牌、时效均符合本例，可参考本轮反馈。':'轮次正确，报告已过期，本例重新探测。',
    limit:'按日志回查缓存。10 ms 从收到报告起算，属于示例策略。时间窗内令牌没有回绕，省略 NDP 波形、轮询报文和分段重组。',
    refs:{'IEEE 802.11az-2022 · 第 45 页对照 HE 消歧位':'https://ieeexplore.ieee.org/document/10058117',
      'Wireshark 4.6 · NDPA 令牌':dissector+'#L43694-L43706','HE STA Info':dissector+'#L56532-L56564','反馈令牌':dissector+'#L45651-L45654'}};
}
function preambleEvidence(c){
  const rate=c===4?'0101':'1001',lengthBits=c===1?'000000111010':'000000111001',length=parseInt(lengthBits,2);
  const [mbps,modulation,bpc]={'1001':[24,'16-QAM',4],'0101':[12,'QPSK',2]}[rate];
  const perSymbol=48*bpc/2,bits=16+8*length+6,count=Math.ceil(bits/perSymbol);
  const {head,data,total}=preambleTime(count),observed=[40,44,36,null,60][c];
  const matches=observed===total;
  return {conditions:['57 B','增至 58 B','帧尾不符','未记帧尾','57 B 降至 12 Mbps'],figure:'用 L-SIG 推算，再核对独立的帧尾记录',
    scope:'5 GHz、20 MHz 非 HT OFDM。以短训练起点为 0 μs，短训练 8 μs、长训练 8 μs、L-SIG 4 μs。只读同一包的信令和数据。',
    steps:[
      trailStep('读速率','L-SIG · RATE',mbps+' Mbps','R1～R4 = '+rate+'，查表得 '+modulation+'、码率 1/2。48 个数据子载波 × '+bpc+' bit × 1/2 = '+perSymbol+' bit，每个符号 4 μs。'),
      trailStep('读长度','L-SIG · LENGTH',length+' B','12 位按高位在左写作 '+lengthBits+'。PSDU 长度含 MAC 头和 FCS，不含物理层的 SERVICE、尾位和填充。'),
      trailStep('补整符号','数据字段',count+' 个符号','16 位 SERVICE + 8 × '+length+' + 6 位 BCC 尾位 = '+bits+' bit。向上取整 ⌈'+bits+' / '+perSymbol+'⌉ = '+count+'，填充 '+(count*perSymbol-bits)+' bit。'),
      trailStep('算帧尾','从 0 μs 起算',total+' μs','数据从 '+head+' μs 开始，持续 '+count+' × 4 = '+data+' μs。预测结束时刻为 '+head+' + '+data+' = '+total+' μs。'),
      trailStep('对记录','接收端 · 帧尾',observed===null?'缺失':observed+' μs',observed===null?'只能给出预测值，无法核实实际记录。':'日志中数据段为 '+head+'～'+observed+' μs。'+(matches?'时长和符号数都吻合。':'比推算少 '+(total-observed)+' μs，检查截断、时间基准和记录是否配对。'),null,'',!matches)],
    result:observed===null?'有长度和速率，没有实测帧尾。':!matches?'记录矛盾，不能用短了一个符号的记录确认整包时长。':c===4?'同样是 57 B，速率减半让数据段从 20 μs 增至 40 μs。训练与信令仍为 20 μs。':'在 24 Mbps 下，57 B 还剩 2 个填充位。多 1 B 就要多装一个符号，整包从 40 μs 增至 44 μs。',
    limit:'使用 L-SIG 解码摘要，假设奇偶校验通过，省略保留位和信令尾位。无信号扩展，不将此算法套到 HT、HE 或 EHT 的兼容信令上。',
    refs:{'ns-3.45 · RATE 编码':nsWifi+'non-ht/ofdm-ppdu.cc#L122-L130','OFDM 符号取整':nsWifi+'non-ht/ofdm-phy.cc#L256-L268'}};
}
function transitionEvidence(c){
  const reject=c===1,missing=c===2;
  const reply=missing?null:reject?amendTrail(roamFrame(8),{
    status:[[17,0],'17，目标 AP 无法再接纳终端。状态取自重关联响应，不是 BTM 拒绝码。'],
    aid:[[0,0],'本例未分配 AID。失败以状态码为准。']}):roamFrame(8);
  const steps=[
    trailStep('建议','AP A → 终端','令牌 23 · 候选 B','A 的地址以 01 结尾。请求携带候选 B（末尾 03）。没有立即断开要求。',roamFrame(2),'candidate'),
    trailStep('接受建议','终端 → AP A','BTM 状态 0','回应的令牌仍为 23。终端回复 A，偏移 27 的单字节状态 0 表示接受建议，Target BSSID 指向 B。此时还没向 B 发重关联请求。',roamFrame(3),'status'),
    trailStep('请求重关联','终端 → AP B','目标 03 · 原 AP 01','假定前置认证已完成。请求的接收地址与刚才的目标相同。帧体 Current AP Address 仍填 A。重关联不用 BTM 令牌配对。',roamFrame(7),'current'),
    missing?trailStep('等待回应','终端 · 接收记录','未见 B 的响应','本次观察到此为止，没有重关联响应可读。无法区分目标没有回复和回复没有被记录。',null,'',true):
      trailStep('目标回应','AP B → 终端','重关联状态 '+evidenceValue(reply,'status'),'发送地址与 BSSID 均以 03 结尾。偏移 26 的两字节按小端读。'+(reject?'11 00 为十进制 17，B 无法再接纳终端，本次没有分到有效 AID。':'00 00 为成功，新的 AID 为 5。再看终端有没有切过去。'),reply,'status',reject)];
  if(!missing&&!reject)steps.push(trailStep('核对去向','终端 · 连接日志','当前 BSSID …:03','本例终端已验证响应，连接记录从 A 改为 B。业务是否恢复仍需数据交付记录。'));
  return {conditions:['B 接纳','B 拒绝关联','未见 B 回应'],steps,figure:'同一份接受建议，三种目标结果',
    scope:'5 GHz · 手机已关联 A，收到建议后都尝试转向 B。只改变重关联结果。',
    result:['终端接受建议，B 接纳重关联，连接日志也指向 B。','接受建议的是终端，拒绝重关联的是 B。不能把两个状态码当成一次答复。','终端已接受建议并尝试切换，最终去向未知。'][c],
    limit:'省略前置认证、保护材料和部分信息元素。不从一次失败推断原链路是否仍可用。',
    refs:{'hostap · BTM 请求':hostFields+'#1898','BTM 接受':hostFields+'#1931','Linux 6.12 · 状态 17':wlanSource+'#L3432'}};
}
function neighborEvidence(c){
  const report=c===2?null:roamFrame(1,true),dwell=6,steps=[
    trailStep('要清单','终端 → AP A','令牌 17','类别 5，动作 4。记录请求的地址和 Dialog Token，后续只认同一轮响应。',roamFrame(0),'token')];
  const channels=[];
  if(report){
    for(const [i,prefix] of ['','2_'].entries()){
      const channel=evidenceValue(report,prefix+'channel'),addr=report.fields.find(f=>f.key===prefix+'candidate');
      const label=wireMac(addr.octets).slice(-2);
      channels.push(channel);
      steps.push(trailStep(i?'再读 C':'先读 B','AP A → 终端','…:'+label+' · CH '+channel,
        (i?'仍是同一帧。第一项从 27 开始，跳过 2 + 13 B，第二项从 42 开始。':'动作 5，令牌 17。偏移 27 的 34 0d 是元素 52、长度 13 B。')+
        '偏移 '+addr.offset+' 起 6 B 为候选地址，随后跳过 4 B 信息和 1 B 工作类别，读出信道 '+channel+'。',report,prefix+'channel'));
    }
  }else steps.push(trailStep('等清单','终端 · 接收记录','未见响应','没有清单可读，不能把未知当作附近没有接入点。',null,'',true));
  const scan=[...new Set(channels)],extra=c?8-scan.length:0,total=(scan.length+extra)*dwell;
  if(report)steps.push(trailStep('听候选','终端 · 扫描日志',scan.join('、')+' 各 '+dwell+' ms','0～6 ms 听 44，6～12 ms 听 48。'+(c?'两处都没有听到目标，继续补查。':'在 44 听到 …:03，在 48 听到 …:04。本例查完两处再选。'),null,'',!!c));
  if(extra)steps.push(trailStep('查其余','终端 · 扫描日志',extra+' 条 · '+extra*dwell+' ms','在允许的八条信道中逐一检查尚未听过的信道。'+(report?'前两条不再重复。':'本次从完整列表开始。')));
  return {conditions:['两条可用','线索过期','未收到报告'],steps,figure:'按实际听过的不同信道计时',
    scope:'与参数实验相同，共八条可用信道，每条停留 6 ms。候选在 5 GHz，先听完清单再决定是否补查。',
    result:'扫描用时（'+scan.length+' + '+extra+'）× '+dwell+' = '+total+' ms。'+(c?'本次没有节省扫描时间。':'比逐一听完八条少用 '+(8*dwell-total)+' ms。'),
    limit:'只计停留时间，未计请求、等待和换频。本次扫描日志是教学记录。报告里的可达提示不能证明当前信号或关联结果。',
    refs:{'802.11-2020 §9.4.2.36 · 元素布局':hostFields+'#2323','hostap · 邻居请求':hostFields+'#768','邻居响应':hostFields+'#769'}};
}
const dppCodes='https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/dpp.h';
function provisionEvidence(c){
  const steps=[trailStep('在场公告','灯泡 → 全部','类型 13','灯泡地址末尾 02，手机末尾 01。示例已扫码，公告只用于发现设备。三种情况都能看见这份公告。',lessonPacket('presence'),'dppSubtype'),
    trailStep('请求核对','手机 → 灯泡','类型 0','公共动作类别 4、动作 9，随后为 50 6F 9A、类型 1A 和套件 1。偏移 31 的 00 表示认证请求。',lessonPacket('dppRequest'),'dppSubtype')];
  if(c===2)steps.push(trailStep('记录中断','手机 · 接收记录','未见响应','只有请求，不能判定对方拒绝，也没有交付配置的依据。',null,'',true));
  else {
    const response=lessonPacket('dppResponse',c),status=evidenceValue(response,'dppStatus');
    steps.push(trailStep('认证回应','灯泡 → 手机','类型 1 · 状态 '+status,
      '按反向地址找到 Authentication Response。偏移 32 的 00 10 是小端属性号 0x1000，01 00 表示长度 1 B。偏移 36 的值为 '+status+'。'+(status?'本例角色不兼容，停止认证。':'这里只收到 OK 响应，还要核对确认和配置记录。'),response,'dppStatus',!!status));
    if(!status)steps.push(trailStep('确认','双方 · 教学日志','认证完成','日志记录手机发出认证确认，灯泡核对通过。这一步未传网络配置。'),
      trailStep('查交付','灯泡 · 教学日志','配置已收到','灯泡请求配置并收到配置响应，记录显示配置已接受。尚未给出它与目标 AP 的关联结果。'));
  }
  return {conditions:['完成配置','角色不兼容','未见响应'],steps,figure:'从公开消息头核对配网进度',
    scope:'DPP 2.0 · 一部手机与一盏灯，只有一次尝试。认证消息仅展示公开头和响应状态，配置交付另查日志。',
    result:['确认与配置日志证明本轮已交付，接入结果未知。','Status 1 表示不兼容，本轮停在认证阶段，未交付配置。','收到公告并发出请求，后续认证与配置结果均未知。'][c],
    limit:'示例省略其余属性与保护内容。FCS 只覆盖所示字节。没有执行身份验证，状态值不能代替完整消息核验。',
    refs:{'hostap · 认证响应':dppCodes+'#43','Status 属性':dppCodes+'#67','不兼容':dppCodes+'#105',
      'hostap · 发送不兼容响应':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/dpp_auth.c#923'}};
}
function hotspotEvidence(c){
  const secure=c===0,request=hotspotFrame(secure,'assoc'),reply=hotspotFrame(secure,'reply');
  const target=wireMac(request.fields.find(f=>f.key==='da').octets).slice(-2);
  return {conditions:['优先 OWE','仅支持开放'],figure:'两份互相指向的通告，一次实际选择',
    scope:'5 GHz · 过渡网络。手机看见同一对入口，仅改变终端能力。本例不使用缓存。',
    steps:[
      trailStep('开放入口','…:03 → 全部','Studio · 无 RSN','当前 BSSID 以 03 结尾，Privacy 为 0。厂商元素 50 6F 9A 1C 指向 …:01，给出另一入口的名称 Studio-OWE。',hotspotFrame(false,'beacon'),'other'),
      trailStep('加密入口','…:01 → 全部','AKM 18 · OWE','BSSID 以 01 结尾。本信标隐藏名称，RSN 中 AKM 为 18，过渡元素反向指向 …:03 和 Studio。两份信标仍不能证明手机选了哪个。',hotspotFrame(true,'beacon'),'akm'),
      trailStep('看选择','终端 → …:'+target,'目标 …:'+target,secure?'请求发给 01，填写 Studio-OWE、AKM 18 与组 19 的参数。':'传统终端向 03 请求关联，名称 Studio。请求中没有 RSN 或 OWE 参数。',request,'da'),
      trailStep('看接纳','…:'+target+' → 终端','状态 0',secure?'响应来自 01，状态 0。核对响应中的 AKM 18 和组号 19。还需完成四次握手。':'响应来自 03，状态 0。获得关联标识不代表无线链路已加密。',reply,secure?'group':'status'),
      trailStep('查数据','终端 · 接收日志',secure?'受保护并交付':'开放传输',secure?'本例日志记录四次握手完成，来自 01 的首份受保护单播数据通过核验。':'本例日志记录从 03 收到的首份普通业务数据未使用无线链路保护。')],
    result:'实际关联地址末尾为 '+target+'。'+(secure?'本轮使用 OWE 保护无线链路。':'即使附近同时有 OWE，这台手机仍走开放入口。'),
    limit:'只比较链路保护，未核实热点身份或应用层加密。省去开放系统认证，公钥参数为教学占位。完整握手顺序另见「公共热点报文」。',
    refs:{'RFC 8110 §4.3 · 关联':'https://www.rfc-editor.org/rfc/rfc8110.html#section-4.3','hostap · 过渡类型':hostFields+'#1444',
      'hostap · 对端地址和名称':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/ap/ieee802_11_shared.c#896'}};
}
function exampleTbTime(frame){
  const length=evidenceValue(frame,'length')>>4;
  // Common Info B23–25 uses codes 0 and 1 in these samples.
  const ltfCount=[1,2][evidenceValue(frame,'uplink')>>7&7];
  return heTbTime(ltfCount,{length});
}
function queueEvidence(c){
  const poll=triggerFrame(0,true),{length,preamble,symbolTime,symbols,duration}=exampleTbTime(poll);
  const budget=evidenceValue(poll,'duration'),sifs=16,remaining=budget-sifs-duration;
  const a=queueReportFrame(exampleSta,3,remaining),b=c===2?null:queueReportFrame(targetAp,c===1?0:2,remaining);
  const amounts=[a,b].map(frame=>{
    if(!frame)return null;
    const ctrl=evidenceValue(frame,'bsrControl');
    return (ctrl>>>24)*bsrUnits[ctrl>>>14&3];
  });
  const known=amounts[0]+(amounts[1]??0);
  return {conditions:['两台有积压','乙明确报零','乙漏报'],figure:'按 AID 和发送地址核对同一次轮询',
    scope:'5 GHz。甲 …:02 对应 AID 3，乙 …:03 对应 AID 4。各有一条 BE 队列，每单位 256 B。AP 没有旧记录。步骤 04、05 回看甲在步骤 02 的同一帧。',
    steps:[
      trailStep('读轮询','AP → 甲、乙','BSRP · 类型 4','Common Info 低四位为 4。两项 User Info 各 5 B，从偏移 24 和 29 读出 AID 3、4。这里安排回复报告的机会。',poll,'length'),
      trailStep('甲回复','甲 → AP',amounts[0]+' B','QoS Null 中的 HE 控制标识为 3。缩放编码 1 取 256 B，Queue Size All 为 3。只报一个队列，不能把 High 和 All 相加。',a,'bsrControl'),
      b?trailStep('乙回复','乙 → AP',amounts[1]+' B',c===1?'乙发回了报告，队列值 0。只说明上报时该队列为空。':'同样的缩放编码，乙报告 2 个单位。核对发送地址，避免重复统计甲。',b,'bsrControl'):
        trailStep('等乙回复','AP · 接收日志','未见报告','本轮等待结束，AP 不知道乙积压多少。没有报文可供读取。',null,'',true),
      trailStep('核对预约','回看甲的回应',remaining+' μs','本例按 ns-3.45 的算法核对回应帧。UL Length '+length+' 对应 '+symbols+' 个数据符号，HE TB 用时 '+preamble+' + '+symbols+' × '+symbolTime+' = '+duration+' μs。触发帧预留 '+budget+' μs，扣掉 SIFS 和一次上行，剩 '+budget+' − '+sifs+' − '+duration+' = '+remaining+' μs。两台分配到同一时段的不同 RU，时间只扣一次。',a,'duration'),
      trailStep('确认策略','甲 → AP','No Ack','本例的 QoS Null 只报告队列，不要求立即确认。QoS Control 偏移 24，首字节 0x20 的 B5–6 取 1。预约余量不表示 AP 将发送 ACK。',a,'qos'),
      trailStep('汇总','AP · 调度输入',known+' B 已知',b?amounts.join(' + ')+' = '+known+' B。':'只统计甲，乙保留未知，可重新询问。')],
    result:b?'本轮收到两份报告，报告量合计 '+known+' B。':'仅确认甲报告了 '+known+' B，不能把它当成两台的总量。',
    limit:'教学假设为单独的 BSRP、一个 2× HE-LTF、GI 1.6 μs、无分组扩展。省略聚合外层和填充。No Ack 是本例选择，余量算法取自具体实现。非整单位报告可能量化。后续分配另查 Basic Trigger。',
    refs:{'Wireshark 4.6 · BSRP':dissector+'#L38009-L38018','BSR 控制标识':dissector+'#L27245-L27263','BSR 位段':dissector+'#L55602-L55625',
      'ns-3.45 · QoS Null 回应时长':'https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/model/he/he-frame-exchange-manager.cc#L1877-L1913',
      'Linux 6.12 · No Ack 编码':wlanSource+'#L266-L271',
      'IEEE 802.11ax-2021 · 第 90 页表 9-24f 缩放编码':'https://ieeexplore.ieee.org/document/9442429',
      'BSR 缩放值交叉核对 · 公开文本表 5':'https://patentimages.storage.googleapis.com/8c/8b/84/74940f5b60b662/US20240107371A1.pdf#page=53'}};
}
function cacheEvidence(c){
  const request=cacheRequest(c!==2),candidate=request.fields.find(f=>f.key==='cacheId');
  const local=Array.from({length:16},(_,i)=>i);
  if(c===1)local[15]=16;
  const hit=candidate?.octets.every((x,i)=>x===local[i])??false;
  return {conditions:['有效且匹配','标识不同','未列候选'],figure:'同一企业 BSS · 比对候选与目标记录',
    scope:'已完成开放系统认证，假设身份、安全策略和记录有效期均符合。固定回到 …:01，标识为教学占位值。',
    steps:[
      trailStep('查请求','终端 → AP',candidate?'1 个候选':'未列候选',candidate?'RSN 长度 38 B。20 B 基础参数后，01 00 表示一个标识，紧跟 16 B。':'RSN 长度为 20 B，到能力字段即结束。数量和列表都缺失，不能把随后的字节当作计数。',request,candidate?'cacheId':'rsn'),
      trailStep('查缓存','AP · 本地记录',hit?'匹配':'未匹配','有效记录为 '+hexBytes(local)+'。'+(hit?'16 个字节全部相同。':candidate?'末字节 10 与 0f 不同，不能复用。':'没有可比对的请求标识。'),null,'',!hit),
      trailStep('查响应','AP → 终端','关联状态 0','接纳关联仍不能证明命中缓存。需要下一个阶段的记录。',joinSample(5),'status'),
      trailStep('查后续','认证日志',hit?'省去完整 EAP':'执行完整 EAP',hit?'本例记录缓存复用成功，随后执行四次握手。':'本例策略允许完整认证，EAP 成功后再执行四次握手。')],
    result:hit?'目标记录匹配，接入记录也确认复用。本轮仍执行四次握手。':'本轮未复用缓存。即使关联成功，仍需完整认证。',
    limit:'只核对公开的标识与阶段记录，省略认证材料和后台处理。缺一段抓包不能证明省去了 EAP。',
    refs:{'Wireshark 4.6 · RSN 列表':dissector+'#L22390-L22581'}};
}
function filsEvidence(c){
  const {unit,normal,math}=filsBudget(['success','authFailure','assocTimeout'][c],extraLessons.fils.setting);
  const steps=[
    trailStep('认证请求','终端 → AP','算法 4 · 事务 1','核对目标 …:01。04 00 对应 FILS 共享密钥认证（无 PFS），事务 1 是请求。',filsAuth(false),'algo'),
    trailStep('认证响应','AP → 终端',c===1?'状态 1':'状态 0','第 1 格结束，事务 2 来自同一 AP。'+(c===1?'明确失败，不进入快速关联。':'本次认证通过，接着看关联。'),filsAuth(true,c===1),'status',c===1)];
  if(c!==1)steps.push(trailStep('关联请求','终端 → AP','同一 BSSID','第 2 格向 …:01 发起关联。保留固定参数、网络名和速率，省略 FILS 会话与保护内容。',joinSample(4),'bssid'),
    c===2?trailStep('等关联响应','终端日志','未收到','第二格等待结束。未收到回复，不知道 AP 是否接纳。',null,'',true):
      trailStep('关联响应','AP → 终端','状态 0 · AID 3','状态为 0。本例另有终端记录确认关联验证通过，仅凭可见状态码不能证明这一点。',joinSample(5),'status'));
  if(c)steps.push(trailStep('允许回退','接入日志','再用 '+normal+' ms','假设允许从头按普通流程接入。前面已花的时间不退还。'));
  return {conditions:['快速成功','认证失败','关联超时'],figure:'同一 AP · 认证与关联各一格',
    scope:'已找到网络，每格 '+unit+' ms。只取认证固定参数和关联的通用字段，省略 ERP、会话信息与保护材料。',steps,
    result:(c===2?'第 2 格才超时。':'')+math,
    limit:'时长是对照模型。FILS Discovery 只提供发现线索，不能用来确认采用了本例的认证方式。',
    refs:{'Wireshark 4.6 · 认证算法':dissector+'#L2085-L2097'}};
}
function rangingEvidence(c){
  const times=[[1000,1030,51030,51060],[1000,1040,51030,51070]];
  if(c===0)times[1][1]=null;
  if(c===2)times[0][3]=null;
  const steps=[trailStep('看安排','AP → 终端','第 1 轮 · 甲乙','合成调度记录 R1。AID 3 和 4 获得本轮上行测距训练机会。排到本轮不代表两台都能测出距离。')];
  const results=times.map(([t1,t2,t3,t4],i)=>{
    const who='甲乙'[i],ok=t2!=null&&t4!=null,rtt=ok?(t4-t1)-(t3-t2):null;
    steps.push(trailStep('查'+who+'训练',who+' ↔ AP','AID '+(3+i),'时间单位 ns。终端发上行 NDP 的 t1 = '+t1+'，AP 收到的 t2 = '+(t2??'缺失')+'。AP 发下行 NDP 的 t3 = '+t3+'，终端收到的 t4 = '+(t4??'缺失')+'。',null,'',!ok));
    const value=ok?concise(rtt*0.3/2)+' m':'缺测';
    steps.push(trailStep('算'+who+'距离','配对测量记录',value,ok?'同一时钟内先相减。往返传播时间 = ('+t4+' − '+t1+') − ('+t3+' − '+t2+') = '+rtt+' ns。距离 ≈ '+rtt+' × 0.30 ÷ 2 m。':'没有完整的四个时间戳。保留缺测，不能填零或借用另一台的时刻。',null,'',!ok));
    return who+' '+value;
  });
  return {conditions:['乙缺上行','两台完整','甲缺下行'],figure:'6 台分 3 轮 · 放大第一轮',
    scope:'测距解码日志。NDP 用训练信号估计到达时刻，无 MAC 数据载荷。按轮次、终端和方向配对，时间戳均取 ns。',steps,
    result:results.join('，')+'。轮数给出测量机会，距离还取决于实际观测。',
    limit:'使用双向测距的理想时间差，传播速度近似 0.30 m/ns。省略调度间隔、反馈帧编码、多径、时钟漂移和校准。单一距离不能确定坐标。',
    refs:{'MathWorks · NDP 时间戳与距离':'https://www.mathworks.com/help/wlan/ug/802-11az-indoor-positioning-using-super-resolution-time-of-arrival-estimation.html'}};
}
function groupEvidence(c){
  const received=[[1,0,null,1],[1,1,null,1],[1,1,1,1]][c];
  const steps=[trailStep('核对发送','AP · 发送日志','TID 0 · 序号 100','组 01:00:5e:00:00:01 的四名成员已建约。发送一份，随后分别查询接收结果。')];
  const missing=[],unknown=[];
  received.forEach((bit,i)=>{
    const who='甲乙丙丁'[i];
    if(bit==null){
      unknown.push(who);
      steps.push(trailStep('等'+who+'反馈','AP · 超时','未知','未收到该成员的反馈，既无起始序号也无位图，不能补一个零。',null,'',true));
      return;
    }
    const frame=gcrResponse(i,bit),ok=evidenceValue(frame,'bitmap')%2;
    if(!ok)missing.push(who);
    steps.push(trailStep(who+'反馈',who+' → AP',ok?'B0 = 1':'B0 = 0','按 TA 识别成员。BA 类型为 6，同组起始序号 100，读位图首字节最低位。'+(ok?'已确认这一份。':'收到有效反馈，但序号 100 未获确认。'),frame,'bitmap',!ok));
  });
  return {conditions:['有零位也有缺报','仅缺反馈','全部确认'],figure:'同一序号 · 四名成员逐一核对',
    scope:'本组四名成员的发送地址末字节依次为 02～05，仅用于本例。省略建约与逐个请求。',steps,
    result:(missing.length?'按示例策略补发序号 100，依据是'+missing.join('、')+'的零位。':'未发现明确的零位。')+
      (unknown.length?unknown.join('、')+'的接收状态未知，需补查。':'四名成员均已确认，无需补发。'),
    limit:'仅对照一份数据。零位表示这一序号未获确认，不能由此断定丢失原因。超时后的再次查询与重试上限取决于策略。',
    refs:{'Wireshark 4.6 · GCR 类型':dissector+'#L37682-L37692',...baRef}};
}
function pathEvidence(c){
  const direct=prepFrame(false,42),relay=prepFrame(true,[42,41,43][c]);
  const sn=x=>evidenceValue(x,'prep_targ_sn'),metric=x=>evidenceValue(x,'prep_metric');
  const costB=metric(relay)+2,costC=metric(direct)+9,delta=sn(relay)-sn(direct);
  const next=delta>0||(!delta&&costB<costC)?'B':'C';
  return {conditions:['同样新鲜','经 B 的较旧','经 B 的较新'],figure:'A 到 C · 同一轮查路的两条候选',
    scope:'A、B、C 地址尾号依次为 01、02、03。先收到 C 直回的 PREP，再收到 B 转来的回复。两条均有效，本例不发生序号回绕。',
    steps:[
      trailStep('先收直达','C → A','目标序号 '+sn(direct),'目的为 C，帧内累计度量 0。A 加入最后一跳代价 9，暂记下一跳 C。',direct,'prep_targ_sn'),
      trailStep('收到转发','B → A','目标序号 '+sn(relay),'目标仍是 C，发送者却是 B。发起序号 7 只用于关联请求。比较的是目标序号 '+sn(relay)+' 和 '+sn(direct)+'。',relay,'prep_targ_sn'),
      trailStep('核对代价','A · 接收端','经 B 共 '+costB,'帧内度量 '+metric(relay)+' 是到 B 为止的累计值。A 加上 A 到 B 的 2，得到 '+costB+'。'+(delta<0?'这份回复更旧，不能用低代价覆盖新记录。':'比较前先检查新鲜度。'),relay,'prep_metric',delta<0),
      trailStep('更新表项','A · 转发表','去 C 先发 '+next,'目的 C，下一跳 '+next+'，目标序号 '+Math.max(sn(relay),sn(direct))+'，代价 '+(next==='B'?costB:costC)+'。')],
    result:delta===0?'相同目标序号，示例取较低的 5，下一跳改为 B。':delta<0?'5 虽小于 9，但经 B 的回复更旧，保留直连。':'经 B 的回复更新，采用新记录。',
    limit:'只看两份 PREP 与本地链路代价。度量为教学值，忽略切换滞回、主动树和序号回绕。真实实现还检查链路与表项状态。',
    refs:{'Linux 6.12 · 目标序号与度量':linuxTree+'net/mac80211/mesh_hwmp.c#L428-L464','Wireshark 4.6 · PREP':dissector+'#L36218-L36241'}};
}
function markEvidence(c){
  const frame=markedData([5,6,0][c]),ds=evidenceValue(frame,'dsByte'),tid=evidenceValue(frame,'qos')&15;
  const ac=['BE','BK','BK','BE','VI','VI','VO','VO'][tid];
  return {conditions:['取高三位','按业务映射','清除标记'],figure:'同一份 IPv4 数据 · 只改变发送策略',
    scope:'固定上行 QoS Data，MAC 头 26 B，LLC/SNAP 8 B，IPv4 首部 20 B。UDP 无载荷。未设置链路加密。',
    steps:[
      trailStep('读 IP 头','终端 · IP','DSCP '+(ds>>2)+' · ECN '+(ds&3),'从偏移 34 读 IPv4。偏移 35 的 ba 为 10111010，高六位 101110，低两位 10。',frame,'dsByte'),
      trailStep('查规则','终端 · 分类','UP '+tid,['46 右移三位得 5。','本例按 RFC 8325 将 EF 46 映射到 UP 6。','本地把无线优先级重置为 0，IP 字节不变。'][c]),
      trailStep('核对发出','终端 → AP','TID '+tid+' · '+ac,'回到偏移 24 的 QoS Control，取第一个字节的低四位。只有看到它才能确认实际无线标记。',frame,'qos')],
    result:'同一个 DSCP 46，这次进入 '+ac+'。继续到 <a href="#features/edca">EDCA</a> 看该队列如何竞争。',
    limit:'仅演示三种本地策略。空口上的 TID 无法单独证明分类规则或保证发送先后。'};
}
function attemptEvidence(c){
  const rate=[24,48][c],ok=c?[1,0,0,1,0,0,1,0,0,1]:[1,1,0,1,1,1,1,1,1,1];
  let ordinal=1;
  const attempts=ok.map((ack,i)=>{
    const retry=i>0&&!ok[i-1],seq=ordinal;
    if(ack)ordinal++;
    return {seq,ack,retry};
  });
  const success=attempts.filter(t=>t.ack).length,unique=new Set(attempts.map(t=>t.seq)).size;
  const steps=attempts.map(({seq,ack,retry},i)=>trailStep('试发 '+(i+1),'序号 '+seq+(retry?' · 重试':' · 首发'),ack?'收到 ACK':'未见 ACK',
    (retry?'保留原序号，Retry = 1。':'新数据，Retry = 0。')+(ack?'本次尝试计一次成功，下次使用新序号。':'本次未获确认，下一次按同档位重试。超时不能直接证明对端没收到。'),null,'',!ack));
  return {conditions:['24 Mbps','48 Mbps'],figure:'同一发送方 · 按尝试顺序记录 ACK',
    scope:'沿用「一般」条件的成功次数。每份等长，按序号逐份发送，尝试间无其他流量。顺序为教学假设。',steps,
    result:rate+' × '+success+' ÷ '+attempts.length+' = '+rate*success/attempts.length+' Mbps。按序号去重，'+unique+' 份不同数据最终均获确认。逐次尝试的成功率为 '+success+'/'+attempts.length+'，即 '+success*10+'%。',
    limit:'固定十次尝试，两档交付的不同数据份数并不相同。此分数未计入 ACK、退避等开销，不能当作实测吞吐量。'};
}
function durationEvidence(c){
  const frame=triggerFrame(0),{length,bound,preamble,symbolTime,symbols,duration}=exampleTbTime(frame);
  const {legacy,legacySymbol,lengthOffset,ltf}=tbExample;
  // Keep the receiver log independent of the duration calculated from the trigger.
  const end=[624,638.4,null][c];
  return {conditions:['时长相符','多一个符号','缺结束时刻'],figure:'Basic Trigger · 从长度编码到时间记录',
    scope:'5 GHz、20 MHz，AID 4 在 RU 54。HE TB，1 个 2× HE-LTF，GI 1.6 μs。无分组扩展、无中插训练。以响应起点为 0。',
    steps:[
      trailStep('读公共项','AP → 终端','UL Length '+length,'偏移 16 的两字节按小端右移 4 位得 '+length+'。HE TB 要求除以 3 余 1，480 余 0，不能用于这组响应。',frame,'length'),
      trailStep('查分配','终端 · AID 4','RU 54','查第二项 User Info。公共项给 GI 1.6 μs，数据符号为 12.8 + 1.6 = '+symbolTime+' μs。',frame,'userB'),
      trailStep('算时长','HE TB 模型',duration+' μs',`长度换算上界 ${legacy} + ${legacySymbol} × ⌈(${length} + ${lengthOffset}) ÷ 3⌉ = ${bound} μs。前导为 ${legacy} + 4 + 8 + 8 + ${ltf} = ${preamble} μs。数据符号向下取整 ⌊(${bound} − ${preamble}) ÷ ${symbolTime}⌋ = ${symbols}，总计 ${preamble} + ${symbols} × ${symbolTime} = ${duration} μs。`),
      trailStep('查回复','AP · HE TB 日志',end==null?'结束未知':end+' μs','AID 4 从 0 μs 开始。'+(end==null?'接收记录截断，无法核对时长。':'结束于 '+end+' μs，'+(end===duration?'与推算一致。':'超出 '+(end-duration).toFixed(1)+' μs，复查记录配对和配置。')),null,'',c!==0)],
    result:['观察时长与本轮指派相符。','这条反例记录不符合本轮时长。','只有触发帧，无法确认终端发满了这段时间。'][c],
    limit:'这里只算响应 PPDU。SIFS、Trigger、确认都在其外。Duration/ID 的预约时间、UL Length 和载荷长度是三个量。接收日志为教学数据。',
    refs:{'MathWorks · HE TB 长度约束':'https://www.mathworks.com/help/wlan/ref/wlanhetbconfig.html',
      'ns-3.45 · HE TB 时长换算':'https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/model/he/he-phy.cc#L250-L293',...triggerSources}};
}

function deliveryEvidence(c){
  const ids=[1,2,4,5],tid=6,ssn=1;
  const steps=ids.map(n=>{
    const frame=markedData(tid,n,false),seq=evidenceValue(frame,'seq')>>4;
    return trailStep('收到 '+seq,'终端 → AP','TID 6 · '+(seq<3?'交付':'暂存'),
      'Sequence Control 右移四位得 '+seq+'。'+(seq<3?'接收日志显示已交给上一层。':'缺少序号 3，接收日志显示先放入重排队列。'),frame,'seq');
  });
  const bitmap=ids.reduce((mask,n)=>mask|(1<<(n-ssn)),0);
  const ba=ackPacket('compressed',[{tid,ssn,map:[bitmap,...dummyOctets(7)],sent:5}]);
  steps.push(trailStep('对照 BA','AP → 终端','首字节 0x'+frameHex(bitmap),
    'SSN 为 1，低位先读，前五位为 1、1、0、1、1。第 4、5 帧均已确认，但 BA 没有记录它们的交付时刻。',ba,'map0'));
  if(c===1)steps.push(trailStep('补回 3','终端 → AP','Retry = 1','同一 TID 的 3 重传到达。接收日志新增交付 3、4、5。',
    amendTrail(markedData(tid,3,false),{fc:[[136,9],'上行 QoS Data，Retry 为 1，保留原序号。']}),'seq'));
  if(c===2)steps.push(trailStep('等到超时','AP · 接收日志','跳过 3','本例策略允许跳过缺口，按顺序交出 4 和 5。没有收到 3。',null,'',true));
  const [delivered,held,skipped]=extraLessons.reorder.run(c,1).stats.map(s=>s[1]);
  return {conditions:extraLessons.reorder.options,figure:'从确认位图回查接收端的交付日志',
    scope:'同一终端上行，TID 6。已建立压缩块确认会话。发送 1～5，列出接收端可见的 MPDU，省略聚合外层。',steps,
    result:'已交 '+delivered+' 份，暂存 '+held+' 份，跳过 '+skipped+' 份。下一期望序号为 '+(c?6:3)+'。',
    limit:'位图是补回或超时之前的快照。交付指交给上一层，需另查接收端日志，不能推断应用读到了哪些数据。',refs:baRef};
}
function powerEvidence(c){
  const dynamic=c!==2,request=smpsRequest(dynamic),two=c===0;
  const steps=[
    trailStep('看上限','终端 → AP','支持双流','关联请求里的 HT 接收 MCS 位图以 ff ff 起头，支持 0～15。其中 8～15 对应两条空间流。',request,'htMap'),
    trailStep('读模式','终端 → AP',dynamic?'动态省电':'静态省电','同一请求的 HT Capabilities Info 取 B2–3。'+(dynamic?'编码 1。要发双流，先看本轮是否做了准备。':'编码 0。本例只安排单流。'),request,'flags')];
  if(dynamic){
    const rts=amendTrail(controlSample('rts',0),{ra:[exampleSta,'本次下行的目标终端。'],ta:[exampleAp,'由 AP 发起准备交换。']});
    const cts=amendTrail(controlSample('rts',1),{ra:[exampleAp,'回应先前发出 RTS 的 AP。']});
    steps.push(trailStep('先发 RTS','AP → 终端','RA …:02','本例用 RTS 给终端准备接收的机会。核对发送者为 AP。',rts,'ra'),
      c===3?trailStep('等 CTS','AP · 超时','未见回应','本轮等待结束，AP 暂缓数据发送。',null,'',true):
        trailStep('收到 CTS','终端 → AP','RA …:01','回应地址与 RTS 发送者一致。完成准备后，AP 仍可能只发一流。',cts,'ra'));
  }
  if(c!==3)steps.push(trailStep('核对数据','接收端 · PHY 日志',two?'HT MCS 8':'HT MCS 0',
    '同一轮下行数据，HT 混合格式，20 MHz。接收端解出 HT-SIG 的 MCS 为 '+(two?'8，对应两流。':'0，对应一流。')));
  return {conditions:['动态两流','动态一流','静态一流','未见 CTS'],figure:'从接收能力到本轮下行数据',
    scope:'同一关联期间，终端未另行更新 SMPS 模式。只看 HT，不用 VHT 的 MCS 表。控制帧采用独立示例时长。',steps,
    result:c===3?'本轮未发数据，不能填入实发流数。':'终端支持两流。本轮实际发送'+(two?'两':'一')+'条空间流，依据是数据的物理层记录。',
    limit:'PHY 记录是教学摘要。接收链开启情况和功耗还需设备侧观测。这里未展开其他允许的准备方式。',
    refs:{'Wireshark 4.6 · HT 省电模式':dissector+'#L2765-L2768'}};
}
function punctureEvidence(c){
  const omitted=punctureMask(4),used=[1,2,3,4].filter(n=>!(omitted&(1<<(n-1))));
  const actual=[used,[1],null][c];
  return {conditions:['按图案发送','只发主信道','缺接收记录'],figure:'从低到高标记四个 20 MHz 频块',
    scope:'80 MHz 单用户 EHT 示例。主信道在第 1 格，第 2 格受扰。两端支持本例的非 OFDMA 打孔图案。与 320 MHz 独立例帧分开读。',
    steps:[
      trailStep('读通告','AP · EHT 工作信息','禁用位图 0x000'+omitted,'图中从 1 开始数，位图从 B0 开始数。B1 为 1，表示第 2 格禁用。'),
      trailStep('查图案','发送端 · 配置','可用 '+used.length*20+' MHz','本例允许名义 80 MHz 跳过第 2 格。第 '+used.join('、')+' 格仍可用，主信道保留。'),
      trailStep('看实发','接收端 · PPDU 日志',actual?actual.length*20+' MHz 参与':'范围未知',[
        '同一包解出名义宽度 80 MHz，打孔指示对应第 2 格静默。参与的是第 1、3、4 格。',
        '这次只解出主信道上的 20 MHz 数据，没有发一个打孔的 80 MHz 包。',
        '只看到工作信息。没有本次物理层记录，无法判断实际占用。'][c],null,'',!actual)],
    result:actual?'这次参与的是第 '+actual.join('、')+' 格，共 '+actual.length+' × 20 MHz。':'只能给出允许的图案，不能由通告推出这次发了多少。',
    limit:'使用解析后的指示摘要。针对单次发送核对，不把频谱宽度换算成实测速率。'};
}
function weightEvidence(c){
  const path=c?180:90,updated=c===2,weight=updated?-180:-90,residual=path+weight;
  const amplitude=Math.sqrt(2+2*Math.cos(residual*Math.PI/180));
  const steps=[
    trailStep('看反馈','接收端 → 发射端','训练 12 · 90°','H₁ 的相位为 0°，H₂ 相对它超前 90°。两路到达幅度各为 1。'),
    trailStep('查路径','接收端 · 参考测量','相对 '+path+'°',c?'路径已变为 180°，发射端需要新反馈才知道这次变化。':'训练后路径未变。')];
  if(updated)steps.push(trailStep('重新训练','接收端 → 发射端','训练 13 · 180°','新反馈覆盖了训练 12 的旧值。'));
  steps.push(trailStep('查权重','发射端 · 数据 27',c===3?'记录缺失':weight+'°',c===3?'有旧反馈，没有这次发射权重记录，无法还原实际补偿。':
    '发射记录引用训练 '+(updated?13:12)+'。第 1 路保持 0°，第 2 路补偿 '+weight+'°，到达相差 '+path+'° + ('+weight+'°) = '+residual+'°。',null,'',c===3));
  if(c!==3)steps.push(trailStep('算合成','接收端 · 模型',concise(amplitude),'两路单位幅度相加，合成幅度 = √(2 + 2 cos '+residual+'°) ≈ '+concise(amplitude)+'。'));
  return {conditions:['路径未变','沿用旧权重','重新训练','权重缺失'],figure:'一个子载波 · 把反馈编号与发射记录配对',
    scope:'固定一路为相位参考。相位来自合成的信道摘要，补偿角来自发射端记录。两路幅度和总发射条件不变。',steps,
    result:['补偿后同相，幅度为 2。','仍补偿 −90°，两路相差 90°，幅度从 2 降到约 1.41。','更新补偿后重新同相，幅度回到 2。','反馈只说明测到了什么，不能确定这次用了哪组权重。'][c],
    limit:'只算一个子载波的相对幅度。省略真实反馈压缩、权重归一化和噪声，不由此推断吞吐量。'};
}
function dupEvidence(c){
  const mcs=[14,null,0][c];
  return {conditions:['指示为 14','指示缺失','指示为 0'],figure:'同一包先查格式，再查数据 MCS',
    scope:'接收端物理层解码摘要，编号 27。160 MHz，单用户、单空间流、非 OFDMA、无打孔。三个条件分别给出一份独立记录。',
    steps:[
      trailStep('对齐格式','接收端 · 包 27','EHT MU · 单用户','EHT MU 格式可以承载单用户数据。本例只含一个用户，整段 160 MHz 分给它。'),
      trailStep('查数据指示','EHT-SIG · 用户项',mcs==null?'MCS 缺失':'MCS '+mcs,
        ['用户项给出 14，在本例配置下指示 EHT DUP。','用户项没有可靠解码，不能把缺失填为 0。','用户项给出普通 MCS 0，本次没有使用 EHT DUP。'][c],null,'',mcs==null),
      trailStep('看受扰区','接收端 · 观测','左半受扰','右半仍有信号。观察到两侧能量或一侧受扰，都不足以判断发送的内容是否重复。')],
    result:['可确认启用。两半重复承载同一份信息，不能按两份载荷计。','缺少关键指示，是否启用仍未知。','有明确的其他 MCS 指示，本轮未启用。'][c],
    limit:'使用逻辑解码记录，不把 MCS 当作 MAC 字节。模式指示也不能证明本次数据校验成功。'};
}
