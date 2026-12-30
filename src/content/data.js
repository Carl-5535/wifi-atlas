const mainland6GHz='中国大陆目前未开放 6 GHz 频段供普通 Wi-Fi 使用。';
const band6Notice=`<aside class="band-note" aria-label="6 GHz 适用地区">
  <strong>地区限制</strong>　${mainland6GHz}本例假设当地允许使用所示信道。
  <span><a target="_blank" rel="noopener noreferrer" href="https://www.miit.gov.cn/jgsj/wgj/wjfb/art/2021/art_58b24430cb93476fb18a51fe7a350b61.html">工信部频段规定</a>
  · <a target="_blank" rel="noopener noreferrer" href="https://www.miit.gov.cn/jgsj/wgj/gzdt/art/2023/art_92c8962a03a44a37becc2963cb3c8df9.html">6 GHz 划分说明</a></span>
</aside>`;
// timeline 中的年份是里程碑年份。新增条目时保留已有 id，使用 features 的键关联技术。
const timeline = [
  {
    id: 'legacy', name: '802.11', year: '1997', standard: '802.11', art: 0, device: '配有无线网卡的笔记本电脑',
    title: '无线局域网有了共同标准',
    intro: '早期的 WaveLAN 曾帮收银机摆脱网线。1997 年，IEEE 发布首版 802.11 标准，规定设备如何通过无线信道交换数据。',
    rate: '2 Mbps', width: '22 MHz', bands: '2.4', modulation: 'DQPSK', antennas: 'SISO',
    features: ['dsss', 'csma', 'siso'],
    note: '这里以直接序列扩频的无线电方案为例。初版标准也包括跳频和红外传输。'
  },
  {
    id: 'ab', name: '802.11a/b', year: '1999', standard: '802.11a / b', art: 1, device: '笔记本无线网卡',
    title: '两条频段路线同时起步',
    intro: '802.11b 在 2.4 GHz 频段把速率提高到 11 Mbps。同期的 802.11a 则转向 5 GHz，借助 OFDM 达到 54 Mbps。',
    rate: '54 / 11 Mbps', width: '20 / 22 MHz', bands: '5 / 2.4', modulation: '64-QAM / CCK', antennas: 'SISO',
    features: ['ofdm', 'cck', 'band5'],
    note: '此处并列两个独立标准，各项数值依次对应 802.11a 和 802.11b。'
  },
  {
    id: 'g', name: '802.11g', year: '2003', standard: '802.11g', art: 2, device: '单天线家用路由器',
    title: '2.4 GHz 支持 54 Mbps 和旧设备共存',
    intro: '802.11g 在 2.4 GHz 上支持最高 54 Mbps 的物理层速率。接入点保留传统速率且安全配置兼容时，802.11b 终端也能接入。',
    rate: '54 Mbps', width: '20 MHz', bands: '2.4', modulation: '64-QAM', antennas: 'SISO',
    features: ['ofdm', 'compat', 'qam64']
  },
  {
    id: 'n', name: 'Wi-Fi 4', year: '2009', standard: '802.11n', art: 3, device: '双天线路由器',
    title: '多根天线并行传输',
    intro: '收发双方都支持多条空间流、信道也能分离这些流时，同一频段可并行传送数据。相邻的两个 20 MHz 信道还可以合成 40 MHz 信道。',
    rate: '600 Mbps', width: '40 MHz', bands: '2.4 / 5', modulation: '64-QAM', antennas: 'SU-MIMO',
    features: ['mimo', 'bond', 'dual']
  },
  {
    id: 'ac', name: 'Wi-Fi 5', year: '2013', standard: '802.11ac', art: 4, device: '三天线千兆路由器',
    title: '宽信道和 256-QAM 提高单链路速率',
    intro: '在 5 GHz 频段，宽信道、256-QAM 和多条空间流可以让物理层速率超过 1 Gbps。支持下行 MU-MIMO 的接入点还可同时给多台终端发数据。',
    rate: '6.9 Gbps', width: '160 MHz', bands: '5', modulation: '256-QAM', antennas: '下行 MU-MIMO',
    features: ['mu', 'wide', 'qam256'],
    note: '802.11ac 工作在 5 GHz。双频路由器的 2.4 GHz 网络通常由其他标准提供。'
  },
  {
    id: 'ax', name: 'Wi-Fi 6', year: '2019', standard: '802.11ax', art: 5, device: '多天线高密度接入路由器',
    title: '用 OFDMA 同时服务多台设备',
    intro: '一条信道可以分成若干小块，同时分配给不同设备。在办公室、车站等繁忙场所，发一条短消息也不必独占整条信道。',
    rate: '9.6 Gbps', width: '160 MHz', bands: '2.4 / 5', modulation: '1024-QAM', antennas: '上下行 MU-MIMO',
    features: ['ofdma', 'qam1024', 'twt'],
    note: '2019 年启动 Wi-Fi 6 认证。IEEE 于 2021 年批准 802.11ax，6 GHz 设备另以 Wi-Fi 6E 标识。'
  },
  {
    id: 'axe', name: 'Wi-Fi 6E', year: '2021', standard: '802.11ax', art: 6, device: '一对网状网络接入点',
    title: '把 Wi-Fi 6 扩展到 6 GHz',
    intro: 'Wi-Fi 6E 沿用 Wi-Fi 6 的传输技术。接入点和终端都支持 6 GHz 时，可以在当地开放的频谱中选择信道。'+mainland6GHz,
    rate: '9.6 Gbps', width: '160 MHz', bands: '2.4 / 5 / 6', modulation: '1024-QAM', antennas: '上下行 MU-MIMO',
    features: ['band6', 'wide', 'ofdma'],
    note: 'Wi-Fi 6E 的名称于 2020 年公布，认证于 2021 年启动。它和 Wi-Fi 6 同属 802.11ax。'
  },
  {
    id: 'be', name: 'Wi-Fi 7', year: '2024', standard: '802.11be', art: 7, device: '四天线三频无线路由器',
    title: 'Wi-Fi 7 支持在一次连接中使用多条链路',
    intro: '多链路操作（MLO）允许设备在多条链路间分配数据。一条链路拥堵时，另一条可用链路有机会减少等待。能否同时收发取决于双方的无线能力。',
    rate: '23 Gbps', width: '320 MHz', bands: '2.4 / 5 / 6', modulation: '4096-QAM', antennas: '上下行 MU-MIMO',
    features: ['mlo', 'bw320', 'qam4096', 'mru'],
    note: '按海报的 8 条空间流和 320 MHz 信道估算，单链路理论峰值约为 23 Gbps。实际终端的空间流通常更少，320 MHz 还需要当地开放相应的 6 GHz 频谱。'
  },
  {
    id: 'bn', name: 'Wi-Fi 8', year: '未来', standard: 'P802.11bn', art: 8, device: '未来无线接入点概念设计',
    title: 'Wi-Fi 8 研究如何减少丢包和长延迟',
    intro: '平均时延相同，少数迟到的报文仍会打断通话。P802.11bn 正在研究复杂网络下的可靠性，所列机制和参数仍可能变化。',
    rate: '待定', width: '320 MHz', bands: '2.4 / 5 / 6', modulation: '4096-QAM', antennas: 'MU-MIMO',
    features: ['uhr', 'mapc', 'roam'], draft: true,
    note: '802.11bn 仍在制定中。频段和参数仅展示研究方向及海报中的预期配置，最终以正式标准为准。'
  }
];

