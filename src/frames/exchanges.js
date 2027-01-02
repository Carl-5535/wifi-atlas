// Synthetic exchanges. Keep the action codes, roles and branch outcomes together.
// No clock in these examples is a measurement from the reader's network.
const hostFields='https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h';
const dissector='https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c';
const targetAp=[2,0,0,0,0,3];
function exchangeHeader(fc,ap,down,seq) {
  const packet=wireFrame(),{add}=packet,g='MAC 头';
  const name={208:'Action',176:'Authentication',32:'Reassociation Request',48:'Reassociation Response'}[fc];
  const role=ap===targetAp?'AP B':'AP A';
  add(g,'fc','Frame Control',[fc,0],`B2–3 类型 0，B4–7 子类型 ${fc>>4} 为 ${name}。只展示明文教学片段，未展开保护封装。`);
  add(g,'duration','Duration/ID',[44,0],'单播示例另留 16 μs SIFS 和 28 μs ACK。这个数不含等待对端决定的时间。');
  add(g,'da','Address 1 · DA',down?exampleSta:ap,`当前接收方为${down?'终端':role}。`,byOrder);
  add(g,'sa','Address 2 · SA',down?ap:exampleSta,`当前发送方为${down?role:'终端'}。`,byOrder);
  add(g,'bssid','Address 3 · BSSID',ap,`本次交换属于 ${role}。最后一个字节为 ${ap[5]}。`,byOrder);
  add(g,'seq','Sequence Control',wireLE(seq*16,2),`高 12 位为序号 ${seq}，低 4 位分片号为 0。请求、响应的配对要看地址及帧体。`);
  return packet;
}
function actionFields(add,category,code,token,meaning) {
  const g='动作';
  add(g,'category','Category',[category],({3:'3 为 Block Ack。',4:'4 为 Public Action。',5:'5 为无线资源测量。',10:'10 为无线网络管理 WNM。',22:'22 为非保护 S1G 动作类别，此处用于个体 TWT 协商。'})[category],oneByte);
  add(g,'action','Action',[code],meaning,oneByte);
  if(token!==null) add(g,'token','Dialog Token',[token],`对话令牌 ${token}。在同一对设备和同类交换中核对请求、响应。`,oneByte);
}
function neighborElement(add,btm,backup=false) {
  const g='邻居报告';
  const channel=backup?48:44;
  add(g,'ie','Neighbor Report · ID / Length',[52,btm?16:13],`ID 52，固定内容 13 B${btm?'，另有 3 B 偏好子元素':''}。注意与缩减邻居报告 RNR 的 ID 201 区分。`,byOrder);
  add(g,'candidate','BSSID',backup?[2,0,0,0,0,4]:targetAp,backup?'候选 AP C，末尾 04。与前一项和外层地址分别核对。':'候选 AP B，和外层 BSSID 的 AP A 不同。记录这 6 B，再去核对重关联目标。',byOrder);
  add(g,'info','BSSID Information',[7,28,0,0],'B0–1 为 3，报告方认为可达。B2、B10、B11、B12 分别提示安全策略一致、同移动域、HT 和 VHT。其余位置零。终端仍须自行判断信号质量。');
  add(g,'opclass','Operating Class',[115],'全球工作类别 115，示例位于 5 GHz。',oneByte);
  add(g,'channel','Channel Number',[channel],`候选 AP 在 CH ${channel}，中心 5000 + 5 × ${channel} = ${5000+5*channel} MHz。先检查此信道可减少盲扫。`,oneByte);
  add(g,'phy','PHY Type',[9],'9 代表 VHT。本帧未给出当前数据速率。',oneByte);
  if(btm) add(g,'preference','Candidate Preference',[3,1,255],'子元素 ID 3，长 1 B，偏好值 255 为最高。本例仅给一个候选，终端可拒绝。',byOrder);
}
function roamFrame(v,twoCandidates=false) {
  const ft=v>=5,reassoc=v>=7,down=[1,2,6,8].includes(v);
  const {add,finish}=exchangeHeader(reassoc?(down?48:32):ft?176:208,ft?targetAp:exampleAp,down,11+v);
  if(v<2) {
    actionFields(add,5,4+v,17,v?'5 为邻居报告响应，按令牌找请求。':'4 请求邻居报告。示例不带可选 SSID。');
    if(v) neighborElement(add,false);
    if(v&&twoCandidates)neighborElement((g,key,...args)=>add(g,'2_'+key,...args),false,true);
  } else if(!ft) {
    const req=v===2,accept=v===3,g='切换建议';
    actionFields(add,10,req?7:8,23,req?'7 为 BSS Transition Management Request。':'8 为 BSS Transition Management Response。');
    if(req) {
      add(g,'mode','Request Mode',[1],'B0 为 1，附候选列表。B1–4 均为 0，没有缩略列表、即将解除关联、BSS 终止或 ESS 离开通知。其余位为 0。',oneByte);
      add(g,'timer','Disassociation Timer',[0,0],'单位为信标间隔。这里为 0，未给强制解除关联倒计时。');
      add(g,'valid','Validity Interval',[5],'列表有效期为 5 个信标间隔。若每隔 100 TU 发一次，预算为 5 × 100 × 1.024 = 512 ms。',oneByte);
      neighborElement(add,true);
    } else {
      add(g,'status','Status Code',[accept?0:7],accept?'0 表示接受建议，应继续读目标地址。':'7 表示没有合适的候选。本例省去目标地址。',oneByte);
      add(g,'delay','BSS Termination Delay',[0],'单位为分钟。这里未请求延缓终止，填 0。',oneByte);
      if(accept) add(g,'target','Target BSSID',targetAp,'终端选择 AP B。要确认是否成功接入还要看 AP B 的重关联响应。',byOrder);
    }
  } else {
    const g=reassoc?'重关联':'FT 认证';
    if(!reassoc) {
      add(g,'algorithm','Authentication Algorithm',[2,0],'算法 2 表示 Fast BSS Transition。本例走空口，终端直接联系 AP B。');
      add(g,'transaction','Transaction Sequence',[down?2:1,0],down?'序号 2，AP B 对本次 FT 认证作答。':'序号 1，终端发起认证。');
      add(g,'status','Status Code',[0,0],down?'0 表示本次认证成功，下一步重关联。':'请求填零，不能用它判断认证结果。');
    } else {
      add(g,'cap','Capability Information',[17,0],'B0 ESS 与 B4 Privacy 置位。此处未展开其他能力。');
      if(!down) {
        add(g,'listen','Listen Interval',[3,0],'本例终端以 3 个信标间隔为监听间隔。');
        add(g,'current','Current AP Address',exampleAp,'终端在请求体中标明原 AP A。MAC 头的接收方则是 AP B。',byOrder);
        add(g,'ssid','SSID',[0,6,83,116,117,100,105,111],'ID 0，长 6 B，名称 Studio。',byOrder);
      } else {
        add(g,'status','Status Code',[0,0],'状态 0 来自 AP B，表示允许重关联。仍需确认终端收妥并恢复数据。');
        add(g,'aid','Association ID',[5,192],'高两位置 1，低 14 位为新 AID 5。原 AP 的 AID 不沿用。');
      }
    }
    add('移动域','md','Mobility Domain · ID / Length',[54,3],'ID 54，内容共 3 B。省略 RSN、FT 等元素，本例无法验证完整 FT 交换。',byOrder);
    add('移动域','mdid','Mobility Domain Identifier',[18,52],'同一移动域的示例标识 12 34，需比较两个 AP 的通告。只看同名 SSID 无法推出相同移动域。',byOrder);
    add('移动域','policy','FT Capability and Policy',[0],'B0 未通告经分布系统的 FT，B1 未启用资源请求。本例演示空口 FT。',oneByte);
  }
  return finish(true);
}
function agreementFrame(v) {
  const bar=v===7,reply=v!==4;
  if(bar) {
    const {add,finish}=wireFrame();
    add('控制头','fc','Frame Control',[132,0],'类型 1、子类型 8，单 TID Block Ack Request。');
    add('控制头','duration','Duration/ID',[48,0],'预留 16 μs SIFS 和示例 32 μs 压缩 BA。');
    add('控制头','ra','Receiver Address',exampleAp,'终端向 AP 询问接收结果。',byOrder);
    add('控制头','ta','Transmitter Address',exampleSta,'这里的 TA 应和 BA 的 RA 一致。',byOrder);
    add('BAR','bar','BAR Control',[4,0],'B0 为 0，B1–4 取 2 表示压缩格式。B12–15 为 TID 0，和协商及响应一致。');
    add('BAR','ssn','Starting Sequence Control',wireLE(100<<4,2),'低四位为 0，高 12 位为起点 100。请求本身不携带接收位图。');
    return finish(true);
  }
  const {add,finish}=exchangeHeader(208,exampleAp,reply,33+v);
  actionFields(add,3,+reply,9,reply?'1 为 ADDBA Response。先查令牌和状态。':'0 为 ADDBA Request。发送方提议为指定 TID 建立块确认会话。');
  if(reply) add('协商','status','Status Code',[v===6?37:0,0],v===6?'37 为拒绝请求，后面的参数不能视作协商成功。':'0 表示接收方同意，继续读参数集。');
  add('协商','parameters','Block Ack Parameter Set',[2,16],'B0 为 0，不包含 A-MSDU。B1 为 1，立即块确认。B2–5 的 TID 为 0，B6–15 为 64，表示缓冲规模。它不等于本次已发的 8 份。');
  add('协商','timeout','Block Ack Timeout',[0,0],'会话闲置超时以 TU 计。这里为 0，未启用这个计时器。发送方等待某一次 BA 的响应超时另算。');
  if(!reply) add('协商','ssn','Starting Sequence Control',wireLE(100<<4,2),'0x0640 右移 4 位，得首个序号 100。接收方用它初始化窗口。');
  return finish(true);
}
function sleepFrame(v) {
  const {add,finish}=exchangeHeader(208,exampleAp,v!==0,72+v);
  const code=[1,4,7][v],g='个体 TWT';
  actionFields(add,22,6,12,'6 为 TWT Setup。这里采用非保护动作格式，不与受保护类别的动作号混用。');
  add(g,'ie','TWT · ID / Length',[216,15],'ID 216，长度 15 B，含控制字节及一个 14 B 个体参数集。',byOrder);
  add(g,'control','Control',[0],'B2–3 为 0，个体协商。B5 为 0，最短唤醒时长按 256 μs 计。其他位为 0。',oneByte);
  add(g,'request','Request Type',wireLE((10<<10)|0x60|(code<<1)|Number(!v),2),`B0 = ${Number(!v)}。B1–3 取 ${code}（${['Suggest','Accept','Reject'][v]}）。B4 非触发，B5 隐式周期，B6 无需预先通告醒来，B7–9 流号 0，B10–14 指数 10，B15 为 0。`);
  add(g,'target','Target Wake Time',wireLE(1024000,8),'本例目标为 AP 的 TSF 1 024 000 μs。按同一时基定位。只有接受后才按约定唤醒。');
  add(g,'min','Nominal Minimum Wake Duration',[8],'最短唤醒时长为 8 × 256 = 2048 μs。不能用这个值表示两次唤醒之间的间隔。',oneByte);
  add(g,'mantissa','Wake Interval Mantissa',[100,0],'尾数 100，乘以 2 的 10 次方，得到间隔 102400 μs。与上面的目标时刻、最短时长分别计算。');
  add(g,'channel','TWT Channel',[0],'本例不另行指定信道。这里的 0 不表示在 CH 0 传输。',oneByte);
  return finish(true);
}
function timingFrame(v) {
  if(v===6) {
    const {add,finish}=wireFrame();
    add('控制头','fc','Frame Control',[212,0],'类型 1、子类型 13，普通 ACK。');
    add('控制头','duration','Duration/ID',[0,0],'应答结束，不另预约时间。');
    add('控制头','ra','Receiver Address',exampleAp,'应答发往先前送出 FTM 的 AP。ACK 中没有时间戳字段。',byOrder);
    return finish(true);
  }
  const request=v===4,follow=v===7;
  const {add,finish}=exchangeHeader(208,exampleAp,!request,85+v);
  actionFields(add,4,request?32:33,null,request?'32 为 FTM Request。':'33 为 FTM。先核对两枚令牌，再读时间戳。');
  if(request) {
    add('测距请求','trigger','Trigger',[1],'1 请求开始或继续发送 FTM，0 请求停止。此处未展开测距参数元素。',oneByte);
  } else {
    add('测距','token','Dialog Token',[follow?0:7],follow?'本轮用 0 结束，仍可报告上一次测量。':'将本次测量记作 7，在后续 FTM 中查找对应的跟随令牌。',oneByte);
    add('测距','follow','Follow Up Dialog Token',[follow?7:0],follow?'7 指向上一次 FTM。以下 TOD、TOA 属于那次交换。':'0 表示没有要回报的上一轮，后面的零占位不能用于计算距离。',oneByte);
    for(const [key,name,value,label] of [['tod','Time of Departure',10000000,'FTM 发出 t₁'],['toa','Time of Arrival',10400400,'ACK 到达 t₄']]) {
      add('时间戳',key,name,wireLE(follow?value:0,6),follow?`应答端记录的 ${label}。计数 ${value} × 0.1 ns = ${value/10} ns。两端时钟原点可以不同。`:'6 B 占位。当前 Follow Up Dialog Token 为 0，不使用此值。');
    }
    for(const key of ['TOD','TOA']) add('误差',key+'Error',key+' Error',[0,0],'保留 2 B 误差字段。本例填零、未模拟时钟和测量误差，不能据此断言距离无误差。');
  }
  return finish(true);
}

