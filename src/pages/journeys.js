// Story IDs are stable across changes to the order of the catalogue.
const journeyGroups=[
  ['网络发现与连接','connect find6 security roam'],
  ['数据发送与调度','send upload downlink recover voice group'],
  ['无线信号与速率','encode receive antennas rate speed adapt'],
  ['频谱与可靠性','channel reuse links holes sleep delay'],
  ['组网与定位','mesh coverage locate']
];
function journey(id,title,tag,subjects,intro,first,second,note,model,initial=[0,0]){
  storyDefs.push({id,title,tag,icon:subjects.split(' ')[0],subjects,intro,
    controls:[first.split('|'),second.split('|')],note,model,initial});
}
function tour(figure,caption,result,...events){
  const list=events.map(([topic,title,from,to,event,why,fail])=>storyStep(title,from,to,event,why,topic,!!fail));
  return {list,figure,caption,result};
}
function journeyBars(rows,active,unit,max){
  const totals=rows.map(([,parts])=>parts.reduce((a,b)=>a+b,0));
  return measuredRows(rows.map(([name,parts],j)=>[name,parts.map((x,k)=>[x,['extra','gain','cost','fixed'][k]]),concise(totals[j],2)+' '+unit]),max||Math.max(1,...totals),active);
}
function journeyTable(head,rows,active){
  return storyMatrix(head,rows.map(([label,...values])=>[label,...values.map(x=>Array.isArray(x)?x:[x])]),active);
}
function ticks(rows,active){
  return '<div class="journey-grid">'+rows.map(([s,items],i)=>'<div class="journey-line" aria-current="'+(i===active)+'"><b>'+s+'</b>'+items.map(x=>{
    const [label,tone]=Array.isArray(x)?x:[x,x==='·'?'idle':'on'];
    return '<span class="'+tone+'">'+label+'</span>';
  }).join('')+'</div>').join('')+'</div>';
}
const lit=(text,ok)=>[text,ok?'ok':'bad'];
function routeSketch(pos,left,right){
  return '<div class="journey-space"><b>'+icon('router',26)+left+'</b><div><i style="left:'+pos+'%">'+icon('phone',27)+'</i></div><b>'+icon('router',26)+right+'</b></div>';
}
journey('roam','走到隔壁，通话会断吗？','扫描、选站与重新接入','roam neighbor btm ft pmksa',
  '带着手机从会议室走向走廊。比较缩短扫描和加快重新接入，看看哪一步用完了语音缓冲。',
  '手机位置|靠近 A|门口|靠近 B','切换策略|普通|k + v|k + v + r|k + v + 缓存',
  '假设低于 −70 dBm 触发，终端采纳 BTM。八条或两条信道各听 6 ms，选择需 8 或 3 ms，另计 4 ms 恢复。接入取 40、8 或 18 ms，缓存只在已访问过 B 且匹配时使用。语音缓冲 40 ms。',
  (p,m)=>{
    const a=[-45,-72,-81][p],b=[-81,-60,-43][p];
    const rows=['普通','k + v','加 FT','加缓存'].map((label,j)=>{
      const rec=roamModel(j>0,Number(j>0),Number(j===2));
      const restore=rec.total-rec.scan-rec.decision-rec.reauth;
      return [label,p?[rec.scan,rec.decision,(j===3?18:rec.reauth)+restore]:[0,0,0]];
    });
    const [scan,select,join]=rows[m][1],t=scan+select+join;
    const intro=['roam','看信号','手机','原 AP','A '+a+' dBm',p?'原连接弱于示例门限，开始寻找下一站。':'A 仍够强，不启动切换。'];
    const rest=p?[
      [m?'neighbor':'roam','找候选','手机','候选表',scan+' ms',m?'邻居报告把扫描范围从八条缩到两条。':'逐条查八个信道，实测 B 的信号。'],
      [m?'btm':'roam','选目标','手机','AP B',select+' ms',m?'终端检查建议并选择 B，接受建议后仍需接入。':'自行比较信号，选择 B。'],
      [m===2?'ft':m===3?'pmksa':'roam','再接入','手机','AP B',(join-4)+' + 4 ms',['完整接入。','候选找得快，认证仍走普通流程。','移动域匹配，完成 FT 与重关联。','返回已访问的 B，缓存命中后仍需握手。'][m]],
      ['roam','播语音','AP B','手机',t+' ms',t>40?'切换超过缓冲，出现缺口。':'缓冲覆盖了切换等待。',t>40]
    ]:[['roam','保持','手机','AP A','不切换','即使有邻居报告，本例也不会主动离开 A。'],['roam','播语音','AP A','手机','无切换等待','试试把手机移到门口。']];
    return tour(routeSketch([12,50,88][p],'A '+a,'B '+b)+journeyBars(rows,m,'ms',100),'两侧为接收功率（dBm）。蓝色扫描，绿色选站，橙色接入与恢复。','中断 '+t+' ms，语音缺口 '+Math.max(0,t-40)+' ms。',intro,...rest);
  },[1,2]);

