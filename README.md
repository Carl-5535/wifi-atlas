# Wi-Fi 演进图鉴

[在线浏览 Wi-Fi 演进图鉴](https://carl-5535.github.io/wifi-atlas/) · [技术图谱](https://carl-5535.github.io/wifi-atlas/#features) · [技术专题](https://carl-5535.github.io/wifi-atlas/#stories) · [场景路径](https://carl-5535.github.io/wifi-atlas/#paths)

推送到 `main` 后，[GitHub Actions](https://github.com/Carl-5535/wifi-atlas/actions/workflows/checks.yml) 会运行模型、报文和浏览器检查。全部通过后，GitHub Pages 自动发布当前版本。检查失败时，线上保留上一次成功发布的版本。

下载并解压完整项目，双击 [index.html](index.html) 即可离线浏览，无需安装依赖或启动服务器。复制站点时，请把 [src/](src/)、[assets/](assets/)、[发现帧说明](docs/6ghz-discovery.md) 和[原始海报 PDF](The-history-and-future-of-Wi-Fi_po_en_3609-6206-82_v0300.pdf) 按原有相对路径保留。只有打开外部参考链接时才需要联网。

直接打开技术、专题或场景链接时，无需下载演进历程的两张设备图。需要协议树的页面在首次展开相关过程时读取本地解析数据，后续切换共用同一份。

[页面架构](#页面架构) · [新手入门](#新手入门) · [技术专题](#技术专题) · [交互式技术页](#交互式技术页) · [项目结构](#项目结构) · [继续扩充内容](#继续扩充内容) · [运行检查](#运行检查)

[桌面预览](preview/desktop.png) · [手机预览](preview/mobile.png) · [技术图谱预览](preview/topics.png) · [信标对照预览](preview/beacon.png)

每个技术页都提供可复算或可对照的实例，并说明判断依据和适用范围。站内模拟值用于解释原理，原有的匿名测距信标样本单独标注。

## 页面架构

| 页面 | 直接打开的示例 | 读者可以做什么 |
| --- | --- | --- |
| 演进历程 | [从 1997 年开始](index.html#timeline/legacy) | 切换到[规格趋势](preview/trend.png)，点选柱条查看对应年代的设备和技术 |
| 技术图谱 | [全部技术](index.html#features) | 按 16 个分类浏览 113 个条目，切换紧凑列表，筛选 22 个带信标对照的条目 |
| 技术专题 | [31 个问题](index.html#stories) | 切换条件，沿一条流程看多项机制怎样配合，随时回到单项页核对 |
| 场景路径 | [26 个场景](index.html#paths) | 从 78 种现象中选择最接近的一种，再看可能原因和阅读顺序 |
| 代际对比 | [Wi-Fi 6 与 Wi-Fi 7](index.html#compare/ax,be) | 选取常用组合、交换位置、对比[峰值和带宽](preview/compare.png)，五组常用代际还可以切换[传输条件](preview/rate-study.png)，展开[同条件试算](preview/common-rate.png)区分连接速率和每台吞吐量 |
| 应用分支 | [物联网](index.html#branches/iot) | 在四种[应用场景](preview/branches.png)中挑选感兴趣的问题，看[家庭回程](preview/relay-map.png)、[上报耗电](index.html#branches/iot)、[毫米波绕行](preview/beam-path.png)与[车辆交会](index.html#branches/vehicle)，再跳转到单项机制 |

首页从 Wi-Fi 7 开始，点击「自动播放」可从 1997 年顺序浏览。在时间轴页面使用左右方向键或在主图上左右滑动可切换年代。按 Ctrl K 或 ⌘ K 搜索，再按一次会回到输入框并保留关键词。回车打开第一项，Esc 关闭弹窗。

在[代际对比](index.html#compare/ax,be)展开「同条件试算」，改变申请带宽后可交换左右两代。刷新或返回时，当前历史记录保留试算参数、展开状态和「只看差异」选项。另开一轮对比可以独立设置参数。

[6 GHz 示例](index.html#features/band6)假设当地允许使用相应信道。中国大陆目前未开放 6 GHz 频段供普通 Wi-Fi 使用。参见[工信部无线电管理通知](https://www.miit.gov.cn/jgsj/wgj/wjfb/art/2021/art_58b24430cb93476fb18a51fe7a350b61.html)与[频率划分说明](https://www.miit.gov.cn/jgsj/wgj/gzdt/art/2023/art_92c8962a03a44a37becc2963cb3c8df9.html)。

## 新手入门

第一次打开图鉴，可以从首页「你想了解什么？」直接进入技术图谱、技术专题或场景路径。点击下方的例子，能直接看到 [OFDMA](index.html#features/ofdma)、[手机怎样连接 Wi-Fi](index.html#stories/connect) 或[信号满格仍然很慢](index.html#paths/full)。

想按顺序看，选首页的「新手入门」，或搜索「Wi-Fi 入门」。在技术图谱里，点阶段名展开，再点一次收起。每个阶段先读单项图解，最后用专题看完整过程。点技术页底部的「下一项」可以按本阶段的顺序继续。

| 阶段 | 先弄懂什么 | 相关专题 |
| --- | --- | --- |
| [01 认识网络](index.html#features/start/1) | 网名、接入点、信标、频段和信道有什么区别 | [手机如何选择频段](index.html#stories/bands) |
| [02 建立连接](index.html#features/start/2) | 扫描、认证、关联和密钥确认怎样衔接 | [手机如何连接 Wi-Fi](index.html#stories/connect) |
| [03 发送数据](index.html#features/start/3) | 怎样判断忙闲、随机等待、确认和重传 | [一份数据如何发出去](index.html#stories/send) |
| [04 提高速率](index.html#features/start/4) | 频率、调制、编码、空间流和带宽如何影响速率 | [计算连接速率](index.html#stories/rate) |
| [05 多用户传输](index.html#features/start/5) | 怎样分频率、利用空间差异和通知发送 | [同时上传](index.html#stories/upload) · [同时下载](index.html#stories/downlink) |
| [06 改善体验](index.html#features/start/6) | 怎样减少走动中断、待机耗电和繁忙时的等待 | [漫游](index.html#stories/roam) · [省电](index.html#stories/sleep) · [多链路](index.html#stories/links) · [空间复用](index.html#stories/reuse) |

[手机入门预览](preview/starter-mobile.png) · [速率阶段预览](preview/starter-rate.png) · [从专题继续下一阶段](preview/starter-story-mobile.png)

## 技术专题

[专题目录](preview/stories.png)按五组问题组织。换条件从第 01 步看起，也可以直接点步骤。通过「单项原理」进入技术页后，点击「返回专题」会恢复条件和进度。

例如，从[连接速率专题](index.html#stories/rate/0-0-4)最后一步点进 PHY Rate，可以[接着看这组条件](preview/rate-linked.png)。从[等待特别久](index.html#paths/packets/2)进入专题，可以比较[等到超时](preview/recover-gap.png)与成功补发时哪些帧能交付。

31 个专题共 404 组条件，分步图随步骤更新。首次连接按方向显示收发，退避、[握手](preview/key-confirm.png)和 Mesh 转发可以点当前格子看细节。桌面左右对照，手机先看步骤与图，再看整轮结果。比如[两台手机同时下载](preview/journey-downlink.png)时，沿同一列看两台是否同时接收。看[尾部时延](preview/journey-delay-mobile.png)时，虚线是 20 ms 播放期限。

[发送编码](preview/encode-flow.png)把三个频率的波相加，切到接收专题可以用同一输入核对判决。[测距定位](preview/locate-end.png)逐步加入距离圆，最后比较真实位置与估计位置。单项链接按本轮步骤、其他条件、延伸阅读分组。

技术正文和搜索共用 72 个基础概念。在 [OFDMA](index.html#features/ofdma) 开头点 [RU](preview/ru-note.png) 看分块。长页顶部的定位栏可以直接打开实验、过程和[报文解析](preview/reading-packet.png)，并保留原链接参数。

| 分类 | 按演示顺序打开 |
| --- | --- |
| 网络发现与连接 | [手机如何连接 Wi-Fi](index.html#stories/connect) · [手机如何发现 6 GHz 网络](index.html#stories/find6) · [连接怎样得到安全保护](index.html#stories/security) · [走到隔壁，通话会断吗](index.html#stories/roam) · [手机如何选频段](index.html#stories/bands) · [快速接入省在哪一步](index.html#stories/quickjoin) |
| 数据发送与调度 | [一份数据是怎么发送出去的](index.html#stories/send) · [多台手机如何同时上传数据](index.html#stories/upload) · [路由器怎么同时给两台手机发数据](index.html#stories/downlink) · [一批数据出错后怎么恢复](index.html#stories/recover) · [语音为什么通常能先发](index.html#stories/voice) · [同一条消息怎么送给一群人](index.html#stories/group) · [老设备怎样影响同一信道](index.html#stories/legacyair) |
| 无线信号与速率 | [一串比特怎样变成无线电波](index.html#stories/encode) · [接收端如何还原比特](index.html#stories/receive) · [多一根天线能多送一份吗](index.html#stories/antennas) · [连接速率怎么算出来](index.html#stories/rate) · [连接速率 1201 Mbps，实际为什么跑不到](index.html#stories/speed) · [为什么 Wi-Fi 会自动升降速](index.html#stories/adapt) · [从 1 到 54 Mbps](index.html#stories/evolution) · [为什么 4096-QAM 更怕信号偏差](index.html#stories/denseqam) |
| 频谱与可靠性 | [路由器如何选信道和换信道](index.html#stories/channel) · [两个路由器能同时发吗](index.html#stories/reuse) · [两条链路怎样一起工作](index.html#stories/links) · [320 MHz 中间受干扰怎么办](index.html#stories/holes) · [睡着的手机怎样收消息](index.html#stories/sleep) · [平均延迟很低，为什么还会卡](index.html#stories/delay) |
| 组网与定位 | [Mesh 节点怎么把数据转回去](index.html#stories/mesh) · [看得见网络，为什么发不出去](index.html#stories/coverage) · [Wi-Fi 如何测出手机位置](index.html#stories/locate) · [没有路由器怎样通信](index.html#stories/nearby) |

从下面的例子开始，每次改变一个条件，观察图和结果怎样变化。

| 专题 | 试一试 | 预览 |
| --- | --- | --- |
| [手机如何连接 Wi-Fi](index.html#stories/connect) | 选「不一致」，看 WPA2 与 WPA3 在哪一步停下 | [认证](preview/story-connect.png) |
| [发现 6 GHz 网络](index.html#stories/find6) | 先改变找信道的方法，再比较提前收到短提示和直接得到完整信息 | [手机](preview/story-find6-mobile.png) |
| [一份数据怎么发出去](index.html#stories/send) | 比较数据损坏与确认丢失，数清重发和交付次数 | [重试](preview/story-delivery.png) |
| [多台手机同时上传](index.html#stories/upload/1-0-6-1-1) | 甲、乙、丙各有 600、300、300 B。让乙漏听触发或校验失败，对比分配、交付、全部发完的用时与有效吞吐量 | [漏听](preview/story-upload.png) · [损坏](preview/story-upload-mobile.png) |
| [同一批数据谁先发完](index.html#stories/upload/0-2-7-1-1) | 首轮轮流用 190 μs，并行用 160 μs。甲还有 1200 B，后两轮也只能占一半，最终分别用 290 和 480 μs | [整轮对照](preview/upload-totals.png) · [三台队列](preview/upload-queues.png) |
| [连接速率与实际吞吐量](index.html#stories/speed) | 让 C 损坏，比较三种打包方式，再用相同条件打开吞吐量页 | [桌面](preview/story-speed.png) · [手机](preview/story-speed-mobile.png) |
| [选择频段](index.html#stories/bands) | 从同一房间换到隔墙后，对照两个方向的信号余量 | [手机](preview/story-bands-mobile.png) |
| [快速接入](index.html#stories/quickjoin/2-1-3) | 分别改变发现和认证方式，看找信道、等公告和接入各花多久 | [桌面](preview/story-quickjoin.png) |
| [新旧设备共用信道](index.html#stories/legacyair) | 让老设备停发，单看兼容保护花的时间 | [桌面](preview/story-legacyair.png) |
| [调制演进](index.html#stories/evolution) | 发送相同位数，比较每个符号承载的信息和持续时间 | [桌面](preview/story-evolution.png) |
| [4096-QAM](index.html#stories/denseqam) | 保持同一偏差，看哪一档先越过判决边界 | [手机](preview/story-denseqam-mobile.png) |
| [附近通信](index.html#stories/nearby) | 切换找设备和找服务，再看对端拒绝时停在哪里 | [桌面](preview/story-nearby.png) |

从[发送](preview/journey-encode.png)切到[接收](preview/journey-receive-mobile.png)会沿用同一组输入比特。也可以对照[漫游中断](preview/journey-roam.png)、[补发缺帧](preview/journey-recovery.png)、[语音排队](preview/journey-voice.png)、[同频复用](preview/journey-reuse.png)、[多链路](preview/journey-mlo.png)、[省电](preview/journey-sleep-mobile.png)和[测距定位](preview/journey-position.png)的整轮结果。

Wi-Fi 8 的 [NPCA](index.html#stories/research/0)、[DSO](index.html#stories/research/1) 和 [Co-BF](index.html#stories/research/2) 只作草案储备，独立于技术页计数。

## 交互式技术页

[图谱目录](preview/catalog-jump.png)可以跳转到指定主题，或先收起全部再展开一组。点技术页顶部的星标收藏，回到图谱可查看收藏和最近阅读的六项。记录和紧凑列表偏好只保存在本地浏览器，限制存储时仅在当前标签页保留。

113 个技术页都可以先看一个小例子，共有 298 种演示条件和 56 组概念对照。打开 [OFDMA](index.html#features/ofdma)，切换「轮流发」和「同时发」，看三台手机收到各自的消息需要几轮。点「概念对照」可比较 OFDM、OFDMA、MU-MIMO 和 Multi-RU。图下的追问解释少发几轮为什么不保证更快。选择「继续比较」下的问题，可以从同一项技术换到另一个对照。

[消息何时能收到](preview/tim-delivery.png)可以单独改到达时间、DTIM 周期和查单播的时刻。[换站被谁拒绝](preview/btm-roles.png)分清手机拒绝建议和目标拒绝关联。[队列报告](preview/bsr-queue.png)与[三台手机上传](index.html#stories/upload/0-1-2-3-1)共用 1200、600、300 B 这组示例。

[桌面首屏](preview/intro-ofdma.png) · [手机首屏](preview/intro-ofdma-mobile.png) · [信号变弱与降档](preview/intro-mcs-mobile.png) · [OFDM 频偏](preview/intro-ofdm-mobile.png) · [四次握手缺 M4](preview/intro-fourway-mobile.png) · [概念对照](preview/concepts-mobile.png) · [按问题搜索](preview/search-mobile.png)

- 展开「参数实验」可修改主实验、保存对照或切换关联技术。简明演示使用独立的教学条件。直接打开带参数的旧链接会定位到实验。
- 展开「收发过程与报文」或「过程与依据」可查看逐步过程、配套计算、字段、原理与出处。部分时长计算与收发过程共用同一组条件，点「展开时间计算和假设」查看。
- 在搜索框输入「隔墙网速慢」「走动掉线」「手机耗电」等日常说法，可以先找场景，再看相关技术。也可直接输入 OFDMA、802.11mc 或具体字段名。
- 输入「什么是 TWT」「OFDMA 有什么用」可直达技术页。搜[「RU 是什么」](preview/search-mobile.png)会先解释资源单元，再指向 OFDMA。
- 搜索「OFDM 和 OFDMA 的区别」「TWT 和 R-TWT」或「WPA2 vs WPA3」，回车打开对应对照。搜[「FILS 和 UPR 的区别」](preview/search-compare-mobile.png)时，FILS 在这个组合里指快速发现帧。搜「802.11k/v/r」可直接进入漫游专题。

按代际打开 [Wi-Fi 4](index.html#features/gen/n)、[Wi-Fi 5](index.html#features/gen/ac)、[Wi-Fi 6](index.html#features/gen/ax)、[Wi-Fi 6E](index.html#features/gen/axe)、[Wi-Fi 7](index.html#features/gen/be)、[Wi-Fi 8 草案](index.html#features/gen/bn)。目录先列变化，再列沿用和通用机制。筛选 [Wi-Fi 6 的 Beacon 对照](index.html#features/gen/ax/beacon/compact) 后，可进入详情再用面包屑或浏览器后退回到原卡片。上一项和下一项沿当前筛选结果翻页。[查看代际目录](preview/generation.png)

[场景路径](index.html#paths)按五类问题组织。每个场景有三个分支，选中后查看可能原因和 2～3 项相关技术。例如[企业账号连不上](index.html#paths/security/1)，先核对双方的安全能力，再查身份验证和密钥确认。从专题或技术页返回时保留所选分支。原有的[图谱路径地址](index.html#features/path/roam)仍可使用。[目录预览](preview/paths.png) · [企业账号](preview/path-security.png) · [手机详情](preview/path-roam-mobile.png)

从[找不到 6 GHz](index.html#paths/missing6)进入专题，先看手机只扫优先信道时为何漏掉 9 号。换到「RNR → 9」，再比较 FD 和 UPR 要等多久。[漏扫示例](preview/missing6-mobile.png) · [漫游断音](preview/roam-gap.png) · [拒绝切换](preview/roam-refusal.png) · [无屏设备配网](preview/dpp.png)

| 从遇到的问题开始 | 直接打开 |
| --- | --- |
| 连接与认证 | [发现与接入](index.html#paths/discovery) · [找不到 6 GHz](index.html#paths/missing6) · [安全接入](index.html#paths/security) · [已连无网](index.html#paths/offline) · [自动入网](index.html#paths/join) |
| 速度与覆盖 | [下载慢](index.html#paths/slow) · [满格仍慢](index.html#paths/full) · [信号变弱](index.html#paths/signal) · [双向覆盖](index.html#paths/coverage) · [天线增多](index.html#paths/antennas) |
| 干扰与容量 | [密集部署](index.html#paths/dense) · [邻频干扰](index.html#paths/overlapping) · [带宽缩水](index.html#paths/narrow) · [多用户传输](index.html#paths/users) · [双频并发](index.html#paths/links) · [单链路忙](index.html#paths/oneband) |
| 延迟与省电 | [通话卡顿](index.html#paths/latency) · [信道竞争](index.html#paths/airtime) · [漫游断音](index.html#paths/roam) · [待机耗电](index.html#paths/sleep) · [消息晚到](index.html#paths/late) |
| 组网与应用 | [中继降速](index.html#paths/relay) · [投屏卡顿](index.html#paths/cast) · [聚合与重传](index.html#paths/packets) · [传输出错](index.html#paths/errors) · [信号变化](index.html#paths/wave) |

「下载慢」使用同一组无线参数和报文。修改 PHY 后，点计算器的吞吐量链接可继续带入新的速率。

进入带有「保存对照」的页面时，可以记下主实验参数，调整图表后并排查看结果，再用「恢复参数」回到之前的状态。对照只保留在当前页面，重置、刷新或离开页面就会清除。重置参数实验会保留收发步骤、独立报文选择和配套实验进度。带 Beacon 的页面可以直接跳到字段表，表中存在相同项时可以选择「只看差异」。

### 从三个现象理解无线传输

| 先看一个现象 | 可以继续比较的技术 |
| --- | --- |
| 第一组 · [多加一个节点，时间花在哪里？](preview/intro-mesh.png) | [Mesh 回程](index.html#features/mesh) · [2.4 GHz 信道重叠](index.html#features/overlap) · [同频与邻频干扰](index.html#features/interference) · [双向链路预算](index.html#features/budget) · [路径损耗](index.html#features/pathloss) · [空口公平](index.html#features/fairness) · [单帧确认与去重](index.html#features/retry) · [三地址与四地址](index.html#features/macaddr) · [广播、组播与单播](index.html#features/multicast) · [信标与 TSF](index.html#features/tsf) |
| 第二组 · [两条路只差三厘米，信号怎么变了？](preview/intro-fading-mobile.png) | [多径衰落](index.html#features/fading) · [前导码](index.html#features/preamble) · [信道估计与均衡](index.html#features/equalizer) · [前向纠错](index.html#features/fec) · [STBC](index.html#features/stbc) · [DCM](index.html#features/dcm) · [EVM](index.html#features/evm) · [CSI](index.html#features/csi) |
| 第三组 · [两次测量有差别，能说明什么？](preview/intro-sensing-mobile.png) | [Wi-Fi 感知](index.html#features/sensing) · [UORA](index.html#features/uora) · [R-TWT](index.html#features/rtwt) · [DPP 扫码配网](index.html#features/dpp) · [Passpoint](index.html#features/passpoint) · [随机 MAC](index.html#features/privacy) |

- [手机端的确认与重传](preview/intro-retry-mobile.png)把「数据丢了」换成「回话丢了」，看同一条消息为什么能发两次、只交付一次。
- [双向链路预算](preview/budget-lab.png)用零线区分还剩多少余量和还差多少。[路径损耗](preview/pathloss-range-mobile.png)先比较相同距离下的墙损，再保持墙数看距离翻倍。
- [多径衰落](preview/fading-power-mobile.png)把三种路程差的功率放在同一条基准线上。[CSI](preview/csi-delay-mobile.png)把回波延迟从 800 ns 调到 1200 ns，观察最弱的两个频点移到哪里。
- [前导码](preview/preamble-cost-mobile.png)看固定开头在长短包中各占多少。[信标与 TSF](preview/tsf-interval-mobile.png)看漏听两次后，三种间隔分别要等多久。
- [Mesh](preview/mesh-rate-mobile.png)比较手机这段速率变化后首份和末份消息的到达时间。[组播](preview/multicast-cost.png)看逐个单播的总用时在哪个人数上超过一次组播。
- [UORA 实验](preview/uora-counter-mobile.png)比较两种初始计数，再用[收发步骤](preview/trail-uora.png)区分触发帧里的分配与手机本地的退避计数。打开[协议树](preview/packet-uora.png)，对照 Common Info 的 More TF 和 User Info 的 B31。More TF 为 0 时 B31 保留，块数只看 B26～30，编码 1 代表连续两块。[手机逐位解读](preview/packet-uora-mobile.png)

以上三组 24 项中，13 项附合成报文或接收元数据，另 11 项用频谱、波形、计算或教学日志说明。感知示例比较两次报告中的五个频点。报告缺失时不计算变化，测量设置和实例编号只在日志中配对。

### 先看现象，再改条件，最后查证据

- [ACK](index.html#features/retry) 从丢失位置入手，比较[补发次数与最终交付](preview/retry-delivery-mobile.png)。[DCM](index.html#features/dcm) 可[逐格遮挡](preview/dcm-mask-mobile.png)，对比剩下几个不同的字母。
- [WPA3](index.html#features/wpa3) 先查[手机和网络的兼容性](preview/wpa3-compat-mobile.png)，再展开 SAE 和四次握手。[BSS](index.html#features/bss) 把[扫描等待和关联](preview/bss-association.png)放在同一条流程上。
- [OFDMA](index.html#features/ofdma) 把[上行载荷与确认结果](preview/ofdma-uplink.png)放在一起。切换漏收或校验失败，对照 B 有没有发出数据。[MU-MIMO](index.html#features/mu) 比较[探测是否划算](preview/mu-overhead.png)。
- [UHR](index.html#features/uhr) 调整播放期限，观察[慢包丢失后 P99 下降](preview/uhr-loss.png)时还有几份消息赶不上播放。[R-TWT](index.html#features/rtwt) 可在[同一截止线](preview/rtwt-deadline-mobile.png)前比较等待和发送用时。

### 逐步核对一次收发或计算

全部 113 个技术页在过程层开头提供逐步讲解。首次展开、重置过程和切换过程模式或条件后，从第 01 步开始。手动选择步骤后，收起再展开会保留进度。以 [CSA](index.html#features/csa) 为例，先看「原信道」，再进入「宣布切换」。[桌面预览](preview/trail-csa.png) · [手机预览](preview/trail-csa-mobile.png)

| 对照问题 | 本地演示 |
| --- | --- |
| 手机什么时候醒，语音什么时候发？ | [TWT](index.html#features/twt) 把三种唤醒周期排在[同一张时间图](preview/intro-twt.png)上。切换消息在[第 2 格](preview/intro-twt-mobile.png)或[第 4 格](preview/intro-twt-tie-mobile.png)到达，比较哪一格能收。参数实验可以试[第 8 格到达](preview/wake-slots-mobile.png)，收发过程从[请求和应答](preview/twt-agreement-mobile.png)讲起。[R-TWT](index.html#features/rtwt) 把[普通竞争、约好时段和外来干扰](preview/intro-rtwt.png)放在同一条时间轴上。切换预约起点，对照[手机上的截止线](preview/intro-rtwt-mobile.png)看语音能否按时发完。 |
| 手机先听哪里，怎样少走弯路？ | [PSC](index.html#features/psc) 看[哪一行跳过了 9 号](preview/intro-psc-mobile.png)。[RNR](index.html#features/rnr) 比较[逐个听和直接去 37 号](preview/intro-rnr.png)，再查[同名位与目标网名](preview/rnr-search.png)。 |
| 路由器为什么换信道，手机能跟上吗？ | [DFS](index.html#features/dfs) 看[雷达何时出现](preview/intro-dfs.png)，再对比[三种带宽与主信道组合](preview/dfs-spectrum.png)（[手机版](preview/dfs-spectrum-mobile.png)），查看[启用前检查未通过的记录](preview/dfs-before-mobile.png)。[CSA](index.html#features/csa) 对照[四种情况下手机能否跟上](preview/csa-early.png)。 |
| 为什么通话会短暂中断？ | [漫游](index.html#features/roam) 看[同名网络的 BSSID 切换](preview/intro-roam.png)。[UHR](index.html#features/uhr) 看[平均用时相同的两组消息](preview/intro-uhr-mobile.png)，哪一份错过播放时间。 |
| 发一次总比发三次快吗？ | [组播](index.html#features/multicast) 把[广播、组播和逐个单播](preview/intro-multicast.png)放在同一条时间轴上，逐份计入发送和确认开销。 |
| 同一部手机回到家，地址会变吗？ | [随机 MAC](index.html#features/privacy) 按[家、公司、下一周期回家](preview/intro-privacy-mobile.png)的顺序比较三种地址策略。 |
| 同一份信息放两处有用吗？ | [DCM](index.html#features/dcm) 比较[挡住相邻两格](preview/intro-dcm.png)和[挡住同一份信息的两个位置](preview/intro-dcm-mobile.png)，数一数还能读到几份。 |
| 两个热点同名，怎么分？ | [BSS](index.html#features/bss) 看[两处信号怎样合成一个列表项](preview/intro-bss-mobile.png)。[Passpoint](index.html#features/passpoint) 看手机怎样核对服务域名，分清[没有回复和不匹配](preview/intro-passpoint-mobile.png)。 |
| 口令不一致会停在哪一步？ | [WPA3](index.html#features/wpa3) 对照 [WPA2 和 WPA3 的首次接入](preview/intro-wpa3-mobile.png)，看哪一步在关联前，哪一步在关联后。 |
| 有空位为什么还不能发？ | [UORA](index.html#features/uora) 让[乙从 5 开始倒数](preview/intro-uora-mobile.png)，对照计数归零、选块和碰撞。 |
| 消息经过谁，什么时候送到？ | [MAC 地址](index.html#features/macaddr) 对照[无线这一跳与两端地址](preview/intro-macaddr-mobile.png)。[Mesh](index.html#features/mesh) 在一张时间表里查看[四种连接方式](preview/intro-mesh.png)，再切到[有线回程](preview/intro-mesh-mobile.png)。 |

RNR 的参数实验对照两个频段的网名和信道提示，信标表区分同名位为 0 与没有该字段。[RNR 收发过程](preview/trail-rnr.png)还可以模拟按提示去听、自己逐个找和按提示仍然漏收。在 [MLO 详情页](preview/lesson-mlo.png)点「从建链到链路切换」，可直接查看[每一步的收发方向和判断依据](preview/trail-mlo.png)。附有报文时，点「报文解析」展开本步的关键字段。可以切换条件，也可单独重置，主实验参数保持不变。

可以从以下几组对照开始看参数实验。

| 想弄清的问题 | 试着改变一个条件 |
| --- | --- |
| 信号有错还能读对吗？ | 在 [DSSS](index.html#features/dsss) 连点下排前六格，观察[第六个错误怎样改变判决](preview/dsss-flips-mobile.png)。在 [QAM](index.html#features/qam4096) 拖动旋转角度，[四种阶数一起比较](preview/qam-angle.png)。 |
| 发之前为什么要先等？ | [ERP](index.html#features/compat) 对比[三种保护开销](preview/erp-protection-mobile.png)。[宽信道](index.html#features/wide) 切换主信道，看[本轮能用哪一半](preview/wide-busy-mobile.png)。[320 MHz](index.html#features/bw320) 用[斜纹标出打孔位置](preview/puncture-mobile.png)。 |
| 有另一条链路为什么还要等？ | 在 [MLO](index.html#features/mlo) 让 5 GHz 变忙，依次选择[本业务仅限 5 GHz](preview/mlo-link-mobile.png)和只能轮流发，比较八份数据的去向。 |
| 切换时会断音吗？ | 在 [漫游](index.html#features/roam) 展开延伸算例，试试[FT 超时后回退](preview/roam-budget.png)，看哪一段跨过 40 ms 缓冲线。 |
| 补发一份要花多少时间？ | [A-MPDU](index.html#features/ampdu) 先看[补发队列](preview/ampdu-folds-mobile.png)，按需展开逐次发送。[Throughput](index.html#features/throughput) 点[最大损耗](preview/throughput-summary-mobile.png)直达该项计算。 |

在 [FILS Discovery](index.html#features/fd) 和 [UPR](index.html#features/upr) 的首屏切换两种广播，比较手机收到消息后要不要等信标。默认示例中，手机从第 37 TU 开始听，第 40 TU 收到第一帧。FD 还要等 60 TU 才能从信标读到完整的安全要求，UPR 在同一份响应里就能查到。[FD 手机预览](preview/intro-fd-mobile.png) · [UPR 手机预览](preview/intro-upr-mobile.png) · [等待时间对照](docs/6ghz-discovery.md)

展开「收发过程与报文」，点选「邻居线索」。时序图和编号步骤条会一起高亮，页面留在点击处。上一步和下一步按钮位于说明上方，方便连续切换。[桌面预览](preview/trail-fd.png) · [手机预览](preview/trail-fd-mobile.png)

步骤的橙色底线或左侧色条标出当前选择，三角符号和虚线边框标出异常。路由器和手机图标标出收发双方。字段旁的橙色短条表示它在当前示例字节中的位置，精确范围看「偏移」。展开字节后，阅读器内的位置条会随所选字段变化。

| 专题 | 可以对照的现象 |
| --- | --- |
| [6 GHz 发现](index.html#features/rnr) · [测距](index.html#features/ftm) | 从 [13 / 16 B 邻居记录](preview/trail-rnr.png)找到目标 BSS，比较连续广播、单帧和监听遗漏。检查 [FTM 四个时刻](preview/trail-ftm-mobile.png)与间隔读数误差。 |
| [换频](index.html#features/csa) · [同频复用](index.html#features/obss) · [Multi-RU](index.html#features/mru) | 核对 [CSA、扩展公告和新带宽](preview/trail-csa.png)。改变打孔位图或[按用户统计数据音调](preview/trail-mru-mobile.png)，区分带宽、资源与载荷。 |
| [EDCA](index.html#features/edca) · [TWT](index.html#features/twt) · [U-APSD](index.html#features/uapsd) | 看[两条队列同时倒数到零](preview/trail-edca.png)时谁先发。对照个体与广播 TWT 的预约，再到 U-APSD 读[服务期结束标志和剩余数据](preview/trail-uapsd-mobile.png)。 |
| [CCK](index.html#features/cck) · [OFDM](index.html#features/ofdm) · [QAM](index.html#features/qam4096) | 从 [输入位推出八码片](preview/trail-cck.png)，查看[频偏与泄漏](preview/trail-ofdm-mobile.png)。固定相位误差，切换阶数看[星座点是否越界](preview/trail-qam4096-mobile.png)。 |
| [MIMO](index.html#features/mimo) · [GI](index.html#features/gi) · [吞吐量](index.html#features/throughput) | [从两个方程分离两条流](preview/trail-mimo.png)。读 [HE 接收元数据](preview/trail-gi-mobile.png)，复算短包的整符号开销和[上联瓶颈造成的排队](preview/trail-throughput.png)。 |
| [多接入点协同](index.html#features/mapc) · [UHR](index.html#features/uhr) | 对照[协商成本与并发收益](preview/trail-mapc.png)，检查[慢包丢失后 P99 下降的原因](preview/trail-uhr.png)。两者均为草案背景下的教学模型。 |
| [WPA2](index.html#features/wpa2) · [WPA3](index.html#features/wpa3) · [RSN](index.html#features/rsn) · [PMF](index.html#features/pmf) | 从 RSN、RSNXE 看接入选择。在[企业认证](index.html#features/dot1x)中跟踪 [M1～M4 的方向和计数](preview/trail-access.png)，到[四次握手](index.html#features/fourway)查看[缺少 M4](preview/fourway-missing-mobile.png)的情况。[OWE](index.html#features/owe)单独解释公共热点的加密。比较单播保护、组地址 MMIE 和策略不匹配。 |
| [A-MSDU](index.html#features/amsdu) · [A-MPDU](index.html#features/ampdu) · [Block ACK](index.html#features/blockack) | 固定错误位置，看[三种封装的补发成本](preview/trail-aggregation.png)。将载荷错误换成分隔符错误，跟踪接收方如何重新找到边界。再对照 64 位、256 位和多 TID 确认。 |
| [OFDMA](index.html#features/ofdma) · [MU-MIMO](index.html#features/mu) | 同样只收到 A 的确认，B 可能没发，也可能在接收时校验失败。从 Trigger 追到 HE TB 和多站确认。下行对照 [探测、压缩反馈与空间分流](preview/trail-scheduling.png)。 |
| [MLO](index.html#features/mlo) | 外层关联成功后再查 [Per-STA Profile](preview/trail-mlo.png)。到 [TID 映射](index.html#features/tidmap)核对 TID 6 规则是否获准，到 [EMLSR](index.html#features/emlsr)核对通知和实际数据地址。 |
| [BSS](index.html#features/bss) · [802.11r 快速过渡](index.html#features/ft) | 对照主动和被动扫描、基本速率、双方 MCS 表。接着看[空口与经分布系统的 FT](preview/trail-ft-mobile.png)，分别检查移动域无效和超时回退。 |

示例使用合成字节和教学日志。计时及载荷长度只在各自示例内比较。保留的认证材料、密文和完整性标签是占位值。省略的物理层信令、未收到的帧和没有 MAC 载荷的步骤单独说明。

### 从协商记录查到本次收发

进入技术页点「收发过程」，选择对应的核对示例。完整例帧可展开「报文解析」。只有部分位或属性的步骤会直接显示「字段摘录」。

| 要核对的问题 | 对照方法 |
| --- | --- |
| 唤醒目标匹配，为什么还会错过数据？ | [802.11ba](index.html#features/wur) 选「核对唤醒时刻」，对照[单播 WUR ID](preview/trail-wur-mobile.png)和协商记录。保持 5 ms 启动时间，比较第 3 ms 与第 6 ms 首发。 |
| 在约定时段内发完就能按时吗？ | [R-TWT](index.html#features/rtwt) 选「查成员与期限」。核对甲、乙的加入结果与下行 TID 6，再看[甲遇到干扰](preview/trail-rtwt-member-mobile.png)时，为什么仍在服务期内却迟到 20 μs。 |
| AP 发出拆除通知，拆的是哪个方向？ | [ADDBA / DELBA](index.html#features/addba) 选「按方向拆会话」。[AP 拆 TID 0](preview/trail-delba.png)时，按发送地址和 B11 还原原数据方向，核对原因 37 与剩余会话。 |
| 主收发资源何时切到链路 1？ | [EMLSR](index.html#features/emlsr) 选「追踪初始控制」。在 [MU-RTS](preview/trail-emlsr-icf.png) 里找本机 AID，查 CTS 的接收地址，再分开计算切换准备与交换后的恢复时间。 |
| 找到两台打印设备，为什么仍不能发文件？ | [Wi-Fi Aware](index.html#features/aware) 选「查数据路径响应」。核对一条申请和[资源不足的拒绝响应](preview/trail-aware-mobile.png)。再比较没有回复、已接受但尚未可用。 |
| 两台意愿都为 8，谁当组主？ | [Wi-Fi Direct](index.html#features/direct) 选「核对组主裁决」。[甲请求位为 0](preview/trail-direct-mobile.png) 时，乙回应 1。反转裁决位看角色变化，再与双方都选 15 对照。 |

### 从侦听到接收，逐步核对一次发送

在技术页选择「收发过程」或「过程依据」，再切到下表所列的示例。数字来自合成报文和配套记录。

| 要核对的问题 | 对照方法 |
| --- | --- |
| 听不到信号就能发了吗？ | [CCA / NAV](index.html#features/cca) 选「从 CTS 算预约」。从帧尾过了 20 μs，60 μs 的预约还剩 40 μs。切到「信号更久」，看哪只钟决定等待时间。 |
| 同色包来自本地吗？ | [BSS Coloring](index.html#features/color) 选「用地址核对颜色」。对照颜色同为 11 的两个下行包，查第二地址与本地信标的 BSSID 是否一致。 |
| 邻居够弱，自己能用多大功率？ | [OBSS_PD](index.html#features/obss) 选「核对发射功率」。同样收到 −78 dBm，对照 16 和 11 dBm 两个计划。[查看功率上限计算](preview/trail-obss-mobile.png) |
| AP 准时发出，手机就能收到吗？ | [CCI / ACI](index.html#features/interference) 选「对齐两端记录」。保留相同的频率重叠和发送时段，只改手机端的干扰，再查首次校验结果。 |
| 两块资源都给谁？ | [Multi-RU](index.html#features/mru) 点「查用户」，按索引 47 和用户次序复算 A 的 126 个数据音调。再选「交换 A 和 B」，查看分配变化。 |
| 刚收到的反馈属于本轮吗？ | [Sounding](index.html#features/sounding) 选「核对探测轮次」。[上轮的报告](preview/trail-sounding-token.png)只有 2 ms，令牌却是 11。本轮公告要求核对 12。选「本轮公告」展开 STA Info，查看[末字节 0x0A 的消歧位](preview/packet-ndpa-mobile.png)。 |
| 多 1 B 为什么多用 4 μs？ | [前导码](index.html#features/preamble) 选「从信令算时长」，对照 57 B 与 [58 B 的符号取整](preview/trail-preamble-mobile.png)，再用接收记录核对帧尾。 |

### 接入和漫游停在哪一步

进入技术页，点「收发过程」，再选下表中的条件。步骤旁有报文图标时，可在「报文解析」中核对字段和原始字节。

| 要核对的问题 | 对照方法 |
| --- | --- |
| 都支持 SAE，为什么连不上？ | [RSN](index.html#features/rsn) 选「B · 手机仅 CCMP」。AKM 类型 8 匹配，成对套件却只有类型 9。改成「B · 手机支持两种」，查看实际发出的关联请求。 |
| 没看到最后一条握手消息，能判断口令错了吗？ | [WPA2](index.html#features/wpa2) 对比「凭据不一致」与「未收到 M4」。前者有两端配置记录，后者只能确认 AP 已发出 M3。 |
| 关联成功后，企业网络放行业务了吗？ | [802.1X](index.html#features/dot1x) 进入「企业接入报文」。对比「EAP 失败」与「只见身份响应」，按标识核对最终结果，再查端口记录。 |
| 听到配网公告就拿到配置了吗？ | [DPP](index.html#features/dpp) 在「核对认证结果」查看状态 1、状态 0 和未见响应三种情况。收到状态 0 后，还要查认证确认和配置记录。 |
| 同一热点下的数据都加密了吗？ | [OWE](index.html#features/owe) 选「对照两个入口」。比较两份过渡元素，再看[仅支持开放的手机](preview/trail-owe-mobile.png)向哪个 BSSID 请求关联。 |
| 扫描两条信道就够了吗？ | [802.11k](index.html#features/neighbor) 在「按清单扫描」读出同一份报告里的 44 和 48 号信道。各听 6 ms 共 12 ms。线索过期，补查另外六条后共 48 ms。 |
| 手机接受建议就一定能漫游吗？ | [802.11v](index.html#features/btm) 选「核对目标响应」。对照[目标 AP 拒绝重关联](preview/trail-btm-response.png)和未见回应，两种情况都有手机发回的 BTM 状态 0。 |

### 从协议树读懂报文

在过程层开头或收发步骤旁点「报文解析」。左侧的 Packet Details 按帧头、帧体、信息元素和子字段展开，橙色行标出当前判断依据。右侧说明字段的含义和接收方的下一步。窄屏把中文解读放在选中行下方。切换同一示例的条件时，划线表示之前的取值。

- [缓存状态报告](index.html#features/bsr) · 在「读轮询和报告」对比「乙明确报零」和「乙漏报」。前者能读到零值，后者只能确认甲的 768 B。回看甲的回应，分别查[预约剩余的 632 μs](preview/trail-bsr.png)和 No Ack。
- [信道切换公告](index.html#features/csa) · 在「都收到」中对照同一 AP 的三份信标。100 TU 处的 Count 2 指向 300 TU 的预定信标时刻。新信标能证明此时已换台，实际切换瞬间仍未知。
- [网状网络路径选择](index.html#features/hwmp) · 在「对照两份 PREP」选择「经 B 的较旧」。核对同一目的的序号，再看为什么代价为 5 的路径没有替换原来的 9。[手机预览](preview/trail-hwmp-mobile.png)
- [触发帧时长](index.html#features/trigger) · 选择「复算上行时长」，从 UL Length 448 反推 [40 个数据符号与 624 μs](preview/trail-trigger-time.png)。与接收日志对照，或去掉接收结束时刻，看哪些结论仍成立。
- [FILS 快速接入](index.html#features/fils) · 选择「核对认证和关联」。每格 10 ms，认证失败后回退共 60 ms。[等到关联超时](preview/trail-fils-timeout.png)才回退，先花两格，再走五格常规流程，共 70 ms。
- [GCR 组播反馈](index.html#features/gcr) · 选择「逐成员查反馈」。乙发回的 BA 中 B0 为 0，序号 100 未获确认。切换到[丙超时](preview/trail-gcr-mobile.png)，此时无位图可读，接收结果未知。
- [接收端重排序](index.html#features/reorder) · 在「对齐位图与交付」里对照序号、块确认和接收日志。序号 4、5 已获确认，缺口补齐前仍在重排队列中。
- [管理帧保护](index.html#features/pmf) · 把「必需」改为「可选」。在 RSN Capabilities 下，Required 变为 Not required，Capable 仍为 Capable。[桌面预览](preview/packet-pmf.png)
- [块确认](index.html#features/blockack) · 在「缺少 C」里查看未确认的序号 102。切换到「未收到 BA」后，发送端没有位图可读。[手机预览](preview/packet-ack-mobile.png)
- [触发帧](index.html#features/ofdma) · [上行 User Info](preview/packet-trigger.png) 按 [IEEE 802.11ax-2021](https://ieeexplore.ieee.org/document/9442429) 表 9-29i 逐用户读编号 53、54 或 61。切到下行，HE-SIG-B 按表 27-26 用一个索引描述整段 20 MHz 的布局，96 表示两块各一人，193 表示一块两人。
- [WPA3](index.html#features/wpa3) · 进入收发过程，按顺序点开终端与 AP 的两份 [Commit](preview/packet-sae-commit.png) 和两份 [Confirm](preview/packet-sae-confirm.png)。事务号 1 和 2 区分消息类型，收发地址区分方向。示例取自 [wpa_supplicant 公开测试向量](https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2d52b3e57e5fee158a15f26ab9977ce0c62688a4/src/common/common_module_tests.c#254)，站点只展示公开消息。
- [MU-MIMO](index.html#features/mu) · 打开「压缩反馈」的报文解析，在 64 个 SCIDX 中选一行，点击「同一子载波」对照压缩角度和信噪比差值。[手机预览](preview/packet-he-mobile.png)

英文树取自 [TShark](https://www.wireshark.org/docs/man-pages/tshark.html) 4.6.0 对站内合成报文的 PDML 输出。网站离线读取这些结果，打开页面无需安装 Wireshark。默认突出有中文解读的字段，勾选「更多字段」查看其余英文读数。位掩码留在 Packet Bytes。方括号标出的教学项包括按发送记录推算的序号、分隔符和打孔信道。TShark 没有单独解出这些项目。

同一项编码和显示值可能不同。例如 Trigger 的起始空间流编码 0 和 1 在树里显示为 1 和 2。RNR 的 TBTT Information Count 为 0 时对应一条记录。点选对应行即可对照中文说明。

打开 [UPR](index.html#features/upr) 或 [FILS Discovery](index.html#features/fd)，展开「参数实验」，拖动滑块改变开始监听的时刻。可对照 [FD 时间轴](preview/timing-fd.png) 和 [UPR 时间轴](preview/timing-upr.png)。点选时间轴上的帧查看字段，监听起点保持不变。关闭 FD 安全摘要、切换长短标识，观察控制字、长度和后续偏移。在 UPR 模式下可展开查看 5 GHz 邻居提示。对照 [UPR 预览](preview/upr.png)、[FD 预览](preview/fd.png) 和 [两份带注释的原始片段](docs/6ghz-discovery.md)。

需要复核编码时，点「查看原始字节」展开 Packet Bytes。橙色标出字段，深框圈出所选字节。选择子字段后，位图另标相关位。点字节、偏移下拉框或完整字段表，可反向定位协议树。点「返回所选字段」继续阅读中文解读。UPR 还可比较只见一帧、连续监听和收到请求后三种记录。

29 个技术页提供单独的合成报文。FILS Discovery 和 UPR 可从时间轴点开报文，EDCA 可从延伸算例查看 WMM 参数。其他页的报文和接收记录可从收发步骤展开。Beacon 筛选只统计带信标对照表的页面。

| 从哪里打开 | 可以核对的变化 |
| --- | --- |
| [漫游](index.html#features/roam) | 跟随候选 BSSID，从邻居报告、BTM 接受或拒绝，一直读到新 AP 的重关联结果。[手机预览](preview/roam-bytes-mobile.png) |
| [FTM](index.html#features/ftm) | 先查角色位，随后把跟随令牌与上一轮配对，用 AP 和终端的两段时间差复算 6 m。 |
| [OFDMA](index.html#features/ofdma) 和 [MU-MIMO](index.html#features/mu) | 对比相同的两名用户分到两个 RU 或在同一 RU 上分流时的字段。[上行调度预览](preview/trigger-bytes.png) |
| [320 MHz](index.html#features/bw320) 与 [MLO](index.html#features/mlo) | 对照 HE 和 EHT 中心段，检查打孔位图。比较两份信标中的链路地址和 MLD 地址。[打孔预览](preview/eht-bytes.png) |
| [Block ACK](index.html#features/blockack) | 从 ADDBA 协商读到 BAR，再对照接收位图和超时。[块确认预览](preview/blockack-bytes.png) |

### 场景配套实验

| 打开原页 | 可对照的过程与实验 |
| --- | --- |
| [BSS](index.html#features/bss) · [RSN](index.html#features/rsn) | 扫描、认证、能力交集和关联失败。对照家庭、企业 802.1X/EAP、公共 OWE 与开放网络的接入步骤 |
| [EDCA](index.html#features/edca) · [OBSS_PD](index.html#features/obss) | [WMM / EDCA 起发时间和 TXOP](preview/edca.png)，BSS 颜色与 OBSS_PD 判断 |
| [速率自适应](index.html#features/autorate) · [MU-MIMO](index.html#features/mu) | 信噪比、反馈和速率回退，波束成形收益与探测成本 |
| [OFDMA](index.html#features/ofdma) · [打孔](index.html#features/puncture) | 触发帧、上行调度、信道打孔与主信道限制 |
| [TIM](index.html#features/tim) · [漫游](index.html#features/roam) | 传统省电、TIM、DTIM 和 U-APSD，[802.11k/v/r 切换时序](preview/roaming.png) |
| [MLO](index.html#features/mlo) · [UHR](index.html#features/uhr) | STR、NSTR、EMLSR 的收发重叠，比较均值、P95、P99 与丢包 |

拖动 [PSC 频块](index.html#features/psc) 或 [FTM 手机距离](index.html#features/ftm) 可连续查看数值变化。[256-QAM](index.html#features/qam256) 支持点选星座图和方向键移动。[漫游](index.html#features/roam) 的路线、信号变化和切换位置是教学示例，实际行为取决于终端策略和环境。

当前共有 16 类、113 项技术。每项都有独立地址，可直接在浏览器收藏或分享。示意图根据本地选择即时更新，不读取真实网络数据。

[EDCA 手机预览](preview/edca-mobile.png) · [OBSS_PD 实验](preview/obss-lab.png) · [四次握手缺 M4](preview/fourway-missing-mobile.png)

[波束叠加](preview/beam-brief.png) · [队列上报](preview/bsr-brief.png) · [上行功率实验](preview/ulpower-lab.png) · [快速认证](preview/fils-brief.png) · [重排等待](preview/reorder-brief.png)

| 主题 | 项数 | 按图谱顺序打开单项 |
| --- | ---: | --- |
| [网络发现与接入](index.html#features/group/access) | 6 | [Beacon](index.html#features/tsf) · [SSID / BSS](index.html#features/bss) · [MBSSID](index.html#features/mbssid) · [802.11b](index.html#features/legacy) · [ERP](index.html#features/compat) · [FILS Authentication](index.html#features/fils) |
| [6 GHz 发现](index.html#features/group/discovery) | 4 | [PSC](index.html#features/psc) · [RNR](index.html#features/rnr) · [FILS Discovery](index.html#features/fd) · [UPR](index.html#features/upr) |
| [安全与认证](index.html#features/group/security) | 10 | [RSN](index.html#features/rsn) · [WPA2-PSK](index.html#features/wpa2) · [WPA3-SAE](index.html#features/wpa3) · [802.1X](index.html#features/dot1x) · [OWE](index.html#features/owe) · [四次握手](index.html#features/fourway) · [PMF](index.html#features/pmf) · [DPP](index.html#features/dpp) · [Passpoint](index.html#features/passpoint) · [随机 MAC](index.html#features/privacy) |
| [漫游与切换](index.html#features/group/mobility) | 5 | [漫游](index.html#features/roam) · [802.11k](index.html#features/neighbor) · [802.11v](index.html#features/btm) · [802.11r](index.html#features/ft) · [PMKSA](index.html#features/pmksa) |
| [频段与信道](index.html#features/group/spectrum) | 12 | [2.4 GHz](index.html#features/overlap) · [5 GHz](index.html#features/band5) · [6 GHz](index.html#features/band6) · [双频](index.html#features/dual) · [40 MHz](index.html#features/bond) · [160 MHz](index.html#features/wide) · [320 MHz](index.html#features/bw320) · [Puncturing](index.html#features/puncture) · [ACS](index.html#features/acs) · [DFS](index.html#features/dfs) · [CSA](index.html#features/csa) · [AFC](index.html#features/afc) |
| [信道竞争与优先级](index.html#features/group/contention) | 6 | [CCA / NAV](index.html#features/cca) · [CSMA/CA](index.html#features/csma) · [RTS/CTS](index.html#features/rts) · [QoS Mapping](index.html#features/qosmap) · [EDCA](index.html#features/edca) · [TXOP](index.html#features/txop) |
| [干扰与空间复用](index.html#features/group/reuse) | 4 | [CCI / ACI](index.html#features/interference) · [BSS Coloring](index.html#features/color) · [OBSS_PD](index.html#features/obss) · [MAPC](index.html#features/mapc) |
| [多用户调度](index.html#features/group/resource) | 7 | [OFDMA](index.html#features/ofdma) · [Multi-RU](index.html#features/mru) · [BSR / BSRP](index.html#features/bsr) · [Trigger Frame](index.html#features/trigger) · [UL Power Control](index.html#features/ulpower) · [UORA](index.html#features/uora) · [空口公平](index.html#features/fairness) |
| [省电与唤醒](index.html#features/group/power) | 7 | [TIM / DTIM](index.html#features/tim) · [PS-Poll](index.html#features/pspoll) · [U-APSD](index.html#features/uapsd) · [TWT](index.html#features/twt) · [R-TWT](index.html#features/rtwt) · [SMPS](index.html#features/smps) · [802.11ba](index.html#features/wur) |
| [天线与空间传输](index.html#features/group/spatial) | 8 | [SISO](index.html#features/siso) · [MIMO](index.html#features/mimo) · [NSS](index.html#features/nss) · [STBC](index.html#features/stbc) · [CSI](index.html#features/csi) · [Sounding](index.html#features/sounding) · [Beamforming](index.html#features/beam) · [MU-MIMO](index.html#features/mu) |
| [多链路与可靠性](index.html#features/group/links) | 4 | [MLO](index.html#features/mlo) · [TID Mapping](index.html#features/tidmap) · [EMLSR](index.html#features/emlsr) · [UHR](index.html#features/uhr) |
| [调制与编码](index.html#features/group/modulation) | 11 | [DSSS](index.html#features/dsss) · [CCK](index.html#features/cck) · [OFDM](index.html#features/ofdm) · [64-QAM](index.html#features/qam64) · [256-QAM](index.html#features/qam256) · [1024-QAM](index.html#features/qam1024) · [4096-QAM](index.html#features/qam4096) · [FEC](index.html#features/fec) · [Interleaving](index.html#features/interleave) · [DCM](index.html#features/dcm) · [EHT DUP](index.html#features/ehtdup) |
| [信号与传播](index.html#features/group/propagation) | 8 | [链路预算](index.html#features/budget) · [路径损耗](index.html#features/pathloss) · [多径衰落](index.html#features/fading) · [前导码](index.html#features/preamble) · [信道估计](index.html#features/equalizer) · [CFO](index.html#features/cfo) · [EVM](index.html#features/evm) · [GI](index.html#features/gi) |
| [帧、聚合与交付](index.html#features/group/delivery) | 10 | [MAC 地址](index.html#features/macaddr) · [FCS](index.html#features/fcs) · [ACK](index.html#features/retry) · [A-MSDU](index.html#features/amsdu) · [A-MPDU](index.html#features/ampdu) · [ADDBA / DELBA](index.html#features/addba) · [Block ACK](index.html#features/blockack) · [Reordering](index.html#features/reorder) · [组播](index.html#features/multicast) · [GCR](index.html#features/gcr) |
| [速率与性能](index.html#features/group/rate) | 4 | [MCS](index.html#features/mcs) · [PHY Rate](index.html#features/phy) · [Throughput](index.html#features/throughput) · [Rate Control](index.html#features/autorate) |
| [组网、定位与感知](index.html#features/group/location) | 7 | [Mesh](index.html#features/mesh) · [HWMP](index.html#features/hwmp) · [Wi-Fi Direct](index.html#features/direct) · [Wi-Fi Aware](index.html#features/aware) · [802.11mc](index.html#features/ftm) · [802.11az](index.html#features/ranging) · [Wi-Fi 感知](index.html#features/sensing) |

[FTM 测距预览](preview/ftm.png) · [CSA 切换预览](preview/csa.png)

22 个页面带有 Beacon 对照。橙色列显示当前选择，带下划线的列名可以切换。没有对应开关位的机制会展示相关元素、独立帧或选频结果。表中只列说明原理所需的字段，位编号从 0 开始。字段定义可查阅 [IEEE 802.11 公开头文件](https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h)和 [Wireshark 解析器](https://github.com/wireshark/wireshark/blob/master/epan/dissectors/packet-ieee80211.c)。

### 从 OFDM 到多用户传输

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [OFDM](index.html#features/ofdm) | 点选五路子载波，拖动取样线查看合成幅度。连续改变频偏，观察相邻 FFT 频点的功率泄漏。还可调整保护间隔，观察延迟回波。 | [查看时域与频谱](preview/ofdm.png) |
| [OFDMA](index.html#features/ofdma) | 在 20 MHz 信道中点选 RU 或终端，调整报文长度、切换 MCS，观察各用户的数据时长与填充。 | [查看 RU 分配](preview/ofdma.png) |
| [MU-MIMO](index.html#features/mu) | 逐时段对照分时和并发，查看 AP 如何向两台 2×2 终端发送四份数据。改变信道条件，观察并发何时退回分时。 | [查看空间流](preview/mu.png) |

三页之间可直接切换。速率、报文耗时和空间流都使用教学模型。Beacon 展示设备通告的能力。判断一次实际传输是否并发，还需查看对应的数据、用户与资源分配。

OFDMA 主图默认每台终端各接收 96 B。选中一个终端后，可以单独将其报文调到 96～1500 B。各终端需要的符号数分别向上取整，最长的一路决定整轮数据时长。下方的九终端开销示例独立使用 MCS 5 和固定信令开销。MU-MIMO 的每个时段代表一次等长的数据传输。点击任一有效时段或播放按钮，查看正在使用的空间流和各终端累计收到的数据份数。两页都可以切换上下行、点选帧交换步骤查看收发方向。

### 从星座点到连接速率

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [64-QAM](index.html#features/qam64) 至 [4096-QAM](index.html#features/qam4096) | 依次观察两轴编码、每符号新增位数、同样偏移和角点越界。四档放在[同一专题](index.html#stories/denseqam)比较。 | [角点偏移](preview/qam-boundary.png) |
| [MCS](index.html#features/mcs) | 切换 0～13 档，对比星座图、每个点的比特数和纠错冗余。 | [星座图与编码率](preview/mcs.png) |
| [GI](index.html#features/gi) | 调节回波时延和保护间隔，观察取样窗口与三档速率的变化。 | [回波与取样](preview/gi.png) |
| [NSS](index.html#features/nss) | 改变收发链数和信道条件，看八份数据如何分轮发送。 | [并行空间流](preview/nss.png) |
| [PHY Rate](index.html#features/phy) | 拖动 MCS 滑块，切换代际、带宽、空间流和 GI，点公式中的参数回到对应章节。 | [速率计算器](preview/phy.png) |

默认示例为 Wi-Fi 6、80 MHz、MCS 11、2 条空间流和 0.8 μs GI，约 1201 Mbps。四页间切换时，这五个参数会随地址保留。也可以直接打开 [Wi-Fi 7 双流 320 MHz 示例](index.html#features/phy/7-320-13-2-0.8)。速率按单用户占用整条连续信道计算，不含介质访问、信令等开销。分到部分带宽时可看 [OFDMA 的 RU 演示](index.html#features/ofdma)。

### 同一批报文的聚合、确认与重传

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [A-MSDU](index.html#features/amsdu) | 多份 MSDU 共用一个 FCS，斜纹标出受错误牵连的报文。 | [整帧重传](preview/amsdu.png) |
| [A-MPDU](index.html#features/ampdu) | 多个有独立序列号和 FCS 的 MPDU 共享前导码，按帧补发。 | [逐帧校验](preview/ampdu.png) |
| [Block ACK](index.html#features/blockack) | 对照起始序列号、位图首字节和补发队列，还可观察序列号从 4095 回到 0。 | [块确认位图](preview/blockack.png) |

三个页面共用八份报文。点选 A～H 可切换任意首发出错位置。选 [每组四份、C 和 D 出错](index.html#features/amsdu/512-4-12-100-0)，再切换到「C、G」，可以对比错误集中在一组或分散到两组的影响。浅色条表示无丢包的吞吐量，耗时图中的橙色段表示补发。

点选「逐次查看发送」中的任一时段，查看这次发送对应的报文、接入、前导码、数据和响应耗时。打开 [Block ACK 序列号回绕示例](index.html#features/blockack/512-4-68-4092-0)，选中第二组补发，首发位图的 b2 对应序列号 2，补发队列中这一组只需重发 G。[查看时间轴与位图](preview/blockack-detail.png)

有效吞吐量按成功交付且不重复的 MSDU 比特数除以总耗时估算。教学模型假定八份报文已经就绪，补发一次即成功，接入、前导码和响应等待使用固定示例时长。展开「逐次查看耗时与计算假设」可检查每次发送的帧长、符号数、响应和耗时。应用实测还受排队、信道竞争、上层协议及其他链路影响。

### 从 PHY Rate 到应用吞吐量

[Throughput 交互页](index.html#features/throughput) · [损耗图预览](preview/throughput.png) · [TCP 示例](index.html#features/throughput/512-8-4-100-0_2_1)

从 PHY Rate 计算器带入链路参数，或从 A-MSDU、A-MPDU 和 Block ACK 带入同一批报文。可点选首发出错位置，比较逐包发送和两种聚合方式。损耗图可以切换 Mbps 和占初始 PHY 速率的百分比，展开每一行可查看计入的时间或扣除的字节数。

点击「保存当前对照」可暂存当前参数。调整发送方式、报文错误或接入方式后，速率栏会显示应用吞吐量的变化。点击「最大损耗」可直接展开对应的计算。对照仅在本次页面内保留，刷新、离开或重置页面时清除。

默认示例以 68.8 Mbps 发送 8 份 512 B 的 MSDU，用 A-MPDU 聚合，C 首发出错。MAC 层约为 34.0 Mbps。按无选项 IPv4、UDP 和 LLC/SNAP 头部估算，应用约为 31.6 Mbps。TCP 示例另计反向确认，假设每两段数据回一个纯 TCP ACK，四份反向报文按相同链路速率与聚合策略发送。表中各项差值取决于加入开销的先后顺序。

实测对照框接收用户输入的应用层速率，仅在当前页面显示。输入值不会进入链接，也不参与损耗分摊。默认每次接入按 100 μs 估算，切换到「CSMA/CA」可按多台终端的竞争过程计算正向接入耗时。

### 多台终端怎样竞争信道

[CSMA/CA 交互页](index.html#features/csma) · [碰撞时刻预览](preview/csma.png) · [联动损耗图](preview/csma-throughput.png) · [同一轮的 Throughput 页面](index.html#features/throughput/512-8-0-100-0!3-1)

在「信道竞争与优先级」中选择 CSMA/CA，切换 2～5 台终端、错峰起步、同槽碰撞或随机退避。可播放、暂停、调速、逐步前后查看或直接点选某一列。列宽相同，时间按每步显示的微秒数累加。下方的耗时条按时长占比分段。

点选上方的终端可跟踪它在各步骤的退避值。圆环表示剩余时隙相对于该终端竞争窗口上限 CW 的比例。点击「定位下次起发」可跳到这台终端下一次争得发送机会的时刻。跟踪栏统计截至当前步骤的尝试和碰撞，页尾表格统计完整一轮。

默认示例中 A 和 B 同时从 2 数到 0，C 从 5 数到 3 后冻结。超时后 A、B 的竞争窗口从 15 增到 31，分别抽到 4 和 9，C 保留 3 并先发。3 台终端各交付 8 份 512 B 报文，合计等待与退避 235 μs，碰撞与超时 624.8 μs，正常交换 1826.4 μs，应用合计约 34.02 Mbps。

点击「在 Throughput 查看损耗」可继续调整 PHY、聚合方式、出错报文和传输层协议。选中的出错位置对每台终端都生效。返回竞争回放时会沿用终端数和随机种子。竞争和碰撞损耗在整条信道上统计，重叠发送只占一段时间，正向重传无需重复加入固定接入开销。TCP 反向确认在正向传输后另计，仍采用固定接入时间。

这个单信道 DCF 教学模型默认各终端彼此可听，也可从 RTS/CTS 页带入隐藏节点场景。示例采用统一的帧间等待和超时，假设碰撞后一直重试到成功，没有模拟捕获效应、不同优先级和重试上限。

### RTS/CTS 与隐藏节点

[关闭保护](index.html#features/rts) · [开启保护](index.html#features/rts/512-8-0-100-0!2-17908-h1) · [同槽发出 RTS](index.html#features/rts/512-8-0-100-0!2-1-h1) · [互相可听](index.html#features/rts/512-8-0-100-0!2-17908-v1)

默认场景中 A 和 B 都能听到 AP，但互相听不到。A、B 的初始退避分别为 2 和 11。关闭保护时 B 晚 81 μs 发送，两个 DATA 在 AP 处重叠。开启后，B 能听到 AP 的 CTS，按其中的 Duration 更新 NAV，保留 5 个退避时隙。

两幅拓扑图以当前讲解步骤的结束时刻为准，共用同一条正向时间刻度。选择「逐步讲解」中的开关从开局观察对应过程。用「跳到」按钮查看碰撞、预约等关键事件。点击拓扑图上的开关标题可切换到另一侧对应步骤。播放从初始抽签开始，进度滑块按事件推进。展开逐帧时序可以查看单次交换中各方的发送和预约时段。

| 默认报文配置 | 关闭 RTS/CTS | 开启 RTS/CTS |
| --- | ---: | ---: |
| A、B 互相听不到 | 3 次 DATA 碰撞，14.96 Mbps | 0 次 RTS 碰撞，39.96 Mbps |
| A、B 互相可听 | 0 次碰撞，44.00 Mbps | 0 次碰撞，39.04 Mbps |

对照表按相同初始退避和报文计算整轮应用合计吞吐量。示例中每次成功预约额外占用 88 μs，包含 RTS、CTS 和两段 SIFS。预约失败时，冲突与超时单独计入损耗。若另一台隐藏终端在 AP 响应开始前起发，模型按本次交换失败处理，重叠的空口时间只计算一次。选择 3～5 台终端时，仅 A 和 B 之间可能互相听不到。其他终端均可互听。

[数据碰撞预览](preview/rts.png) · [CTS 与 NAV 预览](preview/rts-on.png) · [Throughput 预约开销预览](preview/rts-throughput.png)

## 项目结构

首次打开技术详情时，若脚本或样式读取失败，页面会显示文件路径。检查文件或网络后，点击「重新加载演示」即可继续。也可返回图谱，再打开任一技术详情。已经成功执行的脚本在同一页面内只运行一次。

[首页入口](index.html)启动时加载通用资源。技术详情专用脚本和样式在 `template[data-lesson-assets]` 中按依赖顺序声明，首次进入详情时加载一次。解析表在需要报文的收发过程展开后读取。同一功能的 JavaScript 和 CSS 放在一起。浏览器按 `defer` 脚本在页面中的顺序执行，新增脚本时将它放在依赖项之后，保留 [app.js](src/site/app.js) 在最后启动页面。CSS 中的图片路径相对于样式文件，页面里的图片和海报路径相对于 `index.html`。

| 想修改的内容 | 目录 | 入口文件 |
| --- | --- | --- |
| 全站导航、搜索、配色和图标 | [src/site/](src/site/) | [app.js](src/site/app.js) · [style.css](src/site/style.css) · [icons.js](src/site/icons.js) |
| 时间轴、技术分组、正文和观察依据 | [src/content/](src/content/) | [data.js](src/content/data.js) · [topics.js](src/content/topics.js) · [observations.js](src/content/observations.js) |
| 代际和场景筛选、技术卡片、详情布局 | [src/pages/](src/pages/) | [catalog.js](src/pages/catalog.js) · [explore.js](src/pages/explore.js) · [learn.js](src/pages/learn.js) · [learn.css](src/pages/learn.css) |
| 分层演示、参数实验与过程 | [src/lessons/](src/lessons/) | [覆盖与交付](src/lessons/air.js) · [信号与编码](src/lessons/signals.js) · [接入与感知](src/lessons/services.js) · [模型与参数](src/lessons/engine.js) · [示例报文](src/frames/lesson-packets.js) · [测试](tests/lessons.test.cjs) |
| 独立机制与技术专题 | [src/lessons/](src/lessons/) · [src/pages/](src/pages/) | [16 项机制](src/lessons/mechanisms.js) · [24 项机制](src/lessons/foundations.js) · [场景与分支](src/content/scenarios.js) · [场景路径](src/pages/paths.js) · [专题分组与模型](src/pages/journeys.js) · [专题交互与页面](src/pages/stories.js) · [专题样式](src/pages/stories.css) |
| 简明演示、概念对照与日常问法 | [src/content/](src/content/) · [src/pages/](src/pages/) | [示例数据](src/content/primers.js) · [交互](src/pages/primer.js) · [样式](src/pages/primer.css) · [搜索](src/pages/search.js) · [测试](tests/primers.test.cjs) |
| 主实验、参数对照、信标差异 | [src/labs/](src/labs/) | [labs.js](src/labs/labs.js) · [studio.js](src/labs/studio.js) · [beacon.js](src/labs/beacon.js) |
| 场景配套实验 | [src/cases/](src/cases/) | [case-models.js](src/cases/case-models.js) 计算，[case-view.js](src/cases/case-view.js) 绘制，[cases.css](src/cases/cases.css) 控制布局 |
| 报文解析和合成报文 | [src/frames/](src/frames/) | [TShark 解析数据](src/frames/packet-pdml.js) · [术语](src/frames/packet-terms.js) · [解析值与位段](src/frames/packet-decode.js) · [协议树](src/frames/packet-tree.js) · [帧字段与偏移](src/frames/frames.js) · [多帧交换](src/frames/exchanges.js) · [网络通告](src/frames/operation-examples.js) · [示例入口](src/frames/packet-examples.js) |
| 收发和计算过程 | [src/trails/](src/trails/) | [trails.js](src/trails/trails.js) 管理步骤、模式和字段定位，[trails.css](src/trails/trails.css) 控制布局 |

[assets/](assets/) 存放设备插图、站点标志和绘图提示词。[docs/](docs/) 存放设计规范和报文解读，[preview/](preview/) 存放桌面与手机截图，[tests/](tests/) 存放测试、合成样本生成器和引用清单。

### 查找实验代码

| 功能 | 实现 | 对应测试 |
| --- | --- | --- |
| 发送时间轴、滑块、漫游信号与对照 | [studio.js](src/labs/studio.js) · [studio.css](src/labs/studio.css) | [时间轴和图表单位](tests/studio.test.cjs) |
| 目录筛选、阅读路径、趋势与代际对比 | [explore.js](src/pages/explore.js) · [explore.css](src/pages/explore.css) · [catalog.css](src/pages/catalog.css) | [分类与地址](tests/catalog.test.cjs) |
| OFDM 时域、频谱与取样 | [ofdm.js](src/labs/ofdm.js) · [experiments.css](src/labs/experiments.css) | [正交性与频偏泄漏](tests/ofdm.test.cjs) |
| OFDMA、MU-MIMO、保护间隔与帧交换 | [multiuser.js](src/labs/multiuser.js) · [multiuser.css](src/labs/multiuser.css) · [radio.js](src/labs/radio.js) · [radio.css](src/labs/radio.css) | [RU 与空间流调度](tests/multiuser.test.cjs) |
| 逐步核对报文、计算与缺失记录 | [独立核对过程](src/trails/evidence-trails.js) · [配套帧](src/frames/evidence-frames.js) · [字段解读](src/frames/packet-decode.js) | [各模式和异常分支](tests/evidence.test.cjs) · [独立字节解码](tests/check_trails.py) · [桌面和触控走查](tests/browser-check.cjs) |
| MCS、GI、NSS 和整带速率 | [rate.js](src/labs/rate.js) · [rate.css](src/labs/rate.css) | [速率组合与跨页参数](tests/rate.test.cjs) |
| 聚合、确认与重传 | [aggregation.js](src/labs/aggregation.js) · [aggregation.css](src/labs/aggregation.css) | [帧长、耗时和位图](tests/aggregation.test.cjs) |
| 吞吐量损耗和实测对照 | [throughput.js](src/labs/throughput.js) · [throughput.css](src/labs/throughput.css) | [开销、超时和载荷](tests/throughput.test.cjs) |
| CSMA/CA 共享信道时间轴 | [csma.js](src/labs/csma.js) · [csma.css](src/labs/csma.css) | [退避、冻结和重传](tests/csma.test.cjs) |
| RTS/CTS 与隐藏节点 | [rts.js](src/labs/rts.js) · [rts.css](src/labs/rts.css) | [碰撞、NAV 和保护耗时](tests/rts.test.cjs) |

过程面板按主题分成八份模型，分别是[网络发现与测距](src/trails/discovery-trails.js)、[信道和频谱](src/trails/spectrum-trails.js)、[竞争与省电](src/trails/queue-trails.js)、[调制](src/trails/signal-trails.js)、[性能](src/trails/performance-trails.js)、[安全接入](src/trails/access-trails.js)、[聚合与调度](src/trails/delivery-trails.js)、[关联、漫游与多链路](src/trails/link-trails.js)。

### 跨页参数

整带速率计算器与 OFDMA 共用 MCS 表和 `phyRate()`。`simulateBatch()` 根据速率计算每批报文的发送和补发时间，`contentionRun()` 将这些事件排入共享信道时间轴。RTS/CTS 复用这条时间轴和播放器，分别调用 `throughputModel()` 比较开关保护的结果。

- [同频回程](index.html#features/mesh/1-1)的两段数字分别选择连接方式和接入速率。[链路预算](index.html#features/budget/0-93-0)的三段数字分别对应手机发送选项、损耗 93 dB 和路由器发送选项。选项从 0 开始计数。重置后移除参数，简明演示和过程层始终各用独立输入。
- [聚合示例](index.html#features/amsdu/512-4-12-100-0)的前五个参数依次为每份字节数、每组报文数、首发错误位掩码（最低位对应 A）、首组起始序列号和速率预设索引。下划线后可附加发送方式、传输层协议、自定义 PHY 参数和百分比视图。
- [竞争示例](index.html#features/throughput/512-8-0-100-0!3-1)的 `!3-1` 表示 3 台终端和种子 1。种子 0、1 对应两种预设开局。
- [隐藏节点示例](index.html#features/rts/512-8-0-100-0!2-17908-h1)的 `-h1` 中，`h` 表示 A、B 互相听不到，`v` 表示互相可听，末位 1 或 0 表示是否开启保护。

## 继续扩充内容

修改界面或新增交互前，先阅读[页面与交互设计规范](docs/design.md)。修改后提供本地预览和变更说明，待仓库所有者明确通过 review 后再提交和推送。

### 增加技术条目

若三层共用一套计算，可按 [Mesh 示例](src/lessons/air.js)在 [src/lessons/](src/lessons/) 中登记一个模型。`extraLessons` 自动生成目录资料、简明演示、主实验、固定算例和分步过程。仍需登记分类、图标、场景、搜索、概念对照与引用，补充测试。需要定制主实验或配套过程时，按下列文件分别登记。

1. 在 [topics.js](src/content/topics.js) 的 `protocolTopics` 填写简称、中文标题、原理、读图提示、关联节点和检索别名。在 `syllabus` 对应分组列入条目键。已有时间轴内容可复用 [data.js](src/content/data.js) 的 `features` 条目。
2. 在 [icons.js](src/site/icons.js) 的 `topicIcons` 登记图标，在 [topics.js](src/content/topics.js) 指定唯一主题，在 [catalog.js](src/pages/catalog.js) 核对代际，在 [scenarios.js](src/content/scenarios.js) 登记相关现象和阅读顺序。卡片、路径和详情共用同一个条目键。在 [primers.js](src/content/primers.js) 为它写一条简明说明、一个可切换示例和一个追问，再登记到适用的概念对照组。
3. 在 [labs.js](src/labs/labs.js) 的 `labFor()` 绑定主实验。需要信标对照时，在 [beacon.js](src/labs/beacon.js) 中登记条目和字段，让演示和对照表共用选择状态。
4. 在 [observations.js](src/content/observations.js) 中记录算例、判断依据与出处。在 [trails.js](src/trails/trails.js) 的 `trailIndex` 关联过程模型。涉及报文时，用 [frames.js](src/frames/frames.js) 的有序字段生成原始字节、结构与偏移。
5. 若需在时间轴展示，将条目键加入对应节点的 `features` 列表。前 3 项决定设备图上的标注。单纯的相关技术可只关联时间节点。例如 [OFDM 相关节点](preview/ofdm-links-mobile.png)合并了 802.11a/b、802.11g 和 Wi-Fi 4、5、6、6E、7。
6. 通过 `index.html#features/条目键` 验证直达、刷新、重置和移动端排版，补充分类、帧和算例测试。

### 增加年代与分支

- 在 [data.js](src/content/data.js) 的 `timeline` 中按时间插入新节点。保留已有 `id` 以兼容旧链接。默认显示的节点由 [app.js](src/site/app.js) 中的 `initial` 控制。
- `art` 对应 [设备图集](assets/devices.png) 中从左到右、从上到下的 0 至 8 号插图。Wi-Fi 7 的原图见[高清单图](assets/router.png)。页面实际使用[图集 WebP](assets/devices.webp) 和[单图 WebP](assets/router.webp)。改图时保持像素尺寸和切片顺序。`hotPositions` 使用 720 × 500 的图板坐标。插图由内置 imagegen 制作，[生成提示词](assets/prompts.md) 可供延续画风。
- 在 `branches` 中增加场景。每个 `rows` 条目依次填写标准编号、名称、频段、带宽和应用说明。

## 运行检查

在项目根目录执行。浏览站点本身无需安装以下测试工具。

| 命令 | 环境和检查范围 |
| --- | --- |
| `node --test tests/*.test.cjs` | Node.js，离线检查入口资源、文档链接、模型、分类、字节和源码引用。可单独运行 `node --test tests/rate.test.cjs` 等测试。 |
| `node tests/browser-check.cjs` | Playwright 和 Chromium，离线检查六种宽度、手机触控、场景切换、字段联动和旧链接。可用环境变量 `PW_CHANNEL=chrome` 选择本机 Chrome。 |
| `python tests/check_frames.py` | Python、Scapy 2.6.1 和 Node.js，独立解码[合成帧](tests/frame-samples.cjs)，核对字段与 FCS。 |
| `python tests/check_trails.py` | 同上，检查[过程样本](tests/trail-samples.cjs)的嵌套元素、分隔符、EAPOL、HE 元数据和预设的校验错误。 |

### 用 TShark 复核协议树

英文树保留解析器的字段名。以 [UORA](index.html#features/uora) 为例，TShark 4.6.0 显示 `No More RA-RU: False`。[IEEE 802.11be-2024](https://ieeexplore.ieee.org/document/11090080) 第 158 页图 9-90h 和图后正文将 HE 用户项的该位称为 More RA-RU。先读公共信息 B16，本例 B16 为 0，B31 保留并填 0，不能由此推断后续分配。

本地另可运行 `python tests/check_tshark.py`，使用 Python 3.10 以上、Node.js 和 TShark 4.6.0。可通过 `--tshark` 指定可执行文件。检查只读取项目生成的样例，无需无线网卡。常规离线测试直接读取已保存的解析数据。

1. [样例清单](tests/tshark-samples.cjs)遍历独立报文、收发步骤、WMM、TIM 和发现时间轴。相同字节复用解析结果。一个 A-MPDU 按原始边界分成多个 MPDU。HE 元数据只补 Radiotap 头，偏移仍从 HE 字段算起。
2. [复核脚本](tests/check_tshark.py)分别按有无 FCS 写入 PCAP，使用 `-n -T pdml` 核对协议层级、英文显示值、过滤字段与范围。另逐帧核对时间轴的序号、时间戳和 FCS。输出目录 `tmp/tshark/` 中的 `audit.md` 按页面和模式索引 PCAP 记录。
3. 有意更新样例后，用 `python tests/check_tshark.py --write` 重新生成英文树，再运行 `node --test tests/*.test.cjs` 检查全部节点和中文解读的对应关系。另生成 `tmp/tshark/sae-he.pcap`，含四份 SAE 认证帧和两组按令牌配对的 HE 探测公告与反馈。每条记录另加 9 字节 Radiotap 头，标明 FCS 存在。TShark 4.6.0 从每份反馈解出 64 组角度，末尾 32 字节 MU 专用报告由 [Scapy 检查脚本](tests/check_trails.py)另行按位核对。

### 核对源码引用

- `node --test tests/*.test.cjs` 离线比对页面、脚本、文档和[行号清单](tests/source-links.json)，发现未登记、已失去引用或未固定版本的目标。
- `node tests/check-sources.cjs` 联网读取指定版本的 GitHub 和 Android Gitiles 源文件，按原始换行检查范围内的每个标识符或数值。下载失败会单独报错。网站本身不会发起这些请求。
- [GitHub Actions](.github/workflows/checks.yml) 在推送到 `main`、提交 PR 或手动触发时执行上表全部检查：模型测试、Scapy 交叉校验和源码行号核对在同一个任务中依次运行，浏览器走查在独立任务中安装 Playwright 与 Chromium 后运行。

新增行号引用时，用标签或完整提交号固定版本。在清单的对应文件下登记行号及预期字段。比如 [Basic Trigger 的逐用户字段](preview/trigger-bytes.png)需要同时核对 AID、RU 和空间流，分别给出对应字段名。修改版本后按源码原文重新定位，再运行联网检查。

## 内容口径

以项目中的 Rohde & Schwarz 海报为主线，年份与认证事件参考 [IEEE 工作组时间表](https://www.ieee802.org/11/Reports/802.11_Timelines.htm)和 Wi-Fi 联盟公告。早期使用标准批准年份，Wi-Fi 6、6E、7 使用认证启动年份。Wi-Fi 8 展示研究方向。1999 年的 a 与 b 并列，Wi-Fi 6E 单列以说明 6 GHz 扩展。

速率统一比较理想条件下的单链路物理层峰值。Wi-Fi 7 按海报中的 8 条空间流和 320 MHz 信道展示约 23 Gbps，详见 [HPE 速率示例](https://networkingdocs.hpe.com/documentation/us/en/software/mist/mist-wireless/topics/concept/mist-wireless-wi-fi-7-considerations.html) 与 [Cisco 技术说明](https://www.cisco.com/c/dam/en_us/abm/clorado-tech-day-wireless.pdf#page=21)。各国和地区的频谱开放范围不同，实际设备和网络表现也会有差异。

设备插图用于区分时代，天线外形和标注位置均为示意。交互演示用于解释原理，不能作为测速或射频仿真工具。
