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
  p.add(g,'rnr','Reduced Neighbor Report',[201,4+size],'元素内容为 4 B 邻居头加一条 TBTT 记录。以下地址属于另一个 BSS。',byOrder);
  p.add(g,'header','TBTT Information Header',[0,size],`类型 0。B4～7 编码条数减一，0 代表一条。第二字节给出 ${size} B，先据此确定可读字段。`,byOrder);
  p.add(g,'operating','Operating Class / Channel',[133,channel],`工作类别 133 的示例采用 6 GHz、80 MHz，主信道 CH ${channel}。`,byOrder);
  p.add(g,'offset','TBTT Offset',[255],'255 表示不知道目标信标的精确时间。不能把 255 当成实际等待的 TU 数。',oneByte);
  p.add(g,'neighbor','BSSID',targetAp,'目标地址末尾 03。低频段的发送地址末尾 01。',byOrder);
  p.add(g,'short','Short SSID',wireLE(wifiCrc([83,116,117,100,105,111]),4),'对 Studio 的 6 B 求 CRC-32，按小端存放。匹配时仍需核对完整名称和地址。');
  p.add(g,'params','BSS Parameters',[upr?34:2],`B1 为 1 表示同名，B5 为 ${+upr}。这里只读 UPR 提示，不能推断是否存在 FILS Discovery。`,oneByte);
  p.add(g,'psd','20 MHz PSD',[127],'此处用 127 这一特殊编码，不据此推算本地可用发射功率。',oneByte);
  if(long) {
    p.add(g,'mldId','MLD ID',[0],'示例属于报告方所在的 MLD。该字节标识设备关系，不能当作链路号。',oneByte);
    p.add(g,'linkInfo','MLD Parameters · 后两字节',[65,0],'小端 0x0041。B0～3 给出 Link ID 1，B4～11 是变化计数 4，B12、B13 均为 0。收到提示不代表已经建链。');
  }
  return p.finish(true);
}
function scanTrail(mode,condition=0) {
  const s=trailStep,fd=mode===3,extended=mode===1&&!condition;
  const ch=mode===0&&condition===1?9:5,onlyOne=mode===2&&condition===1,miss=condition===2;
  const upr=!fd,rnr=neighborTrailFrame(extended,upr,ch);
  const high=(kind,tick)=>amendTrail(discoveryFrame(kind,tick,{fdMask:condition===1?0x1820:0x1860}),{
    sa:[targetAp,'匹配低频段 RNR 中的目标地址。'],bssid:[targetAp,'目标 BSS 的地址末尾为 03。']
  });
  const steps=[s('邻居线索','5 GHz · AP A',extended?'16 B · 含链路':'13 B · 不含链路',
    '先按信息长度找到下一条记录。13 B 到 PSD 为止，16 B 的本例再加 3 B MLD 信息。没有这 3 B 时不能把链路号读作零。',rnr,extended?'linkInfo':mode===1?'header':'params'),
    s('选信道','终端扫描表','CH '+ch+' · '+(5950+5*ch)+' MHz',ch===5?'5 + 16 × 0 = 5，属于 PSC。示例扫描表优先被动监听这个主信道。':'9 不符合 5 + 16 × n。即使首轮仅扫 PSC，终端仍可按 RNR 线索定向监听 CH 9。',rnr,'operating')];
  if(miss)steps.push(s('未捕获','6 GHz · 接收记录','窗口内无帧','终端只在第 21～31 TU 监听。短窗口内没有记录，不能说明目标不存在，也无法确定是否开启额外发现。',null,'',true));
  else if(fd||!upr) {
    const short=condition!==1;
    steps.push(s('发现摘要','6 GHz · AP B',short?'Short SSID':'完整 SSID',short?'对照邻居中的 4 B 摘要。FD 控制位 B6 为 1，长度码 3 代表四字节。B11 提示另有安全摘要。':'B6 清零，长度码 5 表示 6 B。B11 仍为 1，安全摘要向后移两字节。只有 B11 清零时，才跳过该摘要。',high('fd',40),'control'),
      s('核对名称','终端筛选','Studio',short?'两份短标识相符，再等完整通告确认名称。':'此处直接跟随名称，没有常规 SSID 元素头。',high('fd',40),'identifier'));
  }else{
    for(const t of onlyOne?[40]:[20,40,60])steps.push(s(t+' TU','6 GHz · AP B','广播响应',onlyOne?'只保留这一帧。未留存此前的探测请求，不能排除丢失了请求记录。':'目的地址为广播。同一监测窗口内未见对应请求，结合相邻时间戳检查周期性。',high('upr',t),t===40?'da':'tsf'));
  }
  if(!miss)steps.push(s('完整通告','6 GHz · Beacon','AKM 8 · SAE','检查相同 BSSID、完整名称、RSN 套件和保护位。100 TU 是信标间隔，额外发现帧可有独立间隔。',high('beacon',100),'akm'));
  const verdict=miss?'需再监听':onlyOne?'证据不足':upr?'符合 UPR 特征':'发现 FD';
  return {modes:['扫描列表','RNR 长度','UPR 判据','FILS 摘要'],conditions:[['PSC · CH 5','非 PSC · CH 9'],['16 B · 含 MLD','13 B · 无 MLD'],['连续三帧','仅一帧'],['短标识与安全摘要','完整名称与安全摘要']][mode].concat('错过窗口'),condition,steps,start:miss?2:[1,0,2,2][mode],
    scope:'在允许使用的 6 GHz 信道被动接收。低频段报告与目标帧分别计时。',
    figure:trailReadings([['主信道','CH '+ch],['RNR 的 B5',+upr],['现场判断',verdict]]),
    result:miss?'未收到不等于禁用。扩大监听时间，并核对接收信道与目标 BSSID。':onlyOne?'单个广播响应不足以判定 UPR。还需连续的时间戳和请求方向记录。':upr?'相邻响应相差 20 TU，即 20.48 ms。信标周期为 102.4 ms。连续记录支持周期广播的判断。':'直接从 Public Action 的动作码 34 确认 FD。RNR 的 UPR 位没有给出这个结论。',
    limit:'截取发现所需字段。工作类别、扫描表及通告元素均限本例，未指定地区许可、主动扫描权限或完整的认证必选项。',
    refs:{'Linux 6.12 · TBTT 记录布局':wlanSource+'#L4872-L4938','Cisco · 6 GHz 发现':wireSources['Cisco · 6 GHz 发现'],'802.11-2020 图 9-900':hostFields+'#2983'}};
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