journey('recover','一批数据出错后怎么恢复？','确认位图、补发与按序交付','reorder fcs amsdu ampdu blockack addba retry',
  '八份内容按 A 到 H 排队。点坏其中一份，分清已经收下、还要补发和暂时不能往上交的部分。',
  '打包|A-MSDU|A-MPDU','首次损坏|C|C 和 G|没有',
  '每份 512 B。A-MSDU 放在一个 MPDU 内，A-MPDU 包含八个独立 MPDU。块确认会话已建立，未超时且补发成功。',
  (m,d)=>{
    const ids=Array.from('ABCDEFGH'),bad=[['C'],['C','G'],[]][d],lost=ids.map(x=>m?bad.includes(x):!!bad.length),k=lost.filter(Boolean).length,left=lost.indexOf(true),held=k?8-left-k:0;
    const row=(name,fn)=>[name,ids.map((x,j)=>fn(x,j))];
    return tour(ticks([['内容',ids],row('首次',(x,j)=>lost[j]?['×','bad']:x),row('首交',(x,j)=>lost[j]?'·':k&&j>left?['等','blue']:x),row('补发',(x,j)=>lost[j]?[x,'bad']:'·'),['交付',ids]]),
      '每列是一份内容。× 表示不能保留，等表示已经收到、等待补齐。','补发 '+k*512+' B，暂存 '+held+' 份，最终按序交付 8 份。',
      [m?'ampdu':'amsdu','打包','发送端','信道',m?'8 个校验单元':'共用一个校验',m?'每份有自己的帧头和 FCS。':'先合在一帧中再做一次校验。'],
      ['fcs','校验','接收端','缓存','收下 '+(8-k)+' 份',k?'损坏所在的整个校验单元被丢弃。':'没有发现损坏。',k],
      [m?'blockack':'retry','回复','接收端','发送端',m?lost.map(x=>x?0:1).join(''):k?'没有 ACK':'ACK',m?'位图由左到右对应 A 至 H，零表示本例未收到。':'只确认整个 MPDU，无法分开确认子帧。'],
      ['reorder','等缺口','接收端','上层','先交 '+(k?left:8)+' 份',held?'缺口之后已经收好的内容先留下。':'没有需要暂存的后续内容。'],
      ['retry','补发','发送端','接收端',k+' 份',k?'只重发未确认的完整 MPDU，补齐后按序交付。':'全部确认，无需重发。']);
  },[1,1]);

journey('voice','语音为什么通常能先发？','业务标记、队列竞争与连发','edca qosmap csma txop',
  '路由器给手机发数据时，四个队列都想抢先。换一组退避数，看看下载能否赢过语音。',
  '抽签|语音占先|下载占先|两队同刻','机会预算|440 μs|740 μs|1510 μs',
  '5 GHz 示例。空闲等待为 16 + AIFSN × 9 μs。每份完整交换含预留间隔 370 μs，预算为获胜队列可用时间。只演示设备内部竞争。',
  (p,b)=>{
    const labels=['语音','视频','下载','后台'],draw=[[0,3,6,7],[3,4,0,6],[2,4,1,8]][p],base=[2,2,3,7].map(x=>16+x*9),times=draw.map((d,i)=>d*9+base[i]),t=Math.min(...times),j=times.indexOf(t),limit=[440,740,1510][b],n=Math.floor(limit/370);
    return tour(journeyBars(labels.map((x,i)=>[x,[base[i],9*draw[i]]]),j,'μs',160),'蓝色先等空闲，绿色是抽到的退避。各行给出无人插入时的最早起发点。',labels[j]+'在 '+t+' μs 赢得机会，最多完成 '+n+' 份。',
      ['qosmap','分类','数据包','路由器','EF 46 → UP 6','本例语音进入 VO，普通下载进入 BE。'],
      ['edca','等空闲','四个队列','信道','语音 34 μs','普通队列先等 43 μs，语音少等一个时隙。'],
      ['csma','倒计时','路由器','信道',draw.join(' / ')+' 格','从语音到后台，逐队把退避格数乘 9 μs，加到空闲等待上。'],
      ['edca','判胜负','路由器',labels[j],t+' μs',p===2?'语音和下载同刻归零，内部冲突由较高优先级胜出。':'最早归零的队列先走，其他队列让出信道。'],
      ['txop','连发',labels[j],'手机',limit+' μs','每份占 370 μs，余下 '+(limit-n*370)+' μs 放不下下一份。']);
  },[1,1]);

journey('reuse','两个路由器能同时发吗？','识别邻居、判断门限与干扰','color cca obss interference retry mapc',
  '两家人共用信道。让邻居靠近，分别看发送端是否愿意等、接收端能否听清。',
  '收到邻居|弱 −78|中 −73|强 −65','判断方式|传统|同色|异色复用',
  '单位 dBm。常规门限 −82，允许的异色门限 −72。假设无预约且符合功率限制。并发时目标信号 −55，接收端干扰取 −78、−64、−50。简化判据为信干比至少 12 dB，不计噪声。',
  (p,m)=>{
    const level=[-78,-73,-65][p],sir=-55-[-78,-64,-50][p],go=m===2&&level< -72,ok=!go||sir>=12;
    return tour(routeSketch([20,48,74][p],'A · 11','B · '+(m===1?'11':'23'))+
      journeyTable(['策略','发送','接收','补发'],['传统','同色','异色'].map((x,j)=>[x,j===2&&p<2?'并发':'错开',lit(j===2&&p===1?'失败':'通过',j!==2||p!==1),j===2&&p===1?'需要':'无']),m),
      '两端数字是网络颜色。中间的手机越靠近 B，受到的干扰越强。',go?(ok?'并发成功，省下一轮等待。':'能争到信道，手机却听不清，需要重发。'):'等邻居结束后再发，按两轮交付。',
      ['cca','侦听','邻居 B','AP A',level+' dBm','高于常规门限，直接按普通规则需要等待。'],
      [m?'color':'cca','辨来源','AP A','本地判断',['普通侦听','颜色相同','颜色不同'][m],m===2?'异色才进入本例的放宽判据。':'本例保守处理，不放宽侦听。'],
      [m===2?'obss':'cca','比门限','AP A','信道',go?'允许再竞争':'等待',m===2?level+' dBm 与 −72 dBm 比较。功率限制与其余检查均假设满足。':'沿用常规侦听。'],
      ['interference','看接收','AP A','手机',go?'信干比 '+sir+' dB':'错开发送',go?'本例接收至少需要 12 dB。':'邻居已经结束，不再干扰这次接收。',!ok],
      ['retry','看回复','手机','AP A',ok?'收到 ACK':'等到超时',ok?'本轮成功。':'接收端未正确解出数据，发送端需要再次竞争。',!ok]);
  },[1,2]);

