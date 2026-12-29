function erpTrail(mode,condition=0) {
  const s=trailStep,selector=!mode&&condition,legacy=mode&&condition===1;
  const frame=managementSample('legacy',1);
  const p=trailCopy(frame,f=>!f.key.startsWith('ext'));
  const flags=[0,3,2][condition];
  if(mode){
    p.add('ERP','erpHead','ERP Information',[42,1],'ID 42，长 1 B，出现于本例 2.4 GHz ERP BSS。',byOrder);
    p.add('ERP','erp','ERP Parameters',[flags],`B0 NonERP Present = ${flags&1}，B1 Use Protection = ${flags>>1}，B2 Barker Preamble Mode 为 0，其余保留位清零。`,oneByte);
  }
  for(const f of frame.fields.filter(f=>f.key.startsWith('ext'))) {
    p.add(f.group,f.key,f.name,selector&&f.key==='ext'?[50,5]:f.octets,f.note,f.format);
  }
  if(selector)p.add('扩展速率','member','BSS Membership Selector',[255],'0xff 的低七位取 127，在这里是 HT PHY 成员资格选择器。不能乘 0.5 当作 63.5 Mbps。',oneByte);
  const packet=p.finish(true),reject=!mode&&condition===2,protect=mode&&flags;
  const steps=[s('速率集合','AP → 全部','8 + 4 项','前八项在 ID 1，其余速率在 ID 50。0x96 的最高位为 1，低七位为 22，表示 11 Mbps 基本速率。',packet,'rate3'),
    mode?s('保护要求','ERP 通告',protect?'启用保护':'无需 ERP 保护',legacy?'已有非 ERP 成员，本例同时置 B0 和 B1。':protect?'重叠网络中检测到传统设备，本例只置 B1。不能推断本 BSS 内一定有传统成员。':'B0 和 B1 清零。本例不因传统设备加保护。',packet,'erp'):
      s('成员筛选','终端检查',reject?'不支持 HT':selector?'满足 HT':'仅核对基本速率',selector?'末尾的 0xff 不增加一种速率。终端还必须满足 HT 成员资格。':'没有附加的 HT 资格要求，需支持所有标为基本的速率。',packet,selector?'member':'extended3',reject)];
  if(mode&&protect)steps.push(s('预约','发送方 → 自己','CTS-to-self','本例选能被旧终端识别的速率，CTS 的 RA 为本机地址。其他终端据 Duration 推迟发送。保护开销受控制帧速率影响。',amendTrail(controlSample('rts',1),{ra:[exampleSta,'发送者使用自己的地址。'],duration:[[210,0],'示例为 SIFS 10 μs 加后续交换 200 μs，不包括 CTS 本身。']}),'duration'));
  steps.push(s('结果','终端记录',reject?'跳过候选':protect?'保护后发送':'通过本项检查',reject?'即使能收下基本速率，仍不满足该网络要求。':mode?'保护帮助旧站退让，数据仍可用 ERP-OFDM 发送。':'该检查通过后还要完成关联。实际发送速率另看 PHY 元数据。'));
  return {modes:['成员资格','ERP 保护'],conditions:mode?['无传统邻居','本 BSS 有旧站','相邻 BSS 有旧站']:['未要求 HT','要求且支持 HT','要求但不支持'],condition,steps,
    scope:'2.4 GHz · 只展示影响本次判断的基本速率、选择器或保护字段。',
    figure:trailReadings(mode?[['NonERP',flags&1],['Protection',flags>>1],['额外动作',protect?'CTS-to-self':'无']]:[['速率项','12 个'],['选择器',selector?'HT':'无'],['本项判断',reject?'跳过':'通过']]),
    result:mode?'成员状态和保护要求分别看 B0、B1。一个占用信道的低速数据帧和一次额外的保护交换也要分别计时。':'速率表中先辨别成员资格，再换算普通速率。基本位描述准入要求。',
    limit:'仅演示一项成员选择器和一种保护策略。省略完整 HT 能力及其他保护方式。',
    refs:{'hostapd · ERP 判定':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/1788f701327a5a4ec84ee699b407ab56b397b96c/src/ap/beacon.c','成员选择器':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/e594e6077b0a2b5332ec4df047638d9f5af51b4f/src/common/ieee802_11_defs.h'}};
}
function queueTrail(mode,condition=0) {
  const s=trailStep,modes=['队列争用','TXOP 预算','RTS 与 CTS'];
  const refs={'WMM 参数':qosSource,'ns-3 · 内部碰撞':'https://www2.nsnam.org/docs/models/html/wifi-design.html','控制帧头':wlanSource+'#L1598-L1609'};
  if(mode===2) {
    const lost=condition===2,slow=condition===1,cts=slow?44:28,nav=16+200+16+28,request=16+cts+nav;
    const rts=amendTrail(controlSample('rts',0),{duration:[wireLE(request,2),`从 RTS 结束算起。SIFS 16 + CTS ${cts} + 剩余 ${nav} = ${request} μs。`]});
    const steps=[s('请求','终端 A → AP',request+' μs','A 希望保护一个 200 μs 的数据 PPDU。B 听不到这个 RTS。',rts,'duration')];
    if(lost)steps.push(s('没有应答','A 的接收日志','等待超时','A 没收到匹配 CTS，不能据此判定 AP 是否发送。此次不发数据，重新退避。Duration 不是 CTS 超时定时器。',null,'',true));
    else steps.push(s('允许','AP → A',nav+' μs','B 能听到 CTS，按剩余时间设置 NAV。CTS 自己已经结束，不再计入剩余预约。',amendTrail(controlSample('rts',1),{duration:[wireLE(nav,2),`${request} − 16 − ${cts} = ${nav} μs。`]}),'duration'),
      s('数据','A → AP','200 μs','SIFS 之后发送。此处是一条持续时间记录，不从 MAC 长度反推实际波形。'),
      s('收尾','AP → A','剩余 0 μs','末尾 ACK 用 28 μs。三次 SIFS 都为 16 μs。B 还要检查物理信道和退避。',controlSample('rts',2),'duration'));
    return {modes,conditions:['CTS 用 28 μs','CTS 用 44 μs','A 未收到 CTS'],condition,steps,
      scope:'5 GHz · 对照不同控制帧时间预算。数据与 ACK 时长固定。',
      figure:trailReadings([['RTS 预约',request+' μs'],['A 收到 CTS',lost?'未见':cts+' μs'],['数据',lost?'未发':'已确认']]),
      result:lost?'没有匹配 CTS，不能将计划中的 200 μs 记为已发数据。':`从 RTS 结束到 ACK 结束共 ${request} μs。CTS 后仍为 16 + 200 + 16 + 28 = 260 μs。`,
      limit:'控制帧时间是独立设定值。实际响应速率和超时需要结合速率集、PHY、硬件计时与日志。',refs};
  }
  const tx=mode===1,vo=edcaModel(3,2),be=edcaModel(0,[1,0,3][condition]),same=be.time===vo.time;
  const packet=noticeFrame('wmm',{}),each=[440,740,1510][condition],count=Math.floor((vo.txop+16)/(each+16)),used=count?each*count+(count-1)*16:0;
  const steps=tx?[
    s('获准发送','终端 · VO',vo.txop+' μs','从 AC_VO 的末两字节读出 47，单位为 32 μs。47 × 32 = 1504 μs。这里假设语音队列刚赢得信道。',packet,'ac3'),
    s('装入交换','发送预算',count+' 轮',`每轮数据、SIFS 和 ACK 合计 ${each} μs。轮间还隔 16 μs。取满足 n × ${each} + (n − 1) × 16 ≤ 1504 的最大非负整数。`),
    s('检查剩余','本轮选择',vo.txop-used+' μs 未用',count?'下一轮加上间隔会超出本例预算。剩余时间不计为有效载荷。':'单轮也放不下。示例选择缩短载荷再安排，未按零时长交付。',null,'',!count)
  ]:[
    s('读参数','同一终端 · VO / BE','两套队列','5 GHz，SIFS 16 μs，Slot 9 μs。VO 的 AIFSN 为 2，CWmin 为 3。BE 分别为 3 和 15。',packet,'ac3'),
    s('倒计时','本地计时器',same?'同刻归零':'先后归零',`VO = 16 + (2 + 2) × 9 = ${vo.time} μs。BE = 16 + (3 + ${be.backoff}) × 9 = ${be.time} μs。期间信道持续空闲。`,packet,'ac0'),
    s('内部仲裁','终端选择',same?'VO 获胜':vo.time<be.time?'VO 先发':'BE 先发',same?'同一台终端只发出 VO。BE 发生内部虚拟碰撞，竞争窗从 15 增至 31，重新抽取退避值。空口没有两份帧相撞。':'后归零的队列冻结，待信道重新空闲并满足 AIFS 再继续。',null,'',same)
  ];
  return {modes,conditions:tx?['每轮 440 μs','每轮 740 μs','每轮 1510 μs']:['同刻归零','下载先发','语音先发'],condition,steps,
    scope:tx?'按公告检查发送机会，再对照示例交换的完整耗时。':'对照同一终端的两个业务队列。二者按各自的参数退避，内部仲裁只放行一个队列。',
    figure:trailReadings(tx?[['预算',vo.txop+' μs'],['完整交换',count+' 轮'],['已用',used+' μs']]:[['语音 VO',vo.time+' μs'],['下载 BE',be.time+' μs'],['内部碰撞',same?'有':'无']]),
    result:tx?'把 ACK 和帧间隔计入 TXOP。只计算数据发送时间会多装一轮或高估余量。':'语音有更有利的竞争参数，也可能因抽到较长的退避而晚于普通下载。',
    limit:'只演示一轮本地竞争。TXOP 不含接入前等待，未模拟特殊延长、分片或重试。',refs};
}
function pollFrame() {
  const p=wireFrame(),g='PS-Poll';
  p.add(g,'fc','Frame Control',[164,16],'类型 1、子类型 10，第二字节 B4 表示省电模式。');
  p.add(g,'aid','Duration / ID',[3,192],'高两位为 1，低 14 位取 3。这是 AID，不是预约 49155 μs。');
  p.add(g,'bssid','BSSID',exampleAp,'缓存数据的接入点。',byOrder);
  p.add(g,'ta','TA',exampleSta,'发送轮询的睡眠终端。',byOrder);
  return p.finish(true);
}
function powerData(tid,more,end,trigger=false) {
  const p=trailCopy(dataUnit([0],20,false,tid,exampleSta,!trigger),f=>!trigger||f.key!=='data0');
  return amendTrail(p.finish(false),{
    fc:[[trigger?200:136,trigger?17:2+(more?32:0)],trigger?'QoS Null，To DS 和 Power Management 为 1。作为触发，不携带 MSDU。':`下行 QoS Data，第二字节 B5 More Data = ${+more}。`],
    qos:[[tid+(end?16:0),0],`低四位 TID ${tid}，B4 EOSP = ${+end}。${end?'本次服务期在这份数据结束。':'此处没有结束服务期的标志。'}`]
  });
}
function broadcastSchedule() {
  const p=trailCopy(managementSample('csa',0)),g='广播 TWT';
  p.add(g,'btwt','TWT · ID / Length',[216,10],'ID 216，1 B 控制加一组 9 B 广播参数。',byOrder);
  p.add(g,'control','Control',[8],'B2～3 为 2，广播管理帧通告广播调度。与单播协商的类型 3 区分。',oneByte);
  p.add(g,'request','Request Type',[104,40],'B1～3 为 4，B5 表示最后一组广播参数，B6 置位。B10～14 指数为 10。');
  p.add(g,'target','Broadcast Target Wake Time',[100,0],'广播参数中只取 2 B 目标时间。必须结合 TSF 时基解释，不能当成 8 B 个体时间。');
  p.add(g,'min','Minimum Duration',[8],'本例按 8 × 256 = 2048 μs 读。',oneByte);
  p.add(g,'intervalTwt','Wake Interval Mantissa',[100,0],'尾数 100，间隔 100 × 2¹⁰ = 102400 μs。');
  p.add(g,'info','Broadcast TWT Info',[8,2],'B3～7 取 ID 1，高字节持久性为 2。本例按 2 + 1 个信标间隔解释。');
  return p.finish(true);
}
function wakeTrail(mode,condition=0) {
  const s=trailStep,empty=condition===1,miss=condition===2,steps=[];
  const modes=['传统单播','DTIM 组播','U-APSD','个体 TWT','广播 TWT'];
  const scheduled=mode>2,apsd=mode===2,group=mode===1;
  if(scheduled) {
    if(mode===3) {
      steps.push(s('请求','STA → AP','令牌 12','手机建议按路由器的时钟在 1 024 000 μs 开始唤醒。用令牌 12 匹配应答，先等路由器确认。',sleepFrame(0),'target'),
        s('应答','AP → STA',empty?'拒绝':'接受',empty?'Setup Command = 7，路由器拒绝了这次提议。手机可以重新请求或继续用原来的省电方式。':'Setup Command = 4，路由器接受。间隔为 100 × 2¹⁰ μs = 102.4 ms，最短唤醒时长为 8 × 256 μs = 2.048 ms。',sleepFrame(empty?2:1),'request',empty));
      if(!empty)steps.push(
        s('休眠与缓存','AP 的队列','等待手机醒来','应答成功后，手机可以在窗口外休眠。假定这时有一份下行消息到达，路由器先缓存。'),
        s('到达窗口','终端日志',miss?'未按时醒来':'按时醒来',miss?'手机错过了这次唤醒窗口。若约定仍有效，下一次开始时间是 1 024 000 + 102 400 = 1 126 400 μs。':'手机按约定醒来。本例无需先发通知告诉路由器自己已经醒了。',null,'',miss),
        s('核对交付','接收记录',miss?'本轮未收到':'收到数据',miss?'没有本轮交付记录。要继续查缓存和后续窗口，不能提前认定下次一定收到。':'本例接收日志确认手机收到了缓存的数据。只有协商应答，还不能确定这次交付。',null,'',miss));
    }
    else steps.push(s('通告','AP → 全部','调度 ID 1','一个广播参数集给出计划和持久性。看到通告仍需核对是否参与该调度。',broadcastSchedule(),'info'),
      s('参与记录','终端日志',empty?'未加入':'已加入',empty?'本例未加入调度 1，不据此唤醒。':'双方日志确认终端参与调度 1。示例省去成员加入时的管理帧。',null,'',empty));
    if(mode===4&&!empty)steps.push(s('服务机会','接收记录',miss?'错过窗口':'收到数据',miss?'没有本次交付。若计划仍有效，距下一次预定起点还有一个周期。':'已在计划窗口醒来，实际交付用收到的数据与确认记录核对。',null,'',miss));
  }else if(apsd) {
    const assoc=trailCopy(joinSample(4));
    assoc.add('WMM','wmm','WMM Information',[221,7,0,80,242,2,0,1,33],'最后一字节 0x21。终端请求 VO 类别启用 U-APSD，B5～6 取 1，服务期上限为两份。',byOrder);
    steps.push(s('能力','AP → 全部','支持 U-APSD','AP 的 QoS Info 最高位声明支持。终端还需按队列请求。',amendTrail(noticeFrame('wmm',{}),{qos:[[128,0],'B7 为 1，参数集计数为 0。']}),'qos'),
      s('指定队列','STA → AP','仅 VO','假设随后成功关联。传统队列的 TIM 为空，不能排除语音队列还有数据。',assoc.finish(true),'wmm'),
      s('触发','STA → AP','QoS Null','终端发送 TID 6 的触发，进入本次语音服务期。',powerData(6,false,false,true),'qos'));
    if(!miss)steps.push(s('下行','AP → STA',empty?'一份已清空':'已送第二份','这里展示服务期的最后一份。EOSP 为 1。'+(empty?'More Data 为 0，队列已清空。':'More Data 为 1，仍有语音等待下一次触发。'),powerData(6,!empty,true),'qos'));
    else steps.push(s('超时','STA 等待','未见下行','没有收到 EOSP，单凭一次触发不能认定服务完成。',null,'',true));
  }else{
    const tim=noticeFrame('tim',{count:0,group:group&&!empty,unicast:!group&&!empty});
    steps.push(s('读信标','AP → 全部',group?'DTIM Count 0':'AID 3',group?'看 Bitmap Control 的 B0，判断是否有组地址缓存。':'位图偏移为 0，AID 3 在第一个字节的 B3。',tim,group?'control':'bit'));
    if(!group&&!empty)steps.push(s('取件','STA → AP','PS-Poll','发送轮询。注意 Duration / ID 的特殊含义。',pollFrame(),'aid'));
    if(empty||miss)steps.push(s('接收结果','终端记录',empty?'未指示缓存':'没有收到',empty?'本轮没有该类缓存指示，继续按唤醒策略监听。':'缓存提示不能证明交付成功。回查发送端队列与接收窗口。',null,'',miss));
    else if(group)steps.push(s('组地址交付','AP → 组','DTIM 后发送','本例接收记录包含一个组地址帧。它不依赖本机 AID 的 PS-Poll。'));
    else steps.push(s('取回数据','AP → STA','More Data = 0','本例 AP 直接送出缓存的最后一份。终端确认后可继续省电。',powerData(0,false,false),'fc'));
  }
  return {modes,conditions:scheduled?['按时唤醒',mode===3?'请求被拒':'未加入','错过窗口']:apsd?['仍有缓存','队列清空','触发后超时']:['正常取回','无缓存','未收到数据'],condition,steps,
    scope:mode===3?'个体 TWT · 同一手机与路由器。这里用报文中的实际时间单位，首屏的格子只表示先后。':'AID 3 · 对照 AP 通告、终端动作和交付记录。',figure:trailReadings([['方式',modes[mode]],['依据',['TIM','DTIM','EOSP','应答','参与状态'][mode]],['本轮结果',steps.at(-1).value]]),
    result:mode===3?(empty?'协商到此结束，手机不能按提议的时间表收取消息。':miss?'双方约好了时间，手机却错过了这次收取机会。':'从接受应答确认约定，从接收记录确认本次交付。'):scheduled?'TWT 安排何时醒来，实际是否有数据需要另查。':apsd?'EOSP 看当前服务期是否结束，More Data 看后面是否还可能有数据。':'组播看 DTIM 与组地址位，传统单播按 AID 定位。实际送达要看后续记录。',
    limit:'各选项是独立的短例。省略争用、确认、保护封装和真实耗电。广播 TWT 只展示调度参数集。',
    refs:{'Linux 6.12 · WMM 位号':wlanSource+'#L283-L300','Cisco · 服务期':qosSource,'Wireshark 4.6 · TWT':dissector+'#L59398-L59579','IEEE 编辑材料 · 9.4.2.199':'https://www.ieee802.org/11/email/stds-802-11-editors/pdfWfrAqBDNQm.pdf#page=6'}};
}
