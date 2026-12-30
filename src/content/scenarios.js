// A scenario owns the possible observations, reading order and optional preset.
// Keep IDs stable. All reverse links and searches read from these branches.
const scenarios={
  packets:{name:'聚合与重传',icon:'ampdu',question:'一个报文出错，为什么有时要重发八份？',
    answer:'八份数据一起发，能单独检查就只补漏掉的部分。共用一次校验时，可能整组都要重发。',branches:[
      {label:'整批重发',chain:'八份共用校验|校验失败|补整组 4096 B',why:'八份内容共用一次校验时，接收端只能指出整帧有错。',topics:'amsdu fcs retry',story:'recover/0-1-0'},
      {label:'只补一部分',chain:'分别校验|缺 C、G|只补 1024 B',why:'每份都有校验和序号，接收端能在位图上指出缺口。',topics:'ampdu blockack reorder',story:'recover'},
      {label:'等待特别久',chain:'先交 A、B|缺 C，暂存 D～H|超时跳过 C',why:'接收端先交前两份。假设等了 5 ms 仍等不到 C，重排序等待超时后才放行 D 到 H。',topics:'addba reorder throughput',story:'recover/1-3-0'}
    ]},
  airtime:{name:'信道竞争',icon:'clock',question:'语音和下载争用信道，谁能先发？',
    answer:'语音通常等得更短，但下载也有机会先发。两台设备互相听不到时，还可能一起发、一起失败。',branches:[
      {label:'语音和下载抢发',chain:'两队想发|语音先数完|下载等一轮',why:'同一台设备中，语音队列常常等得短。随机退避也可能让下载先走。',topics:'qosmap edca txop',story:'voice/0-1-0'},
      {label:'两台设备抢发',chain:'同时数到零|信号重叠|重新退避',why:'两台设备各自判断忙闲。倒计时一起结束，就可能撞车。',topics:'cca csma retry',story:'send/3-0-0'},
      {label:'互相听不见',chain:'甲乙听不到对方|同时发到 AP|碰撞后重试',why:'两台手机都听见路由器，却可能听不到对方。先预约有时能减少碰撞。',topics:'csma rts',story:'send/4-0-0'}
    ]},
  users:{name:'多用户传输',icon:'users',question:'多台设备同时传数据，谁能先用信道？',
    answer:'先看数据往哪边走。路由器给多台手机发数据，和多台手机向路由器发数据，需要的协调不同。',branches:[
      {label:'同时下载',chain:'AP 分好资源|多台同时收|分别确认',why:'路由器可以分频率，也可以利用不同的空间方向，同时服务多台手机。',topics:'ofdm ofdma mu',story:'downlink'},
      {label:'同时上传',chain:'三台报需求|AP 分频|一起上传',why:'路由器先了解谁有数据，再通知每台手机何时发、用哪块频率。',topics:'bsr trigger ulpower',story:'upload'},
      {label:'有人等得久',chain:'慢设备先发|占用更久|后面的多等',why:'先看别人占了多久，再看能否同时发。慢设备可能长时间占用信道，随机接入时选到同一块也会冲突。',topics:'mru uora fairness',story:'legacyair',related:'legacy compat'}
    ]},
  discovery:{name:'发现与接入',icon:'search',question:'手机怎样找到网络并连上？',
    answer:'先收到网络公告，再核对接入条件。找不到名字和看得到却连不上，卡在不同阶段。',branches:[
      {label:'列表里没有网络',chain:'只听部分信道|错过广播|列表为空',why:'手机要听到公告或探测响应，才能识别候选。下面用 6 GHz 漏扫举例，手机与目标不在同一信道。',topics:'tsf bss mbssid',story:'find6/2-0-0'},
      {label:'有名字却连不上',chain:'收到公告|已关联|握手没完成',why:'看到名字只完成了发现。接下来还要匹配安全能力、完成关联和密钥确认。',topics:'bss rsn fourway',story:'connect/0-1-0'},
      {label:'只缺 6 GHz',chain:'手机支持 6 GHz|只听 5、21、37|漏掉 9 号',why:'先确认能否使用该频段，再看低频段的提示和优先扫描信道。',topics:'band6 rnr psc',story:'find6/2-1-0',also:'bands'}
    ]},
  roam:{name:'漫游断音',icon:'roam',question:'从会议室走到走廊，通话为什么中断？',
    answer:'手机要找到新接入点，再重新接入。找得慢或重新验证花得久，都可能让通话短暂断音。',branches:[
      {label:'找目标慢',chain:'逐个找候选|8 × 6 ms|扫描用 48 ms',why:'先判断有没有必要换接入点。邻居报告能减少需要逐个试听的信道。',topics:'roam neighbor',story:'roam/1-0-0'},
      {label:'有目标却没换',chain:'AP 推荐 B|手机拒绝|仍连着 A',why:'同名网络可以有多个接入点。路由器能提出建议，最终由手机决定是否切换。',topics:'bss btm roam',story:'roam/1-4-0'},
      {label:'换过去仍断音',chain:'切换花 59 ms|缓冲 40 ms|空缺 19 ms',why:'目标和手机还要完成接入。快速过渡或命中缓存可以缩短其中一部分。',topics:'rsn ft pmksa',story:'roam/1-1-0'}
    ]},
  sleep:{name:'待机耗电',icon:'twt',question:'没有用手机，Wi-Fi 为什么还要醒？',
    answer:'保持连接要留出收消息的机会。醒来的次数、每次醒多久以及启用几条接收链都会影响耗电。',branches:[
      {label:'频繁醒来',chain:'每两格检查|有缓存就取|八格醒四次',why:'约好唤醒时间可以减少空等。没有约定时，手机可能反复醒来查缓存。',topics:'twt tim pspoll',story:'sleep/1-1-0'},
      {label:'有语音流量',chain:'发上行语音|触发取件|第 3 格收到',why:'语音上行能顺便触发下行交付。服务期越短，剩余数据越可能等到下次。',topics:'uapsd tim',story:'sleep/1-2-0'},
      {label:'没有数据也耗电',chain:'没有消息|仍一直守听|八格都醒',why:'一边是减少接收链数量，一边是让低功耗接收机守听。两者节省的是不同开销。',topics:'smps wur',story:'sleep/3-0-0'}
    ]},
  dense:{name:'密集部署',icon:'mapc',question:'相邻接入点共用信道时，谁需要等待？',
    answer:'能听见邻居时，设备会先等一等。听不见彼此时，反而可能同时发送，互相干扰。',branches:[
      {label:'总在等邻居',chain:'检测到邻居|暂停倒数|空闲后再数',why:'听见附近网络占用信道时，先暂停倒计时。选择更空的信道也会改变等待。',topics:'acs cca csma',story:'channel/0-2-0'},
      {label:'能否一起发',chain:'认出邻居|干扰够弱|同时发成功',why:'先认出其他网络，再检查信号是否弱到允许复用。接收端还要听得清。',topics:'color obss interference',story:'reuse/0-2-0'},
      {label:'同时发就失败',chain:'彼此听不见|接收端受扰|需要补发',why:'双方可能互相听不清，却在接收端形成干扰。先看预约，再了解协同发送的研究方向。',topics:'rts retry mapc',story:'reuse'}
    ]},
  slow:{name:'下载慢',icon:'downlink',question:'连接速率有 1201 Mbps，为什么下载慢？',
    answer:'1201 Mbps 只算传数据时的速率。等信道、等确认和补发也花时间，应用拿到的新数据就少了。',branches:[
      {label:'标称速率很高',chain:'1201 Mbps|扣除等待和开销|到手 130.9 Mbps',why:'标称速率只计传数据的时段。等待、确认和封装都会占时间，聚合可以分摊一部分。',topics:'phy throughput ampdu',story:'speed'},
      {label:'速率本身就低',chain:'20 MHz|MCS 9 单流|114.7 Mbps',why:'先看每个符号能带多少有效比特，再看每秒能发多少个符号。',topics:'mcs nss gi',story:'rate/0-0-0',also:'evolution',related:'dsss cck qam64'},
      {label:'速度忽高忽低',chain:'试探高速档|补发变多|退回 24 Mbps',why:'尝试更快的档位会增加失败风险。补发太多时，慢一档反而更快。',topics:'autorate retry throughput',story:'adapt'}
    ]},
  signal:{name:'信号变弱',icon:'pulse',question:'隔了一面墙，连接速率为什么降低？',
    answer:'信号变弱，高速发送更容易失败。换个更稳的档位、减少同时传送的数据流，有时能少重试。',branches:[
      {label:'隔墙后降速',chain:'墙体削弱信号|高速档易错|换稳妥档位',why:'墙增加损耗。接收端分辨不清密集的星座点时，设备可能改用更稳的档位。',topics:'mcs pathloss autorate',story:'adapt/2-0-0',also:'denseqam'},
      {label:'并行流变少',chain:'两条路径太像|分不开内容|只发一流',why:'两条传播路径变得难以区分时，多根天线也未必能同时传两份内容。',topics:'nss mimo beam',story:'antennas/0-1-0'},
      {label:'只能收到不能回',chain:'AP 发得远|手机回得弱|AP 听不清',why:'手机和路由器的发射功率可能不同。能收到公告，回复却未必能到达。',topics:'budget pathloss retry',story:'coverage',also:'bands',related:'band5'}
    ]},
  security:{name:'安全接入',icon:'shield',question:'密码没输错，为什么还是连不上？',
    answer:'家庭、企业与公共热点核对的条件不同。先选网络类型，再看接入在哪一步停下。',branches:[
      {label:'家庭密码',chain:'AP 要求 SAE|手机仅有 PSK|无法关联',why:'路由器只接受新方式，手机只会旧方式。两边选不到共同的接入方式，还没机会核对口令。',topics:'rsn wpa2 wpa3',story:'security/1-2-0'},
      {label:'企业账号',chain:'已经关联|身份验证失败|业务未放行',why:'手机已经和接入点建立关联，认证服务器却没有通过这次身份验证。后面的密钥握手还没开始。',topics:'rsn dot1x fourway',story:'security/2-2-0',related:'fils'},
      {label:'公共热点',chain:'热点仅有 OWE|手机仅懂开放|没有共同入口',why:'不用输密码的热点也能加密。这里热点只开放加密入口，手机只支持传统开放方式，双方没法接通。',topics:'owe pmf passpoint',story:'security/3-2-0'}
    ]},
  links:{name:'双频并发',icon:'mlo',question:'两条链路都关联了，能同时收发吗？',
    answer:'连上两条链路，只说明两条路可用。能否一边发、一边收，还取决于双方的能力和时机。',branches:[
      {label:'能否同时收发',chain:'链路 0 上传|链路 1 可接收|下行不用等',why:'建成两条链路后，还要看一条在发时，另一条是否能接收。',topics:'mlo dual emlsr',story:'links'},
      {label:'业务只走一条',chain:'建好两条|业务只准走 0|链路 1 空着',why:'业务映射可能限制可用链路。即使另一条空闲，也未必能拿来用。',topics:'tidmap mlo',story:'links/0-1-0'},
      {label:'双频没快一倍',chain:'上行占两格|切换一格|下行一格',why:'切换等待和接入开销会占用时间。双频能力本身也不保证同时使用两条链路。',topics:'dual emlsr throughput',story:'links/2-0-0'}
    ]},
  latency:{name:'通话卡顿',icon:'uhr',question:'平均时延很低，视频通话为什么还会卡顿？',
    answer:'播放需要每份数据按时到达。排队、补发或换接入点都可能让少数数据迟到。',branches:[
      {label:'偶尔突然卡住',chain:'多数准时|少数等太久|错过播放时间',why:'少量消息错过播放期限就会卡顿。先比较平均值与最慢的一批，再看重传和等待。',topics:'uhr retry csma',story:'delay'},
      {label:'下载时更明显',chain:'下载先发|占用信道|语音排队',why:'同一设备里的语音和下载要排队。优先权和预约窗口都只能减少一部分等待。',topics:'edca txop rtwt',story:'voice'},
      {label:'走动时才卡',chain:'离开原 AP|重新接入|缓冲耗尽',why:'如果中断和接入点切换同时发生，先看扫描和重新接入花掉多少时间。',topics:'roam neighbor ft',story:'roam/1-1-0'}
    ]},
  coverage:{name:'双向覆盖',icon:'budget',question:'为什么能看到网络，消息却发不出去？',
    answer:'隔墙和距离会削弱信号。路由器发得远，手机未必回得去。反射还会让附近两个位置的信号强弱不同。',branches:[
      {label:'看见却发不出',chain:'听到公告|尝试回话|上行够不着',why:'两端功率可能不同。下行能听见公告，上行却可能够不到接入点。',topics:'pathloss budget',story:'coverage'},
      {label:'移动一点就好',chain:'直达与反射|到达相位变化|叠加变强或变弱',why:'直达波与反射波可能互相抵消。改变位置，叠加效果也跟着变化。',topics:'fading csi',story:''},
      {label:'加了节点仍慢',chain:'手机发一次|节点再转发|共用信道要轮流',why:'手机到节点的距离缩短了，节点还要把数据继续转发。',topics:'mesh hwmp',story:'mesh'}
    ]},
  overlapping:{name:'邻频干扰',icon:'overlap',question:'两家用不同信道，为什么还会互相影响？',
    answer:'先看各自占了哪段频率，再分别看路由器能否避让、手机能否听清，最后看接入点如何选信道。',branches:[
      {label:'信道号不同',chain:'中心频率不同|边缘仍重叠|相互干扰',why:'相邻信道占用的频率可能重叠。先比实际带宽，再判断干扰。',topics:'overlap interference acs',story:'channel/3-0-0'},
      {label:'同一个信道',chain:'邻居正在发|侦听到忙|先等邻居',why:'两边听见彼此时可能轮流发送。允许同时发也要检查接收端干扰。',topics:'cca color obss',story:'reuse/1-0-0'},
      {label:'用了宽信道',chain:'部分频段忙|跳过忙段|可用 240 MHz',why:'主信道分开也可能共用次信道。先画出完整占用范围。',topics:'bond wide puncture',story:'holes'}
    ]},
  relay:{name:'中继降速',icon:'mesh',question:'加了节点，为什么信号变好却更慢？',
    answer:'手机到节点只是第一段。数据可能需要再占一次信道，还要跟其他设备分时间。给一组人发时，副本数也会变。',branches:[
      {label:'同频中继',chain:'接入占时间|同频回程再占|两跳轮流',why:'同一份数据先收再发，两跳要轮流占用信道。',topics:'mesh macaddr fairness',story:'mesh'},
      {label:'换了回程',chain:'回程换信道|不同包可交错|总共用四格',why:'独立收发资源允许不同跳同时工作。路径选择也会改变转发次数。',topics:'mesh hwmp',story:'mesh/1-0-0'},
      {label:'一发给多人就慢',chain:'四台接收|分别单播|占四次机会',why:'广播或组播可能以较低速率发送。改成逐台交付又会增加副本数。',topics:'multicast gcr fairness',story:'group/1-0-0'}
    ]},
  errors:{name:'传输出错',icon:'fec',question:'听错一部分，还能读出完整消息吗？',
    answer:'先看信号偏了多少。可以靠冗余纠错，或利用不同频率和天线多留一份线索。仍收不全时，再看确认和补发。',branches:[
      {label:'还能读对',chain:'部分位出错|利用冗余|还原成功',why:'接收点偏离理想位置时，冗余信息可能帮接收机纠正错误。',topics:'evm fec interleave',story:'receive',also:'denseqam',related:'qam256 qam1024 qam4096'},
      {label:'某段频率很差',chain:'一路受扰|其他路仍有信息|尝试还原',why:'把信息分散到不同频率或提供额外副本，有机会抵抗局部损伤。',topics:'interleave dcm ehtdup',story:'receive/0-1-0',also:'encode',related:'stbc'},
      {label:'整帧检查失败',chain:'逐帧检查|报告两个缺口|补发 1024 B',why:'纠错后仍未通过校验，就要靠确认与重传补齐。',topics:'fcs retry blockack',story:'recover'}
    ]},
  wave:{name:'信号变化',icon:'csi',question:'无线信号变化会影响什么？',
    answer:'接收机可以补偿变化来还原数据，也可以利用多次测量观察环境和位置。',branches:[
      {label:'还原数据',chain:'读出多份线索|多数表决|还原比特',why:'先用已知开头找准时刻和频率，再补偿信道造成的变化。',topics:'preamble cfo equalizer',story:'receive'},
      {label:'有人经过',chain:'人改变反射|接收信号变化|比较前后差异',why:'物体移动会改变反射路径。比较多次信道测量，才能观察环境变化。',topics:'fading csi sensing',story:''},
      {label:'定位不准',chain:'测量有偏差|距离圈偏移|估计位置偏移',why:'绕远的反射路径可能拉长往返时间。来自不同方向的距离能互相约束位置。',topics:'ftm ranging fading',story:'locate/1-2-0'}
    ]},
  join:{name:'自动入网',icon:'passpoint',question:'设备如何配网、自动连接或找附近设备？',
    answer:'先看设备需要获得新配置、使用已有凭据，还是只想和附近设备通信。',branches:[
      {label:'无屏设备配网',chain:'引导信息|验证对方|交付配置',why:'新设备缺少入网资料。扫码可帮助建立可信引导，再交付配置，之后才开始接入。',topics:'dpp rsn bss',story:'connect/2-0-0'},
      {label:'自动连接热点',chain:'匹配热点资料|企业认证|建立密钥',why:'已有资料时，手机可以先判断热点是否匹配，再使用相应身份接入。',topics:'passpoint dot1x privacy',story:'security/4-0-0'},
      {label:'设备互相发现',chain:'设备发布|附近设备监听|发现对方',why:'发现附近服务和建立直连组解决两个问题。它们不要求先加入同一台家用路由器。',topics:'aware direct',story:'nearby'}
    ]},
  missing6:{name:'找不到 6 GHz',icon:'psc',question:'为什么搜不到 6 GHz 网络？',
    answer:'先看终端能否监听目标频段，再看它会去哪条信道听、能否收到完整公告。能看到网名后才检查接入要求。',branches:[
      {label:'完全看不到',chain:'双方都支持|只扫优先信道|目标 9 被漏掉',why:'先确认手机能使用目标频段，再看它会去哪些信道听，能否得到其他频段的提示。',topics:'band6 psc rnr',story:'find6/2-1-0'},
      {label:'找到信道仍需等',chain:'到达目标信道|先见短提示|再等完整信标',why:'短提示可先筛选目标，完整公告给出接入信息。比较等待信标和直接收到完整响应。',topics:'fd upr tsf',story:'find6/0-1-0',also:'quickjoin'},
      {label:'看到了却连不上',chain:'读到公告|开始握手|AP 未见 M4',why:'发现目标后还要核对安全能力、完成握手。示例中 AP 没收到最后确认，仍不能认定已就绪。',topics:'rsn wpa3 pmf',story:'security/5-1-0'}
    ]},
  offline:{name:'已连无网',icon:'bss',question:'连上 Wi-Fi 为什么还不能上网？',
    answer:'从关联、身份和握手查到第一份成功交付的数据。无线链路可用后，地址分配或上游仍可能有问题，超出这里的无线流程。',branches:[
      {label:'已经关联',chain:'已关联|握手未完成|还不能传业务',why:'关联只分配了无线连接身份。密钥没有就绪时，普通受保护数据仍无法交付。',topics:'bss rsn fourway',story:'connect/0-1-0'},
      {label:'企业网或热点',chain:'身份通过|最后确认缺失|未就绪',why:'企业网可能还在验证身份。免口令热点也可能有加密协商。',topics:'dot1x owe fourway',story:'security/2-1-0'},
      {label:'无线数据已确认',chain:'发出一帧|收到无线确认|外网情况未知',why:'无线确认只覆盖这一跳。地址分配、域名解析和上游连通性超出本图鉴的判断范围。',topics:'retry throughput',story:'send'}
    ]},
  full:{name:'满格仍慢',icon:'cca',question:'信号满格，速度为什么还很慢？',
    answer:'信号格只反映一侧的接收情况。先分清等了很久、经常出错还是选速过高，再看真正交付了多少。',branches:[
      {label:'人多时慢',chain:'前面四台|各占约 222 μs|多等约 889 μs',why:'强信号也要等别人发完。先把等待时间和真正传数据的时间分开。',topics:'cca csma throughput',story:'legacyair/3-0-0',also:'speed'},
      {label:'干扰时慢',chain:'并发发送|彼此干扰|重发占时间',why:'手机能听见路由器，也可能同时听见很强的干扰。接收失败就要补发。',topics:'interference retry',story:'reuse'},
      {label:'速率反复变',chain:'尝试升档|错误增多|回到稳妥档',why:'高速档位的失败率如果升高，换回低档可能交付更多数据。',topics:'autorate mcs',story:'adapt'}
    ]},
  oneband:{name:'单链路忙',icon:'emlsr',question:'Wi-Fi 7 为什么没用上两条链路？',
    answer:'从实际建成的链路开始，再看哪些业务允许使用、是否能同时工作，以及切换需要多久。',branches:[
      {label:'只连上一条',chain:'支持两个频段|只建链路 0|另一条不可用',why:'设备能选两个频段，与同一次连接建立两条链路是两个条件。',topics:'dual mlo',story:'links/3-0-0'},
      {label:'另一条一直空',chain:'已建两条|业务限用 0|另一条闲置',why:'先看当前业务允许使用哪些链路，再看另一条能否立即收发。',topics:'tidmap emlsr',story:'links/2-1-0'},
      {label:'切换时有空档',chain:'上行结束|留出切换时间|再收下行',why:'共用主收发资源时，转到另一条链路之前可能要留出切换时间。',topics:'emlsr mlo',story:'links/2-0-0'}
    ]},
  narrow:{name:'带宽缩水',icon:'puncture',question:'320 MHz 为什么只用了一部分？',
    answer:'配置宽度是上限。核对主信道和禁用块，再区分整个网络能用的频谱与某台设备获分的部分。',branches:[
      {label:'部分频段忙',chain:'发现忙段|绕过忙段|剩余 240 MHz',why:'先定位主信道，再看可否跳过受扰块，或只能缩到连续的窄信道。',topics:'bw320 bond puncture',story:'holes'},
      {label:'只分到一小块',chain:'多人共用带宽|各分一块|单人只占一部分',why:'整个网络的可用带宽和分配给一个用户的资源不同。',topics:'ofdma mru',story:'downlink/1-0-0'},
      {label:'突然换信道',chain:'检测到雷达|停止原信道传输|换信道',why:'原信道不再可用时，路由器可能迁移。新信道未必支持原来的宽度。',topics:'dfs csa acs',story:'channel',related:'afc'}
    ]},
  late:{name:'消息晚到',icon:'tim',question:'待机时为什么收消息很慢？',
    answer:'先分清单播和组播，再看设备多久才检查缓存、能否主动触发交付，或何时到达约定窗口。',branches:[
      {label:'私信晚到',chain:'第 3 格到达|AP 缓存单播|第 4 格取件',why:'单播消息先缓存在接入点。手机下一次检查提示或按约醒来时，才有机会取走。',topics:'tim pspoll twt',story:'sleep'},
      {label:'通话期间',chain:'第 5 格到达|等上行触发|第 6 格取件',why:'手机的上行语音可以触发一轮取件。没有触发时，缓存可能继续等待。',topics:'uapsd twt',story:'sleep/2-2-0'},
      {label:'群发晚到',chain:'缓存组播|等三格到 DTIM|再花两格下发',why:'使用链路层组播时，接入点可能等到下一次组播公告后再发。应用群聊也可能走单播。',topics:'tim multicast gcr',story:'group/0-2-0'}
    ]},
  cast:{name:'投屏卡顿',icon:'direct',question:'无线投屏为何突然卡住？',
    answer:'先辨认实际连接和交付方式。直连和经 AP 转发都可能遇到争用。只有使用组播的流量才需要检查组播策略。',branches:[
      {label:'画面时停时走',chain:'数据排队|错过播放时刻|画面停顿',why:'投屏即便采用直连也要竞争信道。补发和等待可能让画面错过播放期限。',topics:'direct edca retry',story:'delay'},
      {label:'下载时卡',chain:'下载抢先|视频等候|播放缓冲减少',why:'视频进入哪个队列取决于业务映射，优先级只改变竞争机会。',topics:'qosmap edca txop',story:'voice'},
      {label:'多台一起看',chain:'同时组发|部分接收失败|三台收到',why:'先区分逐台复制和真正的链路层组播，再看反馈与补发。',topics:'multicast gcr',story:'group'}
    ]},
  antennas:{name:'天线增多',icon:'mimo',question:'天线翻倍为什么速度没翻倍？',
    answer:'能否送两路独立数据，取决于两端能力和路径能否分开。多余的天线也可用于增强同一份信号。',branches:[
      {label:'单台速度没变',chain:'两根发送天线|只能接一路|一条独立流',why:'增加天线后，两端能力和传播路径仍可能只支持一条独立数据流。',topics:'mimo nss stbc',story:'antennas/0-2-0',related:'siso'},
      {label:'覆盖变好',chain:'幅度 1.41|调到同相|幅度升到 2',why:'发射端可利用信道反馈调整各路信号的相位，把能量集中到目标方向。',topics:'sounding csi beam',story:'antennas/2-2-0'},
      {label:'多台才有收益',chain:'区分多台手机|同时分配资源|同一轮送达',why:'不同用户的信道足够容易区分时，路由器可以同时发送多路数据。',topics:'sounding mu ofdma',story:'downlink'}
    ]}
};
const stepCaptions={
  amsdu:'整组检查',fcs:'看校验范围',retry:'看确认与重传',ampdu:'逐帧检查',blockack:'看确认位图',reorder:'等序号补齐',
  addba:'建立会话',throughput:'算有效速度',qosmap:'决定排队位置',edca:'看优先级',txop:'连发多久',cca:'判断忙闲',
  csma:'看退避和冻结',rts:'隐藏节点',ofdm:'认子载波',ofdma:'分频率',mu:'分空间',bsr:'看上报',
  trigger:'读通知',ulpower:'调功率',mru:'分配多块',uora:'自己选块',fairness:'分时间',tsf:'听信标',
  bss:'认网络和接入点',mbssid:'辨认多组网络',rsn:'核对安全条件',fourway:'确认密钥',band6:'频段条件',rnr:'邻居指路',
  psc:'扫描范围',roam:'看切换时机',neighbor:'缩小搜索范围',btm:'核对切换建议',ft:'加快重新接入',pmksa:'查缓存',
  twt:'约好唤醒',tim:'查缓存提示',pspoll:'传统取件',uapsd:'触发取件',smps:'少开接收链',wur:'低功耗守听',
  acs:'比选可用信道',color:'认出邻居',obss:'判断门限',interference:'查干扰',mapc:'错开发送',phy:'看连接速率',
  mcs:'看调制档位',nss:'数独立流',gi:'看符号时长',autorate:'看选速',pathloss:'估算损耗',mimo:'路径分离',
  beam:'调整方向',budget:'比较收发余量',wpa2:'确认密钥',wpa3:'核对接入方式',dot1x:'核对身份',owe:'免口令加密',
  pmf:'保护通知',passpoint:'选热点',mlo:'查已建链路',dual:'分清双频',emlsr:'看单无线电切换',tidmap:'筛选可用链路',
  uhr:'看尾部时延',rtwt:'约好时段',fading:'看多径叠加',csi:'看反馈',mesh:'数转发',hwmp:'找路径',
  overlap:'比频谱',bond:'看主信道',wide:'比占用范围',puncture:'去掉受扰段',macaddr:'认地址',multicast:'分清收件人',
  gcr:'看组播重试',evm:'看星座偏差',fec:'补错位',interleave:'分散错误',dcm:'分频率',ehtdup:'看副本',
  stbc:'多一份线索',preamble:'找起点',cfo:'校频偏',equalizer:'还原数据',sensing:'对比环境',ftm:'量往返时间',
  ranging:'看测距调度',dpp:'交付配置',privacy:'看地址',aware:'发现服务',direct:'连接方式',fd:'短提示',
  upr:'完整公告',bw320:'数频块',dfs:'查雷达避让',csa:'看迁移公告',sounding:'获取反馈',
  fils:'看快速接入',afc:'查频率许可',legacy:'比较占用时长',compat:'看保护开销',dsss:'看码片',cck:'看码序列',band5:'比频段',siso:'单流基线',
  qam64:'每点六位',qam256:'每点八位',qam1024:'每点十位',qam4096:'每点十二位'
};
const scenarioIds=Object.keys(scenarios);
const scenarioIcons=Object.fromEntries(scenarioIds.map(id=>[id,scenarios[id].icon]));
const routeTopics=branch=>branch.topics.split(' ');
const branchStories=b=>[b.story,b.also].filter(Boolean);
const relatedTopics=b=>b.related?b.related.split(' '):[];
const pathStories=id=>[...new Set(scenarios[id].branches.flatMap(branchStories).map(key=>key.split('/')[0]))];
const pathsForStory=id=>scenarioIds.filter(key=>pathStories(key).includes(id));
const studyPaths=scenarioIds.map(id=>{
  const {name,question,answer,branches}=scenarios[id];
  return [name,question,answer,[...new Set([...branches.flatMap(routeTopics),...branches.flatMap(relatedTopics)])]];
});
const pathSteps=studyPaths.map(([,,,ids])=>ids.map(id=>stepCaptions[id]));
function scenarioChoice(id,hash){
  const part=hash.split('/')[2];
  return /^[1-9]$/.test(part)&&scenarios[id]?.branches[part]?Number(part):0;
}
function scenarioHash(id,n){return '#paths/'+id+(n?'/'+n:'')}
function readingOrder(i,hash){
  const id=scenarioIds[i];
  if(!id)return [];
  if(!hash.startsWith('#paths/'))return studyPaths[i][3];
  return routeTopics(scenarios[id].branches[scenarioChoice(id,hash)]);
}
