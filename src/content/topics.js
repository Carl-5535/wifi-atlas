// 学习目录按机制组织，时间轴继续保留每代的代表性技术。
const syllabus = [
  ['access','网络发现与接入','home','手机怎样认出一个网络，又怎样加入它？',['tsf','bss','mbssid','legacy','compat','fils']],
  ['discovery','6 GHz 发现','waves','在哪些信道上听，收到什么信息才能确认目标？',['psc','rnr','fd','upr']],
  ['security','安全与认证','shield','从入网凭据到数据保护，分清身份验证与加密。',['rsn','wpa2','wpa3','dot1x','owe','fourway','pmf','dpp','passpoint','privacy']],
  ['mobility','漫游与切换','roam','手机何时换接入点，怎样减少中断？',['roam','neighbor','btm','ft','pmksa']],
  ['spectrum','频段与信道','bandwidth','从频段和可用带宽，到选信道与切换。',['overlap','band5','band6','dual','bond','wide','bw320','puncture','acs','dfs','csa','afc']],
  ['contention','信道竞争与优先级','csma','先判断忙闲，再看哪台设备、哪个队列先发。',['cca','csma','rts','qosmap','edca','txop']],
  ['reuse','干扰与空间复用','color','认出邻居之后，什么时候能同时发？',['interference','color','obss','mapc']],
  ['resource','多用户调度','chip','多台设备怎样分享频率和时间？',['ofdma','mru','bsr','trigger','ulpower','uora','fairness']],
  ['power','省电与唤醒','twt','谁替手机存消息，手机醒来怎样取？',['tim','pspoll','uapsd','twt','rtwt','smps','wur']],
  ['spatial','天线与空间传输','layers','多根天线怎样提高覆盖或同时发送多份数据？',['siso','mimo','nss','stbc','csi','sounding','beam','mu']],
  ['links','多链路与可靠性','mlo','多条链路怎样分工，如何衡量可靠性？',['mlo','tidmap','emlsr','uhr']],
  ['modulation','调制与编码','grid','比特怎样加上冗余，再变成可传输的符号？',['dsss','cck','ofdm','qam64','qam256','qam1024','qam4096','fec','interleave','dcm','ehtdup']],
  ['propagation','信号与传播','pulse','信号在路上怎样变化，接收机怎样还原它？',['budget','pathloss','fading','preamble','equalizer','cfo','evm','gi']],
  ['delivery','帧、聚合与交付','layers','从寻址、打包到确认，跟踪丢失的数据如何补齐。',['macaddr','fcs','retry','amsdu','ampdu','addba','blockack','reorder','multicast','gcr']],
  ['rate','速率与性能','speed','对照标称速率、实际交付和速率调整。',['mcs','phy','throughput','autorate']],
  ['location','组网、定位与感知','locate','设备怎样发现彼此、转发数据和测量周围环境？',['mesh','hwmp','direct','aware','ftm','ranging','sensing']]
];