journey('sleep','睡着的手机怎样收消息？','缓存提示、触发与约定唤醒','tim pspoll uapsd twt smps retry',
  '一份语音单播到达路由器，试着改变到达时刻。在同一张图上对比何时醒、何时取到。',
  '到达时刻|第 2 格|第 3 格|第 5 格','查看|一直醒|传统|U-APSD|TWT',
  '每格代表一次观察机会，消息在格初到达。传统每两格查 TIM 并立即轮询，语音触发在第 3、6 格，TWT 在第 4、8 格。仅数清醒格，不换算电量。',
  (p,m)=>{
    const a=[2,3,5][p],plans=[[1,2,3,4,5,6,7,8],[2,4,6,8],[3,6],[4,8]],names=['常醒','传统','触发','约好'],got=plans[m].find(n=>n>=a);
    return tour(ticks([['时刻',Array.from('12345678').map(x=>+x===a?[x,'bad']:x)],...plans.map((plan,i)=>[names[i],Array.from({length:8},(_,j)=>j+1===plan.find(n=>n>=a)?['收','blue']:plan.includes(j+1)?'醒':'·')])],m+1),
      '橙格为到达时刻，蓝格表示收到。点表示休眠。','第 '+got+' 格收到，多等 '+(got-a)+' 格。八格内共醒 '+plans[m].length+' 格。',
      ['tim','到达','网络','路由器','第 '+a+' 格','本例是单播。传统省电队列可在信标里提示该设备，组播才另看 DTIM。'],
      [['tim','tim','uapsd','twt'][m],'等机会','手机','路由器','第 '+got+' 格',['一直清醒，无需睡后再查缓存提示。','醒来查 TIM，发现自己有缓存。','手机有上行语音，顺便触发服务期。','双方提前约好这格醒来接收。'][m]],
      [['retry','pspoll','uapsd','twt'][m],'取件','路由器','手机','交付成功',['直接接收并回复确认。','手机用 PS-Poll 取这一份。','路由器在服务期结束时标出 EOSP。','AP 在服务窗口内发送。'][m]],
      ['smps','数醒格','手机','接收链',plans[m].length+' 个清醒格','这里仅数清醒格。另一个省电办法是少开接收链，见 SMPS。']);
  },[1,3]);


journey('downlink','路由器怎么同时给两台手机发数据？','时间、频率与空间','csma ofdma mu sounding csi beam mru retry',
  '两台手机各要收一份数据。试试把时间分开、频率分开，或让两份内容沿不同空间方向送达。',
  '发送方式|轮流|分频|分空间','信道反馈|可分|方向接近|已过期',
  '固定两份等量数据。满带宽送一份用两格，每轮另用一格控制，分频平分带宽。探测在图前完成。这里只比较理想化资源占用。',
  (m,p)=>{
    const j=m===2&&p?0:m,why=['训练结果显示两路可分。','两台方向过于相似。','移动后原报告超过示例期限。'][p];
    return tour(ticks([['轮流',Array.from('控甲甲控乙乙')],['分频',Array.from('控双双双双·')],['空间',Array.from(p?'控甲甲控乙乙':'控双双···')]],m),
      '双表示同一格服务两台。分频各占一半，空间分流可各占全带。控表示本轮控制开销。', (j!==m?'空间模式退回轮流。':'')+'两份数据共用 '+[6,5,3][j]+' 格。',
      [m===2?'sounding':'csma','准备','路由器',m===2?'两台手机':'信道',m===2?'NDP 训练':'取得发送机会',m===2?'先取得两台手机的信道反馈，给空间分流提供依据。':'本轮先争取发送机会，轮流和分频均不依赖空间分流。'],
      [m===2?'csi':m?'ofdma':'csma','选方式','路由器','调度器',m===2?['可分','相近','过期'][p]:m?'按频率分':'按时间分',m===2?why:'整轮对照中，信道反馈只影响分空间一行。',m===2&&p>0],
      [['csma','ofdma','beam'][j],'分资源','路由器','信道',['分两轮','各半带宽','两路全带'][j],['给每台各一次完整发送。','各分到一个 RU。允许组合时，Multi-RU 也可让同一人使用多块。','发射权重让各自的数据在目标处可分。'][j]],
      [['retry','ofdma','mu'][j],'收数据','路由器','两台手机',j?'同一轮':'先甲后乙','各自解出数据后再确认。轮流发送时，每次只服务一台。']);
  },[2,0]);

// A three-tone, complex baseband example. The same six coded bits are used
// in both directions, so the receiver can undo the transmitter's permutation.
function miniSignal(index){
  const pair=['01','10','11','00'][index],bits=pair[0].repeat(3)+pair[1].repeat(3),mixed=pair.repeat(3);
  const point=Array.from(pair,x=>x==='1'?-1:1);
  const samples=Array.from({length:32},(_,j)=>[1,2,3].reduce((sum,k)=>{
    const a=2*Math.PI*j*k/32;
    return sum+point[0]*Math.cos(a)-point[1]*Math.sin(a);
  },0));
  return {pair,bits,mixed,point,samples};
}
const bitChoices='输入|01|10|11|00';
const miniNote='为便于逐位核对，采用三次重复码、交织、QPSK 和三条载波的归一化基带示例。省略实际 BCC / LDPC、导频和标准排列。';
journey('encode','一串比特怎样变成无线电波？','从编码到合成波形','ofdm fec interleave qam64 gi preamble',
  '选两个比特，观察它们如何变成三个星座点，再把三个不同频率的波加在一起。',
  bitChoices,'保护间隔|复制 4 点|复制 8 点',miniNote+' 图只画实部，横轴为样点。前导码另行添加。',
  (i,v)=>{
    const {pair,bits,mixed,point,samples}=miniSignal(i),n=4+4*v,all=samples.slice(-n).concat(samples);
    const line=all.map((a,k)=>[12+k*312/(all.length-1),60-a*11]);
    const graph=lessonPlot('橙色复制尾部，绿色为有效符号',plotLine([[12,60],[324,60]],'#cacbc8',1)+plotLine(line.slice(0,n+1),'#bd4c19')+plotLine(line.slice(n)));
    const constellation='<div class="qpsk-map"><span>QPSK<br>每点两位</span><div>'+['10','00','11','01'].map(code=>'<b aria-current="'+(pair===code)+'">'+code+'</b>').join('')+'</div><span>选中 '+pair+'<br>坐标 ('+point.join(', ')+')</span></div>';
    return tour(ticks([['编码',Array.from(bits)],['交织',Array.from(mixed)],['符号',Array(3).fill([pair,'blue'])]])+constellation+graph,
      '橙线复制有效符号尾部，绿线是三条载波的合成。修改输入看波形，修改保护间隔看前缀。','2 个原始比特 → 6 个编码位 → 3 个调制点 → '+all.length+' 个样点。',
      ['fec','加冗余','输入','编码器',bits,'每位写三遍。同一位有三个观察机会。'],
      ['interleave','交织','编码器','映射器',mixed,'从两组中交替取一位，把同一位的三个副本分散到三个载波。'],
      ['qam64','映射','比特对','星座点','('+point.join(', ')+')','本例用 QPSK，每两位选一个点。0 取正、1 取负。第一个比特定横坐标，第二个定纵坐标。下方对照 64-QAM，每六位选一个点。'],
      ['ofdm','合成','三条载波','时域','32 个样点','三个点分别乘不同频率的波，再把同一时刻的值相加。'],
      ['gi','加前缀','符号尾部','符号头部',n+' 个样点','把尾部复制到前面，为较晚到达的回波留余量。'],
      ['preamble','发送','发送端','空中','前导在先','发射时把已知训练序列放在数据前，再转换到射频。']);
  });
