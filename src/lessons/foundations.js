// Each mechanism owns one decision. The three views share the calculation,
// while the packet reference is an explicitly separate, fixed capture.
const conceptRefs={
  mobility:['Apple · 802.11k/v/r 和缓存','https://support.apple.com/zh-cn/103274'],
  traffic:['Cisco · WMM 与 EDCA','https://www.cisco.com/c/dam/en/us/td/docs/wireless/controller/technotes/8-5/cisco-enterprise-mobility-design-guide-8-5.pdf#page=273'],
  srModel:['MathWorks · 异色网络与空间复用','https://www.mathworks.com/help/wlan/ug/spatial-reuse-with-bss-coloring-in-an-802.11ax-network-simulation.html'],
  apsdRef:['Cisco · U-APSD 服务期','https://www.cisco.com/c/en/us/td/docs/wireless/controller/ewc/17-6/config-guide/ewc_cg_17_6/unscheduled_automatic_power_save_delivery.pdf'],
  tbFormat:['MathWorks · 触发式上行','https://www.mathworks.com/help/wlan/ug/802-11ax-packet-error-rate-simulation-for-uplink-trigger-based-format.html'],
  linksRef:['Android · 多链路与业务映射','https://source.android.com/docs/core/connect/wifi-7'],
  linkModes:['MathWorks · Wi-Fi 7 模式与带宽','https://www.mathworks.com/help/wlan/ug/overview-of-wifi-7-or-ieee-802-11-be.html'],
  minstrel:['Linux Wireless · Minstrel','https://wireless.docs.kernel.org/en/latest/en/developers/documentation/mac80211/ratecontrol/minstrel.html'],
  baSession:['Linux 6.8 · 聚合协商','https://docs.kernel.org/6.8/driver-api/80211/mac80211-advanced.html'],
  eapRef:['RFC 3748 · EAP','https://www.rfc-editor.org/rfc/rfc3748.html'],
  oweRef:['RFC 8110 · OWE','https://www.rfc-editor.org/rfc/rfc8110.html'],
  azRef:['MathWorks · 802.11az 测距波形','https://www.mathworks.com/help/wlan/ug/802-11az-waveform-generation.html'],
  wakeRadio:['IEEE 802.11ba · 唤醒无线电','https://www.ieee802.org/11/Reports/tgba_update.htm']
};
const conceptLessons={};
// Keep the primer's follow-up separate from the experiment and the frame log.
const conceptNotes={
  neighbor:['邻居清单会漏掉 AP 吗？','报告描述的是已知候选。附近新出现的接入点或已经换台的邻居，仍要靠实际扫描确认。','同一地点的两台手机可能扫描不同的信道。先比较各自拿到的候选列表和采集时间。','11k 邻居列表'],
  btm:['手机可以不听建议吗？','可以。手机还会评估目标能力、实测信号和本地策略。本例没有强制断开原连接。','排查切换时先对齐请求和响应的令牌，再核对实际关联地址，避免把推荐目标当成最终去向。','BTM BSS Transition 11v'],
  ft:['快速切换还要重新关联吗？','要。快速过渡简化了安全协商，目标 AP 仍要确认接受这台终端。','比较空口和经分布系统的两条路径时，先看最初的请求发给谁，再核对目标是否完成重关联。','FT 11r 快速漫游'],
  pmksa:['PMKID 是密码吗？','它是识别已有安全关联的标识。仅拥有标识，不能代替双方保存的密钥材料。','隔一段时间再次访问同一网络时，先检查双方记录和有效期，再比较完整认证是否真的省略。','PMKID 缓存'],
  edca:['语音和下载同时倒数到零呢？','同一设备里优先级高的队列先用机会，另一队按内部冲突处理。不同设备同时起发仍可能碰撞。','语音打了标记也可能排在普通队列中。对照实际队列、等待间隔和抽签结果，才能解释这一次先后。','WMM EDCAF AIFS CWmin 竞争窗口'],
  txop:['预算没用完必须占满吗？','不必。没有更多可发数据，或下一次完整交换装不下，发送方可以提前结束。','短包多时，连续交换能分摊重新争用的成本。机会过长也可能让旁边的小队列等得更久。','TXOP Limit 发送时限'],
  color:['颜色会不会撞号？','会。颜色值空间有限，同色仍可能来自邻居。还可结合地址和颜色冲突处理进一步判断。','两台相邻 AP 使用同一频率时，先对照本地运行参数与收到的前导，再看它们是否属于不同网络。','BSS Color Collision 颜色冲突'],
  obss:['信号刚好等于门限怎么办？','本例只有严格低于门限才继续检查。达到门限的信号仍会让设备等待。','比较密集网络的两组策略时，同时记录两端成功送达的数据，避免只统计发射端多拿了几次机会。','Spatial Reuse 空间复用'],
  tim:['DTIM 是另一种信标吗？','它仍是带 TIM 的信标，其中 DTIM Count 为零。此时还要查看是否有缓存的组地址数据。','固定一台手机的关联标识，跟踪连续几个信标的位图和计数，可以区分单播等待与组播等待。','DTIM Period TIM Bitmap Control'],
  uapsd:['结束标记等于队列空了吗？','EOSP 说明服务期结束。达到本次上限也会结束，是否还有缓存要另看 More Data。','手机短时间收下好几份语音后又休眠时，可检查触发对应的队列、服务期限制和结束标志。','EOSP WMM Power Save'],
  trigger:['错过通知后可以照上次发吗？','这一轮的人员和资源可能已经变化。指定用户需要先收到本轮的有效指派。','确认一台终端为什么没上行，先对照 AP 的发送记录和终端收到的 Trigger，再检查其 AID 是否匹配。','Trigger 帧 Basic Trigger AID12 UL Length L-SIG HE TB'],
  sounding:['训练包里为什么没有用户数据？','它让接收端利用已知训练字段估计信道，接收后的报告另行返回。','快速移动时可比较测量、反馈和真正发送之间相隔了多久，观察旧反馈还能否帮助定向发送。','NDP NDPA 信道反馈'],
  puncture:['打孔后中心频率变了吗？','示例保留原来的信道布局，只让部分块静默。整个信道改窄、换中心是其他选择。','核对一次宽信道发送时，同时查看名义宽度、主信道位置、禁用位图与本次实际发送范围。','Preamble Puncturing Disabled Subchannel Bitmap 频谱打孔'],
  emlsr:['为什么需要切换时间？','完成当前链路交换后，主要收发资源还要恢复到可以在多条链路守听的状态。','比较两条链路之间很短的消息时，要把准备和恢复时间一起画出，避免误认为存在两套并发收发资源。','EML Operating Mode Notification'],
  tidmap:['允许两条就会发两份吗？','清单给出可以使用的范围。真正走哪条还要看链路状态和调度，消息不会因此自动复制。','同一部手机的语音与下载可以有不同的映射约束。分别核对方向、业务编号与已接受的规则。','TID to Link Mapping TTLM'],
  autorate:['环境变好后怎么知道能提速？','设备可以偶尔试发其他档位。新样本的结果有机会改变下一轮选择。','弱信号下切换到较低速率时，把成功比例和每次尝试花费的空口时间一起看，才能判断交付有没有改善。','Minstrel 自动选速 升速 降速'],
  pspoll:['能一次取走所有缓存吗？','传统轮询通常按一份一份取。看到还有数据时，手机可以再发出下一次请求。','观察传统省电手机时，先读信标位图，再把 PS-Poll 对应的下行数据和后续轮询按时序配对。','PS Poll More Data'],
  addba:['窗口等于本次聚合数量吗？','窗口限制可管理的序号范围。本次有多少数据可发，还取决于队列和发送机会。','同一终端可以按不同业务建立不同的块确认会话。排查重排等待时要选中正确的方向和 TID。','ADDBA DELBA Block Ack Agreement'],
  dot1x:['谁决定账号是否被接受？','在典型企业接入中，接入点转交消息并控制通道，认证服务核实选定方法要求的凭据。','区分关联成功、身份核验成功、密钥建立和受控端口开放，有助于找到企业网络接入停在哪一步。','EAP EAPOL 802.1X 企业认证'],
  owe:['别人也能搭同名热点吗？','可以。OWE 保护这次无线链路上的数据，热点身份仍需要另外核实。','同一地点的开放入口和 OWE 入口可能并存。应核对终端实际选择的 BSSID 和协商方式。','Enhanced Open 增强开放'],
  fourway:['四条消息会直接传口令吗？','不会。双方利用已有密钥材料和本轮消息来确认连接所需的密钥。','当终端已关联但受保护数据不通时，结合双方日志查看消息方向、回复状态和数据交付记录。','4-Way Handshake EAPOL Key M1 M2 M3 M4'],
  gcr:['收了两次会交给应用两次吗？','接收端可以识别同一数据的重试副本。多次发送主要是给尚未收到的成员补一次机会。','向多台设备发送同一条通知时，可以对比组内漏收成员数、补发次数与收集确认所花的时间。','IEEE 802.11aa Groupcast'],
  ranging:['一台 AP 能告诉我坐标吗？','一个距离通常只能确定一圈候选点。还需要其他参考点的位置和测量结果。','多人同时定位时，可以把等待测量机会的时间和每次测量得到的距离误差分开观察。','NGP HE Ranging NDP'],
  wur:['低功耗接收机也能收文件吗？','这个例子只用它辨认唤醒消息。接收普通数据仍要启动主无线电。','长时间待机的设备可以用较低功耗监听唤醒消息，但仍需在发送业务前留足主无线电恢复的时间。','WUR Wake-up Radio']
};
function concept(id,name,title,term,refs,intro,question,variant,setting,fields,notes,limit,check,calculate,sample=null){
  const [variable,...options]=variant.split('|'),[adjust,...values]=setting.split('|');
  const headers=fields.split('|'),actions=notes.split('|').map(x=>x.split('·'));
  const [ref,standard='mac']=refs.split(' ');
  const get=(i,v)=>{
    const [numbers,why,math,picture]=calculate(i,v);
    const result=headers[2]+' '+numbers[2];
    return [picture||steps(...numbers.map((n,j)=>[headers[j],n,j===1?'blue':'green'])),result,options[i]+'。'+why,numbers,math,
      actions.map(([action,role,text],j)=>[action,role,headers[j]+' '+numbers[j],text+(j===2?why:'')])];
  };
  const [follow,answer,application,tags]=conceptNotes[id];
  const lesson=mechanism({name,title,term,refs:[ref,standard],tags,gen:[],intro,question,variable,options,adjust,values,fields:headers,
    label:variable,guide:adjust+' · '+values[1],more:[follow,answer],
    ask:'改变'+adjust+'，对照'+options.join('、')+'的结果。',body:actions[0][2]+actions[1][2],
    application,hint:limit,heading:actions.map(x=>x[0]).join(' → '),
    scope:'固定'+adjust+'为「'+values[1]+'」，分别跟踪'+variable+'。',
    basis:term+'。对照 '+(ref==='multicast'?'RFC 9119':(conceptRefs[ref]||mechanismRefs[ref])[0])+' 与标准资料，图中条件为独立教学输入，固定参数不代表所有设备。',limit,check,
    example:options[1]+'，'+adjust+'为'+values[1]+'。'+actions[1][2]+actions[2][2],simulate:get});
  lesson.workedExample=()=>{const m=lesson.run(1,1);return options[1]+'，'+adjust+'为'+values[1]+'。'+m.math+m.result+'。'};
  if(sample){
    lesson.wire=true;
    if(Array.isArray(sample))lesson.packetCases=sample;
    else lesson.sample=sample;
  }
  lesson.gen=({trigger:['ax'],color:['ax'],obss:['ax'],sounding:['ac'],puncture:['be'],tidmap:['be'],emlsr:['be']})[id]||[];
  const opening={ft:2,pmksa:2,color:0,trigger:2,sounding:2,tidmap:0,addba:0,dot1x:2,fourway:2};
  lesson.introStart=opening[id];
  conceptLessons[id]=lesson;
}
const lineCells=(count,mark,tone='green')=>Array.from({length:count},(_,k)=>[mark(k),typeof tone==='function'?tone(k):tone]);
function airtimeSlots(n,label,total=8){
  return lineCells(total,k=>k<n?label:'·',k=>k<n?'blue':'idle');
}
concept('neighbor','802.11k','邻居报告','Neighbor Report','mobility',
  '手机准备换接入点时，先向原来的路由器要一张附近可去的信道清单。','有清单就能省下多少扫描时间？',
  '报告|没拿到|列出两条|线索过期','每条停留|3 ms|6 ms|9 ms','先查|补查|扫描耗时',
  '索取·手机 → AP·终端发出邻居报告请求，AP 提供候选地址与信道。|核对·手机·实地侦听候选。列表失效时继续查剩余信道。|计时·扫描记录·按实际听过的信道计时，不重复扫描。',
  '假定八条不同信道，清单含两条，目标可用时查完清单再选。忽略切换开销。',
  '候选需要实测。邻居报告能缩小搜索范围，无法替手机决定最终连接哪台 AP。',
  (i,v)=>{
    const n=i?2:8,b=i===2?6:0;
    return [[n,b,(n+b)*(v+1)*3+' ms'],['八条都要查。','两条就能找到合适的目标。','两条都不可用，还得查剩下六条。'][i],
      '('+n+' + '+b+') × '+(v+1)*3+' ms。',strip([['先听',airtimeSlots(n,'听')],['补查',lineCells(8,k=>b&&k>=n?'补':'·',k=>b&&k>=n?'orange':'idle')]])];
  },()=>handoffTrail(0).steps.slice(0,1));
