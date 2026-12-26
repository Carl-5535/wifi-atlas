# Wi-Fi 演进图鉴

双击 [index.html](index.html) 即可浏览。页面、交互演示和设备插图均可离线运行，无需构建或安装依赖。参考资料中的外部链接需要联网。请保留随项目提供的 PDF 文件名，以便在参考资料中直接打开原始海报。

[桌面预览](preview/desktop.png) · [手机预览](preview/mobile.png)

## 页面架构

| 页面 | 直接打开的示例 | 读者可以做什么 |
| --- | --- | --- |
| 演进历程 | [从 1997 年开始](index.html#timeline/legacy) | 选取节点、左右切换、自动播放、点击设备标注 |
| 技术图谱 | [多链路操作](index.html#features/mlo) | 按技术方向筛选、打开原理和演示、回到相关年代 |
| 代际对比 | [Wi-Fi 6 与 Wi-Fi 7](index.html#compare/ax,be) | 选择两个节点，交换位置，点击代表性特性 |
| 应用分支 | [物联网](index.html#branches/iot) | 切换家庭与办公、物联网、毫米波通信和车联网 |

首页从 Wi-Fi 7 开始，点击「自动播放」可从 1997 年顺序浏览。在时间轴页面使用左右方向键或在主图上左右滑动可切换年代。按 Ctrl K 或 ⌘ K 搜索，回车打开第一项，Esc 关闭弹窗。

## 继续扩充内容

内容放在 [data.js](data.js)，界面与交互在 [app.js](app.js)，响应式版式与颜色在 [style.css](style.css)。所有数据由本地受信任的脚本提供。

### 增加技术条目

1. 在 `features` 中增加一个不重复的英文键。数组依次填写图中简称、中文标题、分类、原理、应用说明以及可选的演示类型。分类可沿用已有名称。若新增分类，在 `app.js` 的 `groupIcons` 中指定对应图标。
2. 将键加入对应 `timeline` 节点的 `features` 列表。同一条目可供多个节点引用。前 3 项显示在设备图上，全部条目都会进入详情、对比、技术图谱与搜索。
3. 在 `sources` 中补充技术依据。在浏览器打开 `index.html#features/条目键`，核对说明与关联年代。

下面是当前 Wi-Fi 7 的实际配置。调整顺序即可改变图中的三个重点。

```js
features: ['mlo', 'bw320', 'qam4096', 'mru']
```

已有的交互示意包括 `links`、`bandwidth`、`qam`。带宽与调制演示从简称开头读取数值，例如 `320 MHz` 和 `4096-QAM`。新增演示可在 `demo()` 与 `demoView()` 中注册。没有演示的条目可以省略第六项。

### 增加年代与分支

- 在 `timeline` 中按时间插入新节点。保留已有 `id` 以兼容旧链接。默认显示的节点由 `app.js` 中的 `initial` 控制。
- `art` 对应 [设备图集](assets/devices.png) 中从左到右、从上到下的 0 至 8 号插图。Wi-Fi 7 的主视图使用[高清单图](assets/router.png)。`hotPositions` 使用 720 × 500 的图板坐标。插图由内置 imagegen 制作，[生成提示词](assets/prompts.md) 可供延续画风。
- 在 `branches` 中增加场景。每个 `rows` 条目依次填写标准编号、名称、频段、带宽和应用说明。

## 内容口径

以项目中的 Rohde & Schwarz 海报为主线，年份与认证事件参考 [IEEE 工作组时间表](https://www.ieee802.org/11/Reports/802.11_Timelines.htm)和 Wi-Fi 联盟公告。早期使用标准批准年份，Wi-Fi 6、6E、7 使用认证启动年份。Wi-Fi 8 展示研究方向。1999 年的 a 与 b 并列，Wi-Fi 6E 单列以说明 6 GHz 扩展。

速率统一比较理想条件下的单链路物理层峰值。Wi-Fi 7 按海报中的 8 条空间流和 320 MHz 信道展示约 23 Gbps，详见 [HPE 速率示例](https://networkingdocs.hpe.com/documentation/us/en/software/mist/mist-wireless/topics/concept/mist-wireless-wi-fi-7-considerations.html) 与 [Cisco 技术说明](https://www.cisco.com/c/dam/en_us/abm/clorado-tech-day-wireless.pdf#page=21)。各国和地区的频谱开放范围不同，实际设备和网络表现也会有差异。

设备插图用于区分时代，天线外形和标注位置均为示意。交互演示用于解释原理，不能作为测速或射频仿真工具。
