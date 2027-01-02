// The first screen illustrates a single run. The lab varies one input across
// all alternatives. Traces always use the declared fixed input, not lab state.
const mechanismRefs={
  steering:['MathWorks · 802.11ac 发送波束成形','https://www.mathworks.com/help/wlan/ug/802-11ac-transmit-beamforming.html'],
  senseBusy:['ns-3 · Wi-Fi 信道侦听模型','https://www2.nsnam.org/docs/models/html/wifi-design.html'],
  queueReport:['Cisco · BSRP 交互时序','https://www.cisco.com/c/dam/global/en_ca/assets/pdfs/campus-of-the-future-2020.pdf#page=35'],
  targetPower:['MathWorks · Trigger 用户目标接收功率','https://www.mathworks.com/help/wlan/ref/wlanmactriggeruserconfig.html'],
  integrity:['MathWorks · MAC 帧校验','https://www.mathworks.com/help/wlan/ug/802-11-mac-frame-decoding.html'],
  bufferOrder:['Linux 6.12 · 接收窗口与超时','https://raw.githubusercontent.com/torvalds/linux/v6.12/net/mac80211/rx.c'],
  initialLink:['IEEE 802.11ai · 快速初始接入项目范围','https://grouper.ieee.org/groups/802/11/PARs/P802.11ai.pdf'],
  erpAuth:['RFC 8940 · FILS 与 ERP','https://www.rfc-editor.org/rfc/rfc8940.html'],
  mapping:['RFC 8325 · DSCP 到无线优先级','https://www.rfc-editor.org/rfc/rfc8325.html'],
  spatialPower:['Linux mac80211 · SMPS','https://docs.kernel.org/driver-api/80211/mac80211-advanced.html'],
  pathsMesh:['Linux Wireless · IEEE 802.11s','https://wireless.docs.kernel.org/en/latest/en/developers/documentation/ieee80211/802.11s.html'],
  metricMesh:['Linux 6.12 · 路径度量与发现','https://raw.githubusercontent.com/torvalds/linux/v6.12/net/mac80211/mesh_hwmp.c'],
  carrier:['MathWorks · 接收机频偏校正','https://www.mathworks.com/help/wlan/ug/recovery-procedure-for-an-802-11ac-packet.html'],
  bccOrder:['MathWorks · BCC 交织器','https://www.mathworks.com/help/wlan/ref/wlanbccinterleave.html'],
  duplicate:['MathWorks · EHT DUP 波形','https://www.mathworks.com/help/wlan/ug/802-11be-waveform-generation.html'],
  coordination:['FCC 20-51 · 6 GHz 频率协调示例','https://docs.fcc.gov/public/attachments/FCC-20-51A1_Rcd.pdf#page=16'],
  limitsAfc:['FCC DA 24-519 · AFC 系统','https://docs.fcc.gov/public/attachments/DA-24-519A1.pdf'],
  directGroup:['Android · Wi-Fi Direct 组网流程','https://developer.android.com/develop/connectivity/wifi/wifip2p'],
  directPeer:['Android · P2P 服务与连接','https://developer.android.com/develop/connectivity/wifi/wifip2p/service-discovery'],
  nearby:['Android · Wi-Fi Aware 发布与订阅','https://developer.android.com/develop/connectivity/wifi/wifi-aware']
};
function interleaveOrder(i){return i?[1,3,5,7,2,4,6,8]:[1,2,3,4,5,6,7,8]}
// The first three paths are selectable. Association timeout is also shown in the comparison.
const filsPaths=['normal','success','authFailure','assocTimeout'];
const filsUnits=[5,10,20];
function filsBudget(path,setting){
  const unit=filsUnits[setting];
  const fastSlots={normal:0,success:2,authFailure:1,assocTimeout:2}[path];
  const slots=fastSlots+(path==='success'?0:5);
  const fast=fastSlots*unit,normal=(slots-fastSlots)*unit,total=slots*unit;
  return {unit,fastSlots,slots,fast,normal,total,math:`快速阶段 ${fast} ms + 常规阶段 ${normal} ms = ${total} ms。`};
}
// A is the requester. The response carries the complement of the request bit.
function directOwner(a,b,tie){
  if(a===15&&b===15)return '无';
  return (a===b?tie:a>b)?'甲':'乙';
}
function mechanism(spec){
  const {name,title,term,tags,gen,question,options,adjust,values,heading,scope,limit,check}=spec;
  const setting=spec.setting??1;
  return {
    name,title,term,tags,gen,question,options,adjust,values,heading,scope,limit,check,setting,
    intro:spec.intro,introScene:spec.introScene,more:spec.more,body:spec.body,application:spec.application,
    basis:spec.basis,example:spec.example,refs:spec.refs,ask:spec.ask,variable:spec.variable,
    inactive:spec.inactive,wire:!!spec.packet,packet:spec.packet,introStart:spec.introStart,start:spec.start??1,
    run(i,v){
      const [diagram,result,reason,readings,math,trace]=spec.simulate(i,v);
      return lessonResult(spec.label,spec.guide,diagram,result,reason,
        spec.fields.map((key,j)=>[key,readings[j]]),math,trace);
    },
    trial(i,v,m){
      const focused=focusedTrial(this,i,v,m);
      if(focused)return focused;
      const runs=options.map((_,j)=>j===i?m:this.run(j,v));
      const table=labTable([spec.variable,...spec.fields],runs.map((r,j)=>[options[j],...r.stats.map(x=>x[1])]),i);
      const graphic=spec.scale?measuredRows(runs.map((r,j)=>{
        const [n,unit]=spec.scale.value(r);
        return [options[j],[[n,'gain']],concise(n)+unit];
      }),spec.scale.max,i):'';
      return {label:adjust+' · '+values[v],guide:spec.scale?.title||'高亮为当前条件',
        diagram:table+graphic,result:m.stats.map(([k,x])=>k+' '+x).join(' · '),reason:spec.hint};
    }
  };
}
function beamPlot(phase,ratio){
  const points=(f,y)=>Array.from({length:101},(_,j)=>[12+3.12*j,y-10*f(Math.PI*j/25)]);
  return lessonPlot('两路波形与合成结果',plotLine([[10,24],[328,24]],'#c8cec5',1)+plotLine([[10,83],[328,83]],'#c8cec5',1)+
    plotLine(points(Math.sin,24),'#146e60',3)+plotLine(points(t=>ratio*Math.sin(t+phase),24),'#c05320',1.7)+
    plotLine(points(t=>Math.sin(t)+ratio*Math.sin(t+phase),83),'#5264a5',3)+plotLabel(10,54,'两路相加 ↓','#515750','start'),117);
}
const mechanismLessons={
  beam:mechanism({introStart:2,
    name:'Beamforming',title:'波束成形',term:'Transmit Beamforming',tags:'TxBF 相位 天线 预编码 定向发送 波束赋形',gen:['n','ac','ax','be'],
    intro:'两根天线发同一份消息。让两路波峰同时到达手机，叠起来的信号就更强。',question:'两路波到达时，差几度会抵消？',
    options:['同相','差 90°','反相'],variable:'到达相位',label:'上方两路波，下方合成波',guide:'看蓝线的起伏',start:0,
    introScene(i){
      const m=this.run(i,this.setting),angle=i*Math.PI/2;
      const chart=phasePanel([['天线甲',0,.5,'0°'],['天线乙',angle,.5,i*90+'°'],['叠在一起',angle/2,Math.cos(angle/2),m.stats[2][1]]],2,'相对幅度与方向');
      return scene('在手机处把两路信号相加','虚线圆半径代表幅度 2',chart+
        signalReadout([['乙的路径偏移','+90°'],['乙发送时先调',(i-1)*90+'°']]),m.result,
        ['给乙提前调 −90°，刚好抵消路上的偏移。两路同向，合成幅度从单路的 1 增至 2。','乙不提前补偿，抵达时和甲差四分之一圈。两路只能部分叠加。','乙再多转 90°，到达时与甲正好反向。两路一样强，所以在这个位置互相抵消。'][i]);
    },
    more:['怎么让波峰在指定位置相遇？','先估计每条路径产生的相位变化，再调整各天线发出的相位。换个位置，两路的路程差也会变。'],
    body:'波束成形利用信道信息给各发射天线加权。实验只取一个频点，改变第二路到达时的强弱。',ask:'第二路较弱时，反相还能完全抵消吗？',adjust:'第二路幅度',values:['0.5','1','1.5'],
    fields:['一路','另一路','合成幅度'],scale:{title:'合成幅度',max:2.5,value:r=>[+r.stats[2][1],'']},
    hint:'只比较同一位置的相对幅度。两路一样强、方向正好相反时才会抵消。',
    heading:'从路径相位到发送权重',scope:'单用户、同一频点，两路到达幅度都取 1。假设第二条路径额外转过 90°。',
    example:'第二路提前补偿 −90°，抵消路径的 +90°。两路同相，合成幅度为 2。',check:'看接收位置的残余相位差。两路发同一份内容，仍只有一条独立数据流。',
    basis:'以 802.11ac 显式反馈为背景。实际设备由信道估计或反馈计算各子载波的发送权重。',refs:['steering','mac'],
    limit:'只算幅度叠加，没有固定总功率或模拟天线方向图，不能把幅度倍数当速率倍数。',
    application:'手机移动后原权重可能失效。比较探测时刻、反馈延迟和接收质量，才能判断本轮是否仍有增益。',
    simulate(i,v){
      const angle=i*90,b=(v+1)/2,a=i*Math.PI/2,sum=concise(Math.sqrt(1+b*b+2*b*Math.cos(a)));
      return [beamPlot(a,b),'合成幅度 '+sum,['波峰对波峰，两路幅度相加。','一路到峰顶时另一路过零，只能部分叠加。','波峰对波谷，合成幅度等于两路幅度之差的绝对值。'][i],[1,b,sum],
        '合成幅度 = √(1 + '+b+'² + 2 × '+b+' × cos '+angle+'°) ≈ '+sum+'。',[
          ['测路径','接收端','差 90°','参考信号经过不同路径，第二路比第一路多转 90°。'],
          ['调相位','发送端',angle-90+'°','给第二根天线加上这次的发送相位。路径本身没有改变。'],
          ['看叠加','接收端','幅度 '+sum,'到达时相差 '+angle+'°。先把两路信号相加，再取幅度。']]];
    }
  }),
  cca:mechanism({
    name:'CCA / NAV',title:'信道忙闲判断',term:'Clear Channel Assessment',tags:'NAV Network Allocation Vector 虚拟载波侦听 能量检测 物理侦听',gen:[],
    intro:'手机先听空中有没有声音，还要看别人先前预约的时间是否已经结束。两关都过才可以继续竞争。',question:'已经听不到信号，为什么还得等？',
    options:['只有信号','只有预约','两者都有'],variable:'忙的来源',label:'同一时刻开始看两只钟',guide:'橙色仍需等待',
    more:['两只钟都归零就能发吗？','还要满足帧间隔和退避要求。倒数时又听到别人发，剩余退避会冻结。'],
    body:'物理载波侦听由 CCA 给出忙闲，虚拟载波侦听由 NAV 记录剩余预约时间。任一仍忙，就不能按本例继续竞争。',ask:'预约和实际信号重叠，要等多久？',
    adjust:'观察单位',values:['5 μs','10 μs','20 μs'],fields:['信号','预约','等候'],scale:{title:'剩余等待时间',max:80,value:r=>[parseInt(r.stats[2][1]),' μs']},
    hint:'从同一时刻计时，两种忙可以重叠。表中时间均为 μs，未计后续间隔与退避。',
    heading:'判断何时可恢复竞争',scope:'每格 10 μs。若有物理信号则持续两格，有剩余预约则持续四格。',
    example:'信号还持续 20 μs，NAV 还有 40 μs。前 20 μs 同时流逝，再等 20 μs 两者才都空闲。',
    check:'同时检查 CCA 和 NAV。预约结束前即使听不到发送方，仍要遵守有效预约。',
    basis:'按 802.11 基本信道接入举例。CCA 可以依据可识别的无线信号或检测到的能量判忙。',refs:['senseBusy','mac'],
    limit:'假设没有新的预约、NAV 重置或空间复用例外。图中只保留一只虚拟计时器。',
    application:'抓包可查 Duration 字段提供的预约信息，单靠抓包空白无法判断当时的能量侦听状态。',
    simulate(i,v){
      const u=(v+1)*5,a=i===1?0:2,b=i===0?0:4,t=Math.max(a,b)*u;
      const line=n=>Array.from({length:5},(_,j)=>j<n?['忙','orange']:['空','green']);
      return [strip([['侦听',line(a)],['预约',line(b)],['合看',line(t/u)]]),'再等 '+t+' μs',
        ['没有剩余预约，等实际信号结束。','空中暂时安静，预约还剩四格。','两格后信号结束，预约还剩两格。'][i],[a*u,b*u,t],
        '从现在起等 max('+a*u+', '+b*u+') = '+t+' μs。',[
          ['听信号','物理层',a*u+' μs','记录本地 CCA 忙的剩余时间。没有信号不代表预约到期。'],
          ['查预约','MAC 层',b*u+' μs','看本地 NAV 的剩余值。它来自先前听懂的预约信息。'],
          ['再竞争','发送端',t+' μs 后','两项同时空闲后才开始下一段等待，不能把这个时刻当作起发时刻。']]];
    }
  }),
  bsr:mechanism({introStart:2,
    name:'BSR / BSRP',title:'缓存状态报告',term:'Buffer Status Report',tags:'BSRP Buffer Status Report Poll Queue Size All Scaling Factor 队列 上行调度 缓存报告',gen:['ax','axe','be'],
    intro:'路由器看不见手机里积压了多少数据。先问一声，手机就能把自己的排队情况报上来。',question:'没有收到报告，就能当成没有数据吗？',
    options:['还没问','都回复','乙漏报'],variable:'轮询结果',label:'上行队列与路由器视角',guide:'一格示意一份，？为未知',
    more:['报告里有多少，就一定会分到多少吗？','报告描述发送时的排队情况。等到路由器安排资源，队列可能已经改变，分配也受可用资源限制。'],
    body:'AP 可以发 BSRP Trigger 请求终端回报缓存状态。接收到的 BSR 是调度输入，数据传输还需另行安排。',ask:'漏掉乙的报告，路由器能确认几份需求？',
    adjust:'乙的队列',values:['空','2 份','4 份'],fields:['实际','已知份数','未知终端'],hint:'甲固定三份。已知份数只加收到的报告。乙明确回复零和乙没有回复含义不同。',
    heading:'从轮询到调度依据',scope:'甲有三份、乙有两份。观察一次轮询，假设 AP 没有旧的队列记录。',
    example:'甲报告三份，乙没有回复。仅能确认三份需求，乙的队列仍未知。',check:'先核对哪些终端被询问，再逐台核对报告。没有回复的终端需要保留未知状态。',
    basis:'按 802.11ax 的 BSRP Trigger 和触发式上行响应说明，另有随其他传输携带报告的方式。',refs:['queueReport','he'],
    limit:'一份代表等长的教学数据，未展开队列大小的量化、访问类别与实际 RU 编码。',
    application:'缓存报告可能过时。需要结合上行授权和实际交付量，判断调度时是否仍有同样多的数据。',
    simulate(i,v){
      const n=2*v,known=i?3+(i===1?n:0):0,unknown=[2,0,1][i];
      const packets=x=>Array.from({length:4},(_,k)=>k<x?['■','blue']:['·','idle']);
      return [strip([['甲',packets(3)],['乙',packets(n)],['已报',[[i?'甲 3':'甲 ?',i?'green':'idle'],[i===1?'乙 '+n:'乙 ?',i===1?'green':'idle']]]]),
        '已知 '+known+' 份',['队列在手机里，路由器还没有读数。','两份报告都到齐，路由器能看见两边的需求。','甲报了三份。乙没回话，不能替它填零。'][i],
        [3+n,known,unknown+' 台'],'实际 '+(3+n)+' 份。已知 '+known+' 份，仍有 '+unknown+' 台未确认。',[
          ['看队列','甲 / 乙','3 和 '+n,'实际排队量由终端掌握。这里只从上行发送端统计。'],
          ['发轮询','AP → 终端',i?'BSRP':'未轮询',i?'触发帧指定两台终端的回复机会。':'本例也没有其他上报，下一个调度决定缺少队列依据。'],
          ['收报告','AP',unknown+' 台未知',i===1?'甲和乙都返回了队列信息。':'只统计确实收到的报告，缺少的可再问。',null,'',!!unknown]]];
    }
  }),
  ulpower:mechanism({introStart:2,
    name:'UL Power Control',title:'上行功率控制',term:'Uplink Power Control',tags:'UL Target RSSI Trigger 目标接收功率 AP Tx Power',gen:['ax','axe','be'],wire:true,
    intro:'近处的手机轻声说，远处的手机大声说。路由器希望收到的两路信号强度接近，手机能发多响却有上限。',question:'离得远的手机能达到目标吗？',
    options:['近处','远处','再隔墙'],variable:'手机位置',label:'目标为 −60 dBm',guide:'左边发出，右边到达',
    more:['路由器说的目标是手机的发射功率吗？','目标是信号到达路由器时的期望功率。手机还需要估算路上的损耗，才能决定用多大的功率发。'],
    body:'触发帧给出 AP 发射功率和分用户的上行目标接收功率。手机用收到的强度估算路径损耗，反推自身发射功率。',ask:'改变手机的功率上限，哪些位置仍差一点？',
    adjust:'发射上限',values:['10 dBm','18 dBm','22 dBm'],fields:['损耗 dB','发 dBm','收 dBm'],
    hint:'每一行都以 −60 dBm 为目标。读数越负信号越弱，发射上限是实验条件。',
    heading:'从 Trigger 两个读数推算上行',scope:'AP 发射 20 dBm，希望收到 −60 dBm。手机最多发 18 dBm，假设上下行路径损耗相同。',
    example:'手机收到 −55 dBm，估算损耗 75 dB。为到达 −60 dBm，手机要发 15 dBm。',check:'AP 发射功率看 Common Info，目标功率看对应的 User Info。实际收到多少还要看接收记录。',
    basis:'使用现有 802.11ax Basic Trigger 样本，终端 A 的 UL Target RSSI 编码为 50，即 −60 dBm。',refs:['targetPower','he'],
    limit:'只算一路的教学预算。忽略测量误差、发射下限、天线增益及不同频宽的修正。',
    application:'近端和远端同时上行时，可以分别核对功率目标与实际接收偏差，检查远端是否已达发射上限。',
    packet:n=>n<2?triggerFrame(0):null,
    simulate(i,v){
      const loss=[65,75,85][i],max=[10,18,22][v],tx=Math.min(loss-60,max),rx=tx-loss;
      return [steps(['手机发',tx+' dBm'],['路上损耗',loss+' dB','blue'],['AP 收到',rx+' dBm',rx===-60?'green':'orange']),
        rx===-60?'达到目标':'还差 '+(-60-rx)+' dB',['路程短，手机只要发 5 dBm。','多损耗 10 dB，就需要多发 10 dB。','手机已经开到本例上限，仍然补不回全部损耗。'][i],
        [loss,tx,rx],'需要 '+(loss-60)+' dBm，上限 '+max+' dBm。收到 '+tx+' − '+loss+' = '+rx+' dBm。',[
          ['读发射值','AP → 手机','20 dBm','Common Info 的 B28–33 跨字节取值 40。减 20 后得到 AP 发射功率。',null,'power'],
          ['查目标','用户 A','−60 dBm','用户信息 B32–38 为 50，减 110 得到目标。这里还未测量上行。',null,'userA'],
          ['估损耗','手机',loss+' dB','手机实测 '+(20-loss)+' dBm。由 20 减去接收功率得到估计损耗。'],
          ['看上限','手机 → AP',rx+' dBm','发射 '+tx+' dBm，扣除路径损耗后得到本次估计接收功率。',null,'',rx<-60]]];
    }
  }),
  fcs:mechanism({
    name:'FCS',title:'帧校验序列',term:'Frame Check Sequence',tags:'CRC-32 CRC32 校验和 坏帧',gen:[],
    intro:'发件人算出一串校验值附在帧尾。收件人照同样的办法再算一次，发现对不上就丢掉这帧。',question:'只有一位变了，能看出来吗？',
    options:['无差错','翻低位','翻高位'],variable:'传输情况',label:'放大看一个字节',guide:'橙色为改变的位',
    more:['校验失败能定位错误吗？','这里只能判断两次结果不一致。具体哪一位错了来自模拟器的记录，接收机不能靠这个读数直接修复。'],
    body:'对一个字节试算 CRC-32，改变输入看校验结果。真实 802.11 FCS 是四字节，覆盖 MAC 帧头和帧体。',ask:'换一个字节，校验值怎样变？',
    adjust:'原字节（十六进制）',values:['00','41','FF'],fields:['收到','重算 CRC','匹配'],hint:'表内为十六进制数值。线上的 FCS 按低字节在前排列。下层另有一份完整单播帧。',
    heading:'从单播帧核对校验范围',scope:'以序号 37 的正确单播帧为原件。模拟差错时只改第一字节载荷，保留发送时的 FCS。',
    example:'帧头 24 B 加 3 B 载荷共 27 B，后四字节为 FCS。把载荷 41 改为 40，重算结果与原值不同。',check:'查原件的最后四字节。示意差错仅作用在接收副本，原件的字节树始终保持不变。',
    basis:'沿用现有 IEEE 802.11 单播教学帧和反射方式 CRC-32 的字节顺序。附的是发送端原件。',refs:['integrity','address'],packet:n=>n<2?lessonPacket('data','up'):null,
    limit:'只模拟一次未受保护的普通单播。FCS 有漏检可能，也不能用于证明发送者身份。',
    application:'校验失败的帧可能在交给抓包程序前就被过滤。发送端只观察到超时，单靠超时不能断定发生了比特错误。',
    simulate(i,v){
      const a=[0,65,255][v],b=a^[0,1,128][i],trace=[],received=wifiCrc([b],trace);
      const hex=n=>(n>>>0).toString(16).padStart(8,'0').toUpperCase();
      const math='原值 '+hex(wifiCrc([a]))+'，收到的数据重算为 '+hex(received)+'。<br>'+
        '初值 FFFFFFFF 异或收到的 '+frameHex(b).toUpperCase()+' 得 '+hex(0xffffffff^b)+'。每轮先看最低位，再无符号右移一位。低位为 1 时再异或 EDB88320。'+
        trace.map(({low,register},k)=>'<br>第 '+(k+1)+' 轮，低位 '+low+' → <code>'+hex(register)+'</code>').join('')+
        '<br>最后异或 FFFFFFFF 得 '+hex(received)+'，按低字节在前写作 '+hexBytes(wireLE(received,4)).toUpperCase()+'。这里只算收到的一个字节。';
      const bits=n=>[...n.toString(2).padStart(8,'0')].map((x,k)=>[x,(a^n)&(128>>k)?'orange':'green']);
      return [strip([['发送',bits(a)],['收到',bits(b)]]),i?'校验不符':'校验通过',
        ['两次的输入相同，校验值相同。','最右边一位变了，接收端算出了不同的校验值。','最左边一位变了，同样会被检测出来。'][i],
        [frameHex(b).toUpperCase(),hex(received),i?'否':'是'],math,[
          ['看范围','发送端','27 B','取 MAC 头和载荷，最后的校验字段本身不参与这次计算。',null,'data0'],
          ['查帧尾','发送端','4 B','这个样本包含完整 FCS。按低字节在前还原原始数值。',null,'fcs'],
          ['核对副本','接收端',i?'丢弃':'通过','首个载荷字节收到 '+frameHex(b)+'。'+(i?'重算与帧尾不符，不回普通 ACK。':'校验相符，假设其他检查也通过，可以回复 ACK。'),null,'',!!i]]];
    }
  }),
  reorder:mechanism({introStart:0,
    name:'Reordering',title:'接收端重排序',term:'Receive Reordering',tags:'乱序 重排 缓冲窗口 Block ACK 超时',gen:['n','ac','ax','be'],
    intro:'第 3 帧还没来，第 4、5 帧先到了。接收端可以先把它们收好，等缺口补齐再按顺序往上交。',question:'已经收到的帧，为什么还在等？',
    options:['仍缺 3','补回 3','等到超时'],variable:'缺口处理',label:'同一条业务流，序号从左到右',guide:'蓝色暂存，绿色已交',
    more:['收到块确认就代表应用拿到了吗？','块确认表示接收结果。排在缺口之后的帧可以被确认，同时还在接收端的重排队列里。'],
    body:'同一发送端和业务标识下，按接收窗口顺序释放数据。演示从缺口开始，1、2 已经交付。',ask:'缺口后面又到几帧，会积压多少？',
    adjust:'后续到达',values:['仅 4','4、5','4～6'],fields:['已交','暂存','跳过'],hint:'只统计序号 1 到当前最后一帧。超时行假设接收端跳过 3，交出后续连续的帧。',
    heading:'跟踪窗口左边界',scope:'同一条 QoS 业务流，先收到 1、2、4、5，窗口足够大，观察缺口处的三种处理。',
    example:'先交 1、2，缓存 4、5。3 补回后再交 3、4、5，下一期望序号变成 6。',check:'对比接收记录和实际交付顺序。跳过 3 后交付四份，不能把缺口也计成成功。',
    basis:'以 Linux 6.12 mac80211 接收端重排与超时释放逻辑为实现示例，具体计时策略可能不同。',refs:['bufferOrder','mac'],
    limit:'省略序号回绕、分片与多链路重排，超时只表示触发释放，不指定通用等待时长。',
    application:'追查短暂停顿时，可同时观察块确认、重传序号和接收窗口。只有接收方知道何时把数据交到上一层。',
    simulate(i,v){
      const n=v+1,ids=Array.from({length:n+3},(_,j)=>j+1),count=i?2+n+Number(i===1):2,next=i?n+4:3;
      return [strip([['到达',ids.map(k=>k===3&&i!==1?['缺','orange']:k)],['交付',ids.map(k=>k===3&&i!==1?[i?'跳':'等','idle']:k>3&&!i?[k,'blue']:k)]]),
        '已交 '+count+' 份',['先交前两帧，排在缺口后面的先暂存。','缺口补齐，后面的数据可以连着交。','超时跳过第 3 帧，后面已经收到的照常交付。'][i],[count,i?0:n,+(i===2)],
        '共 '+ids.length+' 个序号，已交 '+count+'，暂存 '+(i?0:n)+'，缺失 '+Number(i!==1)+'。',[
          ['见缺口','接收端','期待 3','序号 1 和 2 连续，交付后窗口左边界移到 3。'],
          ['先暂存','重排队列',n+' 份','从 4 开始的帧已经收到，先按序号放进缓冲区。'],
          ['移窗口','接收端','期待 '+next,['缺口仍在，边界不动。','3 补到后按顺序交付，移过整个连续区间。','本例到期，跳过空位，交付其后连续的帧。'][i]]]];
    }
  }),
  fils:mechanism({
    name:'FILS Authentication',title:'快速初始接入',term:'Fast Initial Link Setup',tags:'802.11ai ERP FILS 认证 快速初始链路建立',gen:[],
    intro:'手机已经找到网络。若双方支持快速接入，之前建立的认证资料又能用，就有机会少等几轮消息。',question:'找到网络后，还能省下哪段等待？',
    variable:'接入方式',options:['常规接入','快速成功','回退常规'],label:'从开始认证到允许传数据',guide:'每格代表一次示例等待',
    more:['和 FILS Discovery 有什么关系？','Discovery 负责发现候选网络。是否采用 FILS 认证还要看通告能力、凭据和网络条件，两件事可以分开。'],
    body:'选取 FILS 共享密钥认证中利用 ERP 的情形，将部分确认放进关联交换。常规基线假设需要独立的后续认证与握手。',ask:'快速尝试失败后，还能省下时间吗？',
    adjust:'每格耗时',values:filsUnits.map(u=>u+' ms'),fields:['尝试','常规','总计'],scale:{title:'等待时间',max:120,value:r=>[parseInt(r.stats[2][1]),' ms']},
    hint:'各列按毫秒计。固定等待预算只为比较往返开销，不能据此推断真实报文条数。',
    heading:'从接入条件到关联确认',scope:'假设已经找到 AP。常规流程占五格，快速成功占两格，失败回退额外花一格，每格 10 ms。',
    example:'快速尝试失败，允许回退时先花 10 ms，再走 50 ms 常规流程，一共 60 ms。',
    check:'区分 AP 通告、实际认证方式和关联结果。收到发现帧不能证明发生了快速认证。',
    basis:'IEEE 802.11ai 的目标是缩短初始链路建立。示例用 RFC 8940 提及的 ERP 背景说明前置条件。',refs:['initialLink','erpAuth'],
    limit:'仅比较阶段预算，不展开密钥处理、IP 地址配置和后端网络时延，回退取决于策略。',
    application:'固定相同的起点和终点，分别记录认证与关联耗时。已经连过的网络也可能没有可复用的认证资料。',
    simulate(i,v){
      const runs=filsPaths.slice(0,3).map(path=>filsBudget(path,v));
      const {fast,normal,total,math}=runs[i],length=Math.max(...runs.map(r=>r.slots));
      const row=j=>Array.from({length},(_,k)=>k<runs[j].fastSlots?[j===1?'快':'退',j===1?'green':'orange']:k<runs[j].slots?['常','blue']:['·','idle']);
      return [strip(['常规','快速','回退'].map((s,j)=>[(i===j?'▸':'')+s,row(j)])),total+' ms',
        ['走完独立认证与后续确认，等待最长的部分在关联以后。','本例可以复用认证资料，在关联交换里完成确认。','第一次尝试没有成功，回退要多花一段时间。'][i],[fast,normal,total],
        math,[
          ['查条件','终端',i?'尝试 FILS':'普通流程','检查是否支持选定的认证方式。这里已经完成网络发现。'],
          ['做认证','终端 ↔ AP',['开放系统认证','FILS 成功','尝试失败'][i],['先做开放系统认证，再进入关联。','利用有效的 ERP 上下文完成本例快速认证交换。','本例允许重新走常规认证与关联。'][i]],
          ['核对结果','终端 ↔ AP',i===1?'关联时确认':'另做确认',i===1?'检查关联响应和确认结果，成功后才放行。':'关联后按示例走企业认证和四次握手，最后才允许传数据。']]];
    }
  }),
  qosmap:mechanism({
    name:'QoS Mapping',title:'业务优先级映射',term:'DSCP to User Priority',tags:'WMM UP AC DSCP EF ECN TID 优先级队列',gen:[],
    intro:'同一部手机里，语音和下载会先排进不同队伍。无线网卡要把数据包的标记翻译成自己的排队等级。',question:'打了语音标记，就一定排进语音队吗？',
    variable:'映射规则',options:['清除标记','取高三位','按业务映射'],label:'从 IP 报文到无线队列',guide:'UP 是无线用户优先级',
    more:['进了语音队列，一定最先发吗？','队列决定竞争参数。信道忙、其他设备也在发送或退避抽签不同，都可能让语音继续等待。'],
    body:'IP 头上的 DSCP 有六位。按选定策略映射到三位 UP 后，再由 UP 确定无线访问类别 AC。',ask:'同一条映射规则，会把不同业务分给谁？',
    adjust:'进入时的 DSCP',values:['默认 0','语音 46','视频 34'],fields:['采用值','UP','队列'],hint:'BE 为普通，VI 为视频，VO 为语音。这里给出三种策略，没有假定所有网络都信任原标记。',
    heading:'跟踪一份语音报文',scope:'发送端收到 DSCP 46 的 IP 数据，按三种本地策略之一选择无线发送队列。',
    example:'46 写成六位是 101110。直接取前三位得到 101，即 UP 5，进入视频队列。按本例语音策略则映射到 UP 6。',
    check:'先看原 DSCP，再核对实际选择的 UP 和 AC。优先级提升不能保证这次一定先发。',
    basis:'参照 RFC 8325 对 DSCP 与 IEEE 802.11 用户优先级的映射建议，另列截取高位和重置为零作为对照。',refs:['mapping','mac'],
    limit:'只演示默认、EF 语音与 AF41 视频。未建模准入控制、队列拥塞和实际争用时间。',
    application:'端到端业务标记可能在进入无线链路前已经被改变。解释排队结果时，需要同时查看映射策略与实际 QoS 头。',
    simulate(i,v){
      const d=[0,46,34][v],used=i?d:0,up=i===2?[0,6,4][v]:used>>3,ac=up===6?'VO':up?'VI':'BE';
      return [steps(['输入',d.toString(2).padStart(6,'0')],['处理',['清零','取高位','查表'][i],'blue'],['UP',up+''],['队列',ac]),
        '进入 '+ac+' 队列',['原标记被清除，按普通数据排队。','直接截取高三位，'+d+' 会得到 '+up+'。','本例按映射表选择 UP '+up+'，进入 '+ac+' 队列。'][i],[used,up,ac],
        '输入 DSCP '+d+'，采用 '+used+'，映射到 UP '+up+'，进入 AC_'+ac+'。',[
          ['读标记','IP 层','DSCP '+d,'读取六位服务标记。只取 DSCP，不把 ECN 两位算进去。'],
          ['选优先级','映射策略','UP '+up,['不保留原来的优先级，按 0 处理。','用原值整除 8，保留高三位。','按已配置的业务表查出对应优先级。'][i]],
          ['入队','发送端','AC_'+ac,'UP 0、3 对应普通，1、2 对应后台，4、5 对应视频，6、7 对应语音。']]];
    }
  }),
  smps:mechanism({
    name:'SMPS',title:'空间复用省电',term:'Spatial Multiplexing Power Save',tags:'MIMO 省电 接收链 静态 动态',gen:['n','ac','ax'],
    intro:'手机有两套接收电路，平时可以只开一套。要接两路数据时，得先确认另一套能及时打开。',question:'来了两路数据，第二套电路醒了吗？',
    variable:'接收策略',options:['关闭省电','静态省电','动态省电'],label:'两套接收电路的状态',guide:'蓝色为提前唤起',
    more:['和定时唤醒有什么区别？','定时唤醒安排什么时候听。空间复用省电改变同一时刻要开几条接收链，可以分别理解。'],
    body:'以两条接收链的 802.11n 终端为例。静态模式限制为单空间流，动态模式可在合适的交换后准备接收多流。',ask:'不同业务负荷下，要让多少条接收链工作？',
    adjust:'一轮中有数据的格数',values:['1 格','2 格','4 格'],fields:['平时','收数时','链路格数'],scale:{title:'接收链开启量',max:8,value:r=>[r.stats[2][1],' 格']},
    hint:'固定四格工作时间。一条接收链开一格计一次。静态只收单流，不能据此断定四格送了同样多数据。',
    heading:'检查多流发送前的准备',scope:'手机支持两条接收链，AP 有双流数据。观察两格空闲和两格接收，不把唤起用时计入。',
    example:'动态模式下空闲两格各开一路，接收两格各开两路，共 2 × 1 + 2 × 2 = 6 个接收链时间格。',
    check:'先看省电模式，再看发送前的准备和实际空间流数量。接收链数量不能直接换算成电池续航。',
    basis:'参考 IEEE 802.11n 空间复用省电和 mac80211 SMPS 模式说明，动态方式以 RTS 与 CTS 交换作例。',refs:['spatialPower','htCode'],
    limit:'固定两条可分离路径，忽略电路启动时间、射频开销与其他省电机制，计数不代表功耗实测。',
    application:'比较单流接收与多流接收时，要分清硬件能力、终端当前省电模式、实际发送流数三个不同条件。',
    simulate(i,v){
      const n=[1,2,4][v],a=i?1:2,b=i===1?1:2,t=a*(4-n)+b*n;
      return [strip([['链 1',Array(4).fill('开')],['链 2',Array.from({length:4},(_,j)=>!i?'开':i===2&&j>=4-n?['开','blue']:['关','idle'])]]),
        '接收时开 '+b+' 路',['两路一直开着，随时准备接收。','只开一路，AP 需要按单流发送。','平时开一路，多流到来前才开启另一路。'][i],[a,b,t],
        (4-n)+' × '+a+' + '+n+' × '+b+' = '+t+' 个接收链时间格。',[
          ['看模式','终端 → AP',['关闭','静态','动态'][i],'AP 根据当前省电状态决定是否能直接发多流。'],
          ['准备接收','AP 与终端',['两路就绪','限制单流','先 RTS / CTS'][i],i===2?'本例先交换 RTS 和 CTS，终端提前打开额外接收链。':'本轮无需临时唤起一条接收链。'],
          ['传数据','AP → 终端',b+' 流','本例路径可分，按已经准备好的接收条件发送。']]];
    }
  }),
  hwmp:mechanism({
    name:'HWMP',title:'网状网络路径选择',term:'Hybrid Wireless Mesh Protocol',tags:'802.11s Mesh PREQ PREP PERR 路由 路径发现',
    inactive:i=>i===2?'中继链路已断，改变原来的代价不会恢复连接。':'',
    intro:'走一跳看似最近，但如果这一段很慢，经另一个节点转两次反而可能更省空口时间。',question:'从 A 到 C，直接发还是经 B 转？',
    options:['直连快','直连慢','中继断开'],variable:'路径状态',label:'A 发往 C，数字越小代价越低',guide:'绿色是选中路径',
    more:['手机也需要选这条路径吗？','这里由网状网络节点选择下一跳。手机决定连接哪台接入点属于漫游决策。'],
    body:'以 802.11s 按需路径发现为例。先排除失效路径，再比较同样新鲜的可用路径的累计度量。',ask:'转发那一跳变慢，什么时候改走直连？',
    adjust:'B 到 C 的代价',values:['1','3','8'],fields:['直连','经 B','下一跳'],hint:'A 到 B 固定为 2。只有两段都能走才累加。相同代价时本例保留直连。',
    heading:'从路径请求到下一跳',scope:'A 寻找 C，B 可以中继。A 到 B 的代价为 2，B 到 C 为 3，比较相同序列新鲜度的路径。',
    example:'直连代价 9，经 B 为 2 + 3 = 5。中继可用时先发给 B，中继失效且重新找到直连时改发给 C。',
    check:'检查目的节点、下一跳和累计代价。少一跳未必代价低，失效的路径不能继续参与比较。',
    basis:'参照 802.11s 的 HWMP 和 Linux 6.12 路径实现，示例仅用抽象值表现链路代价的累加。',refs:['pathsMesh','metricMesh'],
    limit:'省略主动树模式、真实度量公式与序列号更新。通用家用 Mesh 未必使用 HWMP。',
    application:'链路恶化或断开时，已有下一跳可能不再合适。需要结合路径错误、重新发现和新的转发表判断。',
    simulate(i,v){
      const direct=i?9:3,second=[1,3,8][v],via=second+2,relay=i!==2&&via<direct,next=relay?'B':'C';
      const line=(points,on)=>plotLine(points,on?'#146e60':'#b7b8af',on?5:2);
      return [lessonPlot('直达路径和中继路径',line([[32,88],[302,88]],!relay)+line([[32,88],[167,19],[302,88]],relay)+
        plotLabel(24,92,'A')+plotLabel(167,15,'B')+plotLabel(315,92,'C')+plotLabel(167,110,direct)+plotLabel(90,42,2)+plotLabel(249,42,i===2?'断开':second)),
        '下一跳 '+next,i===2?'B 到 C 已断，不能再通过 B。':relay?'直连虽然只要一跳，本例却比两段加起来更贵。':'直连代价低或相等，不必转发。',
        [direct,i===2?'断开':via,next],'直连 '+direct+'，经 B '+(i===2?'不通':'为 2 + '+second+' = '+via)+'，选择 '+next+'。',[
          ['找路','节点 A','PREQ','发出路径请求，寻找目的节点 C。中继符合条件时转发请求。'],
          ['核对回复','节点 C','PREP','目标沿反向路径回复，节点据此更新到目标的下一跳。'],
          ['选路','节点 A','先去 '+next,i===2?'本例中继失效，路径错误 PERR 使相关路径失效。重新发现后使用可用直连。':'对同样新鲜的可用路径比较累计代价，选较小的一条。']]];
    }
  }),
  cfo:mechanism({
    name:'CFO',title:'载波频偏与同步',term:'Carrier Frequency Offset',tags:'频率偏差 粗频偏 细频偏 同步 旋转',
    intro:'发送和接收两边的时钟节奏有一点差异，同一个点在接收机眼里就会不停转动。先量转速，再反向校正。',question:'同一个点为什么越转越远？',
    options:['未校正','校正一半','完全校正'],variable:'校正程度',label:'从右侧起步，按时间标点',guide:'橙点为终点',
    introScene(i){
      const m=this.run(i,this.setting),left=m.stats[1][1];
      const phases=[0,10,20].map(t=>{
        const degrees=left*t*.36;
        return [t+' μs',degrees*Math.PI/180,1,concise(degrees)+'°'];
      });
      return scene('同一个信号点，隔 10 微秒看一次','正右方为起点',phasePanel(phases,2,'转角')+
        signalReadout([['原始频差','10 kHz'],['反向补偿',(10-left)+' kHz'],['剩余频差',left+' kHz']]),m.result,m.reason);
    },
    more:['转一圈回原点就没有频偏吗？','不一定。只看起点和终点可能漏掉整圈，需要在合适的间隔重复观察。'],
    body:'频率差让相位随时间累积。接收端利用前导里的重复结构估计频偏，再在时域做反向旋转。',ask:'经过同样时间，剩下的频偏让点转了多少？',
    adjust:'原始频偏',values:['5 kHz','10 kHz','20 kHz'],fields:['原始 kHz','剩余 kHz','转角'],scale:{title:'20 μs 后',max:144,value:r=>[parseFloat(r.stats[2][1]),'°']},
    hint:'频偏越大，同样时间里累积角度越大。实际 OFDM 还会受到子载波间干扰。',
    heading:'从重复片段估计相位变化',scope:'原始频偏 10 kHz。只观察恒定频差引起的旋转，起始相位取零，观察 20 μs。',
    example:'10 kHz 的频差持续 20 μs 会转过 0.2 圈，即 72°。补偿 5 kHz 后还会转 36°。',
    check:'核对补偿前后的角度变化速度。单个时刻偏了几度，不能单独说明频差大小。',
    basis:'参考 802.11ac 接收流程中的粗频偏与细频偏估计，图中用连续纯音展示残余转角。',refs:['carrier','recover'],
    limit:'为便于观察只画一个点。未模拟完整同步环、相位噪声、采样钟误差或解调成功率。',
    application:'可结合前导重复结构与后续导频观察相位漂移。定时偏差、频率偏差和信道幅度变化需要分别判断。',
    simulate(i,v){
      const f=[5,10,20][v],left=f*(1-i/2),a=concise(left*7.2);
      const dots=Array.from({length:9},(_,j)=>[163+60*Math.cos(j*a*Math.PI/1440),77-60*Math.sin(j*a*Math.PI/1440)]);
      return [lessonPlot('频偏导致的相位旋转','<circle cx="163" cy="77" r="60" fill="none" stroke="#bacac8"/>'+plotLine([[163,77],dots[0]],'#9baaa6')+plotLine([[163,77],dots[8]])+dots.map(([x,y],j)=>plotDot(x,y,j===8?'#bd480d':'#136955',j===8?5:3)).join('')+plotLabel(272,81,a+'°'),151),
        '转过 '+a+'°',['接收参考频率没跟上，误差一直累积。','只补回一半，转动速度也减半。','差值恰好抵消，九个时刻落在一个位置。'][i],
        [f,left,a+'°'],'360° × '+left+' kHz × 20 μs ÷ 1000 = '+a+'°。',[
          ['找重复','接收机','相同片段','在前导里对照两个相同的已知片段，观察相位差。'],
          ['估频差','接收机',f+' kHz','间隔 1 μs 转过 '+concise(f*.36)+'°，用角度除以 360° 和时间得到频差。'],
          ['反向转','接收机','剩 '+left+' kHz','本次补偿 '+(f-left)+' kHz，再检查转角是否继续累积。']]];
    }
  }),
  interleave:mechanism({
    name:'Interleaving',title:'比特交织',term:'BCC Interleaving',tags:'交织器 解交织 连续错误 突发错误',
    intro:'把原本挨着的编码位分开放。即使连续几个发送位置都受损，排回原顺序后，错误也可能分散开。',question:'一阵干扰，是集中打坏一组还是分散到几组？',
    options:['原顺序','交错放'],variable:'放法',label:'数字代表原位置，橙色为损坏',guide:'先发出，再还原顺序',
    introScene(i){
      const m=this.run(i,this.setting);
      const diagram=scenarioTable(i,'橙色位置损坏，每两个相邻原编号算一对',['放法','前 3 个位置出错，再排回原顺序'],this.options.map((name,j)=>{
        const r=this.run(j,this.setting),order=interleaveOrder(j),bad=order.slice(0,3);
        const cells=a=>'<div class="symbol-cells">'+a.map(n=>'<b class="'+(bad.includes(n)?'orange':'awake')+'">'+n+'</b>').join('')+'</div>';
        return [name,[[cells(order)+cells(interleaveOrder(0)),'']],r.stats[2][1]+' 对双错'];
      }),'slot-map');
      return scene('上行看发送顺序，下行看原顺序','橙色为错误，按原编号两两分组',diagram,m.result,
        i?'发出的前三位原来是 1、3、5。归位后分到三对，仍有三个错误，交给后面的译码器处理。':'前三位是 1、2、3。归位后，第一对两位都错，第二对错一位。');
    },
    more:['交织可以把错位修好吗？','交织只改变顺序，不增加校验信息。能否修复还要看编码、受损分布和译码器。'],
    body:'把八个编码位分成相邻的四对。连着损坏前几个发送位置，接收端按已知排列做逆变换。',ask:'连坏几位时，同一对里会有两处错？',
    adjust:'连续受损',values:['1 位','3 位','5 位'],fields:['错位数','涉及几对','双错对数'],hint:'看双错对数。相邻两位只用于统计错误集中程度，不能当作真实纠错码字。',
    heading:'追踪错误回到哪些位置',scope:'八个位置，从 1 数起。固定损坏最先发出的三位，之后按原编号排回。',
    example:'发送顺序为 1、3、5、7、2、4、6、8 时，先坏三位，还原后就是 1、3、5 出错。',
    check:'先标损坏的发送位置，再做逆排列。错误总数不变，聚集程度可能改变。',
    basis:'参照 802.11 BCC 交织器的排列思想。八位示例使用自定义置换便于逐格跟踪。',refs:['bccOrder','coding'],
    limit:'未套用具体带宽与调制阶数的标准置换公式，不用于判断真实译码结果。',
    application:'交织后的相邻发送位置可以来自不同的原始位置。分析连续干扰时，需要还原排列再评估对编码的影响。',
    simulate(i,v){
      const source=interleaveOrder(0),seq=interleaveOrder(i),n=[1,3,5][v],bad=seq.slice(0,n);
      const pairs=new Set(bad.map(x=>Math.ceil(x/2))).size,row=a=>a.map(x=>[x,bad.includes(x)?'orange':'green']);
      return [strip([['空中',row(seq)],['还原',row(source)]]),n+' 位错落在 '+pairs+' 对里',n===1?'只损坏一个位置时，两种排列各有一对受影响。':i?'还原后，开头的连续错误被分散到不同位置。':'发送顺序不变，连续错误排回来仍然挨在一起。',
        [n,pairs,n-pairs],'错在原编号 '+bad.join('、')+'。共 '+pairs+' 对受影响，其中 '+(n-pairs)+' 对两位都错。',[
          ['排列','发送端',seq.join(''),'按选定规则调整发送顺序，每一位只发送一次。'],
          ['受扰','空中','前 '+n+' 位','固定同一段干扰，标出这些位置上实际承载的编号。'],
          ['逆排列','接收端',bad.join('、'),'按编号归位，再交给译码器。交织本身没有纠正任何位。']]];
    }
  }),
  ehtdup:mechanism({
    name:'EHT DUP',title:'频域重复传输',term:'EHT Duplication',tags:'Wi-Fi 7 MCS 14 频域复制 重复模式',gen:['be'],
    intro:'把同一份内容放到两段频率上。遇到局部干扰时，另一段可能还保留着有用的信号。',question:'用两段频率，能得到几份不同的内容？',
    options:['分别放','重复放'],variable:'放法',label:'两段频率，两份发送位置',guide:'× 为整段遮挡',
    more:['和 DCM 的两处映射一样吗？','DCM 在子载波之间安排同一信息的调制映射。EHT DUP 还在更大的频率范围复制数据。两层可以同时存在。'],
    body:'以 160 MHz 为例，将频域分成左右两半。普通示意放 A、B，重复示意放 A、A。只数有可用观测的不同内容。',ask:'挡住半边后，多花的频谱换到了什么？',
    adjust:'受扰部分',values:['无遮挡','左半受扰','两半受扰'],fields:['不同内容','可观察','保留比例'],hint:'比例的分母是各自原有的不同内容数。两份相同副本只算一份，未假设实际帧一定译码成功。',
    heading:'从发送模式数频率副本',scope:'Wi-Fi 7，单用户、非 OFDMA，按 160 MHz 两半示意。左半完全受扰。',
    example:'发送 A、B 时只观察到 B，保留 1/2。发送 A、A 时右边仍有 A，保留 1/1。',
    check:'先确定原有的不同信息量，再数受扰后还可观察的部分。不能把副本数当有效载荷倍数。',
    basis:'按 IEEE 802.11be 的 EHT DUP 单用户模式讲频域复制。MCS 14 用于指示特殊重复模式。',refs:['duplicate','eht'],
    limit:'图按内容示意，省略子载波映射、相位变换和译码。没有比较相同帧长下的实际速率。',
    application:'在支持的宽带模式下，重复传输牺牲不同信息的承载量，换取更多观测机会。还需检查实际信道条件。',
    simulate(i,v){
      const src=i?['A','A']:['A','B'],kept=new Set(src.slice(v)).size,n=2-i;
      return [strip([['发送',src],['接收',src.map((x,j)=>j<v?['×','orange']:x)]]),'还可观察 '+kept+' / '+n+' 份',
        i?'右边也是 A，能给同一份内容多一次机会。':'两边内容不同，右边的 B 无法替代左边的 A。',[n,kept,100*kept/n+'%'],
        '剩余不同内容 '+kept+' ÷ 原有 '+n+' = '+100*kept/n+'%。',[
          ['查模式','发送端',i?'EHT DUP':'普通对照',i?'本例采用频域复制，两个位置对应相同信息。':'只设两个不同的抽象内容，便于对照。'],
          ['看频块','接收端','左半受扰','右半还能观察到 '+src[1]+'。'],
          ['去重复','接收端',kept+' 份','按内容计数。副本只增加观测机会，不增加消息种数。']]];
    }
  }),
  afc:mechanism({
    name:'AFC',title:'自动频率协调',term:'Automated Frequency Coordination',tags:'6 GHz 美国 FCC 标准功率 SP 频谱许可',gen:['axe','be'],
    intro:'在美国的标准功率示例里，接入点要先报位置，查清哪些频率可用、功率能开多大，再选信道。',question:'同一台接入点换个地方，还能用原来的频段吗？',
    options:['位置甲','位置乙','无有效结果'],variable:'查询情形',label:'三个候选频块的查询结果',guide:'数字为示意上限 dBm',
    more:['所有 6 GHz 设备都这样查询吗？','设备类别和监管地区会改变要求。本页只讨论美国标准功率 AP 的协调思路。'],
    body:'AFC 根据地理位置等信息提供可用频率和相应功率限制。先取可用集合，再在设备自身能力内选择发射功率。',ask:'只想用频块 B 时，能按计划发吗？',
    adjust:'期望功率',values:['10 dBm','18 dBm','24 dBm'],fields:['可用块','B 上限','实际选择'],hint:'演示为虚构的等宽频块，dBm 数字采用同一总功率口径。无有效结果时本例停止标准功率发送。',
    heading:'从位置查询到检查功率',scope:'虚构三个等宽频块 A、B、C。AP 计划在 B 以 18 dBm 工作，假设其他条件已满足。',
    example:'在位置乙，B 返回上限 12 dBm，低于计划的 18 dBm，因此降低 6 dB。',
    check:'信道空闲和频率获准是两项独立判断。换位置后需要按新条件确认可用范围。',
    basis:'依据美国 FCC 20-51 与 DA 24-519 的 AFC 机制说明。图中数值均为教学输入，不是监管表格。',refs:['coordination','limitsAfc'],
    limit:'只模拟初次查询、没有既有有效结果的设备。未模拟正式地理数据库、到期规则和功率谱密度换算。',
    application:'相同频段在不同地点可能有不同可用范围。实际区域、设备类别、位置精度和有效响应都要分别核对。',
    simulate(i,v){
      const limits=[[10,20,null],[null,12,16],[null,null,null]][i],plan=[10,18,24][v],cap=limits[1],power=cap?Math.min(plan,cap):0;
      return [strip([['频块',['A','B','C']],['上限',limits.map(x=>x||[i===2?'?':'禁','idle'])]]),cap?'B 用 '+power+' dBm':'本轮不发',
        cap?(i?'B 和 C 可用。':'A 和 B 可用。')+(power<plan?'B 要降功率。':'B 的上限覆盖本次计划。'):'没有可依据的有效结果，不能把未知当作许可。',
        [cap?2:'未知',cap??'未知',cap?power+' dBm':'暂停'],cap?'取 min('+plan+', '+cap+') = '+power+' dBm。':'计划 '+plan+' dBm，缺少有效上限，暂停。',
        [['报位置','AP → AFC','位置资料','提交位置、精度、天线高度等信息，用于评估保护条件。'],
         ['查频率','AFC → AP',cap?'B 可用':'无有效结果','本例只看 B 的许可与功率，不能把其他位置的结果直接套用。'],
         ['作选择','AP',cap?power+' dBm':'不发',cap?'在计划功率与返回上限中取较小值，然后仍需侦听。':'没有有效结果，示例暂停标准功率发送。',null,'',!cap]]];
    }
  }),
  direct:mechanism({
    name:'Wi-Fi Direct',title:'设备直连组网',term:'Wi-Fi Peer-to-Peer',tags:'P2P Group Owner GO Intent 直连 打印',
    intro:'两台设备附近没有路由器，也能自己组一个小网络。其中一台当组主，另一台加入后才能传数据。',question:'两台设备都想当组主，谁来组织？',
    options:['甲选 2','甲选 12','甲选 15','甲选 8'],variable:'甲的意愿',label:'双方先协商角色，再尝试加入',guide:'GO 为组主',
    more:['看到设备就已经连上了吗？','发现只说明找到了对方。还要确定角色、完成安全配置和入组，才能在这条连接上传数据。'],
    body:'只演示新建 P2P 组的 GO 协商。意愿值通常较高者成为组主。双方都坚持取 15 时协商失败。',ask:'换掉乙的意愿值，结果会变吗？',
    adjust:'乙的意愿',values:['4','8','15'],fields:['甲','乙','组主'],hint:'双方都选 8 时，本实验固定甲的请求裁决位为 1。切到「核对组主裁决」可以反转这一位。',
    heading:'从发现对方到组成一组',scope:'两台设备都支持 P2P，采用协商建组。乙的意愿为 8，假设协商成功后配置与入组均成功。',
    example:'甲的意愿为 12，乙为 8。角色协商后甲作为 GO，乙加入甲的组。两者都为 15 时不能完成本次协商。',
    check:'分别查看发现、角色协商和入组结果。只有组主身份还不能说明另一台设备已经连接。',
    basis:'按 Wi-Fi Direct 的对等设备发现与组主协商建组示意。GO Intent 为四位意愿值。',refs:['directGroup','directPeer'],
    limit:'省略持久组、主动建组和具体安全配置。没有假设组主能提供互联网出口。',
    application:'比较直连场景时，先确认连接双方与组主角色，再检查数据路径。组主不是固定由发起发现的一方担任。',
    simulate(i,v){
      const a=[2,12,15,8][i],b=[4,8,15][v],go=directOwner(a,b,1),failed=go==='无';
      const why=failed?'两端都坚持当组主，本次协商失败。':a===b?'双方意愿相同，甲的请求裁决位为 1，乙回应 0，甲胜出。':
        a===15||b===15?go+' 要求当组主，另一方可以当成员。':go+' 的意愿更高。';
      return [steps(['甲',a+''],['角色协商',go==='无'?'冲突':go+' 当组主',go==='无'?'orange':'blue'],['乙',b+'']),
        failed?'协商失败':go+' 当组主','甲选 '+a+'，乙选 '+b+'。'+why,
        [a,b,go],'甲 '+a+'，乙 '+b+'。'+why,[
          ['相互发现','甲 ↔ 乙','发现同伴','两台设备交换发现信息，这时还没有连接。'],
          ['协商角色','甲 ↔ 乙',a+' 对 '+b,why],
          ['建立连接','组主与成员',failed?'没有组主':go+' 当组主',failed?'协商失败，未进入入组阶段。':'假设完成安全配置，成员加入后才建立数据路径。',null,'',failed]]];
    }
  }),
  aware:mechanism({
    name:'Wi-Fi Aware',title:'邻近服务发现',term:'Neighbor Awareness Networking',tags:'NAN 发布 订阅 邻近感知 服务发现 NDP',
    intro:'附近一台设备说自己能打印，另一台正在找打印服务。需求对上后，双方还可以另建数据通道。',question:'发现了打印服务，就能把文件发过去吗？',
    options:['名称不符','只做发现','申请通道','申请被拒'],variable:'服务状态',label:'先找服务，再建连接',guide:'灰色还未执行',
    more:['需要先连到同一台路由器吗？','支持 Aware 的设备可直接发现附近服务。实际传文件还需要可用的数据路径和双方支持的应用。'],
    body:'发布者和订阅者按服务名称与匹配条件找到彼此。发现回调与 NAN 数据路径建立分开记录。',ask:'附近有多台设备，多少台能接收文件？',
    adjust:'附近发布者',values:['1 台','2 台','3 台'],fields:['发现匹配','请求','通道'],hint:'发布者提供相同服务。最多选一台申请通道，切换「申请通道」与「申请被拒」看结果。',
    heading:'从服务匹配到数据通道',scope:'附近两台设备发布打印服务。订阅者分别查找投屏或打印，匹配后最多选择一台。',
    example:'两台都发布打印服务，订阅者收到两个匹配结果。若未申请数据通道，文件发送路径仍为零条。',
    check:'分别核对匹配结果、请求和数据路径可用事件。只有发现结果还不足以说明可以传文件。',
    basis:'依据 Wi-Fi Aware 发布、订阅及数据路径的公开接口语义。示例把应用服务与无线链路分开。',refs:['nearby','directGroup'],
    limit:'假设都在发现范围内且匹配过滤器相同，省略发现窗口和并发调度。切到「查数据路径响应」可核对请求与拒绝原因。',
    application:'设备可先用小消息交换服务信息，决定是否需要建立数据路径。发现服务与直连建组有不同的角色和流程。',
    simulate(i,v){
      const n=v+1,requests=+(i>=2),k=+(i===2),refused=i===3;
      return [steps(['发布','打印'],['订阅',i?'打印':'投屏',i?'green':'orange'],['匹配',i?n+' 台':'0 台',i?'blue':'idle'],['数据',refused?'被拒':k?'可传':'未建',refused?'orange':k?'green':'idle']),
        refused?'申请被拒，零条通道':k?'一条通道可用':i?'已找到，未连接':'没有匹配',['订阅的是投屏，附近发布的是打印。','已经收到服务信息，文件通道还没申请。','选一台发起请求，本例对方接受，通道建立成功。','选中的发布者因资源不足拒绝请求。发现结果保留，没有自动改向另一台申请。'][i],
        [i?n:0,requests,k],'发布 '+n+' 台，匹配 '+(i?n:0)+' 台，申请 '+requests+' 条，成功 '+k+' 条。',[
          ['发布','服务设备',n+' 台','在附近发布打印服务名称与服务信息。'],
          ['订阅','查找设备',i?'打印':'投屏',i?'订阅条件匹配，可收到对端标识。':'名称不匹配，找不到目标服务。'],
          ['建通道','双方',refused?'对方拒绝':k?'已建立':'未建立',refused?'对方拒绝本次数据路径请求，仍然可以看到打印服务。':k?'应用选定其中一台，双方完成数据路径建立。':'没有发起连接请求，本例没有用于文件传送的通道。',null,'',refused]]];
    }
  })
};
// These experiments change a second independent input. Compare all values of
// that input for the selected protocol state, rather than replay the steps.
function focusedTrial(p,i,v,m){
  const {btm,pmksa,color,tim,addba,emlsr,wur,dot1x,ehtdup,fils}=extraLessons;
  const view=(guide,diagram,result,reason)=>({label:p.variable+' · '+p.options[i],guide,diagram,result,reason});
  const compare=(head,row)=>labTable([p.adjust,...head],p.values.map((name,j)=>[name,...row(p.run(i,j),j)]),v);
  const stat=(x,n)=>x.stats[n][1];
  if(p===btm)return view('固定手机的决定，只变 B 的回应',
    compare(['请求发给 B','最后记录'],x=>[i===1?'是':i?'未知':'否',stat(x,2)]),
    '目标核验 · '+stat(m,2),i===1?'收到成功的重关联响应才能确认切换。未收到回应时，结果仍待核实。':'选「尝试切换」才会用到目标的实际答复。');
  if(p===pmksa)return view('只比较是否省去完整认证',
    compare(['命中','还需完整 EAP'],x=>[stat(x,1),stat(x,2)]),
    '复用记录 · '+stat(m,1),'本地记录有效、目标记录也匹配时，才能省去完整 EAP，之后仍要握手。');
  if(p===color)return view('同一帧，换成本机的不同颜色',
    compare(['来帧','能否据此认出异网'],x=>[stat(x,1),stat(x,2)==='异色'?'能':'不能']),
    '仅凭颜色 · '+(stat(m,2)==='异色'?'可以区分':'无法区分'),'没启用或恰好同色时，继续看地址等信息。异色也要单独查发射条件。');
  if(p===tim)return view('AID 位独立于组地址提示',
    compare(['单播位','组提示位','距 DTIM'],(x,j)=>[stat(x,0),stat(x,1),p.values[j]+' 格']),
    '单播位 '+stat(m,0)+' · 组提示位 '+stat(m,1),'固定周期为 3。组提示为零可能只是还没有到 DTIM，不能据此判断队列为空。');
  if(p===addba){
    const limit=x=>Math.min(48,Number(stat(x,2))||0);
    return view('同一业务积压 48 帧，起始序号 100',
      compare(['窗口内','窗口外'],x=>i===1?[limit(x),48-limit(x)]:['未生效','—']),
      i===1?'本窗口最多纳入 '+limit(m)+' 帧':'不能按块确认窗口发送',
      i===1?'窗口长度是序号范围。当前从 100 到 '+(99+Number(stat(m,2)))+'，不代表一轮能全部发完。':'没有活动会话，本例回到普通确认。选「接受」比较在途上限。');
  }
  if(p===emlsr){
    const wait=x=>i===2?0:Math.max(0,stat(x,1)-48);
    return view('下一份消息在上一轮结束 48 μs 后到',
      compare(['需要恢复','还要等'],x=>[i===2?'无':stat(x,1)+' μs',wait(x)+' μs']),
      '额外等待 '+wait(m)+' μs',i===2?'没有启动本轮交换，也就没有本次恢复时间。':'剩余等待取恢复预算减 48 μs，最少为零。暂不计下一次竞争。');
  }
  if(p===wur){
    const cost=x=>i===1?parseInt(stat(x,0))*60:0;
    return view('仅估计主无线电的启动能量',
      compare(['启动耗时','启动能量'],x=>[i===1?stat(x,0):'—',cost(x)+' μJ']),
      '额外启动能量 '+cost(m)+' μJ','假定启动功率为 60 mW，乘启动毫秒数就是微焦。未匹配时不启动，低功耗监听仍会耗电。');
  }
  if(p===dot1x){
    const cost=x=>stat(x,0)*12;
    return view('示例每次认证往返 12 ms',
      compare(['已花时间','状态'],x=>[cost(x)+' ms',stat(x,1)]),
      '认证已用 '+cost(m)+' ms','观察了几轮就累加几轮时间。认证是否成功看服务端结果，未计关联和后续握手耗时。');
  }
  if(p===ehtdup)return view('比较相同遮挡下两种放法',
    spectrumCopies(i,v)+labTable(['放法','可见内容','保留比例'],p.options.map((name,j)=>{
      const x=p.run(j,v);return [name,stat(x,1)+' / '+stat(x,0),stat(x,2)];
    }),i),'剩下 '+stat(m,1)+' 份独立内容','重复放的两份 A 只算一份新内容。两半都受扰时，副本也救不回来。');
  if(p===fils){
    const unit=filsUnits[v];
    return view('假设失败后允许从头接入',
      labTable(['路径','尝试','常规','合计'],['常规','快速成功','第一格失败','第二格失败'].map((name,k)=>{
        const {fast,normal,total}=filsBudget(filsPaths[k],v);
        return [name,fast,normal,total+' ms'];
      }),i),'本轮共 '+m.result,'表中均为毫秒。选「回退常规」按第一格失败计算，若第二格才失败，还会再等 '+unit+' ms。');
  }
}
