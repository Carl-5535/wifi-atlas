function capabilityFrame(kind,condition) {
  const station=kind===4,limited=station&&condition===1,denied=station&&condition===2;
  const p=trailCopy(kind===8?discoveryFrame('beacon',0,{mode:0}):joinSample(kind),f=>f.key!=='rates'&&f.group!=='RSN');
  const {add}=p,g='支持速率',ht='HT 能力',vht='VHT 能力';
  const rates=denied?[140,152]:[140,152,176];
  add(g,'rates','Supported Rates',[1,rates.length,...rates],denied?'本例刻意去掉 0xb0，制造缺少 24 Mbps 基本速率的异常请求。':'6、12、24 Mbps 三种基本速率。0xb0 去掉高位后为 48，乘 0.5 得 24 Mbps。',byOrder);
  if(kind===6)return p.finish(true);
  add(ht,'htCap','HT Capabilities · ID / Length',[45,26],'ID 45，内容 26 B。能力元素和表示运行状态的 HT Operation 分开读。',byOrder);
  add(ht,'flags','HT Capabilities Info',[66,0],'B1 支持 20/40 MHz，B6 支持 40 MHz 短 GI。其他示例位置零。');
  add(ht,'ampdu','A-MPDU Parameters',[0],'仅保留字段位置。低两位的最大长度指数与子帧数不同。',oneByte);
  add(ht,'htMap','Supported MCS Set',[255,limited?0:255,...dummyOctets(14)],limited?'低八位对应 MCS 0～7。':'低 16 位对应 MCS 0～15。',byOrder);
  add(ht,'htExtra','Extended / TxBF / ASEL',dummyOctets(7),'依次为 HT 扩展能力 2 B、发送波束成形 4 B、天线选择 1 B。简化置零。',byOrder);
  if(kind!==5)trailRsn(add,0);
  add(vht,'vhtCap','VHT Capabilities · ID / Length',[191,12],'ID 191，4 B 能力信息和 8 B MCS/NSS 集。',byOrder);
  add(vht,'vhtInfo','VHT Capabilities Info',[32,0,0,0],'B2–3 取 0，不含 160 或 80+80 MHz，B5 为 1 支持 80 MHz 短 GI。工作信道还需另查 Operation。');
  for(const [key,label] of [['rx','接收'],['tx','发送']]){
    add(vht,key,label+' MCS Map',[limited?254:250,255],`本例${station?'终端':'AP'}的${label}表。每流两位，B0–1 取 2，第一流支持 MCS 0～9。B2–3 取 ${limited?'3，第二流不支持':'2，第二流也支持 0～9'}。后续均为 3。`);
    add(vht,key+'rate',label+' Highest Data Rate',[0,0],'本例未指定最高速率。不能把零解释为无法传输。');
  }
  return p.finish(true);
}
function associationTrail(mode,condition=1) {
  const fail=condition===2,nss=fail?0:condition?1:2,s=trailStep;
  const steps=[];
  if(!mode)steps.push(s('主动探测','终端 → 全部','SSID Studio','终端在示例 5 GHz 信道上主动询问指定名称。用帧类型与目的地址识别请求。',joinSample(0),'ssid'));
  steps.push(s(mode?'被动监听':'探测响应',mode?'AP → 全部':'AP → 终端','AP · 两流','先读支持速率，再将 AP 的 VHT 发送表与终端的接收表配对。AP 能发两流不保证这次会发两流。',capabilityFrame(mode?8:1,condition),'tx'),
    s('认证请求','终端 → AP','算法 0 · 事务 1','WPA2 示例先进行开放系统认证，后续安全协商单独发生。',joinSample(2),'algo'),
    s('认证回应','AP → 终端','状态 0 · 事务 2','确认是同一对地址及正确事务号。至此还没有 AID。',joinSample(3),'transaction'),
    s('提交能力','终端 → AP',fail?'缺基本速率':nss+' 流接收',fail?'请求中缺少 AP 列为基本的 24 Mbps。先检查准入条件，再讨论流数。':'AP 的 Tx Map 为 fa ff。终端 Rx Map 为 '+(condition?'fe ff，仅支持第一流。':'fa ff，支持两流。')+'反向传输则对照终端 Tx 和 AP Rx。',capabilityFrame(4,condition),fail?'rates':'rx',fail),
    s('关联结果','AP → 终端',fail?'状态 18':'状态 0 · AID 3',fail?'本例按基本速率缺失拒绝请求。不能用本次响应中的 AID 发送数据。':'成功响应中的能力仍描述 AP 自身。双方能力取交集，不存在一个直接报告当前实际流数的关联状态码。',capabilityFrame(fail?6:5,condition),'status',fail));
  if(!fail)steps.push(s('数据验证','接收端日志','本次 NSS = 1','假设四次握手完成，接收记录给出 NSS 1。即使两端均支持双流，本次也可能只用一流。NSS 来自 PHY 元数据，不在此处的 MAC 载荷中。'));
  return {modes:['主动扫描','被动扫描'],conditions:['双流终端','单流终端','缺基本速率'],condition,steps,start:mode?3:4,
    scope:'5 GHz · 假定 BSS 工作于 80 MHz，固定 AP 两发两收。对比关联请求与 AP 通告。',
    figure:trailReadings([['AP 发送','2 流'],['终端接收',condition===1?'1 流':'2 流'],['下行上限',fail?'未关联':nss+' 流']]),
    result:fail?'速率表先决定能否接入。即使双方都声明了 VHT 能力，本例仍在关联时停止。':`本例下行空间流上限 min(2, ${nss}) = ${nss}。实际发送仍会受信道和选速影响。`,
    limit:'只保留本例所需的速率项和能力字段。简化片段不用于判定产品认证要求。前后两种扫描方式使用同一 AP 能力。',
    refs:{'Linux 6.12 · VHT 能力图':wlanSource+'#L1979-L2029','HT 能力位':wlanSource+'#L1828-L1844','状态码 18':wlanSource+'#L3433'}};
}
function transitionPacket(ds,reply,reassoc=false,invalid=false) {
  const p=reassoc?trailCopy(roamFrame(reply?8:7),f=>f.group!=='移动域'):
    ds?exchangeHeader(208,exampleAp,reply,64+Number(reply)):trailCopy(roamFrame(reply?6:5),f=>f.group!=='移动域');
  const {add}=p;
  if(ds&&!reassoc){
    add('FT 动作','category','Category',[6],'6 表示快速 BSS 切换。',oneByte);
    add('FT 动作','action','FT Action',[reply?2:1],reply?'2 为 FT Response，由 AP A 转回。':'1 为 FT Request，先交给当前 AP A。',oneByte);
    add('FT 动作','station','STA Address',exampleSta,'发起切换的终端。',byOrder);
    add('FT 动作','target','Target AP Address',targetAp,'真正目标为 AP B，末字节 03。外层地址仍属于 AP A。',byOrder);
    if(reply)add('FT 动作','status','Status Code',[invalid?54:0,0],invalid?'54 为无效移动域元素。':'0 表示交换成功，尚未重关联。');
  }
  if(invalid&&!ds) {
    const rejected=trailCopy(p.finish(false),f=>f.key!=='status');
    rejected.add('FT 认证','status','Status Code',[54,0],'54 表示无效移动域元素。');
    return rejected.finish(true);
  }
  if(invalid)return p.finish(true);
  const g='FT 参数';
  add(g,'rsn','RSN · 前段',[48,20,1,0,0,15,172,4,1,0,0,15,172,4,1,0],'ID 48，版本 1，组数据和一个单播套件均为 CCMP-128，AKM 数量 1。省略 PMKID 等其他内容。',byOrder);
  add(g,'akm','FT AKM',[0,15,172,4],'AKM 类型 4 为 FT-PSK。这里与前一段数据密码套件中的 4 含义不同。',byOrder);
  add(g,'caps','RSN Capabilities',[0,0],'简化的 FT-PSK 片段，未置其他能力。');
  add(g,'md','Mobility Domain',[54,3,18,52,+ds],'ID 54，长 3，移动域 12 34。策略字节 B0 '+(ds?'允许经 DS 交换。':'在本例为 0，走空口。'),byOrder);
  const r1=reply||reassoc;
  add('FT 元素','ft','FTIE · ID / Length',[55,82+6+(r1?8:0)],'ID 55。固定部分 2 + 16 + 32 + 32 = 82 B，再加所示密钥持有方标识子元素。',byOrder);
  add('FT 元素','micCtl','MIC Control',[0,reassoc?3:0],'第二字节为本例保护元素计数。重关联示例取 3，对应 RSN、MDIE 和 FTIE。',byOrder);
  add('FT 元素','mic','MIC',dummyOctets(16,reassoc?153:0),'16 B 占位，不用于判断真实性。',byOrder);
  add('FT 元素','anonce','ANonce',dummyOctets(32,r1?17:0),'初始请求中占位为零。响应及重关联用重复示意值关联同一次交换。',byOrder);
  add('FT 元素','snonce','SNonce',dummyOctets(32,34),'相同的终端占位值贯穿这次切换。',byOrder);
  if(r1)add('持有方','r1','R1KH-ID',[1,6,...targetAp],'子元素 1，长 6 B。本例选择 AP B 地址作为标识。',byOrder);
  add('持有方','r0','R0KH-ID',[3,4,68,101,109,111],'子元素 3，长度 4。演示标识为 Demo。',byOrder);
  return p.finish(true);
}
function handoffTrail(mode,condition=0) {
  const s=trailStep,ds=mode===1,reject=condition===1,timeout=condition===2;
  const times=roamModel(1,1,timeout?2:1);
  const steps=[s('邻居报告','AP A → 终端','802.11k · CH 44','在原 BSS 上取得目标 AP B 的地址和信道。示例另有一个备用候选，扫描预算取 2 × 6 ms。',roamFrame(1),'channel'),
    s('提出建议','AP A → 终端','802.11v · 令牌 23','目标地址仍是邻居报告中的 AP B。本例采纳建议，用 3 ms 作选择。',roamFrame(2),'candidate'),
    s('终端接受','终端 → AP A','目标 AP B','选择 AP B 尚未改变关联。接下来切换 802.11r 路径，比较认证交换经过谁。',roamFrame(3),'target'),
    s('FT 请求',ds?'终端 → AP A':'终端 → AP B',ds?'经 DS · Action 1':'空口 · 算法 2',ds?'AP A 经分布系统联系目标 AP B。此时终端仍在旧信道，目标地址出现在动作帧体。':'终端切到目标信道，直接发 FT Authentication。核对 BSSID、FT AKM、移动域和 FTIE。',transitionPacket(ds,false),ds?'target':'ft')];
  if(timeout)steps.push(s('等待超时','终端等待','等待 20 ms','未收到 FT 回应。本例允许退回普通接入，另计 40 ms。不能把超时当成明确的拒绝状态。',null,'',true),
    s('普通接入','终端 ↔ AP B','40 ms','本例假设普通认证、重关联与密钥协商都成功。只有支持备用接入方式时才可这样恢复。'));
  else steps.push(s('FT 回应',ds?'AP A → 终端':'AP B → 终端',reject?'状态 54':'状态 0',reject?'移动域元素无效，本例停止 FT。不能推断新 AP 已接纳终端。':'核对 FTIE 的两枚随机数及 R1KH-ID。此时只完成 FT 前置交换。',transitionPacket(ds,true,false,reject),reject?'status':'r1',reject));
  if(!reject&&!timeout)steps.push(s('重关联','终端 → AP B','原 AP A · 新 AP B','两种路径最终都要在目标信道向 B 发重关联请求。比较外层接收地址、Current AP Address 与 FTIE。',transitionPacket(ds,false,true),'current'),
    s('接纳','AP B → 终端','AID 5','响应来自 B，状态 0 且带新 AID。示例省略保护材料，实际还要由终端验证。',transitionPacket(ds,true,true),'status'));
  if(!reject)steps.push(s('恢复数据','AP B · 接收日志','首份数据通过','再等示例 4 ms 看到新链路上的有效数据。用旧链路末包和新链路首包的时差检查业务中断。'));
  return {modes:['空口 FT','经分布系统 FT'],conditions:['切换成功','移动域无效','超时后回退'],condition,steps,start:reject||timeout?4:3,
    scope:'5 GHz · 已知两端采用同一 FT-PSK 配置。保留同一候选，比较 FT 前置交换的路径。',
    figure:trailReadings([['FT 交换对象',ds?'原 AP A':'目标 AP B'],['重关联',reject?'未进行':'目标 AP B'],['中断预算',reject?'未恢复':times.total+' ms']]),
    result:reject?'只有 BTM 接受记录，缺少有效的重关联和数据交付。无法给出已恢复的中断时间。':`扫描 ${times.scan} + 决策 ${times.decision} + 接入 ${times.reauth} + 恢复 4 = ${times.total} ms。两种路径采用同一预算，实际差异需对齐两端时间戳。`,
    limit:'FT 元素使用固定占位数据。未模拟 DS 内部交换、完整密钥分发及完整性验证。更下方的独立报文可切换 BTM 拒绝。',
    refs:{'Cisco · 两种切换路径':'https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9800-series-wireless-controllers/cat9800-ser-primer-enterprise-wlan-guide.html','FT 动作字段':dissector+'#L13614-L13634','状态码':hostFields+'#170','FTIE 布局':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/wpa_common.h#400'}};
}
// Basic Multi-Link in an association exchange. Per-STA profile is carried on link 0 for link 1.
function setupLink(reply,rejected=false) {
  const p=trailCopy(joinSample(reply?5:4)),{add}=p;
  const common=reply?13:11,profile=reply?13:11;
  const g='Basic ML',h='另一条链路';
  add(g,'ml','Multi-Link · ID / Length / Ext',[255,3+common+2+profile,107],'扩展编号 107，长度包含一字节扩展编号、两字节控制、公共信息与整个子元素。',byOrder);
  add(g,'control','Multi-Link Control',[reply?176:128,1],'Basic 类型。B7、B8 表示携带 EML 与 MLD 能力。本例 AP 响应还置 B4、B5，附链路编号与变化计数。');
  add(g,'common','Common Info Length',[common],`含本字节在内 ${common} B，按它定位第一个 Per-STA Profile。`,oneByte);
  add(g,'mld','MLD Address',[2,0,0,0,1,reply?0:1],'本次发送方的设备级地址。不要拿它代替另一个链路的接口地址。',byOrder);
  if(reply)add(g,'link','Link ID / Change Count',[0,4],'关联交换发生在链路 0。第二字节为示例变化计数 4。',byOrder);
  add(g,'eml','EML Capabilities',[reply?1:49,0],reply?'B0 通告支持 EMLSR。支持能力与启用通知分开读取。':'B0 支持 EMLSR，B4–6 为 3，对应 64 μs 过渡时延。此值不等于整次传输耗时。');
  add(g,'capOp','MLD Capabilities and Operations',[97,0],'B0–3 编码 1，示例上限为两条链路。B5–6 为 3，允许协商不同 TID 的映射。');
  add(h,'profile','Per-STA Profile',[0,profile],'子元素 ID 0，长度不含这两个字节。这里给出一条额外链路的配置片段。',byOrder);
  add(h,'staCtrl','STA Control',[49,0],'B0–3 取 1 指明 Link ID 1，B4 Complete Profile 和 B5 STA MAC Address Present 为 1。接着按 STA Info 的长度读取。');
  add(h,'staLen','STA Info Length',[7],'长度包含本字节和 6 B 链路地址。后面的能力字段属于 STA Profile。',oneByte);
  add(h,'other','STA MAC Address',reply?targetAp:[2,0,0,0,0,4],reply?'AP 的链路 1 地址末尾 03。':'终端的链路 1 地址末尾 04。',byOrder);
  add(h,'innerCap','Profile · Capability',[17,0],'本配置 B0、B4 置位。其余继承及安全元素省略，不作为完整关联报文。');
  if(reply)add(h,'innerStatus','Profile · Status Code',[rejected?12:0,0],rejected?'12 为未具体说明原因的关联拒绝，仅作用于此处的链路 1。':'0 代表额外链路也获准。和外层响应的成功状态分开核对。');
  return p.finish(true);
}
function linkAction(kind,reply,flag) {
  const p=exchangeHeader(208,exampleAp,reply,54+Number(reply)),{add}=p,eml=kind==='eml';
  add('动作','category','Category',[37],'类别 37 为 Protected EHT。这里展示解封后的内容，省略外层保护封装。',oneByte);
  add('动作','action','Protected EHT Action',[eml?6:+reply],eml?'6 为 EML Operating Mode Notification。':reply?'1 为映射响应，检查状态。':'0 为映射请求，尚未生效。',oneByte);
  add('动作','token','Dialog Token',[eml?8:7],'本轮在两个方向核对同一对话令牌。',oneByte);
  if(eml) {
    add('运行模式','mode','EML Control',[flag?0:1],flag?'B0 与 B1 清零。本例关闭 EMLSR，后面没有链路位图。':'B0 为 1 启用 EMLSR，B1 为 0，未携带参数更新。',oneByte);
    if(!flag)add('运行模式','links','EML Link Bitmap',[3,0],'B0、B1 为 1，链路 0、1 进入同一 EMLSR 集合。此位图不指派具体业务。');
  } else if(reply) {
    add('映射','status','Status Code',[flag?133:0,0],flag?'133 为拒绝这份 TID 到链路的映射，本例保留原默认映射。':'0 接受该请求。配对请求可确定新的上下行规则。');
  } else {
    add('映射','mapHead','TID-to-Link Mapping',[255,flag?2:11,109],'扩展编号 109。默认模式只有扩展编号与控制字节，显式映射另附存在位和每项位图。',byOrder);
    add('映射','mapCtrl','Mapping Control',[flag?6:34],flag?'B0–1 为 2（双向），B2 为 1，采用默认映射。':'B0–1 为 2（双向），B2 为 0，B5 为 1，每个 TID 用一字节链路位图。',oneByte);
    if(!flag){
      add('映射','presence','Link Mapping Presence',[255],'八位全置位，按 TID 0～7 读取八份位图。',oneByte);
      for(let i=0;i<8;i++)add('映射','tid'+i,'TID '+i,[i===6?2:3],i===6?'0x02 只选 Link 1。本例语音 TID 6 在上下行都受限制。':'0x03 允许 Link 0 和 1。实际调度还取决于可用资源。',oneByte);
    }
  }
  const out=p.finish(true);
  out.wireNote='从教学用 MAC 头起算，保护头与密文已省略。FCS 只按本例重算。';
  return out;
}
function multiLinkTrail(mode,condition=0) {
  const s=trailStep,rejected=!mode&&condition,eml=mode===2;
  const steps=[s('申请两链','终端 → AP','链路 0 携带配置 1','本例把 5 GHz 编为 0，6 GHz 编为 1。关联请求通过 0 发出，另一个 STA 的地址和能力嵌在子元素内。',setupLink(false),'staCtrl'),
    s('分链路回应','AP → 终端',rejected?'仅链路 0':'链路 0 和 1',rejected?'外层状态 0，但额外配置返回 12。只能在 0 上安排收发。':'外层状态和 Per-STA Profile 内的状态都为 0。假设必要的安全过程已完成，两链路均已建立。',setupLink(true,rejected),'innerStatus',!!rejected)];
  if(mode===1)steps.push(s('请求映射','终端 → AP',condition===2?'默认映射':'TID 6 → 1','先记录双向规则。显式请求把语音限制在链路 1，其余 TID 保持两条可选。默认请求省略所有单项位图。',linkAction('map',false,condition===2),condition===2?'mapCtrl':'tid6'),
    s('回应','AP → 终端',condition===1?'状态 133':'状态 0',condition===1?'拒绝新请求，沿用此前两条均可用的默认映射。':'令牌 7 匹配，按已接受的规则选择候选链路。',linkAction('map',true,condition===1),'status',condition===1));
  if(eml)steps.push(s('模式通知','终端 → AP',condition?'退出 EMLSR':'EMLSR · 0 + 1',condition?'假设终端已在 EMLSR 模式。关闭时不再携带启用链路位图。':'选择两条已建立的链路。能力位置 1 只表示支持，此时才请求改变运行模式。',linkAction('eml',false,condition),condition?'mode':'links'),
    s('模式生效','AP → 终端','令牌 8','本例通知获得 ACK，随后收到 AP 的匹配通知，过渡完成。若对端通知未到，仍须检查过渡定时器和 ACK 状态。',linkAction('eml',true,condition),'mode'));
  const pinned=mode===1&&!condition,active=eml&&!condition;
  if(active)steps.push(s('初始控制','AP → 链路 1','MU-RTS → CTS','终端在多条链路监听。本轮 AP 在链路 1 发起交换，主无线资源转到 1，完成后再回到多链路监听。'));
  const link=pinned||active?1:0;
  const choice=active?'链路 1 完成一次数据交换后需要恢复。过渡时间按示例终端能力取 64 μs。':pinned?'即使链路 0 空闲，这份 TID 6 也要等链路 1。映射本身不提供并发保证。':eml?'关闭 EMLSR 后，本例按单链路调度。是否支持 STR 还要核对链路对。':'本例选择先空闲的链路 0。实际链路从 RA、TA 和采集上下文确定。';
  const frame=dataUnit([0],31,false,6,link?[2,0,0,0,0,4]:exampleSta,true);
  const actual=wireFrame();
  for(const f of frame.fields) if(f.key!=='fcs')actual.add(f.group,f.key,f.name,link&&['ta','third'].includes(f.key)?targetAp:f.octets,f.note,f.format);
  steps.push(s('数据交付','AP → 终端','TID 6 · 链路 '+link,choice,actual.finish(true),'qos'));
  return {modes:['建链结果','TID 映射','EMLSR 切换'],conditions:[['两条获准','副链路被拒'],['接受限制','拒绝限制','默认映射'],['启用','关闭']][mode],condition,steps,start:mode===0?1:2,
    figure:trailStrips([['0 · 5 GHz',[['已建链',1,'yes'],[pinned?'不允许':'可用',1,pinned?'no':''],[link?'本轮空闲':'TID 6',1,link?'skip':'yes']]],
      ['1 · 6 GHz',[[rejected?'拒绝':'已建链',1,rejected?'no':'yes'],[rejected?'—':active?'初始控制':'可用'],[link?'TID 6':'未使用',1,link?'yes':'skip']]]]),
    scope:'固定两个接口，在同一对 MLD 间切换建链结果、业务映射和工作模式。',
    result:`可用链路 ${rejected?'仅 0':'0、1'}，本轮数据经链路 ${link}。${choice}`,
    limit:'合成关联片段省略安全元素和继承细节。图中列表示决策顺序，不按时间比例。下方双频实验的 100 μs 是独立切换预算。',
    refs:{'Per-STA Profile · Linux 6.12':wlanSource+'#L5356-L5417','EML 与 MLD 能力':wlanSource+'#L4975-L5018','协商映射解析':linuxTree+'net/mac80211/mlme.c#L7203-L7282','Wireshark 4.6 · 运行通知':dissector+'#L15387-L15470','ns-3 · EMLSR 过渡':'https://www2.nsnam.org/docs/models/html/wifi-design.html'}};
}