journey('receive','接收端如何还原比特？','校正、判决与纠错','equalizer preamble cfo csi evm interleave fec',
  '沿用发送专题的三个点。给它们加上共同的旋转，再把一两路推过判决边界，看看能否还原。',
  bitChoices,'失真|仅旋转|一路受扰|两路受扰',miniNote+' 假定训练准确估出共同相位偏差 30°。受扰点在补偿后横坐标翻转。',
  (i,v)=>{
    const {pair,point}=miniSignal(i),[x,y]=point,other=String(1-Number(pair[0]))+pair[1],out=v===2?other:pair;
    const seq=Array.from({length:3},(_,j)=>j<v?other:pair),evm=concise(100*Math.sqrt(2*v/3),1);
    const graph=lessonPlot('三个子载波补偿后的星座位置',[0,1,2].map(j=>{
      const a=57+j*112;
      return plotLine([[a-42,50],[a+42,50]],'#c3c6c3',1)+plotLine([[a,8],[a,92]],'#c3c6c3',1)+plotDot(a+25*x,50-25*y,'#a9caba',8)+plotDot(a+(j<v?-25:25)*x,50-25*y,j<v?'#c24612':'#136955',5)+plotLabel(a,113,seq[j]);
    }).join(''));
    return tour(graph+ticks([['判决',Array.from(seq.join(''))],['还原',Array.from(seq.map(s=>s[0]).join('')+seq.map(s=>s[1]).join(''))]]),
      '浅圆是预期位置，实点是收到的位置。下排把同一原始位的三次观察移回一起。','原始 '+pair+'，多数表决得到 '+out+'。'+(v===2?'两路同错，恢复失败。':'恢复成功。'),
      ['preamble','找开头','空中','手机','对齐符号','利用已知前导定位开头，再找到数据段。'],
      ['cfo','校旋转','接收机','频率参考','反转 30°','根据训练估计频偏，在这个观察时刻抵消累积的 30°。'],
      ['csi','估信道','训练信号','接收机','三路估计','各载波分别估计传播带来的幅度和相位变化。'],
      ['equalizer','均衡','接收机','星座图',v+' 路受扰','补偿已知信道影响，额外干扰仍然存在。'],
      ['evm','判决','星座图','解调器','EVM '+evm+'%','误差能量与参考能量之比开根号。同一象限对应同一对比特。'],
      ['interleave','排回','解调器','译码器',seq.join(' '),'先取三个横坐标的判决，再取三个纵坐标的判决。'],
      ['fec','表决','译码器','输出',out,'每组三个读数，少数服从多数。两次相同的错误会让多数表决失败。',v===2]);
  },[0,1]);
journey('antennas','多一根天线能多送一份吗？','分集、定向与独立流','mimo nss stbc beam csi',
  '给路由器两根天线。让手机只有一条接收链，或让两条传播路径看起来一样，观察能分开几份数据。',
  '目标|送两份|重复保护|定向增强','接收条件|两路可分|路径相似|单链手机',
  '固定两根发送天线。用理想矩阵可分性表示空间秩，不折算速率、编码收益或覆盖距离。',
  (m,v)=>{
    const n=m===0&&!v?2:1;
    return tour(ticks([['天线甲',m===1?['A','−B*']:['A',m?'同向':'独立']],['天线乙',m===1?['B','A*']:[n===2?'B':'A',m?'调相':v?'同流':'独立']]] )+
      journeyTable(['方式','独立流','目的'],[['复用',v?1:2,'多送'],['STBC',1,'抗衰落'],['波束',1,'定向']],m),
      'STBC 行表示两个时刻的正交编码，星号为共轭。另两种画的是发送内容和处理方式。','本例使用 '+n+' 条独立数据流。'+(m===0&&v?'双流条件不足，退到一流。':''),
      ['mimo','看硬件','路由器','手机',v===2?'2 发 1 收':'2 发 2 收','发射和接收资源都限制独立流数量。'],
      ['csi','看路径','手机','路由器',v?'最多一流':'可分两流',v===1?'两路信道太像，无法可靠分开两份内容。':'再结合终端接收能力决定。'],
      [['mimo','stbc','beam'][m],'用天线','发送端','空间',['空间复用','跨时编码','调整权重'][m],['条件足够时同时送 A 与 B。','分两个时刻组织 A、B 的冗余观察。','围绕同一份内容调整两根天线的相位。'][m]],
      ['nss','数独立流','接收机','解码器',n+' 流','只数能够同时承载独立内容的流，不能直接数天线。']);
  });