// 简称、标题、原理、读图提示、关联的时间轴节点、检索别名
const protocolTopics = {
  ...Object.fromEntries(Object.entries(extraLessons).map(([id,p])=>[id,extraTopic(p)])),
  roam:['漫游','切换接入点与 BSSID','手机持续评估原连接。即使网名相同，换到另一个接入点也要重新建立关联。改变两个接入点的信号，看手机会留在原处还是尝试切换。','在同一网络中，终端可继续使用原接入点，或选择另一个 BSSID 重新关联。用重关联请求中的原 AP 地址、响应中的状态码以及后续数据帧核对切换是否完成。触发条件由终端策略决定。',['n','ac','ax','axe','be','bn'],'802.11k 802.11v 802.11r kvr 11k 11v 11r FT BTM 漫游断音 roam neighbor report 快速过渡'],
  rts: ['RTS/CTS','隐藏节点与信道预约','A 和 B 都能听到 AP，却可能听不到彼此。比较开启和关闭 RTS/CTS 时的碰撞次数、预约开销和应用吞吐量。','RTS（请求发送）和 CTS（允许发送）是两种控制帧。发送方先按 CSMA/CA 竞争信道，赢得机会后发出 RTS。AP 回送 CTS，旁听到 CTS 的终端根据 Duration 更新网络分配向量（NAV），在预约期内推迟发送。RTS 也可能碰撞。实际网络中是否启用保护，还取决于帧长、设备策略和信道条件。',['legacy','n','ac','ax','be'],'RTS/CTS RTS CTS RTSCTS Request to Send Clear to Send 隐藏节点 隐藏终端 隐蔽站 Hidden Node Hidden Terminal 预约 虚拟载波侦听 NAV Duration 碰撞 吞吐量'],
  csma: ['CSMA/CA','载波侦听与冲突避免','终端只在信道空闲时倒数。改变终端数量和初始退避值，逐时隙检查冻结、碰撞与重传。','终端通过物理载波侦听和虚拟载波侦听（NAV）判断信道忙闲。需要退避时，它从 0 到 CW 的整数中随机选一个，只在满足等待条件后的完整空闲时隙里递减。别的终端占用信道时，保留剩余计数。发送失败的一方扩大竞争窗口，重新抽取退避值。',['n','ac','ax','be'],'CSMA/CA CSMACA CSMA CA DCF 竞争窗口 CWmin CWmax 碰撞 冻结 随机退避 重传 ACK DIFS backoff contention 吞吐量'],
  throughput: ['Throughput','吞吐量与逐项损耗','同样的连接速率，应用每秒能收到多少数据？用同一批报文，逐项加入封装、信道等待、确认和重传，再看真正留给应用的部分。','吞吐量取决于统计哪些字节，以及传完这些字节用了多长时间。每台终端交付八份不重复的 MSDU。先算 MAC 层有效吞吐量，再只统计交给应用的载荷。选择 CSMA/CA 后，所有终端共享信道，合计吞吐量按整轮交付的总比特数除以总耗时计算。PHY Rate 已经计入调制、编码率和保护间隔，无需再次扣除。',['n','ac','ax','axe','be'],'Throughput Goodput PHY Rate 有效吞吐量 实际吞吐量 应用层 速率损耗 开销 UDP TCP ACK A-MSDU A-MPDU Block ACK 重传 丢包 空口效率'],
  amsdu: ['A-MSDU','报文聚合','把多个上层报文装进同一个 MAC 帧，能省下重复的帧头和确认。要是中间一个报文出错，其他报文还能留下吗？','MAC 从上层接收的每份数据叫 MSDU。A-MSDU 把多份 MSDU 放入同一个 MPDU 的帧体，共用外层 MAC 头、序列号和帧校验序列（FCS）。本例的发送端、接收端和业务标识 TID 相同。接收端看到 QoS Control 中的 A-MSDU Present 标志后，按子帧头逐份拆出数据。',['n','ac','ax','be'],'Aggregate MAC Service Data Unit A-MSDU 聚合帧 子帧 帧聚合 报文聚合 吞吐量 丢包 重传 FCS'],
  ampdu: ['A-MPDU','多帧聚合','一次占用信道，连续发送多个能单独校验的 MAC 帧。点选一个或多个出错位置，观察接收端留下了哪些帧、发送端需要补发哪些帧。','带有 MAC 头、帧体和 FCS 的完整帧叫 MPDU。A-MPDU 在每个 MPDU 前放置分隔符，让接收端在同一个物理层传输单元（PPDU）中找到各帧的边界。每帧独立校验，接收端用 Block ACK 一次报告多个序列号的接收状态。',['n','ac','ax','be'],'Aggregate MAC Protocol Data Unit A-MPDU 帧聚合 多帧聚合 报文聚合 Delimiter PPDU FCS 吞吐量 丢包 选择性重传'],
  blockack: ['Block ACK','块确认与选择性重传','接收端用一张位图告诉发送端哪些 MPDU 已经收到。点选出错的报文，看位图、补发队列和有效吞吐量一起变化。','这里假设双方已通过 ADDBA 为同一 TID 建立块确认会话，使用即时压缩块确认。位图从起始序列号 SSN 开始编号，位 i 对应 (SSN + i) mod 4096。在已发送的范围内，1 表示已确认，0 表示尚未确认。一个 MPDU 即使装有多个 MSDU，也只占一个确认位。',['n','ac','ax','be'],'BlockAck Block ACK BA BAR ADDBA 块确认 块应答 批量确认 压缩位图 bitmap 起始序列号 SSN 重传窗口 丢包 选择性重传 吞吐量'],
  mcs: ['MCS','调制与编码方案','MCS 10 和 11 都采用 1024-QAM。切换两档，对比编码率、每符号信息量和理论速率。','MCS 是调制方式与编码率的组合索引。提高调制阶数会让星座点靠得更近，提高编码率则会减少纠错冗余。信道条件变差时，发送端可以降低 MCS，减少重传。这里展示 Wi-Fi 6 和 Wi-Fi 7 的常规档位，不含双载波调制或重复传输。',['ax','axe','be'],'Modulation and Coding Scheme MCS 0 MCS 11 MCS 13 BPSK QPSK QAM 码率 编码率 星座图'],
  gi: ['GI','保护间隔','同一份信号沿不同路径到达，晚到的回波可能混入下一个符号。改变保护间隔，观察接收机在哪一段时间取样，以及速率如何变化。','发送端把有效符号的末尾复制到开头，形成循环前缀（CP）。接收机跳过前缀，对后面 12.8 μs 的信号做 FFT。只要取样窗口内的各条路径都来自同一符号，延迟的副本就相当于这个符号的循环移位。',['ax','axe','be'],'Guard Interval GI 循环前缀 CP FFT 多径 回波 保护时间 符号间干扰 ISI'],
  nss: ['NSS','空间流数量','并行流数受收发链和信道条件共同限制。固定 AP 四条发射链，减少终端接收链，对比八份数据的发送轮数。','NSS 表示同一时间、同一频率资源上传输的独立数据流数。发送端可以把一条流加权后送到多根天线。接收端要从叠加信号中分离多条流，还需要足够多的独立信道。这里看单个用户，MU-MIMO 则可以把空间流分给不同用户。',['n','ac','ax','axe','be'],'Number of Spatial Streams SS 空间流数 射频链 MIMO 信道秩 1x1 2x2 4x4'],
  phy: ['PHY Rate','物理层速率计算器','将每个 OFDM 符号的信息量除以符号时长，得到物理层速率。保持其他参数不变，切换带宽或保护间隔，复算默认的 1201 Mbps。','这里计算单链路、单用户占用完整连续信道时的数据字段速率，假设各流采用相同 MCS，不使用打孔、双载波调制或重复传输。前导码、帧头、信道竞争、确认和重传都会占用空口时间，因此应用吞吐量通常更低。',['ax','axe','be'],'PHY Rate 速率计算器 协商速率 连接速率 链路速率 理论速率 吞吐量 MCS GI NSS HE EHT Mbps 1201'],
  ofdm: ['OFDM','正交频分复用','把一串数据分给许多子载波，让它们在同一个符号里并行传输。相邻子载波的频谱会重叠，接收机如何分开它们？','发送端先把比特映射成星座点，用 IFFT 把各子载波合成时域波形，再加上循环前缀。接收端去掉前缀，用 FFT 取回各频点的符号，并借助导频跟踪相位变化。OFDMA 进一步规定哪些子载波交给哪些用户。',['n','ac','ax','axe','be'],'Orthogonal Frequency Division Multiplexing FFT IFFT 子载波 正交 导频 保护间隔 GI 循环前缀 CP 频偏 多径 干扰'],
  ofdma: ['OFDMA','正交频分多址','把 OFDM 的子载波按规则组成资源单元（RU）。接入点可以把不同 RU 分给多台终端，让它们在同一段时间里各用一部分频率。','许多终端都只有短报文时，一次调度可以省去多次单独传输的开销。只有一个大文件要传时，整段信道给一个用户可能更合适。划分 RU 本身不会提高单流峰值，实际收益还取决于填充、触发和确认开销。',['be'],'Orthogonal Frequency Division Multiple Access RU Resource Unit 资源单元 HE-SIG-B Basic Trigger 触发帧 HE TB PPDU 上行 下行 OFDMA RA UORA 随机接入 MCS 速率'],
  mu: ['MU-MIMO','多用户多输入多输出','两台终端可以在同一时刻、同一组子载波上传输不同数据。接入点利用它们到各根天线的信道差异，把不同用户的空间流分开。','Wi-Fi 5 引入下行 MU-MIMO，Wi-Fi 6 增加上行 MU-MIMO。下行由接入点在发送前做预编码，上行由接入点在接收时分离信号。可用空间流数还受射频链数、终端能力和信道独立性限制。',['ax','axe','be'],'Multi User MIMO MUMIMO 多用户 空间复用 波束成形 Beamforming Sounding 信道探测 CSI NDPA NDP BFRP 反馈 预编码 MU-RTS 上行 下行 空间流 HE MU PPDU SU-MIMO'],
  ftm: ['802.11mc','FTM 精细时间测量','手机可以用 Wi-Fi 信号的往返时间（RTT）估算自己离接入点有多远。手机是测距发起方（Initiator），接入点是应答方（Responder）。','FTM（Fine Timing Measurement）纳入了 IEEE 802.11-2016。单次测距得到的是距离。要估算平面位置，可以结合多个已知位置的接入点及其测距结果。墙面反射、遮挡和时间戳误差都会影响结果。',[],'IEEE 802.11mc 11mc FTM Wi-Fi RTT Fine Timing Measurement Responder Initiator Extended Capabilities ExtCap IE 127 Bit 70 Bit 71 室内定位 测距 应答方 发起方'],
  psc: ['PSC','优先扫描信道','在同一个 80 MHz 频块中，先选 5 号，再选 9 号。比较主信道的位置和下方的优先扫描清单。','PSC 从 CH 5 起每隔 80 MHz 取一个。这里使用完整的 1 200 MHz 示例频谱，共 15 个。当地只开放 5925–6425 MHz 时只剩前 6 个，实际可用范围由当地法规和设备能力决定。非 PSC 也可能通过 RNR 等方式被发现。',['axe','be'],'Preferred Scanning Channel 优先扫描信道列表 PSC List Fast Passive Scan 快速被动扫描 主信道'],
  rnr: ['RNR','精简邻居报告','切换网名和邻居通告，看看 5 GHz 信标能提前告诉手机哪些信息。','RNR 是信息元素，编号为 201（0xC9）。报告可包含工作类别、信道和邻居信息。同一台路由器的两个频段各有自己的 BSSID，不同 SSID 也能被通告。报告还可列出已知目标信标时刻的其他邻居。同名、异名或关闭 MLO 都不能单独证明是否存在 RNR。',['axe','be'],'Reduced Neighbor Report 带外发现 IE 201 TBTT 同一台路由器 多频段'],
  fd: ['FILS Discovery','快速发现帧','FILS Discovery（FD）是一种公共动作帧。手机用接入点地址（BSSID）和短标识（Short SSID）或完整网名（SSID）筛选目标。本例只被动监听，FD 缺少完整安全信息，等同一接入点的信标（Beacon）补齐。','FD 占用的空口时间通常较短。即使 FD 写了完整网名，也要检查安全和能力信息是否足够。这里的 FILS 指发现阶段，后续认证方式由双方支持的安全方案决定。',['axe','be'],'FD FILS 带内发现 Fast Initial Link Setup Short SSID 等信标'],
  upr: ['UPR','主动广播探测响应','UPR 是接入点主动广播的 Probe Response。手机无需先发 Probe Request。核对完整网名（SSID）和接入点地址（BSSID）后，如果响应包含所需安全、能力和工作参数，就能直接开始认证。','相同发送间隔和速率下，UPR 通常比 FD 占用更多空口时间。接入所需信息可以从响应取得，信标仍按自己的周期发送。要判断响应是否由接入点主动发出，还要核对相邻帧和请求记录。',['axe','be'],'Unsolicited Broadcast Probe Response UBPR 带内发现 主动探测响应 等信标'],
  dfs: ['DFS','动态频率选择','先固定主信道 36 号，对比 80 和 160 MHz。再保持 80 MHz，把主信道换到 52 号。本例假设 52～64 号需要检查雷达，具体范围取决于当地规定。','判断一个宽信道是否涉及 DFS，要查看整个占用范围。信道可用性检查（CAC）的时长取决于频率和监管域。这里假设没有可复用的预检查结果。',['ac','ax'],'CAC 雷达 避让 Dynamic Frequency Selection'],
  csa: ['CSA','信道切换公告','这里假设手机能用新信道，也听到所有信标。点「下一帧」跟着倒计时换台，再试 Count = 0，看它和没收到公告有什么区别。','802.11h 引入了 CSA。接入点可能因为 DFS 检测到雷达而换信道，也可能为了减轻干扰而主动切换。CSA 用来通知终端跟随接入点。仅凭这条公告无法确定切换原因，也无法确认每个终端都已跟上。',['ac','ax'],'Channel Switch Announcement IEEE 802.11h 信道切换通知 换信道 切信道 换频 倒计时 频谱管理 TBTT IE 37 Channel Switch Mode New Channel Number Channel Switch Count'],
  acs: ['ACS','自动信道选择','接入点可依据频谱调查等数据评估候选信道。ACS 是设备侧选频策略，具体算法由实现决定。','固定信道直接指定主信道。随机选取只在候选中抽取，可能重复。ACS 会参考测量结果，实际还可能考虑噪声、相邻信道、带宽和 DFS 等约束。',['n','ac','ax'],'Automatic Channel Selection 自动选频 随机选频'],
  bss: ['SSID / BSS','网络名称与基本服务集','SSID 是网络名称。基础设施网络中的每个 BSS 有自己的标识 BSSID。一台无线电可用多个虚拟接入点（VAP）承载多个 BSS。','同一 SSID 可由不同的 BSSID 提供。手机列表常合并同名网络，所以列表中的名称数、BSS 数和物理无线电数可能各不相同。隐藏名称也不会关闭 BSS。',['legacy','g'],'VAP BSSID 虚拟接入点 服务集'],
  mbssid: ['MBSSID','多 BSSID 通告','同一信道的多个 BSS 可以共用一组 Beacon。发送 BSSID 在其中携带其他非发送 BSSID 的配置摘要。','Multiple BSSID 元素让终端从一组信标恢复多个配置。非发送 BSSID 仍然存在，各自保留身份和安全参数。示意未使用增强型多 BSSID 的轮播机制。',['ax','axe'],'Multiple BSSID EMA 多 SSID'],
  legacy: ['802.11b','传统速率与空口时间','同样大小的数据以更低速率发送，会占用更长的空口时间。2.4 GHz 上的 802.11b 传统速率为 1、2、5.5 和 11 Mbps。','Supported Rates 与 Extended Supported Rates 一起描述传统速率集。Basic 标记表示加入该 BSS 必须支持的速率。去掉传统速率可能影响旧设备。仅看无线芯片能力无法判断当前 BSS 的通告。',['ab','g'],'legacy_rates basic rates supported rates DSSS CCK 低速率'],
  wpa2: ['WPA2-PSK','预共享密钥认证','在个人网络中，接入点和终端预先拥有相同的凭据。关联后，双方通过四次握手确认密钥并建立会话保护。','读 RSN 元素时应分开看认证与密钥管理方式（AKM）、单播套件和组播套件。常见的 WPA2 个人网络组合为 PSK 和 AES-CCMP。',['g','n'],'AES CCMP Personal WPA2 PSK 四次握手'],
  wpa3: ['WPA3-SAE','对等实体同时认证','WPA3 个人网络使用 SAE。双方在关联前完成 Commit 和 Confirm 交换，关联后仍要进行四次握手。','6 GHz 个人口令网络使用 SAE、H2E 和必需的 PMF。H2E 是 SAE 的密码元素生成方式。SAE-EXT-KEY 是另一种 AKM 标识，不能从它直接推断数据加密套件。',['ax','axe','be'],'Personal H2E SAE-EXT-KEY Hash-to-Element'],
  rsn: ['RSN','读懂安全套件','RSN 信息元素把组数据套件、成对数据套件、认证与密钥管理方式以及安全能力分别通告。先读每个字段，再判断终端是否有兼容的组合。','CCMP 和 GCMP 是数据保护套件。CCMP 通常指 CCMP-128，另有 CCMP-256、GCMP-256 等选项。仅凭 6 GHz 或 WPA3 标签无法确定使用了哪种套件。Beacon 给出候选，实际选择还要核对关联过程。',['n','ax','be'],'RSNE AES GCMP CCMP-256 GCMP-256 密码套件 AKM pairwise group cipher'],
  pmf: ['PMF','受保护的管理帧','连接建立后，PMF 能保护解除认证、解除关联等管理帧。终端能否加入网络，还取决于接入点是否要求启用 PMF。','查看 RSN Capabilities 中的 MFPC（具备能力）和 MFPR（要求启用）。PMF 必需时客户端也要支持。普通 Beacon 不会仅因开启 PMF 就全部加密。',['ax','axe','be'],'802.11w MFPC MFPR Protected Management Frames']
};
const chapters = {};
for (const section of syllabus) {
  for (const id of section[4]) {
    chapters[id] = section;
    const extra = protocolTopics[id];
    if (extra) features[id] = [extra[0],extra[1],section[1],extra[2],extra[3]];
    else features[id][2] = section[1];
  }
}
const courseOrder = syllabus.flatMap(section => section[4]);
const stageTopics = id => timeline.filter(g=>g.features.includes(id) || protocolTopics[id]?.[4].includes(g.id));

