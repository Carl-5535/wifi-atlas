// Search stays available before the full protocol readers load.
const trailKeywords={
  psc:'Preferred Scanning Channel 扫描表',ftm:'Follow Up Dialog Token 时钟偏差 RTT',
  csa:'ECSA 扩展信道切换 Channel Switch Wrapper',dfs:'CAC NOP 雷达',mbssid:'EMA Profile Periodicity Non-Inheritance 配置继承',
  obss:'Spatial Reuse Parameter Set Non-SRG',acs:'干扰权重',bw320:'Disabled Subchannel Bitmap 频块',mru:'EHT-SIG 分配索引 47 STA-ID 用户顺序',
  compat:'ERP Use Protection NonERP Present',legacy:'Membership Selector 成员资格',edca:'虚拟碰撞 内部碰撞 EDCAF',
  rts:'NAV CTS Timeout',twt:'广播 TWT Broadcast TWT',uapsd:'EOSP More Data 服务期 QoS Null',
  dsss:'Barker 巴克码 DBPSK 差分解调',cck:'DQPSK 码字 相位',ofdm:'ICI CFO 频率泄漏 加窗',
  qam64:'EVM 误差矢量幅度',qam256:'EVM 相位误差',qam1024:'EVM 均方根',qam4096:'EVM 星座归一化',
  mimo:'信道矩阵 空间解码 秩',gi:'HE-LTF Radiotap',mcs:'Minstrel 探测速率',throughput:'有线瓶颈 排队时延',
  mapc:'Co-TDMA Co-SR 协调开销',uhr:'截止时间 超期率 尾时延',
  wpa2:'PSK M1 M2 M3 M4',wpa3:'RSNXE Hash-to-Element H2E SAE Commit Confirm',
  fourway:'EAPOL-Key Replay Counter Key Information',pmf:'MMIE BIP 管理帧保护 解除认证',
  amsdu:'子帧填充 两层聚合',ampdu:'MPDU Delimiter CRC-8 分隔符 重传范围',
  blockack:'Multi-TID BA 256 位图 多 TID',ofdma:'Multi-STA BA Multi-STA Block Ack HE SIG-B 多站确认',
  mu:'HE MIMO Control 压缩反馈 量化角度',tidmap:'TID-to-Link Mapping',mlo:'Per-STA Profile',emlsr:'EML Operating Mode',
  bss:'VHT MCS Map 基本速率',ft:'FTIE MDIE Over-the-DS Over-the-Air 移动域'
};