// 标签、中文名称、分类、原理、应用说明、可选交互示意图
const features = {
  dsss: ['DSSS', '直接序列扩频', '调制与编码', '发送端用一串变化更快的码片表示信息，把信号能量分散到更宽的频带。接收端用同一组码片还原信息。', '当窄带干扰只占频带的一小部分时，接收端仍有机会恢复原来的数据。'],
  csma: ['CSMA/CA', '载波侦听与冲突避免', '信道接入', '设备在发射前先听一听信道是否空闲。如果有人正在发，就等待一段时间，再用随机退避错开发送时刻。', '像多人交谈时先听再说，仍有可能发生碰撞，因此还需要确认和重传。'],
  siso: ['SISO', '单输入单输出', '天线与链路', '发送端和接收端各用一根天线，一次传递一条空间流。', '早期无线网卡常用这种简单结构。多台计算机接入时，通常轮流使用同一信道。'],
  cck: ['CCK', '补码键控', '调制与编码', '802.11b 从一组特定码字中选择要传输的序列，使每个符号可以表示更多比特。', '在相近的信道宽度下，802.11b 可以用 5.5 或 11 Mbps 的速率传输。'],
  band5: ['5 GHz', '新的工作频段', '频谱与带宽', '802.11a 把无线局域网带到 5 GHz 频段，可用信道和 2.4 GHz 分开。', '周围 2.4 GHz 网络较多时，支持 5 GHz 的设备可以选择不同的信道，避开一部分干扰。'],
  compat: ['ERP', '扩展速率与向后兼容', '信道接入', '802.11g 既支持更快的 OFDM，也保留了与早期 802.11b 设备通信的能力。', '新旧设备共用网络时，保护机制会占用一些空口时间。这是兼容性带来的取舍。'],
  qam64: ['64-QAM', '正交幅度调制', '调制与编码', '振幅和相位的组合可以表示不同的信号状态。64 种状态对应 6 个比特。', '信号质量不够好时，终端会选用更稳健的调制方式。', 'qam'],
  mimo: ['MIMO', '多输入多输出', '天线与链路', '两端都使用多根天线。接收端利用信号沿不同路径传播的差异，把同时收到的空间流分离出来。', '802.11n 可向同一终端传送多条空间流。这种单用户方式称为 SU-MIMO。'],
  bond: ['40 MHz', '信道绑定', '频谱与带宽', '把两个相邻的 20 MHz 信道合并，单次传输就能用到更多子载波。', '在拥挤的 2.4 GHz 环境里，占用两个信道可能挤压邻居的空间，较窄的信道有时更合适。', 'bandwidth'],
  dual: ['双频', '2.4 GHz 与 5 GHz', '频谱与带宽', '802.11n 可在两个频段工作，双频设备可以根据覆盖和干扰情况选择连接。', '早期双频客户端通常一次使用一个频段。多链路操作让设备能够把多条链路协同起来。'],
  wide: ['160 MHz', '更宽的信道', '频谱与带宽', 'Wi-Fi 5 支持 80 MHz 以及可选的 160 MHz 带宽。信道越宽，同一时刻可用于传输的子载波越多。', '宽信道需要足够的可用频谱。Wi-Fi 6E 扩展到 6 GHz，为部署宽信道提供了更多空间。', 'bandwidth'],
  qam256: ['256-QAM', '每个符号携带 8 比特', '调制与编码', '256 个信号点可以表示 8 个比特，比 64-QAM 的 6 个多出两个。', '相同符号速率和编码条件下，单个子载波每次可携带的数据量增加约三分之一。', 'qam'],
  qam1024: ['1024-QAM', '每个符号携带 10 比特', '调制与编码', '把星座图中的信号点增加到 1024 个，每个子载波的一个调制符号就可表示 10 个比特。', '相比 256-QAM，每个符号可多表示 25% 的比特，需要更好的信号质量。', 'qam'],
  twt: ['TWT', '目标唤醒时间', '信道接入', '这里假设双方已接受周期性唤醒计划。消息在格子开头到达，手机醒着就能收到。试着点第 8 格，看看消息是否要等到下一轮。', '定期上报读数的传感器可以少开一会儿无线收发器，延长电池续航。'],
  band6: ['6 GHz', '扩展可用频谱', '频谱与带宽', 'Wi-Fi 6E 是支持 6 GHz 频段的 Wi-Fi 6。当地开放的频谱越多，可以安排的互不重叠宽信道就越多。', '路由器和客户端都需要支持 6 GHz，并且要符合当地的无线电规定。'],
  mlo: ['MLO', '多链路操作', '天线与链路', '支持 MLO 的设备可以在一次连接中建立多条链路，例如同时连接 5 GHz 和 6 GHz。双方可根据链路状态调度数据。', '当一条链路繁忙时，数据可改走另一条。支持同步收发的设备还可以在两条链路上并行传输。', 'links'],
  mru: ['Multi-RU', '多资源单元分配', '信道接入', 'Wi-Fi 6 可以把一个信道分配给多台设备，每台设备在一次调度中使用一个资源单元。Wi-Fi 7 允许将多个资源单元按规定组合起来，分配给同一台设备。', '例如，笔记本正在下载大文件，手机只需要收取一条消息。接入点可以把更多可用的资源单元分给笔记本，减少空闲浪费。'],
  bw320: ['320 MHz', '超宽信道', '频谱与带宽', '在有足够连续频谱的 6 GHz 频段，Wi-Fi 7 的信道宽度可达 320 MHz，是 160 MHz 的两倍。', '信道变宽可以增加并行传输的数据量。实际速率还取决于信号质量、干扰和终端能力。', 'bandwidth'],
  qam4096: ['4096-QAM', '每个符号携带 12 比特', '调制与编码', '4096 种信号状态可以表示 12 个比特。在符号速率和编码相同的情况下，比 1024-QAM 多携带 20% 的比特。', '信号点排得更密，对噪声更敏感。靠近接入点、干扰较少时，设备更有机会使用这种调制。', 'qam'],
  uhr: ['UHR', '超高可靠性', '天线与链路', '802.11bn 的目标包括改善复杂环境下的吞吐量、降低高分位时延及减少丢包。', '平均时延很低的网络也会偶尔卡顿。视频会议和实时控制尤其在意延迟最高的那部分数据包。'],
  mapc: ['MAPC', '多接入点协同', '信道接入', '相邻接入点可以尝试共享信息，协调使用无线资源。具体机制仍在研究中。', '例如办公楼里的两个接入点可尝试协调发送时机，让覆盖区域交界处的用户少受干扰。'],
  roam: ['漫游', '移动中的连续连接', '天线与链路', '移动设备离开一个接入点的覆盖范围时，需要切换到另一个接入点。减少这个过程中丢失的数据是可靠性研究的方向之一。', '从会议室走到走廊时，切换造成的丢包越少，通话出现断音的机会就越少。']
};

