// A story links decisions across individual lessons. Each step names the
// actor, the visible event and the next consequence. No shared lab state.
const storyDefs=[
  {id:'connect',title:'手机如何连接 Wi-Fi？',tag:'从发现到传数据',icon:'bss',
    intro:'看到网名之后还要做什么？试着输错口令，对比两种网络各停在哪一步。',
    subjects:'tsf bss rsn wpa2 wpa3 pmf fourway mbssid',controls:[['个人网络','WPA2','WPA3'],['口令','一致','不一致']],model:connectionStory,
    note:'以 5 GHz 首次接入为例，双方能力匹配，不使用缓存。终点是无线链路可传受保护的数据，未判断能否访问互联网。'},
  {id:'find6',title:'手机如何发现 6 GHz 网络？',tag:'从邻居线索到完整信息',icon:'rnr',
    intro:'找网络有两段等待。先找到对的信道，再等一份说清接入条件的消息。分别改变这两段，看看省在哪里。',
    subjects:'band6 psc rnr fd upr tsf rsn bss',controls:[['找信道','有 RNR','只扫 PSC'],['目标广播','仅信标','FD + 信标','UPR + 信标']],initial:[0,1],model:discoveryStory,
    note:'目标在 CH 37。只扫 PSC 时假设前两条各听 100 TU。为分开观察两段时间，抵达目标均设为其周期内第 37 TU。忽略换台和报文自身时长。'},
  {id:'send',title:'一份数据是怎么发送出去的？',tag:'从排队到确认',icon:'retry',
    intro:'手机发出一份照片数据。接收端有没有拿到，和手机有没有听到回话，是两个不同的问题。',
    subjects:'qosmap cca csma rts fcs retry',controls:[['第一次交换','都收到','数据损坏','确认丢失'],['发送前','直接竞争','加 RTS / CTS']],model:deliveryStory,
    note:'普通单播、序号 37，先等信道空闲。最多重试一次，假设第二次成功。可选预约本例总能完成。图中格子表示事件顺序，不按耗时缩放。'},
  {id:'upload',title:'多台手机如何同时上传数据？',tag:'从排队量到多用户确认',icon:'ofdma',
    intro:'甲、乙、丙都想上传。路由器先弄清谁有多少数据，再分配频率，最后逐台确认。试着让其中一台漏听通知。',
    subjects:'csma bsr ofdma trigger ulpower fcs blockack uora',controls:[['乙的情况','正常','漏听触发','校验失败'],['甲待发','600 B','1200 B','1800 B'],['乙 / 丙待发（B）','75 / 75','300 / 300','600 / 150'],['每格容量','150 B','300 B','600 B']],initial:[0,1,1,1],model:uploadStory,
    note:'三台均已报告。只模拟首轮乙异常，此后均成功。每轮固定按 2∶1∶1 分频，不转让空格。100 μs 可送满一格。轮流每人用全带，另付 30 μs。并行每轮付 60 μs，按最慢的计划时长对齐。示例容量不代表实际 RU 规格。'},
  {id:'speed',title:'连接速率 1201 Mbps，实际为什么跑不到？',tag:'从标称速率到有效载荷',icon:'throughput',
    intro:'八份数据（A 到 H）走同一条无线链路。试试一起发、逐份发、出错后补发，找出本轮最花时间的环节。',
    subjects:'phy macaddr csma mcs nss gi amsdu ampdu blockack retry throughput',controls:[['发送方式','逐份发','A-MSDU','A-MPDU'],['首次损坏','无','仅 C','C 和 G']],initial:[2,0],model:speedStory,
    note:'Wi-Fi 6，80 MHz、MCS 11、双流、GI 0.8 μs。八份 512 B 的 MSDU，使用 UDP。复用吞吐量页的固定开销，每次接入 100 μs，假设一次补发成功。'}
];
const storyStep=(title,from,to,event,why,topic,fail=false)=>({title,from,to,event,why,topic,fail});
function storyMatrix(head,rows,active){
  return '<table class="story-matrix"><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(([name,...items],j)=>'<tr aria-current="'+(active===j)+'"><th scope="row">'+name+'</th>'+
      items.map(([x,tone=''])=>'<td class="'+tone+'">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function connectionStory(sae,bad){
  const auth=sae?'SAE':'开放系统认证',method=sae?'wpa3':'wpa2';
  const list=[
    storyStep('发现','路由器','手机','Beacon 或 Probe Response','被动等信标，或主动询问后收响应。先用网名找候选，再用 BSSID 认准具体接入点。','tsf'),
    storyStep('比条件','手机','本地核对',sae?'SAE + PMF':'PSK + CCMP','手机读公告里的安全清单（RSN）。'+(sae?'这台路由器要求用 SAE 验证口令，还要保护关键管理消息（PMF）。':'这台路由器使用共享密钥和 CCMP 数据保护。')+'本例手机都支持。','rsn'),
    storyStep('认证','手机','路由器',auth,sae?(bad?'双方无法确认一致的口令，停在关联之前。':'双方完成 SAE 交换，随后才能申请关联。'):'此处的开放系统认证还没验证个人口令。即使口令输错，也可能通过这一步。',method,!!(sae&&bad))
  ];
  if(!sae||!bad)list.push(
    storyStep('关联','双方','交换请求与响应','Association','手机带上选定的能力和安全参数。AP 接受并分配关联标识，数据保护还没有就绪。','bss'),
    storyStep('握手','双方','确认密钥',bad?'四次握手失败':'四次握手完成',bad?'两端凭据不一致，不能完成握手。已经关联也不能正常传受保护的数据。':'双方通过四次握手确认并安装本次连接所需的密钥。'+(sae?'前面完成的 SAE 不能替代这一步。':''),'fourway',!!bad));
  if(!bad)list.push(storyStep('放行','手机','路由器','受保护的数据','现在可以在这条无线链路上传数据。后面还可能需要获取网络地址。',method));
  const ok=['通过','ok'],skip=['未到','skip'],stop=['停止','bad'];
  return {list,figure:storyMatrix(['个人网络','认证','关联','握手','数据'],[
    ['WPA2',['开放','ok'],ok,bad?stop:ok,bad?skip:['可传','ok']],
    ['WPA3',bad?stop:['SAE','ok'],bad?skip:ok,bad?skip:ok,bad?skip:['可传','ok']]],sae),
    caption:'同一部手机，两种网络都按上方口令条件判断。',result:bad?(sae?'停在 SAE 认证，尚未关联。':'已关联，停在四次握手。'):'认证、关联和握手都通过，链路可以传数据。'};
}
function discoveryStory(scan,mode){
  const {arrival,next,ready}=discoverySchedule('fd',{mode});
  const search=scan?200:0,elapsed=search+ready-arrival,first=['Beacon','FILS Discovery','UPR'][mode];
  const list=[storyStep('找线索','低频段 AP','手机',scan?'未见 RNR':'RNR 指向 CH 37',scan?'没有目标提示，按优先扫描信道的次序逐条听。':'从邻居报告取出目标地址和信道号。这里只知道去哪听，还没有确认目标。','rnr'),
    storyStep('选信道','手机','6 GHz',scan?'5 → 21 → 37':'直接去 37',scan?'前两个信道各花 100 TU。这里只扫 PSC，如果目标不在清单中就可能漏掉。':'跳过 5 号和 21 号。37 号恰好也是 PSC，省下的是逐个查找的时间。','psc'),
    storyStep('听广播','6 GHz AP','手机','第 '+next+' TU · '+first,['等到第 100 TU，完整信标到达。','第 40 TU 收到短提示。核对 Short SSID 和 BSSID 后，本例仍缺完整的接入条件。','第 40 TU 收到完整的主动广播探测响应，可从中读到本例需要的接入条件。'][mode],['tsf','fd','upr'][mode])];
  if(mode===1)list.push(storyStep('补信息','6 GHz AP','手机','再等 60 TU','到第 100 TU 读完整信标，补上安全套件、能力与工作参数。','tsf'));
  list.push(storyStep('核对','手机','本地核对','信息齐全','检查完整网名、地址和 RSN 条件。满足条件才能开始认证和关联，计时到此为止。','rsn'));
  const rows=['仅信标','FD','UPR'].map((name,j)=>{
    const d=discoverySchedule('fd',{mode:j});
    return [name,[[search,'extra'],[d.next-arrival,'gain'],[d.ready-d.next,'cost']],search+d.ready-arrival+' TU'];
  });
  const flow=i=>flowLanes('先找信道，再等广播',i,[
    ['低频段',[[scan?'没看到 RNR':'RNR 指向 37',0]]],
    ['信道号',[[scan?'5':'跳过 5',1,scan?'':'muted'],[scan?'21':'跳过 21',1,scan?'':'muted'],['37',1]]],
    ['时刻 TU',[[arrival+' 开听',2],[next+' '+['信标','FD','UPR'][mode],2,'info'],...(mode===1?[[ready+' 信标',3]]:[])]],
    ['接入条件',[[mode===1?'补齐后核对':'直接核对',list.length-1]]]
  ],'37 号是信道，'+arrival+' TU 是到达时刻。两者的数字只是碰巧相同。');
  return {list,flow,figure:measuredRows(rows,263,mode),caption:'蓝色找信道，绿色等第一帧，橙色等补充信标。FD 先给线索，UPR 在本例中一次给齐。1 TU = 1.024 ms。',
    result:'找信道 '+search+' TU + 等齐信息 '+(ready-arrival)+' TU = '+elapsed+' TU（'+concise(elapsed*1.024,3)+' ms）。'};
}
function deliveryStory(loss,protect){
  const list=[
    storyStep('进队','应用','手机','普通数据队列','这份数据按普通业务进入发送队列。队列准备好了，还要检查信道。','qosmap'),
    storyStep('听信道','手机','本地核对','侦听空闲，预约结束','先核对能不能听到其他发送，再看已有的 NAV 预约是否结束。两项都空闲才能继续竞争。','cca'),
    storyStep('倒数','手机','信道','2 → 1 → 暂停 → 0','等待规定的空闲间隔，抽到两个退避时隙。倒到 1 时别人先发，暂停倒数。信道重新满足空闲间隔后，再倒完剩下的一格。','csma')];
  if(protect)list.push(storyStep('预约','手机','路由器','RTS → CTS','手机先发短请求，路由器回复允许。能听懂预约的邻居按时长退让，仍要检查随后到来的数据。','rts'));
  list.push(storyStep('发数据','手机','路由器','序号 37',loss===1?'数据在路上损坏，路由器算出的校验值不一致，丢弃该帧。':'路由器检查通过，首次收到这份数据，向上交付一次。','fcs',loss===1),
    storyStep('等确认','路由器','手机',['ACK 到达','没有 ACK','ACK 丢失'][loss],['收到确认，发送方可以结束本次交换。','坏帧没有被确认。手机只知道等到了超时。','路由器已经交付并发出确认，手机没听到，同样只看到超时。'][loss],'retry',!!loss));
  if(loss)list.push(storyStep('再发','手机','路由器','仍用序号 37','重新竞争'+(protect?'并完成预约':'')+'后重试。'+(loss===2?'路由器认出重复帧，不再交付，仍回复 ACK。':'这次校验通过，路由器首次交付并回复 ACK。')+'本次确认到达。','retry'));
  const rows=['正常','坏帧','丢确认'].map((x,k)=>[x,...(protect?[[ '预约','blue']]:[]),k===1?['坏','bad']:['收','ok'],k?[k===1?'没回':'丢失','bad']:['收到','ok'],k?['再发','blue']:['—','skip'],['1 份','ok']]);
  const base=protect?4:3;
  const flow=i=>flowLanes('从排队到确认 · 按事件排列',i,[
    ['准备',[['进队',0],['听空闲',1]]],
    ['退避',[['2',2],['1',2],['忙',2,'warn'],['暂停',2,'warn'],['0',2]]],
    ...(protect?[['预约',[['RTS →',3,'info'],['← CTS',3,'info']]]]:[]),
    ['首发',[[loss===1?'37 损坏':'37 收到',base,loss===1?'warn':''],[['ACK 到达','没回 ACK','ACK 丢失'][loss],base+1,loss?'warn':'info']]],
    ...(loss?[['重试',[['再争用',base+2],...(protect?[['预约',base+2]]:[]),['37',base+2],[loss===2?'去重':'交付',base+2],['ACK',base+2]]]]:[])
  ],protect?'退避到 0 后先交换 RTS 和 CTS，再发数据。':'忙时停在 1，重新等够空闲时间后才倒到 0。');
  return {list,flow,figure:storyMatrix(['首次',...(protect?['保护']:[]),'数据','确认','重试','交付'],rows,loss),
    caption:'坏帧没有回复。确认丢失时，路由器已交付并回复，手机却没听到。',result:'手机发送 '+(loss?2:1)+' 次，路由器交付 1 次。'+(loss===2?'第二份被识别为重复。':'')};
}
function uploadStory(issue,load,other=1,capacity=1){
  const round=uploadRound(issue,load,other,capacity);
  const {bytes,b,c,grant,ok,third,size}=round;
  const list=[
    storyStep('争用','路由器','信道','取得发送机会','AP 先竞争信道。赢得机会后，才安排接下来的上行交换。','csma'),
    storyStep('询问','路由器','三台手机','BSRP Trigger','AP 先问大家各有多少数据。这里分配的是回复排队情况的机会。','bsr'),
    storyStep('上报','三台手机','路由器',[bytes,b,c].join(' / ')+' B','甲、乙、丙分别返回队列信息。报告只表示需求，不代表这些数据已经传完。','bsr'),
    storyStep('分资源','路由器','调度器','甲两格，乙丙各一格','上限分别为 '+2*size+'、'+size+'、'+size+' B。超出的部分留到下一轮。','ofdma'),
    storyStep('发通知','路由器',issue===1?'乙漏听':'三台手机','Basic Trigger',issue===1?'乙没有听到这一次数据发送通知，虽然先前报了需求，也不能自行发。':'通知每台手机使用哪些资源、发多久、希望信号到达时多强。','trigger',issue===1),
    storyStep('调功率','获准的手机','本地估算','目标 −60 dBm','例如甲估计路上损耗 75 dB，要发 15 dBm 才能达到目标。其他手机各自估算。','ulpower'),
    storyStep('并行发',['甲乙丙','甲和丙','甲乙丙'][issue],'路由器',issue===2?'乙的数据损坏':'同一时段，不同频率',['三台同时上传，路由器逐份检查。','乙的资源空着，甲不能临时拿走。','三台都发了。路由器收好甲和丙，只有乙没通过校验。'][issue],issue===2?'fcs':'ofdma',issue===2),
    storyStep('确认','路由器','手机','Multi-STA Block ACK','逐台核对确认。甲、乙、丙分别还剩 '+[bytes-grant,b-ok,c-third].join('、')+' B。','blockack')];
  return {list,...round};
}
function speedStory(mode,damage){
  const state={...trafficDefault,speed:2,mode,loss:[0,4,68][damage],tcp:0};
  const models=[0,1,2].map(mode=>throughputModel({...state,mode})),m=models[mode],num=x=>concise(x,1);
  const time=id=>m.rows.find(r=>r.id===id).moreTime;
  const access=time('access'),fixed=time('preamble')+time('response'),data=m.time-access-fixed-m.errorTime;
  const costs=[['传数据',data,'gain'],['等信道',access,'extra'],['前导与应答',fixed,'fixed'],['补发增量',m.errorTime,'cost']];
  const budget='<div class="story-cost" aria-hidden="true">'+costs.map(([,n,c])=>'<i class="'+c+'" style="width:'+100*n/m.time+'%"></i>').join('')+'</div>'+
    '<div class="story-legend">'+costs.map(([name,n,c])=>'<span><i class="'+c+'"></i>'+name+' '+num(n)+' μs</span>').join('')+'</div>';
  const list=[
    storyStep('定速率','发送端','无线链路',num(m.phy.mbps)+' Mbps','80 MHz、两条空间流、MCS 11 和 0.8 μs 保护间隔共同决定标称速率。只有传数据的那段时间能用上这个速率。','phy'),
    storyStep('打包','发送端','MAC 层',m.batches+' 组',['八份分别发送，各自承担一次固定开销。','八份先装进同一个 MPDU，共用一次帧校验。','把多个 MPDU 放进一次聚合传输，仍可分别校验。'][mode],['macaddr','amsdu','ampdu'][mode]),
    storyStep('等信道','发送端','信道','首发接入 '+num(time('access'))+' μs','每次接入按 100 μs 计算。首发另有 '+num(time('preamble'))+' μs 前导，传数据时的高 PHY 速率省不掉这段时间。','csma'),
    storyStep('收确认','接收端','发送端',mode===2?'块确认':damage?'等待超时':'普通确认',
      (mode===2?'块确认标出收到的各份数据，发送端知道哪几份要补。':damage?'这一帧损坏，没有收到普通确认。发送端超时后要重发整帧。':'每一帧都收到普通确认。')+'无差错时首轮应答与间隔共 '+num(time('response'))+' μs。',mode===2?'blockack':'retry',!!damage&&mode!==2),
    storyStep('补发','发送端','接收端',damage?m.actual.resent+' B 补发成功':'无需补发',damage?
      (mode===1?'八份共用一个校验，整包重发。':'只重发损坏的 '+(damage===1?'C。':'C 和 G。'))+'出错与补发多花 '+num(m.errorTime)+' μs，最终交付的内容没有增加。':'八份都在首轮送达。试试把 C 损坏，比较每种打包方式需要补多少。','retry'),
    storyStep('算到手','接收端','应用',num(m.app)+' Mbps','每份 512 B 减去 36 B 协议头，八份共 '+m.bits/8+' B。用 '+m.bits+' bit 除以总耗时 '+num(m.time)+' μs 得到应用速率。','throughput')];
  const ladder=ticks([['阶段',['标称','含接入','含确认','含补发','应用']],['Mbps',[num(m.phy.mbps),...['access','response','retry'].map(key=>num(m.rows.find(r=>r.id===key).rate)),num(m.app)]]]);
  return {list,figure:measuredRows(models.map((x,j)=>[['逐份发','A-MSDU','A-MPDU'][j],[[x.app,'gain']],num(x.app)+' Mbps']),m.phy.mbps,mode)+budget+ladder,
    caption:'上图用 '+num(m.phy.mbps)+' Mbps 作满格。彩条拆开耗时，下表逐步加入开销，最后扣除上层协议头。',result:'本轮用 '+num(m.time)+' μs，应用到手 '+num(m.app)+' Mbps，占标称速率 '+num(m.app/m.phy.mbps*100)+'%。',
    link:aggregationHash('throughput',state)};
}
// Research notes stay out of courseOrder and the lesson count.
const storyDrafts=[
  ['NPCA','非主信道接入','主信道正忙，旁边却空着','如果满足切换和竞争条件，设备能否先在另一段争取发送机会？空闲也要先竞争。','cca','Non-Primary Channel Access'],
  ['DSO','动态子带操作','路由器能用的频带比手机宽','把只能同时听一小段的手机调到另一段，腾出原来的位置给别人。手机一次能用的宽度没变。','ofdma','Dynamic Subband Operation'],
  ['Co-BF','协调波束成形','两台路由器同时发，互相打扰','相邻路由器交换信息，各自调整天线，让信号朝自己的用户发，少打扰对方的用户。','beam','Coordinated Beamforming']
];
function storySearch(){
  const entry=(group,name,text,id,keys,exact)=>[group,name,text,'href="#stories'+id+'" data-dismiss',keys,exact];
  return [entry('专题','技术专题','看多项技术如何配合','','流程',['技术专题']),
    ...storyDefs.map(d=>entry('技术专题',d.title,d.tag,'/'+d.id,d.intro+' '+pathsForStory(d.id).map(id=>scenarios[id].name).join(' ')+' '+d.controls.flat().join(' ')+' '+d.subjects.split(' ').map(x=>features[x][0]).join(' '),[d.title])),
    ...storyDrafts.map(([key,name,text],i)=>entry('Wi-Fi 8 草案储备',key+' · '+name,text,'/research/'+i,'802.11bn Wi-Fi 8 '+storyDrafts[i][5],[key,name]))];
}
function storyHub(){
  let number=0;
  const groups=journeyGroups.map(([name,keys],j)=>{
    const cards=keys.split(' ').map(key=>{
      const d=storyDefs.find(item=>item.id===key);
      return `<a href="#stories/${d.id}"><span>${icon(d.icon,27)}</span><div><small>${pad(++number)}　${d.tag}</small><h2>${d.title}</h2><p>${d.intro}</p></div>${icon('right',18)}</a>`;
    }).join('');
    return `<section class="journey-group" id="journey-${j}"><h2>${name}</h2><div class="story-cards">${cards}</div></section>`;
  }).join('');
  return `<header><h1>技术专题</h1><p>选一个问题，换个条件，逐步看多项技术怎样配合。</p></header>
    <div class="story-topics">${journeyGroups.map(([name],i)=>'<button data-jump="'+i+'">'+name+'</button>').join('')}<button data-jump="drafts">Wi-Fi 8 储备</button></div>
    ${groups}
    <section id="journey-drafts" class="story-drafts"><h2>Wi-Fi 8 草案储备</h2>
      <p>以下三项仍在标准化中，仅介绍研究方向，暂不计入技术图谱。具体条件与流程以正式标准为准。</p>
      <div>${storyDrafts.map(([key,name,text],i)=>`<a href="#stories/research/${i}"><b>${key} · ${name}</b><p>${text}</p></a>`).join('')}</div>
    </section>`;
}
function storyResearch(i){
  const [key,name,text,desc,id,en]=storyDrafts[i];
  return `<div class="story-back"><a href="#stories">${icon('left',15)}技术专题</a>Wi-Fi 8 · 草案储备</div>
    <h1>${key} · ${name}</h1><p>${en}</p>
    <section class="story-box"><h2>${text}</h2><p>${desc}</p>
    <a class="story-more" href="#features/${id}">先了解 ${features[id][0]}${icon('right',14)}</a>
    <p>IEEE P802.11bn 仍在制定中。这里只记录设计思路，功能名称、限制和流程可能调整。</p>
    <div class="story-topics"><a href="https://www.ieee802.org/11/Reports/tgbn_update.htm" target="_blank" rel="noopener">IEEE 工作组进展 ↗</a>
    <a href="https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/qualcomm-wi-fi-8-under-the-hood-Part-2-white-paper.pdf" target="_blank" rel="noopener">Wi-Fi 8 技术白皮书 ↗</a></div></section>
    <div class="story-links">${storyDrafts.map(([k,n],j)=>j===i?'':'<a href="#stories/research/'+j+'">'+k+' · '+n+icon('right',14)+'</a>').join('')}</div>`;
}
function storyState(hash){
  const [,id,params]=hash.split('/');
  if(id==='research'&&/^[012]$/.test(params))return {draft:Number(params),hash:'#stories/research/'+params};
  const def=storyDefs.find(d=>d.id===id);
  if(!def)return {};
  const parts=/^\d-\d-\d(?:-\d-\d)?$/.test(params)?params.split('-').map(Number):[];
  const numbers=parts.length===def.controls.length+1||parts.length===3?parts:[];
  const choice=def.controls.map((group,i)=>{
    const n=numbers[i<2?i:i+1];
    return n<group.length-1?n:def.initial?.[i]??0;
  });
  const model=def.model(...choice),index=numbers[2]<model.list.length?numbers[2]:0;
  return {def,model,choice,index,hash:storyHash(def,choice,index)};
}
function storyHash(def,choice,index){return '#stories/'+def.id+'/'+[...choice.slice(0,2),index,...choice.slice(2)].join('-')}
function storyReturn(origin){
  const {hash}=storyState(origin);
  return '<a href="'+(hash||'#stories')+'">'+icon('left',13)+' 返回专题</a>';
}
function storyActor(name){
  const symbol=/手机|甲|乙|丙/.test(name)?'phone':/路由器|AP/.test(name)?'router':/信道|GHz|链路/.test(name)?'waves':
    /双方|交换/.test(name)?'layers':/应用/.test(name)?'grid':'chip';
  return '<b>'+icon(symbol,24)+name+'</b>';
}
// Lane cells carry the step that explains them. Positions stay fixed even
// when a failure leaves part of the allocated resource unused.
function flowLanes(title,index,rows,note='',focusRow=null){
  const lanes=rows.map(([label,cells],row)=>'<div class="flow-lane"><b>'+label+'</b>'+
    cells.map(([name,step,tone='',weight=1])=>{
      const selected=(focusRow===null||row===focusRow)&&(Array.isArray(step)?step.includes(index):index===step);
      return '<span class="'+tone+'" style="flex-grow:'+weight+'"'+(selected?' aria-current="step"':'')+'>'+name+'</span>';
    }).join('')+'</div>').join('');
  return '<h3>'+title+'</h3>'+lanes+(note?'<small>'+note+'</small>':'');
}
function flowBars(title,index,max,rows,deadline){
  const bars=rows.map(([name,parts,value])=>'<div class="flow-bar"><b>'+name+'</b><div>'+
    parts.map(([size,step,tone])=>'<i class="'+tone+'" style="width:'+100*size/max+'%"'+
      (index===step&&size?' aria-current="step"':'')+'></i>').join('')+
    (deadline?'<em style="left:'+100*deadline/max+'%"></em>':'')+'</div><span>'+value+'</span></div>').join('');
  return '<h3>'+title+'</h3>'+bars;
}
function storyBody({def,model,choice,index}){
  const {list,figure,result,caption,link}=model,step=list[index];
  const last=index===list.length-1;
  return `<div class="story-settings" id="journey-controls">${def.controls.map(([label,...options],i)=>`<div role="group" aria-label="${label}"><b>${label}</b>
    ${options.map((value,j)=>`<button data-story="pick-${i}-${j}" aria-pressed="${choice[i]===j}">${value}</button>`).join('')}</div>`).join('')}</div>
    <button data-jump="result" class="story-result-jump">查看整轮对照 ↓</button>
    <div class="story-grid${model.flow?' guided':''}">
      <section class="story-box">
        <div class="story-steps" role="group" aria-label="流程步骤">${list.map((s,j)=>`<button data-story="go-${j}" aria-pressed="${index===j}"><small>${pad(j+1)}</small>${s.title}</button>`).join('')}</div>
        <div class="story-actions"><button data-story="prev" ${index?'':'disabled'}>${icon('left',15)}上一步</button><b>${pad(index+1)} / ${pad(list.length)}</b><button data-story="next">${last?'从头看':'下一步'}${icon('right',15)}</button></div>
        <div class="story-event" aria-live="polite" aria-atomic="true">
          <div class="story-signal${step.fail?' failed':''}">${storyActor(step.from)}<span>${step.event}</span>${storyActor(step.to)}</div>
          <p>${step.why}</p>
          <a href="#features/${step.topic}" class="story-more">${def.id==='encode'&&step.topic==='qam64'?'对照更密的星座':'单项原理'} · ${features[step.topic][0]} ${icon('right',14)}</a>
        </div>
      </section>
      <section class="story-box story-results">
        ${model.flow?`<div class="flow-map" data-flow="${def.id}"><div class="flow-step">步骤 ${pad(index+1)}　${step.title}</div>${model.flow(index)}</div>`:''}
        <div class="flow-end" id="journey-result"><h2>整轮对照</h2><div class="flow-figure">${def.id==='connect'?connectSequence(list,index):''}${figure}</div><div class="flow-summary">${model.finish||''}<p>${caption}</p>
          <div class="story-total" aria-live="polite">${result}</div>
          ${link?`<a class="story-more" href="${link}">带着这组条件看耗时明细 ${icon('right',14)}</a>`:''}<button data-jump="controls" class="story-result-jump">↑ 返回条件和步骤</button></div>
        </div>
      </section>
    </div>
    ${['encode','receive'].includes(def.id)?'<div class="story-links"><a href="#stories/'+(def.id==='encode'?'receive':'encode')+'/'+choice[0]+'-0-0">用相同输入看'+(def.id==='encode'?'接收还原':'发送编码')+' →</a></div>':''}`;
}
function storyTopics(def,model){
  // The branch can skip actions or use a different mechanism. Keep reference
  // material accessible without claiming it participated in this exchange.
  const active=[...new Set(model.list.map(s=>s.topic))].filter(id=>!(def.id==='encode'&&id==='qam64'));
  const other=def.subjects.split(' ').filter(id=>!active.includes(id));
  const links=ids=>ids.map(id=>'<a href="#features/'+id+'">'+features[id][0]+'</a>').join('');
  return '<div class="story-topics"><b>本轮步骤</b>'+links(active)+'</div>'+
    (other.length?'<details class="route-extra"><summary>其他分支与延伸阅读</summary><div class="story-topics">'+links(other)+'</div></details>':'');
}
function pathSource(hash){
  const key=hash?.split('/')[1];
  if(!hash?.startsWith('#paths/')||!Object.hasOwn(scenarios,key))return '';
  return scenarioHash(key,scenarioChoice(key,hash));
}
function studySource(hash){
  return starterStep(hash||'')?catalogHash(readCatalog(hash)):pathSource(hash);
}
let pendingScenario;
document.addEventListener('click',e=>{
  const a=e.target.closest('.primary-story,.crumbs a[href^="#stories/"]');
  if(a&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)
    pendingScenario={hash:a.hash,source:studySource(location.hash)||studySource(history.state?.guide?.sourcePath)||studySource(history.state?.guide?.origin)};
});
function storyBreadcrumb(def){
  const source=studySource(pendingScenario?.hash===location.hash?pendingScenario.source:history.state?.sourcePath);
  pendingScenario=null;
  if(!source)return def.tag;
  const step=starterStep(source);
  if(step){
    const stage=starterStages[step-1];
    if(!stage.stories.includes(def.id))return def.tag;
    history.replaceState({...history.state,sourcePath:source},'');
    const next=starterStages[step];
    return `<a href="${source}">${icon('left',15)} 返回入门 ${pad(step)} · ${stage.title}</a>`+
      (next?`<a href="${catalogHash({...readCatalog(source),step:step+1})}">下一阶段 · ${next.title} ${icon('right',15)}</a>`:'');
  }
  const key=source.split('/')[1];
  if(!pathStories(key).includes(def.id))return def.tag;
  history.replaceState({...history.state,sourcePath:source},'');
  return '<a href="'+source+'">'+icon('left',15)+' 返回'+scenarios[key].name+'</a>';
}
function storiesPage(){
  const state=storyState(location.hash),{def,draft}=state;
  const content=def?`<div class="story-back"><a href="#stories">${icon('left',15)}技术专题</a>${storyBreadcrumb(def)}</div>
    <h1>${def.title}</h1><p>${def.intro}</p><div class="story-stage">${storyBody(state)}</div>
    <p class="story-note">本例假设　${def.note}</p>
    <div class="story-subjects">${storyTopics(def,state.model)}</div>
    ${relatedPaths(b=>branchStories(b).some(key=>key.split('/')[0]===def.id))}`
    :draft!=null?storyResearch(draft):storyHub();
  app.innerHTML='<article class="wrap story-page">'+content+'</article>';
  if(def||draft!=null)document.title=(def?.title||storyDrafts[draft][0])+' · 技术专题 · Wi-Fi 演进图鉴';
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-story]');
  if(!button)return;
  const {def,choice,index,model}=storyState(location.hash);
  if(!def)return;
  const [action,i,j]=button.dataset.story.split('-');
  let next=index;
  if(action==='pick'){
    if(choice[i]===Number(j))return;
    choice[i]=Number(j);
    next=0;
  }else if(action==='go')next=Number(i);
  else next=action==='prev'?index-1:(index+1)%model.list.length;
  const top=button.getBoundingClientRect().top;
  history.replaceState(history.state,'',storyHash(def,choice,next));
  const stage=button.closest('.story-stage');
  const state=storyState(location.hash);
  stage.innerHTML=storyBody(state);
  if(action==='pick')app.querySelector('.story-subjects').innerHTML=storyTopics(def,state.model);
  const target=stage.querySelector('[data-story="'+button.dataset.story+'"]');
  (target.disabled?stage.querySelector('.story-steps [aria-pressed="true"]'):target).focus({preventScroll:true});
  window.scrollBy(0,target.getBoundingClientRect().top-top);
});