concept('btm','802.11v','切换建议 BTM','BSS Transition Management','mobility',
  '路由器可以推荐下一站。手机会自己评估，也可以拒绝这个建议。','接受了建议，就已经换过去了吗？',
  '终端决定|拒绝|尝试切换|暂不响应','目标状态|可用|拒绝关联|未收到回应','目标|BTM 回复|连接记录',
  '建议·AP A → 手机·请求中可带目标 BSSID 和对话令牌。|答复·手机 → AP A·响应里的接受只表示计划尝试，拒绝或沉默也可能发生。|核验·新 AP·核对目标接入点实际发出的重关联结果。',
  '原 AP 保持可用，不设强制断开计时，未响应时不推断终端意图。',
  '把 BTM 响应与目标 AP 的接纳记录分开看。缺少后者，单凭接受还无法确定漫游成功。',
  (i,v)=>[[['B 可用','B 拒绝','B 未答'][v],['拒绝','接受','未见'][i],i===1?['已转 B','失败','待核对'][v]:i?'未知':'仍在 A'],
    i===1?['B 接纳手机才完成切换。','B 拒绝请求，本轮没成功。','没有新关联结果。'][v]:i?'没有响应，先看实际记录。':'本例手机留在 A。',
    '建议指向 B，终端'+['拒绝','接受','未答'][i]+'。再检查目标响应。'],()=>handoffTrail(0).steps.slice(1,3));