const branches = [
  { id: 'home', icon: 'home', name: '家庭与办公', headline: '多台终端共享信道和接入时间', intro: '终端同时开始下载时，需要竞争同一条信道。接入点也可以在一次发送中安排多个用户，缩短排队时间。' },
  { id: 'iot', icon: 'chip', name: '物联网', headline: '让远处的传感器也能联网', intro: '抄表和农业监测常常只需要传送少量数据。低于 1 GHz 的频段为更远的覆盖距离提供了另一种选择。', rows: [
    ['802.11af', '电视白频谱', '低于 1 GHz', '6 / 7 / 8 MHz', '利用当地许可范围内空闲的电视频道开展无线通信。'],
    ['802.11ah', 'Wi-Fi HaLow', '低于 1 GHz', '1 至 16 MHz', '以较窄的信道支持远距离、低功耗的设备连接。']
  ] },
  { id: 'mmwave', icon: 'screen', name: '毫米波通信', headline: '短距离内传送大量数据', intro: '在房间或桌面范围内，毫米波能提供很宽的信道。定向传输有助于集中能量，遮挡也更容易影响连接。', rows: [
    ['802.11ad', '定向多千兆传输', '60 GHz', '2.16 GHz', '适用于近距离无线扩展坞和高清视频传输。'],
    ['802.11ay', '增强定向传输', '45 GHz 以上', '最高 8.64 GHz', '通过信道绑定和多天线技术提升传输能力。'],
    ['P802.11bq', '集成毫米波 · 研发中', '42 至 71 GHz', '最高 1 GHz', '探索把毫米波链路和现有 Wi-Fi 系统结合。参数采用海报中的规划。']
  ] },
  { id: 'vehicle', icon: 'car', name: '车联网', headline: '在行驶中交换道路信息', intro: '车辆的位置和周围环境随时变化。车联网关注车辆间、车辆与路侧设施间能否及时交换信息。', rows: [
    ['802.11p', '车载环境无线接入', '5.9 GHz', '10 MHz', '支持车辆与附近车辆或路侧设备交换交通信息。'],
    ['802.11bd', '下一代车载通信', '5.9 / 60 GHz', '10 / 20 MHz', '改进高速移动环境中的通信可靠性，支持更丰富的车路协同应用。']
  ] }
];