// Each observation is a fixed example. Live controls and measurement state are independent.
const sampleSources={
  ...extraRefs,
  psc:['Cisco · 6 GHz PSC 与扫描','https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9166-series-access-points/220526-configure-and-verify-wi-fi-6e-band-opera.pdf#page=24'],
  rnrBits:['Linux 6.12 · RNR BSS Parameters','https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L4879-L4885'],
  fdControl:['802.11-2020 图 9-900 · 实现注释与位号','https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#2983'],
  uprFrame:['hostapd · 主动广播模板','https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2e360ea6dd30b6be11e31145f83993f5cebe1b9a/src/ap/beacon.c#1221'],
  wifi7:['MathWorks · 802.11be 信道与多链路','https://www.mathworks.com/help/wlan/ug/overview-of-wifi-7-or-ieee-802-11-be.html'],
  acs:['Linux Wireless · ACS 算法','https://wireless.docs.kernel.org/en/latest/en/users/documentation/acs.html'],
  freq:['Linux 6.12 · 信道编号与频率','https://github.com/torvalds/linux/blob/v6.12/net/wireless/util.c#L69-L106'],
  ht:['MathWorks R2023b · HT 信道','https://www.mathworks.com/help/releases/r2023b/pdf_doc/wlan/wlan_ref.pdf#page=372'],
  dsss:['Keysight · DSSS 和 CCK 调制表','https://helpfiles.keysight.com/csg/89600B/Webhelp/Subsystems/wlan-dsss/content/dsss_about_datamodfmt.htm'],
  roaming:['Cisco · 802.11k/v/r 帧交换','https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/221671-understand-802-11r-11k-11v-fast-roams-on.html'],
  bn:['IEEE TGbn · P802.11bn 项目范围','https://www.ieee802.org/11/PARs/P802.11bn_PAR.pdf'],
  mruRef:['MathWorks · 20 MHz 分配索引 47','https://www.mathworks.com/help/wlan/ug/802-11be-transmitter-measurements.html'],
  mapcRef:['IEEE TGbn · 协调分时动议','https://www.ieee802.org/11/email/stds-802-11-tgbn/msg00735.html']
};
// English term, deployment context, reproducible example, limits, source key.
const observationNotes={
  ...Object.fromEntries(Object.entries(extraLessons).map(([id,p])=>[id,extraExample(p)])),
  psc:[
    'Preferred Scanning Channel',
    '6 GHz 的优先扫描信道按主 20 MHz 编号筛选。两端要支持同一频段，且当地允许使用。',
    '在首个 80 MHz 频块中，CH 5 = 5 + 16 × 0，中心频率为 5950 + 5 × 5 = 5975 MHz。改选 CH 9，整块中心仍为 CH 7。',
    'PSC 由编号判断。没有独立的 PSC 位。终端若只扫 PSC 可能错过非 PSC 主信道，需检查 RNR 和实际扫描轨迹。',
    'psc'
  ],
  rnr:[
    'Reduced Neighbor Report',
    'RNR 让设备先从已监听的信道了解邻居，最常见的是同一台路由器用 2.4 或 5 GHz 的信标通告自己的 6 GHz BSS。',
    '在 IE 201 中先看工作类别、信道和 TBTT 信息长度。若邻居 BSS Parameters 为 0x22，与 0x02 按位与为 0x02，表示同名。与 0x20 按位与为 0x20，表示该邻居有 UPR 提示。',
    '没有该子字段就不能读 B1、B5。RNR 属于发送提示的那一帧。还要转到目标信道确认网络是否仍在，是否真正发出发现帧。',
    'rnrBits'
  ],
  fd:[
    'Fast Initial Link Setup Discovery',
    '802.11ai 引入快速初始链路建立机制。这里用简短公共动作帧帮助终端在 6 GHz 选出候选网络。',
    '在 40 TU 选中动作字节 0x22，即十进制 34。控制字 63 18 按小端合为 0x1863，指示短标识和安全摘要。清除 B11 后 Length 从 7 变为 2，总片段从 50 B 变为 45 B。',
    '短标识只用于筛选。即使切换为完整网名，本例的安全摘要仍未说明采用哪种认证方式。需查看 Beacon 或 Probe Response 中的 RSN。',
    'fdControl'
  ],
  upr:[
    'Unsolicited Broadcast Probe Response',
    '6 GHz 上，AP 可在信标之间主动广播探测响应。终端被动监听，无须先发请求。',
    '在第 37 TU 开始监听，第 40 TU 就能从响应核对接入条件，共等 3 × 1.024 = 3.072 ms。字段 64 00 表示信标间隔 100 TU。',
    '检查同一 BSSID 多帧的时间差、Probe Request 和丢帧可能性。单帧目的地址为广播不能证明它是主动发送。',
    'uprFrame'
  ],
  ftm:[
    'Fine Timing Measurement',
    '802.11mc 对应的精细测时机制需要发起与应答两端配合。观察扩展能力和实际 FTM 交换。',
    '直线距离 6 m，单程传播 20 ns。从总时间 40040 ns 中扣除 40000 ns，得到 RTT 40 ns。距离估值为 40 × 0.30 ÷ 2 = 6 m。',
    '扩展能力 B70 只表示应答能力，B71 表示发起能力。无法从位值推断成功或精度。直达路径受阻时，绕行会引入正偏差。',
    'ftm'
  ],
  band6:[
    '6 GHz Band',
    'Wi-Fi 6E 把 802.11ax 扩展到 6 GHz。频段开放范围、发射功率与设备能力决定实际可选频道。',
    '完整示例频谱有 59 个连续的 20 MHz 格。80 MHz 每块用 4 格，完整且不重叠的频块数为 ⌊59 ÷ 4⌋ = 14。',
    '频块足够宽也不等于终端正在用 80 MHz。先对照操作信息，再检查数据 PPDU。部分地区只开放其中一段。',
    'psc'
  ],
  bw320:[
    '320 MHz Channel',
    '802.11be 在 6 GHz 支持 320 MHz，设备与可用频谱都要满足要求。',
    '第一块覆盖 16 个 20 MHz 格，CH 1 到 61 的中心是 CH 31。移动到第二块中心 CH 63，相差 32 × 5 = 160 MHz。',
    '六种位置存在重叠。完整示例频谱只容纳三块互不重叠的 320 MHz。实际传输还可能打孔或缩窄。',
    'wifi7'
  ],
  dfs:[
    'Dynamic Frequency Selection',
    '动态频率选择用于满足特定频段的雷达保护要求。检查范围覆盖实际占用的子信道。',
    '保持主信道 CH 36。80 MHz 示例占 36～48，改成 160 MHz 后也覆盖 52～64，本例进入信道可用性检查 CAC。',
    '本例从启动前静默侦听开始。发现雷达就避开该频率，已在运行时还需查看后续切换。无 Beacon 也可能是监听信道错误。',
    'dfs'
  ],
  csa:[
    'Channel Switch Announcement',
    '信道切换公告源于频谱管理机制。AP 在当前信道宣布目标信道与计划切换时刻。',
    '25 03 01 2c 03 从左依次为元素 ID 37（0x25）、长度 3、Mode 1、目标 CH 44 和 Count 3。随信标检查 3、2、1，再找新信道上的信标。',
    'Count 0 允许公告后随时切换。缺少公告和 Count 为 0 含义不同。若漏收，终端可能需要重新扫描。',
    'csa'
  ],
  acs:[
    'Automatic Channel Selection',
    '自动选频通常由设备自行实现。扫描候选信道后按策略评分，再在选定信道启动服务。',
    '环境 A 的三项忙碌比例为 71%、22%、48%。只按最低忙时选择 CH 6，空闲比例为 100% − 22% = 78%。',
    '信标里的现用信道无法说明选频原因。需要扫描数据、候选集和决策记录。相邻干扰、测量时段与客户端位置可能改变排序。',
    'acs'
  ],
  band5:[
    '5 GHz Band',
    '802.11a 使用 5 GHz。选择信道前要确认终端频段能力及所在地区允许的信道。',
    '点选 CH 36，中心频率为 5000 + 36 × 5 = 5180 MHz。换到 CH 40 则为 5200 MHz，相差 20 MHz。',
    '这里仅表示示例 20 MHz 信道。宽信道要区分主信道和频块中心，信道号不能跨频段直接换算。',
    'freq'
  ],
  dual:[
    'Dual-band Wi-Fi',
    '双频设备可支持 2.4 GHz 和 5 GHz。单次连接使用哪个频段取决于候选 BSS 与终端选择。',
    '2.4 GHz 的 CH 6 为 2407 + 5 × 6 = 2437 MHz。5 GHz 的 CH 36 为 5180 MHz。两处同名也应分开识别 BSSID。',
    '双频能力无法证明同时收发。需要关联中的链路信息和同一时基上的收发证据。拥堵程度不同也会影响选择。',
    'freq'
  ],
  bond:[
    'Channel Bonding',
    '802.11n 可把主、辅两个 20 MHz 信道组成 40 MHz。终端须支持相应宽度，且频谱和共存条件允许。',
    '将 CH 36 与 40 绑定，中心编号为 (36 + 40) ÷ 2 = 38，即 5190 MHz。切换主信道只改变主辅关系。',
    '辅信道繁忙时可能缩窄。应把 HT Operation 中的主辅配置与实际帧宽对照，带宽翻倍不会使固定开销消失。',
    'ht'
  ],
  wide:[
    'Wide Channels',
    '802.11ac 在 5 GHz 支持 80 MHz 和可选的 160 MHz。下方的打孔实验另用 802.11be 模型。',
    'CH 36～64 共 8 个 20 MHz 子信道。中心 CH 50 对应 5250 MHz。切到首个 80 MHz 频块后，中心变成 CH 42。',
    '连续 160 MHz 与非连续 80+80 的频谱结构不同。宽信道遇到 DFS 或忙碌子信道时，实际可用带宽可能下降。',
    'rate'
  ],
  bss:[
    'Basic Service Set',
    '基础设施 BSS 由 AP 提供服务。SSID 是网络名，BSSID 标识具体的基本服务集。',
    '设为 3 个 BSS、共用 SSID、分别发送信标。按名称去重得到 1 个名称，按 BSSID 去重仍为 3 个 BSS。',
    '看到信标只证明曾收到通告。关联响应状态和随后数据中的 BSSID 才能说明终端实际使用了哪个网络。',
    'bits'
  ],
  mbssid:[
    'Multiple BSSID',
    'Multiple BSSID 允许一个发送 BSSID 在信标中携带非发送 BSSID 的配置。终端应能解析相应元素和继承规则。',
    '三个 BSS 全量通告时，从每周期三次独立发送变为一次发送加两个非发送配置。检查 IE 71，不能仅数发射地址。',
    '次数减少 2/3，字节数未必按比例减少。信标可能变长，增强模式还可能把配置分散到多个周期。',
    'bits'
  ],
  legacy:[
    'Legacy Rates',
    '2.4 GHz 的早期 DSSS 和 CCK 速率可以保留旧终端的接入机会。基本速率也会影响兼容性。',
    '同一份 1500 B 载荷按 1 Mbps 发送需 12000 μs，按 54 Mbps 发送约 222 μs。界面将微秒数四舍五入到整数。',
    '实际还要计入前导、竞争、响应和重试。通告低速率不等于每帧都以最低速率发送。',
    'dsss'
  ],
  compat:[
    'ERP and Legacy Compatibility',
    '802.11g 在 2.4 GHz 引入高速 OFDM，同时可与较老的 802.11b 设备共存。',
    '比较 300 B 在 6 与 12 Mbps 下的纯数据时间，分别为 400 和 200 μs。把高位基本速率标志与低七位分开读取，0x82 表示基本速率 1 Mbps。',
    '支持列表、必须支持的基本速率与某次实际选用的速率是三种证据。仅支持旧速率的终端可能无法加入。',
    'bits'
  ],
  csma:[
    'Carrier Sense Multiple Access with Collision Avoidance',
    '共享无线介质需要先侦听、等待帧间隔，再按剩余退避值竞争。WMM 使用各访问类别的参数。',
    '两台设备同时开始等待。甲发语音抽 3 格，乙下载抽 2 格。16 + (2 + 3) × 9 与 16 + (3 + 2) × 9 都是 61 μs，可能碰撞。另看 <a href="#features/edca">EDCA 的队列争用</a>，同一设备的两队各抽 2、1 格，在 52 μs 同时归零，只发语音。',
    '单台终端只能观察到未获确认，不能断言发生碰撞。需要共同时间基准下两端的发送记录。忙时冻结剩余退避。',
    'dcf'
  ],
  rts:[
    'Request to Send / Clear to Send',
    '隐藏节点可能听不到彼此。发送端先竞争发送 RTS，AP 回复 CTS，听到预约的终端据 Duration 更新 NAV。',
    '保持终端数、种子和报文长度不变，比较隐藏场景的保护开关。先读 RTS 成功与否，再检查 B 收到 CTS 后的退避冻结区间。',
    '短报文即使没有碰撞也要承担控制开销。若 RTS 同槽发出或另一端漏收 CTS，保护不一定成功。',
    'hidden'
  ],
  roam:[
    'Roaming · Radio Measurement / BSS Transition Management / Fast BSS Transition',
    '漫游属于跨代机制。802.11k 提供邻居，802.11v 可提出切换建议，802.11r 缩短兼容移动域内的过渡。',
    '在时序示例保持普通接入和无建议，只打开邻居报告。扫描从 8 × 6 变为 2 × 6 ms，中断预算从 100 降到 64 ms。',
    '检查终端是否采纳建议、重关联状态和新 BSSID 下的第一份数据。跨移动域或目标信息陈旧可能使快速路径失效。',
    'roaming'
  ],
  wpa2:[
    'Wi-Fi Protected Access 2',
    'WPA2-Personal 示例采用 PSK 与 CCMP。先查看 AP 的 RSN 通告，关联时检查双方是否接受同一组参数。',
    '完整 AKM 选择器 00 0f ac 02 的类型为 2。对照 WPA3 的 00 0f ac 08，需在 AKM 列表中读最后一个字节。',
    '开放系统认证成功并不说明数据未加密。关联后要继续检查四次握手和受保护数据。企业模式使用不同的凭据流程。',
    'security'
  ],
  wpa3:[
    'Wi-Fi Protected Access 3',
    'WPA3-Personal 使用 SAE。只有双方支持兼容的方式，才会完成 SAE 认证、关联与随后的四次握手。',
    '切到过渡模式。AKM 列表同时包含 2 和 8，AP 允许不同路径。要确定某次连接实际走哪一条，检查请求中的 AKM 和认证过程。',
    '在本例的 6 GHz 个人网络中不能沿用 PSK 过渡路径。还要检查 PMF 和 H2E 条件。只看网络名称无法确定接入方式。',
    'security'
  ],
  rsn:[
    'Robust Security Network',
    'RSN 元素随 802.11i 安全机制发展，描述组数据、成对密码、AKM 和管理帧保护能力。',
    '在 UPR 样例中，30 1a 表明 ID 48 的内容有 26 B。先按成对密码数量跳过对应的四字节套件，再读 AKM 数量和列表。类型 8 位于偏移 63。',
    '不要把不同套件列表中的相同编号等同。截断或缺少后续字段时不能把缺失内容当作全零。',
    'bits'
  ],
  pmf:[
    'Protected Management Frames',
    '802.11w 引入健壮管理帧保护。协商后可保护相应的解除认证、解除关联和健壮动作帧。',
    '在 RSN Capabilities 中先取低字节，与 0xc0 按位与。0x80 为支持但不要求，0xc0 为支持且要求。把终端改为不支持，观察必需模式下的拒绝。',
    'AP 要求保护时，旧设备无法满足条件。普通 Beacon 不会因此全部加密。还需查看双方协商以及后续受保护管理帧。',
    'security'
  ],
  mlo:[
    'Multi-Link Operation',
    '802.11be 允许同一个多链路设备 MLD 管理多条链路。关联时确认可用链路及其同时操作能力。',
    '先固定 5 GHz 上行 600 μs 和 6 GHz 下行 400 μs。两条链路都空闲时，STR 可在 600 μs 内结束，受限链路对按先后发送需 1000 μs。',
    '重叠时长取决于链路方向和无线资源。单凭 Basic Multi-Link 元素或双频 SSID，不能认定正在同时收发。',
    'wifi7'
  ],
  siso:[
    'Single Input Single Output',
    '单输入单输出在发送与接收端各用一条链，是理解多天线传输的基线。',
    '固定每轮每条流发一份数据。单流传完 8 份需要 ⌈8 ÷ 1⌉ = 8 轮。换为可以分离两条流的 2×2，理想模型需要 4 轮。',
    '一条空间流也可由多根天线形成。观察 NSS 为 1 不能反推设备只有一根天线，需查双方硬件与协商能力。',
    'mimo'
  ],
  mimo:[
    'Multiple Input Multiple Output',
    '802.11n 推广单用户 MIMO。要同时发送独立数据流，收发链数量和信道可分离维度都要足够。',
    '两发两收而信道秩为 1 时，上限为 min(2,2,1) = 1。把秩提高到 2，才有可能向同一终端发送两条独立流。',
    '多天线也可以用于分集与波束成形。接收信号高度相关时，空间复用收益会下降。',
    'mimo'
  ],
  mu:[
    'Multi-User Multiple Input Multiple Output',
    '802.11ac 引入下行 MU-MIMO，802.11ax 增加上行多用户空间复用。AP 的下行成形能力与上行调度要分开判断。',
    '设 AP 有四条发射链，两台终端各能接收两条流。信道可分时可同时发 2 + 2 条。失去可分性后，改为分别发送并比较总时长。',
    '需要观察同一个 PPDU 的用户和流分配。看到探测反馈或 HE MU Beamformer 能力位不能证明本轮并发。',
    'sounding'
  ],
  uhr:[
    'Ultra High Reliability',
    'P802.11bn 的研究方向涉及可靠性和尾部时延。以下使用自定义样本说明统计口径。',
    '196 份各 8 ms，4 份各 108 ms，均值 (196 × 8 + 4 × 108) ÷ 200 = 10 ms。第 198 个样本为 108 ms，均值相同的均匀组 P99 仅 10 ms。',
    '丢失的报文无到达时刻。只统计成功样本可能低估体验损失，应同时记录超时和丢包。',
    'bn'
  ],
  ofdma:[
    'Orthogonal Frequency Division Multiple Access',
    '802.11ax 用资源单元 RU 把不同频率分给不同终端。上行需要对齐时序，下行由 AP 统一生成。',
    '下行 106-tone RU 有 102 个数据子载波。MCS 5 每个子载波 6 × 2/3 = 4 个信息比特，单流每符号 408 bit，96 B 需 ⌈768 ÷ 408⌉ = 2 个符号。',
    '这里忽略服务位和帧头。另一个用户可能需要更多符号，短用户会填充。随机接入能力位不等于已发生定向调度。',
    'ru'
  ],
  mru:[
    'Multiple Resource Units',
    '802.11be 允许按规定组合多个资源单元给同一用户。可用组合与信道宽度和分配信令有关。',
    '20 MHz 的分配索引 47 依次给出一个 106 + 26-tone MRU 和两个 52-tone RU。每组一人时，第一个用户取得两块。132 个音调中有 126 个承载数据。',
    '上图四格只演示归属。不能把任意空闲格拼接，也不能把所有音调都当成数据子载波。需检查实际 EHT 分配。',
    'mruRef'
  ],
  twt:[
    'Target Wake Time',
    '目标唤醒时间先在 802.11ah 中出现，802.11ax 扩展其应用。双方约定唤醒时机，不支持时仍可用传统省电机制。',
    '每四格唤醒一次时，八格内第 1、5 格清醒。第 2 格到达的数据到第 5 格才有机会交付，等待 3 格。',
    'TWT 约定唤醒机会，TIM 提示缓存。错过一次机会可能继续等待，节能量还取决于射频功耗和唤醒成本。',
    'he'
  ],
  mapc:[
    'Multi-Access Point Coordination',
    '多接入点协同是 P802.11bn 讨论的方向。当前按两个接入点协调时隙的概念解释。',
    'AP A 与 B 各用一格。独立时两者都选第一格，重叠 1 格。协调后分别选第一和第二格，重叠降为 0。',
    '若双方本可安全复用频谱，强制分时可能降低总容量。观察错开时间还不能排除正常退避，应查看协调信令。',
    'mapcRef'
  ],
  dsss:[
    'Direct Sequence Spread Spectrum',
    '早期 2.4 GHz 直接序列扩频把数据扩展到一串码片。图中只展示相对极性。',
    '1 Mbps 示例每个信息比特占 1 μs，展开成 11 个码片，即 11 Mchip/s。用本地序列逐项相乘求和，无噪声下相同序列得 +11，反相得 −11。',
    '实际还需同步和差分解调。错位或强干扰会降低相关峰，不能从图中的单个正负号判定信息比特。',
    'dsss'
  ],
  cck:[
    'Complementary Code Keying',
    '802.11b 的补码键控从码字集合中选择八码片符号。相同码片速率下可用不同数量的信息位。',
    '11 Mchip/s ÷ 8 = 1.375 Msym/s。每符号 4 或 8 bit 时分别得到 5.5 或 11 Mbps。',
    '图中 b0～b7 表示信息位，不能直接当成八个复数码片。两档都用八码片码字，解调错误会触发重传或速率回退。',
    'dsss'
  ],
  ofdm:[
    'Orthogonal Frequency Division Multiplexing',
    '802.11a/g 使用正交频分复用。接收机取有效符号窗口做 FFT。子载波间隔和取样长度共同决定正交性。',
    '以传统 20 MHz OFDM 为例，有效符号长 3.2 μs，间隔 1 ÷ 3.2 μs = 312.5 kHz。另加 0.8 μs 保护间隔，每符号共 4 μs。',
    '固定载波幅度，只改变频偏观察能量泄漏。保护间隔缓解多径延迟，但不能修正载波频偏。五路示意未包含全部导频和空载波。',
    'ofdm'
  ],
  qam64:[
    '64-Quadrature Amplitude Modulation',
    '802.11a/g 支持 64-QAM。每个正交分量有 8 个相对电平，收发双方还需支持所选 MCS。',
    'I、Q 可组合出 8 × 8 = 64 个点。每个数据子载波每符号可带 log₂(64) = 6 个编码比特。固定符号率和编码率，相对 16-QAM 从 4 增至 6 bit，增加 50%。',
    '横纵轴使用相对电平。平均功率归一后，点间距变小，噪声更容易导致误判。需结合 MCS、误包率和实际数据符号判断收益。',
    'rate'
  ],
  qam256:[
    '256-Quadrature Amplitude Modulation',
    '802.11ac 支持 256-QAM。每个正交分量有 16 个相对电平，收发双方还需支持所选 MCS。',
    'I、Q 可组合出 16 × 16 = 256 个点。每个数据子载波每符号可带 log₂(256) = 8 个编码比特。固定符号率和编码率，相对 64-QAM 从 6 增至 8 bit，增加约 33.3%。',
    '横纵轴使用相对电平。平均功率归一后，点间距变小，噪声更容易导致误判。需结合 MCS、误包率和实际数据符号判断收益。',
    'rate'
  ],
  qam1024:[
    '1024-Quadrature Amplitude Modulation',
    '802.11ax 支持 1024-QAM。每个正交分量有 32 个相对电平，收发双方还需支持所选 MCS。',
    'I、Q 可组合出 32 × 32 = 1024 个点。每个数据子载波每符号可带 log₂(1024) = 10 个编码比特。固定符号率和编码率，相对 256-QAM 从 8 增至 10 bit，增加 25%。',
    '横纵轴使用相对电平。平均功率归一后，点间距变小，噪声更容易导致误判。需结合 MCS、误包率和实际数据符号判断收益。',
    'rate'
  ],
  qam4096:[
    '4096-Quadrature Amplitude Modulation',
    '802.11be 支持 4096-QAM。每个正交分量有 64 个相对电平，收发双方还需支持所选 MCS。',
    'I、Q 可组合出 64 × 64 = 4096 个点。每个数据子载波每符号可带 log₂(4096) = 12 个编码比特。固定符号率和编码率，相对 1024-QAM 从 10 增至 12 bit，增加 20%。',
    '横纵轴使用相对电平。平均功率归一后，点间距变小，噪声更容易导致误判。需结合 MCS、误包率和实际数据符号判断收益。',
    'wifi7'
  ],
  mcs:[
    'Modulation and Coding Scheme',
    'MCS 组合调制阶数和编码率。不同代际的索引含义与允许组合不同，先确认 PHY 格式。',
    '在 HE 数据中，MCS 10 与 11 都用 1024-QAM。每个数据子载波平均承载 10 × 3/4 和 10 × 5/6 个信息比特，比值为 10/9。',
    '保持带宽、流数和 GI 不变，较高档位理论速率更大，弱信号下的重试却可能吃掉收益。应核对实际使用的 MCS 分布。',
    'rate'
  ],
  gi:[
    'Guard Interval',
    '循环前缀给延迟路径留出时间。HE 与 EHT 实验使用 12.8 μs 有效符号，不能直接套用早期 OFDM 的时长。',
    '同样的信息量，GI 由 0.8 μs 改为 3.2 μs，总时间从 13.6 变为 16 μs，速率为原来的 13.6 ÷ 16 = 85%。',
    '回波超过保护区时可能污染取样。过长 GI 也增加开销。应查看 PPDU 中的 GI 与训练字段配置。',
    'he'
  ],
  nss:[
    'Number of Spatial Streams',
    '空间流数量受发射链、接收链、信道秩和协商能力共同限制。空间复用从 Wi-Fi 4 起成为提升链路速率的主要手段之一。',
    '四发两收、可分离三条流，理想上限 min(4,2,3) = 2。等量八份数据需要 ⌈8 ÷ 2⌉ = 4 轮。',
    '链数、流数和用户数不同。信道相关或反馈陈旧时可能降流。要观察具体 PPDU 的空间流数。',
    'mimo'
  ],
  phy:[
    'Physical Layer Data Rate',
    '本页计算 HE 或 EHT 单用户连续整带的物理层速率。MCS、空间流、保护间隔和分配到的数据子载波都要固定。',
    '80 MHz、980 个数据子载波、MCS 11、双流、GI 0.8 μs。980 × 10 × 5/6 × 2 ÷ 13.6 ≈ 1200.98 Mbps，显示约 1201 Mbps。',
    '取平均信息比特数，最后才舍入。不包含信道竞争、前导码和上层开销。分配部分 RU 时应改用该 RU 的数据子载波数。',
    'rate'
  ],
  amsdu:[
    'Aggregate MAC Service Data Unit',
    '802.11n 的 A-MSDU 把多份 MSDU 放进共享校验的 MPDU。双方需支持相应长度和聚合条件。',
    '每份 512 B，加 14 B 子帧头，前七份各补 2 B。外层 MAC 头 26 B、FCS 4 B，本例另计一个 4 B 分隔符。总计 8 × 526 + 14 + 34 = 4256 B。',
    'C 出错使外层 FCS 失败，整组 4096 B 载荷需要补发。无法只确认其中一个 MSDU。实际还可能受加密开销和聚合等待影响。',
    'macFrame'
  ],
  ampdu:[
    'Aggregate MAC Protocol Data Unit',
    '802.11n 的 A-MPDU 把有独立序号和校验的 MPDU 放在一次物理层传输中。',
    '每份 512 B，加 30 B MAC 头与 FCS，再加 4 B 分隔符。前七份各对齐 2 B，合计 8 × 546 + 14 = 4382 B。',
    '分隔符完好且仅 C 校验失败时，只重传 C 的 512 B 载荷。帧头仍需重发，短补发依然有固定开销。',
    'aggregation'
  ],
  blockack:[
    'Block Acknowledgment',
    '块确认在 802.11e 引入，聚合常配合压缩块确认。发送端要先建立相应会话，并保存未确认窗口。',
    '每组四份、初始序列号 4092、C 和 G 丢失。第二组从 0 开始。位图 0x0b 中 b2 为 0，对应 (0 + 2) mod 4096 = 2，即 G。',
    '未发送的高位不加入补发。没有收到块确认也不等于收到全零位图。窗口移动和接收端重排需要结合时间顺序理解。',
    'baMap'
  ],
  throughput:[
    'Application Throughput / Goodput',
    '同一批数据按空口、MAC 和应用载荷分别统计。理论连接速率不含接入、确认和重发等待。',
    '默认 A-MPDU 组内仅 C 出错，固定接入模型交付 8 × 512 × 8 = 32768 bit。除以 964.8 μs，MAC 有效速率约 34.0 Mbps。切到 UDP 再扣除每份封装。',
    '重传字节不计第二次交付。实测还需对齐方向、时段、应用统计和链路环境，不能把所有未解释差额都归为无线重试。',
    'udp'
  ]
};
function observationFor(id) {
  const [name,context,fixed,limit,ref]=observationNotes[id];
  const sample=extraLessons[id]?.workedExample?.()??fixed;
  const [title,href]=sampleSources[ref]||reading[ref];
  return `<details class="sample-evidence">
    <summary>核对一个实例 <span>${name}</span></summary>
    <dl><div><dt>${icon('tune',16)}适用条件</dt><dd>${context}</dd></div>
      <div><dt>${icon('calculate',16)}固定算例</dt><dd>${sample}</dd></div>
      <div><dt>${icon('info',16)}判断边界</dt><dd>${limit}</dd></div></dl>
    <p>独立教学示例，参数固定。<a target="_blank" rel="noopener noreferrer" href="${href}">${title} ${icon('external',13)}</a></p>
  </details>`;
}
