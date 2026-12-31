// Add an independent walkthrough after existing modes. The named conditions
// and their data stay in this layer. Lab settings and URLs never change.
const evidenceModes={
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
const nsWifi='https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/model/';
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
  const beacon=managementSample('acs',c===4?2:1),info=evidenceValue(beacon,'color'),local=info&63;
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
      report?trailStep('核对报告',stamp+' μs · …:02 → AP','返回令牌 '+reply,'按源、目的地址对上终端和 AP。HE MIMO Control 的 B30–35 读到 '+reply+'，'+(paired?'与本轮一致。':'对应上轮公告。它是缓存里最新的一份，本轮还没有更新。'),report,'mimo',!paired):
        trailStep('查缓存','AP · 终端 …:02','没有反馈','已发出探测通知，查不到终端报告，无法计算年龄。',null,'',true),
      trailStep('查时效','示例时限 10 ms',report?'年龄 '+age+' ms':'年龄未知',report?
        '('+now+' − '+stamp+') ÷ 1000 = '+age+' ms。'+(!paired?'仍在时限内，但轮次不符。':usable?'在时限内，可作为本轮计算输入。':'已超过本例时限。'):'不把缺报当成刚收到。',null,'',!!report&&age>10)],
    result:!report?'缺少报告，无法按本轮反馈计算。':!paired?'报告来自同一台终端，令牌却属于上轮。继续等本轮反馈或重新探测。':usable?'终端、令牌、时效均符合本例，可参考本轮反馈。':'轮次正确，报告已过期，本例重新探测。',
    limit:'按日志回查缓存。10 ms 从收到报告起算，属于示例策略。时间窗内令牌没有回绕，省略 NDP 波形、轮询报文和分段重组。',
    refs:{'Wireshark 4.6 · NDPA 令牌':dissector+'#L43694-L43706','HE STA Info':dissector+'#L56532-L56564','反馈令牌':dissector+'#L45651-L45654'}};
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
// Both examples use 5 GHz, one 2× HE-LTF, GI 1.6 μs and no packet extension.
function exampleTbTime(frame){
  const length=evidenceValue(frame,'length')>>4;
  const bound=20+4*Math.ceil((length+5)/3),symbols=Math.floor((bound-48)*10/144);
  return {length,bound,symbols,duration:48+symbols*14.4};
}
function queueEvidence(c){
  const poll=triggerFrame(0,true),{length,symbols,duration}=exampleTbTime(poll);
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
      trailStep('核对预约','回看甲的回应',remaining+' μs','本例按 ns-3.45 的算法核对回应帧。UL Length '+length+' 对应 '+symbols+' 个数据符号，HE TB 用时 48 + '+symbols+' × 14.4 = '+duration+' μs。触发帧预留 '+budget+' μs，扣掉 SIFS 和一次上行，剩 '+budget+' − '+sifs+' − '+duration+' = '+remaining+' μs。两台分配到同一时段的不同 RU，时间只扣一次。',a,'duration'),
      trailStep('确认策略','甲 → AP','No Ack','本例的 QoS Null 只报告队列，不要求立即确认。QoS Control 偏移 24，首字节 0x20 的 B5–6 取 1。预约余量不表示 AP 将发送 ACK。',a,'qos'),
      trailStep('汇总','AP · 调度输入',known+' B 已知',b?amounts.join(' + ')+' = '+known+' B。':'只统计甲，乙保留未知，可重新询问。')],
    result:b?'本轮收到两份报告，报告量合计 '+known+' B。':'仅确认甲报告了 '+known+' B，不能把它当成两台的总量。',
    limit:'教学假设为单独的 BSRP、一个 2× HE-LTF、GI 1.6 μs、无分组扩展。省略聚合外层和填充。No Ack 是本例选择，余量算法取自具体实现。非整单位报告可能量化。后续分配另查 Basic Trigger。',
    refs:{'Wireshark 4.6 · BSRP':dissector+'#L38009-L38018','BSR 控制标识':dissector+'#L27245-L27263','BSR 位段':dissector+'#L55602-L55625',
      'ns-3.45 · QoS Null 回应时长':'https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/model/he/he-frame-exchange-manager.cc#L1877-L1913',
      'Linux 6.12 · No Ack 编码':wlanSource+'#L266-L271',
      'BSR 缩放表 5 · 技术公开文本':'https://patentimages.storage.googleapis.com/8c/8b/84/74940f5b60b662/US20240107371A1.pdf#page=53'}};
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
  const steps=[
    trailStep('认证请求','终端 → AP','算法 4 · 事务 1','核对目标 …:01。04 00 对应 FILS 共享密钥认证（无 PFS），事务 1 是请求。',filsAuth(false),'algo'),
    trailStep('认证响应','AP → 终端',c===1?'状态 1':'状态 0','第 1 格结束，事务 2 来自同一 AP。'+(c===1?'明确失败，不进入快速关联。':'本次认证通过，接着看关联。'),filsAuth(true,c===1),'status',c===1)];
  if(c!==1)steps.push(trailStep('关联请求','终端 → AP','同一 BSSID','第 2 格向 …:01 发起关联。保留固定参数、网络名和速率，省略 FILS 会话与保护内容。',joinSample(4),'bssid'),
    c===2?trailStep('等关联响应','终端日志','未收到','第二格等待结束。未收到回复，不知道 AP 是否接纳。',null,'',true):
      trailStep('关联响应','AP → 终端','状态 0 · AID 3','状态为 0。本例另有终端记录确认关联验证通过，仅凭可见状态码不能证明这一点。',joinSample(5),'status'));
  if(c)steps.push(trailStep('允许回退','接入日志','再用 50 ms','假设允许从头按普通流程接入。前面已花的时间不退还。'));
  const total=extraLessons.fils.run(c?2:1,1);
  return {conditions:['快速成功','认证失败','关联超时'],figure:'同一 AP · 认证与关联各一格',
    scope:'已找到网络，每格 10 ms。只取认证固定参数和关联的通用字段，省略 ERP、会话信息与保护材料。',steps,
    result:c===2?'第 2 格才超时，20 + 50 = 70 ms。':total.math,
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
    steps.push(trailStep(who+'反馈',who+' → AP',ok?'B0 = 1':'B0 = 0','按 TA 识别成员。BA 类型为 6，同组起始序号 100，读位图首字节最低位。'+(ok?'已确认这一份。':'收到有效反馈，但序号 100未获确认。'),frame,'bitmap',!ok));
  });
  return {conditions:['有零位也有缺报','仅缺反馈','全部确认'],figure:'同一序号 · 四名成员逐一核对',
    scope:'GCR 块确认，省略建约与逐个请求，按成员记录呈现。',steps,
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
  const frame=triggerFrame(0),{length,bound,symbols,duration}=exampleTbTime(frame);
  // Keep the receiver log independent of the duration calculated from the trigger.
  const end=[624,638.4,null][c];
  return {conditions:['时长相符','多一个符号','缺结束时刻'],figure:'Basic Trigger · 从长度编码到时间记录',
    scope:'5 GHz、20 MHz，AID 4 在 RU 54。HE TB，1 个 2× HE-LTF，GI 1.6 μs。无分组扩展、无中插训练。以响应起点为 0。',
    steps:[
      trailStep('读公共项','AP → 终端','UL Length '+length,'偏移 16 的两字节按小端右移 4 位得 '+length+'。HE TB 要求除以 3 余 1，480 余 0，不能用于这组响应。',frame,'length'),
      trailStep('查分配','终端 · AID 4','RU 54','查第二项 User Info。公共项给 GI 1.6 μs，数据符号为 12.8 + 1.6 = 14.4 μs。',frame,'userB'),
      trailStep('算时长','HE TB 模型',duration+' μs','长度换算上界 20 + 4 × ⌈('+length+' + 3 + 2) ÷ 3⌉ = '+bound+' μs。前导为 20 + 4 + 8 + 8 + 8 = 48 μs。数据符号向下取整 ⌊('+bound+' − 48) ÷ 14.4⌋ = '+symbols+'，总计 48 + '+symbols+' × 14.4 = '+duration+' μs。'),
      trailStep('查回复','AP · HE TB 日志',end==null?'结束未知':end+' μs','AID 4 从 0 μs 开始。'+(end==null?'接收记录截断，无法核对时长。':'结束于 '+end+' μs，'+(end===duration?'与推算一致。':'超出 14.4 μs，复查记录配对和配置。')),null,'',c!==0)],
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
