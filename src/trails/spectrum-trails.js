// The same AP sends these frames. The selected sequence numbers allow gaps
// for messages that are not part of the station's receive log.
function switchBeacon(id,tu,seq,changes={}){
  return amendTrail(managementSample(id,0),{
    sequence:[wireLE(seq*16,2),'本例 AP 的管理帧序号 '+seq+'，分片号 0。序号不用于推算时间。'],
    tsf:[wireLE(tu*1024,8),'同一 AP 的 TSF，'+tu+' TU × 1024 = '+tu*1024+' μs。示例忽略信标发送延迟。'],
    ...changes});
}
function channelNotice(action,wide,count) {
  const p=action?exchangeHeader(208,exampleAp,true,39):trailCopy(switchBeacon('csa',100,37));
  if(action){
    p.add('动作','category','Category',[0],'类别 0 为频谱管理。',oneByte);
    p.add('动作','action','Action',[4],'动作 4 表示 Channel Switch Announcement。',oneByte);
  }
  p.add('切换通知','csa','CSA · ID / Length',[37,3],'ID 37，帧体中的公告元素。',byOrder);
  p.add('切换通知','mode','Channel Switch Mode',[1],'收到模式 1 时先停止原信道的主动发送，等待切换。',oneByte);
  p.add('切换通知','next','New Channel Number',[44],'主信道改成 44，即 5220 MHz。仅凭本字节不能确定新带宽。',oneByte);
  p.add('切换通知','count','Count',[count],count===1?'下一次 TBTT 前切换。':'以目标信标发送时刻为基准，不是还要收到的公告份数。',oneByte);
  if(!action&&!wide)p.add('工作类别','ecsa','Extended CSA',[60,4,1,115,44,count],'ID 60 长 4 B。依次为模式 1、新工作类别 115、CH 44 及同一个倒计时。本例切换至 20 MHz。',byOrder);
  if(!action&&wide) {
    p.add('工作带宽','wrapper','Channel Switch Wrapper',[196,5],'ID 196，内部的带宽切换元素连同头部共 5 B。',byOrder);
    p.add('工作带宽','width','Wide Bandwidth Channel Switch',[194,3,1,42,0],'ID 194，宽度码 1、中心段 0 为 CH 42、段 1 为 0。目标为 80 MHz，CH 44 是主 20 MHz。',byOrder);
  }
  return p.finish(true);
}
function switchedBeacon(wide) {
  return switchBeacon(wide?'wide':'band5',300,41,{primary:[[44],'切换后的主信道 CH 44，5220 MHz。'],
    offset:[wide?[5]:[0],wide?'B0～1 为 1，辅助信道 CH 48 在上方，B2 为 1。':'当前只通告 20 MHz。']});
}
function dfsTrail(condition) {
  const s=trailStep,early=condition===1,clear=condition===2;
  const steps=[s('启用前','AP · 频谱记录','CH 52 · CAC','本例尚无可复用的检查结果。路由器先在 52 号静默检查，期间不在这条信道上发信标。')];
  if(early){
    steps.push(s('检查未通过','AP · 检测记录','发现雷达','检查期间检测到雷达，停止启用这个频块。没有在这里接入的手机需要迁移。',null,'',true),
      s('重新选频','AP · 可用列表','避开 CH 52','按当地规定记录禁用期，选择其他频率，并按新频块要求重新检查。'));
  }else{
    steps.push(s('开始工作','AP · 运行记录','CAC 通过','路由器开始在 CH 52 提供服务，继续监测雷达。本例已有手机接入。'));
    if(clear)steps.push(s('持续监测','AP · 监测记录','未发现雷达','本次观察期间没有检测到雷达，继续工作并监测。'));
    else steps.push(
      s('检测雷达','AP · 检测记录','工作中发现','按当地要求停止使用受影响的频率并记录禁用期。本例 AP 选择可用的 CH 44，允许在离开前发出切换通知。'),
      s('通知手机','旧信道 · Beacon','CH 44 · Count 2','手机从 CSA 读到新信道和切换时间。倒计时以目标信标时刻为准，雷达事件的依据另见检测记录。',channelNotice(false,false,2),'next'),
      s('验证结果','新信道 · Beacon','CH 44 · 20 MHz','手机在 44 号核对接入点的 BSSID 与主信道。若没跟上，可重新扫描。',switchedBeacon(false),'primary'));
  }
  const outcome=early?'另选信道':clear?'留在 CH 52':'迁到 CH 44';
  return {conditions:['工作中发现','检查时发现','未发现雷达'],steps,
    scope:'5 GHz · CH 52，从启用前的静默检查（CAC）开始。检查和检测事件来自运行记录。',
    figure:trailReadings([['启用前检查',early?'未通过':'通过'],['工作中监测',early?'未启用':clear?'未发现':'发现雷达'],['结果',outcome]]),
    result:early?'检查没通过，原信道没有正常工作信标，也没有切换公告。':clear?'通过检查后仍须监测。此例未触发换台。':'从检测记录查到避让原因，从 <a href="#features/csa">切换公告</a>读到新信道，从新信标确认手机跟上了。'};
}
function switchTrail(mode,condition=0) {
  const common={modes:['CSA 与 ECSA','DFS 迁移','补充 · 同频段换带宽','跨频段选择'],condition,
    limit:'省略监管域的具体时间限制、保护封装及其他可选元素。CAC 与禁用期取决于地区和频段，公告倒计时不能代替监管记录。',
    refs:{'Linux 6.12 · CSA / ECSA':wlanSource+'#L925-L955','频谱管理动作':wlanSource+'#L3793-L3827','宽带切换与 Wrapper 编号':wlanSource+'#L3726-L3728','带宽子元素解析':'https://android.googlesource.com/kernel/common.git/+/4e8fc4f7208b032674ef8a4977b96484c328515c/net/mac80211/parse.c','DFS 状态':'https://wireless.docs.kernel.org/en/latest/en/developers/dfs.html'}};
  if(mode===3){
    const busy=condition===1,only=condition===2;
    const target=busy||only?'2.4 GHz':'5 GHz';
    const steps=[
      trailStep('发现同名','2.4 GHz · CH 6','地址末尾 01','手机先发现一个候选。示例观察 100 ms，其中有 70 ms 正忙。',managementSample('dual',0),'bssid'),
      only?trailStep('检查能力','手机','只支持 2.4 GHz','无法使用 5 GHz，保留现有候选。'):
        trailStep('再听一段','5 GHz · CH 36','地址末尾 03','两个频段分别广播。这个候选与前一个网名相同，但有自己的地址。',managementSample('dual',1),'bssid'),
      trailStep('比较忙时','本地测量',only?'只有一个候选':busy?'70% / 90%':'70% / 20%','固定相同观察时长。'+(only?'手机只能使用 2.4 GHz，跳过另一频段的测量。':busy?'5 GHz 也可能更忙，继续选 2.4 GHz。':'5 GHz 忙的时间更少，改选地址末尾 03。')),
      trailStep('核对接入','关联响应',target,'用响应的 BSSID 和实际收帧信道核对最终连接。',only||busy?joinSample(5):amendTrail(joinSample(5),{sa:[targetAp],bssid:[targetAp]}),'bssid')];
    return {...common,refs:{'Linux 6.12 · 管理帧和关联响应':wlanSource+'#L1342-L1384'},conditions:['5 GHz 较空','5 GHz 更忙','手机不支持'],scope:'两个同名候选，信号均够用。手机按忙时占比选一个，时间来自本地观测。',steps,ledger:true,figure:'扫描 → 比较 → 核对关联',result:'本例连接 '+target+'。跨频段选择要看终端能力和现场忙闲。',limit:'示例省略认证交换。另一个模式展示 5 GHz 同频段内换台并改带宽，详见 <a href="#features/csa">CSA</a>。'};
  }
  if(mode===1)return {...common,...dfsTrail(condition)};
  const wide=mode===2,lost=condition===1,none=!wide&&condition===2,blocked=condition===(wide?2:3),s=trailStep;
  const steps=[s('原信道','AP → 全部','CH 36 · 20 MHz','记下 BSSID。原信标的时间戳为 0 μs，序号 36。信标间隔 100 TU，合 102.4 ms。',switchBeacon('band5',0,36),'primary')];
  if(none)steps.push(
    s('漏收信标','手机接收记录','没有目标信道','路由器已在 36 号广播公告，手机没有收到这份信标。没有可读的倒计时。',null,'',true),
    s('漏收单播','手机接收记录','仍无切换时间','手机也漏掉单独发给它的提醒。与只漏最后一帧相比，它从未记下这次切换安排。',null,'',true),
    s('重新扫描','手机 · 旧信道','暂时失联','手机还在 36 号等，路由器已经换到 44 号。手机需要重新寻找网络，重连结果未知。',null,'',true));
  else {
    steps.push(s('宣布切换','旧信道 · Beacon',wide?'80 MHz · 中心 42':'CH 44 · Count 2',
      '同一 AP 在 100 TU（102400 μs）发出序号 37 的信标。Count 2 指向第二个后续 TBTT，即 300 TU。'+(wide?'CSA 给主信道，Wrapper 内的带宽元素补充中心与宽度。':'手机记下目标 CH 44。Mode 1 要求暂停发送。扩展公告 ECSA 还给出工作类别 115，信道和倒计时与 CSA 一致。'),channelNotice(false,wide,2),wide?'width':'ecsa'));
    if(lost)steps.push(s('漏收单播','手机接收记录','已收到早期信标','漏掉了最后一次提醒，仍可按先前的 Count 2 和预定信标时刻（TBTT）换台。倒计时不靠收到两份公告来推进。',null,'',true));
    else steps.push(s('单播公告','AP → 终端','Count 1','接收日志把这帧 Action 放在 200 TU 之后、300 TU 之前。Count 1 表示路由器会在下一次预定信标时刻前切换。Action 本身没有信标时间戳。',channelNotice(true,wide,1),'count'));
    if(blocked)steps.push(s('不能跟随','终端扫描表','目标不在可用表','手机无法使用目标信道，停止原链路的发送，回到允许的候选列表重新发现。',null,'',true));
    else steps.push(s('验证结果','新信道 · Beacon',wide?'CH 44 · 80 MHz':'CH 44 · 20 MHz','序号 41 的信标时间戳为 307200 μs（300 TU）。核对同一 BSSID 和新信道，只能确定此时已换台。记录省去中间帧，序号差不能当作漏收信标数。',switchedBeacon(wide),wide?'seg0':'primary'));
  }
  return {...common,conditions:wide?['完整收到','漏收单播','终端不支持目标']:['都收到','只收信标','全部漏收','不支持目标'],steps,
    scope:'5 GHz · 100 TU 信标周期。按同一接入点的时钟选取收发记录，假设信标准时发出。倒计时按预定信标时刻（TBTT）推进。',
    figure:trailStrips([['路由器',[['CH 36'],['公告 44'],['CH 44']]],['手机',[['已连接'],[none?'没收到':'暂停发送'],[none?'仍在 36':blocked?'重新扫描':'收到信标',1,none||blocked?'no':'yes']]]]),
    result:none?'手机两次都没听到，无法按时跟随。':blocked?'目标不可用，收到公告也无法维持这次连接。':lost?'早期信标已给出目标和时间，手机仍然跟到了 44 号。':wide?'整块中心为 5000 + 5 × 42 = 5210 MHz，和主信道相差 10 MHz。':'已在新信道收到同一接入点的信标。CH 44 的中心频率为 5000 + 5 × 44 = 5220 MHz。'};
}
function profileBeacon(index,exclude) {
  const base=managementSample('mbssid',0);
  const p=trailCopy(amendTrail(base,{tsf:[wireLE((index-1)*102400,8),'本例两次通告相隔 100 TU。'],sequence:[[index*16,0],'先按序号和时间戳对齐两个通告。']}));
  const g='轮播配置',name=index===1?'Guest':'IoT',len=11+name.length+(exclude?6:0);
  p.add('外层','load','BSS Load',[11,5,5,0,51,0,0],'外层的示例负载元素，信道利用率 51 / 255 = 20%。对照子配置是否明确排除此元素。',byOrder);
  p.add(g,'multi','Multiple BSSID',[71,3+len,2],'ID 71，Max BSSID Indicator 为 2，保留低两位用于生成地址。',byOrder);
  p.add(g,'profile','Nontransmitted Profile',[0,len],'配置子元素的长度只计内部元素。',byOrder);
  p.add(g,'capability','Nontransmitted BSSID Capability',[83,2,1,0],'配置单独声明 ESS 能力。',byOrder);
  p.add(g,'ssid','SSID',[0,name.length,...Array.from(name,c=>c.charCodeAt(0))],name+' 覆盖外层的 Studio。',byOrder);
  p.add(g,'index','Multiple BSSID-Index',[85,3,index,2,2-index],`索引 ${index}。按低两位 (1 + ${index}) mod 4，末字节为 0${index+1}。后两字节是 DTIM 周期和倒计时。`,byOrder);
  if(exclude)p.add(g,'exclude','Non-Inheritance',[255,4,56,1,11,0],'扩展 ID 56。普通列表长 1，仅排除 ID 11。扩展列表长 0。缺少该负载字段不等于利用率为零。',byOrder);
  p.add('轮播周期','period','Multiple BSSID Configuration',[255,3,55,3,2],'扩展 ID 55。共 3 个 BSSID，配置轮播周期为 2 个信标间隔。',byOrder);
  return p.finish(true);
}
function identityTrail(mode,condition=0) {
  const s=trailStep,miss=condition===2,alt=condition===1;
  const a=managementSample('dual',0),b=managementSample('dual',1);
  const steps=mode?[
    s('第一周期','发送地址 01','Studio + Guest','先读外层名称，再看索引 1。只看这一帧还少一份配置。',profileBeacon(1,false),'period'),
    miss?s('第二周期','终端记录','漏收','下一次通告缺失。保留已知两项，继续监听，不推测第三项的名称。',null,'',true):
      s('第二周期','发送地址 01','Studio + IoT','换成索引 2，外层地址仍为 01。比较覆盖的名称与未覆盖的负载字段。',profileBeacon(2,alt),alt?'exclude':'index'),
    s('合并结果','终端缓存',miss?'已知 2 个':'已知 3 个',miss?'总数说明还缺配置，不能由此还原未知的 SSID。':alt?'IoT 明确排除负载字段。Guest 仍可在本例继承外层的 BSS Load。':'两个配置分别覆盖名称，示例中都继承外层的负载元素。')
  ]:[
    s('候选 A','2.4 GHz · CH 6','−57 dBm','记录 BSSID 末尾 01。接收功率取自终端日志，不在 SSID 中。',a,'bssid'),
    s('候选 B','5 GHz · CH 36','−64 dBm','名称相同，地址末尾 03。两条记录按 BSSID 分开。',b,'bssid'),
    s('本地选择','终端策略',alt?'选 A':'选 B',alt?'本例只按接收功率排序，−57 强于 −64。':'本例优先 5 GHz，条件是接收功率不低于 −67 dBm。两种选择都依赖本地策略。'),
    miss?s('关联结果','终端等待','无响应','只留下扫描记录，无法确认哪一个网络真正接纳了终端。',null,'',true):
      s('关联结果','AP → 终端',alt?'BSSID 01':'BSSID 03','用响应的发送地址、BSSID 和状态核对选择。不能由名称推断接入频段。',alt?joinSample(5):amendTrail(joinSample(5),{sa:[targetAp],bssid:[targetAp]}),'bssid')
  ];
  return {modes:['双频同名','EMA 轮播'],conditions:mode?['继承负载','排除负载','漏收一次']:['优先 5 GHz','优先信号强','关联超时'],condition,steps,
    scope:'对照扫描缓存和配置来源。地址只列末字节。',
    figure:trailReadings(mode?[['发送地址','01'],['轮播周期','2 × 100 TU'],['已还原',miss?'2 / 3':'3 / 3']]:[['同名候选','2 个'],['目标地址',alt?'01':'03'],['关联结果',miss?'未知':'已接纳']]),
    result:mode?'地址 01 来自帧头。02、03 由配置索引计算，缺帧时保留未知项。':'SSID 用于筛选候选，关联响应和接收频道用于核实连接。',
    limit:'双频选择阈值为教学假设。EMA 只取两个周期和一个可继承字段，省略完整的信标、分片和安全能力。',
    refs:{'配置合并与排除列表':linuxTree+'net/wireless/scan.c#L176-L228','配置扩展编号':wlanSource+'#L3778-L3779','EMA 周期':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/master/hostapd/hostapd.conf',...operationSources('mbssid')}};
}
function widthTrail(mode,condition=0) {
  const s=trailStep,eht=mode===2,mru=mode===3;
  if(mru) {
    // Index 47 has three user positions. Split the MRU only when drawing its components.
    const resources=[[106,26],[52],[52]],dataTones={106:102,26:24,52:48};
    const users={3:'A',4:'B',5:'C'},order=condition===3?[4,3,5]:[3,4,5];
    const selected=condition===1||condition===2?'B':'A',failed=condition===2,bits=1200;
    const slots=resources.map((ru,i)=>{
      const n=ru.reduce((sum,t)=>sum+dataTones[t],0);
      return {ru,user:users[order[i]],n,count:Math.ceil(bits/n)};
    });
    const tones=resources.flat(),owners=slots.flatMap(({ru,user})=>ru.map(()=>user));
    const index=slots.findIndex(x=>x.user===selected),{n,count,ru}=slots[index];
    const summary=slots.map(x=>x.user+' 用 '+x.count+' 个').join('，');
    return {modes:widthModes,conditions:['用户 A · 两块','用户 B · 一块','用户 B 解码失败','交换 A 和 B'],condition,calculation:true,
      scope:'20 MHz 下行 EHT MU · EHT-SIG 解码摘要。索引 47，用户字段依次给出 STA-ID '+order.join('、')+'。关联表中 3 是 A，4 是 B，5 是 C。',
      figure:trailStrips([['音调数',tones.map((t,i)=>[t,t,owners[i]===selected?'yes':''])],['用户',owners.map((u,i)=>[u,tones[i],u===selected?'yes':''])]]),
      steps:[s('查分配','EHT-SIG · RU Allocation','索引 47','9 位分配值 000101111（高位在左）为 47。按 802.11be-2024 表 36-34 查到 106 + 26、52、52。第一组是一个 MRU，共用一个用户字段。图中把它拆成两格，省略物理间隙。'),
        s('查用户','第 '+(index+1)+' 位 · 用户 '+selected,n+' 个数据音调',
          slots.map(({ru,user},i)=>'STA-ID '+order[i]+' → '+user+' 拿 '+ru.join(' + ')).join('，')+'。去掉导频，'+selected+' 有 '+ru.map(t=>dataTones[t]).join(' + ')+(ru.length>1?' = '+n:'')+' 个数据音调。'),
        s('算符号','每音调 1 bit',count+' 个符号',`单流 QPSK 1/2，2 × 1/2 = 1。每人发 ${bits} bit，⌈${bits} / ${n}⌉ = ${count}。同一 PPDU 还需对齐最长用户。`),
        s('收端记录','接收结果',failed?'未确认':'已交付',failed?'获得资源不代表正确解码，后续需要重新调度。':'按用户地址和确认记录核对本次交付。',null,'',failed)],
      result:summary+'符号。整轮至少用 '+Math.max(...slots.map(x=>x.count))+' 个数据符号。'+(failed?'B 本轮未确认，补发另算。':'换用户顺序会改变归属，索引仍为 47。'),
      limit:'每组仅一名用户。按分配表顺序列出解码结果，省略 EHT-SIG 其他字段、编码与校验。只算载荷下界，未计服务位、编码尾部和填充。',
      refs:{'Keysight · 分配表顺序':'https://helpfiles.keysight.com/csg/m9484/Content/WLAN/802%2011be%20RU%20Allocation%20Subfield.htm','802.11be-2024 表 36-34 · 索引 47':'https://www.mathworks.com/help/wlan/ug/802-11be-transmitter-measurements.html','MRU 结构':wifi7Source}};
  }
  const full=[40,160,320][mode],mask=[0,0xc000,0xf000][condition];
  const occupied=eht?Array.from({length:16},(_,i)=>!!(mask>>i&1)):[];
  const usable=eht?occupied.filter(v=>!v).length*20:condition===1?full/2:condition===2?0:full;
  let frame=managementSample(['bond','wide','bw320'][mode],eht?condition?2:1:1);
  if(eht&&condition===2)frame=amendTrail(frame,{bitmap:[[0,240],'0xf000，B12～15 禁用最高四块。主信道 CH 5 保留。']});
  const key=eht?(condition?'bitmap':'eht1'):mode?'seg1':'offset';
  return {modes:widthModes,conditions:eht?['不打孔','禁用高 40','禁用高 80']:['全部空闲','辅助部分忙','主信道忙'],condition,
    scope:eht?'6 GHz · 16 块，每块 20 MHz。按频率从低到高读。':'5 GHz · 主信道 36。对比相同通告下连续两次发送机会。',
    figure:eht?trailStrips([['低 → 高',occupied.map((off,i)=>[off?'×':i===1?'主':'·',1,off?'no':'yes'])]]):trailReadings([['通告',full+' MHz'],['前一包',full+' MHz'],['本轮',usable?usable+' MHz':'等待']]),
    steps:[s('读通告','AP → 全部',full+' MHz',eht?'主 160 MHz 的中心为 CH 15，整块中心为 CH 31。主信道 CH 5 位于 B1。':mode?'宽度码 1，中心段 42 和 50 相差 8，连续 160 MHz。':'主 36、辅助 40，偏移值 1，允许 40 MHz。',frame,key),
      s(eht?'查位图':'检查信道','本轮条件',eht?'0x'+mask.toString(16).padStart(4,'0'):['空闲','辅助部分忙','主信道忙'][condition],eht?(mask?'从低位开始，一位对应 20 MHz，1 为禁用。':'本例未附位图。为计算可用块数，按无禁用处理。'):['两侧空闲，本例沿用完整宽度。','退到包含原主信道的连续低半段。没有改变 BSS 工作参数。','暂停发送，不能把辅助信道当独立的主信道使用。'][condition]),
      s(eht?'数频块':'查接收记录',eht?'频谱预算':'PHY 日志',usable?usable+' MHz':'无数据',eht?`还剩 ${usable/20} × 20 = ${usable} MHz。位图既不改变名义宽度，也不能直接换算为用户速率。`:`上一包 ${full} MHz。${usable?'当前包 '+usable+' MHz，依据接收元数据确认。':'本轮等待，不能记录一份零速率的数据帧。'}`)],
    result:eht?'有效频块由位图和主信道共同决定。单独看到中心段还无法确定哪些子信道空闲。':'工作宽度是上限。实际使用的宽度按本轮侦听与收发能力单独判断。',
    limit:'示意符合示例组合的回退或打孔，未枚举地区许可和所有带宽信令。',refs:operationSources(['bond','wide','bw320'][mode])};
}
const widthModes=['40 MHz 绑定','160 MHz 回退','320 MHz 打孔','Multi-RU 分配'];
function reuseBeacon(off) {
  const p=trailCopy(managementSample('acs',1));
  p.add('空间复用','spr','Spatial Reuse Parameter Set',[255,off?2:3,39],'扩展 ID 39，长度随 Non-SRG 门限偏移是否出现而变。',byOrder);
  p.add('空间复用','srControl','SR Control',[off?2:4],off?'B1 = 1，禁止 Non-SRG OBSS_PD 复用。B2 = 0，未给偏移。':'B1 清零，B2 置位，后接 Non-SRG 最大偏移。其余位在本例为零。',oneByte);
  if(!off)p.add('空间复用','maxOffset','Non-SRG OBSS PD Max Offset',[10],'10 dB。本例在 20 MHz 下从 −82 dBm 加 10 dB 得到 −72 dBm 上界。',oneByte);
  return p.finish(true);
}
function reuseTrail(mode,condition=0) {
  const s=trailStep,level=condition===1?-68:-78,off=condition===2;
  const weight=[0.8,0.4,0.6][condition],scores=[.25*weight+.20*(1-weight),.40*weight+.02*(1-weight)];
  const win=scores[0]<scores[1]?36:44,allowed=!off&&level< -72;
  const steps=mode?[
    s('本地策略','本 BSS · 颜色 11',off?'禁用':'上界 −72 dBm','先读 SR Control 的存在位与禁止位，再检查是否附有偏移。',reuseBeacon(off),off?'srControl':'maxOffset'),
    s('识别邻居','接收前导 · 颜色 7',level+' dBm','此处假设已判定为异 BSS 且不在同一 SRG。颜色有区分作用，同色时还要排除颜色冲突。'),
    s('判断机会','终端侦听',allowed?'可继续检查':'本轮等待',off?'未获准使用这一复用机制。':allowed?'−78 < −72。还需满足其他侦听、发射功率和预约限制。':'−68 ≥ −72，收到的邻居信号较强。',null,'',!allowed)
  ]:[
    s('忙时采样','扫描日志','每条 100 ms','CH 36 忙 25 ms，CH 44 忙 40 ms。两次观测按相同时间归一。'),
    s('核对重试','历史日志','各 100 份','要补发的比例分别为 20% 和 2%。忙时低也可能频繁出错。'),
    s('比较分数','示例策略','选 CH '+win,`分数 = 忙时占比 × ${weight} + 重试比例 × ${(1-weight).toFixed(1)}。分数较低者优先。在允许的候选中选择后才开始通告。`)];
  return {modes:['ACS 评分','OBSS_PD 复用'],conditions:mode?['弱邻居','强邻居','禁止复用']:['忙时权重 80%','忙时权重 40%','忙时权重 60%'],condition,steps,calculation:!mode,
    scope:mode?'20 MHz · 本地网络与同信道邻居。':'固定两个候选的历史样本，只改权重。',
    figure:trailReadings(mode?[['本地 / 邻居','11 / 7'],['接收功率',level+' dBm'],['判断',allowed?'有机会':'等待']]:[['CH 36',scores[0].toFixed(3)],['CH 44',scores[1].toFixed(3)],['优先','CH '+win]]),
    result:mode?'异色本身不授予发射机会。复用效果还要看两侧交付和重试。':'当前选择只反映这组权重。选信道和在已经选定的信道上复用是两个判断。',
    limit:'示例扫描数据和权重均为教学设定。未推导完整功率限制和现场误包率。',refs:{'Linux Wireless · ACS':'https://wireless.docs.kernel.org/en/latest/en/users/documentation/acs.html','Linux 6.12 · SR Control':wlanSource+'#L2964-L3000','ns-3 · 空间复用':'https://www2.nsnam.org/docs/models/html/wifi-design.html'}};
}
