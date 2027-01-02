// Short HT examples. CRC-8 checks only the two delimiter octets, CRC-32 checks each MPDU.
function delimiterCrc(word) {
  let c=255;
  for(let i=0;i<16;i++) c=(c>>>1)^(((c^(word>>>i))&1)?0xe0:0);
  return c^255;
}
function dataUnit(ids,seq,retry=false,tid=0,sta=exampleSta,down=false) {
  const nested=ids.length>1,{add,finish}=wireFrame(),g='QoS 头';
  add(g,'fc','Frame Control',[136,(down?2:1)+(retry?8:0)],`QoS Data。${down?'下行 From DS':'上行 To DS'} 为 1，Retry = ${+retry}。`);
  add(g,'duration','Duration/ID',[0,0],'示例略去预约时长推导，填零。');
  add(g,'ra','Address 1 · RA',down?sta:exampleAp,'当前无线接收方。',byOrder);
  add(g,'ta','Address 2 · TA',down?exampleAp:sta,'当前无线发送方。',byOrder);
  add(g,'third','Address 3',exampleAp,'本例 AP 同时是数据端点。',byOrder);
  add(g,'seq','Sequence Control',wireLE(seq*16,2),`B4–15 的序号为 ${seq}。分片号为 0，补发沿用原序号。`);
  add(g,'qos','QoS Control',[tid+(nested?128:0),0],`B0–3 的 TID 为 ${tid}。B7 = ${+nested}，${nested?'接下来按子帧解析。':'载荷中没有 A-MSDU 子帧头。'}`);
  ids.forEach((id,i)=>{
    const tag=String.fromCharCode(65+id),name='载荷 '+tag;
    if(nested){
      add(name,'dest'+id,'DA · '+tag,exampleAp,'子帧自身的目的地址。',byOrder);
      add(name,'src'+id,'SA · '+tag,sta,'子帧自身的源地址。',byOrder);
      add(name,'len'+id,'Length · '+tag,[0,3],'网络序 00 03 表示 3 B，不含 14 B 头和填充。',networkOrder);
    }
    add(name,'data'+id,'MSDU · '+tag,[65+id,65+id,3],'3 B LLC 示例。前两个字节区分载荷，控制字段为 0x03。',byOrder);
    if(nested&&i<ids.length-1)add(name,'pad'+id,'Padding',[0,0,0],'14 + 3 = 17 B。补到 20 B 后再读下一子帧，最后一份不补。',byOrder);
  });
  return finish(true);
}
function aggregateStream(mode,fault) {
  const groups=[[[0,1,2,3]],[[0],[1],[2],[3]],[[0,1],[2,3]]][mode],out=wireFrame();
  const hit=groups.findIndex(a=>a.includes(1)),parts=[];
  groups.forEach((ids,i)=>{
    const start=out.length,p=dataUnit(ids,100+i),len=p.bytes.length;
    const marker=mode!==0,bad=i===hit?fault:0;
    const crc=delimiterCrc(len<<4),received=crc^Number(bad===2);
    const name='MPDU '+(100+i);
    if(marker){
      out.add(name,'length'+i,'MPDU Length',wireLE(len<<4,2),`HT 格式 B0–3 保留为 0，B4–15 给 MPDU 长度 ${len} B，含 FCS。不把分隔符和外层填充算进去。`);
      out.add(name,'crc'+i,'Delimiter CRC',[received],`只对前两字节计算 CRC-8。初值 ff，按传输位序使用反射多项式 e0，末尾取反，得 ${frameHex(crc)}。${bad===2?'与收到的值不符，不采信长度。':'校验通过。'}`,oneByte);
      out.add(name,'sig'+i,'Delimiter Signature',[78],'固定 0x4e。还要检查对齐和 CRC，单看签名字节不能确定边界。',oneByte);
    }
    for(const f of p.fields){
      const raw=[...f.octets],damaged=bad===1&&f.key==='data1';
      if(damaged)raw[0]^=1;
      const note=damaged?'传输时将 B 的首字节从 42 改为 43。末尾仍是发送前的 FCS。':f.key==='fcs'?`只覆盖本 MPDU。${bad===1?'接收重算值与此处不同，整份 MPDU 丢弃。':'发送前计算，不含分隔符与外部填充。'}`:f.note;
      out.add(name,i+'_'+f.key,f.name,raw,note,f.format);
    }
    const padding=i===groups.length-1?0:(4-len%4)%4;
    if(padding)out.add(name,'outer'+i,'MPDU Padding',dummyOctets(padding),`再补 ${padding} B，后续分隔符落在 4 B 边界。末尾不补。`,byOrder);
    parts.push({start,ids,len,crc,padding,seq:100+i});
  });
  const packet=out.finish(false);
  packet.wireNote=mode?'偏移 0 为第一个 HT 分隔符。各 MPDU 保留自己的 FCS，整段没有额外 FCS。':'偏移 0 为 MAC 头。四份 MSDU 共用一个 FCS。';
  return {packet,parts,hit};
}
function ackPacket(kind,blocks) {
  const {add,finish}=wireFrame(),multi=kind==='tid',sta=kind==='sta';
  const g='块确认';
  add(g,'fc','Frame Control',[148,0],'控制帧子类型 9，Block Ack。');
  add(g,'duration','Duration/ID',[0,0],'示例结束，不再预留。');
  add(g,'ra','RA',sta?broadcastAddr:exampleSta,sta?'面向多个终端，每项再看 AID。':'同一发送终端。',byOrder);
  add(g,'ta','TA',exampleAp,'接收上行数据的 AP 发送确认。',byOrder);
  const type=multi?3:sta?11:2;
  add(g,'control','BA Control',wireLE(type*2+4096*(multi?blocks.length-1:sta?0:blocks[0].tid),2),
    `B1–4 取 ${type}，${multi?'Multi-TID。B12–15 为条目数减 1，本例有两项。':sta?'Multi-STA。按每项的 AID 与 TID 定位接收者。':'压缩 BA。B12–15 为 TID，位图长度还要看起始序列控制。'}`);
  blocks.forEach(({aid,tid,ssn,map},i)=>{
    const group=(sta?'AID '+aid+' · ':'')+'TID '+tid;
    if(multi||sta)add(group,'id'+i,sta?'Per AID TID Info':'Per TID Info',wireLE(4096*tid+(sta?aid:0),2),`B12–15 为 TID ${tid}。${sta?'B0–10 的 AID 为 '+aid+'，B11 为 0，后面给出起点和位图。':'低 12 位保留为 0。'}`);
    add(group,'ssn'+i,'Starting Sequence Control',wireLE(ssn*16+(map.length===32?4:0),2),`高 12 位 SSN = ${ssn}。${multi?'低四位为 0，本例每项 8 B 位图。':map.length===32?'低四位为 4，本例压缩位图为 32 B。':'本例低四位为 0，使用 8 B 位图。'}`);
    add(group,'map'+i,'Bitmap · '+group,map,`每字节低位先读，b0 对应 ${ssn}。第 k 位对应 (${ssn} + k) mod 4096。只有与发送记录核对后，才能识别需要重发的零位。`,byOrder);
  });
  return {...finish(true),sentCounts:blocks.map(block=>block.sent??(sta?1:8))};
}
const baRef={'Wireshark 4.6 · BA 类型和位图长度':dissector+'#L37767-L37969'};
// 20 MHz, Ng=4, RU start/end 0..8. Extra samples at both edges and around DC.
const hePositiveTones=[2,...Array.from({length:30},(_,i)=>4*(i+1)),122];
const heTones=[...hePositiveTones.map(x=>-x).reverse(),...hePositiveTones];
function feedbackReport(token=12) {
  const {add,finish}=exchangeHeader(208,exampleAp,false,token===11?47:48);
  add('动作','category','Category',[30],'30 为 HE 动作类别。',oneByte);
  add('动作','action','HE Action',[0],'0 为 HE Compressed Beamforming and CQI。',oneByte);
  add('反馈','mimo','HE MIMO Control',[8,132,0,...wireLE(4+token*64,2)],'本例为 20 MHz 的 2 行 1 列 MU 反馈。每 4 个子载波一组，码本 0。RU 起止索引 0 到 8，探测令牌 '+token+'。首段标志为 1，剩余段数为 0。');
  add('反馈','snr','Average SNR',[12],'有符号码 12 换算为 (88 + 12) ÷ 4 = 25 dB。这里只有一列，因此只有一个平均信噪比。',oneByte);
  // Illustrative indices. Each pair of 7+5 bit matrices fills three octets.
  const angles=[],deltas=[];
  const matrix=i=>((35-17*i)&127)|(((9-i)&31)<<7);
  const delta=i=>[1,2,1,0,-1,-2,-1,0][i%8]&15;
  for(let i=0;i<heTones.length;i+=2){
    angles.push(...wireLE(matrix(i)|(matrix(i+1)<<12),3));
    deltas.push(delta(i)|(delta(i+1)<<4));
  }
  add('反馈','angles','Feedback Matrices',angles,'从低位开始，每组依次读 7 位 φ 和 5 位 ψ。64 组共 96 字节。首两组为 (35, 9) 和 (18, 8)。SCIDX 表示反馈位置，角度用量化索引表示。');
  add('反馈','deltaSnr','HE MU Exclusive Beamforming Report',deltas,'每个反馈位置有一个 4 位信噪比差值。每字节先读低四位，再读高四位。64 个值共 32 字节。TShark 4.6.0 未逐项显示这段，按本站样例另行解读。');
  return finish(true);
}
function scheduleTrail(mode,condition=0) {
  const s=trailStep,up=mode<2,shared=!!(mode%2),muDL=mode===3;
  const a=exampleSta,b=[2,0,0,0,0,4],miss=condition===1,bad=condition===2;
  const resource=shared?'RU 61 · 两流':'RU 53 / 54',modes=['上行分频','上行分流','下行分频','探测与下行分流'];
  const steps=[];
  if(up) {
    steps.push(s('发起调度','AP → A、B','20 MHz · MCS 1','Basic Trigger 要求 1.6 μs GI。AID 3 与 4 分别指向用户 A、B。先看公共时长和带宽，再查每个用户的 5 B 分配及后续 1 B。',triggerFrame(mode),'uplink'),
      s('匹配用户','终端 B · AID 4',miss?'漏收触发':resource,miss?'AP 侧记录里存在 B 的分配，B 侧没有收到本次 Trigger，不能按上一轮发送。':shared?'两人都取 242-tone RU 61，起始空间流编码 0 和 1 分别表示第 1 条和第 2 条流。两者均只发一条流。':'A 使用编号 53 的 106-tone RU，B 使用 54。二者共享时长，各有自己的频率范围。',triggerFrame(mode),'userB',miss),
      s('HE TB · A','A → AP','TID 0 · 序号 100','终端在 SIFS 后按本轮分配发 HE TB PPDU。这里拆出其中的 QoS MPDU。无线头部给出发送地址和序号，RU 归属需回查 Trigger 与接收端 PHY 记录。',dataUnit([0],100,false,0,a),'seq'));
    if(miss)steps.push(s('B 未发送','终端 B 记录','未收到 Trigger','分配曾经存在，接入点没有收到对应上行。没有 B 的接收字节可以展示。',null,'',true));
    else {
      const packet=dataUnit([1],200,false,0,b);
      if(bad){
        const data=packet.fields.find(f=>f.key==='data1');
        data.octets[0]^=1;
        packet.bytes[data.offset]=data.octets[0];
        data.note='发送后翻转一位，FCS 仍保留发送时的值。';
        packet.fields.at(-1).note='保留发送端原始值，接收端校验失败。';
        packet.wireNote='从收到的 MPDU 头起算。保留原 FCS 以展示错误。';
      }
      steps.push(s('HE TB · B','B → AP',bad?'FCS 错误':'TID 0 · 序号 200',bad?'B 确实发出 PPDU。AP 解析到序号 200，但重算 FCS 不一致，丢弃该 MPDU。':'与 A 同时起发。AP 依据本次调度分离并校验，接收记录显示 B 的序号 200 已通过。',packet,bad?'fcs':'seq',bad));
    }
    const users=[{aid:3,tid:0,ssn:100,map:eightBits(1)}];
    if(!condition)users.push({aid:4,tid:0,ssn:200,map:eightBits(1)});
    steps.push(s('多站确认','AP → 终端',condition?'仅确认 A':'A、B 都确认',condition?'示例只列出 A 的确认。B 未被确认，后续需重新调度。区分两种失败原因要回看 B 的接收和发送记录。':'按 AID 和 TID 找到各自起点。第一项 b0 确认 A 的 100，第二项 b0 确认 B 的 200。',ackPacket('sta',users),condition?'map0':'map1'));
  }else{
    if(muDL){
      steps.push(s('探测通知','AP → A、B','NDPA · 令牌 12','AP 先通知参加探测的终端。记录令牌 12 和用户集合，用于对应后续反馈。'),
        s('信道探测','AP → A、B','NDP · 无 MAC 载荷','两台终端分别用训练字段估计信道。NDP 没有可展开的 MAC 数据头。'),
        s('压缩反馈','A → AP','2 × 1 · 25 dB','本例 AP 通过反馈轮询触发报告。A 以令牌 12 返回一列、两行的压缩矩阵信息。64 个反馈位置各有一对角度索引和一个信噪比差值。',feedbackReport(),'angles'),
        s('是否分流','AP 判断',miss?'B 反馈过期':bad?'空间方向相近':'两路可分',miss?'AP 缺少可用的第二份反馈，本例回退到分时传输。':bad?'两份反馈都在，但通道方向近似，无法可靠分离。本例按用户分时。':'A、B 都有新鲜反馈，本例假设两人的信道可分，AP 可以按用户做空间预编码。',null,'',!!condition));
    }
    const fallback=muDL&&condition;
    if(!fallback)steps.push(s('下行分配','AP · HE-SIG-B',shared?'分配索引 193':'分配索引 96',
      (shared?'非压缩示例，193 表示同一 242-tone RU 上有两名用户。按用户顺序和空间配置给 A、B 各一条流。':'96 表示两个 106-tone RU，各有一个用户。第一份给 A，第二份给 B。')+'逐用户解码值为 STA-ID 3 / 4、MCS 1、各一流。这里显示 PHY 解析结果，不能在 MAC 头内寻找 HE-SIG-B。'));
    steps.push(s('数据 A','AP → A',fallback?'第 1 轮':'同一轮 · A','AID 3 对应本例地址末字节 02。接收端按自己的分配解调，然后核对 RA、TID 和序号。',dataUnit([0],100,false,0,a,true),'ra'),
      s('数据 B','AP → B',fallback?'第 2 轮':condition?'未获确认':'同一轮 · B',fallback?'A 结束后再服务 B。分时传输的成本是额外一次发送机会。':condition?'这是 AP 侧送出的 MPDU。B 没能正确解码，不能从发送记录推断交付。':'AID 4 对应本例地址末字节 04。B 只解出自己的 MPDU，时间与 A 重叠。',dataUnit([1],200,false,0,b,true),'ra',!!condition&&!muDL),
      s('核对结果','AP 侧确认记录',condition&&!muDL?'需向 B 补发':'收到两方确认',condition&&!muDL?'AP 仅收到 A 的成功确认。B 的数据需由 AP 另行补发。':'收到与两份数据相符的确认。这里只列结果，省略下行后的确认调度。'));
  }
  const fail=condition&&!muDL,split=condition&&muDL;
  const allocation=split?['第 1 轮','第 2 轮']:shared?['同频 · 流 1','同频 · 流 2']:['左侧 RU','右侧 RU'];
  const figure=trailStrips([['用户 A',[['AID 3'],[allocation[0]],['序号 100',1],['确认',1,'yes']]],
    ['用户 B',[['AID 4'],[allocation[1]],[up&&miss?'未发':'序号 200',1,fail?'no':''],[fail?'未确认':'确认',1,fail?'no':'yes']]]]);
  return {modes,conditions:up?['都成功','B 漏收触发','B 的 FCS 错']:muDL?['信道可分','反馈过期','方向相近']:['都成功','B 解码失败'],condition,steps,figure,
    scope:'20 MHz · 固定 AID 3 和 4。上下行分别演示，图中为该轮结果。',
    result:up?(fail?'只交付 A。仅看确认结果无法判断 B 是否发出过数据。':'同一轮交付两份数据。'+(shared?'在同一 RU 上按空间流分离。':'按不同 RU 分离。')):split?'本例由一轮并行改成两轮分时，仍可交付两份数据。':fail?'两份已发，一份确认，需再安排一次发送。':'两份在同一个 HE MU PPDU 中分别交付。',
    limit:'使用合成调度及接收日志。数据只保留 3 B 示例载荷，未模拟波形、符号填充或射频误差。上行两份 HE TB 同时发送，步骤按观察顺序拆开。802.11ax-2021 表 9-29i 给出上行 Trigger 的逐用户编号。下行 HE-SIG-B 按表 27-26 用一个索引描述整个 20 MHz 布局，96 表示两块各一人，193 表示一块两人。',
    refs:{...(muDL?{'HE 反馈帧格式 · 图 3':'https://blough.ece.gatech.edu/research/papers/wns323.pdf#page=3'}:{}),'MathWorks · 下行资源分配':'https://www.mathworks.com/help/wlan/ug/802-11ax-waveform-generation.html','HE PPDU 结构':'https://www.mathworks.com/help/wlan/gs/he-ppdu-structure.html','Wireshark 4.6 · 压缩反馈':dissector+'#L16878-L16945',...triggerSources,...baRef}};
}
const eightBits=first=>[first,...dummyOctets(7)];
function aggregateCost(mode,condition) {
  if(!mode&&condition===2)return null;
  const stream=aggregateStream(mode,condition),bad=stream.parts[stream.hit];
  const lost=condition?bad.ids:[],retry=lost.length?dataUnit(lost,bad.seq,true):null;
  const cost=retry?retry.bytes.length+(mode?4:0):0;
  return {...stream,bad,lost,retry,cost};
}
function aggregateTrail(mode,condition=1) {
  const modes=['A-MSDU','A-MPDU','两层聚合'];
  const cases=modes.map((_,i)=>aggregateCost(i,condition));
  const {parts,packet,hit,bad,lost,retry,cost}=cases[mode],s=trailStep;
  const costs=cases.map(x=>x&&[x.packet.bytes.length,x.cost]);
  const names=ids=>ids.map(i=>'ABCD'[i]).join('');
  const map=(1<<parts.length)-1-(condition?1<<hit:0);
  const figure=trailStrips([['首发封装',parts.map(p=>[names(p.ids)+' · '+p.seq,1,'yes'])],
    ['接收检查',parts.map((p,i)=>condition&&hit===i?[condition===1?'FCS 错':'CRC 错',1,'no']:['通过',1,'yes'])],
    ['重发载荷',parts.map((p,i)=>condition&&hit===i?[names(p.ids),1,'no']:['—',1,'skip'])]]);
  const steps=[s('封装','AP 收到的字节',packet.bytes.length+' B',`每份 MSDU 缩小为 3 B。${mode===0?'4 × (14 + 3) + 3 × 3 + 26 + 4 = 107 B。':mode===1?'每份 MPDU 为 26 + 3 + 4 = 33 B。四个分隔符各 4 B，前三份各补 3 B。':'两份 MSDU 合成 37 B，加 30 B 为 67 B。两个分隔符共 8 B，中间补 1 B。'}`,packet,mode?'length0':'0_qos')];
  if(mode)steps.push(s('找边界','AP 解析','偏移 '+bad.start+' B',condition===2?`签名仍为 4e，CRC 却不一致。每次前进 4 B 检查候选边界，本例在偏移 ${parts[hit+1].start} 找到下一个通过校验的分隔符。`:`从偏移 ${bad.start} 跳过 4 B 分隔符、${bad.len} B MPDU 和 ${bad.padding} B 填充，下一份从 ${parts[hit+1].start} 开始。`,packet,'crc'+hit,condition===2));
  steps.push(s('检查数据','AP 接收',condition?names(lost)+' 未交付':'全部通过',condition===2?'分隔符不可信，本例跳过这份 MPDU。即使内部字节未坏，也没有按它提交数据。':condition?`B 中只有一位变化。因 ${names(lost)} 共用本 MPDU 的 FCS，接收端舍弃整个序号 ${bad.seq}。`:'每份 MPDU 独立校验通过。',packet,condition===2?'sig'+hit:hit+'_data1',!!condition));
  if(mode)steps.push(s('块确认','AP → 终端','首字节 0x'+frameHex(map),`只核对已发的 ${parts.length} 个序号。${condition?'位 '+hit+' 为零，补发 '+bad.seq+'。':'对应位均置 1。'}`,ackPacket('compressed',[{tid:0,ssn:100,map:eightBits(map),sent:parts.length}]),'map0'));
  else steps.push(condition?s('ACK 超时','终端等待','没有应答','整个 MPDU 校验失败，本例未收到 ACK。没有可以读取的 ACK 位图。',null,'',true):s('ACK','AP → 终端','一次确认','四份载荷作为一个 MPDU 整体确认。',controlSample('rts',2),'ra'));
  if(retry) steps.push(s('补发','终端 → AP','序号 '+bad.seq,'Retry 置 1，原序号不变，接收端只交付一次。这里单独拆出重发 MPDU，外层封装另计。',retry,'fc'));
  return {modes,costs,conditions:['全部通过','B 载荷出错',...(mode?['分隔符出错']:[])],condition,
    scope:'固定四份等长数据。图中 A～D 是载荷，数字为 MPDU 序号。',figure,steps,
    result:`首发 ${packet.bytes.length} B，补发 ${cost} B，合计 ${packet.bytes.length+cost} B。${condition?'其中重复的应用载荷为 '+lost.length+' × 3 = '+lost.length*3+' B。':'没有重复载荷。'}`,
    limit:'HT 短例仅计数据封装。单独 A-MSDU 无外层分隔符，其他两例假定补发也带一个分隔符。两层聚合假设协商允许，不计时间、确认与加密。上方吞吐量实验使用自己的封装假设。',
    refs:{'IEEE 802.11-2012 · 8.6.2 分隔符 CRC':'https://mrncciew.com/wp-content/uploads/2014/10/ieee-802-11-2012.pdf','MathWorks · 解聚合与 CRC':'https://www.mathworks.com/help/wlan/ref/wlanampdudeaggregate.html',...baRef}};
}
function ackTrail(mode,condition=1) {
  const s=trailStep,multi=mode===2,long=mode===1,size=long?32:8,k=long?70:2,ssn=multi?100:4092;
  const sent=long?72:8,map=Array.from({length:size},(_,i)=>i<sent/8?255:0);
  if(condition)map[k>>3]^=1<<(k&7);
  const seq=(ssn+k)%4096,blocks=[{tid:0,ssn,map,sent}];
  if(multi)blocks.push({tid:6,ssn:700,map:eightBits(255)});
  const packet=ackPacket(multi?'tid':'compressed',blocks),before=condition?seq:(ssn+sent)%4096;
  const steps=[s('起点','发送记录','TID 0 · '+sent+' 份',`固定从 ${ssn} 起发出 ${sent} 个连续序号。${multi?'另有 TID 6 的 700～707。':'序号 4095 的下一份是 0。'}先限定已发送集合。`),
    s('格式','AP → 终端',packet.bytes.length+' B',multi?'一个终端的两个 TID 各有自己的 SSN 和 8 B 位图。多终端确认另用 Multi-STA。':`本例均为压缩 BA，起始序列控制低四位为 ${long?4:0}，据此取 ${size} B 位图。256 位与名为 Extended Compressed 的另一种 BA 类型分开判断。`,packet,multi?'control':'ssn0'),
    s('找位','终端核对','序号 '+seq,`相对位置 k = ${k}，在位图第 ${(k>>3)+1} 字节的 b${k&7}。该位为 ${condition?0:1}，对应 (${ssn} + ${k}) mod 4096 = ${seq}。`,packet,'map0',!!condition)];
  steps[2].byte=packet.fields.find(f=>f.key==='map0').offset+(k>>3);
  if(multi)steps.push(s('第二个 TID','TID 6','SSN 700','使用第二组 SSN，低八位全为 1。无需因 TID 0 出错而重传这一组。',packet,'map1'));
  steps.push(s('窗口推进','发送端','起点 '+before,condition?`假定没有其他空洞，最早未确认的是 ${seq}，后面的成功项无需重发。它补发成功后，起点前移到 ${(ssn+sent)%4096}。`:'所有已发项均确认。位图尾部的零对应尚未发送的数据。'));
  return {modes:['64 位','256 位','多 TID'],conditions:['全部确认','缺一份'],condition,steps,scope:'已协商对应窗口，独立观察发送端收到 BA 后的处理。',
    figure:trailReadings([['TID 0 起点',ssn],['目标位','b'+k],['需要补发',condition?'序号 '+seq:'无']]),
    result:`TID 0 已发 ${sent} 份，确认 ${sent-condition} 份。${multi?'TID 6 独立确认 8 份。':''}`,
    limit:'仅推演连续发送、即时确认与一次补发。未模拟重排序超时。窗口容量、位图长度和本次已发数量分别核对。',refs:baRef};
}