journey('rate','连接速率怎么算出来？','从一个符号到每秒比特','phy mcs qam1024 nss gi',
  '先数一条空间流的一个符号装下多少有效比特，再看一秒能发多少个这样的符号。',
  '带宽|20 MHz|40 MHz|80 MHz','组合|MCS 9 单流|MCS 11 单流|MCS 11 双流|双流长 GI',
  'Wi-Fi 6 全带宽数据。前三组 GI 为 0.8 μs，末组 MCS 11、GI 3.2 μs。忽略接入、前导和确认。',
  (p,m)=>{
    const cfg={bw:20<<p,mcs:m?11:9,nss:m>=2?2:1,gi:m===3?3.2:0.8},r=phyRate(cfg),mcs=mcsTable[cfg.mcs];
    const bits=concise(r.data,2);
    return tour(journeyBars([20,40,80].map(bw=>[bw+' MHz',[phyRate({...cfg,bw}).mbps]]),p,'Mbps',1201),
      '不同带宽使用相同调制、流数和保护间隔。每个符号按平均有效比特数计算，结果显示时取近似值。',bits+' bit ÷ '+r.symbol+' μs ≈ '+rateText(cfg)+'。',
      ['phy','数载波','信道','符号',r.tones+' 条数据载波','只数承载数据的子载波，不能把整个频谱都算作数据。'],
      ['mcs','定档位','MCS '+cfg.mcs,'每条载波',mcs.mod,'每个调制点装 '+mcs.bits+' 位，编码率 5/6，冗余不算新数据。'],
      ['nss','加空间流','单流','全部流',bits+' bit',r.tones+' × '+mcs.bits+' × 5/6 × '+cfg.nss+' 条流。'],
      ['gi','算时长','有效符号','含保护',r.symbol+' μs','12.8 μs 加 '+cfg.gi+' μs 保护间隔。'],
      ['phy','换速率','比特数','每秒',rateText(cfg),'用每符号的有效比特数除以一个符号的总时间。']);
  },[2,2]);


journey('security','连接怎样得到安全保护？','身份、密钥和数据保护','rsn wpa2 wpa3 dot1x owe fourway pmf',
  '换一种网络，追踪谁在验证身份、何时能传受保护的数据。再让最后一次确认缺席。',
  '网络|WPA2|WPA3|企业|OWE','最后一条|收到 M4|未见 M4',
  '5 GHz 首次接入。企业采用带密钥派生的 EAP。假设此前各项都成功，未见回应只表示 AP 在本轮观察期内没收到。',
  (m,d)=>{
    const methods=['PSK','SAE','EAP','免口令'],id=['wpa2','wpa3','dot1x','owe'][m];
    return tour(journeyTable(['入口','依据','发生时机','握手'],['家庭 2','家庭 3','企业','OWE'].map((x,j)=>[x,methods[j],['预先配置','关联前','关联后','关联中'][j],lit(d?'待查':'完成',!d)]),m),
      '时机描述获得密钥基础的方式。OWE 不能单独验证热点身份。',d?'AP 缺少最后确认，本轮无法确认连接已就绪。':m===3?'链路已加密，热点身份仍未核实。':'本例已建立数据保护。',
      ['rsn','读条件','路由器','手机',methods[m],'先核对公告中的认证方式、数据保护和管理帧要求。'],
      [id,'建基础','手机','网络',methods[m],['双方已配置相同的共享凭据，关联后再验证。','先做 SAE，再关联。','先关联，再由认证服务验证个人身份。','关联时交换必要参数，不验证热点身份。'][m]],
      ['fourway','握手','双方','无线链路',d?'未见 M4':'M1 至 M4','前两条交换随机数并确认信息，第三条发出后，AP 还要检查第四条回应。',d],
      ['pmf','查保护','双方','接收机',d?'待核实':m===1?'启用 PMF':'查协商结果','数据保护与关键管理帧保护要分别核对。WPA3 个人网络要求 PMF。']);
  });
journey('channel','路由器如何选信道和换信道？','允许范围与迁移时序','acs dfs csa afc bond',
  '分别在 5 GHz 和 6 GHz 选工作位置。把首选位置变成不可用，看看还有哪条路。',
  '环境|普通 5 GHz|DFS 信道|美国标准功率 6 GHz','首选位置|可用|受限|繁忙',
  '三条独立分支。5 GHz 假定有可立即使用的备选，6 GHz 示例有有效的 AFC 响应，备选也在允许清单内。迁移公告仅在允许且有时间时发送。',
  (m,p)=>{
    const names=['5 GHz','DFS','6 GHz'],rules=['当地限制','检测雷达','授权清单'],why=['首选空闲且允许。',['当地条件不允许。','在检查中检测到雷达。','首选未获准使用。'][m],'两者均允许，但首选忙时更长。'][p];
    return tour(journeyTable(['频段','先查','首选','采用'],names.map((s,j)=>[s,rules[j],lit(p===1?'排除':p?'繁忙':'可用',!p),p?'备选':'首选']),m),
      '每行是一种独立环境。只在适用的频段判断对应限制。',why+'采用'+(p?'备选。':'首选。'),
      [['acs','dfs','afc'][m],'查资格','路由器','候选表',rules[m],['先确认当地是否允许该信道。','需要时先做信道可用性检查（CAC），发现雷达则避开。','在此类设备上，先按位置核对获准频率和功率。'][m]],
      ['acs','比较','候选表','路由器',p?'改选备选':'首选可用',why+'只对合格候选比较忙时。'],
      ['bond','定宽度','路由器','信道','检查相邻块','需要更宽频带时继续检查相邻块是否合规可用。'],
      ['csa','通知','原信道','终端','CSA 倒数','假设已有客户端并从另一信道迁来，提前告诉终端新位置和切换时间。'],
      ['csa','核对','新信道','终端','新信标','到新位置核对实际信标，通知本身不能证明迁移完成。']);
  },[1,1]);
