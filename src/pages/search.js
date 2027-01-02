// Common questions lead to an existing path and a few concrete mechanisms.
// These patterns suggest reading, not a diagnosis of a network.
const everydayQuestions=[
  ['missing6',/6g.*(搜不到|看不到|找不到)|(搜不到|看不到|找不到).*6g/],
  ['offline',/上不了网|上不去网|没有网络|无互联网|没网|无法上网|不能上网|无网|没.*网络.*连接|连.*没有网络/],
  ['full',/(满格|信号好|信号强).*(慢|卡)|(慢|卡).*满格/],
  ['oneband',/只有一条链路|(wifi7|多链路|mlo).*(只连|只用|只有|没有|没用|一条|单链|没同时)/],
  ['narrow',/320.*(只|部分|缩|没|窄|降)/],
  ['late',/(消息|通知|待机).*(慢|延迟|迟到|晚到|收不到|不来)|收不到.*(消息|通知)/],
  ['cast',/投屏|无线显示/],
  ['antennas',/天线.*(翻倍|速度|增加|增多|没|多)|加.*天线/],
  ['coverage',/双向覆盖|能连上.*不能传|上传慢|隔墙.*上行|发不出去|看得见.*连不上|看得到.*连不上|能搜到.*连不上|隔墙.*连不上|穿墙衰减|发射功率|手机回不去|上行弱|几堵墙/],
  ['overlapping',/邻频|信道重叠|邻居.*干扰|信道.*互相|1[,，、]?6[,，、]?11/],
  ['relay',/中继|加了.*节点|回程|转发.*慢|组网.*慢|mesh.*慢|慢设备|拖累|拖慢/],
  ['errors',/发了两次|传错|纠错|信号偏|认错|传输出错/],
  ['wave',/感知|有人经过|人走过|反射|还原信号|信号变形|解调|回波/],
  ['join',/智能灯|自动入网|自动连|入网配置|配网|扫码|二维码|无屏|没有键盘|地址变|私有地址|公共热点.*自动/],
  ['signal',/弱信号|穿墙|隔.{0,3}墙|信号.{0,3}(?:差|弱|不好|不稳|变低)|距离远|路由器太远|离.{0,3}远|隔壁房间|信号格/],
  ['roam',/漫游|切换ap|换ap|走动|换房间|切换.{0,4}(?:断|卡)|走廊|断音|掉线|断流|断连|掉线重连|总是断|老是断|经常断|断断续续/],
  ['slow',/(?:wifi|无线网|上网|网络|家里网)(?:有点|非常|太|很|特别|好)?慢|网速|下载.{0,4}(?:慢|速度|不快)|跑不满|满格|速度.{0,3}慢|带宽.{0,4}(?:不足|跑不满)|测速|上网慢|传得慢/],
  ['latency',/卡顿|延迟|时延|卡住|卡死|游戏卡|视频.{0,3}卡|抖动|很卡|一直卡|缓冲|ping.{0,2}高|跳ping|打游戏|丢包率/],
  ['sleep',/省电|耗电|费电|待机|电池|续航|休眠|唤醒|掉电/],
  ['security',/密码|口令|加密|认证失败|公共热点|身份验证|企业网|连不上|连接不上|连接失败|无法连接/],
  ['discovery',/搜不到|找不到|看不到|搜不出|扫不到|找网络|无线名称|连上网|怎么连|隐藏网络|网络名/],
  ['dense',/邻居|拥挤|拥堵|同频|干扰|选频|选信道|信道选择|人太多|路由器多/],
  ['users',/多设备|设备.{0,3}多|多人|多用户|同时上网|一起上网|多台|多部|同时下载|抢带宽/],
  ['airtime',/抢网|抢信道|排队|优先级|语音优先|谁先发|冲突|碰撞|退避/],
  ['packets',/丢包|补发|重传|重发|打包|聚合|确认丢失/],
  ['links',/双频|多链路|多频|两个频段|同时收发|双路|双连接/]
];
function searchText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s.‑—–_/?？！，、。-]/g,'');
}
const searchAliases={
  wur:['WUR ID','WID','单播唤醒'],rtwt:['R-TWT 成员','受限业务位图'],addba:['DELBA','拆除参数','拆除会话'],
  emlsr:['MU-RTS','初始控制帧','ICF'],direct:['GO Intent','Tie Breaker','平局裁决位'],aware:['NDP ID','NAN 数据路径','路径被拒'],
  edca:['WMM','EDCAF'],fourway:['EAPOL','EAPOL-Key','4-way handshake'],ft:['FTIE','MDIE','11r'],dot1x:['EAP','EAP Failure','身份响应'],obss:['Non-SRG','发射功率上限'],
  color:['同色异网','BSS Color Information'],sounding:['探测令牌','Sounding Dialog Token'],preamble:['L-SIG LENGTH','信令算时长'],
  bss:['SSID','BSS','网络名称','Service Set Identifier'],neighbor:['11k','邻居清单'],btm:['11v','重关联拒绝'],
  dpp:['DPP Status','角色不兼容'],owe:['OWE Transition Mode','过渡入口'],csa:['信标倒计时'],
  ofdma:['Orthogonal Frequency Division Multiple Access','正交频分多址'],ofdm:['Orthogonal Frequency Division Multiplexing','正交频分复用'],
  mlo:['Multi-Link Operation','多链路操作'],twt:['Target Wake Time','目标唤醒时间'],trigger:['Trigger','触发帧'],
  mu:['Multi-User MIMO'],mimo:['Multiple Input Multiple Output'],rsn:['Robust Security Network'],
  wpa2:['WPA2','PSK','凭据不一致','未收到 M4'],wpa3:['WPA3','SAE'],tsf:['信标','信标帧','Beacon Frame'],
  cca:['CCA','NAV','剩余预约'],rts:['RTS','CTS'],tim:['TIM','DTIM'],bsr:['BSR','BSRP','QoS Null','Ack Policy'],interference:['CCI','ACI','SIR','信干比'],
  mcs:['Modulation and Coding Scheme'],throughput:['吞吐量','有效吞吐量'],phy:['连接速率','物理层速率'],
  overlap:['2.4G','2.4G Wi-Fi'],band5:['5G','5G Wi-Fi','5G 和 5GHz'],band6:['6G','6G Wi-Fi'],fd:['FILS','FD'],
  beam:['波束成形'],retry:['重传','普通确认'],blockack:['块确认','BA'],csma:['退避'],bond:['带宽','信道带宽']
};
// Exact glossary hits carry a short answer and point at the lesson that illustrates it.
const searchConcepts=[
  ['AP','接入点','bss','让手机接入无线网络的设备，家用路由器通常也承担这个角色。','Access Point','路由器'],
  ['STA','站点','bss','能收发 Wi-Fi 帧的设备，图中的手机就是一个站点。','Station','客户端'],
  ['BSSID','基本服务集标识','bss','同名网络也能用它区分手机接入的是哪个无线服务。','Basic Service Set Identifier'],
  ['RSSI','接收信号强度指示','budget','反映接收端听到的信号有多强，还要结合噪声判断质量。','Received Signal Strength Indicator','接收信号强度'],
  ['SNR','信噪比','autorate','比较信号和噪声的功率，差距越大通常越容易听清。','Signal to Noise Ratio'],
  ['SINR','信干噪比','autorate','把干扰也计入分母，比较信号与干扰加噪声的功率。','Signal to Interference plus Noise Ratio'],
  ['RU','资源单元','ofdma','把信道按频率分块，分给设备使用的一块就是 RU。','Resource Unit'],
  ['信道','频段与信道','overlap','频段里划出的通信范围，两个不同编号的信道也可能重叠。','Channel','频道'],
  ['Probe Request','探测请求','tsf','手机主动询问附近有哪些网络，接入点可以发探测响应。','Probe'],
  ['SSID','网络名称','bss','手机列表里的网名。同一个名字下可能有多个接入点。','Service Set Identifier'],
  ['BSS','基本服务集','bss','在这里指一个接入点和通过它通信的一组设备。','Basic Service Set'],
  ['ESS','扩展服务集','roam','多个基本服务集通过分布系统连成一个网络，手机可在其中换站。','Extended Service Set'],
  ['频段','一段频率范围','dual','例如 5 GHz 频段，里面可以划出多条信道。','Frequency Band'],
  ['中心频率','信道的中心位置','overlap','两个信道的中心越近，给定宽度下越容易重叠。','Center Frequency'],
  ['带宽','信道宽度','bond','信道在频率轴上有多宽。40 MHz 相当于两个 20 MHz 块。','信道带宽','Bandwidth'],
  ['主信道','主要的 20 MHz 块','bond','在宽信道中，设备要先看这块能否用，再考虑扩展到相邻块。','Primary Channel'],
  ['噪声底','背景噪声水平','autorate','即使没人发数据，接收机也会听到背景噪声。','Noise Floor'],
  ['dB','分贝','pathloss','比较两个功率的比例。功率低 10 dB，约剩十分之一。','Decibel'],
  ['dBm','相对 1 毫瓦的功率','budget','0 dBm 是 1 毫瓦。−60 dBm 比 −70 dBm 强 10 dB。'],
  ['mW','毫瓦','budget','功率单位。1 瓦等于 1000 毫瓦，100 毫瓦等于 20 dBm。','Milliwatt'],
  ['比特','二进制的一位','fec','一位只能是 0 或 1。八个比特组成一个字节。','bit'],
  ['字节','八个比特','throughput','大写 B 通常表示字节。512 B 乘 8 得到 4096 bit。','byte'],
  ['符号','一次调制的信号单位','qam64','调制器一次选一个信号状态。64-QAM 的一个点能表示 6 位。','Symbol'],
  ['码片','扩频序列中的一小段','dsss','扩频时，一个比特可以用一串更短的变化表示，每一小段叫码片。','Chip'],
  ['子载波','一条窄的载波','ofdm','把信道里的数据分到许多不同频率的波上，接收机再分别读出。','Subcarrier'],
  ['空间流','并行的一路数据','nss','多根天线配合时，同一时间和频率上可以传不同内容。能分开几路还取决于传播路径。','Spatial Stream'],
  ['Tone','频点','ofdm','在 OFDM 的频率格子中，一个位置对应一条子载波。','Tones'],
  ['资源分配','谁能用哪一块','trigger','路由器在通知里写明每个用户能使用的频率资源。','Resource Allocation','RU Allocation'],
  ['MSDU','交给 MAC 层的数据','amsdu','上层交下来的一份数据。多份可以合在一个 MAC 帧里。','MAC Service Data Unit'],
  ['MPDU','一份可独立校验的 MAC 帧','ampdu','通常包含 MAC 头、帧体和校验值。聚合后仍能分别检查。','MAC Protocol Data Unit'],
  ['PSDU','交给物理层的内容','phy','MAC 层交给物理层的一份发送内容，可以装下一组聚合帧。','PHY Service Data Unit'],
  ['PPDU','一次空口传输单元','preamble','物理层给数据加上前导等信息后，接收机才能同步并解读。','PHY Protocol Data Unit'],
  ['TU','时间单位','tsf','1 TU 等于 1024 微秒。100 TU 的信标间隔就是 102.4 毫秒。','Time Unit'],
  ['SIFS','短帧间隔','retry','接收端在发确认之前留出的短暂停顿，让回复有机会先发。','Short Interframe Space'],
  ['DIFS','普通竞争的帧间隔','csma','普通 DCF 竞争要先等信道连续空闲一段时间，再倒退避计数。','DCF Interframe Space'],
  ['AIFS','按队列设置的帧间隔','edca','不同业务可以等不同长度的空闲时间，再继续竞争。','Arbitration Interframe Space'],
  ['时隙','退避计时的单位','csma','在符合条件的空闲时隙里，退避计数逐格减小。','Slot Time'],
  ['PHY Rate','物理层速率','phy','只看传数据的符号每秒能携带多少有效比特，未扣接入和应答时间。','连接速率'],
  ['Throughput','吞吐量','throughput','用观察期内成功交付的数据量除以总用时。要先说明在哪一层计数。'],
  ['Goodput','应用有效吞吐量','throughput','只数应用真正拿到的新内容，协议头和重复数据不增加这个数。'],
  ['时延','从发送到送达的用时','uhr','同一条消息从约定的起点到终点花了多久。','Latency'],
  ['抖动','延迟的波动','uhr','有的包很快，有的包很慢，连续播放就可能出现空档。','Jitter'],
  ['P99','第 99 百分位','uhr','按本图鉴的取法，把 100 个用时从短到长排好，取第 99 个。'],
  ['ACK','确认帧','retry','收件方回复已收到这份单播数据。确认丢失也可能触发重发。'],
  ['NAV','虚拟载波侦听计时器','cca','听到别人预约了多久，即使暂时安静也要等预约结束。','Network Allocation Vector'],
  ['GI','保护间隔','gi','在有效符号前留一段时间，减轻迟到回波对下一符号的影响。','Guard Interval'],
  ['MCS','调制与编码档位','mcs','把每个点能装几位和其中多少用于有效信息组合成一个档位。','Modulation and Coding Scheme'],
  ['NSS','空间流数','nss','表示同时传送的独立数据流数量。天线数量只决定部分上限。','Number of Spatial Streams'],
  ['Authentication','认证','bss','先完成接入所需的认证交换。开放系统认证不核对家庭口令，SAE 在这一步验证口令。'],
  ['Association','关联','bss','手机请求加入一个 BSS，AP 接受后分配 AID。已关联仍可能需要验证身份和建立密钥。'],
  ['Reassociation','重关联','roam','手机向接入点重新申请关联，请求中还会带上原 AP 的地址。'],
  ['AID','关联标识','tim','接入点给已关联的终端分配的短编号。手机可以据此在 TIM 里找到自己的提示位。'],
  ['MAC 地址','链路层地址','macaddr','MAC 地址可以指设备接口。BSSID 用来标识某个 BSS，同一设备可以提供多个 BSSID。','MAC Address','BSSID 与 MAC 的关系'],
  ['VAP','虚拟接入点','mbssid','同一套无线设备可以提供多个逻辑接入点，各自拥有独立的网络标识。','Virtual AP'],
  ['MLD','多链路设备','mlo','多条无线链路协同工作，对上层呈现为一个设备。','Multi-Link Device'],
  ['Link ID','链路标识','mlo','在同一组多链路连接中识别某条链路的编号，和信道号分开看。'],
  ['AKM','认证与密钥管理方式','rsn','公告里列出可用方式，终端要选择双方都支持的一种，例如 SAE。'],
  ['PMK','成对主密钥','fourway','双方建立的密钥基础，后续握手用它派生本次连接所需的密钥。'],
  ['PTK','成对临时密钥','fourway','由双方根据主密钥、地址和随机数派生的一组密钥，用于握手保护和单播数据等。'],
  ['GTK','组临时密钥','fourway','接入点分发给组成员，用于保护发给这一组的广播和组播数据。'],
  ['Trigger','触发帧','trigger','路由器发出的上行通知，说明哪些资源可用以及如何回复。','Trigger Frame'],
  ['BSRP','缓存状态轮询','bsr','接入点先请终端上报排队情况。分配给报告的资源和稍后传数据的资源可以不同。'],
  ['OBO','上行随机退避计数','uora','终端按本轮合格的随机接入资源块数更新计数，轮到自己后才随机选块。'],
  ['TXOP','发送机会','txop','争到信道后可用的一段发送时间，数据和必要的交换都要放得下。'],
  ['TID','业务标识','tidmap','标明数据属于哪类业务。多链路设备可以按它限制可用链路。'],
  ['Sequence Number','序列号','retry','用于识别同一序列里的帧。重发同一帧时保留原序号，帮助接收方去重。'],
  ['Retry Bit','重试位','retry','帧控制字段中标明重发的位。接收方还要检查序列信息，才能判断是否重复。'],
  ['BA Bitmap','块确认位图','blockack','从约定的起始序号逐位查看哪些帧已收到，发送方据此选择要补的帧。','Block ACK Bitmap'],
  ['Beacon Interval','信标间隔','tsf','相邻两个计划信标时间的间隔。100 TU 等于 102.4 毫秒，信道忙时实际发送可能推迟。'],
  ['DTIM Count','组播提示倒计时','tim','当前信标距下一次 DTIM 还隔几个信标间隔。0 表示当前就是 DTIM，再看有没有组播缓存。'],
  ['Airtime','空口时间','fairness','一份传输占用无线信道的时间。同样的数据发得越慢，占用就越久。'],
  ['RTT','往返时间','ftm','从发出到收到回复经过的时间。测距时还要扣除对方处理和等待的时间。']
];
function conceptFor(term){
  return searchConcepts.find(([name,label,,, ...aliases])=>[name,label,...aliases].some(x=>searchText(x)===term));
}
function questionTerm(index,raw){
  const term=raw.replace(/^(请问|请解释|介绍一下)/,'');
  const key=term.replace(/^(什么是|什么叫|为什么要用|为什么需要|为什么|如何理解)/,'')
    .replace(/(是干什么的|是什么意思|是什么|有什么用处?|有何作用|有什么作用|的?(工作|基本)?原理|是?(怎么|如何|怎样)(工作|运行|实现)的?|的作用)(呢|吗)?$/,'');
  if(key&&key!==term&&(conceptFor(key)||index.some(([,name,,,,exact=[]])=>[name,...exact].some(x=>searchText(x)===key))))return key;
  return term;
}
function searchIndex() {
  const caseFor=id=>caseIndex[typeof studyKeys==='undefined'?id:studyKeys[id]];
  return [
    ...timeline.map(g=>['演进历程',g.name,(g.draft?'草案':g.year)+' · IEEE '+g.standard,`href="#timeline/${g.id}" data-dismiss`,g.title+' '+(g.id==='ab'?'802.11b':'')]),
    ...courseOrder.map(id=>[features[id][2],features[id][0],(['mapc','uhr'].includes(id)?'草案 · ':'')+features[id][1]+(caseFor(id)?' · '+caseFor(id)[1]:''),`href="#features/${id}" data-dismiss`,
      [id,protocolTopics[id]?.[5],caseFor(id)?.[2],trailKeywords[id],observationNotes[id][0],beaconTopics.has(id)?'Beacon 信标':'',primers[id].question,primers[id].intro].join(' '),[id,features[id][1],extraLessons[id]?.term,...(searchAliases[id]||[])].filter(Boolean)]),
    ...searchRoutes(),
    ['新手入门','六步学 Wi-Fi','从认识网络到改善体验，按顺序看单项技术和完整流程','href="#features/start/1" data-dismiss','零基础 入门指南 新手入门 初学者 学习顺序 从哪里开始',['新手入门','怎么学 Wi-Fi','Wi-Fi 怎么学','怎么学习 Wi-Fi','Wi-Fi 入门','新手','入门','初学者','学习顺序']],
    ['场景路径','场景路径','按实际问题查找技术和专题','href="#paths" data-dismiss','使用场景',['场景路径']],
    ...(typeof storySearch==='function'?storySearch():[]),
    ...branches.map(b=>['应用分支',b.name,b.rows?.map(r=>r[0]).join(' · ')||b.headline,`href="#branches/${b.id}" data-dismiss`,b.rows?.flat().join(' ')||''])
  ];
}
// Direct questions can name a flow, a symptom, or a specific branch.
const searchIntents=[
  [/(人多|人一多|设备多).*(慢|卡)/,'','full',0],
  [/(双频|两条链路|多链路|mlo).*(翻倍|两倍|一倍|加速)/,'','links',2],
  [/隐藏节点|互相听不见/,'','airtime',2],
  [/(等|等待).*(缺帧|缺口|补发)|重排序.*超时/,'','packets',2],
  [/(老|旧|慢速)设备.*(慢|影响|占)|拖慢.*网络/,'#stories/legacyair','users',2],
  [/选.*频段|频段.*(选|好)|24g.*5g.*(6g|好|选)|5g.*24g.*(好|选)/,'#stories/bands','signal',2],
  [/快速(初始)?接入|发现.*认证|fils.*(区别|接入)/,'#stories/quickjoin','missing6',1],
  [/调制.*演进|1mbps.*54mbps|扩频.*多载波/,'#stories/evolution','slow',1],
  [/4096.*(信号|要求|误差|偏差)|星座.*(越界|间距)/,'#stories/denseqam','errors',0],
  [/没(有)?路由器|直连.*服务|direct.*aware/,'#stories/nearby','join',2],
  [/6g.*(发现|怎么连|如何连|如何接入|怎样连)|(连接|连上|接入|发现).*6g/,'#stories/find6','missing6',0],
  [/(80211)?k(?:80211)?v(?:80211)?r|快速漫游/,'#stories/roam','roam',2],
  [/企业.*(登录|认证|账号|连不上)/,'','security',1],
  [/公共热点.*(加密|安全|连不上|无法连接)/,'','security',2],
  [/直接连接|设备互相发现/,'','join',2],
  [/定位|测距不准/,'#stories/locate','wave',2],
  [/(同时|多台|多部|很多|多人|多用户).*(下载|接收|收到|下行)|下行ofdma/,'#stories/downlink','users',0],
  [/(同时|多台|多人|多用户).*(上传|上行)|上行ofdma/,'#stories/upload','users',1],
  [/语音.*(优先|先发|抢|下载)/,'#stories/voice','airtime',0],
  [/(连接不上|连不上|无法连接|认证失败|连接失败)/,'','security',0],
  [/(怎么|如何|怎样).*(连接|连上|接入)|连接流程|手机(怎么)?连(接)?wifi/,'#stories/connect','discovery',0],
  [/(选|换|切换)信道/,'#stories/channel','narrow',2],
  [/省电机制|如何省电|怎么省电/,'#stories/sleep','sleep',0],
  [/速率.*(计算|怎么算)/,'#stories/rate','slow',1],
];
// Match names at their actual positions. In "OFDM 与 OFDMA" the longer
// second name must not suppress the separate first occurrence of OFDM.
const comparisonQuestion=/区别|对比|比较|vs|差异|不同|差别|怎么选|谁更快|和|与|及/;
let comparisonTerms;
function comparisonVocabulary(){
  if(!comparisonTerms){
    const aliases={...searchAliases,phy:['PHY 速率','连接速率'],mru:['Multi RU']};
    comparisonTerms=courseOrder.flatMap(id=>[features[id][0],...(aliases[id]||[])].map(name=>[searchText(name),id]))
      .sort(([a],[b])=>b.length-a.length);
  }
  return comparisonTerms;
}
function comparisonTopics(term){
  if(/(24g.*5g|5g.*24g).*(哪个好|怎么选)/.test(term)||!comparisonQuestion.test(term))return [];
  const words=comparisonVocabulary();
  const ids=new Set();
  for(let i=0;i<term.length;){
    const hit=words.find(([word])=>term.startsWith(word,i));
    if(!hit){i++;continue}
    ids.add(hit[1]);
    i+=hit[0].length;
  }
  return Array.from(ids);
}
function comparisonMatch(term,hits=comparisonTopics(term)){
  if(!comparisonQuestion.test(term))return;
  const generations=Array.from(term.matchAll(/(?:wifi)?([4567]e?|8)(?![g0-9])/g),m=>m[1]);
  if(term.includes('wifi')&&generations.length===2&&hits.length<2){
    const ids=generations.map(g=>generationKeys.find(key=>searchText(generationGuide[key].name)==='wifi'+g));
    if(ids.every(Boolean)&&ids[0]!==ids[1])return ['代际对比',ids.map(k=>generationGuide[k].name).join(' 与 '),'对照规格和技术变化','href="#compare/'+ids.join(',')+'" data-dismiss'];
  }
  const directions=term.includes('上行')&&term.includes('下行')&&term.includes('ofdma');
  if(directions)hits=['ofdma','trigger'];
  if(hits.length<2)return;
  const candidates=topicComparisons.filter(([, ,rows])=>hits.every(id=>rows.some(([key])=>key===id)));
  // Prefer the closest comparison. Discovery vs UPR needs the scan sequence.
  const group=hits.includes('fd')&&hits.includes('upr')&&!hits.includes('fils')?
    candidates.find(([, ,rows])=>rows.some(([key])=>key==='psc')):candidates.sort((a,b)=>a[2].length-b[2].length)[0];
  const name=directions?'上行与下行 OFDMA':hits.map(id=>features[id][0]).join(' 与 ');
  if(group)return ['概念对照',name,group[1],'data-search-compare="'+hits[0]+'" data-group="'+topicComparisons.indexOf(group)+'"'];
}
function searchMatches(index,query) {
  const pair=query.trim().split(/[\s/、]+/);
  const pairIds=pair.length===2&&pair.every(word=>/^[a-z][a-z0-9-]*$/i.test(word))?
    pair.map(searchText).map(word=>comparisonVocabulary().find(([key])=>word===key)?.[1]):[];
  const normalized=pairIds[0]&&pairIds[1]&&pairIds[0]!==pairIds[1]&&!comparisonVocabulary().some(([key])=>key===searchText(query))?pair.join('和'):query;
  const term=questionTerm(index,searchText(normalized)).replace(/80211(ax|ac|be|bn|n)(?![a-z])/g,(s,t)=>/和|与|对比|区别|vs/.test(query)?({ax:"wifi6",ac:"wifi5",be:"wifi7",bn:"wifi8",n:"wifi4"})[t]:s);
  if (!term) return index;
  const differences=[
    ['SSID','BSSID','bss','SSID 是网名，BSSID 区分同名网络背后的不同接入点。'],
    ['RSSI','SNR','autorate','RSSI 看收到的信号有多强，SNR 看信号比噪声强多少。'],
    ['认证','关联','bss','认证完成相应的身份交换，关联建立接入关系。后面可能还要握手才能传数据。'],
    ['BSSID','MAC','macaddr','BSSID 标识一个 BSS，MAC 地址还可标识发送或接收接口。']
  ];
  if(comparisonQuestion.test(term))for(const [a,b,id,answer] of differences){
    const words=term.replace(/的?区别|对比|比较|差异|不同|差别|地址/g,'').split(/和|与|及|vs/);
    if(words.includes(searchText(a))&&words.includes(searchText(b)))
      return [['基础概念',a+' 与 '+b,answer,'href="#features/'+id+'" data-dismiss']];
  }
  const suggestions=new Set(),routes=new Map();
  const compared=comparisonTopics(term);
  if(compared.length>1)for(const id of compared)suggestions.add('#features/'+id);
  const branchMatch=scenarioIds.map(key=>[key,scenarios[key].branches.findIndex(b=>searchText(b.label)===term)]).find(([,n])=>n!==-1);
  function recommend(key,n=0){
    const branch=scenarios[key].branches[n],url='#paths/'+key;
    if(!routes.has(url))routes.set(url,scenarioHash(key,n));
    suggestions.add(url);
    for(const preset of branchStories(branch)){
      const story='#stories/'+preset.split('/')[0];
      if(!suggestions.has(story)&&preset.includes('/'))routes.set(story,'#stories/'+preset);
      suggestions.add(story);
    }
    routeTopics(branch).forEach(id=>suggestions.add('#features/'+id));
  }
  const focused=/搜不到|找不到|看不到|隔墙|看得见|能搜到|看得到|配网|上不了网|上不去网|没网|不能上网|无法上网|无网/;
  const missing5=!term.includes('6g')&&/(5g.*(搜不到|找不到|看不到)|(搜不到|找不到|看不到).*5g)/.test(term);
  if(branchMatch)recommend(...branchMatch);
  else if(missing5){
    suggestions.add('#features/band5');
    suggestions.add('#stories/bands');
    suggestions.add('#features/dfs');
  }else if(/(四次握手|4次握手).*(失败|超时|没收到)/.test(term)){
    suggestions.add('#features/fourway');
    recommend('offline');
  }else if(/1201.*(跑不到|不够|实际|显示|慢)|显示.*1201/.test(term)){
    suggestions.add('#stories/speed');
    recommend('slow');
  }else if(/6g.*连不上|连不上.*6g/.test(term))recommend('missing6',2);
  else if(/mlo.*(开|用|启)/.test(term))suggestions.add('#features/mlo');
  else if(!focused.test(term)){
    const intent=searchIntents.find(([pattern])=>pattern.test(term));
    if(intent){
      const [,story,path,n]=intent;
      if(story)suggestions.add(story);
      recommend(path,n);
    }
  }
  const generationQuestion=generationKeys.find(key=>term.startsWith(searchText(generationGuide[key].name))&&
    !term.startsWith(searchText(generationGuide[key].name)+'e')&&/有多快|速率|速度|需要6g|必须.*6g/.test(term));
  if(generationQuestion){
    suggestions.add('#features/gen/'+generationQuestion);
    suggestions.add(term.includes('6g')?'#features/band6':'#features/phy');
    suggestions.add(term.includes('6g')?'#stories/bands':'#stories/rate');
  }
  const gen=generationKeys.find(key=>term.startsWith(searchText(generationGuide[key].name))&&/技术|特性|新增|能力/.test(term)&&
    !term.startsWith(searchText(generationGuide[key].name)+'e'));
  if(gen)suggestions.add('#features/gen/'+gen);
  for(const [key,pattern] of everydayQuestions)if(pattern.test(term)){
    if(missing5&&key==='discovery')continue;
    const n=key==='roam'&&/断音|切换.*断/.test(term)?2:key==='join'&&/自动连.*热点/.test(term)?1:0;
    recommend(key,n);
  }
  const ranked=Array.from(suggestions);
  const concept=conceptFor(term);
  const short=/^[a-z]{1,4}$/.test(term);
  const contains=value=>short?(value||'').toLowerCase().split(/[^a-z0-9]+/).includes(term):searchText(value).includes(term);
  const matches=index.map(row=>{
    const [group,name,caption,attr,keywords,exact=[]]=row;
    const href=attr.split('"')[1],rank=ranked.indexOf(href),title=searchText(name);
    const score=title===term?1000:exact.some(x=>searchText(x)===term)?980:searchText(caption.split(' · ')[0])===term?950:rank>=0?900-rank:contains(name)?700:
      contains(caption)?600:contains(group)?500:contains(keywords)?400:0;
    if(routes.has(href)&&routes.get(href)!==href){
      row=row.slice();
      row[3]=attr.replace(href,routes.get(href));
      if(href.startsWith('#paths/')){
        const [,key,n]=routes.get(href).split('/');
        row[2]=scenarios[key].branches[n].label+' · '+caption;
      }
    }
    return {row,score};
  }).filter(hit=>hit.score).sort((a,b)=>b.score-a.score).map(hit=>hit.row);
  const compare=comparisonMatch(term,compared);
  if(compare)matches.unshift(compare);
  if(concept){
    const [name,label,id,answer]=concept;
    const duplicate=matches.findIndex(row=>row[3].includes('"#features/'+id+'"'));
    if(duplicate>=0)matches.splice(duplicate,1);
    matches.unshift(['基础概念',name+' · '+label,answer+' → '+features[id][0]+(id==='uhr'?'（草案）':''),`href="#features/${id}" data-dismiss`]);
  }
  return matches;
}
function groupedResults(matches){
  const groups=new Map();
  for(const row of matches){
    const attr=row[3];
    const name=row[0]==='基础概念'||attr.includes('#features/start/')?row[0]:attr.includes('#features/gen/')?'代际目录':attr.includes('#features/')?'单项技术':row[0];
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(row);
  }
  return Array.from(groups,([name,rows])=>({name,rows}));
}
// Offer nearby spellings only in the empty state. Never auto-open a guess.
function nearbyTerms(index,input){
  const term=searchText(input).replace(/^(什么是|为什么)/,'').replace(/(是什么|有什么用|原理)$/,'');
  if(term.length<3)return [];
  const pairs=word=>new Set(Array.from(word.slice(1),(_,i)=>word.slice(i,i+2)));
  const tokens=pairs(term);
  return index.filter(row=>row[3].includes('#features/')||row[0]==='场景路径').map(([,name])=>{
    const other=pairs(searchText(name));
    const score=[...tokens].filter(pair=>other.has(pair)).length/(tokens.size+other.size);
    return {name,score};
  }).filter(hit=>hit.score>=0.18).sort((a,b)=>b.score-a.score).slice(0,3).map(hit=>hit.name);
}