// 5 GHz HE TB examples only: GI 1.6 µs, 2× HE-LTF, no PE or midambles.
// Keep symbol time in tenths of a microsecond until after rounding.
const tbExample={legacy:20,legacySymbol:4,lengthOffset:5,symbolTenths:144,ltf:8,budget:768};
function heTbTime(ltfCount,{symbols,length}){
  const {legacy,legacySymbol,lengthOffset,symbolTenths,ltf}=tbExample;
  const preamble=legacy+4+8+8+ltfCount*ltf; // RL-SIG, HE-SIG-A, HE-STF, HE-LTF
  const duration=n=>preamble+n*symbolTenths/10;
  if(length==null)length=3*Math.ceil((duration(symbols)-legacy)/legacySymbol)-lengthOffset;
  const bound=legacy+legacySymbol*Math.ceil((length+lengthOffset)/3);
  if(symbols==null)symbols=Math.floor((bound-preamble)*10/symbolTenths);
  return {length,bound,preamble,symbolTime:symbolTenths/10,symbols,duration:duration(symbols)};
}
// IEEE 802.11ax-2021 Table 9-29i, not the HE-SIG-B layout in Table 27-26.
function triggerFrame(v,bsrp=false) {
  const {add,finish}=wireFrame(),shared=v===1,swap=v===2;
  const g='控制头',h='公共信息';
  add(g,'fc','Frame Control',[36,0],'类型 1、子类型 2，帧类型为 Trigger。具体用途还要看 Common Info 的最低四位。');
  add(g,'duration','Duration/ID',wireLE(tbExample.budget,2),'示例预留 '+tbExample.budget+' μs，包含后续交换的预算。此处不模拟完整 TXOP。');
  add(g,'ra','Receiver Address',broadcastAddr,'广播接收地址。是否有资格发送还需检查用户信息中的 AID12。',byOrder);
  add(g,'ta','Transmitter Address',exampleAp,'AP 在下行发出 Trigger，被选中的终端随后在上行发 HE TB。',byOrder);
  const {symbols,length,duration:txTime}=heTbTime(shared?2:1,{symbols:bsrp?5:40});
  add(h,'length','Common Info · B0–15',wireLE(length*16+(bsrp?4:0),2),
    (bsrp?'B0–3 为 4，BSRP 询问队列。':'B0–3 为 0，Basic Trigger。')+`B4–15 为 UL Length ${length}，供响应方填写 L-SIG 长度。按 5 GHz、无分组扩展和 ${symbols} 个数据符号构造，响应时长 ${txTime} μs。`);
  add(h,'uplink','Common Info · B16–31',[shared?146:18,128],`B16 无后续触发指示，B17 要求侦听，B18–19 为 0（20 MHz），B20–21 为 1（2× LTF、GI 1.6 μs）。B22 为 0，B23–25 取 ${+shared}。B26–27 清零。B28–33 的功率值跨到下一段。`,undefined,16);
  add(h,'power','Common Info · B32–47',[2,0],'连同上段最高四位，B28–33 取 40，AP 发射功率编码为 40 − 20 = 20 dBm。B34–35 填充因子编码和 B36 扩展消歧位清零。',undefined,32);
  add(h,'reserved','Common Info · B48–63',[192,127],'B37–52 的空间复用字段均取 0，B53 Doppler 为 0，B54–62 的 HE-SIG-A2 保留字段全置 1，B63 为 0。',undefined,48);
  if(v===3){
    // IEEE 802.11be-2024 Fig. 9-90h (HE variant): More TF = 0 reserves B31.
    add('随机接入','raUser','User Info',wireLE(53*2**13+2**21+2**26+50*2**32,5),
      'B0～11 的 AID12 为 0，供已关联终端随机接入。B13～19 从 53 开始，B26～30 编码 1 表示连续两块，即 53 和 54。公共信息的 More TF 为 0，B31 保留，本例填 0。');
    add('随机接入','basicA','Basic Trigger Dependent User Info',[0],'Basic 触发的附加用户信息，本例全零。',oneByte);
    return finish(true);
  }
  for (let i=0;i<2;i++) {
    const user=i?'B':'A',group='用户 '+user,aid=i+3,ru=shared?61:53+(swap?1-i:i),start=shared?i:0;
    // Five little-endian octets, avoiding the 32-bit truncation of JS shifts.
    const value=aid+ru*2**13+2**21+start*2**26+50*2**32;
    add(group,'user'+user,'User Info · '+user,wireLE(value,5),`B0–11 的 AID12 为 ${aid}。B12 区域位为 0，B13–19 的编号 ${ru} 对应 ${shared?242:106}-tone RU。B20 为 0（BCC），B21–24 为 MCS 1，B25 不用 DCM。B26–28 编码为 ${start}，表示从第 ${start+1} 条空间流开始，B29–31 编码 0 代表一流。B32–38 为 50，目标接收功率 −60 dBm，B39 为 0。`);
    if(!bsrp)add(group,'basic'+user,'Basic Trigger Dependent User Info',[0],'Basic 另有这 1 B。B0–1 MPDU 间距因子、B2–4 TID 聚合限制、B5 保留位和 B6–7 首选访问类别都取 0。计算下一个用户的偏移时要算上它。',oneByte);
  }
  return finish(true);
}
const triggerGuide=[
  ['分频调度','userA','终端 A 和 B 分到不同的 106-tone 资源单元。展开 User Info，按关联标识对照 RU 53 和 54。'],
  ['空间复用','userB','两人使用相同的 242-tone RU 61。起始空间流编码分别为 0 和 1，对应第 1 和第 2 条流。AP 需要能分离两条流，是否收到要看 HE TB 解码和后续确认。'],
  ['调换 RU','userB','AID 保持 3、4，RU 编号换为 54、53。帧中的先后顺序不能代替资源编号，漏收触发的终端也不会按旧分配发送。']
];
const nsWifi='https://github.com/nsnam/ns-3-dev-git/blob/4059af204636298c061df368e241941fa3ff97bf/src/wifi/model/';
const triggerSources={
  'IEEE 802.11ax-2021 · 表 9-29i 与表 27-26':'https://ieeexplore.ieee.org/document/9442429',
  'IEEE 802.11be-2024 · HE 用户表 9-46j、图 9-90h':'https://ieeexplore.ieee.org/document/11090080',
  'ns-3.45 · Trigger 逐用户编码':nsWifi+'ctrl-headers.cc#L1419-L1475',
  'Wireshark 4.6 · 公共字段':dissector+'#L55699-L55778','GI 与 LTF 取值':dissector+'#L38030-L38036',
  '逐用户位号':dissector+'#L55875-L55928','Basic 附加字节':dissector+'#L55822-L55836','20 MHz 解码显示':dissector+'#L9235-L9256'
};
// Each entry binds a direction and a consequence to the field that supports it.
const exchangeNotes={
  ofdma:triggerGuide,mu:triggerGuide,
  roam:[
    ['终端 → AP A','token','令牌 17 标记一次邻居查询。若未收到响应，终端仍可自己扫描。'],
    ['AP A → 终端','channel','令牌 17 与请求匹配。先去 CH 44 寻找地址末尾为 03 的 AP B，尚未发生切换。'],
    ['AP A → 终端','mode','另一次对话使用令牌 23。AP A 推荐 AP B，给出 5 个信标间隔的候选有效期。'],
    ['终端 → AP A','target','终端接受并选定 AP B。接着看发往 AP B 的 FT 认证请求。'],
    ['终端 → AP A','status','另一种结果。状态 7 且没有目标地址，这次建议到此结束。后面的 FT 示例沿接受分支继续。'],
    ['终端 → AP B','algorithm','假设已具备 FT 条件。对比地址 1 与刚才接受的目标，再检查算法 2 和移动域。'],
    ['AP B → 终端','status','认证事务 2 返回成功。若超时，终端可能重试或改走普通接入。还需完成重关联。'],
    ['终端 → AP B','current','头部发往 AP B，帧体仍记录原 AP A。不能把两个地址当成同一个 BSS。'],
    ['AP B → 终端','status','新 AP 返回成功和 AID 5。要确定断音持续多久，还需对齐旧链路末包与新链路首个有效数据包。']
  ],
  blockack:[
    ['AP → 终端','bitmap','本轮发出的 100～107 全部得到确认，无需重发。'],
    ['AP → 终端','bitmap','已发送的 8 份数据中，只有 C（序号 102）未获确认。终端只需补发这一份。'],
    ['AP → 终端','ssn','独立窗口从序号 4092 开始，排在 4095 后面的第五份数据使用序号 0。'],
    ['终端等待超时',null,'发送端没有可解读的 BA 字节。检查数据或确认帧是否丢失，再对照接收侧记录。不能把未收帧解释成全零位图。'],
    ['终端 → AP','parameters','令牌 9，TID 0，请求窗口 64，起始序号 100。先等对端接受。'],
    ['AP → 终端','status','状态 0，按回应参数建立会话。随后发送序号 100～107 的数据，可用 BAR 询问接收情况。'],
    ['AP → 终端','status','另一种结果。状态 37，不能沿用这次请求的窗口。可退回逐帧确认。'],
    ['终端 → AP','ssn','沿接受分支，发出八份数据后主动请求从 100 开始报告。选「缺少 C」核对回包。并非每次块确认前都需要独立 BAR。']
  ],
  twt:[
    ['终端 → AP','request','终端建议从 TSF 1 024 000 μs 起每 102400 μs 醒来。请求本身不能证明双方达成约定。'],
    ['AP → 终端','mantissa','令牌 12，命令 Accept。后两次目标为 1 126 400 和 1 228 800 μs。最短唤醒 2048 μs，占周期 2%，实际耗电还取决于收发和等待。'],
    ['AP → 终端','request','同一提议也可能收到 Reject。即使仍能读到尾数，也没有建立这份约定。响应超时同样不能认定为成功。']
  ],
  ftm:{
    4:['终端 → AP','trigger','终端请求开始。仅有信标中的能力位无法说明已经测距。'],
    5:['AP → 终端','token','AP 给本次 FTM 编号 7。记录发出时刻 t₁，终端在本地记下接收时刻 t₂。'],
    6:['终端 → AP','ra','假设终端本地记录 t₂ = 300000 ns、t₃ = 340000 ns，周转 40000 ns。AP 收到 ACK 时记下 t₄。'],
    7:['AP → 终端','follow','跟随令牌 7 匹配前一帧。AP 侧经过 1040040 − 1000000 = 40040 ns。扣除终端本地的 40000 ns，距离估值为 40 × 0.30 ÷ 2 = 6 m。缺少本地记录不能复算。']
  }
};
const exchangeSources={
  rnr:{'Wireshark 4.6.0 · RNR 的 20 MHz PSD 字段':dissector+'#L49815-L49817','PSD 特殊值 127':dissector+'#L19232-L19245'},
  ofdma:triggerSources,mu:triggerSources,
  roam:{'邻居报告 · 类型和位号':hostFields+'#2323','BTM · 请求与响应':hostFields+'#1898','BTM · 状态码':hostFields+'#1931','FT · 认证算法':hostFields+'#95'},
  blockack:{'ADDBA · 字段':wlanSource+'#L1433-L1448','参数掩码':wlanSource+'#L1948-L1953','BAR · 图号见实现注释':wlanSource+'#L1732-L1757'},
  twt:{'Wireshark 4.6 · S1G 动作':dissector+'#L3385-L3429','时长单位 · 实现说明':'https://github.com/espressif/esp-idf/blob/v5.5/components/esp_wifi/include/esp_wifi_he_types.h'},
  ftm:{'Wireshark 4.6 · 动作码':dissector+'#L1397-L1398','令牌与时间戳':dissector+'#L12785-L12799','时间分辨率 · IEEE 工作组材料':'https://grouper.ieee.org/groups/802/1/files/public/docs2015/as-kbstanton-caldana-ftm-addition-to-1as-guiding-principles-and-proposal-0315-v10.pdf#page=6'}
};