journey('links','两条链路怎样一起工作？','可用链路、业务范围与切换','mlo tidmap emlsr dual',
  '链路 0 正在上行，此时来了一份语音下行。能不能立即从链路 1 接收？',
  '模式|STR|NSTR|EMLSR','语音限制|两条可用|只走 0|只走 1',
  '两条都已成功建链，0 上行占前两格。示例 NSTR 链路对禁止同时收发。EMLSR 转到另一条前单独留一格，忽略竞争和公共开销。',
  (m,p)=>{
    const start=j=>p===1?2:[0,2,3][j],target=p===1?0:1,n=start(m);
    return tour(ticks([['上行 0',['发','发','·','·']],...['STR','NSTR','EMLSR'].map((s,j)=>[s,lineCells(4,k=>k===start(j)?'收':k<start(j)?j===2&&k===2?'切':'等':'·',k=>k===start(j)?'green':k<start(j)?'blue':'idle')])],m+1),
      '每列同一时段。假定能用链路 1 时优先选它。','下行使用链路 '+target+'，等 '+n+' 格。',
      ['dual','查频段','手机','路由器','5 和 6 GHz','支持两个频段还要有多链路能力。'],
      ['mlo','建链','手机','AP','0 和 1','两条链路分别被接纳。链路 0 在发，上行还剩两格。'],
      ['tidmap','筛选','调度器','语音','候选 '+['0、1','0','1'][p],'先按下行业务映射排除不可用的链路。'],
      [m===2?'emlsr':'mlo','看冲突','手机','无线资源',n+' 格等待',!target?'同一条链正在上行。':['本例可跨链同时收发。','这对链路不能边发边收。','先结束原交换，再恢复监听并切换。'][m]],
      ['mlo','接收','AP','手机','链路 '+target,'真正收到了这份消息，才能计入交付。']);
  });
journey('delay','平均延迟很低，为什么还会卡？','迟到的消息和播放截止时间','uhr csma retry rtwt mlo cca',
  '把 100 份消息排成一列，只拖慢最后两份。即使平均时延看着很小，它们仍可能错过播放。',
  '额外等待|排队|重传|外来干扰','策略|普通竞争|约好窗口|换空闲链',
  '98 份固定为 4 ms，其余两份采用表内相同延迟。播放期限 20 ms，P99 取排序后第 99 个。各策略收益为指定假设，忽略切换失败，无丢包。',
  (m,p)=>{
    const tail=[[42,8,14],[36,32,12],[48,48,16]][m],t=tail[p],avg=(392+2*t)/100;
    return tour(journeyBars(['普通','R-TWT','换链'].map((x,i)=>[x,[4,tail[i]-4]]),p,'ms',50)+ticks([['末五份',['4','4','4',lit(t,t<=20),lit(t,t<=20)]]]),
      '蓝色为基础 4 ms，绿色为慢消息额外等待。下排单位 ms。','平均 '+concise(avg)+' ms，P99 为 '+t+' ms，'+(t>20?'2 份迟到。':'全都按时。'),
      ['csma','入队','应用','手机','100 份','先让 98 份各用 4 ms 送达。'],
      [['csma','retry','cca'][m],'遇阻','手机','信道',['等待发送','确认超时','外部占用'][m],'普通竞争时，两份慢消息各需 '+tail[0]+' ms。'],
      [['csma','rtwt','mlo'][p],'应对','路由器','手机',t+' ms',['继续等信道。','窗口能减少内部竞争，却不能约束外来干扰。','假定另一条链路可用且映射允许，时间已含切换。'][p]],
      ['uhr','看尾部','接收端','播放器','P99 '+t+' ms','把 100 个耗时排序，第 99 个落在慢消息中。只看平均值容易漏掉它。',t>20]);
  });
journey('mesh','Mesh 节点怎么把数据转回去？','路径选择与回程占用','mesh hwmp macaddr fairness bss',
  '手机连上了最近的节点。再追踪两份数据从节点回到主路由器的过程。',
  '回程|同频|独立信道|有线','经中继代价|低|高|中继断开',
  '为看清流水发送，假设每一跳用一格。同频不能重叠，独立信道有独立收发资源。有线只计无线段。用 HWMP 举例，实际 Mesh 不一定采用它。',
  (m,p)=>{
    const via=!p&&m!==2,h=m===2?1:via?3:2,t=m===0?h*2:h+1;  // Hops in the wireless part of the selected route.
    return tour(ticks(['接入','回程一','回程二'].slice(0,h).map((s,j)=>[s,lineCells(6,k=>k===j?'甲':k===j+(m?1:h)?'乙':'·',k=>k===j?'green':k===j+(m?1:h)?'blue':'idle')]))+
      journeyBars(['同频','独立','有线'].map((s,j)=>[s,[[p?4:6,p?3:4,2][j]]]),m,'格',6),
      '甲乙是两份消息，同列可以重叠。独立示例给每一无线跳单独的信道。','两份共走 '+2*h+' 个无线跳次，占用 '+t+' 格时间。',
      ['bss','选接入','手机','节点 A','接入 A','先把接入点选定。之后的回程由网络侧决定。'],
      [m===2?'mesh':'hwmp','选路','节点 A','主节点',m===2?'有线直达':via?'经 B':'无线直达',m===2?'本例有线直达，不使用无线中继。':'直达代价 6，经 B 为 '+['4','9','不可用'][p]+'，取可用的较低者。'],
      ['macaddr','转发','节点 A','下一跳',h+' 次无线传输 / 份','下一跳接收者可能改变，最终目的仍是同一个。'],
      ['fairness','数时间','信道','主节点',t+' 格',m?'独立资源可以在转发第一份时接收第二份。':'每一次无线转发都要重新占用相同信道。']);
  });


journey('adapt','为什么 Wi-Fi 会自动升降速？','试发、选档与再次探测','autorate mcs retry throughput',
  '拿同样多的数据试发三档。让信号变差，观察最高速率和最能交付数据的档位如何分开。',
  '环境|清晰|一般|较差','策略|自动|固定低档|固定高档',
  '每档十次，沿用速率自适应页的记录。只比较成功比例乘速率，忽略协议开销，不代表标准指定算法或实际测速。',
  (v,p)=>{
    const scores=sampleRates(v),j=p?p===1?0:2:scores.indexOf(Math.max(...scores)),n=rateSamples[v][j],rate=[12,24,48][j];
    return tour(journeyBars(scores.map((s,k)=>[[12,24,48][k]+' Mbps',[s]]),j,'Mbps',48)+ticks([['试发',lineCells(10,k=>k<n?'✓':'×',k=>k<n?'green':'bad')]]),
      '同一环境下的交付分数。下方只数所选档的成功与失败次数。','采用 '+rate+' Mbps，估算有效速率 '+scores[j]+' Mbps。',
      ['mcs','设档位','发送端','信道','12 / 24 / 48','不同调制编码决定每次能承载多少。高档位需要更好的信号条件。'],
      ['retry','看确认','接收端','发送端',rateSamples[v].join(' / ')+' 次','按从低到高的顺序统计每十次发送收到的确认数。'],
      ['autorate','做选择','本地记录','发送端',rate+' Mbps',p?'手动固定一个档位，比较它离最佳分数有多远。':'取当前分数最高的一档，环境变化后再试探。'],
      ['throughput','算交付','发送端','接收端',scores[j]+' Mbps',rate+' × '+n+' ÷ 10。失败也占时间，更高档位可能更慢。']);
  },[1,0]);
