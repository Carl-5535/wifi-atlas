// Independent examples, so an inspection never overwrites the main model.
const packetExamples={
  ...operationExamples,
  ofdma:['Basic Trigger 的两份用户分配',['分开 RU','同一 RU 分流','调换 RU'],0,'userA'],
  mu:['上行调度中的起始空间流',['分开 RU','同一 RU 分流','调换 RU'],1,'userB'],
  rnr:['邻居报告中的 TBTT 记录',['无 RNR','7 B · 无参数','8 B · 同名','8 B · 同名和 UPR','13 B · 共址','16 B · 含 MLD'],5,'params'],
  ftm:['从能力通告到测距回报',['未携带','都关闭','应答','发起与应答','FTM 请求','首次 FTM','终端 ACK','跟随 FTM'],2,'roles'],
  roam:['从邻居报告追到新 AP',['k · 请求','k · 邻居报告','v · 建议','v · 接受','v · 拒绝','r · FT 请求','r · FT 响应','重关联请求','重关联响应'],0,'channel'],
  twt:['个体 TWT 的起点、间隔与时长',['终端建议','AP 接受','AP 拒绝'],0,'mantissa'],
  csa:['切换前后的 Beacon',['公告前','Count 3','Count 1','Count 0','切换后'],0,'count'],
  rsn:['完整 RSN 元素',['PSK','SAE','PSK 与 SAE'],1,'akm'],
  wpa2:['PSK 和 SAE 的通告差异',['PSK','SAE','PSK 与 SAE'],0,'akm'],
  wpa3:['SAE 与过渡模式',['PSK','SAE','PSK 与 SAE'],1,'akm'],
  pmf:['管理帧保护要求',['关闭','可选','必需'],2,'pmf'],
  legacy:['支持速率的编码',['只列 OFDM','同时列早期速率'],1,'rates'],
  compat:['速率与基本速率标志',['只列 OFDM','同时列早期速率'],1,'rates'],
  bss:['扫描到关联的管理帧',['Probe Request','Probe Response','认证请求','认证响应','关联请求','关联成功','关联拒绝'],0,'ssid'],
  rts:['隐藏节点的预约时间',['RTS','CTS','ACK'],0,'duration'],
  blockack:['块确认窗口与位图',['确认全部','缺少 C','序列号回绕','未收到 BA','ADDBA 请求','ADDBA 接受','ADDBA 拒绝','BAR'],1,'bitmap'],
  amsdu:['两份短载荷的子帧边界',['共用 FCS','普通 QoS 数据'],0,'qos'],
  ampdu:['拆出两个 MPDU 分别校验',['第一个 MPDU','第二个 MPDU','第二个补发'],0,'seq']
};
const packetRefs={
  ofdma:['Linux 6.12 · Trigger 头',wlanSource+'#L364-L371'],
  mu:['Linux 6.12 · Trigger 头',wlanSource+'#L364-L371'],
  roam:['Linux 6.12 · 管理帧与重关联',wlanSource+'#L1342-L1384'],
  twt:['Linux 6.12 · TWT 控制与参数',wlanSource+'#L1258-L1298'],
  rnr:['Linux 6.12 · 9.4.2.170 实现与 7～16 B 结构',wlanSource+'#L4868-L4926'],
  ftm:['hostapd · B70 与 B71','https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#596'],
  csa:reading.csa,rts:['Linux 6.12 · RTS 和 CTS 头',wlanSource+'#L1598-L1609'],
  blockack:reading.baMap,amsdu:reading.macFrame,ampdu:reading.aggregation,bss:['Linux 6.12 · 管理帧体',wlanSource+'#L1342-L1407'],
  legacy:reading.bits,compat:reading.bits
};
const exampleAp=[2,0,0,0,0,1],exampleSta=[2,0,0,0,0,2],broadcastAddr=[255,255,255,255,255,255];
const byOrder='按字节顺序',oneByte='单字节';
const rnrPsd127='127 是特殊编码，表示本字段未指定该 20 MHz 信道的最大功率谱密度（PSD）。实际发射功率仍须符合当地规定。';
function managementSample(id,v) {
  const packet=wireFrame(),add=packet.add;
  const secure=['rsn','pmf','wpa2','wpa3'].includes(id);
  const base=discoveryFrame('beacon',0,{mode:0});
  const transition=secure&&id!=='pmf'&&v===2;
  const pmf=id==='pmf'?[0,128,192][v]:[0,192,128][v];
  const ack=transition?[2,8]:[id==='pmf'||v===0?2:8];
  for (const f of base.fields) {
    if ((id==='dual'||id==='mlo')&&v===1&&['sa','bssid'].includes(f.key)) {
      add(f.group,f.key,f.name,targetAp,'第二个 BSS 的地址以 03 结尾。对照上一帧中的地址。',byOrder);
      continue;
    }
    if (f.key==='cap'&&!secure) {
      if(['psc','band6','bw320','mlo'].includes(id)) {
        add('固定参数','cap',f.name,[17,0],'B0 ESS 和 B4 Privacy 置位。本例仅保留工作参数，省略 RSN 等元素，无法判断接入要求。');
      } else add('固定参数','cap',f.name,[1,0],'本例仅置 ESS 位。采用独立的开放网络片段。');
      continue;
    }
    if (f.group==='RSN') {
      if (!secure) continue;
      if (f.key==='rsnHead') {
        const length=20+(pmf?6:0)+(transition?4:0);
        add('RSN','rsnHead',f.name,[48,length],`ID 48。长度 ${length} B 只计元素内容。每增加一个 AKM，列表多占 4 B。`,byOrder);
        continue;
      }
      if (f.key==='akmCount') {add('RSN','akmCount',f.name,[ack.length,0],`后续要读 ${ack.length} 个 4 B AKM 选择器。`);continue}
      if (f.key==='akm') {
        ack.forEach((t,i)=>add('RSN',i?'akm2':'akm','AKM '+(i+1),[0,15,172,t],`00 0f ac 后的类型 ${t} 为 ${t===2?'PSK':'SAE'}。这里只能确认 AP 通告了该方式。`,byOrder));
        continue;
      }
      if (f.key==='pmf') {add('RSN','pmf',f.name,[pmf,0],`B6 MFPR = ${(pmf>>6)&1}，B7 MFPC = ${pmf>>7}。保护策略为${pmf===192?'必需':pmf?'可选':'关闭'}。`);continue}
      if (!pmf&&['pmkid','mgmtCipher'].includes(f.key)) continue;
    }
    add(f.group,f.key,f.name,f.octets,f.note,f.format);
  }
  if (id==='csa'&&v>0&&v<4) {
    const count=[null,3,1,0][v];
    add('CSA','ie','Element ID / Length',[37,3],'ID 37，随后固定 3 B。只有公告期间才有本例元素。',byOrder);
    add('CSA','mode','Channel Switch Mode',[1],'模式 1，收到公告的终端应暂停发送，直到切换。模式 0 不增加此限制。',oneByte);
    add('CSA','channel','New Channel Number',[44],'从 CH 36 切至同一频段的 CH 44。终端还需支持该信道。',oneByte);
    add('CSA','count','Channel Switch Count',[count],count?`按目标信标发送时刻 TBTT 计数。${count===1?'在下一次 TBTT 之前切换。':'距离切换还有三个信标间隔量级，继续关注倒计时。'}`:'0 允许公告后随时切换。此处仍有 CSA，和不含 CSA 的信标不同。',oneByte);
  }
  if (id==='ftm'&&v) {
    add('扩展能力','ie','Element ID / Length',[127,9],'ID 127，示例内容 9 B。短于 9 B 时不能直接读取 B70 或 B71。',byOrder);
    add('扩展能力','prefix','B0–63',Array(8).fill(0),'为突出测距能力，其余位在合成片段中清零。',byOrder);
    add('扩展能力','roles','B64–71',[[0,0,64,192][v]],`第 9 字节 B6、B7 对应整体 B70、B71。应答 = ${Number(v>=2)}，发起 = ${Number(v===3)}。下次仍需捕获真正的 FTM 与 ACK。`,oneByte);
  }
  if (id==='rnr'&&v) {
    const n=[0,7,8,8,13,16][v];
    add('RNR','ie','Element ID / Length',[201,n+4],`ID 201，内容长度为 4 B 邻居头加 ${n} B TBTT 信息。`,byOrder);
    add('RNR','header','TBTT Information Header',[0,n],'首字节 B0–1 类型 0，B2–3 标志为 0，B4–7 为数量减 1。故只有一个邻居。第二字节给出一条 TBTT 信息的字节数，先据此确定可读字段。',byOrder);
    add('RNR','opclass','Operating Class',[131],'全球工作类别 131，对应 6 GHz 20 MHz 示例。',oneByte);
    add('RNR','channel','Channel Number',[37],'CH 37 提示终端前往 6135 MHz。',oneByte);
    add('RNR','time','Neighbor AP TBTT Offset',[255],'255 表示未知，不能还原精确发送时刻。通常偏移单位为 TU。',oneByte);
    add('RNR','neighbor','Neighbor BSSID',targetAp,'邻居地址与发送本信标的 BSSID 不同。终端据此匹配目标。',byOrder);
    if(n>=13) add('RNR','short','Short SSID',wireLE(wifiCrc([83,116,117,100,105,111]),4),'对名称 Studio 求 CRC-32，按小端存放。匹配后仍需核对完整名称。');
    if(n>=8) add('RNR','params','BSS Parameters',[v===3?34:2],`B1 同名 = 1，B5 主动广播探测响应提示 = ${Number(v===3)}。这里未设置其他位，B5 不指示 FILS Discovery。`,oneByte);
    if(n>=13) {
      add('RNR','psd','20 MHz PSD',[127],rnrPsd127,oneByte);
    }
    if(n>=16) {
      add('RNR','mldId','MLD ID',[0],'0 表示邻居与发送本信标的 AP 属于同一多链路设备。该字节标识设备关系，不能当作链路号。',oneByte);
      add('RNR','linkInfo','MLD Parameters',[65,0],'小端 0x0041。B0–3 链路号 1，B4–11 变化计数 4，B12、B13 为 0。收到提示不代表已经建链。');
    }
  }
  if (id==='legacy'||id==='compat') {
    const rates=v?[130,132,139,150,12,18,24,36]:[140,18,152,36,176,72,96,108];
    add('支持速率','ie','Supported Rates · ID / Length',[1,rates.length],'ID 1。示例只取部分速率，每个值占 1 B。超出八项另用扩展支持速率元素。',byOrder);
    rates.forEach((r,i)=>add('支持速率',i?'rate'+i:'rates','Rate '+(i+1),[r],`B7 = ${r>>7}，${r&128?'列为基本速率':'列为其他支持速率'}。B0–6 = ${r&127}，乘 0.5 得 ${(r&127)/2} Mbps。`,oneByte));
  }
  if ((id==='legacy'||id==='compat')&&v) {
    add('扩展速率','ext','Extended Supported Rates · ID / Length',[50,4],'ID 50，前八个速率已列在 ID 1，这里补充四项。切回仅 OFDM 时，所有速率都放得进 ID 1。',byOrder);
    [48,72,96,108].forEach((r,i)=>add('扩展速率','extended'+i,'Rate '+(9+i),[r],`B7 = 0，低七位 ${r} × 0.5 = ${r/2} Mbps。`,oneByte));
  }
  const guide=operationExamples[id]?beaconGuide(add,id,v):null;
  return {...packet.finish(true),guide};
}
function joinSample(v) {
  const {add,finish}=wireFrame();
  const probe=v<=1,auth=v===2||v===3,reply=v===1||v===3||v>=5;
  const group='MAC 头',body=probe?'网络发现':auth?'开放系统认证':'关联';
  add(group,'fc','Frame Control',[[64,80,176,176,0,16,16][v],0],'管理帧。首字节高四位分别用 4/5 表示探测请求/响应，11 表示认证，0/1 表示关联请求/响应。');
  add(group,'duration','Duration/ID',wireLE(v?44:0,2),v?'示例预留 16 μs SIFS 和 28 μs ACK。':'本例广播请求无需单播 ACK。');
  add(group,'da','Address 1 · DA',v===0?broadcastAddr:reply?exampleSta:exampleAp,reply?'响应发往请求终端。':'本例探测请求使用广播，后续请求直接发给 AP。',byOrder);
  add(group,'sa','Address 2 · SA',reply?exampleAp:exampleSta,'按照帧方向区分 AP 与终端。',byOrder);
  add(group,'bssid','Address 3 · BSSID',v===0?broadcastAddr:exampleAp,'探测请求使用通配 BSSID，后续指定目标 BSS。',byOrder);
  add(group,'seq','Sequence Control',wireLE((v+1)*16,2),'各帧的独立示例序号，不按此判断请求和应答是否配对。');
  if(v===1) {
    add(body,'tsf','Timestamp',wireLE(40960,8),'示例 TSF 为 40960 μs。');
    add(body,'interval','Beacon Interval',[100,0],'目标信标间隔 100 TU。');
  }
  if(auth) {
    add(body,'algo','Authentication Algorithm',[0,0],'0 代表开放系统认证。WPA2 示例还要在关联后建立数据密钥。');
    add(body,'transaction','Transaction Sequence',[reply?2:1,0],'事务 1 为请求，2 为响应，和 MAC 头的序列号用途不同。');
    add(body,'status','Status Code',[0,0],reply?'0 为成功，终端可发关联请求。':'请求中填零，不代表 AP 已批准。');
  } else {
    if(v!==0) add(body,'cap','Capability Information',[17,0],'B0 ESS 和 B4 Privacy 置位。要确定具体接入方式，还需核对 RSN 和后续认证过程。');
    if(v===4) add(body,'listen','Listen Interval',[3,0],'终端以信标间隔为单位通告监听间隔。本例为 3。');
    if(v>=5) {
      add(body,'status','Status Code',[v===5?0:18,0],v===5?'状态 0，继续检查分配的 AID。':'18 表示缺少 BSS 要求的基本速率，无法进入正常数据传输。');
      add(body,'aid','Association ID',v===5?[3,192]:[0,0],v===5?'B14–15 置 1，低 14 位给出 AID 3。随后可结合 TIM 查找缓存。':'失败时没有可用 AID，此处填零，不作为关联结果。');
    } else {
      add(body,'ssid','SSID',[0,6,83,116,117,100,105,111],'ID 0，长度 6，名称 Studio。本例主动探测使用已知名称。',byOrder);
    }
    add(body,'rates','Supported Rates',[1,3,140,152,176],'ID 1，长 3。示意 6、12、24 Mbps 基本速率，接收端还需核对其他必需能力。',byOrder);
  }
  return finish(true);
}
function controlSample(id,v) {
  const {add,finish}=wireFrame();
  const ba=id==='blockack',kind=ba?'Block ACK':['RTS','CTS','ACK'][v];
  if (ba&&v===3) return null;
  const fc=ba?148:[180,196,212][v],duration=ba?0:[304,260,0][v];
  add('控制头','fc','Frame Control',[fc,0],`B2–3 类型 1 为控制帧。B4–7 子类型 ${fc>>4} 表示 ${kind}，没有常规管理帧的三地址头。`);
  add('控制头','duration','Duration/ID',wireLE(duration,2),ba||v===2?'最后一次响应的示例值为 0 μs，不继续预约。':v===0?'假设 DATA 为 200 μs，CTS 和 ACK 各 28 μs，三次 SIFS 各 16 μs。剩余预约为 28 + 200 + 28 + 48 = 304 μs。':'从 RTS 的 304 μs 减去一次 16 μs SIFS 和 28 μs CTS，剩 260 μs。邻居可据此设置 NAV。');
  add('控制头','ra','Receiver Address',ba||v?exampleSta:exampleAp,ba||v?'接收地址为原发送终端。':'RTS 的接收地址是目标 AP。',byOrder);
  if (ba||!v) add('控制头','ta','Transmitter Address',ba?exampleAp:exampleSta,'TA 为控制帧的发送方。CTS 和普通 ACK 不携带这个字段。',byOrder);
  if (ba) {
    const seq=v===2?4092:100;
    add('BA','ba','BA Control',[4,0],'B1–4 取 2 表示压缩块确认，B12–15 TID 为 0。示例使用单 TID、64 位位图。');
    add('BA','ssn','BA Starting Sequence Control',wireLE(seq<<4,2),`高 12 位起始序号为 ${seq}，低四位为 0。b0 对应本序号。`);
    add('BA','bitmap','Block Ack Bitmap',[v?251:255,0,0,0,0,0,0,0],`低字节的 b0 开始顺序映射已发八份报文。${v?'b2 为 0，需要补发序号 '+(seq+2)%4096+'。':'前八位均为 1，全部确认。'}b4 对应序号 ${(seq+4)%4096}。其余 56 位在此示例中未发送。`,byOrder);
  }
  const frame=finish(true);
  // The BA bitmap alone cannot tell which zero bits correspond to unsent data.
  if(ba)frame.sentCounts=[8];
  return frame;
}
function qosSample(id,v) {
  const {add,finish}=wireFrame();
  const inner=id==='amsdu'&&!v,retry=id==='ampdu'&&v===2;
  const seq=id==='ampdu'&&v>0?101:100,tag=seq===101?66:65;
  add('QoS 头','fc','Frame Control',[136,retry?9:1],`首字节类型 2、子类型 8，表示 QoS Data。第二字节 To DS 为 1，Retry 为 ${+retry}。`);
  add('QoS 头','duration','Duration/ID',[44,0],'取 SIFS 与后续响应合计 44 μs 的示意值，不用于上方的吞吐量计算。');
  add('QoS 头','ra','Address 1 · RA',exampleAp,'本例为上行，接收方是 AP。',byOrder);
  add('QoS 头','ta','Address 2 · TA',exampleSta,'发送终端的地址。',byOrder);
  add('QoS 头','third','Address 3',inner?exampleAp:[2,0,0,0,0,3],inner?'上行聚合示例使用 BSSID，实际目的地址在每个子帧中。':'示例 MSDU 的目的地址。',byOrder);
  add('QoS 头','seq','Sequence Control',wireLE(seq*16,2),`序列号 ${seq}，分片号 0。重试时保留序列号。`);
  add('QoS 头','qos','QoS Control',[inner?128:0,0],`B0–3 TID 为 0。B7 A-MSDU Present 为 ${+inner}，${inner?'后面按子帧头解析。':'本例帧体只有一份 MSDU。'}`);
  if (inner) {
    for (let i=0;i<2;i++) {
      const g='子帧 '+(i+1);
      add(g,'dest'+i,'Destination Address',[2,0,0,0,0,3],'子帧实际接收方。',byOrder);
      add(g,'source'+i,'Source Address',exampleSta,'子帧实际来源。',byOrder);
      add(g,'length'+i,'MSDU Length',[0,3],'此处使用网络字节序，00 03 表示 3 B，仅计紧随的内容。','高字节在前');
      add(g,'data'+i,'MSDU',[65+i,65+i,3],'三字节 LLC 示例，控制字段为 0x03，省略上层载荷。',byOrder);
      if (!i) add(g,'pad','Padding',[0,0,0],'子帧头 14 B 加数据 3 B 为 17 B。补到 20 B 要 3 B，末子帧不再填充。',byOrder);
    }
  } else add('帧体','data','MSDU',[tag,tag,3],'每个 MPDU 有自己的 MAC 头和校验字段。这里不显示聚合分隔符或外部填充。',byOrder);
  return finish(true);
}
function packetModel(id,v) {
  if(id==='ofdma'||id==='mu') return triggerFrame(v);
  if(id==='roam') return roamFrame(v);
  if(id==='twt') return sleepFrame(v);
  if(id==='ftm'&&v>=4) return timingFrame(v);
  if(id==='blockack'&&v>=4) return agreementFrame(v);
  if(id==='bss') return joinSample(v);
  if(id==='blockack'||id==='rts') return controlSample(id,v);
  if(id==='amsdu'||id==='ampdu') return qosSample(id,v);
  return managementSample(id,v);
}
const packetScope={
  csa:'各按钮是独立的编码示例，时间戳和序号重新起算。同一轮换台请看上方收发过程。',
  roam:'以 AP A、AP B 为例，省略其他候选、RSN 和 FT 元素，仅追踪切换线索。',
  twt:'假设双方支持个体 TWT，同一提议分别演示接受与拒绝。',
  ampdu:'每次查看一份从聚合载荷中抽出的 MPDU，省去外层分隔符和填充。',
  amsdu:'两份短载荷共用一个 FCS，注意长度字段的字节序。',
  blockack:'先看 A～H 八份数据的确认结果，也可以回看 ADDBA 协商与 BAR。',
  rts:'固定 DATA 200 μs，时长为独立示例。',
  ftm:'先对比信标中的第九个能力字节，再检查测距交换。省略可选参数和部分 ACK。',
  ofdma:'20 MHz HE Basic Trigger。字段从低位读，省略尾部填充。UL Length 单独设定，不从上方简化时长反推。',
  mu:'与 OFDMA 共用两名上行用户，比较 RU 和起始空间流。省略尾部填充。'
};
function packetDetails(id,state) {
  const [name,modes,initial,defaultKey]=packetExamples[id];
  const v=state.variant??initial;
  const frame=packetModel(id,v);
  const [title,href]=packetRefs[id]||reading.security;
  const refs=operationExamples[id]?operationSources(id):{[title]:href,...exchangeSources[id]};
  const focus=id==='acs'&&acsSamples[v].environment!=null?'dsChannel':id==='mbssid'&&!v?'bssid':id==='mlo'&&v>=2?v===2?'ctrl':'eml':id==='bw320'&&v===2?'bitmap':defaultKey;
  const step=frame?.guide?[frame.guide[0],focus,frame.guide[1]]:exchangeNotes[id]?.[v];
  const field=step?step[1]:id==='bss'?['ssid','ssid','transaction','status','listen','aid','status'][v]:id==='rnr'&&(v===1||v>=4)?'header':defaultKey;
  const missing={csa:'该帧不含 CSA。示例在'+(v===4?'新信道 CH 44':'旧信道 CH 36')+' 采集，信道信息来自采集上下文，不能从相同的精简字节区分。',ftm:'本信标不含扩展能力，当前没有位值可读。',rnr:'本例信标没有携带邻居信息。'};
  const info=packetScope[id]||'只保留所选字段，省略其他 IE。';
  return `<p class="wire-note">独立合成样例 · ${info} ${frame?`${frame.bytes.length} B，按所示内容计算 FCS。`:''}</p>
    <div class="wire-flags" role="group" aria-label="${name}">${modes.map((m,i)=>`<button data-variant="${i}" aria-pressed="${i===v}">${m}</button>`).join('')}</div>
    ${step?`<div class="wire-outcome" role="status"><strong>${icon('info',17)}${step[0]}</strong><span>${step[2]}</span></div>`:''}
    ${frame?(frame.fields.some(f=>f.key===field)?'':`<p class="case-takeaway">${icon('info',19)}${missing[id]||'当前选项省略此字段。'}</p>`)+wireInspector(frame,state.field||field,state.selectedOctet,state.wirePart):''}
    ${caseSources({...refs,'Linux 6.12 · 帧类型与字段':wlanSource})}`;
}
function morePackets(id) {
  if(!packetExamples[id]) return '';
  return `<details class="case-panel extra-wire"><summary>报文解析 · ${packetExamples[id][0]}</summary><div class="packet-body">${packetDetails(id,{})}</div></details>`;
}
function handlePacket(root,el,keyboard) {
  const host=root.querySelector('.packet-body'),d=el.dataset,old=el.getBoundingClientRect().top;
  const view=captureWire(host);
  const state=root.packetState??={};
  let target;
  if (d.variant!==undefined) {
    state.variant=+d.variant;
    delete state.field;
    delete state.selectedOctet;
    delete state.wirePart;
    target='[data-variant][aria-pressed=true]';
  } else if (d.field||el.matches('[data-wire-select]')) {
    target=wireSelection(el,state);
  } else return;
  host.innerHTML=packetDetails(root.dataset.lesson,state);
  restoreWire(host,view,d.variant!==undefined);
  positionReader(host,target,old,keyboard);
}