const reading = {
  timeUnit:extraRefs.beacon,
  hidden: ['INET · 隐藏节点实验','https://inet.omnetpp.org/docs/showcases/wireless/hiddennode/doc/index.html'],
  duration: ['IEEE 802.11 工作组 · RTS 与 CTS 帧格式','https://www.ieee802.org/11/Documents/DocumentArchives/1996_docs/1196079R2_scan.pdf#page=4'],
  dcf: ['DCF 信道接入','https://www.nsnam.org/docs/models/html/wifi-design.html'],
  cw: ['竞争窗口与退避计数','https://github.com/nsnam/ns-3-dev-git/blob/master/src/wifi/model/txop.cc'],
  ifs: ['IEEE 802.11 帧间隔示例','https://www.ieee802.org/1/files/public/docs2008/avb-phkl-802-11-qos-overview-0811-1.pdf#page=7'],
  snap: ['LLC / SNAP · RFC 1042','https://www.rfc-editor.org/rfc/rfc1042.html'],
  ipv4: ['IPv4 · RFC 791','https://www.rfc-editor.org/rfc/rfc791.html#section-3.1'],
  udp: ['UDP · RFC 768','https://www.rfc-editor.org/rfc/rfc768.html'],
  tcp: ['TCP · RFC 9293','https://www.rfc-editor.org/rfc/rfc9293.html#section-3.1'],
  macFrame: ['MSDU 与 MPDU 结构','https://www.mathworks.com/help/wlan/gs/wlan-mac-frame-structure.html'],
  baMap: ['Block ACK 位图与起始序列号','https://www.mathworks.com/help/wlan/ref/wlanmacframeconfig.html'],
  aggregation: ['帧聚合与选择性重传','https://community.cisco.com/legacyfs/online/legacy/1/1/3/68311-white_paper_c11-427843_v1.pdf#page=16'],
  rate: ['Wi-Fi 6 / 7 速率表','https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/212892-802-11ac-wireless-throughput-testing-and.html'],
  mcs: ['EHT 调制和编码率','https://www.mathworks.com/help/wlan/ref/wlanehtrecoveryconfig.html'],
  mimo: ['空间复用原理','https://www.mathworks.com/help/comm/ug/what-is-mimo.html'],
  ofdm: ['OFDM 符号与子载波','https://helpfiles.keysight.com/csg/89600B/Webhelp/Subsystems/wlan-ofdm/content/ofdm_80211-overview.htm'],
  he: ['802.11ax 符号与保护间隔','https://www.cisco.com/c/en/us/products/collateral/wireless/white-paper-c11-740788.html'],
  ru: ['RU 分配与混合传输','https://www.mathworks.com/help/wlan/ug/802-11ax-downlink-ofdma-and-multi-user-mimo-throughput-simulation.html'],
  sounding: ['信道探测与压缩反馈','https://www.mathworks.com/help/wlan/ug/802-11ax-compressed-beamforming-packet-error-rate-simulation.html'],
  trigger: ['上下行多用户帧交换','https://www.arubanetworks.com/assets/wp/WP_802.11AX.pdf#page=18'],
  ftm: ['FTM 时序与往返时间计算','https://pmc.ncbi.nlm.nih.gov/articles/PMC7731165/'],
  csa: ['CSA 字段定义','https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L925-L938'],
  discovery: ['Cisco · 6 GHz 网络发现','https://blogs.cisco.com/networking/something-new-ap-discovery-methods-for-6ghz-wi-fi-part-2'],
  eid: ['Linux · 802.11 信息元素编号','https://github.com/torvalds/linux/blob/master/include/linux/ieee80211.h'],
  security: ['Cisco · 6 GHz 认证和 PMF','https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/220712-configure-and-verify-wi-fi-6e-wlan-layer.html'],
  dfs: ['Linux Wireless · DFS 与 CAC','https://wireless.docs.kernel.org/en/latest/en/developers/dfs/etsi.html'],
  fields: ['Wireshark · 802.11 字段定义','https://github.com/wireshark/wireshark/blob/master/epan/dissectors/packet-ieee80211.c'],
  bits: ['Linux · 802.11 位定义','https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h']
};
