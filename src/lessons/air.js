// Spectrum, propagation, airtime and MAC delivery.
function channelPlot(a,b) {
  const x=c=>46+(c-1)*24;
  const row=(c,y,color)=>`<rect x="${x(c)-46}" y="${y}" width="96" height="31" rx="4" fill="${color}"/>`+plotLabel(x(c)+2,y+21,'信道 '+c,'white');
  const shared=Math.max(0,96-Math.abs(a-b)*24);
  return lessonPlot('两条 20 MHz 信道，中心间隔 '+Math.abs(a-b)*5+' MHz',
    row(a,3,'#146e60')+row(b,49,'#5264a5')+
    (shared?`<rect x="${x(Math.max(a,b))-46}" y="34" width="${shared}" height="15" fill="#c24e21"/>`:'')+
    plotLine([[3,90],[336,90]],'#abaea3',1)+[1,3,6,8,11].map(n=>plotLabel(x(n),109,2407+n*5)).join(''));
}
function linkBudget(tx,rx,loss,threshold) {
  const down=tx-loss,up=rx-loss;
  return {down,up,margin:Math.min(down,up)-threshold};
}
function pathReading(distance,walls){
  const fs=20*Math.log10(4*Math.PI*distance/.06),wall=6*walls;
  return {fs,wall,power:18-fs-wall};
}
function beaconClock(missed,setting){
  const tu=[50,100,200][setting],interval=tu*1024,elapsed=(missed+1)*interval;
  return {tu,interval,elapsed,ts:1024000+elapsed};
}
// One payload per copy. The extra 50 µs models the per-recipient reply and overhead.
function multicastPlan(mode,members) {
  const single=mode===2,count=single?members:1,to=mode?members:8;
  const send=12000/(single?54:6),reply=single?50:0;
  return {single,count,to,send,reply,total:count*(send+reply)};
}

function meshSchedule(mode,rateIndex) {
  const front=rateIndex+1,hop=1,same=mode===1;
  const rows=[[],[]];
  let end=0;
  for(let j=0;j<3;j++){
    const start=same?end:j*front;
    end=start+front;
    for(let k=start;k<end;k++)rows[0][k]=j+1;
    if(mode){
      end=Math.max(end,rows[1].length)+hop;
      rows[1][end-hop]=j+1;
    }
  }
  return {front,hop,same,rows,end,first:front+(mode?hop:0)};
}
function frameAddresses(mode,terminal) {
  const phone=terminal?'手机乙':'手机甲';
  const route=[['路由器',phone,'电脑'],[phone,'路由器','电脑'],['桥乙','桥甲','电脑',phone]][mode];
  const source=mode===1?'电脑':phone,destination=mode===1?phone:'电脑';
  const names=route.map((name,j)=>{
    const role=name===source?'源':name===destination?'目的':name==='路由器'?'AP':'';
    return [['收','发'][j],role].filter(Boolean).join(' / ');
  });
  return {phone,route,names,source,destination};
}