concept('ft','802.11r','快速 BSS 过渡','Fast BSS Transition','mobility',
  '在同一个移动域内，双方可以利用已有安全上下文，减少切换时重新认证的等待。','快速过渡失败后还要等多久？',
  '路径|普通接入|FT 成功|FT 超时','普通接入|20 ms|40 ms|80 ms','快速阶段|普通阶段|接入耗时',
  '查能力·终端·检查移动域和双方支持的 FT 认证方式。|做过渡·手机 ↔ 目标·空口 FT 先与目标交换，再向目标重关联。超时后本例允许普通接入。|验结果·目标 AP·重关联响应通过检查后，才计入新的可用链路。',
  'FT 成功含重关联计 8 ms，超时等 20 ms。未计扫描与选择。',
  '少掉的是重复认证的部分等待。移动域、接入策略或密钥条件不符时，快速路径可能不可用。',
  (i,v)=>{
    const a=[0,8,20][i],b=i===1?0:20*2**v;
    return [[a,b,a+b+' ms'],['从头接入。','直接完成过渡。','先等超时，再走普通接入。'][i],a+' + '+b+' = '+(a+b)+' ms，普通接入预算 '+20*2**v+' ms。',
      measuredRows(['普通','快速','回退'].map((s,j)=>[s,[[[0,8,20][j],'extra'],[j===1?0:20*2**v,'gain']],([0,8,20][j]+(j===1?0:20*2**v))+' ms']),100,i)];
  },[['空口 FT',c=>handoffTrail(0,c)],['经分布系统 FT',c=>handoffTrail(1,c)]]);
concept('pmksa','PMKSA','认证缓存','PMKSA Caching','mobility',
  '手机回到访问过的企业网络时，双方若还保留匹配的认证记录，就可能省去完整认证。','回到同名网络，一定能用上缓存吗？',
  '本地记录|没有缓存|仍有效|已过期','目标记录|不匹配|匹配|已清除','对端|可复用|完整 EAP',
  '选记录·手机·检查安全策略、身份和有效期，挑选可用的 PMKSA。|找匹配·AP·用关联请求里的 PMKID 识别候选，核对自身记录。|继续接入·双方·本例命中后仍执行四次握手，未命中则先做完整认证。',
  '仅比较返回已访问 AP 的企业网络，不推断不同 AP 之间共享缓存。',
  '热点同名不足以复用认证。双方记录都匹配且有效才可能省去 EAP，仍须建立本次链路保护。',
  (i,v)=>[[['不匹配','匹配','已清除'][v],i===1&&v===1?'是':'否',i===1&&v===1?'省去':'需要'],
    i===1&&v===1?'双方都有可用记录，仍要完成握手。':'没有可共同使用的记录。','本地有效且对端匹配才命中。本地状态为'+['空','有效','过期'][i]+'。',
    steps(['手机',['无记录','有效','失效'][i]],['AP',['不匹配','匹配','已清除'][v],'blue'],['下一步',i===1&&v===1?'握手':'EAP'])]);
concept('edca','EDCA','增强型分布式信道接入','Enhanced Distributed Channel Access','traffic',
  '语音和下载排在不同队伍里。每队要等一段空闲时间，再倒数各自抽到的数字。','语音一定抢得过下载吗？',
  '队列|语音 VO|视频 VI|普通 BE','抽签位置|最小|中间|最大','AIFSN|倒数格|起发时间',
  '选队列·发送端·业务进入访问类别，读取相应的 AIFSN 和竞争窗口。|倒计时·本地队列·从零到窗口上限抽一个数，遇忙冻结，重新满足空闲条件再继续。|竞争·无线信道·先满足等待条件者可尝试发送。设备内同时归零按内部冲突规则处理。',
  '固定 SIFS 16 μs，时隙 9 μs，竞争窗口上限分别为 3、7、15，期间无人插入。',
  '短等待和小窗口只提高获胜机会。换一轮签，普通下载仍可能比语音更早发出。',
  (i,v)=>{
    const n=i===2?3:2,d=Math.floor([3,7,15][i]*v/2),t=16+(n+d)*9;
    return [[n,d,t+' μs'],'在本次抽签下要等 '+t+' μs。','16 + ('+n+' + '+d+') × 9 = '+t+' μs。',
      measuredRows(['语音','视频','普通'].map((s,j)=>{const a=16+(j===2?3:2)*9,b=9*Math.floor([3,7,15][j]*v/2);return [s,[[a,'extra'],[b,'gain']],a+b+' μs']}),178,i)];
  },[['队列争用',c=>queueTrail(0,c)]]);