const sources = [
  ['Rohde & Schwarz', 'The history and future of Wi-Fi · 原始海报 PDF', './The-history-and-future-of-Wi-Fi_po_en_3609-6206-82_v0300.pdf'],
  ['IEEE 802.11 工作组', '标准项目与批准时间表', 'https://www.ieee802.org/11/Reports/802.11_Timelines.htm'],
  ['IEEE 802.11 工作组', '首版无线局域网标准介绍', 'https://www.ieee802.org/11/Documents/DocumentArchives/1997_docs/70973.pdf'],
  ['Wi-Fi Alliance', 'Wi-Fi 6 认证启动公告', 'https://www.globenewswire.com/news-release/2019/09/16/1916238/0/en/update-wi-fi-certified-6-delivers-new-wi-fi-era.html'],
  ['Wi-Fi Alliance', 'Wi-Fi 6E 认证启动公告', 'https://www.globenewswire.com/news-release/2021/01/07/2154890/0/en/Wi-Fi-Alliance-delivers-Wi-Fi-6E-certification-program.html'],
  ['Wi-Fi Alliance', 'Wi-Fi 7 认证与关键特性', 'https://www.globenewswire.com/news-release/2024/01/08/2805409/0/en/Wi-Fi-Alliance-introduces-Wi-Fi-CERTIFIED-7.html'],
  ['Intel', '各代 Wi-Fi 规格概览 · 2022 年版', 'https://www.intel.com/content/dam/www/central-libraries/us/en/documents/2022-07/wifi7-generations-overview-table-nologo-1920-1080.pdf'],
  ['Cisco', 'Wi-Fi 7 空间流与信道带宽 · 第 21 页', 'https://www.cisco.com/c/dam/en_us/abm/clorado-tech-day-wireless.pdf#page=21'],
  ['HPE', 'Wi-Fi 7 速率估算与关键技术 · 8 条空间流示例', 'https://networkingdocs.hpe.com/documentation/us/en/software/mist/mist-wireless/topics/concept/mist-wireless-wi-fi-7-considerations.html'],
  ['IEEE 802.11 工作组', 'P802.11bn 超高可靠性项目范围', 'https://www.ieee802.org/11/PARs/P802.11bn_PAR.pdf']
];
