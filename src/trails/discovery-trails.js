// Preserve field order when changing addresses, lengths or flags in related examples.
function amendTrail(packet,changes) {
  const out=wireFrame();
  for(const f of packet.fields) {
    if(f.key==='fcs')continue;
    const [bytes,note]=changes[f.key]||[];
    out.add(f.group,f.key,f.name,bytes||f.octets,note||f.note,f.format,f.bitBase);
  }
  return out.finish(true);
}
function neighborTrailFrame(long,upr,channel) {
  const p=trailCopy(managementSample('rnr',0)),g='低频段 RNR',size=long?16:13;
  p.add(g,'rnr','Reduced Neighbor Report',[201,4+size],'元素内容为 4 B 邻居信息头加一条 TBTT 记录：头两字节给类型、标志、条数与记录长度，后两字节是工作类别和信道号。',byOrder);
  p.add(g,'header','TBTT Information Header',[0,size],`B0–1 类型 0 表示普通邻居 TBTT，B2、B3 过滤与共址标志均为 0，B4–7 条数减一，0 代表一条。第二字节给出一条 TBTT 信息的 ${size} B，先据此确定可读字段。`,byOrder);
  p.add(g,'operating','Operating Class / Channel',[133,channel],`工作类别 133 的示例采用 6 GHz、80 MHz，主信道 CH ${channel}。`,byOrder);
  p.add(g,'offset','TBTT Offset',[255],'255 表示不知道目标信标的精确时间。不能把 255 当成实际等待的 TU 数。',oneByte);
  p.add(g,'neighbor','BSSID',targetAp,'AP B 的地址末尾 03，通告方 AP A 末尾 01：同一台路由器的两个频段各有一个 BSSID。',byOrder);
  p.add(g,'short','Short SSID',wireLE(wifiCrc([83,116,117,100,105,111]),4),'对 Studio 的 6 B 求 CRC-32，按小端存放。匹配时仍需核对完整名称和地址。');
  p.add(g,'params','BSS Parameters',[upr?34:2],`B1 为 1 表示同名，B5 为 ${+upr}${upr?'，提示该邻居会主动广播探测响应':'，没有 UPR 提示'}。这里只读提示位，不能推断是否存在 FILS Discovery。`,oneByte);
  p.add(g,'psd','20 MHz PSD',[127],'此处用 127 这一特殊编码，不据此推算本地可用发射功率。',oneByte);
  if(long) {
    p.add(g,'mldId','MLD ID',[0],'示例属于报告方所在的 MLD。该字节标识设备关系，不能当作链路号。',oneByte);
    p.add(g,'linkInfo','MLD Parameters · 后两字节',[65,0],'小端 0x0041。B0～3 给出 Link ID 1，B4～11 是变化计数 4，B12、B13 均为 0。收到提示不代表已经建链。');
  }
  return p.finish(true);
}
// Target frames of the discovery walkthroughs carry AP B's address on the 6 GHz side.
function targetFrames(condition) {
  return (kind,tick)=>amendTrail(discoveryFrame(kind,tick,{fdMask:condition===1?0x1820:0x1860}),{
    sa:[targetAp,'匹配低频段 RNR 中的目标地址。'],bssid:[targetAp,'目标 BSS 的地址末尾为 03。']
  });
}
// Append HE Operation so the terminal can read the primary channel back from the target Beacon.
function heBeacon(source,ch) {
  const p=trailCopy(source),g='HE 工作信息',h='6 GHz 信息';
  p.add(g,'he','HE Operation · ID / Length / Ext',[255,12,36],'扩展 ID 36。长度 12 含扩展编号本身及末尾 5 B 的 6 GHz 信息。',byOrder);
  p.add(g,'params','HE Operation Parameters',[240,63,2],'B4–13 取 1023，B14、B15 为 0，跳过 VHT 和共址 BSS 信息。B17 = 1，基本速率集之后再读 5 B 的 6 GHz 信息。其他位置零。');
  p.add(g,'color','BSS Color Information',[7],'B0–5 是颜色 7，B6 部分颜色标志为 0。B7 禁用位为 0。',oneByte);
  p.add(g,'basic','Basic HE-MCS and NSS Set',[252,255],'低两位为 0，本例要求一流 MCS 0～7。其余两位一组取 3，未列入基本要求。');
  p.add(h,'primary','Primary Channel',[ch],`主 20 MHz 为 CH ${ch}（${5950+5*ch} MHz）。${ch===5?'满足':'不满足'} 5 + 16 × n 的 PSC 规律，帧中没有额外 PSC 开关。`,oneByte);
  p.add(h,'heWidth','Control',[2],'B0–1 取 2，本例对应 80 MHz。B2 未置重复信标，B3–5 监管信息取 0，不能据此推定当地许可。',oneByte);
  p.add(h,'he0','CCFS0',[7],'CH 7 为该频块中心，中心频率 5985 MHz。',oneByte);
  p.add(h,'he1','CCFS1',[0],'此处填 0，示例仅用第一个中心。',oneByte);
  p.add(h,'minRate','Minimum Rate',[6],'按 1 Mbps 为单位读取，值 6。它不表示当前数据帧使用 6 Mbps。',oneByte);
  return p.finish(true);
}
const discoveryLimit='截取发现所需字段。工作类别、扫描表及通告元素均限本例，未指定地区许可、主动扫描权限或完整的认证必选项。';
const discoveryRefs={
  'Linux 6.12 · TBTT 记录布局':wlanSource+'#L4872-L4938','Cisco · 6 GHz 发现':wireSources['Cisco · 6 GHz 发现'],'Linux 6.12 · HE Operation 的 6 GHz 信息':wlanSource+'#L2748-L2788'
};
function scanTrail(mode,condition=0) {
  const s=trailStep,fd=mode===2,list=mode===0;
  const ch=list&&condition===1?9:5,onlyOne=mode===1&&condition===1,miss=condition===2,found=list&&ch===5;
  // The scan-list path (PSC page) carries no UPR hint; the RNR record keeps B5 as a field detail.
  const upr=mode===1,rnr=neighborTrailFrame(false,upr,ch),high=targetFrames(condition);
  const beacon=list?heBeacon(high('beacon',100),ch):high('beacon',100);
  // PSC page: the scan list is the subject. RNR only rescues a primary that is not a PSC.
  const listen=found?'调到扫描表里的第一个 PSC 被动监听，不发探测请求。Beacon Interval 0x0064 = 100 TU = 102.4 ms，等满一个信标周期才能断定有没有网络。'
    :`等满 102.4 ms 一无所获：AP B 的主信道在 CH ${ch}，Beacon 只在主信道上发送，CH 5 上听不到。`;
  const primary=found?'收到 AP B 的 Beacon。HE Operation 的 Primary Channel 为 CH 5，与扫描表一致：只扫 PSC 就能发现这个网络。帧中没有 PSC 开关，是否属于 PSC 由编号判断。'
    :'Primary Channel 为 CH 9，不在 PSC 扫描表内。只扫 PSC 会漏掉这个网络，上一步的低频段线索补上了缺口。';
  const steps=list?[
    s('列出 PSC','终端扫描表','15 个信道',`6 GHz 共 59 个 20 MHz 信道。终端把 15 个 PSC 排进快速扫描表：5、21、37 … 229，从 CH 5 开始逐个听。本例 AP B 在 CH 1–13 这个 80 MHz 频块工作，主信道 CH ${ch}。`,null),
    s('监听 CH 5','终端 · 6 GHz',found&&!miss?'CH 5 · 5975 MHz':'无帧',listen,found&&!miss?beacon:null,found&&!miss?'interval':'',!found&&!miss)
  ]:[s('邻居线索','5 GHz · AP A','13 B · 不含链路',
      '先按信息长度找到下一条记录。13 B 到 PSD 为止，16 B 的记录再加 3 B MLD 信息。没有这 3 B 时不能把链路号读作零。',rnr,'params'),
    s('选信道','终端扫描表','CH 5 · 5975 MHz','5 + 16 × 0 = 5，属于 PSC。示例扫描表优先被动监听这个主信道。',rnr,'operating')];
  if(miss)steps.push(s('未捕获','6 GHz · 接收记录','窗口内无帧',list?
    '终端只在第 21～31 TU 监听，约 10 ms，短于一个信标周期。没有记录不能说明 CH 5 上没有网络，再听满 102.4 ms。'
    :'终端只在第 21～31 TU 监听。短窗口内没有记录，不能说明目标不存在，也无法确定是否开启额外发现。',null,'',true));
  else if(list) {
    if(!found)steps.push(s('低频段线索','5 GHz · AP A','13 B · 不含链路','AP A 是同一台路由器的 5 GHz BSS，有自己的 BSSID。它在 Beacon 里用 RNR 通告自己的 6 GHz BSS（AP B）：工作类别 133，主信道 CH 9。',rnr,'operating'),
      s('定向监听','终端 · 6 GHz','CH 9 · 5995 MHz','按 RNR 给出的信道直接调到 CH 9 被动监听，不必扫完其余信道。信标间隔同为 100 TU。',beacon,'interval'));
    steps.push(s('读主信道','6 GHz · AP B','Primary CH '+ch,primary,beacon,'primary'));
  }
  else if(fd) {
    const short=condition!==1,fdFrame=high('fd',40);
    steps.push(s('发现摘要','6 GHz · AP B',short?'Short SSID':'完整 SSID',short?'对照邻居中的 4 B 摘要。FD 控制位 B6 为 1，长度码 3 代表四字节。B11 提示另有安全摘要。':'B6 清零，长度码 5 表示 6 B。B11 仍为 1，安全摘要向后移两字节。只有 B11 清零时，才跳过该摘要。',fdFrame,'control'),
      s('核对名称','终端筛选','Studio',short?'两份短标识相符，再等完整通告确认名称。':'此处直接跟随名称，没有常规 SSID 元素头。',fdFrame,'identifier'));
  }else{
    for(const t of onlyOne?[40]:[20,40,60])steps.push(s(t+' TU','6 GHz · AP B','广播响应',onlyOne?'只保留这一帧。未留存此前的探测请求，不能排除丢失了请求记录。':'目的地址为广播。同一监测窗口内未见对应请求，结合相邻时间戳检查周期性。',high('upr',t),t===40?'da':'tsf'));
  }
  if(!miss)steps.push(s('完整通告','6 GHz · Beacon','AKM 8 · SAE',list?'检查相同 BSSID、完整名称、RSN 套件和保护位。发现网络不等于可以接入，还要通过后续的认证与关联。':'检查相同 BSSID、完整名称、RSN 套件和保护位。100 TU 是信标间隔，额外发现帧可有独立间隔。',beacon,'akm'));
  const verdict=miss?'需再监听':list?(found?'首轮可发现':'需低频段线索'):upr?(onlyOne?'证据不足':'符合 UPR 特征'):'发现 FD';
  return {modes:['扫描列表','UPR 判据','FILS 摘要'],conditions:[['PSC · CH 5','非 PSC · CH 9'],['连续三帧','仅一帧'],['短标识与安全摘要','完整名称与安全摘要']][mode].concat('错过窗口'),condition,steps,seq:true,
    story:list?'主线：手机只扫 15 个 PSC。主信道在 PSC 上的网络首轮就能听到；不在 PSC 上的网络，要从 5 GHz 的 RNR 卡片里拿信道线索。'
      :fd?'主线：两信标之间的短动作帧先给出名称摘要；短标识对上之后，再等完整通告确认。'
      :'主线：RNR 卡片的 B5 提示邻居会主动广播探测响应。终端被动听几帧，用时间间隔判断是否周期发送。',
    start:list?(miss||found?2:4):2,
    scope:list?'手机想找 6 GHz 网络，只扫 15 个 PSC。附近的 AP B 在 CH 1–13 这个 80 MHz 频块工作，主信道是 CH 5（PSC）或 CH 9（非 PSC）。同一台路由器的 5 GHz BSS（AP A）可在 Beacon 里用 RNR 通告它。'
      :'在允许使用的 6 GHz 信道被动接收。低频段报告与目标帧分别计时。',
    figure:trailReadings([['主信道','CH '+ch],list?['PSC 扫描表','15 个信道']:['RNR 的 B5',+upr],['现场判断',verdict]]),
    result:miss?(list?'未收到不等于没有网络。窗口短于一个信标周期，再听满 102.4 ms，并核对接收信道与目标 BSSID。':'未收到不等于禁用。扩大监听时间，并核对接收信道与目标 BSSID。')
      :list?(found?'CH 5 = 5 + 16 × 0，在 PSC 扫描表内。按每个信道听满一个信标周期 102.4 ms 估算，扫完 15 个 PSC 约 1.54 s，逐个扫 59 个信道约 6.04 s。'
        :'CH 9 不符合 5 + 16 × n，只扫 PSC 听不到它。终端从 5 GHz 的 RNR 读到 CH 9 后定向监听才发现；没有这条线索就得扫完全部 59 个信道。')
      :onlyOne?'单个广播响应不足以判定 UPR。还需连续的时间戳和请求方向记录。':upr?'相邻响应相差 20 TU，即 20.48 ms。信标周期为 102.4 ms。连续记录支持周期广播的判断。'
        :(condition?'直接从动作码 34 确认 FD，本例直接携带完整名称，不必再等第二次通告。RNR 的 UPR 位没有给出这个结论。':'直接从 Public Action 的动作码 34 确认 FD，短标识只用于先筛选，名称还要等完整通告。RNR 的 UPR 位没有给出这个结论。'),
    limit:list?'扫描时间按每个信道听满一个信标周期估算，不含切换和处理时间。'+discoveryLimit:discoveryLimit,
    refs:list?discoveryRefs:{...discoveryRefs,'802.11-2020 图 9-900':hostFields+'#2983'}};
}
// 6 GHz band page: reach the 6 GHz BSS from the low-band RNR clue.
function bandTrail(mode,condition=0) {
  const s=trailStep,ch=condition===1?9:5,miss=condition===2,high=targetFrames(condition);
  const rnr=neighborTrailFrame(false,false,ch),beacon=heBeacon(high('beacon',100),ch);
  const steps=[s('邻居线索','5 GHz · AP A','13 B · 不含链路',`AP A 是同一台路由器的 5 GHz BSS。它在 Beacon 里用 RNR 通告自己的 6 GHz BSS（AP B）：工作类别 133，主信道 CH ${ch}。终端不必扫完 59 个信道就知道去哪里找。`,rnr,'operating'),
    s('核对信道','终端 · RNR','CH '+ch+' · '+(5950+5*ch)+' MHz',ch===5?'CH 5 = 5 + 16 × 0，是 PSC。只扫 PSC 的终端本来也会经过这里，RNR 省掉了逐个等待。':'CH 9 不符合 5 + 16 × n，不是 PSC。只扫 PSC 会漏掉它，这条 RNR 线索是必要的。',rnr,'operating')];
  if(miss)steps.push(s('未捕获','6 GHz · 接收记录','窗口内无帧','终端只在第 21～31 TU 监听。短窗口内没有记录，不能说明目标不存在。',null,'',true));
  else steps.push(s('监听信标','6 GHz · AP B','CH '+ch+' · 100 TU',`调到 CH ${ch} 被动监听。Beacon Interval 0x0064 = 100 TU = 102.4 ms，窗口短于一个信标周期就可能一帧也收不到。`,beacon,'interval'),
    s('核对主信道','6 GHz · Beacon','Primary CH '+ch,`HE Operation 的 Primary Channel 为 CH ${ch}，与 RNR 一致。帧中没有 PSC 开关，是否属于 PSC 由编号判断。`,beacon,'primary'));
  if(!miss)steps.push(s('完整通告','6 GHz · Beacon','AKM 8 · SAE','检查相同 BSSID、完整名称、RSN 套件和保护位。发现网络不等于可以接入，还要通过后续的认证与关联。',beacon,'akm'));
  const verdict=miss?'需再监听':ch===5?'PSC 主信道':'非 PSC 主信道';
  return {modes:['从低频段找到 6 GHz'],conditions:['PSC · CH 5','非 PSC · CH 9','错过窗口'],condition,steps,seq:true,
    story:'主线：同一台路由器的 5 GHz BSS 在 Beacon 里放一张 6 GHz 邻居卡片，终端照着里面的信道号直接去 6 GHz，不必扫完 59 个信道。',
    start:miss?2:1,
    scope:'在允许使用的 6 GHz 信道被动接收。低频段报告与目标帧分别计时。',
    figure:trailReadings([['主信道','CH '+ch],['线索来源','5 GHz RNR'],['现场判断',verdict]]),
    result:miss?'未收到不等于禁用。扩大监听时间，并核对接收信道与目标 BSSID。'
      :`RNR 把目标主信道 CH ${ch} 告诉终端。${ch===5?'CH 5 是 PSC，终端原本也能扫到；':'CH 9 不是 PSC，只扫 PSC 会漏掉；'}有了线索就直接定向监听，不必逐个扫完 59 个信道。`,
    limit:discoveryLimit,refs:discoveryRefs};
}
function rangeTrail(mode,condition=0) {
  const s=trailStep,miss=condition===2,bias=condition===1?4:0;
  const follow=timingFrame(7),read=key=>follow.fields.find(f=>f.key===key).octets.reduceRight((v,b)=>v*256+b,0);
  const ap=(read('toa')-read('tod'))/10,sta=40000+bias,trip=ap-sta,meters=trip*0.299792458/2;
  const steps=[s('发起','终端 → AP','Trigger = 1','请求开始测距。确认应答方参与后再配对同一轮的时间戳。',timingFrame(4),'trigger'),
    s('记令牌','AP → 终端','令牌 7','AP 记发送时刻 t₁。终端记收到时刻 t₂。当前跟随令牌为零，帧中没有上一轮可用时间。',timingFrame(5),'token'),
    s('回复','终端 → AP','本地间隔 '+sta+' ns',`终端发送 ACK 的时刻为 t₃。终端记录 t₂ = 200000 ns，t₃ = ${200000+sta} ns。ACK 本身不携带这两个时间。`,timingFrame(6),'ra')];
  if(miss)steps.push(s('缺回报','终端等待','无有效距离','未收到跟随令牌 7 对应的报告。缺 t₁、t₄，不能使用上一轮或零占位代替。',null,'',true));
  else steps.push(s('跟随报告','AP → 终端',ap+' ns','Follow Up 7 指向前一帧。两个 48 位时间戳相差 400400 个 0.1 ns。误差字段留零，不用于估计精度。',follow,mode?'toa':'follow'),
    s('扣除等待','终端计算',meters.toFixed(2)+' m',`先各自做差，再算 RTT = ${ap} − ${sta} = ${trip} ns。按 0.299792458 m/ns 乘往返时间，再除以 2。`,null,'',!!bias));
  if(mode&&!miss)steps.push(s('参考校正','独立参考测量','校正后 6.00 m',
    `假定独立标定已知终端读数多出 ${bias} ns。把本地间隔还原为 ${sta} − ${bias} = 40000 ns，再用 40 ns 往返计算。若没有独立参考，不能仅凭这四个时刻分离计时偏差和真实距离。`));
  return {modes:['时间配对','参考校正'],conditions:['理想计时','终端间隔多 4 ns','跟随帧丢失'],condition,steps,start:miss?3:mode?4:3,
    scope:'以两端独立时钟配对一次往返。匿名实测记录不参与计算。',
    figure:trailReadings([['AP 间隔',miss?'缺失':ap+' ns'],['终端间隔',sta+' ns'],['估计距离',miss?'不可算':meters.toFixed(2)+' m']]),
    result:miss?'本轮标记为缺测，下一轮重新配对。':`往返 ${trip} ns。${bias?'终端多扣 4 ns，估计距离缩短约 0.60 m。':'两端时钟原点不同，分别做差消除固定偏移。'}`,
    limit:'仅模拟一个时间间隔的读数偏差。给定的偏差仅用于演算，未校准硬件时延、多径和漂移，也不由误差字段推导置信区间。',
    refs:{'Wireshark 4.6 · FTM 时间戳':dissector+'#L12785-L12799','IEEE · 0.1 ns':'https://grouper.ieee.org/groups/802/1/files/public/docs2015/as-kbstanton-caldana-ftm-addition-to-1as-guiding-principles-and-proposal-0315-v10.pdf#page=6'}};
}