conceptLessons.edca.introChoices=['语音先发','同时到期','下载先发'];
conceptLessons.edca.introStart=2;
conceptLessons.edca.introScene=function(i){
  const cases=[[0,1],[1,0],[2,0]].map(([a,b])=>[this.run(0,a),this.run(2,b)]);
  const rows=cases.map(([voice,file],j)=>[this.introChoices[j],[voice,file].map((item,k)=>
    [item.stats[2][1],j===1?'signal':j===2*k?'pass':'silent'])]);
  return scene('同一台设备的两个队列','各自等空闲，再倒数抽到的格数',
    scenarioTable(i,'语音和下载预计倒数到零的时刻',['本轮','语音','普通下载'],rows,'slot-map'),
    ['语音先到 0','同时到 0，语音优先','下载先到 0'][i],
    ['语音先等 34 μs，刚好又抽到 0 格。','语音多倒数 1 格，两队都在 43 μs 到期。设备内部先让高优先级队列发。','语音虽然少等 9 μs，却多抽到 3 格，要倒数 27 μs。下载抽到 0 格，反而先发。'][i]);
};
concept('txop','TXOP','发送机会','Transmission Opportunity','traffic',
  '赢得信道后，队列可以在允许的时间里继续发送。还要留够时间让对方回复。','这一轮还能再放一份吗？',
  '剩余时间|440 μs|740 μs|1510 μs','每份预算|220 μs|370 μs|500 μs','预算 μs|用掉 μs|可发份数',
  '获准·本地队列·先竞争得到发送机会，取当前剩余可用时长。|装入·发送端·每份预算含数据、必要间隔和回复。下一整份放不下就结束。|释放·信道·剩余零头不跨机会累积，后续数据需要重新争用。',
  '只算已取得机会后的追加预算。每份等长，不讨论 TXOP Limit 为零的特殊语义。',
  '只知道机会持续时间还不够。每次完整交换的成本决定能连续完成多少次传输。',
  (i,v)=>{
    const a=[440,740,1510][i],t=[220,370,500][v],n=Math.floor(a/t);
    return [[a,n*t,n],'还能用 '+(a-n*t)+' μs，放不下下一整份。',a+' ÷ '+t+' 向下取整为 '+n+'。',strip([['发送',airtimeSlots(n,'发',6)],['上限',[[a+' μs','green',a],...(a<1510?[['','idle',1510-a]]:[])]]])];
  },[['TXOP 预算',c=>queueTrail(1,c)]]);
concept('color','BSS Coloring','BSS 着色','BSS Color','srModel he',
  '邻居也用同一条信道。帧开头的颜色编号能帮助接收端快速区分不同网络。','两个网络颜色一样时怎么办？',
  '收到的颜色|11|23|未启用','本地颜色|7|11|23','本地|收到|判断',
  '读本地·AP·从运行参数了解本网络启用的颜色。|读前导·接收机·读取支持颜色的 HE 前导，先检查是否启用。|区分·接收机·异色可以提示来自其他网络，同色时可能发生颜色冲突。',
  '两端在同一信道。这里先比颜色，切到「用地址核对颜色」可查同色包的 BSSID。',
  '还要检查接收功率、预约和复用策略。颜色相异本身不授予发送机会。',
  (i,v)=>{
    const a=[7,11,23][v],b=[11,23,0][i];
    return [[a,b||'关',!b?'无提示':a===b?'同色':'异色'],!b?'改用其他信息判断。':a===b?'可能是自己人，也可能邻居撞色。':'识别到异色邻居。',
      '先看是否启用，再比较 '+a+' 与 '+(b||'关闭')+'。',steps(['本地',a],['收到',b||'关闭',a===b?'green':b?'blue':'idle'],['差异',!b?'未知':a===b?'相同':'不同'])];
  });
concept('obss','OBSS_PD','异网检测门限','OBSS Packet Detection','srModel he',
  '确认是邻居发来的信号后，再看它有多弱。满足条件时，双方有机会一起使用信道。','把门限调高就一定能发吗？',
  '门限|−82 dBm|−72 dBm|−67 dBm','邻居信号|−85 dBm|−76 dBm|−65 dBm','门限|信号|此关',
  '限幅·本地策略·先看异网空间复用是否允许，选择符合限制的门限。|比较·接收机·比较已识别的邻居帧功率。负数越靠近零，信号越强。|再查·发送端·被放行后仍要检查预约、其他忙信号及自身功率限制。',
  '假设 20 MHz、非同组异色邻居，门限在本例允许范围内，功率单位为 dBm。',
  '门限升高可能需要降低发射功率。获得竞争机会后，接收端也可能因干扰而失败。',
  (i,v)=>{
    const a=[-82,-72,-67][i],b=[-85,-76,-65][v];
    return [[a,b,b<a?'可继续':'等待'],b<a?'邻居更弱，可以继续检查。':'信号达到门限，本轮等待。',
      b+(b<a?' < ':' ≥ ')+a+' dBm。以 −90 dBm 为图示起点。',
      measuredRows(['−82','−72','−67'].map((s,j)=>[s,[[b+90,'extra']],s+' dBm']),30,i,(a+90))+
      '<small>蓝条为邻居功率，竖线为选中门限。</small>'];
  },[['OBSS_PD 复用',c=>reuseTrail(1,c)]]);