journey('holes','320 MHz 中间受干扰怎么办？','缩窄、打孔与备用链路','puncture bw320 bond mru mlo cca',
  '十六块频谱，每块 20 MHz。移动受扰段，对比保留连续带宽、跳过受扰段和转向另一条链路。',
  '受扰段|中间 80|最高 80|主信道','选择|缩窄|打孔|换链路',
  '低端为主信道，按连续对齐的 20/40/80/160/320 MHz 选宽。示例只允许跳过对齐的非主 80 MHz，另有可独立使用的 80 MHz 链路。省略切换代价。',
  (p,m)=>{
    const start=[4,12,0][p],n=[4,8,0][p],w=[n*20,p===2?0:240,80][m];
    const row=(s,fn)=>[s,lineCells(8,k=>fn(k)?'用':'×',k=>fn(k)?'green':'idle')];
    const usable=k=>m===2?k<4:m===0?k<n:p!==2&&(k<start||k>=start+4);
    return tour(ticks([row(m===2?'备用':'低半',usable),...(m===2?[]:[row('高半',k=>usable(k+8))])])+journeyBars([['缩窄',[n*20]],['打孔',[p===2?0:240]],['换链',[80]]],m,'MHz',320),
      '每格 20 MHz，× 为本轮不使用。备用链路只画八格刻度中的前四格可用。',w?'本轮可用 '+w+' MHz。':'主信道忙，当前链路先等待。',
      ['bw320','分块','路由器','频带','16 × 20 MHz','先从低到高编号 1 到 16，第一格为主信道。'],
      ['bond','查占用','接收机','信道',p===2?'主信道忙':'第 '+(start+1)+' 至 '+(start+4)+' 格忙','缩窄时保留包含主信道且符合对齐要求的连续部分。'],
      [['bond','puncture','mlo'][m],'选方案','调度器','发送端',w+' MHz',['最多保留 '+n+' 个连续块。',p===2?'不能直接打掉主信道。':'本例移除整段 80 MHz，保留其余十二格。','另一条已建立的链路上有 80 MHz 可用。'][m]],
      [w?'mru':'cca','看用户','AP','手机',w?'再分资源':'等待机会',w?'每个用户还要看资源分配。支持 Multi-RU 时，一人也可能拿到多块。':'主信道忙，本例没有发出用户数据。']);
  },[0,1]);
journey('coverage','看得见网络，为什么发不出去？','下行公告、上行数据与回复','budget pathloss tsf retry',
  '路由器能把网名送到手机，手机却可能喊不回去。加一堵墙，再分别调两边的发射功率。',
  '路径损耗|85 dB|95 dB|105 dB','AP / 手机|20 / 10|20 / 18|25 / 10',
  '两端发射功率单位 dBm，双向使用相同损耗和 −80 dBm 教学接收门限，不计增益、噪声与速率差异。功率为虚构示例。',
  (p,m)=>{
    const loss=85+10*p,ap=m===2?25:20,phone=m===1?18:10,down=ap-loss,up=phone-loss,seen=down>=-80,go=seen&&up>=-80;
    return tour(journeyTable(['方向','发射','损耗','收到'],[['AP → 手机',ap,loss,lit(down,seen)],['手机 → AP',phone,loss,lit(up,up>=-80)]]),
      '接收功率 = 发射功率 − 路径损耗。橙格低于 −80 dBm。',!seen?'信标低于门限。':go?'上行和回复都能到达。':'手机听见了 AP，AP 却听不清手机。',
      ['pathloss','过墙','两端','传播路径',loss+' dB','距离或遮挡增加，两边都会损失信号强度。'],
      ['tsf','收信标','路由器','手机',down+' dBm',seen?'达到接收条件，能看到网名。':'未听到公告，本次发现停止。',!seen],
      ['budget','看上行','手机','路由器',up+' dBm',!seen?'这里仅做反向预算，不假设已连接。':'用手机自己的功率减损耗，不能用 AP 的发射功率代替。',up< -80],
      ['retry','看确认','路由器','手机',!seen?'未发起':go?'可确认':'收不到 ACK',go?'假设两端已关联且能正常解码，AP 可以回复。':'本次没有完成双向交换。',!go]);
  },[1,0]);
journey('group','同一条消息怎么送给一群人？','副本、反馈与睡眠','multicast tim gcr retry',
  '四台设备要同一条消息。让一台漏听，或让它睡到下一个组播窗口，比较传输成本。',
  '策略|组播|转单播|重复一次|按反馈补','一台设备|正常|首轮漏收|暂时休眠',
  '每轮组发占 2 格，单播含确认占 1 格，反馈占 1 格。睡眠示例统一等 3 格才开始，组播等 DTIM，单播等个体取件。补发必成功。',
  (m,p)=>{
    const wait=p===2?3:0,miss=+(p===1),cost=[2,4+miss,4,3+miss*2],got=m?4:4-miss;
    return tour(journeyBars(['组播','逐台','重复','反馈'].map((s,j)=>[s,[wait,cost[j]]]),m,'格',8)+ticks([['首轮',['收','收','收',miss?['漏','bad']:'收']],['最终',['收','收','收',got===4?'收':['缺','bad']]]]),
      '蓝色等接收机会，绿色发送与反馈。每列是一台设备。','送达 '+got+' / 4 台，共 '+(wait+cost[m])+' 格。',
      [wait?'tim':'multicast','等设备','AP','接收组',wait+' 格',wait?'先等睡眠设备恢复接收。':'全部设备均清醒。'],
      ['multicast','发消息','AP','四台设备',m===1?'分别发四份':'发一份组帧',m===1?'逐台发送，分别等确认。':'一份帧覆盖四个接收者。'],
      [m===0?'multicast':m===1?'retry':'gcr','查结果','接收组','AP',['无逐台确认','逐份确认','主动重复','收集反馈'][m],['发送方不掌握每台设备是否收到。','有未确认的副本可以单独补。','无论首轮结果，总再发一次。','收到缺失反馈才额外组发。'][m]],
      [m===1?'retry':'multicast','算交付','接收端','上层',got+' 台收到','每台只交付一份，重复收到的副本不增加交付量。']);
  },[0,1]);
