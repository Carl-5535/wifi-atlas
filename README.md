# Wi-Fi 演进图鉴

双击 [index.html](index.html) 即可浏览。页面、交互演示和设备插图均可离线运行，无需构建或安装依赖。参考资料中的外部链接需要联网。请保留随项目提供的 PDF 文件名，以便在参考资料中直接打开原始海报。

[桌面预览](preview/desktop.png) · [手机预览](preview/mobile.png) · [技术图谱预览](preview/topics.png) · [信标对照预览](preview/beacon.png)

## 页面架构

| 页面 | 直接打开的示例 | 读者可以做什么 |
| --- | --- | --- |
| 演进历程 | [从 1997 年开始](index.html#timeline/legacy) | 选取节点、左右切换、自动播放、点击设备标注 |
| 技术图谱 | [全部技术](index.html#features) | 分组浏览、切换演示参数、查看信标字段与相关年代 |
| 代际对比 | [Wi-Fi 6 与 Wi-Fi 7](index.html#compare/ax,be) | 选择两个节点，交换位置，点击代表性特性 |
| 应用分支 | [物联网](index.html#branches/iot) | 切换家庭与办公、物联网、毫米波通信和车联网 |

首页从 Wi-Fi 7 开始，点击「自动播放」可从 1997 年顺序浏览。在时间轴页面使用左右方向键或在主图上左右滑动可切换年代。按 Ctrl K 或 ⌘ K 搜索，回车打开第一项，Esc 关闭弹窗。

## 交互式技术页

当前共有 9 类、48 项技术。每项都有独立地址，可直接在浏览器收藏或分享。示意图根据本地选择即时更新，不读取真实网络数据。

- [6 GHz 发现](index.html#features/group/discovery) 包含 PSC、RNR、FILS Discovery 和 UPR。
- [定位与测距](index.html#features/group/location) 通过 [802.11mc · FTM](index.html#features/ftm) 演示往返时间与距离的关系，区分模拟测距和匿名信标样本。[查看测距预览](preview/ftm.png)
- [信道与频谱](index.html#features/group/spectrum) 展示主信道、宽信道中心、DFS 及选频方式。打开 [CSA 信道切换公告](index.html#features/csa) 可逐帧查看切换时机、发送限制与公告字节。[查看切换预览](preview/csa.png)
- [网络与接入](index.html#features/group/access) 介绍 SSID、BSS、多 BSSID 通告、速率集与漫游。
- [安全与认证](index.html#features/group/security) 对照 WPA2、WPA3、RSN 和 PMF。
- [天线与链路](index.html#features/group/spatial)、[多用户调度](index.html#features/group/resource)和[调制与编码](index.html#features/group/modulation) 展示多链路、资源分配及信号传输。
- [速率与吞吐量](index.html#features/group/rate) 从调制、符号时长和空间流算出物理层速率，再比较聚合、确认与重传对有效吞吐量的影响。

21 个页面带有 Beacon 对照。橙色列显示当前选择，带下划线的列名可以切换。没有对应开关位的机制会展示相关元素、独立帧或选频结果。表中只列说明原理所需的字段，位编号从 0 开始。字段定义可查阅 [IEEE 802.11 公开头文件](https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h)和 [Wireshark 解析器](https://github.com/wireshark/wireshark/blob/master/epan/dissectors/packet-ieee80211.c)。

### 从 OFDM 到多用户传输

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [OFDM](index.html#features/ofdm) | 改变频偏，观察相邻子载波的零点。调整保护间隔，查看延迟回波是否进入 FFT 取样窗口。 | [查看频谱](preview/ofdm.png) |
| [OFDMA](index.html#features/ofdma) | 在 20 MHz 信道中点选 RU、切换 MCS，比较 9 台终端收取不同大小报文的时间。 | [查看 RU 分配](preview/ofdma.png) |
| [MU-MIMO](index.html#features/mu) | 比较两台 2×2 终端的分时与并发传输，观察预编码、信道探测和上行触发。 | [查看空间流](preview/mu.png) |

三页之间可直接切换。速率、报文耗时和空间流都使用教学模型。Beacon 展示设备通告的能力。判断一次实际传输是否并发，还需查看对应的数据、用户与资源分配。

### 从星座点到连接速率

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [MCS](index.html#features/mcs) | 切换 0～13 档，对比星座图、每个点的比特数和纠错冗余。 | [星座图与编码率](preview/mcs.png) |
| [GI](index.html#features/gi) | 调节回波时延和保护间隔，观察取样窗口与三档速率的变化。 | [回波与取样](preview/gi.png) |
| [NSS](index.html#features/nss) | 改变收发链数和信道条件，看八份数据如何分轮发送。 | [并行空间流](preview/nss.png) |
| [PHY Rate](index.html#features/phy) | 拖动 MCS 滑块，切换代际、带宽、空间流和 GI，点公式中的参数回到对应章节。 | [速率计算器](preview/phy.png) |

默认示例为 Wi-Fi 6、80 MHz、MCS 11、2 条空间流和 0.8 μs GI，约 1201 Mbps。四页间切换时，这五个参数会随地址保留。也可以直接打开 [Wi-Fi 7 双流 320 MHz 示例](index.html#features/phy/7-320-13-2-0.8)。速率按单用户占用整条连续信道计算，不含介质访问、信令等开销。分到部分带宽时可看 [OFDMA 的 RU 演示](index.html#features/ofdma)。

### 同一批报文的三种发法

| 交互页面 | 可以观察什么 | 页面预览 |
| --- | --- | --- |
| [A-MSDU](index.html#features/amsdu) | 多份 MSDU 共用一个 FCS，斜纹标出受错误牵连的报文。 | [整帧重传](preview/amsdu.png) |
| [A-MPDU](index.html#features/ampdu) | 多个有独立序列号和 FCS 的 MPDU 共享前导码，按帧补发。 | [逐帧校验](preview/ampdu.png) |
| [Block ACK](index.html#features/blockack) | 对照起始序列号、位图首字节和补发队列，还可观察序列号从 4095 回到 0。 | [块确认位图](preview/blockack.png) |

三个页面共用八份报文。点选 A～H 可切换任意首发出错位置。选 [每组四份、C 和 D 出错](index.html#features/amsdu/512-4-12-100-0)，再切换到「C、G」，可以对比错误集中在一组或分散到两组的影响。浅色条表示无丢包的吞吐量，耗时图中的橙色段表示补发。

有效吞吐量按成功交付且不重复的 MSDU 比特数除以总耗时估算。教学模型假定八份报文已经就绪，补发一次即成功，接入、前导码和响应等待使用固定示例时长。展开「逐次查看耗时与计算假设」可检查每次发送的帧长、符号数、响应和耗时。应用实测还受排队、信道竞争、上层协议及其他链路影响。

### 从 PHY Rate 到应用吞吐量

[Throughput 交互页](index.html#features/throughput) · [损耗图预览](preview/throughput.png) · [TCP 示例](index.html#features/throughput/512-8-4-100-0_2_1)

从 PHY Rate 计算器带入链路参数，或从 A-MSDU、A-MPDU 和 Block ACK 带入同一批报文。可点选首发出错位置，比较逐包发送和两种聚合方式。损耗图可以切换 Mbps 和占初始 PHY 速率的百分比，展开每一行可查看计入的时间或扣除的字节数。

默认示例以 68.8 Mbps 发送 8 份 512 B 的 MSDU，用 A-MPDU 聚合，C 首发出错。MAC 层约为 34.0 Mbps。按无选项 IPv4、UDP 和 LLC/SNAP 头部估算，应用约为 31.6 Mbps。TCP 示例另计反向确认，假设每两段数据回一个纯 TCP ACK，四份反向报文按相同链路速率与聚合策略发送。表中各项差值取决于加入开销的先后顺序。

实测对照框接收用户输入的应用层速率，仅在当前页面显示。输入值不会进入链接，也不参与损耗分摊。默认每次接入按 100 μs 估算，切换到「CSMA/CA」可按多台终端的竞争过程计算正向接入耗时。

### 多台终端怎样竞争信道

[CSMA/CA 交互页](index.html#features/csma) · [碰撞时刻预览](preview/csma.png) · [联动损耗图](preview/csma-throughput.png) · [同一轮的 Throughput 页面](index.html#features/throughput/512-8-0-100-0!3-1)

在「网络与接入」中选择 CSMA/CA，切换 2～5 台终端、错峰起步、同槽碰撞或随机退避。可播放、暂停、调速、逐步前后查看或直接点选某一列。列宽相同，时间按每步显示的微秒数累加。下方的耗时条按时长占比分段。

默认示例中 A 和 B 同时从 2 数到 0，C 从 5 数到 3 后冻结。超时后 A、B 的竞争窗口从 15 增到 31，分别抽到 4 和 9，C 保留 3 并先发。3 台终端各交付 8 份 512 B 报文，合计等待与退避 235 μs，碰撞与超时 624.8 μs，正常交换 1826.4 μs，应用合计约 34.02 Mbps。

点击「在 Throughput 查看损耗」可继续调整 PHY、聚合方式、出错报文和传输层协议。选中的出错位置对每台终端都生效。返回竞争回放时会沿用终端数和随机种子。竞争和碰撞损耗在整条信道上统计，重叠发送只占一段时间，正向重传无需重复加入固定接入开销。TCP 反向确认在正向传输后另计，仍采用固定接入时间。

这是单信道、各终端彼此可听的 DCF 教学模型。示例采用统一的帧间等待和超时，假设碰撞后一直重试到成功，没有模拟隐藏节点、捕获效应、不同优先级和重试上限。

## 继续扩充内容

修改后先提供本地预览和变更说明，待仓库所有者明确通过 review 后再提交和推送。

### 增加技术条目

1. 在 [topics.js](topics.js) 的 `protocolTopics` 中填写简称、中文标题、原理、读图提示、关联节点和检索别名。在 `syllabus` 对应分组列入条目键。已有时间轴内容可复用 [data.js](data.js) 的 `features` 条目。
2. 在 [labs.js](labs.js) 的 `labFor()` 中绑定相应演示。需要信标对照时，在 [beacon.js](beacon.js) 中登记条目并添加字段。演示和对照表共用选择状态。
3. [learn.js](learn.js) 处理技术目录、详情和交互，[learn.css](learn.css) 负责图表与响应式版式。原有首页和导航逻辑位于 [app.js](app.js)，全站样式位于 [style.css](style.css)。
4. 若需在时间轴展示，另将条目键加入对应节点的 `features` 列表。前 3 项决定设备图上的标注。单纯的相关技术可只关联时间节点，不占用标注。
5. 通过 `index.html#features/条目键` 验证直达、刷新、重置和移动端排版，补充相关参考资料。

OFDM、OFDMA 和 MU-MIMO 的图形、可展开示例与帧交换流程集中在 [radio.js](radio.js)，对应样式在 [radio.css](radio.css)。三个条目的内容与别名仍在 [topics.js](topics.js) 中维护。

四个速率页面由 [rate.js](rate.js) 和 [rate.css](rate.css) 实现。整带计算器与 OFDMA 示例共用 MCS 表和 `phyRate()`。修改公式或地址参数后，可在项目根目录运行 `node --test tests/rate.test.cjs` 校验所有可选组合和跨页参数。浏览网站本身无需 Node.js。

聚合和重传示例由 [aggregation.js](aggregation.js) 和 [aggregation.css](aggregation.css) 实现。`simulateBatch()` 复用物理层速率模型。可运行 `node --test tests/aggregation.test.cjs` 校验帧长、耗时、重传范围和位图。地址中的前五个参数依次为每份字节数、每组报文数、首发错误位掩码（最低位对应 A）、首组起始序列号和速率预设索引。下划线后可选的参数记录发送方式、传输层协议、自定义 PHY 参数及百分比视图。

[throughput.js](throughput.js) 和 [throughput.css](throughput.css) 负责逐项损耗图和实测对照。`node --test tests/throughput.test.cjs` 可核对 MAC 层与原聚合模型的一致性、超时与补发是否重复计费、TCP 反向报文耗时和应用层载荷。

[csma.js](csma.js) 和 [csma.css](csma.css) 实现共享信道时间轴。`contentionRun()` 复用 `simulateBatch()` 返回的发送与补发序列。报文参数末尾可选的 `!3-1` 表示 3 台终端和种子 1，种子 0、1 对应两种预设开局。运行 `node --test tests/csma.test.cjs` 可校验倒计时、冻结与窗口变化、重传、链接还原和跨页面耗时。

### 增加年代与分支

- 在 `timeline` 中按时间插入新节点。保留已有 `id` 以兼容旧链接。默认显示的节点由 `app.js` 中的 `initial` 控制。
- `art` 对应 [设备图集](assets/devices.png) 中从左到右、从上到下的 0 至 8 号插图。Wi-Fi 7 的主视图使用[高清单图](assets/router.png)。`hotPositions` 使用 720 × 500 的图板坐标。插图由内置 imagegen 制作，[生成提示词](assets/prompts.md) 可供延续画风。
- 在 `branches` 中增加场景。每个 `rows` 条目依次填写标准编号、名称、频段、带宽和应用说明。

## 内容口径

以项目中的 Rohde & Schwarz 海报为主线，年份与认证事件参考 [IEEE 工作组时间表](https://www.ieee802.org/11/Reports/802.11_Timelines.htm)和 Wi-Fi 联盟公告。早期使用标准批准年份，Wi-Fi 6、6E、7 使用认证启动年份。Wi-Fi 8 展示研究方向。1999 年的 a 与 b 并列，Wi-Fi 6E 单列以说明 6 GHz 扩展。

速率统一比较理想条件下的单链路物理层峰值。Wi-Fi 7 按海报中的 8 条空间流和 320 MHz 信道展示约 23 Gbps，详见 [HPE 速率示例](https://networkingdocs.hpe.com/documentation/us/en/software/mist/mist-wireless/topics/concept/mist-wireless-wi-fi-7-considerations.html) 与 [Cisco 技术说明](https://www.cisco.com/c/dam/en_us/abm/clorado-tech-day-wireless.pdf#page=21)。各国和地区的频谱开放范围不同，实际设备和网络表现也会有差异。

设备插图用于区分时代，天线外形和标注位置均为示意。交互演示用于解释原理，不能作为测速或射频仿真工具。