conceptLessons.obss.introScene=function(i){
  const rows=this.options.map((label,j)=>{
    const [threshold,signal]=this.run(j,this.setting).stats.map(([,v])=>v);
    const pass=Number(signal)<Number(threshold);
    return [label,[[pass?'通过':'等待',pass?'pass':'lost'],[pass?'可竞争':'等待',pass?'pass':'silent'],['仍等待','lost']]];
  });
  return scene('邻居信号固定为 −76 dBm','先比较门限，再看本网络有没有预约',
    scenarioTable(i,'比较门限与本网络预约的影响',['门限','功率判断','无预约','预约未到期'],rows,'slot-map')+
      strip([['无预约时',i?['AP 可竞争',['手机仍要解码','orange']]:['AP 先等','不并发']],
        ['手机端',i?['信干比 9 dB',['低于 12 · 失败','orange']]:['等邻居发完再收']]])+
      '<small>另看无预约的例子。假设其他限制已满足，手机收到目标 −55、干扰 −64 dBm，需相差至少 12 dB。</small>',
    i?'通过门限，有预约仍要等':'邻居信号达到门限，需要等',
    ['−76 比 −82 强，第一关就要等。','−76 比 −72 弱，但本网络的预约计时还没结束，不能抢发。','调到 −67 也不能跳过预约。即便没有预约，还要满足发射功率等限制，再参加竞争。'][i]);
};
concept('tim','TIM / DTIM','缓存流量指示','Traffic Indication Map','apsdRef',
  '路由器先替睡着的设备存消息，定期在信标里告诉大家，谁有消息要取。','每次看到信标都能收到组播吗？',
  '缓存|仅单播|仅组播|两种都有','DTIM Count|2|0|1','AID 3 位|组提示位|当前提示',
  '读单播·手机·在部分虚拟位图中找自己的关联标识位置。|看计数·接收机·倒数到零才是 DTIM，检查位图控制的组地址提示位。|取件·接收端·按传统方式请求单播，组播则留在信道听后续发送。',
  '本例 AID 为 3，DTIM 周期为三次信标，所有单播都走传统省电队列。',
  '看到缓存提示只能判断有待取的流量，还要在之后的交换中验证实际交付。',
  (i,v)=>{
    const a=+(i!==1),b=+(i!==0&&v===1);
    return [[a,b,['无','单播','组播','两种'][a+2*b]],['查自己的位就能找到消息。','只在计数为零时看到组提示。','单播和组地址提示分开读。'][i],
      'Count = '+[2,0,1][v]+'。单播位 '+a+'，组提示 '+b+'。',strip([['AID',Array.from('01234567')],['提示',lineCells(8,k=>k===3&&a?'1':'0',k=>k===3?'green':'idle')],['组播',[[b?'有提示':'无提示',b?'blue':'idle']]]])];
  },[['DTIM 组播',c=>wakeTrail(1,c)]]);
concept('uapsd','U-APSD','触发式省电交付','Unscheduled Automatic Power Save Delivery','apsdRef',
  '手机有上行消息时可以顺便叫醒下行队列，让路由器趁这段时间把缓存送过来。','一次触发能把缓存全取走吗？',
  '本轮|未触发|上限 2|上限 4','语音缓存|1 份|3 份|6 份','原有|送达|剩余',
  '设队列·终端和 AP·按业务类别协商触发和交付能力。|触发·终端 → AP·终端在可触发的队列发送 QoS 数据或 QoS Null，AP 开始服务期。|结束·AP → 终端·结束标记 EOSP 表示本次服务期结束，缓存仍可能有剩余。',
  '只看一个启用的语音队列，假设每帧携带一份、无聚合和丢失。',
  '检查 EOSP 和 More Data 各自的含义。设备可以结束本次接收，稍后再取剩下的消息。',
  (i,v)=>deliveryCells([1,3,6][v],i*2,['没有触发，不开始服务期。','本次最多交付两份。','本次上限提高到四份。'][i]),[['U-APSD 服务期',c=>wakeTrail(2,c)]]);
function deliveryCells(n,cap,why){
  const k=Math.min(n,cap);
  return [[n,k,n-k],why,'送达 min('+n+', '+cap+') = '+k+'，剩 '+(n-k)+' 份。',
    strip([['缓存',airtimeSlots(n,'存',6)],['本轮',lineCells(6,j=>j<k?'收':j<n?'等':'·',j=>j<k?'green':j<n?'orange':'idle')]])];
}
concept('trigger','Trigger Frame','触发帧','Basic Trigger','tbFormat he',
  '路由器发一张分工表。每台手机只找自己的那一行，再按统一时间和分到的频率发送。','听到通知就能随便选一块吗？',
  '本机 AID|3|4|5','名单|仅 3|3 和 4|仅 4','本机|名单|本轮使用',
  '收公共项·AP → 手机·先按触发类型、带宽和公共时长判断能否参与这轮上行。|找用户项·手机·按 AID12 匹配自己的分配，再读 RU、调制和目标接收功率。|同步回复·手机 → AP·匹配成功并满足条件时，按通知发送触发式上行。',
  '20 MHz 只画两个指定用户的频率位置，本例不含随机接入 RU。',
  '检查本轮通知有没有自己的分配。未获指派的手机不能沿用上一轮的频率资源。',
  (i,v)=>{
    const ids=[[3],[3,4],[4]][v],ok=ids.includes(i+3);
    return [[i+3,ids.join('、'),ok?(i?'右块':'左块'):'不发'],ok?'只在自己的频块回复。':'没有对应项，本轮不发。',
      '逐项比较 '+(i+3)+' 是否出现在 '+ids.join('、')+'。',strip([['分配',[3,4].map(k=>[ids.includes(k)?'AID '+k:'空','blue'])],['本机',[3,4].map(k=>[k===i+3&&ok?'发':'—',k===i+3&&ok?'green':'idle'])]])];
  },()=>scheduleTrail(0).steps.slice(0,2));
conceptLessons.trigger.introScene=function(i){
  const rows=this.options.map((id,j)=>{
    const block=this.run(j,this.setting).stats[2][1];
    return ['AID '+id,[[block==='左块'?'发':'—',block==='左块'?'pass':'silent'],
      [block==='右块'?'发':'—',block==='右块'?'pass':'silent'],[block,j===2?'lost':'signal']]];
  });
  return scene('同一份通知，只点名 3 和 4','选择本机编号，看哪一行属于自己',
    scenarioTable(i,'被指派与未被指派的三台手机',['手机','左块','右块','本轮安排'],rows,'slot-map')+
      strip([['编号',['甲 · 3','乙 · 4','丙 · 5']],['待发 B',[1200,600,300]]]),
    this.options[i]+' 号'+(i===2?'未获指派，本轮不发':'只能用'+this.run(i,this.setting).stats[2][1]),['3 号只分到左块，右块留给 4 号。','4 号只能按指派使用右块，不能自行换到左块。','5 号也听到通知，但名单里没有它。本轮没有随机接入块，不能自行挑一块发。'][i]);
};
concept('sounding','Sounding','信道探测','Channel Sounding','steering he',
  '路由器先发一段大家熟悉的训练信号。手机听完回报信道情况，路由器据此调整发送方向。','一份旧反馈还能用吗？',
  '反馈|没收到|刚收到|已过 12 ms','有效期假设|6 ms|10 ms|18 ms','有效期|年龄|本例选择',
  '发通知·AP → 手机·NDPA 指定参加探测的终端，随后 NDP 提供训练字段。|收报告·手机 → AP·终端从训练估计信道，按约定返回压缩反馈。|查时效·AP·核对用户、令牌和时间，再决定是否据此计算发送权重。',
  '这里假设报告属于本轮，只比较反馈年龄。切到「核对探测轮次」可用 NDPA 和报告验证这个前提。',
  '收到一份反馈还要核对新鲜度。即使反馈有效，也要另外检查多用户的空间方向能否分开。',
  (i,v)=>{
    const age=[null,1,12][i],t=[6,10,18][v],ok=i&&age<=t;
    return [[t+' ms',i?age+' ms':'缺失',ok?'采用':'再探测'],ok?'这份反馈在期限内。':i?'信道可能已变。':'缺少报告。',
      '年龄 '+(i?age+' ms':'未知')+'，按 '+t+' ms 时限判断。',steps(['AP','NDPA'],['训练','NDP'],['反馈',i?age+' ms':'缺失',ok?'green':'orange'])];
  },()=>scheduleTrail(3).steps.slice(2,3));