journey('locate','Wi-Fi 如何测出手机位置？','从往返时间到多点定位','ftm ranging fading',
  '换个站位，看三个距离圆在哪里相交。再让第三条路径多绕两米，观察位置偏到哪里。',
  '手机位置|左侧|中间|右侧','测量|一个 AP|三个 AP|第三路绕远',
  '三个 AP 的坐标是 (0,0)、(8,0)、(0,6) 米。往返时间已扣处理等待。以圆方程相减做线性估计，存在测量误差时不保证落在圆上。',
  (p,m)=>{
    const x=[2,4,6][p],y=[2,3,4][p],aps=[[0,0],[8,0],[0,6]],r=aps.map(([a,b],j)=>Math.hypot(x-a,y-b)+(j===2&&m===2?2:0));
    const X=(r[0]**2-r[1]**2+64)/16,Y=(r[0]**2-r[2]**2+36)/12;
    const graph=lessonPlot('测距圆、真实位置与估计位置',aps.slice(0,m?3:1).map(([a,b],j)=>{
      const cx=98+18*a,cy=85+18*b,c=['#176c5b','#5264a5','#ad7114'][j];
      return '<circle fill="none" stroke="'+c+'" cx="'+cx+'" cy="'+cy+'" r="'+18*r[j]+'"/>'+plotDot(cx,cy,c)+plotLabel(cx,cy-10,'ABC'[j]);
    }).join('')+plotDot(98+18*x,85+18*y,'#182225',7)+(m?plotDot(98+18*X,85+18*Y,'#ff7128',4):''),269);
    return tour(graph,'黑点是真实位置，橙点是估计。每个圆代表与该 AP 等距的位置，圆外部分可能被裁切。',m?'估计位置 ('+concise(X)+', '+concise(Y)+')，误差 '+concise(Math.hypot(x-X,y-Y))+' m。':'只有一个距离，圆周上都是候选。',
      ['ftm','计时','手机','AP A',concise(2*r[0]/0.3)+' ns','传播速度按 0.3 米每纳秒。往返时间乘传播速度再除以二。'],
      ['ranging','再测','测量端','手机',m?'三条距离':'一条距离','测量调度决定何时获取下一份读数。这里不限定 FTM 或新一代测距的报文格式。'],
      ['fading','看路径','各 AP','手机',r.slice(0,m?3:1).map(a=>concise(a,1)).join(' / ')+' m',m===2?'第三路的反射波绕远，往返时间变长，测得距离偏大。':'假定都是直接路径，不从信号强度反推时间。'],
      ['ftm','求位置','距离圆','平面',m?'三圆定位':'仍有多解',m?'用未取整读数。横坐标为 (A²−B²+64)/16，纵坐标为 (A²−C²+36)/12。':'再增加两个不共线的参考点。']);
  },[1,1]);


// No per-step copies of the PHY or queue models. These views project the
// same numbers onto the whole exchange.
function connectSequence(list,index){
  const lanes=[['路由器','→ 发现','手机'],['手机','核对','本地'],['手机','↔ 认证','路由器'],['手机','↔ 关联','路由器'],['手机','↔ 握手','路由器'],['手机','→ 数据','路由器']];
  return '<div class="journey-flow">'+list.map((s,j)=>'<div aria-current="'+(index===j)+'"><span>'+lanes[j][0]+'</span><span>'+lanes[j][1]+(s.fail?' ×':'')+'</span><span>'+lanes[j][2]+'</span></div>').join('')+'</div>';
}
function uploadRound(issue,load,other=1,capacity=1){
  const bytes=(load+1)*600,b=[75,300,600][other],c=[75,300,150][other],size=[150,300,600][capacity];
  const sent=[Math.min(bytes,2*size),Math.min(b,size),Math.min(c,size)];
  const [grant,second,third]=sent,ok=issue?0:second,total=bytes+b+c,delivered=grant+ok+third;
  const serial=sent.reduce((s,n)=>s+n,0)/(size*4)*100;
  const parallel=Math.max(grant/2,second,third)/size*100;
  const padding=parallel-serial;
  const timing=journeyBars([['轮流',[90,serial]],['并行',[60,serial,padding]]],1,'μs');
  const table=journeyTable(['手机','待发 B','上限 B','已交 B','剩余 B'],[
    ['甲',bytes,size*2,lit(grant,true),bytes-grant],['乙',b,size,lit(issue===1?'未发':issue?'损坏':ok,!issue),b-ok],['丙',c,size,lit(third,true),c-third]],1);
  const blocks='<div class="story-ru"><b>甲 · '+grant+' B</b><b class="'+(['','vacant','bad'][issue])+'">'+['乙','空闲','乙受损'][issue]+'</b><b>丙</b></div>';
  return {bytes,b,c,size,grant,second,third,ok,delivered,total,figure:table+blocks+timing,
    caption:'下图按同样的计划载荷比较首轮。蓝色为竞争或调度开销，绿色为净发送，橙色为对齐多花的时间。漏听或损坏只作用于上表，不含补发。',
    result:'一共排队 '+total+' B，本轮交付 '+delivered+' B，剩 '+(total-delivered)+' B。按计划并行比轮流'+(Math.abs(30-padding)<1e-6?'耗时相同。':(padding>30?'多用 ':'少用 ')+concise(Math.abs(30-padding))+' μs。')};
}
