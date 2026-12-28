# 6 GHz 网络发现｜UPR 与 FILS Discovery 逐字段对照

手机只在一个信道上停留几毫秒，可能错过相邻两次信标。接入点（AP）可以在两次信标之间主动发送发现帧。**UPR 给终端一份探测响应，FILS Discovery 给终端一份便于筛选网络的摘要。** 在相同的发送间隔和物理层速率下，摘要通常占用更少的空口时间。终端若还缺接入信息，就要继续获取完整通告。[Cisco 的 6 GHz 发现机制说明][cisco]

配合图鉴中的 [UPR](../index.html#features/upr)、[FILS Discovery](../index.html#features/fd) 和 [RNR](../index.html#features/rnr) 演示阅读。下文按常见的单 BSSID 场景解读。两份十六进制样例由相同参数构造，分别对应两次实验，省去部分信息元素和帧校验序列（FCS）。它们是用于核对字段的片段，不能用片段长度推算完整帧的空口时间。

## 1. 终端在哪一刻能听到什么

**听到第一帧时，手机能否确认连接要求？** 用同一个 `Studio` 网络做两次独立对照。手机（STA）只被动监听，不发探测请求，没有可用的完整缓存。两次都在第 37 TU 开始监听 6 GHz，信标间隔取 100 TU（102.4 ms），额外广播间隔取 20 TU（20.48 ms）。1 TU 等于 1024 μs。[Linux 的 TU 换算][tu] · [Cisco 的带内发现说明][inband]

| 手机的判断 | FILS Discovery（FD） | UPR |
| --- | --- | --- |
| 第 40 TU，接入点发了什么？ | 精简的公共动作帧 | 主动广播的完整探测响应（Probe Response） |
| 是要找的网络吗？ | 对照短标识（Short SSID）和 BSSID，先筛选候选网络 | 核对完整网名（SSID）和 BSSID |
| 可以确认接入条件吗？ | 安全摘要没有指明认证套件。再等 60 TU，从第 100 TU 的信标读完整网名、RSN、能力和工作参数 | 同一份响应已经提供本例所需的 RSN、能力和工作参数，无需再等信标 |
| 从开始监听到信息齐全 | 3 + 60 = 63 TU（64.512 ms） | 3 + 0 = 3 TU（3.072 ms） |

条件匹配后，两条路径都进入[认证（Authentication）和关联（Association）](../index.html#features/bss)。[连接顺序参考][join] 本例只计算等到相关帧起点的时间。发送均匀、无争用、无丢帧，忽略收帧、处理和后续连接的耗时。

FD 即使带完整 SSID，本例的安全摘要仍需从完整 RSN 确认 AKM。若终端已有有效信息，或更早收到合适的探测响应，就不必专门等信标。反过来，响应缺少必要信息时，终端也需继续收集。信标仍按自身周期发送。

### 对照参数实验的时间轴

| 三次独立实验 | 0 TU | 20 TU | 40 TU | 60 TU | 80 TU | 100 TU | 等到下一帧起点 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 仅信标 | Beacon | — | — | — | — | Beacon | 63 TU，即 64.512 ms |
| 加 UPR | Beacon | UPR | UPR | UPR | UPR | Beacon | 3 TU，即 3.072 ms |
| 加 FILS Discovery | Beacon | FD | FD | FD | FD | Beacon | 3 TU，即 3.072 ms |

第 40 TU 的两种帧都写着 `Beacon Interval = 100 TU`。它描述相邻信标的目标间隔。表中的 20 TU 是额外发现帧的安排，需要从配置或连续多帧的时间差核对。若终端错过第 40 TU 的帧，等到第一帧的时间就变为 23 TU。若第 81 TU 才开始听，三组都会先收到第 100 TU 的信标。点选帧只改变下方的解析片段，拖动滑块才会改变监听起点。

## 2. 先读两种帧共用的 MAC 头

偏移从 802.11 MAC 帧首字节算起，从 0 开始，单位为字节。抓包软件显示的 Radiotap 头不计入偏移。本例使用普通的 24 字节管理帧头。多字节整数按低字节在前读取，地址、SSID 和套件选择器按显示顺序读。[管理帧结构][mgmt] · [类型与子类型][types] · [FCS 长度][fcs]

| 偏移 | 字段 | 长度 | 本例内容与作用 |
| --- | --- | --- | --- |
| 0–1 | Frame Control | 2 | 两者的 Type 都是 0，即管理帧。UPR 为 `50 00`，Subtype 5，按 Probe Response 解读。FD 为 `d0 00`，Subtype 13，还要继续读 Action 类别和动作码。 |
| 2–3 | Duration/ID | 2 | 本例为 `00 00`。这里没有为后续交换额外预约信道时间。 |
| 4–9 | Address 1 · DA | 6 | `ff ff ff ff ff ff`，广播给正在该信道监听的终端。 |
| 10–15 | Address 2 · SA | 6 | `02 00 00 00 00 01`，标识发帧的 AP。 |
| 16–21 | Address 3 · BSSID | 6 | `02 00 00 00 00 01`，标识本例的基本服务集。同名网络可以有不同 BSSID。 |
| 22–23 | Sequence Control | 2 | `10 00`，高 12 位序列号为 1，低 4 位分片号为 0。帮助识别分片和重复帧。 |
| 24 起 | Frame Body | 可变 | 两种帧从这里开始按不同结构解析。 |
| 帧尾 | FCS | 4 | 校验 MAC 头和帧体。抓包设备可能已去掉该字段。 |

**判断 UPR 需要上下文。** UPR（Unsolicited Broadcast Probe Response）沿用 Probe Response 格式。广播目的地址只能说明发给谁。要判断发送原因，应检查同一 BSSID 的发送节奏、相邻的 Probe Request、是否漏收了请求，以及 AP 的配置或 RNR 提示。单帧缺少前后关系，单凭它不能证明 AP 主动周期发送。[hostapd 的 UPR 模板][upr] · [探测响应生成过程][probe]

## 3. UPR 如何给出网络名和接入要求

下列片段依次列出 MAC 头、固定参数、SSID 元素和一个完整的 RSN 元素。左列为十进制偏移。为便于复算，将时间原点设为 0，时间戳简化为第 40 TU 对应的数值。示例内只保留两个信息元素，实际偏移随前面元素的数量和长度变化。

```text
00  50 00 00 00 ff ff ff ff ff ff 02 00 00 00 00 01 02 00 00 00 00 01 10 00
24  00 a0 00 00 00 00 00 00 64 00 11 00
36  00 06 53 74 75 64 69 6f
44  30 1a 01 00 00 0f ac 04 01 00 00 0f ac 04
58  01 00 00 0f ac 08 c0 00 00 00 00 0f ac 06
```

| 偏移 | 字段 | 长度 | 作用及本例解读 |
| --- | --- | --- | --- |
| 24–31 | Timestamp | 8 | AP 的 TSF 时钟值，供终端参考网络时间。`0xa000` 为 40960 μs，与第 40 TU 对应。 |
| 32–33 | Beacon Interval | 2 | `64 00` 读作 100 TU，供终端估计信标节奏。 |
| 34–35 | Capability Information | 2 | `11 00` 即 `0x0011`。B0 表示 ESS，B4 表示 Privacy。仅凭 Privacy 位无法选定认证方式。 |
| 36–43 | SSID | 2 + 6 | 元素 ID 为 0，长度为 6。后六个字节解为网络名 `Studio`。 |
| 44–71 | RSN | 2 + 26 | ID 为 `0x30`，即 48。长度 `0x1a` 只计内容的 26 字节。终端用它检查双方是否有兼容的安全配置。 |

### 逐项读 RSN 元素

套件选择器的前三个字节 `00 0f ac` 标识 IEEE 802.11，最后一字节需要按所属字段解释。列表前的数量决定读取几个选择器。下面的偏移仅适用于这份示例。[套件编号][suites] · [Wireshark 的 RSN 解析][rsn] · [管理帧保护位][pmf]

| 偏移 | 字节 | 字段及作用 |
| --- | --- | --- |
| 46–47 | `01 00` | RSN 版本为 1，确定元素的解析方式。 |
| 48–51 | `00 0f ac 04` | 组数据使用 CCMP-128，适用于受保护的组播或广播数据。 |
| 52–53 | `01 00` | 有 1 种成对密码套件。 |
| 54–57 | `00 0f ac 04` | 单播数据可使用 CCMP-128。 |
| 58–59 | `01 00` | 有 1 种认证与密钥管理方式（AKM）。 |
| 60–63 | `00 0f ac 08` | 本例通告 SAE。终端需支持该接入方式。 |
| 64–65 | `c0 00` | RSN Capabilities 的 B6（MFPR）和 B7（MFPC）均为 1，表示要求且支持管理帧保护（PMF）。 |
| 66–67 | `00 00` | PMKID 计数为 0，后面没有 PMKID 列表。 |
| 68–71 | `00 0f ac 06` | 组管理密码套件为 BIP-CMAC-128，用于组地址健壮管理帧的完整性保护。 |

终端现在知道 `Studio` 通告了 SAE 且要求 PMF。要确认某台终端实际选用了什么，还需检查它的关联过程。这个片段也没有展示判断完整 6 GHz 接入条件所需的全部元素。

### 实际帧里还可能看到哪些元素

普通信息元素按「ID 1 字节、长度 1 字节、内容若干字节」读取。若 ID 为 255，内容的首字节是扩展 ID，计入长度。出现条件取决于适用标准、频段、能力和配置，不要给可变元素写死偏移。[信息元素编号][eid] · [hostapd 组装顺序][probe]

| 元素 | ID（十进制） | 终端用它判断什么 |
| --- | --- | --- |
| HE Capabilities | 255 / 35 | AP 通告了哪些 HE 物理层、MAC 和速率能力。 |
| HE Operation | 255 / 36 | 当前 BSS 如何运行。若含 6 GHz Operation Information，可进一步读主信道、带宽和中心频段信息。 |
| HE 6 GHz Band Capabilities | 255 / 59 | 6 GHz 下特有的能力限制，例如可接收的 MPDU 长度。 |
| Transmit Power Envelope | 195 | 相应频宽和功率解释方式下通告的发射功率限制。 |
| Reduced Neighbor Report（RNR） | 201 | AP 描述了哪些邻居、它们在哪个信道，是否有进一步的发现提示。 |

## 4. FILS Discovery 如何压缩这些信息

FILS 是 Fast Initial Link Setup 的缩写。此处的 FD 是发现阶段的公共动作帧。收到它只表明终端听到了网络通告，尚不能判断之后会采用哪种认证方式。[hostapd 的 FD 生成过程][fd] · [公共动作类别][category] · [动作码][action]

```text
00  d0 00 00 00 ff ff ff ff ff ff 02 00 00 00 00 01 02 00 00 00 00 01 10 00
24  04 22 63 18 00 a0 00 00 00 00 00 00 64 00
38  80 02 87 4d 07 2b 10 c0 00 84 41 00
```

| 偏移 | 字段 | 长度 | 作用及本例解读 |
| --- | --- | --- | --- |
| 24 | Category | 1 | `04` 表示 Public Action。 |
| 25 | Public Action | 1 | `22` 是十六进制，十进制为 34，指定 FILS Discovery。 |
| 26–27 | FD Frame Control | 2 | `63 18` 读作 `0x1863`，规定如何解释网络标识及后续子字段。它与偏移 0 的 MAC Frame Control 分工不同。 |
| 28–35 | Timestamp | 8 | 与 UPR 示例相同，给出 AP 时间参考。 |
| 36–37 | Beacon Interval | 2 | `64 00` 即 100 TU，说明信标周期。 |
| 38–41 | Short SSID | 4 | `80 02 87 4d` 读作 `0x4d870280`，对应网络名 `Studio` 的 CRC-32。终端可以对已知名称计算同一数值来筛选候选。不同名称可能得到相同数值，还需核对完整 SSID。[Linux 的 Short SSID 计算][scan] |
| 42 | Length | 1 | `07` 表示本字段之后还有 7 字节的 FD Information 子字段。此处为 2 字节能力加 5 字节安全摘要。后面的独立信息元素不计入。 |
| 43–44 | FD Capability | 2 | `2b 10` 读作 `0x102b`，本例给出 HE、80 MHz、最多 2 条空间流等摘要。 |
| 45–49 | FD RSN Information | 5 | `c0 00 84 41 00`，压缩表示安全能力及套件信息。此处仍需从完整 RSN 元素确认 AKM。 |

### FD Frame Control 决定下一个字节读什么

位号从最低有效位 B0 开始。以下按**帧中读取顺序**列出，位号的大小不能用来推断字段先后。表中长度是相应字段出现时占用的字节数。某个存在位为 0 就跳过该字段，不留空位。[hostapd 的位定义][fd-bits] · [Wireshark 的读取顺序][parser]

| 控制位 | 本例值 | 对应字段及长度 | 作用 |
| --- | --- | --- | --- |
| B0–B4、B6 | 3、1 | SSID 或 Short SSID | B6 为 1 时按 4 字节 Short SSID 读取。本例长度编码为 3。B6 为 0 时按 B0–B4 加 1 得到完整 SSID 的字节数。 |
| B12 | 1 | Length，1 | 给出后续 FD Information 子字段的总长度。 |
| B5 | 1 | FD Capability，2 | 快速判断网络类型和无线能力。 |
| B10 | 0 | Operating Class 和 Primary Channel，各 1 | 二者一起出现。工作类别给出信道编号的解释范围，主信道标出具体频道。 |
| B7 | 0 | AP Configuration Sequence Number，1 | 用配置序号判断缓存的 AP 信息是否可能需要更新。 |
| B8 | 0 | Access Network Options，1 | 提供接入网络类型等信息，供终端筛选网络。 |
| B11 | 1 | FD RSN Information，5 | 提供安全能力和套件摘要。 |
| B9 | 0 | Channel Center Frequency Segment 1，1 | 在相应信道配置下补充中心频段索引。 |
| B13 | 0 | Mobility Domain，3 | 前 2 字节标识移动域，后 1 字节给出快速过渡相关能力和策略。 |
| B14–B15 | 0 | 本例所用格式保留 | 不据此添加字段。其他版本应查相应定义。 |

FD Information 结束后，仍可能跟有独立的 RNR、FILS Indication 或 Transmit Power Envelope 元素。它们分别描述邻居、FILS 相关能力和发射功率限制。不能把后续元素的 ID 当作缺失子字段的值。[hostapd 的长度回填和后续元素][fd]

### 两个容易读错的摘要

**能力字段的位号不同。** 在 UPR 的 Capability Information 中，Privacy 位是 B4。FD Capability 中它在 B1。把本例的 `0x102b` 拆开，就能看出接入点通告了什么。[普通能力位][privacy] · [FD 能力编码][fd-bits] · [Wireshark 的能力位掩码][cap] · [最低速率编码][min-rate]

| FD Capability 位号 | 读数 | 含义 |
| --- | --- | --- |
| B0 | 1 | ESS，表明这是基础设施网络中的服务集。 |
| B1 | 1 | Privacy，提示终端检查后续安全信息。 |
| B2–B4 | 2 | BSS 工作信道宽度为 80 MHz。 |
| B5–B7 | 1 | 最多 2 条空间流。一次实际传输可能只用 1 条。 |
| B8 | 0 | 在所引解析格式中保留。 |
| B9 | 0 | 未指示 Multiple BSSID，无法据此统计附近的网络数量。 |
| B10–B12 | 4 | PHY Index 表示 HE，决定最低速率字段使用哪张编码表。 |
| B13–B15 | 0 | FILS Minimum Rate 在 HE 表中对应 HE-MCS 0。不能据此推算终端当前的连接速率。 |

**安全摘要没有照搬完整的套件列表。** 按所引 hostapd 实现，前 16 位是 RSN Capabilities。余下 24 位按低位到高位分成四个 6 位值。本例把 `84 41 00` 读作 `0x004184`，依次得到 4、6、4、0，分别指组数据、组管理、成对密码和 AKM 的选择值。末项 0 表示回到 Beacon 或 Probe Response 查 RSN 元素。对照 UPR 的偏移 60–63，才能读到本例的 SAE。[hostapd 的 FD RSN 编码实现][fd-rsn] · [套件编号][suites]

## 5. 改一个字段，验证其余字节如何移动

1. **去掉安全摘要。** 在图鉴中点选安全摘要，将 FD 控制字的 B11 清零。`63 18` 改为 `63 10`，偏移 42 的 Length 从 `07` 改为 `02`，移除偏移 45–49 的 5 字节。若后面有信息元素，其起点从 50 前移到 45。省略摘要不能证明网络开放。
2. **改用完整名称。** 从原例重新开始，把 B6 清零，将 B0–B4 设为 5，控制字变为 `25 18`。把 4 字节短标识换成 `53 74 75 64 69 6f`。Length 移到偏移 44，值仍为 7，因为变化发生在它之前。此例只演示通用格式如何解码，不推断某种 6 GHz 配置允许任意切换。
3. **检查带外提示。** 在低频段 RNR 中找到对应邻居的 TBTT Information。只有包含 BSS Parameters 时，才能读其中的 B5（掩码 `0x20`）。1 表示通告了主动探测响应，0 表示该位未置位，字段缺失则没有值可读。三种情况都不能据此认定是否发送 FD。[Linux 的 RNR 定义][rnr] · [邻居信息与 Short SSID 的处理][scan]

## 6. 用已有的 Wireshark 样本复核

| 要核对的内容 | 显示过滤器 | 还需查看的内容 |
| --- | --- | --- |
| 广播探测响应候选 | `wlan.fc.type_subtype == 0x05 && wlan.da == ff:ff:ff:ff:ff:ff` | 回到完整时间序列检查同一 BSSID 的发送节奏和相邻请求。只看过滤结果会隐藏请求帧。 |
| FILS Discovery | `wlan.fils_discovery.frame_control` | 展开公共动作和 FD 控制字段，与原始字节核对。 |
| 信标 | `wlan.fc.type_subtype == 0x08` | 对比同一 BSSID 的信标间隔、完整 RSN 信息与 FD 摘要。 |

过滤字段按 [Wireshark 的 802.11 字段参考][fields] 列出。具体版本能否解析相应字段，需查看该字段的支持版本范围。本文用公开实现核对格式和取值，未使用现场抓包。图鉴在这两份片段之外提供可选的合成 FCS，按当前所示的 MAC 头和帧体计算。可通过[独立解码脚本](../tests/check_frames.py)复核。Scapy 2.6.1 只把 FD 解到 Public Action，后续布局由脚本逐字段核对。涉及某字段在特定部署下是否强制出现，应回到相应版本的 [IEEE 802.11 标准与修订][ieee] 核实。

[inband]: https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9166-series-access-points/220526-configure-and-verify-wi-fi-6e-band-opera.html
[join]: https://www.cisco.com/c/en/us/support/docs/wireless-mobility/80211/200527-Fundamentals-of-802-11-Wireless-Sniffing.pdf#page=39
[cisco]: https://blogs.cisco.com/networking/something-new-ap-discovery-methods-for-6ghz-wi-fi-part-2
[tu]: https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L4638-L4641
[mgmt]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#988
[types]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#54
[privacy]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#109
[fcs]: https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L41
[upr]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2e360ea6dd30b6be11e31145f83993f5cebe1b9a/src/ap/beacon.c#1221
[probe]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2e360ea6dd30b6be11e31145f83993f5cebe1b9a/src/ap/beacon.c#530
[suites]: https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L4284-L4314
[rsn]: https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c#L22390-L22581
[pmf]: https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c#L49501-L49509
[eid]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#302
[fd]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2e360ea6dd30b6be11e31145f83993f5cebe1b9a/src/ap/beacon.c#1349
[category]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#628
[action]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#699
[fd-bits]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#2982
[parser]: https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c#L13188-L13305
[cap]: https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c#L44175-L44233
[min-rate]: https://github.com/wireshark/wireshark/blob/v4.6.0/epan/dissectors/packet-ieee80211.c#L3714-L3721
[fd-rsn]: https://android.googlesource.com/platform/external/wpa_supplicant_8/+/12405a05cf6e16c11db301d4a7a71131737d3643%5E2..12405a05cf6e16c11db301d4a7a71131737d3643/
[rnr]: https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L4879-L4885
[scan]: https://github.com/torvalds/linux/blob/v6.12/net/wireless/scan.c#L518-L609
[fields]: https://www.wireshark.org/docs/dfref/w/wlan.html
[ieee]: https://standards.ieee.org/ieee/802.11/10548/