// One allowed example per nominal width. Bits run from low frequency to high.
function punctureMask(n){
  return n===4?2:n===8?0xc0:0xf000;
}
concept('puncture','Puncturing','前导码打孔','Preamble Puncturing','linkModes eht',
  '宽信道里有一小段不能用时，可以按允许的图案绕开它，把其他频率留下来。','避开一个频块后还剩多宽？',
  '位置|全部可用|次信道忙|主信道忙','原带宽|80 MHz|160 MHz|320 MHz','总块数|跳过块数|可发带宽',
  '分块·AP·每 20 MHz 画一格，最左格为主信道。|查图案·发送端·示例选择 80 中去第 2 格、160 中去高两格、320 中去高四格。|判断·发送端·主信道本身忙时，本轮不能靠打孔绕开主信道。',
  '只展示三种对齐的示例图案，假定双方支持。未计算导频、编码与调度开销。',
  '需同时检查主信道位置、设备能力与允许的打孔组合。可用带宽不能直接当成实际吞吐量。',
  (i,v)=>{
    const n=4<<v,mask=i===1?punctureMask(n):0,skip=t=>mask&(1<<t),k=i===1?n/4:0;
    return [[n,k,i===2?'等待':(n-k)*20+' MHz'],['全宽可用。',v?'只跳过高端受扰段。':'跳过受扰的第 2 格。','主信道忙，等待。'][i],
      n+' 格，每格 20 MHz。'+(i===2?'主信道忙，本轮暂停。':'保留 '+(n-k)+' 格。'),
      strip(Array.from({length:Math.ceil(n/8)},(_,j)=>['',lineCells(Math.min(n,8),m=>{const t=j*8+m;return !t?(i===2?'忙':'主'):skip(t)?'×':'用'},m=>skip(m+j*8)?'orange':i===2?'idle':'green')]))];
  },()=>widthTrail(2,2).steps.filter(s=>s.frame).slice(0,1));
concept('emlsr','EMLSR','增强型多链路单无线电','Enhanced Multi-Link Single Radio','linkModes eht',
  '手机可以在多条链路等通知。真正交换数据时，主要收发资源集中到选中的一条链路。','两边都能听，就能同时传两份吗？',
  '先收到通知|链路 0|链路 1|均未收到','恢复预算|32 μs|64 μs|128 μs','通知来源|恢复 μs|交换位置',
  '启用·手机 ↔ AP·完成模式通知，确认参与监听的链路集合。|收通知·AP → 手机·初始控制帧启动选中链路的交换，预留切换准备时间。|复位·手机·本轮结束后按过渡要求恢复多链路监听。',
  '只观察 AP 发起的一轮下行，过渡预算为教学输入。切到「追踪初始控制」可核对链路 1 上的 MU-RTS 和 CTS。',
  '监听两条链路不代表能同时完成两场独立数据交换。再一轮调度还得给恢复留时间。',
  (i,v)=>{
    const t=32<<v;
    return [[['0','1','无'][i],t,i===2?'仅监听':'链路 '+i],i===2?'没有启动本轮下行。':'主收发资源转到链路 '+i+'。',
      '配置恢复预算 '+t+' μs，本轮实际计入 '+(i===2?0:t)+' μs。',strip([0,1].map(j=>['链路 '+j,['听',[j===i?'通知':'听','blue'],[j===i?'收':i===2?'听':'停',j===i?'green':'idle'],'听']]))];
  },[['EMLSR 切换',c=>multiLinkTrail(2,c)]]);
concept('tidmap','TID Mapping','业务与链路映射','TID-to-Link Mapping','linksRef eht',
  '同一部手机的不同业务可以有不同的可用链路清单。轮到语音时先看它能走哪几条。','有一条空闲，就能马上走吗？',
  'TID 6 规则|仅链路 0|仅链路 1|都允许','空闲链路|只有 0|只有 1|两条','允许|空闲|可选',
  '读规则·双方·检查映射方向和业务标识，本例只看下行语音 TID 6。|看链路·发送调度器·过滤未建链、当前忙或暂不可用的链路。|做选择·发送端·在映射允许的集合中找空闲链路，再按接入规则竞争。',
  '两链均已建立且映射已生效，不模拟规则协商和竞争失败。',
  '只有业务允许、当前可用这两个条件都满足才进入候选。映射本身没有承诺带宽。',
  (i,v)=>{
    const labels=['等待','0','1','0 和 1'],mask=(i+1)&(v+1);
    return [[labels[i+1],labels[v+1],labels[mask]],mask?'有可用候选，仍要争用。':'允许的路都在忙。',
      '按链路取交集，掩码 '+(i+1)+' 与 '+(v+1)+' 按位与为 '+mask+'。',
      strip([i+1,v+1,mask].map((m,k)=>[['允许','空闲','候选'][k],[0,1].map(j=>[m&(1<<j)?'链路 '+j:'—',m&(1<<j)?'green':'idle'])]))];
  },[['TID 映射',c=>multiLinkTrail(1,c)]]);
const rateSamples=[[10,10,9],[10,9,4],[9,5,1]];
function sampleRates(v){
  return rateSamples[v].map((success,i)=>success*[12,24,48][i]/10);
}
concept('autorate','Rate Control','速率自适应','Rate Adaptation','minstrel',
  '设备试发几个档位，观察每档有多少次送达。只看谁发得快，可能会选中经常重试的档位。','最快的档位也能交付最多吗？',
  '试发速率|12 Mbps|24 Mbps|48 Mbps','链路状态|清晰|一般|较差','尝试|成功|估算 Mbps',
  '抽样·发送端·各档位试发十次，记录是否收到确认。|统计·本地记录·同样的包长下，按成功次数估算每档的成功比例。|选速·发送端·比较速率乘成功比例的简化分数，并定期试探其他档位。',
  '借鉴 Minstrel 的抽样思想，非完整算法。忽略固定开销与滑动平均。',
  '最快的档位如果经常丢包，交付能力反而会下降。实现可以用不同的试探和回退策略。',
  (i,v)=>{
    const t=rateSamples[v][i],rate=[12,24,48][i],scores=sampleRates(v);
    return [[10,t,scores[i]],'本档试发速率 '+rate+' Mbps，当前最高分为 '+Math.max(...scores)+'。',rate+' × '+t+' ÷ 10 = '+scores[i]+' Mbps。',
      measuredRows(scores.map((s,j)=>[[12,24,48][j]+' Mbps',[[s,'gain']],s+' Mbps']),48,i)];
  });