const airLessons={
  overlap:{introStart:0,
    check:'用两条频带的边界验证交集。若右边界小于左边界，交集按零计算。',
    basis:'IEEE 802.11 的信道编号用于定位中心频率。图中两个矩形的交集只表示名义带宽重叠，真实干扰还取决于发射频谱和接收滤波。',
    application:'看 2.4 GHz 信标时，先找主信道的编号，再核对实际占用宽度。编号 1 与 6 相隔 25 MHz，记录里有两条不同的网络名称并不能替代这个计算。',
    name:'2.4 GHz',title:'信道重叠',term:'Channel Overlap',tags:'2412 2437 2462 1 6 11 频谱 频率间隔',
    intro:'信道编号只标出中心位置。每条信道还要占用中心两边的频率，选了不同的号码也可能挤在一起。',
    question:'号码只差一位就能互不干扰吗？',options:['选 2 号','选 6 号','选 11 号'],
    more:['为什么常听到 1、6、11？','这三个中心相隔至少 25 MHz，适合安排三条 20 MHz 信道。可用编号受地区和设备限制，实际信号在边缘也不会突然消失。'],
    body:'在 2.4 GHz 的 1～11 号范围内，相邻中心相差 5 MHz。取 20 MHz 矩形通带，比较两个频率区间的交集。旧式扩频信号与真实滤波器的形状另计。',
    ask:'移动第一条信道，哪些频率被两家共用？',variable:'邻居信道',adjust:'我的信道',range:[1,11,'号'],setting:1,
    heading:'从中心频率算重叠',scope:'假设可用 1～11 号，第一条固定为 1 号，每条名义宽度 20 MHz。',refs:['rf','mac'],
    example:'1 号中心 2412 MHz，2 号中心 2417 MHz。两段各 20 MHz 的矩形相交 15 MHz。',
    limit:'只算名义交集。真实干扰还取决于接收功率、频谱掩模和同时发送的时间。14 号不套用这个公式。',
    run(i,a){
      const b=[2,6,11][i],fa=2407+5*a,fb=2407+5*b,d=Math.abs(fa-fb),w=Math.max(0,20-d);
      return lessonResult('上面是我家，下面是邻居','横轴 · MHz',channelPlot(a,b),w?'重叠 '+w+' MHz':'两段分开',
        w?'橙色连接的频率两家都在用。'+(d?'号码不同，仍有部分重合。':'两家正好在同一个信道上。'):'两个中心相距 '+d+' MHz，图中两条信道不共用频率。',
        [['我家中心',fa+' MHz'],['邻居中心',fb+' MHz'],['重叠比例',w*5+'%']],
        `中心频率 = 2407 + 5 × 编号。交集宽度 = max(0, 20 − ${d}) = ${w} MHz，除以 20 得 ${w*5}%。`,[
          ['定中心','我家',fa+' MHz','中心两侧各取 10 MHz，范围 '+(fa-10)+'～'+(fa+10)+' MHz。'],
          ['移信道','邻居',fb+' MHz','第二段取 '+(fb-10)+'～'+(fb+10)+' MHz。比较靠右的下界和靠左的上界。'],
          ['求交集','频率范围',w+' MHz',w?'两段有共同范围。同频时还要看能否听到对方。':'边界相接或分开，实际邻道泄漏仍需单独分析。']
        ]);
    }
  },
  budget:{
    ledger:'从两端的接收记录找出短板',
    check:'手机和路由器各有一个接收门限。分别算出余量，较小的那项决定哪个方向先遇到问题。',
    trial(i,loss,m){
      const {ap,phone,down,up,margin}=m.link;
      const signed=x=>(x>0?'+':'')+x+' dB';
      const rows=[['手机收到',down],['路由器收到',up]].map(([label,power])=>{
        const delta=power+80;
        return [label,[[25+Math.min(0,delta),'spacer'],[Math.abs(delta),delta<0?'cost':'gain']],signed(delta)];
      });
      const weak=down===up?'两个方向余量相同':down<up?'下行先到极限':'上行先到极限';
      return scene('距接收门限还差多少','虚线为 0 dB',
        measuredRows(rows,50,-1,25)+trialNote('虚线左边表示还差多少，右边表示还能承受多少损耗。两端门限均取 −80 dBm。')+
        labTable(['方向','发射功率','接收功率'],[['下行',ap+' dBm',down+' dBm'],['上行',phone+' dBm',up+' dBm']]),
        margin<0?'较弱一端还差 '+(-margin)+' dB':margin?'还能多损耗 '+margin+' dB':'刚好达到门限',
        weak+'。保持两端发射功率不变，单向损耗最多允许 '+(loss+margin)+' dB。');
    },
    basis:'链路预算按收发方向分别计算。接收门限应对应具体的物理层格式与速率，本例的 −80 dBm 只用于比较。',
    application:'一次接入包含双向消息。比较手机收到信标时的功率和 AP 收到手机请求时的功率，分别对照各自当前速率的门限。若只有手机日志，就缺上行证据。',
    name:'链路预算',title:'双向收发余量',term:'Link Budget',tags:'发射功率 接收灵敏度 上行 下行 dBm 能搜到连不上',
    intro:'手机能听见路由器，还得让路由器听见自己。两边的发射功率可能不同，任意一边太弱都可能收不到回复。',
    question:'看得到网络，回得去消息吗？',options:['手机小声发','手机大声发'],
    more:['只把路由器功率调大有用吗？','这样可以改善下行，但手机发回去的功率没变。还要分别检查两边的天线、噪声、接收能力和发送速率。'],
    body:'给定速率下，用接收功率减去该端的灵敏度，得到链路余量。两端的发射功率用 dBm 表示，增益、损耗和余量用 dB 表示。这里分别改变两端的发送功率和每个方向的总损耗。',
    ask:'损耗增大时，哪一端先听不清？',variable:'手机发送',adjust:'双向各自的损耗',range:[75,105,'dB'],setting:92,start:0,
    heading:'分别核对两个方向',scope:'AP 发射 20 dBm。两侧门限均设为 −80 dBm，每个方向各损耗 92 dB，天线净增益为零。',refs:['link','mac'],
    example:'AP 发 20 dBm、手机发 10 dBm，损耗各为 92 dB。手机收到 −72 dBm，AP 只收到 −82 dBm。',
    limit:'灵敏度按选定档位假设。正余量也可能遇到干扰或碰撞，不能从一个下行 RSSI 推断上行必能成功。',
    second:['路由器发送',['10 dBm','16 dBm','20 dBm'],2],
    run(i,loss,j=2){
      const ap=[10,16,20][j],tx=i?16:10,{down,up,margin}=linkBudget(ap,tx,loss,-80);
      const result=margin>=0?'双方都能听见':down>=-80?'只有手机听见':up>=-80?'只有路由器听见':'两边都太弱';
      const line=(n,v)=>[n,[[v+' dBm · '+(v>=-80?'达到':'不足'),v>=-80?'green':'orange']]];
      return {...lessonResult('接收门限 −80 dBm','数字越大越强',strip([line('手机收',down),line('路由器收',up)]),result,
        '手机发 '+tx+' dBm，路由器发 '+ap+' dBm。'+(margin<0?'较弱方向还差 '+(-margin)+' dB 才够。':'两个方向都至少有 '+margin+' dB 余量。'),
        [['下行余量',down+80+' dB'],['上行余量',up+80+' dB'],['较小余量',margin+' dB']],
        `下行 ${ap} − ${loss} = ${down} dBm，上行 ${tx} − ${loss} = ${up} dBm。较弱一端的余量 = ${Math.min(up,down)} − (−80) = ${margin} dB。`,[
          ['发公告','AP → 终端',down+' dBm','20 − 92 = −72 dBm，减去 −80 dBm 的门限，还余 8 dB。'],
          ['回消息','终端 → AP',up+' dBm',tx+' − 92 = '+up+' dBm。路由器这端的余量为 '+(up+80)+' dB。',null,'',up< -80],
          ['取短板','双方',margin+' dB',margin<0?'AP 可能听不到应答，发送方等待超时。':'双方都超过或达到门限，再检查干扰与实际确认。']
        ]),link:{ap,phone:tx,down,up,margin}};
    }
  },
  pathloss:{
    ledger:'先找自由空间基准，再叠加墙损',
    check:'比较两次读数时先固定发射功率和频率。距离加倍的额外损耗约为 6.02 dB，墙体损耗需要独立估计。',
    trial(i,d,m){
      const cases=[[d,0],[d,i||1],[2*d,i]];
      const rows=cases.map(([distance,walls])=>{
        const {fs,wall,power}=pathReading(distance,walls);
        return [distance+' m · '+(walls?walls+' 堵墙':'空地'),[[fs,'gain'],[wall,'cost']],concise(power,1)+' dBm'];
      });
      return scene('距离加倍前后','右侧是手机收到的功率',
        measuredRows(rows,100,i?1:0)+trialNote('绿色是传播损耗，橙色是墙损。前两行只改变墙数。最后一行保持选中的墙数，把距离翻倍。'),
        '距离翻倍，再弱 6.02 dB',
        '当前 '+d+' m 收到 '+concise(m.reading.power,1)+' dBm。'+(i?'同一距离下，墙另外挡掉了 '+m.reading.wall+' dB。':'本例加一堵墙损失 6 dB，和距离翻倍很接近。'));
    },
    basis:'自由空间一段按 ITU-R P.525-5 的基本传输损耗计算。墙体的附加损耗由本例另设。',
    application:'把同一位置、同一频率的两次接收值相减可以估算额外损耗。若设备还换了频段或功率，需要先排除这些变化。报文中没有通用的“墙数”字段。',
    name:'路径损耗',title:'距离与穿墙衰减',term:'Path Loss',tags:'穿墙 距离 自由空间 FSPL 衰减 覆盖',
    intro:'信号向四周散开，离得越远，手机分到的就越少。中间再加一道墙，到手机的信号往往会更弱。',
    question:'同一个位置，多一堵墙会怎样？',options:['无墙','一堵墙','两堵墙'],
    more:['一堵墙总会挡掉这么多吗？','这里每堵墙假设损耗 6 dB，便于看变化。墙体材料、厚度、角度和频率都会改变结果，反射还可能增强某些位置的信号。'],
    body:'用自由空间传播作基准，另加每道墙的假定插入损耗。5 GHz 波长取 0.06 m，收发天线各 0 dBi，距离用米，公式中的对数以 10 为底。',
    ask:'距离翻倍和穿墙，各损失多少？',variable:'障碍物',adjust:'起始距离',range:[1,30,'m'],setting:10,
    heading:'先算扩散，再加墙损',scope:'5 GHz 简化直达路径，距离 10 m，发射 18 dBm。每堵墙仅在本例取 6 dB。',refs:['loss','link'],
    example:'10 m 自由空间损耗约 66.42 dB，再过一堵墙共约 72.42 dB。18 dBm 发出，到达约 −54.42 dBm。',
    limit:'自由空间公式适用于远场无遮挡传播。墙损是附加教学假设，未包含衍射、多径、天线方向和人体遮挡。',
    run(i,d){
      const reading=pathReading(d,i),{fs,wall,power}=reading;
      const walls=Array.from({length:i},(_,j)=>`<rect x="${115+j*74}" y="8" width="14" height="74" rx="3" fill="#b95024"/>`).join('');
      const picture=plotLine([[38,45],[302,45]],'#146e60',4)+walls+plotDot(38,45,'#146e60',9)+plotDot(302,45,'#5264a5',9)+plotLabel(38,104,'路由器')+plotLabel(170,104,d+' 米')+plotLabel(302,104,'手机');
      return {...lessonResult('从左往右传','位置不按比例',lessonPlot(i+' 堵墙，距离 '+d+' 米',picture),'收到 '+concise(power,1)+' dBm',
        i?'和同样距离的空地相比，墙又挡掉了 '+wall+' dB。数字越负，收到的信号越弱。':'没有墙也会损失信号，因为能量在传播时散开了。',
        [['空间损耗',concise(fs)+' dB'],['墙损',wall+' dB'],['收到',concise(power)+' dBm']],
        `损耗 = 20 log₁₀(4π × ${d} ÷ 0.06) + ${wall} ≈ ${concise(fs+wall)} dB。用 18 dBm 减去总损耗。`,[
          ['算波长','载波','0.06 m','取光速 3 亿米每秒，除以 50 亿赫兹。'],
          ['算扩散','自由空间',concise(fs)+' dB','代入波长和距离，20 log₁₀(4π × '+d+' ÷ 0.06) ≈ '+concise(fs)+' dB。'],
          ['叠加墙损','接收端',concise(power)+' dBm','从发射功率中减去两项损耗，18 − '+concise(fs)+' − '+wall+' ≈ '+concise(power)+' dBm。']
        ]),reading};
    }
  },
  interference:{
    check:'发送时刻要看路由器的侦听记录，是否解码成功要看手机一端。两种证据不能互相替代。',
    basis:'IEEE 802.11 的 CCA 在发送端判断信道是否繁忙。接收端能否解调还取决于它所在位置的信号与干扰。',
    inactive:i=>i===2?'两条信道已经分开，本例忽略带外能量，邻居远近不影响结果。':'',
    application:'发送端的忙时比例、接收端的解码失败和最终重传是三种证据。即使发射端觉得空闲，接收端周围仍可能有很强的邻居信号。',
    name:'CCI / ACI',title:'同频与邻频干扰',term:'Co-channel / Adjacent-channel Interference',tags:'邻居 同频干扰 邻频干扰 重叠 信道忙',
    intro:'两家用同一条信道，听得见对方时可以排队。频率只重叠一部分，有时听不清对方在说什么，却足以把消息搅乱。',
    question:'邻居也在发，等一等还是撞在一起？',options:['同频','部分重叠','分开'],
    more:['同频就一定能互相避让吗？','两台路由器也可能互相听不见，信号却同时到达同一部手机。反过来，足够强的邻频能量也能触发等待。'],
    body:'分开看发送端的空闲信道评估（CCA）和接收端的信号质量。这里设同频可识别时先等，部分重叠时能量未触发忙判定。两种判定都受功率和接收位置影响。',
    ask:'谁听到了邻居？谁的消息会受影响？',variable:'频率关系',adjust:'邻居的位置',values:['两端都近','只靠近手机','两端都远'],setting:0,
    heading:'收发两端分别判断',scope:'邻居先发 2 格，我家随后要用 2 格。假设我家路由器和手机都能收到邻居的信号，假定邻频干扰足以破坏同时到达的数据。',refs:['rf','mac'],
    example:'邻居占前 2 格。同频且能识别时我家等到第 3 格发送。部分重叠且未检测为忙时，两次发送可能同时开始。',
    limit:'时间格只表示顺序，未画帧间隔和退避。图中碰撞按条件指定，无法仅凭信道号判断解码成败。',
    run(i,v){
      const wait=i===0&&v===0,bad=i<2&&!wait&&v!==2;
      const blank=['','idle'],other=['邻','blue'],mine=['我',bad?'orange':'green'];
      const result=wait?'先等两格':bad?'手机没听清':'两家都发完';
      return lessonResult('示例 · 每格同样长','时间从左到右',strip([['邻居',[other,other,blank,blank]],['我家',wait?[blank,blank,mine,mine]:[mine,mine,blank,blank]],['手机',wait?[blank,blank,'收','到']:bad?[['受','orange'],['扰','orange'],blank,blank]:['收','到',blank,blank]]]),result,
        wait?'路由器能听见同频邻居，等对方说完再发。':bad?'路由器没有等。两份信号同时到达手机，示例中我家的消息要重发。':i===2?'两条信道分开，本例忽略相互泄漏。':'邻居信号很弱，本例里手机仍能听清我家。',
        [['等待',wait?'2 格':'0 格'],['同时发送',wait?'0 格':'2 格'],['首次收到',bad?'0 份':'1 份']],
        `本轮时间 = 等待 ${wait?2:0} 格 + 发送 2 格 = ${wait?4:2} 格。${bad?'还要另算重传。':'只计首次发送。'}`,[
          ['听信道','邻居 → AP',wait?'检测为忙':'本例未阻止发送','同频时检查可识别信号，其他能量也可能触发 CCA。'],
          ['定时段','发送方',wait?'第 3 格':'第 1 格','只有检测到忙并推迟，才能避开这里给出的两个时格。'],
          ['看结果','手机',bad?'解码失败':'解码成功','看收到的数据和确认。发射端的忙闲记录不能单独证明手机收到了什么。',null,'',bad]
        ]);
    }
  },
  fairness:{
    check:'先核对两端的占用时间之和，再数交付了几份。比较吞吐时，两种策略要使用相同的观察时长。',
    basis:'这里比较 USENIX ATC 2017 论文讨论的空口调度思路。每台分到一半时长是示例策略，协议没有为每台设备保证固定份额。',
    application:'按接收设备累加实际发送时长，再分别对照成功交付的字节数。只统计帧数会漏掉低速数据和重传占用的额外时间。调度策略本身不能从一份信标确定。',
    name:'空口公平',title:'按发送时间分配',term:'Airtime Fairness',tags:'慢设备 拖慢 时间公平 慢终端 多设备抢网 调度',
    intro:'同样一份数据，远处的手机可能要多占好几倍时间。路由器可以按占用时间来分配发送机会，让另一台也有时间收数据。',
    question:'各发一样多，和各用一半时间，差多少？',options:['份数相同','时间相同'],
    more:['这样做每台手机都会更快吗？','总吞吐量可能上升，慢设备分到的份数却会减少。这个例子比较两种下行调度策略，实际产品也可按业务设置权重。'],
    body:'下行队列持续有数据。固定总时间和每份长度，用各自速率把份数换成占用时间，再对比每台终端收到的有效数据。空口调度策略没有统一的必选开关。',
    variable:'分配依据',ask:'在 24 毫秒内，两台各能收到多少？',adjust:'慢设备速率',values:['2 Mbps','3 Mbps','6 Mbps'],setting:0,
    heading:'把每份数据换成占用时间',scope:'每份 1500 B，快端 6 Mbps，慢端 2 Mbps。比较连续 24 ms 的完整数据份数。',refs:['fair','mac'],
    example:'每份 12,000 比特。快端用 2 ms，慢端用 6 ms。等时分配各用 12 ms，快端收到 6 份，慢端收到 2 份。',
    limit:'两队列始终有数据，忽略协议开销。所选速率下两种分法都能用完 24 ms。等时策略由调度器决定。',
    run(i,v){
      const slow=[2,3,6][v],t=12/slow,pairs=24/(2+t);
      const a=i?6:pairs,b=i?12/t:pairs;
      const units=(n,w,tone,label)=>Array.from({length:n},()=>[label,tone,w]);
      return {fast:a,slow:b,...lessonResult('共 24 毫秒 · 一块一份','宽度表示时长',
        strip([['', [...units(a,2,'green','快'),...units(b,t,'blue','慢')]]],'compact'),
        '共收到 '+(a+b)+' 份',`快设备收到 ${a} 份，慢设备收到 ${b} 份。${t===2?'两台一样快，两种分法在这里结果相同。':i?'慢设备用的时间有限，快设备能多收几份。':'得给每台都留够发完一份的时间。'}`,
        [['快端占用',a*2+' ms'],['慢端占用',b*t+' ms'],['合计速率',(a+b)/2+' Mbps']],
        `每份 12 kbit，各需 12 ÷ 6 = 2 ms、12 ÷ ${slow} = ${t} ms。${i?'各分 12 ms，按整份向下取整。':'每对用 '+(2+t)+' ms，只装完整的对。'}总速率 = ${a+b} × 12 kbit ÷ 24 ms。`,[
          ['算一份','快端 / 慢端','2 / '+t+' ms','字节乘八换成比特，分别除以链路速率。'],
          ['分时间','下行队列',a*2+' / '+b*t+' ms',i?'固定每台 12 毫秒，用各自占用时间去除。':'先算完整对数，再把能容纳的份数分给两台。'],
          ['核交付','两台合计',(a+b)*12+' kbit','两种安排都用完 24 ms。把各自交付的不同份数相加，再除以相同观察时间。']
        ])};
    }
  },
  mesh:{
    ledger:'核对转发位置和最后一份的到达时间',
    check:'地址能标明无线这一跳交给谁。两跳是否同时工作，还要把各自的收发时间对齐。',
    trial(i,v,m){
      const rows=this.values.map((rate,j)=>{
        const {end,first}=meshSchedule(i,j);
        return [rate,[[first,'gain'],[end-first,'extra']],end+' ms'];
      });
      const {first,front}=meshSchedule(i,v);
      return scene('同样连发三份，改变手机这段的速率','每份 1500 B',
        measuredRows(rows,9,v)+trialNote('绿色到第一份送达为止，蓝色是等其余两份的时间。'+(i?'回程固定为 12 Mbps。':'直连省去了回程。')),
        '有效速率 '+m.stats[2][1],'第一份等 '+first+' ms，三份用 '+m.result+'。'+(i===1?'同频时，每份都要等两段依次发完。':i?'回程可与下一份重叠，后面每隔 '+front+' ms 到一份。':'手机每隔 '+front+' ms 送到一份。'));
    },
    basis:'四地址数据帧可对照 IEEE 802.11-2020 第 9.2.4 和 9.3.2.1 节。回程是否占用同一信道，还需查实际的收发安排。',
    application:'沿每一跳读发送和接收地址，区分接入与回程。判断两段传输能否重叠还要核对频道、收发资源和时间。走四地址桥接不意味着一定使用某种 Mesh 标准。',
    wire:true,name:'Mesh',title:'无线回程与多跳转发',term:'Wireless Mesh Backhaul',tags:'无线回传 中继 组网 子路由 回程 组网降速 有线回程',
    intro:'手机连到最近的节点后，数据还得从这个节点送回主路由。两段路如果共用一个无线频道，同一份数据就要排两次队。',
    question:'多加一个节点，时间花在哪里？',options:['直连','同频接力','异频回程','有线回程'],
    introScene(i){
      const devices=[['phone','手机'],['router','主路由']];
      const links=[['信道 A','radio']];
      if(i){
        devices.splice(1,0,['router','节点']);
        links.push([null,['信道 A','radio'],['信道 B','second'],['网线','cable']][i]);
      }
      const path=devicePath(['手机直达主路由','手机与节点共用同一信道','节点用另一频段转发','节点用网线转发'][i],devices,links);
      const schedules=this.options.map((_,j)=>meshSchedule(j,this.setting));
      const clock=Array.from({length:Math.max(...schedules.map(s=>s.end))},(_,j)=>j+1);
      const rows=schedules.map(({rows:[phone,node],end},j)=>{
        const part=(n,sender)=>n?`<span class="${['','green','blue','orange'][n]}" aria-label="${sender}发第 ${n} 份">${n}</span>`:'<span class="idle">–</span>';
        const cells=clock.map((_,k)=>[part(phone[k],'手机')+(j?part(node[k],'节点'):''),'relay-slot']);
        return [this.options[j],[[j?'手机发<br>节点发':'手机发','relay-source'],...cells],end+' ms'];
      });
      const chart=path+scenarioTable(i,'每格 1 毫秒，同一列的两行可以同时发不同的消息',
        ['方式','发送方',...clock],rows,'relay-chart');
      const {result,reason}=this.run(i,this.setting);
      return scene('每列 1 毫秒 · 色块里的数字是消息编号','上下色块对齐，表示两段同时发送',chart,result,
        i===3?'这里假设网线和另一频段的回程一样快。第 2 毫秒，节点用网线转发第 1 份，同时接收第 2 份，所以同样只用 4 毫秒。':
        i===2?'第 2 毫秒，节点用另一频段转发第 1 份，同时接收第 2 份。三份消息只需 4 毫秒，比同频接力少 2 毫秒。':reason);
    },
    more:['加一个节点，速度一定减半吗？','只有两跳等速、同频串行且忽略开销时，才得到这个比例。独立回程能让连续的不同报文重叠传输。节点若能显著改善弱信号，也可能让连接更快。'],
    body:'前传连接终端，回程连接节点。比较同频单射频的收后再发和不同资源上的流水转发。独立回程可以用另一频段或有线连接。Mesh 的路径选择与手机漫游是两件事。',
    variable:'连接方式',ask:'手机这段慢一半，首份和末份各要等多久？',adjust:'手机这段的速率',values:['12 Mbps','6 Mbps'],setting:0,
    heading:'逐跳核对转发和到达时刻',scope:'手机有三份 1500 B 报文。每跳均按 12 Mbps，收完一份再转发。独立回程允许重叠传不同报文。',refs:['mesh','mac','address'],
    example:'每段每份 1 ms。三份直连共 3 ms，同频串行 6 ms，独立等速回程首份需 2 ms，随后每毫秒完成一份，共 4 ms。',
    limit:'端到端只计有效数据一次。省略争用、确认、排队与处理。不同频段并行要求设备和干扰条件允许，不把所有 Mesh 都视为同一种协议。',
    run(i,v){
      const {first,front,hop,same,rows,end}=meshSchedule(i,v);
      const slots=row=>Array.from({length:end},(_,j)=>row[j]?[row[j],['','green','blue','orange'][row[j]]]:['','idle']);
      return lessonResult('每格 1 毫秒 · 数字是消息编号','时间从左到右',
        strip([[i?'到节点':'到主路由',slots(rows[0])],...(i?[[same?'同频转发':i===3?'有线转发':'异频转发',slots(rows[1])]]:[])],'compact'),
        end+' 毫秒送完',!i?'手机直接交给主路由，每份只发一次。':same?'节点得先收、再转发，两段不能同时占用这条信道。':(i===3?'网线':'另一频段')+'转发上一份时，节点能接收下一份。第一份仍要走两跳。',
        [['走几跳',i?'2 跳':'1 跳'],['首份到达',first+' ms'],['有效速率',concise(36/end)+' Mbps']],
        (i===0?'3 × '+front:same?`3 × (${front} + 1)`:`${front} + 1 + 2 × max(${front}, 1)`)+' = '+end+' ms。总共 36 kbit，除以总时长得到有效速率。',[
          ['第一跳','手机 → 接入点','每份 '+front+' ms',`1500 × 8 ÷ ${12/front} = ${front*1000} μs。先确定无线传输占多久。`],
          ['再转发','中间节点',i?'每份 '+hop+' ms':'无需转发',i===3?'此处用网线回程，不能拿无线四地址帧作证。':i?'单独用四地址桥接帧说明下一跳地址的变化，短载荷不用于计算。':'直连只有一段无线发送。',i&&i!==3?['data','bridge']:null,'ra'],
          ['看末份','主路由',end+' ms',same?'逐份加上每次接收和转发的时间。':'核对最后一份到达的时刻，重叠段不能重复计时。']
        ]);
    }
  },
  retry:{
    check:'把首发和补发的发送地址、序号、分片号对齐，再看 Retry 位。只有接收端日志能确认是否重复交付。',
    basis:'IEEE 802.11-2020 第 9.2.4 节说明帧头各字段，第 9.3.1.4 节给出 ACK 格式。这里用接收端日志确认是否重复交付。',
    inactive:i=>!i?'第一次就收到确认，不需要补发。换成丢数据或丢回话，再看补发的作用。':'',
    application:'先匹配发送地址、分片号和序号，再看 Retry 位及接收日志。如果只有发送端的两次记录，既无法证明首份送到，也无法证明同一条消息被交付两次。',
    wire:true,name:'ACK',title:'单帧确认与重传去重',term:'Acknowledgment & Duplicate Detection',tags:'确认丢失 Retry Sequence Control 重发 ACK 超时 数据丢包 重复帧',
    intro:'发完消息没听到“收到”，有可能消息丢了，也有可能只是回话丢了。再发一次时，接收方会检查这份消息是否已经交过。',
    question:'同一份消息发两次，会收到两份吗？',options:['正常','数据丢了','回话丢了'],start:2,
    more:['只看发送端能知道丢了什么吗？','两种情况都会等不到确认。还得检查接收方有没有看到原帧和重传帧。只看重传标志也无法判断上一份有没有交付。'],
    body:'普通单播数据采用逐帧确认。超时重传保留序号和分片号，设置 Retry。接收端结合发送地址、序列控制和重复检测上下文来判断。这里只看同一发送方的非 QoS、无分片业务。',
    variable:'第一次交换',ask:'改变确认结果，分别统计发送和交付次数',adjust:'最多发送',values:['只发一次','允许补发'],setting:1,
    heading:'发送、超时、去重与确认',scope:'序号 37，分片号 0。最多发两次，假定第二次交换成功。选中丢失的步骤时只显示日志。',refs:['mac','address'],
    example:'首帧已交付但 ACK 丢失。重发的 Frame Control 为 08 09，序列控制仍为 50 02，第二次收到相同内容时只确认，不再交付。',
    limit:'普通 ACK 自身没有数据序号。按时序和接收地址配对。这里未建模 QoS 重排、序号回绕、聚合与 Block ACK。',
    run(i,v){
      const retry=!!i&&!!v,delivered=i!==1||retry,ack=!i||retry;
      const trace=[
        ['首发','终端 → AP','序号 37','第一次发出，Retry 为 0。序列控制高 12 位编码 37，低 4 位为 0。',['data','up'],'seq'],
        ['等回话','AP → 终端',i?'确认超时':'收到 ACK',i===1?'AP 没有数据可确认。发送端只能观察到超时。':i===2?'AP 已交付并发出 ACK，终端没有收到。此处没有收到的字节。':'接收地址指向原发送方，发送端结束等待。',i?null:['ack'],'ra',!!i]
      ];
      if(retry)trace.push(['补发','终端 → AP','Retry = 1','重传标志在 B11。两次帧的发送地址和序列控制相同。',['data','retry'],'fc'],
        ['再确认','AP → 终端','ACK',i===2?'AP 认出是已交付的同一份消息，只回确认。':'此前没收过，本次交付并回确认。',['ack'],'ra']);
      trace.push(['交付','上层',Number(delivered)+' 份',ack?'发送方已得到确认。':'终端没有得到确认，仍要查 AP 侧是否交付。']);
      return lessonResult('一份消息 · 左到右','✓ 收到　× 丢失',strip([
        ['消息',[i===1?['×','orange']:'✓',...(retry?[['再发','blue']]:[])]],
        ['回话',[!i?'✓':i===2?['×','orange']:['没发','idle'],...(retry?['✓']:[])]]
      ]),'交付 '+Number(delivered)+' 份',!i?'发一次就收到了确认。':i===2?(retry?'路由器认出了重复消息，仍回话，只交付一次。':'消息已经交付，发件人却不知道。'):retry?'第一次没收到，靠第二次补上。':'没有重试机会，这份消息没送到。',
      [['发送',1+Number(retry)+' 次'],['收到确认',ack?'1 次':'0 次'],['重复丢弃',retry&&i===2?'1 次':'0 次']],
      `收到的数据帧 ${Number(i!==1)+Number(retry)} 份，减去重复帧 ${Number(i===2&&retry)} 份，实际交付 ${Number(delivered)} 份。`,trace);
    }
  },
  macaddr:{
    check:'先从方向位判断地址布局，再对照偏移 4 和 10 处的收发者。两个方向位都置位时，还要检查第四地址。',
    basis:'IEEE 802.11-2020 第 9.2.4 和 9.3.2.1 节给出帧头字段与数据帧格式。先读两个方向位，才能确定地址各自的用途。',
    application:'抓住两层关系。地址一和二先标出无线收发者，再按两个方向位找数据的目的和来源。四地址帧的第四地址在序列控制后面，不与前三个地址连续排列。',
    wire:true,name:'MAC 地址',title:'三地址与四地址帧',term:'MAC Addressing · To DS / From DS',tags:'RA TA SA DA BSSID 4addr 四地址 三地址 无线桥接 DS',
    intro:'手机发给电脑的消息，可能先交给路由器。无线帧既要写这一跳谁收、谁发，也要能找到这份数据原本的来源和目的地。',
    question:'这一跳交给谁，最终又要给谁？',options:['手机上传','手机下载','桥接转发'],start:0,
    introScene(i){
      const {phone,route}=frameAddresses(i,this.setting);
      const devices=[['phone',phone],['router','路由器'],['screen','电脑']];
      const wireless=['这一跳','radio'],next=['','later'];
      const links=[wireless,next];
      if(i===2){
        devices.splice(1,1,['router','桥甲'],['router','桥乙']);
        links.unshift(next);
      }
      const order=devices.map(([,name])=>name);
      if(i===1)order.reverse();
      const path=devicePath(order.join(' → ')+'。无线这一跳由'+route[1]+'发给'+route[0],devices,links,i===1);
      const rows=this.options.map((label,j)=>{
        const {route,source,destination}=frameAddresses(j,this.setting);
        const cells=route.map((name,k)=>{
          const endpoint=name===source?'起点':name===destination?'终点':'';
          return [name+(endpoint?'<small>'+endpoint+'</small>':''),k===0?'green':k===1?'blue':'awake'];
        });
        if(cells.length===3)cells.push(['–','idle']);
        return [label,cells];
      });
      const chart=path+scenarioTable(i,'地址 1 和 2 属于本次无线传输，起点和终点属于原始数据',
        ['传送方向','地址 1<small>这跳收</small>','地址 2<small>这跳发</small>','地址 3','地址 4'],rows,'address-chart');
      const {result,reason}=this.run(i,this.setting);
      return scene('沿箭头看消息往哪走','彩色箭头标出这次无线传输',chart,result,reason);
    },
    more:['四个地址一定代表 Mesh 吗？','四地址说明这一跳的收发者可以与原始来源、目的地分开。还要看帧格式、网络角色和是否有 Mesh Control，不能只按地址数判断组网方式。'],
    body:'在普通基础网络中，Frame Control 的 To DS、From DS 两位决定 Address 1～4 的含义。RA、TA 是本次无线跳的接收者和发送者，DA、SA 是目的与源。这里省略 QoS 与聚合。',
    variable:'传送方向',ask:'调换方向或终端，地址跟着谁走？',adjust:'终端',values:['手机甲','手机乙'],setting:0,
    heading:'从方向位定位收发地址',scope:'非 QoS 数据帧，手机甲末字节 02，AP 为 01，电脑为 09，另一桥为 03。桥接示例使用普通四地址帧。',refs:['mac','address'],
    example:'上传方向 To DS 为 1、From DS 为 0。地址一是 AP，地址二是手机，地址三是电脑。帧头 24 B，四地址时再加 6 B。',
    limit:'管理帧和控制帧有各自的布局。这里没有外层隧道或 Mesh 地址扩展。MAC 地址按线上的六个字节读，不做整数翻转。',
    run(i,v){
      const {phone,route,names}=frameAddresses(i,v);
      const model=['up','down','bridge'][i],bits=['1 / 0','0 / 1','1 / 1'][i];
      const fields=route.map((name,j)=>['地址 '+(j+1),name,names[j]]);
      return lessonResult('从地址一开始读','按帧头顺序',lessonTable(['字段','写的是谁','作用'],fields),
        i===2?'桥乙先收，电脑最终收':i?'这一跳直接交给手机':'路由器先收，电脑最终收',
        [phone+'把数据交给路由器。电脑的地址还得写在第三格。','路由器发给'+phone+'，第三格保留最早发出数据的电脑地址。','两座桥各用一格，还要两格分别记下电脑和'+phone+'。'][i],
        [['To / From DS',bits],['地址个数',route.length+' 个'],['帧头',route.length===4?'30 B':'24 B']],
        `方向位（B8 / B9）= ${bits}。帧控制、Duration 和序列控制共 6 B，加上 ${route.length} × 6 B 地址。`,[
          ['查方向','帧控制',bits,'帧偏移 1 的低两位给出 To DS 和 From DS。',['data',model],'fc'],
          ['查这一跳','无线发送',route[1]+' → '+route[0],'偏移 4 和 10 各 6 B，分别是接收者、发送者。',['data',model],'ra'],
          ['找端点','原始数据',i===1?'电脑 → '+phone:phone+' → 电脑','偏移 16 是第三地址。'+(i===2?'序列控制后，偏移 24 另有源地址。':'第三地址随方向表示来源或目的地。'),['data',model],i===2?'fourth':'third']
        ]);
    }
  },
  multicast:{
    ledger:'由接收地址判断谁会回 ACK',
    check:'先确认下行使用组地址还是单台设备的地址。没有逐台 ACK 时，不能据此认定全组都收到了消息。',
    trial(i,v,m){
      const n=i?v:8,shared=multicastPlan(i?1:0,n),copies=multicastPlan(2,n);
      const extra=copies.total-shared.total;
      const threshold=Math.floor(shared.total/multicastPlan(2,1).total)+1;
      const group=i?'组播':'广播';
      const times=Array.from({length:8},(_,k)=>multicastPlan(2,k+1).total);
      const bars=times.map((total,k)=>{
        const x=23+42*k,h=total/20,selected=k+1===n;
        return '<rect x="'+(x-12)+'" y="'+(135-h)+'" width="24" height="'+h+'" rx="2" fill="'+
          (selected?'#b43c0c':'#9eb7b1')+'"/>'+plotLabel(x,155,k+1,selected?'#b43c0c':'#343833');
      }).join('');
      const y=135-shared.total/20;
      const graph=bars+plotLine([[3,y],[337,y]],'#146e60',2)+plotLabel(5,y-7,group+' '+shared.total+' μs','#146e60','start');
      return scene('逐台单播用时随人数增加',this.options[i]+' · '+m.result,
        lessonPlot('逐台发送给 1 到 8 台分别用时约 '+times.map(Math.round).join('、')+' 微秒',graph,166)+
        trialNote('横轴是设备数。橙柱表示给 '+n+' 台逐个发，约 '+Math.round(copies.total)+' μs。绿线是发一份'+group+'的用时。每份 1500 B。'),
        '逐台发'+(extra>0?'多用':'少用')+'约 '+Math.round(Math.abs(extra))+' μs',
        '本例单播用 54 Mbps，'+group+'用 6 Mbps。从第 '+threshold+' 台开始，单播总时间超过一次'+group+'。');
    },
    basis:'普通组播的确认和速率限制见 RFC 9119 第 3.1 节，二层组播转单播见第 4.6.2 节。实际产品选择的速率可不同。',
    inactive:i=>!i?'广播发给全部 8 台。选择组播或逐个单播，才能改变组内人数。':'',
    application:'看同一段空口上的接收地址。上行把组消息交给 AP 时，这一跳仍可能是单播。下行若改为逐台发，需按实际副本、速率和确认重新计时。',
    wire:true,name:'组播',title:'单播、广播与组播',term:'Unicast / Broadcast / Multicast',tags:'一对多 全网发送 组播转单播 multicast to unicast DTIM',
    intro:'有些消息要交给所有设备，有些只给订阅的一组。路由器可以在空中只发一份，也可以给组里的每台设备单独发，分别等确认。',
    question:'同一段消息，发一次总是更快吗？',options:['全体广播','小组组播','逐个单播'],
    introScene(i){
      const rows=this.options.map((label,j)=>{
        const {single,count,to,send,reply}=multicastPlan(j,this.setting);
        const parts=single?Array.from({length:count},(_,k)=>[[send,'blue',k+1],[reply,'orange','']]).flat():
          [[send,'blue','1 份给 '+to+' 台']];
        return [label,parts,single?'给 '+to+' 台各发一份，每次发送后等确认':'发一份给 '+to+' 台，不逐台确认'];
      });
      const chart=durationChart(i,'广播、组播与逐个单播的总用时','μs',rows,
        [['blue','发送数据'],['orange','确认等开销，每台 50 微秒']]);
      const {result,reason}=this.run(i,this.setting);
      return scene('同一条 1500 字节的消息','广播和组播 6 Mbps，单播 54 Mbps',chart,result,
        i===2?'单播给 3 台就发 3 份，每发一份都等确认。这里单播速率高，三次加起来仍比一次组播快。':i?'组里 3 台共收一份。组播只发一次，但这里传得慢，用时反而比逐个单播长。':reason);
    },
    more:['一次组播能知道每台都收到了吗？','常规组地址发送不逐台等 ACK。这里逐个单播能换来逐台确认，代价是成员越多，重复发送越多。可靠组播扩展另有机制。'],
    body:'基础设施下行。广播地址全为 FF，组播示例首字节 01 的最低位为 1，单播地址该位为 0。普通组地址传输不按接收者逐一确认。组播转单播是一种实现选择。',
    ask:'改变小组人数，什么时候逐个发更费时？',variable:'发送对象',adjust:'组内人数',range:[1,8,'台'],setting:3,
    heading:'从接收地址查到确认方式',scope:'共 8 台，3 台订阅。每份 1500 B，组地址发送 6 Mbps，单播 54 Mbps，假定每次单播另花 50 μs。',refs:['multicast','mac'],
    example:'组播净数据 12000 ÷ 6 = 2000 μs。发给三台的单播时间为 3 × (12000 ÷ 54 + 50) ≈ 816.67 μs。',
    limit:'固定速率只作比较，未计共同前导、争用、节能缓存与重传。广播的交付对象比本例组播更广，不能互换用途。',
    run(i,v){
      const {single,count,to,total}=multicastPlan(i,v);
      const frame=['broadcast','group','down'][i];
      return lessonResult('假设每台都听清','每格一台',strip([['接收',Array.from({length:8},(_,j)=>j<to?[j+1,single?'blue':'green']:['–','idle'])],
        ['确认',Array.from({length:8},(_,j)=>single&&j<v?'✓':['–','idle'])]],'compact'),count+' 次约 '+Math.round(total)+' 微秒',
        single?'逐个发，每份传得快，但每台都要占用一次发送和确认时间。':i?'整组共用一份，按例中较低的速度发。组外设备不交付这条组消息。':'全体都是接收对象，路由器不用给每台分别发一遍。',
        [['接收目标',to+' 台'],['空中副本',count+' 份'],['普通 ACK',single?v+' 次':'0 次']],
        `组地址发送 12000 ÷ 6 = 2000 μs。逐台发用 ${to} × (12000 ÷ 54 + 50) ≈ ${concise(multicastPlan(2,to).total)} μs，含每台 50 μs 的确认等开销。`,[
          ['看地址','AP → 终端',['全 FF','01 开头','02 开头'][i],'先读地址一的第一个字节，再看最低位。示例报文只用于认地址，短载荷不用于计时。',['data',frame],'ra'],
          ['数发送','AP',count+' 份',single?'每个接收者有一份独立的单播。':'同一空中副本可能由多台接收。'],
          ['查确认','接收方',single?'逐台回复':'无普通 ACK',single?'图示第一台发回的 ACK。可据各次确认判断是否重试。':'无逐台确认不等于所有设备都成功。',single?['ack','ap']:null,'ra']
        ]);
    }
  },
  tsf:{
    ledger:'从同一 BSSID 的两帧核对时钟',
    check:'先把间隔从 TU 换算成微秒，再用两次 Timestamp 之差核对周期数。实际信标可能延后，时间差只能提供线索。',
    trial(i,v,m){
      const rows=this.values.map((label,j)=>{
        const {interval,elapsed}=beaconClock(i,j);
        return [label,[...Array.from({length:i},()=>[interval,'missed']),[interval,'gain']],concise(elapsed/1000)+' ms'];
      });
      return scene('漏听次数相同，换三种信标间隔','从上次听到时开始算',
        measuredRows(rows,614400,v)+trialNote('斜纹表示漏听的周期，绿色是到下次听见的最后一个周期。1 TU 等于 1.024 ms。'),
        '下次时间戳为 '+m.clock.ts.toLocaleString('en-US')+' μs',
        '从 1,024,000 μs 起，经过 '+(i+1)+' 个 '+this.values[v]+' 周期。示例忽略信道忙引起的推迟。');
    },
    basis:'IEEE 802.11-2020 第 9.3.3.2 节给出信标格式。Timestamp 以微秒计，Beacon Interval 以 TU 计，换算后才能比较。',
    application:'从同一 BSSID 的连续信标取时间戳差，比较它与信标间隔的倍数。若差值接近两个周期，仍要区分接收端漏听与发送端推迟。不要把间隔字段直接读成毫秒。',
    wire:true,name:'Beacon',title:'信标与 TSF 时钟同步',term:'Beacon & Timing Synchronization Function',tags:'信标间隔 时间戳 时钟同步 TBTT TU 周期 广播',
    intro:'路由器隔一阵就广播一次网络信息，还带上自己的时间。手机睡醒时可以根据上次听见的时间和公告间隔，估算下一次该什么时候听。',
    question:'错过一次公告，下次什么时候听？',options:['每次都听到','漏听一次','漏听两次'],
    introScene(i){
      const {result,reason}=this.run(i,this.setting);
      const times=Array.from({length:3},(_,k)=>concise(beaconClock(k,this.setting).elapsed/1000));
      const rows=this.options.map((name,k)=>[k?name:'正常',[['起点','signal'],...times.map((_,j)=>
        j<k?['漏听','lost']:j===k?['再收到','pass']:['—','silent'])]]);
      return scene('路由器每 100 TU 发一次信标','从上次收到算起，单位为毫秒',
        scenarioTable(i,'同一时间轴上的三种监听结果',['手机','0',...times],rows,'slot-map'),result,
        reason+'图中只标到下次收到为止，假设信标准时发出。');
    },
    more:['到了约定时间一定能听见吗？','目标发送时刻到了，信道仍可能被占用。信标要等到能发时才出现，时间戳记录发送侧的时钟，不能只靠一次间隔断定丢了几帧。'],
    body:'基础设施网络用信标的 Timestamp 和 Beacon Interval 维护共同时间参考。TSF 以微秒计数，目标信标发送时间 TBTT 按间隔排列。示例以首次听见的 TBTT 为相对零点。',
    variable:'监听结果',ask:'换一个信标间隔，多久再次听到？',adjust:'信标间隔',values:['50 TU','100 TU','200 TU'],setting:1,
    heading:'核对两次信标的时间戳和间隔',scope:'信标间隔 100 TU，从 TSF 1,024,000 μs 起算，无争用延迟，时钟不漂移。',refs:['beacon','mac','address'],
    example:'间隔字段 64 00 按小端读出 100 TU。漏听一次，再次收到时相隔 204,800 μs，TSF 为 1,228,800 μs。',
    limit:'这里的参考点恰在目标边界，省略发送排队和传播延迟。TSF 是本网络时基，不能直接换成日历时间。',
    run(i,v){
      const clock=beaconClock(i,v),{tu,interval:d,elapsed:total,ts}=clock;
      return {...lessonResult('每格一次公告机会','从左到右',strip([['路由器',['发','发','发','发']],['手机',Array.from({length:4},(_,j)=>!j?'起点':j<=i?['错过','orange']:j===i+1?['听到','blue']:['–','idle'])]]),
        concise(total/1000)+' 毫秒后再听到',i?'两次听到之间隔了 '+(i+1)+' 个周期。手机漏听时，路由器的时钟也一直往前走。':'这次没有漏听。过一个周期，手机就听到了下一次公告。',
        [['一个周期',d+' μs'],['经过周期',i+1+' 个'],['下次时间戳',ts+' μs']],
        `1 TU = 1024 μs。1,024,000 + ${i+1} × ${tu} × 1024 = ${ts} μs。`,[
          ['读时间','AP → 全部','1,024,000 μs','偏移 24～31 是 8 B 小端 TSF。以这次收到的信标为参考。',['beacon',0],'tsf'],
          ['读间隔','信标主体',tu+' TU','偏移 32～33 按 TU 解释。目标间隔乘 1024 才是微秒。',['beacon',0],'interval'],
          ['再监听','终端',i?'漏听 '+i+' 次':'按时听见',i?'漏掉的机会没有接收字节，沿用本地计时继续监听。':'经过一个目标间隔重新监听。',null,'',!!i],
          ['核时间','AP → 全部',ts+' μs',ts+' − 1,024,000 = '+total+' μs。除以 '+d+' μs，恰好经过 '+(i+1)+' 个周期。',['beacon',i+1],'tsf']
        ]),clock};
    }
  }
};
function acsChoice(environment){
  const loads=[[71,22,48],[15,81,36],[40,62,16]][environment],channels=[1,6,11];
  const busy=Math.min(...loads),index=loads.indexOf(busy);
  return {loads,channels,index,busy,channel:channels[index]};
}
