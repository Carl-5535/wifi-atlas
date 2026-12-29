// Each case returns a complete worked example. Controls are local to the
// lesson. The numeric models can be verified without DOM or network access.
const caseIndex={
  roam:['漫游断音','漫游中断会耗尽语音缓冲吗？','Neighbor Report BTM FT 漫游断音 802.11k 802.11v 802.11r'],
  csma:['业务优先级','两台终端竞争时，语音一定先发吗？','WMM EDCA TXOP AC_VO AC_VI AC_BE AC_BK 访问类别 语音优先'],
  bss:['发现与接入','扫描、认证与关联','主动扫描 被动扫描 关联 能力协商 探测请求 Probe Request Association'],
  acs:['密集部署','选定信道后，异色邻居有多弱才能再竞争？','BSS Color Coloring OBSS_PD OBSS PD 同频干扰 空间复用'],
  mcs:['信号与速率','按信噪比选起点，按重试回退','RSSI SNR SINR 速率自适应 信噪比 噪声'],
  mu:['空间复用','多发几帧能抵消探测开销？','Beamforming sounding NDP NDPA 信道探测 波束成形'],
  ofdma:['上行调度','触发帧与上行传输','Trigger Frame HE TB PPDU 触发帧 上行调度'],
  wide:['频率选择','信道打孔与可用带宽','Preamble Puncturing 打孔 前导码穿孔 Disabled Subchannel Bitmap'],
  twt:['待机耗电','看 TIM 和 DTIM，哪一份还要等？','传统省电模式 TIM DTIM PS-Poll U-APSD UAPSD 待机耗电 缓存'],
  rsn:['接入方式','四种网络的身份与加密条件','企业网 公共网络 802.1X EAP EAPOL OWE 四次握手 4-way handshake'],
  mlo:['双频并发','STR、NSTR 与 EMLSR','STR NSTR EMLSR 多链路选择 链路切换'],
  uhr:['尾部时延','P95、P99 与丢包','P95 P99 尾部时延 长尾 丢包 视频卡顿']
};
// Keep numeric models independent from the page hosting each worked example.
const caseOwners={acs:'obss',wide:'puncture',twt:'tim',mcs:'autorate',csma:'edca'};
const studyKeys=Object.fromEntries(Object.keys(caseIndex).map(key=>[caseOwners[key]||key,key]));
function separateCase(id){
  return ['bss','ofdma','uhr'].includes(id)?null:caseIndex[studyKeys[id]];
}
const acSettings=[
  ['BE',3,4,10,0,'普通数据'],['BK',7,4,10,0,'后台'],['VI',2,3,4,94,'视频'],['VO',2,2,3,47,'语音']
];
function edcaModel(ac,draw) {
  const [name,aifsn,min,max,limit]=acSettings[ac];
  const cw=2**min-1,backoff=Math.min(draw,cw),aifs=16+9*aifsn;
  return {name,cw,backoff,aifs,time:aifs+9*backoff,txop:limit*32,max:2**max-1};
}
function budgetDelta(delta,unit) {
  return delta===0?'耗时相同':(delta>0?'节省 ':'多用 ')+Math.abs(delta)+' '+unit;
}
function roamModel(k,v,r) {
  const scan=(k?2:8)*6,decision=v===1?3:8,reauth=r===1?8:r===2?60:40;
  const total=scan+decision+reauth+4;
  return {scan,decision,reauth,total,over:Math.max(0,total-40)};
}
function tailModel(pattern,drop) {
  // 200 packets, four slow ones. Loss removes the last three sample positions.
  const data=Array.from({length:200},(_,i)=>pattern?(i>=196?108:8):10);
  const received=data.slice(0,200-drop).sort((a,b)=>a-b);
  const quantile=p=>received[Math.ceil(received.length*p)-1];
  return {data,received,mean:received.reduce((a,b)=>a+b,0)/received.length,p95:quantile(.95),p99:quantile(.99),late:received.filter(n=>n>40).length};
}
const wlanSource='https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h';
const qosSource='https://www.cisco.com/en/US/docs/solutions/Enterprise/Mobility/emob30dg/WANQoS.html';
const wifi7Source='https://www.mathworks.com/help/wlan/ug/overview-of-wifi-7-or-ieee-802-11-be.html';
function noticeFrame(type,s) {
  const {add,finish}=wireFrame();
  const base=discoveryFrame('beacon',0,{mode:0,omitRsn:true});
  for (const f of base.fields) {
    if(f.key==='cap') add('固定参数','cap',f.name,[1,0],'本例只置 ESS 位，采用独立的简化开放网络。');
    else add(f.group,f.key,f.name,f.octets,f.note,f.format);
  }
  if(type==='wmm') {
    const g='WMM 参数',order='按字节顺序';
    add(g,'vendor','Vendor Specific · ID / Length',[221,24],'厂商特定元素，内容长 24 B。先看组织标识和类型再判断含义。',order);
    add(g,'oui','OUI / Type / Subtype / Version',[0,80,242,2,1,1],'00 50 f2 与类型 2、子类型 1、版本 1 指向 WMM 参数元素。',order);
    add(g,'qos','QoS Info / Reserved',[0,0],'示例参数集计数为 0，未设置 U-APSD 标志。第二字节保留为 0。',order);
    acSettings.forEach(([name,aifsn,min,max,txop],i)=>{
      add(g,'ac'+i,'AC_'+name,[(i<<5)|aifsn,(max<<4)|min,...wireLE(txop,2)],
        `首字节 B0–3 AIFSN = ${aifsn}，B4 ACM = 0，B5–6 ACI = ${i}，B7 保留。第二字节低、高四位分别为 ${min}、${max}，CW 范围 ${2**min-1} 到 ${2**max-1}。末两字节小端 TXOP Limit = ${txop} × 32 μs。`,order);
    });
  } else {
    const g='TIM';
    add(g,'tim','TIM · ID / Length',[5,4],'ID 5，内容 4 B，包含一个字节的部分虚拟位图。','按字节顺序');
    add(g,'count','DTIM Count',[s.count],s.count?'距离下一次 DTIM 还有这么多个信标间隔。':'当前就是 DTIM，继续查看组地址指示位。','单字节');
    add(g,'period','DTIM Period',[3],'每 3 个信标出现一次 DTIM。以 Beacon Interval 为 100 TU 计算，周期为 307.2 ms。','单字节');
    add(g,'control','Bitmap Control',[Number(!s.count&&s.group)],'B0 指示 DTIM 后是否有缓存的组地址流量。B1–7 为位图偏移编码，本例为 0。','单字节');
    add(g,'bit','Partial Virtual Bitmap',[s.unicast?8:0],'起始字节偏移为 0。AID 3 对应第 0 字节 B3，掩码 0x08。本例该位只演示传统省电的单播队列。','单字节');
  }
  return finish(true);
}
function makeCase(id,s,controls) {
  function choose(key,label,labels,initial=0) {
    const value=s[key]??initial;
    controls.push({key,label,labels,value});
    return value;
  }
  if (id==='roam') {
    const k=choose('neighbor','802.11k 邻居报告',['无','有'],1);
    const v=choose('btm','802.11v 切换建议',['无','采纳','拒绝'],1);
    const r=choose('ft','802.11r 快速过渡',['普通接入','FT 成功','超时后回退'],1);
    const {scan,decision,reauth,total,over}=roamModel(k,v,r);
    return {
      intro:'假设终端从 AP A 转到同名网络的 AP B。两端支持相同的安全配置。比较从停止在 A 收发，到第一份数据通过 B 的时间。',
      stages:[['扫描',scan,`${k?'提前收到 Neighbor Report，按提示检查两个信道。候选可能过期，找不到目标仍需扩大扫描。':'没有邻居报告，示例依次检查八个信道。'}每个信道停留 6 ms。`],
        ['选目标',decision,['未收到 BTM Request，终端按本地策略选 B。','终端采纳 BSS Transition Management 建议，选 B 并回复。建议不保证重新关联成功。','终端拒绝 BTM 建议，之后按本地策略选 B。实际也可能留在 A。'][v]],
        ['重新接入',reauth,['执行本例的普通认证、重新关联和密钥协商。缓存、后端认证和重试都会改变时长。','同一移动域内采用空口 FT，先交换 FT Authentication，再完成 Reassociation。检查 FT AKM、移动域和响应状态。','未收到目标 AP 的 FT 响应，假设等待 20 ms 后允许普通接入，再用 40 ms。策略也可能直接中止。'][r]],
        ['恢复数据',4,'用新 BSSID 上第一份成功交付的数据确认切换。仅看到邻居报告或建议都不够。']],
      unit:'ms',stats:[['中断时间',total+' ms'],['对比普通流程',budgetDelta(100-total,'ms')],['超过缓冲',over+' ms']],
      formula:`${scan} + ${decision} + ${reauth} + 4 = ${total} ms。基线 8 × 6 + 8 + 40 + 4 = 100 ms。假定语音缓冲还剩 40 ms，暴露的空档为 max(0, ${total} − 40)。`,
      note:'假设报告和建议在中断前取得，分步时间均为设定值。把 802.11v 切到拒绝，检查候选已知时的耗时。信号曲线表示移动位置，切换预算仅计算发生切换的一个事件。通话是否真的断音还取决于丢包和播放缓冲。',
      sources:{'Cisco · k/v/r 帧交换':'https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/221671-understand-802-11r-11k-11v-fast-roams-on.html','Apple · 终端漫游决策':'https://support.apple.com/en-gb/guide/deployment/dep98f116c0f/1/web/1.0'}
    };
  }
  if (id==='csma') {
    const ac=choose('ac','终端 A 的访问类别',['BE 普通','BK 后台','VI 视频','VO 语音'],3);
    const draw=choose('drawA','A 抽到的退避值',['0','1','2','3'],2);
    const other=choose('drawB','B 普通下载的退避值',['0','1','2','3','4','5','6','7'],4);
    const a=edcaModel(ac,draw),b=edcaModel(0,other);
    const winner=a.time===b.time?'同槽碰撞':a.time<b.time?'A 先发':'B 先发';
    const detail=(m,who)=>[who+' · '+m.name,m.time,`空闲等待 ${m.aifs} μs，加 ${m.backoff} 个时隙。首次窗口为 0～${m.cw}，失败后可逐步增至 ${m.max}。`];
    return {
      intro:'Wi-Fi Multimedia（WMM）采用增强型分布式信道接入 EDCA。比较两台可互听终端在同一空闲时刻开始竞争时的最早起发时间。语音也可能输给下载。',
      stages:[detail(a,'A'),detail(b,'B')],parallel:true,unit:'μs',
      stats:[['本轮结果',winner],['A 的 CWmin',a.cw],['A 的 TXOP 上限',a.txop?a.txop+' μs':'0 · 单次交换']],
      formula:`AIFS = SIFS + AIFSN × Slot。本例 5 GHz，SIFS 取 16 μs，Slot 取 9 μs。A 为 16 + (${acSettings[ac][1]} + ${draw}) × 9 = ${a.time} μs。B 为 16 + (3 + ${other}) × 9 = ${b.time} μs。`,
      note:`${a.time===b.time?'两台同时起发，本例均未获确认，扩大窗口再竞争。':'先发者占用信道，另一台冻结退避。条长显示各自未受打断的等待预算。'}TXOP 是赢得机会后可占用的时长上限。0 并非禁止发送。A 使用所列参数中的示例抽签值，未模拟同一设备内的虚拟碰撞。与上方 DCF 演示分开计算。`,
      packet:noticeFrame('wmm'),field:'ac'+ac,
      sources:{'hostapd · WMM 参数示例':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/refs/tags/android-16.0.0_r4/hostapd/hostapd.conf#433','Linux 6.12 · AC 记录':wlanSource+'#L1577-L1595','Cisco · EDCA 时序':qosSource}
    };
  }
  if (id==='uhr') {
    const pattern=choose('burst','分布',['均匀 10 ms','少量迟到'],1),drop=choose('drop','末三份报文',['送达','丢失'])*3;
    const {received,mean,p95,p99,late}=tailModel(pattern,drop);
    return {
      intro:'对照 200 个报文的单向时延。长尾样本有 196 份用时 8 ms，最后四份用时 108 ms。先保持全部送达，再把末三份改为丢失。',
      stages:[['按时',received.length-late,'单向时延不超过 40 ms。'],['迟到',late,'超过播放期限，即使最终送达也可能失去用途。'],['丢失',drop,'没有到达时间，单列丢包，不把时延填成 0。']],unit:'份',
      stats:[['送达均值',Number(mean.toFixed(2))+' ms'],['P95 / P99',p95+' / '+p99+' ms'],['丢包率',drop/2+'%']],
      formula:`只对 ${received.length} 份成功样本排序。P95 取第 ⌈0.95 × ${received.length}⌉ = ${Math.ceil(.95*received.length)} 个，P99 取第 ${Math.ceil(.99*received.length)} 个。均值 = ${received.reduce((a,b)=>a+b,0)} ÷ ${received.length} ms。`,
      note:'慢包丢失后，成功样本的 P99 可能反而下降。按 40 ms 期限统计，迟到加丢失共 '+(late+drop)+' 份。此处采用最近秩法，样本与阈值均为教学假设，不是 Wi-Fi 8 合格指标。',
      sources:{'IEEE · P802.11bn 项目范围':'https://www.ieee802.org/11/PARs/P802.11bn_PAR.pdf'}
    };
  }
  if (id==='twt') {
    const method=choose('method','单播取件',['传统省电','U-APSD 语音']);
    const count=choose('count','当前 DTIM Count',['0','1','2'],1);
    const group=choose('group','组地址缓存',['空','有数据'],1);
    const pending=choose('pending','下行单播',['空','有数据'],1);
    const unicast=pending&&!method;
    return {
      intro:'对比预约唤醒之外的两种取件方式。示例终端 AID 为 3，已通知 AP 进入省电状态。U-APSD 只对语音类别启用，其余类别保留传统取件方式。',
      stages:[['缓存','入队',pending?'AP 暂存发往该睡眠终端的数据。':'本次没有单播等待交付。'],['信标','TIM',unicast?'TIM 位图的 B3 为 1，终端知道有缓存单播。':'传统队列的 B3 为 0。不能因此排除已启用 U-APSD 的语音队列。'],
        ['取单播',method?'触发':'轮询',method?'终端发送触发类别的 QoS Data 或 QoS Null。AP 开始服务期，最后一帧以 EOSP = 1 标明结束。没有数据也可用 QoS Null 结束。':pending?'终端发 PS-Poll 取一份缓存数据。More Data 为 1 时继续获取。':'位图没有待取提示，本例无需轮询。'],
        ['组地址',!group?'空':count?'等待':'交付',!group?'没有组地址缓存。':count?'等到 DTIM Count 归零时检查 Bitmap Control B0。':'B0 为 1，终端保持唤醒，等待 AP 在 DTIM 之后发送组地址数据。']],
      stats:[['信标周期','102.4 ms'],['距 DTIM',Number((count*102.4).toFixed(1))+' ms'],['AID 3 位值',Number(unicast)]],
      formula:`DTIM 周期为 3 × 100 TU = 307.2 ms。从本次信标起等待 ${count} × 102.4 ms。AID 3 对应字节 ⌊3 ÷ 8⌋ = 0，位 3 mod 8 = 3。`,
      note:'TIM 是流量指示图。DTIM 是 Count 为 0 的 TIM。U-APSD 是非调度自动省电交付，需要双方支持并按访问类别启用。错过 DTIM 可能漏收组播。这里没有纳入争用和重传，唤醒次数也不能直接换算成电池寿命。',
      packet:noticeFrame('tim',{unicast,group,count}),field:group&&!count?'control':'bit',
      sources:{'Linux 6.12 · TIM':wlanSource+'#L1015-L1023','Linux 6.12 · 位图定位':wlanSource+'#L4650-L4672','Cisco · U-APSD 服务期':qosSource}
    };
  }
  if (id==='bss') {
    const active=choose('scan','扫描方式',['被动','主动'],1);
    const profile=choose('station','终端能力',['双流','单流','缺少必需速率']);
    const missed=choose('silent','首个发现帧',['收到','错过']);
    const wait=(active?4:63)+(missed?(active?12:102.4):0);
    const streams=profile===2?0:profile===1?1:2;
    return {
      intro:'以 5 GHz、两条空间流的接入点为例。终端已知道网络名。扫描只找候选 BSS，接入还需要认证、关联和必要的密钥协商。',
      stages:[['发现',Number(wait.toFixed(1)) ,active?'终端在允许主动扫描的信道发送 Probe Request，等待 Probe Response。示例首个响应在 4 ms。若漏收，12 ms 后再试一次。':'终端只监听 Beacon，假定首个信标在 63 ms 后到达。错过再等 100 TU。实际终端也可能已换信道。'],
        ['认证',3,'本例 WPA2-Personal 使用开放系统认证。先看 Authentication 帧的算法、事务序号和返回状态。成功后才能继续关联。'],
        ['关联',5,streams?'Association Request 携带终端支持的速率和能力。AP 在 Response 中返回成功状态和 AID，双方选取可用的交集。':'假设 AP 拒绝不支持全部基本速率的请求。查看 Association Response 状态，拒绝后不能当作已关联。'],
        ['密钥',streams?8:0,streams?'四次握手完成后再观察受保护数据。':'关联失败，本次不进入握手。']],
      unit:'ms',stats:[['发现等待',Number(wait.toFixed(1))+' ms'],['状态',streams?'已接入':'拒绝关联'],['可用空间流上限',streams||'未建立']],
      formula:`首个发现帧等待 ${Number(wait.toFixed(1))} ms + 认证 3 ms + 关联 5 ms${streams?' + 握手 8 ms':''} = ${Number((wait+8+(streams?8:0)).toFixed(1))} ms。`,
      note:'两端能力相交仅给出上限。检查实际 PPDU 的 MCS 和 NSS 才能确认用到几条流。时间均为假设，未统计逐信道扫描和地址分配。6 GHz 的主动扫描另有限制。',
      sources:{'Cisco · 被动与主动扫描':'https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9164-series-access-points/catalyst-9166i-9164i-dg.pdf#page=28','Linux 6.12 · 管理帧字段':wlanSource+'#L1342-L1407','Cisco · 6 GHz 限制':wireSources['Cisco · 6 GHz 发现']}
    };
  }
  if (id==='acs') {
    const color=choose('color','收到的 HE 帧',['同色 11','异色 7','着色未启用'],1);
    const rssi=[-79,-74,-67][choose('heard','邻居信号',['−79 dBm','−74 dBm','−67 dBm'],1)];
    const limit=[-82,-72,-67][choose('limit','OBSS_PD 门限',['−82 dBm','−72 dBm','−67 dBm'],1)];
    const reuse=color===1&&rssi<limit;
    return {intro:'Wi-Fi 6 的 BSS Coloring 帮助区分同一信道上的网络。选定信道后，再看能否和同频邻居复用。本地颜色为 11，已收到可解码的 HE 前导，假设仅考虑非空间复用组的异色帧。',
      stages:[['分辨来源',color===1?'其他 BSS':'保守处理','比较 HE 前导中的 BSS Color。同色也可能是邻居颜色冲突，本例保守等待。未启用时不沿本路径放宽侦听。'],
        ['检测',color===1?rssi+' dBm':'常规侦听','对于可按 OBSS_PD 规则处理的异色帧，比较接收功率与门限。更接近 0 的负数代表更强的信号。'],
        ['介质访问',reuse?'可再竞争':'继续等待',reuse?'本例允许忽略这一弱邻居帧，仍须满足退避、发射功率和其他信道访问限制。':'本例继续推迟发送，等信道释放。']],
      stats:[['接收功率',rssi+' dBm'],['门限',limit+' dBm'],['差值',(rssi-limit)+' dB']],
      formula:color===1?`${rssi} ${reuse?'<':'≥'} ${limit} dBm。只在严格低于门限时进入本例的复用候选。`:'没有采用异色帧比较，调整门限不改变本次结果。',
      note:'同频相邻网络可能彼此等待，也可能在接收端形成干扰。提高 OBSS_PD 门限可能需要降低自身发射功率。这里不模拟 NAV、其他能量、接收端 SINR 和硬件限制。验证收益要同时查看两侧的忙时、重试和吞吐量。',
      sources:{'MathWorks · 802.11ax-2021 空间复用':'https://www.mathworks.com/help/wlan/ug/spatial-reuse-with-bss-coloring-in-an-802.11ax-network-simulation.html'}
    };
  }
  if (id==='mcs') {
    const power=[-54,-66,-79][choose('power','接收信号',['−54 dBm','−66 dBm','−79 dBm'],1)];
    const noise=[-95,-86,-80][choose('noise','噪声底',['−95 dBm','−86 dBm','−80 dBm'],1)];
    const fail=choose('failed','最近 10 次未获确认',['0','1','2','3','4']);
    const snr=power-noise,initial=snr>=30?9:snr>=18?5:snr>=8?2:0;
    const mcs=fail>=3?Math.max(0,initial-2):initial;
    const rate=phyRate({bw:20,nss:1,gi:.8,mcs});
    return {intro:'RSSI 用接收功率的 dBm 估值表示。接收信号强度相同，噪声越高，信噪比 SNR 越低。此处固定 Wi-Fi 6、20 MHz、1 条流、0.8 μs GI，观察一个简化的速率控制器。',
      stages:[['估计 SNR',snr+' dB','同一接收带宽下，信号功率与噪声功率之比转为分贝，可用两个 dBm 数相减。'],
        ['选择起点','MCS '+initial,'本例自定义阈值 8、18、30 dB，分别进入 MCS 2、5、9。低于 8 dB 只尝试 MCS 0，也可能失败。'],
        ['检查反馈','MCS '+mcs,'最近 10 次中至少 3 次未获确认，本例退 2 档，最低为 0。真实算法也会试探更高档位。']],
      stats:[['信噪比',snr+' dB'],['未确认',fail*10+'%'],['试发 PHY 速率',rateNumber(rate.mbps)+' Mbps']],
      formula:`${power} − (${noise}) = ${snr} dB。所选 MCS 每符号约 ${rateNumber(rate.data)} bit，除以 13.6 μs 得 ${rateNumber(rate.mbps)} Mbps。显示保留至多一位小数。`,
      note:'门限和回退策略为教学设定。协议没有规定 RSSI 对应的唯一 MCS。碰撞也会造成未确认。应对齐时间查看发射端重试、实际速率和接收端噪声，不能用一个信号值推断应用吞吐量。',
      sources:{'Linux Wireless · Minstrel 速率控制':'https://wireless.docs.kernel.org/en/latest/en/developers/documentation/mac80211/ratecontrol/minstrel.html','MathWorks · 误包率与信噪比':'https://www.mathworks.com/help/releases/r2023b/pdf_doc/wlan/wlan_ug.pdf#page=263'}
    };
  }
  if (id==='mu') {
    const response=choose('feedback','探测反馈',['完整','缺少 B','反馈已过期']);
    const batch=[1,4,10][choose('frames','每轮数据帧数',['1','4','10'],1)];
    const concurrent=!response,cost=200+batch*(concurrent?300:500),base=batch*500;
    return {intro:'假设两台手机的信道可分，且探测要花 200 μs。比较向 A、B 发送同一批数据时，信道探测开销能否被后续并发节省的时间抵消。',
      stages:[['NDPA','通知','AP 通过空数据包公告列出参与探测的终端。先核对双方通告的波束成形与反馈能力。'],
        ['NDP','训练','空数据包只提供物理层训练，不承载用户数据。接收端根据训练字段估计信道。'],
        ['反馈',response===1?'B 缺失':response?'已过期':'可用','终端回传压缩的波束成形信息。根据信道和时序，AP 还可能需要轮询其他终端。'],
        ['发送',concurrent?'并发':'分时','本例在两个反馈都可用且空间可分时才并发。反馈缺失或信道变化时回退分时。实际还可重新探测。']],
      stats:[['探测与反馈','200 μs'],['本轮耗时',cost+' μs'],['相比直接分时',budgetDelta(base-cost,'μs')]],
      formula:`分时 ${batch} × 500 = ${base} μs。加入探测为 200 + ${batch} × ${concurrent?300:500} = ${cost} μs。`,
      note:'时间是固定教学预算，未计重试和轮询差异。波束成形也能用于单用户。看到 NDPA、NDP 不能证明发生了多用户传输，还要核对后续 PPDU 的用户分配。',
      sources:{'MathWorks · 802.11ax 压缩反馈':'https://www.mathworks.com/help/wlan/ug/802-11ax-compressed-beamforming-packet-error-rate-simulation.html'}
    };
  }
  if (id==='ofdma') {
    const miss=choose('miss','终端 B',['收到触发','漏收触发','数据校验失败']);
    const size=[128,512,1024][choose('payload','每个终端的载荷',['128 B','512 B','1024 B'],1)];
    const dataBits=102*2*1/2,symbols=Math.ceil((16+size*8)/dataBits);
    return {intro:'固定 20 MHz，在 Basic Trigger 中指定 A、B 各用一个不同的 106-tone RU。两者使用单流 MCS 1。此例只估算上行数据符号时间。',
      stages:[['AP 调度','Trigger','Common Info 给出上行公共时长等参数。User Info 指明用户、RU、编码和 MCS。A、B 按各自 AID 匹配。'],
        ['终端准备',miss===1?'仅 A':'A + B','收到触发且满足发送条件的终端在短帧间隔后同步响应。漏收的终端不会自行占用所分配的 RU。'],
        ['并行上行','HE TB','受触发的终端按指定资源、时间与功率要求发送。AP 依据各 RU 的接收结果进行解码。'],
        ['确认',miss?'仅 A 成功':'两者成功',miss===1?'B 未发送，AP 可再次调度。':miss?'B 的报文没有得到成功确认，后续另行补发。':'示例由 AP 以 Multi-STA Block ACK 确认两台终端。']],
      stats:[['每 RU 数据子载波','102'],['每用户符号数',symbols],['交付载荷',(miss?1:2)*size+' B']],
      formula:`102 × 2 bit × 1/2 = 102 bit/符号。⌈(16 + 8 × ${size}) ÷ 102⌉ = ${symbols}，按 1.6 μs GI 计算，数据时间 ${Number((symbols*14.4).toFixed(1))} μs。`,
      note:'模型使用 16 个服务位，略去帧头、前导码、编码填充、触发与响应开销。未收到响应与收到坏帧都可能只确认 A，需核对各终端收发和 PHY 解码记录。随机接入 RU 与这里的定向分配分开判断。',
      sources:{'MathWorks · HE TB 上行':'https://www.mathworks.com/help/wlan/ug/802-11ax-packet-error-rate-simulation-for-uplink-trigger-based-format.html','Aruba · 802.11ax 帧交换':'https://www.arubanetworks.com/assets/wp/WP_802.11AX.pdf#page=18'}
    };
  }
  if (id==='wide') {
    const busy=choose('busy','受干扰的 20 MHz',['无','主信道','第 2 块','第 3 块','第 4 块'],2);
    const can=choose('can','允许的模式',['连续带宽','允许单块打孔'],1);
    const usable=!busy?80:busy===1?0:can?60:busy===2?20:40;
    return {intro:'以 Wi-Fi 7 的 80 MHz 单用户传输为例。第一块为主 20 MHz，允许打孔时假定双方支持所选非主信道单块打孔模式。对照只用包含主信道的连续带宽时能保留的频谱。',
      stages:[1,2,3,4].map(i=>[i===1?'主信道':'第 '+i+' 块',busy===i?'受干扰':usable&&(can||i<=usable/20)?'使用':'闲置','每块 20 MHz。主信道忙时，本例推迟整个发送，不通过打孔绕过主信道。']),
      stats:[['标称带宽','80 MHz'],['参与发送',usable+' MHz'],['频谱占比',usable*1.25+'%']],
      formula:`使用 ${usable/20} 块 × 20 MHz = ${usable} MHz。${usable===60?'名义上仍是 80 MHz 信道，屏蔽其中一块。':''}`,
      note:'前导码打孔在 802.11ax 已有受限形式，802.11be 扩展使用场景。可用模式受带宽、主信道和能力限制。应核对实际 PPDU 的信令。频谱占比无法直接换算成吞吐量，也不同于把多个 RU 分给同一用户。',
      sources:{'MathWorks · 802.11be 与前导码打孔':wifi7Source,'MathWorks · EHT 波形':'https://www.mathworks.com/help/wlan/ug/802-11be-waveform-generation.html'}
    };
  }
  if (id==='rsn') {
    const profile=choose('network','接入场景',['家庭 WPA2','企业 802.1X','公共 OWE','传统开放']);
    const failure=choose('failure','示例交换',['正常','关键响应超时']);
    const protectedLink=profile!==3,enterprise=profile===1;
    const before=['终端与网络已有共享凭据，本例通过 WPA2-Personal 接入。','关联后先通过 EAPOL 承载 EAP。终端、作为认证方的 AP 和后端认证服务配合验证身份。成功后双方获得密钥材料。','Opportunistic Wireless Encryption 在关联阶段协商加密所需的密钥材料，无需口令。','本例没有链路层加密，也不进行四次握手。网页认证属于更上层的流程。'][profile];
    const stages=[['关联',profile===2?'OWE':profile===3?'开放':'RSN','检查 Beacon 与 Association Request 中的安全能力是否匹配，再看响应状态。本例四条路径均以 5 GHz 为背景。'],
      [enterprise?'802.1X / EAP':'接入条件',['PSK','EAP 成功','不验身份','无保护'][profile],before]];
    if (protectedLink) stages.push(['消息 1','AP → STA','AP 发出 EAPOL-Key 消息，提供本次协商的随机数。'],
      ['消息 2','STA → AP','终端回送自己的随机数和完整性校验信息，供 AP 核对。'],
      ['消息 3','AP → STA','AP 确认协商，交付受保护的组密钥等信息。终端检查消息后处理密钥。'],
      ['消息 4',failure?'未收到':'STA → AP',failure?'假设 AP 等不到最后确认。可能重试或断开，单侧抓包缺一帧也可能是漏收。':'终端确认收到。还需查看后续受保护数据，才能确认业务已通。']);
    else stages.push(['数据',failure?'未见响应':'可收发','未启用 802.11 数据加密。应用层仍可独立使用加密连接。']);
    return {intro:'用同一个 5 GHz 场景对比四种接入要求。上方的收发过程单独核对企业和 OWE 报文。',stages,
      stats:[['链路层加密',protectedLink?'协商启用':'无'],['四次握手',!protectedLink?'不使用':failure?'待确认':'完成'],['接入结果',failure?'未证实':'示例连通']],
      formula:before,
      note:'企业示例选择支持密钥派生的 EAP 方法。OWE 能给无线链路加密，无法单独证明热点身份。只看到 SSID、EAP 成功或关联成功，都不能推断后续数据已经成功交付。',
      sources:{'RFC 3748 · EAP 角色':'https://www.rfc-editor.org/rfc/rfc3748.html#section-1.2','RFC 8110 · OWE':'https://www.rfc-editor.org/rfc/rfc8110.html#section-4','Cisco · 四次握手':'https://www.cisco.com/c/dam/en/us/td/docs/wireless/controller/technotes/8-5/cisco-enterprise-mobility-design-guide-8-5.pdf#page=203'}
    };
  }
  if (id==='mlo') {
    const mode=choose('radio','两条链路的工作方式',['STR','NSTR','EMLSR']);
    const busy=choose('busy','6 GHz 可用时刻',['0 μs','400 μs','900 μs']);
    const channel=[0,400,900][busy],start=Math.max(channel,mode===0?0:mode===1?600:700);
    return {intro:'假设终端已在 5 GHz 发送上行数据，持续 600 μs。AP 还要通过 6 GHz 给它发送 400 μs 下行数据。切换无线能力，比较两次方向相反的交换何时完成。',
      stages:[['5 GHz 发',600,'先取得 5 GHz 的发送机会。这里每段时长已经包含各自数据交换的固定预算。'],
        ['6 GHz 收',400,['Simultaneous Transmit and Receive。链路对允许一发一收，第二条链路一旦可用即可开始。','Non-STR。所选链路对不能在一条发射时同时在另一条接收。本例等到上行结束。不能据此推断所有同向并发也禁止。','Enhanced Multi-Link Single-Radio。终端在多个链路监听初始控制帧，主无线资源一次集中用于一条链路。这里另设 100 μs 的恢复和切换预算。'][mode]]],
      starts:[0,start],unit:'μs',parallel:true,stats:[['6 GHz 开始',start+' μs'],['重叠',Math.max(0,Math.min(400,600-start))+' μs'],['全部结束',Math.max(600,start+400)+' μs']],
      formula:`6 GHz 起点 = max(信道可用 ${channel}, 设备可用 ${[0,600,700][mode]}) μs。总时间 = max(600, ${start} + 400) μs。`,
      note:'以信道可用时刻代替完整退避。切换预算为假设，不代表协商值。第二条链路长时间繁忙时，STR 也无法并发。核对关联中的多链路能力、模式通知和跨链路对时后的收发记录，仅有两个频段的信标不足以判断。',
      sources:{'MathWorks · STR、NSTR 与 EMLSR':wifi7Source,'STR 与 EMLSR 性能研究':'https://arxiv.org/abs/2501.04149'}
    };
  }
  throw new RangeError('Unknown case '+id);
}

function studyCase(id,s={}) {
  const controls=[];
  return {...makeCase(id,s,controls),controls};
}