// Annotate prose only. Keep control labels, diagrams and captured bytes untouched.
const inlineTerms=new Map();
for(const [i,[name,label]] of searchConcepts.entries()){
  inlineTerms.set(name,i);
  if(['接入点','信噪比','资源单元','分贝','毫瓦','频点','吞吐量','连接速率','保护间隔'].includes(label))inlineTerms.set(label,i);
}
inlineTerms.set('连接速率',searchConcepts.findIndex(row=>row[0]==='PHY Rate'));
const inlinePattern=new RegExp([...inlineTerms.keys()].sort((a,b)=>b.length-a.length).map(key=>
  /^[A-Za-z]/.test(key)?'(?<![a-zA-Z])'+key+'(?![a-zA-Z0-9])':key).join('|'),'g');
function markTerms(root){
  const seen=new Set([...root.querySelectorAll('[data-term]')].map(b=>Number(b.dataset.term)));
  for(const el of root.querySelectorAll('.lesson-heading p,.brief-feedback p,.brief-more p,.level-intro,.lesson-copy p,.story-page>p,.story-event p,.flow-summary p,.route-reason p,.trail-detail p,.branch-topic p,.study-copy')){
    for(const node of [...el.childNodes]){
      if(node.nodeType!==3)continue;
      let pos=0;
      const parts=[];
      for(const match of node.data.matchAll(inlinePattern)){
        const index=inlineTerms.get(match[0]);
        if(seen.has(index))continue;
        seen.add(index);
        const btn=document.createElement('button');
        btn.className='term-link';
        btn.dataset.term=index;
        btn.textContent=match[0];
        btn.setAttribute('aria-haspopup','dialog');
        btn.title='解释 '+searchConcepts[index][0];
        parts.push(node.data.slice(pos,match.index),btn);
        pos=match.index+match[0].length;
      }
      if(pos)node.replaceWith(...parts,node.data.slice(pos));
    }
  }
}
function explainTerm(index){
  const [name,label,id,answer]=searchConcepts[index];
  const example=name==='RU'?'<div class="ru-sample"><b>甲 · 106</b><b>乙</b><b>丙 · 106</b></div><small>20 MHz 示例，三块分别占 106、26、106 个子载波。</small>':'';
  const link=app.querySelector('.lesson')?.dataset.lesson===id?'<button class="inline-link" data-action="close">继续看当前演示</button>':
    '<a class="inline-link" data-dismiss href="#features/'+id+'">查看 '+features[id][0]+(id==='uhr'?'（草案）':'')+' 原理 →</a>';
  openPanel(name+' · '+label,'<p>'+answer+'</p>'+example+link,'term-panel');
}