concept('pspoll','PS-Poll','省电轮询','Power Save Poll','apsdRef',
  '看到信标里有自己的消息后，传统省电手机可以给路由器发出取件请求，一次取回一份缓存。','收到一份后还要继续取吗？',
  '成功轮询|零次|一次|两次','原有缓存|2 份|3 份|5 份','缓存|已取|待取',
  '查位图·手机·检查 TIM 里自己 AID 对应的位置是否为一。|请求·手机 → AP·发出 PS-Poll，请求携带关联标识。本例 AP 直接交付一份。|再判断·手机·收到数据后检查 More Data，决定是否继续轮询。',
  '传统单播取件，不含 U-APSD。示例每个成功轮询只返回一份。',
  '检查应答和数据里是否还有后续缓存。信标只是取件线索，真正到手以数据交换结果为准。',
  (i,v)=>deliveryCells([2,3,5][v],i,'本例成功取回 '+i+' 份。'),[['传统单播',c=>wakeTrail(0,c)]]);
concept('addba','ADDBA / DELBA','块确认会话','Block Ack Agreement','baSession',
  '双方先谈好哪条业务用块确认、接收窗口有多大。结束会话后就不能继续沿用原来的约定。','发出请求就能用块确认吗？',
  '回应|拒绝|接受|接受再拆除','请求窗口|8 帧|32 帧|64 帧','提议窗口|曾建立|当前窗口',
  '请求·发送端·ADDBA Request 指明 TID、窗口和起始序号。|回应·接收端·核对对话令牌、状态和同意的参数。|释放·任一端·收到有效 DELBA 后清理相应方向和 TID 的约定。',
  '这里接收方若接受便原样同意请求窗口。无活动会话用横线表示。切到「按方向拆会话」可查看 DELBA 和保留下来的会话。',
  '块确认只适用于已经建立的对应会话。窗口是接收能力约束，不代表本次实际发了多少帧。',
  (i,v)=>{
    const n=[8,32,64][v];
    return [[n,i?'是':'否',i===1?n:'—'],['没有建立会话。','采用同意的窗口。','曾经有效，现在已释放。'][i],
      '请求 '+n+' 帧，只有接受且未拆除才保留窗口。',
      steps(['ADDBA',n+' 帧'],['回应',i?'接受':'拒绝',i?'blue':'orange'],['当前',i===2?'DELBA':i?'生效':'未建立'])];
  },()=>[trailStep('核对请求','发起方','64 帧','按位读取协商参数中的 TID 和窗口。',agreementFrame(4),'parameters'),trailStep('核对答复','接收方','状态 0','同一令牌下查看返回结果。',agreementFrame(5),'status')]);
concept('dot1x','802.1X','基于端口的接入控制','Port-Based Network Access Control','eapRef',
  '企业网络可以逐人验证。接入点负责控制通道，认证服务根据选定的方法判断身份。','已经关联，为什么还不能传业务？',
  '认证进度|只报身份|EAP 成功|EAP 失败','认证往返|1 轮|3 轮|5 轮','已用轮次|EAP 状态|下一步',
  '开始·终端与 AP·已完成本例的开放系统认证和关联，普通业务仍受控。|传递·AP 与认证服务·AP 转交认证消息，具体 EAP 方法决定怎样核实身份。|授权·认证方·认证成功后还要按本例的企业网络流程完成密钥协商。',
  '只画企业无线接入，轮数是观察记录，未固定具体 EAP 方法和后端协议。',
  '关联成功、身份通过和受控端口开放是不同事件。还需检查密钥协商以及授权策略。',
  (i,v)=>[[2*v+1,['进行中','成功','失败'][i],['继续验证','四次握手','不放行'][i]],['姓名还需核实。','本例已经获得后续握手需要的材料。','认证被拒，业务继续受限。'][i],
    '已观察 '+(2*v+1)+' 轮，以最后的 EAP 状态判断下一步。'],[['企业接入报文',c=>accessTrail(2,c)]]);
concept('owe','OWE','机会性无线加密','Opportunistic Wireless Encryption','oweRef',
  '公共热点不要求输入口令，也可以和每台设备分别建立无线加密。热点身份还要另行确认。','没输入密码，这条链路加密了吗？',
  '热点|传统开放|仅 OWE|过渡网络','终端|仅开放|优先 OWE|只用 OWE','支持 OWE|选择|数据保护',
  '看公告·手机·过渡示例中分别存在开放与 OWE 两个 BSS，先检查可选配置。|选入口·手机与 AP·选择 OWE 后，在关联交换中核对组与公钥参数。|建链·双方·若协商成功，再经过四次握手建立成对数据保护。',
  '假定候选均可见且兼容参数协商成功。仅比较无线链路，不判断网站或热点身份。',
  '双方支持才能选用 OWE。获得链路加密仍无法单凭 OWE 判断提供热点的是谁。',
  (i,v)=>{
    const c=i&&v?'OWE':i!==1&&v!==2?'开放':'无交集';
    return [[v?'是':'否',c,c==='OWE'?'加密':c==='开放'?'明文':'未连接'],
      ['本热点只提供开放入口。','只接受具备 OWE 的终端。','两个入口中优先选择双方都支持的加密入口。'][i],
      '终端策略 '+['仅开放','优先加密','只用加密'][v]+'。求双方可用方式的交集。',
      steps(['可选',['开放','OWE','两种'][i]],['选择',c,'blue'],['身份','未核验','idle'])];
  },[['公共热点报文',c=>accessTrail(3,c)]]);
concept('fourway','四次握手','成对密钥确认','Four-Way Handshake','eapRef mac',
  '双方已有共同的密钥基础后，还要用四条消息确认这次连接所需的保护已经准备好。','路由器没收到最后一条会怎样？',
  '首次交换|缺 M2|四条齐全|缺 M4','每条预算|1 ms|2 ms|4 ms','已观察|用时 ms|AP 视角',
  '发起·AP → 手机·第一条提供本轮随机数，手机在第二条回送自己的随机数和确认信息。|确认·双方·AP 验证后用第三条下发受保护的必要信息，手机用第四条回应。|核对·AP·缺少预期响应时 AP 可能重试，不能从一次监听缺帧判断根因。',
  '按两端确认的收件记录计数，仅计已收到的消息，省略等待、超时和重试。',
  '两个方向的确认记录都很重要。看到四条消息的外形也不能证明实际验证和业务交付成功。',
  (i,v)=>{
    const n=[1,4,3][i],t=1<<v;
    return [[n,n*t,['等 M2','完成','等 M4'][i]],['第一条之后未获回应。','本例四条均已验证。','AP 仍在等最后一条确认。'][i],
      n+' 条 × '+t+' ms，仅计成功收件。',strip(['AP 发','手机发'].map((s,j)=>[s,lineCells(4,k=>k%2===j?'M'+(k+1):'·',k=>k%2!==j?'idle':k<n?'green':k===n?'orange':'idle')]))];
  },()=>accessTrail(0).steps.slice(3,7));
conceptLessons.fourway.introScene=function(i){
  const m=this.run(i,this.setting),count=m.stats[0][1];
  const messages=[
    ['M1','AP → 手机','手机拿到 AP 的随机数'],
    ['M2','手机 → AP','AP 收到手机的随机数并核对完整性'],
    ['M3','AP → 手机','手机核对 AP 的消息和受保护的密钥资料'],
    ['M4','手机 → AP','AP 收到最后确认']
  ];
  const rows=messages.map(([label,direction,action],j)=>[label,[[direction,j>=count?'silent':'signal'],
    [j<count?action:j===count?'AP 尚未收到':'还未进行',j<count?'pass':j===count?'lost':'silent']]]);
  return scene('从双方都有密钥基础开始','本例按双方的收件记录判断',
    scenarioTable(null,'四次握手的方向与完成情况',['消息','方向','这一步确认了什么'],rows,'slot-map handshake-map'),m.result,
    ['手机收到第一条，但 AP 还没收到第二条，不能继续核对。仅凭缺帧不能判定密码错误。','双方都已核对本轮消息，AP 收到 M4。密钥确认完成，能否访问互联网还要另看。','手机已经收到第三条，AP 却还没收到最终确认，可能再次发送第三条。'][i]);
};
concept('gcr','GCR','组播重试','Groupcast with Retries','multicast',
  '同一份消息发给一群设备后，可以再送一次，或者先收集组内反馈，再补发缺失的数据。','多发一次，大家一定都收到了吗？',
  '策略|普通组播|固定再发|按反馈补','首轮漏收|0 台|1 台|3 台','首轮漏收|发送次数|最终收到',
  '发一份·AP → 组·本例四个成员，使用同一个组地址接收同一份数据。|查反馈·AP·固定重发不查询结果，块确认策略收集成员接收状态。|再发送·AP → 组·本例最多补一次，成员根据序号消除重复。',
  '四台均支持所选策略。首轮漏收三台时其中一台持续受扰，未计反馈耗时。',
  '收到多少与实际干扰相关。补发能给缺失的成员另一次机会，不能保证每台都成功。',
  (i,v)=>{
    const miss=[0,1,3][v],again=i===1||i===2&&miss>0,ok=again?4-Number(miss===3):4-miss;
    return [[miss,1+Number(again),ok+' 台'],['本轮不补。','无论是否丢失都再发。','收到缺失反馈才补。'][i],
      '总计四台，首轮漏 '+miss+' 台，最后仍缺 '+(4-ok)+' 台。',strip([['首轮',airtimeSlots(4-miss,'收',4)],['最终',lineCells(4,k=>k<ok?'收':'缺',k=>k<ok?'green':'orange')],['补发',[[['不补','固定一次',again?'按需一次':'无需'][i],'blue']]]])];
  });
concept('ranging','802.11az','下一代测距','Next Generation Positioning','azRef',
  '多个终端要测距离时，接入点可以协调训练信号的发送时机，让更多终端参与同一轮测量。','安排更多人一轮测，能省几轮？',
  '每轮可测|1 台|2 台|4 台','参与设备|3 台|6 台|8 台','人数|每轮上限|至少轮数',
  '安排·协调端·先确认双方测距能力和参数，再安排测距机会。|发训练·各终端·触发式 HE 测距 NDP 具有供测量使用的训练字段。|取结果·测量端·根据测量记录估计传播时间，仍需要几何信息才能定位。',
  '按整轮计数，每个用户测一次，忽略丢失和反馈开销，容量为自设示例。',
  '调度能力决定多少设备能在有限时间内完成测量。轮次减少不代表每个距离读数更加准确。',
  (i,v)=>{
    const n=[3,6,8][v],m=1<<i;
    return [[n,m,Math.ceil(n/m)],'一轮最多容纳 '+m+' 台。',n+' ÷ '+m+' 向上取整为 '+Math.ceil(n/m)+' 轮。',
      strip([['终端',Array.from('ABCDEFGH'.slice(0,n))],['轮次',lineCells(n,j=>1+Math.floor(j/m),j=>Math.floor(j/m)%2?'blue':'green')]])];
  });
concept('wur','802.11ba','唤醒无线电','Wake-Up Radio','wakeRadio',
  '主无线电休眠时，低功耗接收部件可以守听唤醒消息。只有被叫到才启动主无线电。','收到唤醒信号时就能直接收文件吗？',
  '唤醒消息|发给别人|地址匹配|没有听到','启动预算|2 ms|5 ms|10 ms','启动预算|匹配|主无线电',
  '守听·低功耗接收机·先协商唤醒方式，在约定条件下由低功耗接收机守听。|辨认·接收端·核对唤醒目标。本例只处理指定给自己的单播唤醒。|启动·主无线电·主无线电准备好后再按常规链路收发业务。',
  '假设此前已关联，启动耗时为教学预算。切到「核对唤醒时刻」可比较本机 WUR ID、收到的目标和数据到达时间。',
  '唤醒消息的作用是叫醒主无线电。主无线电仍要完成准备并取得后续传输机会。',
  (i,v)=>{
    const t=[2,5,10][v];
    return [[t+' ms',['否','是','未知'][i],i===1?'就绪':'睡眠'],['别人的消息不触发。','启动后才能接收业务。','未听到消息，继续睡眠。'][i],
      '预算 '+t+' ms。'+(i===1?'本例经过启动等待后就绪。':'未发生启动。'),steps(['守听',['他人','本机','未收到'][i]],['启动',i===1?t+' ms':'无','blue'],['主机',i===1?'醒':'睡'])];
  });
