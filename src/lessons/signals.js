// Small reproducible baseband examples. Relative voltage, power and time
// are kept separate; the plotted signals are not measured IQ captures.
function repeatVote(errors,value){
  const bits=Array.from({length:3},(_,j)=>j<errors?1-value:value);
  const ones=bits.reduce((s,n)=>s+n,0);
  return {bits,ones,out:Number(ones>=2)};
}
function sinePlot(series,label) {
  const ink=['#5264a5','#bd4a1b','#146e60'];
  const axes=plotLine([[6,56],[334,56]],'#b5bbb3',1);
  return lessonPlot(label,axes+series.map(([a,phase],i)=>plotLine(Array.from({length:201},(_,j)=>[6+j*1.64,56-26*a*Math.sin(j*Math.PI*6/200+phase)]),ink[i],i===2?3:1.5)).join(''),112);
}
function echoResponse(amp,phase) {
  const x=1+amp*Math.cos(phase),y=amp*Math.sin(phase);
  return {power:x*x+y*y,gain:Math.hypot(x,y),angle:Math.atan2(y,x)};
}
function estimateBins(delay,amp) {
  return Array.from({length:5},(_,j)=>echoResponse(amp,-2*Math.PI*(j-2)*312500*delay*1e-9));
}
function channelDots(bins){
  const plot=bins.map(({gain,angle},j)=>{
    const x=38+66*j,y=68-25*gain;
    return `<rect x="${x-19}" y="${y}" width="38" height="${gain*25}" rx="3" fill="#146e60"/>`+
      plotLabel(x,y-5,concise(gain), '#146e60')+plotLabel(x,91,concise(angle*180/Math.PI,0)+'°','#5264a5')+plotLabel(x,114,String(j+1));
  }).join('');
  return lessonPlot('从上到下读幅度、相位和频点编号',plotLine([[6,69],[334,69]],'#b5bbb3',1)+plot);
}
function evmPoints(offset) {
  // Four ideal QPSK symbols, with a deterministic set of complex errors.
  return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y],j)=>{
    const [dx,dy]=[[-1,0],[0,-.5],[.5,0],[0,1]][j];
    return {x,y,u:x+dx*offset,v:y+dy*offset};
  });
}
function evmRms(points){
  return Math.sqrt(points.reduce((s,p)=>s+(p.u-p.x)**2+(p.v-p.y)**2,0)/points.reduce((s,p)=>s+p.x**2+p.y**2,0));
}
function evmPlot(points) {
  const line=(a,b)=>plotLine([a,b],'#b7bdb8',1);
  return lessonPlot('空心圈为目标，橙色为接收点。中央十字是判决边界',
    line([88,76],[252,76])+line([170,3],[170,149])+points.map(({x,y,u,v})=>{
      const a=170+52*x,b=76-52*y,c=170+52*u,d=76-52*v;
      return `<circle cx="${a}" cy="${b}" r="7" fill="none" stroke="#146e60" stroke-width="2"/>`+plotLine([[a,b],[c,d]],'#b7491c')+plotDot(c,d,'#b7491c');
    }).join('')+plotLabel(49,45,'○ 目标','#146e60')+plotLabel(49,67,'● 实收','#b7491c')+plotLabel(286,78,'同相 →'),152);
}
// A letter names independent information. Either observation can survive.
// Indices 0–2 are existing shared links. Every other mask has a unique index.
const dcmMasks=[3,5,0,1,2,4,6,7,8,9,10,11,12,13,14,15];
function dcmObservation(paired,pattern) {
  const data=Array.from(paired?'ABAB':'ABCD');
  const lost=data.flatMap((_,j)=>dcmMasks[pattern]&(1<<j)?[j]:[]);
  const ok=new Set(data.filter((_,j)=>!lost.includes(j)));
  return {data,lost,ok,count:new Set(data).size};
}

function preambleTime(n){
  const head=20,data=4*n;
  return {head,data,total:head+data};
}
const signalLessons={
  preamble:{introStart:1,
    ledger:'沿发送时间轴核对各段的起止位置',
    check:'前两段训练一共 16 μs，加上 L-SIG 才到 20 μs。检测失败时仍能计算发送用时，但接收端未必能读出长度和速率。',
    trial(i,n,m){
      const counts=[1,n===1||n===30?5:n,30];
      const rows=counts.map(count=>{
        const {head,data,total}=preambleTime(count);
        return [(count===n?'当前 ':'')+count+' 个',[[head,'cost'],[data,'gain']],total+' μs'];
      });
      return scene('数据符号数和发送总时长','每个数据符号 4 μs',
        measuredRows(rows,140,counts.indexOf(n))+trialNote('橙色是每次都要发的训练和信令，固定 20 μs。绿色是数据区。'),
        '开头占 '+m.stats[2][1],
        (i?'手机没认出开头，发送方仍用了 ':'手机认出了开头，整包发送用时 ')+m.stats[1][1]+'。包越短，开头占比越高。');
    },
    basis:'IEEE 802.11-2020 第 17 章规定非 HT OFDM 的物理层格式。这里的 20 μs 包含训练序列和 L-SIG，换传输格式需重新计算。',
    application:'短数据帧也需要一次完整的物理层起始序列。对照抓包里的 MAC 帧长度和空口时长时，先查传输格式与符号时长。起始训练通常已由接收机处理。',
    name:'前导码',title:'找包与同步',term:'Physical Layer Preamble',tags:'L-STF L-LTF L-SIG 非HT PPDU 波形 同步 包检测',
    intro:'接收机一直听到各种声音。每次发数据前，发送方先送一段大家都认识的信号，让接收机找到起点，调好节奏，再听正文。',
    question:'开头被盖住，还能找到这份数据吗？',options:['开头清楚','开头被盖住'],start:0,
    more:['前导码也算下载的内容吗？','前导和信令帮助接收机开始解调，每次发送都要花时间。把几份数据合起来发，能减少重复付出的这部分时间。'],
    body:'以 20 MHz 非 HT OFDM 为例。短训练 L-STF 便于检测和粗同步，长训练 L-LTF 用于细同步和估计信道，L-SIG 告知速率、长度。这三段的时长都不随数据多少变化。',
    variable:'接收情况',ask:'相同的开头，在短包里占多少时间？',adjust:'数据符号数',range:[1,30,'个'],setting:5,
    heading:'从短训练走到数据起点',scope:'20 MHz 非 HT OFDM，数据区取 5 个 4 μs 符号。时间从发送开始算。',refs:['preamble','mac','recover'],
    example:'L-STF 8 μs、L-LTF 8 μs、L-SIG 4 μs。5 个数据符号共 20 μs，前导和信令合计占 50%。',
    limit:'本例把短训练完全不可用指定为检测失败，实际接收机有不同门限。省略竞争与确认。PHY 训练不属于 MAC 字节，不能在信标元素中寻找。',
    run(i,n){
      const {head,total}=preambleTime(n),percent=100*head/total;
      const wave=Array.from({length:401},(_,j)=>{
        const t=j/10;
        return [10+j*.8,43-(t<5||t>=5+total||i&&t<13?4*Math.sin(j*4.2):t<13?22*Math.sin(t*Math.PI*2.5):19*Math.sin(t*7)*Math.cos(t*2))];
      });
      const fig=lessonPlot('展示 40 微秒的局部波形，5 微秒处开始',`<rect x="50" y="8" width="64" height="70" rx="5" fill="${i?'#f8ded0':'#dbece6'}"/>`+plotLine(wave,i?'#b7491c':'#146e60',1.5)+plotLabel(82,101,i?'被盖住':'重复节拍')+plotLabel(218,101,'后续训练和信号'),112);
      return lessonResult('浅色区是开头 8 微秒','局部波形示意',fig,i?'这次没找到起点':'找到起点',
        i?'本例接收机没认出开头。后面即使还有信号，这次也没有交付数据。':'找到重复节拍后，接收机还能用下一段已知信号来修正误差。',
        [['前导与信令','20 μs'],['发送总时长',total+' μs'],['开头占比',concise(percent,1)+'%']],
        `8 + 8 + 4 + ${n} × 4 = ${total} μs。20 ÷ ${total} ≈ ${concise(percent,1)}%。发送耗时与是否成功检测分开计算。`,[
          ['短训练','0～8 μs','L-STF','10 段 0.8 μs 的重复结构供接收端检测。'+(i?'本例此处失步，后续只列发送记录。':'本例找到重复节拍。'),null,'',!!i],
          ['长训练','8～16 μs','L-LTF','1.6 μs 的保护段加两个 3.2 μs 长训练符号，用已知参考估计各频点的变化。'],
          ['读信令','16～20 μs','L-SIG','非 HT 的 RATE 占 4 位，LENGTH 占 12 位，以字节表示 PSDU 长度。切到「从信令算时长」可反推符号数。'],
          ['数据区','20～'+total+' μs',n*4+' μs',i?'发送仍然占用空口，接收端没有产出可解读的 MAC 帧。':'到这里才开始承载服务位、数据、尾位和填充。']
        ]);
    }
  },
  equalizer:{
    check:'训练序列已知，才能由接收值反推信道增益。估计后若信道改变，原来的补偿量也会失准。',
    basis:'以 IEEE 802.11ax-2021 第 27.3.11.10 节的 HE-LTF 为训练字段示例。选择何种均衡器属于接收机实现。',
    application:'实际接收机用长训练序列估计信道，还可以借助数据中的导频跟踪相位变化。若估计与当前路径不再匹配，校正后的星座点也会偏离目标。',
    name:'信道估计',title:'估计与均衡',term:'Channel Estimation & Equalization',tags:'信道均衡 导频 LTF 除法 ZF 训练',
    intro:'先发一个双方都知道的数。如果发出 2 却只收到 1，接收机就知道这条路把信号缩小了一半。下一次可以把收到的数放大回来。',
    question:'信号变小了，怎样猜回原来的数？',options:['直接读','先校正'],
    more:['只要放大就能完全还原吗？','噪声也会一起被放大。信号太弱或者信道变化太快，先前的估计就可能不准。实际接收机还可以结合噪声水平来控制放大倍数。'],
    body:'在一个子载波上写作 Y = HX + N。先用已知训练值估计 H，再用零迫均衡把收到的数据除以估计值。这里只取实数正增益，实际复数信道还能改变相位。',
    variable:'处理方式',ask:'信道越弱，同样的噪声会放大多少？',adjust:'信道增益',values:['0.25 倍','0.5 倍','1 倍'],setting:1,
    heading:'训练、估计与恢复',scope:'训练值 2，接收 1。数据值 4，数据观测里另外加 0.1 的误差。只看一个实数分量。',refs:['recover','coding','he'],
    example:'估计增益 1 ÷ 2 = 0.5。数据收到 4 × 0.5 + 0.1 = 2.1，均衡后为 2.1 ÷ 0.5 = 4.2。',
    limit:'假设训练无噪声且数据到达前通道不变。这里只做单频点幅度演示，不是实际星座判决和链路误码率。',
    run(i,v){
      const h=[.25,.5,1][v],r=4*h+.1,x=i?r/h:r;
      return lessonResult('要还原的数是 4','带一点误差',steps(['发出','4'],['收到',concise(r),'blue'],[i?'校正后':'直接读',concise(x),i?'green':'orange']),
        '读出 '+concise(x),i?'用训练信号估计变化，再除回去。误差也跟着除了一次。':'直接把收到的数当成原值，信道造成的变化也留在里面。',
        [['估计增益',h+' 倍'],['输出',concise(x)],['绝对误差',concise(Math.abs(x-4))]],
        `H = ${2*h} ÷ 2 = ${h}。Y = 4 × ${h} + 0.1 = ${concise(r)}。${i?'Y ÷ H = '+concise(x):'关闭均衡，保留 Y'}。`,[
          ['发参考','发射端','已知 2','训练序列的取值双方都知道，数据的值接收机事先并不知道。'],
          ['估计','接收端','H = '+h,'把训练观测值 '+2*h+' 除以原始训练值 2。'],
          ['均衡','接收端',concise(x),i?'除以估计增益，噪声也从 0.1 变为 '+concise(.1/h)+'。':'保留原始观测，拿它和发送端记录对照。']
        ]);
    }
  },
  fec:{
    check:'先查 Coding Known，再比较 Coding 位。这里只能验证采用了哪种编码，无法从字段读出纠正了多少位。',
    basis:'HE 编码选项按 IEEE 802.11ax-2021 区分 BCC 与 LDPC。Radiotap HE 的已知位和编码位只描述接收记录，三票表决只用来解释冗余。',
    application:'比较两次 HE 接收记录时，先在 Data 1 中找 Coding Known，再看 Data 3 的 Coding 位。若已知位没置位，不能因为取值是零就推断使用 BCC。编码选择也不能告诉你实际纠正了多少位。',
    wire:true,name:'FEC',title:'前向纠错 · BCC / LDPC',term:'Forward Error Correction',tags:'卷积码 BCC Binary Convolutional Code LDPC Low Density Parity Check 纠错 编码冗余',
    intro:'发消息时多带一点互相印证的信息，接收方就有机会自己修正错误。用最简单的三份表决，先看看多带信息有什么用。',
    question:'同一个数说三次，听错几次还能猜对？',options:['全对','错一位','错两位'],
    introScene(i){
      const m=this.run(i,1);
      return scene('原始信息 1 · 每次发 111','三票表决示意',scenarioTable(i,'三份中至少两份相同就取该值',['听错','①','②','③','判为'],this.options.map((label,k)=>{
        const {bits,out}=repeatVote(k,1);
        return [label,[...bits.map(v=>[v,v?'pass':'lost']),[out,out?'green':'orange']]];
      }),'slot-map'),m.result,m.reason+' 真实 Wi-Fi 用编码关系提供冗余，这里只演示表决。');
    },
    more:['Wi-Fi 真的把每个数发三遍吗？','三份表决只用来展示冗余。BCC 用相邻输入的关系产生校验位，LDPC 用多组稀疏校验关系反复修正估计。可用编码还取决于传输格式和档位。'],
    body:'先用重复码隔离纠错原理，再对比真实 PHY 选择。BCC 是二进制卷积码，接收机可比较多条状态路径。LDPC 是低密度奇偶校验码，接收机迭代更新各位可信度。FCS 在解码后检查帧，无法替代前向纠错。',
    variable:'翻错的位数',ask:'多发几位，能多纠正几位错误？',adjust:'原始比特',values:['发 0','发 1'],setting:1,
    heading:'从接收记录区分 BCC 和 LDPC',scope:'对照两份独立的 HE 接收元数据，专门核对 BCC / LDPC。',refs:['coding','he','radiotap'],
    example:'三份表决时 111 收成 011，还能恢复为 1。若收到 001，则多数为 0。重复码码率 1/3，与两个真实编码样例分开。',
    limit:'示意重复码不等价于 BCC 或 LDPC，不能用它估计两者纠错极限。接收元数据省略外层捕获头，没有后续 MAC 字节。',
    run(i,v){
      const {bits,ones,out}=repeatVote(i,v);
      return lessonResult('多的一边赢','橙色是听错的位',strip([['发出',[v,v,v]],['收到',bits.map((n,j)=>[n,j<i?'orange':'green'])]]),
        '判为 '+out+(out===v?'，正确':'，出错'),'收到 '+ones+' 个 1 和 '+(3-ones)+' 个 0。'+(out===v?'正确的位占多数。':'错误的位超过一半，表决也救不回来。'),
        [['信息位','1 bit'],['发送位','3 bit'],['冗余','2 bit']],
        `示意码率 = 1 ÷ 3。收到 ${bits.join('')}，其中 1 的个数为 ${ones}，至少两票就判 1。`,[
          ['看 BCC','独立 HE 记录','Coding = 0','Data 1 的 B7 标记编码已知。Data 3 的 B13 为 0。这里换到实际的元数据格式。',['he','bcc'],'mcs'],
          ['看 LDPC','另一份 HE 记录','Coding = 1','已知位仍置位，Data 3 的 B13 变成 1。它说明本次的编码选择，不给出纠错了几位。',['he','ldpc'],'mcs']
        ]);
    }
  },
  stbc:{
    check:'用符号排列解释恢复过程，再用 HE 标志验证发送方式。接收记录不包含本例的路径遮挡状态。',
    basis:'空时分组编码见 IEEE 802.11n-2009 的 HT 物理层。图中用两发正交码讲原理，独立的 HE 示例按 Radiotap 读取实际标志。',
    application:'天线数量、独立数据流和时空流是三个不同读数。在本例的 HE 记录中，STBC 置位时两条时空流承载同一条独立流，计算速率时不能把它们直接乘成两份。',
    wire:true,name:'STBC',title:'空时分组编码',term:'Space-Time Block Coding',tags:'空时块码 分集 Alamouti 多天线 空间复用',
    intro:'两根天线可以在两个时刻交叉发送同一组数据。就算其中一路被挡住，另一路也可能带着足够的信息，让手机拼回两份内容。',
    question:'挡住一根天线，还能找回两份吗？',options:['各发一份','交叉发送'],
    introScene(i){
      const m=this.run(i,1);
      const diagram=scenarioTable(i,'乙路完全被挡，第二格交换符号并变换',['方式','路径','时刻 1','时刻 2','找回'],[
        ['各发一份',[['甲<br>乙','silent'],['A<br><s>B</s>','pass'],['—','silent'],['A','lost']]],
        ['交叉发送',[['甲<br>乙','silent'],['A<br><s>B</s>','pass'],['−B*<br><s>A*</s>','signal'],['A、B','green']]]
      ],'slot-map');
      return scene('乙路被挡住，只读甲路','划掉的符号收不到',diagram,m.result,
        i?'甲先发 A，再发变换后的 B。手机知道变换规则，可以从第二个符号倒推出 B。星号表示复共轭。':'A 和 B 只发一次。乙路收不到，甲路里只有 A，没法补回 B。');
    },
    more:['为什么不一直交叉发送？','两份数据要用两个时刻。若接收方原本能分清两路，同时发不同内容会更快。交叉发送把资源用在提高可靠性上。'],
    body:'用两发空时分组码演示分集。符号 A、B 在下一时刻变为 −B*、A*，星号表示复共轭。假设两个时刻信道不变，接收方已知通道。参照组有两个可独立接收的空间维度。',
    variable:'发送方法',ask:'拿掉一路，剩余观测里还有哪些符号？',adjust:'接收条件',values:['两路完好','只剩天线甲','只剩天线乙'],setting:1,
    heading:'从天线与时刻找到两份符号',scope:'两发两收，路径可分，路径乙完全衰落。符号取实数 A = 1、B = 2。另示独立 HE 接收标志。',refs:['stbc','htCode','coding','radiotap'],
    example:'只剩甲路，两个时刻先后收到 1 和 −2。第二个数取反并共轭，得到 B = 2。两份内容用了两个时刻。',
    limit:'图按每个符号所占位置展示。未比较功率、噪声和实际误码率，也不假定任意两条空间流都能分开。独立 HE 元数据记录不携带示意符号。',
    run(i,v){
      const mark=(text,j)=>[text,v&&j!==v?'idle':j===1?'green':'blue'],n=i||v===0?2:1;
      return lessonResult('每列一个时刻','斜纹那路收不到',strip([['天线甲',[mark('A',1),...(i?[mark('−B*',1)]:[])]],['天线乙',[mark('B',2),...(i?[mark('A*',2)]:[])]]]),
        '找回 '+n+' 份',i?'第二次两根天线交换内容并做变换，单独看一行也能找到 A 和 B。':v?'只发一次，消失的那一路带走了自己的内容。':'两路都能分开，一个时刻就能读出两份。',
        [['发送时刻',i?'2 个':'1 个'],['可用路径',v?'1 路':'2 路'],['恢复符号',n+' 个']],
        `A = 1，B = 2。${i?'两行依次为 (1, −2) 和 (2, 1)，任一行都可逆变换。':'甲只含 1，乙只含 2。'}用 ${i+1} 个时刻恢复 ${n} 个符号。`,[
          ['排符号','发送端',i?'甲 1、−2':'甲 1',i?'第一列发 A、B，第二列发 −B*、A*。':'同一时刻发 A 和 B。'],
          ['遮住乙','接收端',i?'还原 1、2':'只剩 1',i?'对第二个观测取负共轭，还原 B。':'乙路带的 B 无第二份观测。',null,'',!i],
          ['查标志','独立 HE 记录','STBC = '+i,'Data 1 的 B9 表示 STBC 已知，再看 Data 3 的 B15。该字段不记录遮挡位置。',['he',i?'stbc':'bcc'],'mcs']
        ]);
    }
  },
  dcm:{
    check:'先核对 DCM 已知位，再读 DCM 的值。频点是否被干扰需要另外的接收记录。',
    basis:'按 IEEE 802.11ax-2021 的 HE 物理层选取允许 DCM 的单流 MCS 0，本例关闭 STBC。实际使用情况看接收元数据。',
    application:'单看某个 MCS 编号并不能确认双载波调制。先看接收记录是否知道 DCM，再看实际取值。这里固定 MCS 0、20 MHz 和一条流，和常规速率表的无 DCM 情形分开。',
    wire:true,name:'DCM',title:'双载波调制',term:'Dual Carrier Modulation',tags:'频率分集 双子载波 远距离 HE',gen:['ax','axe'],
    intro:'把同一组信息放到相隔较远的两处频率。如果干扰只盖住其中一处，另一处还可能让手机读出这组信息。',
    question:'挡住这些频率，还能读出哪些内容？',options:['各传各的','两处传同一组'],
    introChoices:['挡住 1、2','挡住 1、3','没有干扰'],introStart:0,
    introScene(i){
      const rows=this.options.map((_,mode)=>{
        const {data,lost,ok,count}=dcmObservation(mode,i);
        const slots=data.map((letter,j)=>{
          const blocked=lost.includes(j);
          const tone=blocked?'blocked':({A:'green',B:'blue',C:'violet',D:'charcoal'})[letter];
          return `<b class="${tone}" aria-label="第 ${j+1} 格 ${letter}${blocked?' 被挡住':' 可读'}">${letter}</b>`;
        });
        const band=`<div class="tone-pairs${mode?' paired':''}">${slots.join('')}</div>`;
        return [mode?'DCM':'各传各的',[[band,'tone-band',4],[[...ok].join(' ')+'<small>'+ok.size+' / '+count+' 份</small>','tone-result']]];
      });
      const chart=scenarioTable(null,'同一处干扰下，连线表示两格承载相同的信息',
        ['放法','1','2','3','4','读到'],rows,'tone-compare');
      const {data,lost}=dcmObservation(1,i);
      const sources=['A','B'].map(name=>{
        const positions=data.flatMap((v,j)=>v===name&&!lost.includes(j)?[j+1]:[]);
        return ['DCM 中的 '+name,positions.length?'第 '+positions.join('、')+' 格':'两处都丢失'];
      });
      return scene('频率从低到高，划掉的格子读不到','连线表示同一份信息',chart+signalReadout(sources),
        ['DCM 的 A 和 B 都还在','A 的两个位置都被挡住','同样四格，DCM 只装两份'][i],
        ['左边两格都没听清。普通传法丢了 A、B，DCM 在第 3、4 格还各有一份，仍能读到 A 和 B。',
         '沿线看第 1、3 格，它们放的都是 A。两处同时受干扰，DCM 也只剩 B。',
         '没有干扰时，各传各的能送 A、B、C、D。DCM 用两处传 A、两处传 B，换来抵抗局部干扰的机会。'][i]);
    },
    more:['为什么不把所有数据都这样发？','相同频率资源能放的独立信息变少，而且两处也可能一起受干扰。HE 只在特定调制、流数和格式组合下支持 DCM。'],
    body:'以 HE 单用户、单空间流、MCS 0 的映射关系说明。相隔的子载波携带相关符号，接收端可合并观测。图中字母只标信息来源，未画出相位变换，也不模拟信道解码。',
    ask:'点选任意频点遮挡，哪些信息还能读到？',variable:'四个频点',adjust:'快速选择',values:dcmMasks.map((mask,j)=>['前两格','第 1、3 格','没有干扰'][j]??'遮挡 '+[1,2,3,4].filter(k=>mask&(1<<(k-1))).join('、')),setting:0,
    heading:'数独立信息与可用副本',scope:'四格为调制位置，遮住前两格。只统计至少保留一个观测的不同字母。接收字段展示 HE SU MCS 0。',refs:['coding','he','radiotap'],
    example:'普通映射 ABCD 只剩 CD，保留 2/4。示意配对 ABAB 剩 AB，保留 2/2。同时容纳的信息也减半。',
    limit:'实际配对和变换由 PHY 规定。这里按擦除模型计数，未模拟误码。HE 接收记录从 Data 1 起算，不是空口帧。',
    run(i,v){
      const {data,lost,ok,count}=dcmObservation(i,v);
      return lessonResult('从低频到高频','同字母表示同一份',strip([['发送',data],['接收',data.map((s,j)=>lost.includes(j)?['×','orange']:s)]]),
        '保留 '+ok.size+' / '+count+' 份',i?(ok.size===2?'A 和 B 都还有可用的位置，但四格只装了两份独立内容。':ok.size?'只剩 '+[...ok][0]+' 能读到，另一个字母的两处都被遮住了。':'两个字母都没有可读的副本。'):'每格装不同的内容。没有额外位置可以补上受干扰的格子。',
        [['频率位置','4 个'],['不同信息',count+' 份'],['保留比例',ok.size/count*100+'%']],
        `去掉受扰位置，剩余字母去重后剩 ${[...ok].join('、')||'零份'}。占 ${ok.size} ÷ ${count} = ${ok.size/count*100}%。`,[
          ['查配置','接收元数据','DCM = '+i,'Data 1 的 B6 为 1 才表示 DCM 已知。Data 3 的 B12 是本次取值。',['he',i?'dcm':'bcc'],'mcs'],
          ['找配对','频率位置',data.join(''),i?'示意第一格和第三格带 A，第二和第四格带 B。':'每格单独传一个字母。'],
          ['看剩余','接收端',[...ok].join('、'),'只统计有观测的字母，不据此断定整个 MAC 帧能通过校验。']
        ]);
    }
  },
  evm:{
    check:'归一化使用四个参考点的总能量。重算时先合计误差平方，再开方，越界点数要单独统计。',
    basis:'这里按参考信号的平均功率归一化。与 IEEE 802.11ax-2021 的发射调制精度要求比较时，还要核对格式、调制档位和测试条件。',
    inactive:i=>!i?'所有点都在目标上。选择一种偏移情形，再调节偏移量。':'',
    application:'比较不同星座前要先统一平均功率、参考点来源和测量窗口。均方根 EVM 反映整组点偏离多远，误码率还取决于点间距、具体错误分布和译码结果。',
    name:'EVM',title:'误差矢量幅度',term:'Error Vector Magnitude',tags:'误差向量幅度 星座图 调制质量 RMS 发射质量',
    intro:'每次发送都有一个理想落点。手机实际看到的点离目标越远，就越容易把它认成旁边的点。把很多次偏差合在一起，就能衡量整段信号有多准。',
    question:'点越偏，读错的机会怎样变？',options:['无偏差','轻微偏移','明显偏移'],
    introScene(i){
      const m=this.run(i,this.setting);
      const results=this.options.map((label,j)=>{
        const sample=this.run(j,this.setting);
        return [label,[[concise(sample.evm)+'%','signal'],[sample.stats[2][1],j===2?'lost':'pass']]];
      });
      return scene('点偏离目标，不一定读错','跨过中央十字才换象限',m.diagram+
        scenarioTable(i,'误差与越界点数分开看',['偏移','整组 EVM','越界点'],results,'slot-map'),m.result,m.reason);
    },
    more:['还没读错，为什么误差已经不为零？','只要点偏离目标就有误差，跨过判决边界才可能被认成另一个点。点阵越密，留给同样偏移的空间通常越小。'],
    body:'用四个等能量 QPSK 参考点，按参考信号的平均功率归一化。均方根 EVM 是误差平方和与理想能量和之比的平方根。这里以发射端已知符号为参考。',
    ask:'固定目标点，逐渐增加误差幅度',variable:'偏移情形',adjust:'偏移量调节',range:[1,10,'档'],setting:5,
    heading:'累加四次误差，最后开方',scope:'四个参考点坐标均为 ±1。沿指定方向加入确定的偏差，尺度取第 5 档。横纵轴分别表示同相和正交分量。',refs:['evm','he'],
    example:'偏差长度依次为 0.4、0.2、0.2、0.4。平方和 0.4，四个理想点总能量 8，EVM = √(0.4/8) ≈ 22.36%。',
    limit:'不对应特定设备或认证门限。均方根误差和越界点数是不同指标。图中只统计越过判决边界的点。',
    run(i,v){
      const dx=[0,.4,1.2][i]*v/5,points=evmPoints(dx),r=evmRms(points);
      const outside=points.filter(p=>p.x*p.u<0||p.y*p.v<0).length;
      return {evm:r*100,...lessonResult('四次发送 · 十字是分界','两轴同尺度',evmPlot(points),
        '误差 '+concise(r*100)+'%',outside?'有 '+outside+' 个点越过界线，接收机可能认错。':r?'实际点偏了一些，但还没有越过中央分界。':'四次都正好落在目标上。',
        [['误差平方和',concise(8*r*r,4)],['参考能量','8'],['越界点',outside+' 个']],
        `误差长度为 ${concise(dx)}、${concise(dx/2)}、${concise(dx/2)}、${concise(dx)}。EVM = √(${concise(8*r*r,4)} ÷ 8) × 100% ≈ ${concise(r*100)}%。`,[
          ['定目标','参考点','总能量 8','每点的横纵分量平方相加得 2，共四点。'],
          ['量偏差','接收点',concise(dx),'第一点从 (1, 1) 移到 ('+concise(1-dx)+', 1)，误差矢量是两者的差。'],
          ['算比例','四点统计',concise(r*100)+'%','用全部误差平方和除以参考能量和，再开方，不能直接平均四段距离。']
        ])};
    }
  },
  fading:{
    ledger:'从多走的距离推到接收功率',
    check:'波峰和波谷相遇时，先把振幅相减，再把差值平方。把直达波的功率当作 100%，就能判断回波加强还是削弱了信号。',
    trial(i,v,m){
      const rows=['同相','差 ¼ 波长','差 ½ 波长'].map((label,j)=>{
        const {power}=echoResponse(v/10,-Math.PI*j/2);
        return [label,[[power,power<1?'cost':'gain']],concise(power*100)+'%'];
      });
      return scene('固定回波强度，换三种路程差','虚线为直达波单独的功率',
        measuredRows(rows,4,i,1)+trialNote('三行分别多走 0、1.5 和 3 cm。短于虚线表示相互抵消，超过虚线表示增强。'),
        '合成幅度 '+m.stats[2][1]+' 倍',
        i===2?(v===10?'两路一样强又相反，理想情况下完全抵消。':'回波越强，抵消越多。幅度还要平方，才得到图里的功率比例。'):
        i?'两路相差四分之一波。直达波的功率和回波功率在这里相加。':'两路一起起伏，幅度先相加。回波越强，增幅越大。');
    },
    basis:'按多径信道的复振幅叠加计算。ITU-R P.525-5 只用于自由空间传播背景，反射强度与附加相移都由算例指定。',
    application:'整条信道的信号格数变化不大时，个别频点仍可能落入深衰落。观察多组频点的响应，才能分辨整体变弱和局部抵消。',
    name:'多径衰落',title:'回波叠加与抵消',term:'Multipath Fading',tags:'反射 多径干涉 深衰落 相位差 驻波 衰减',
    intro:'同一个信号可以直接到手机，也能碰到墙再绕过来。两条路上的波峰要是一起到，信号会变强。波峰碰上波谷，就会互相抵消。',
    question:'路程只差三厘米，信号会怎样？',options:['一样远','多走 1.5 cm','多走 3 cm'],start:2,
    more:['手机移动三厘米就一定变弱吗？','三厘米说的是两条传播路径的长度差。手机移动时两条路径都可能变，具体差值取决于墙和手机的位置，反射也可能带来额外相位变化。'],
    body:'5 GHz 单频窄带示例，直达波幅度 1，反射波幅度 a。额外路程 Δd 决定相位差 φ = 2πΔd/λ。先按相位相加，再取模平方得相对功率。',
    ask:'改变反射强度，合成波还剩多少？',variable:'回波多走',adjust:'反射波相对幅度',range:[1,10,'成'],setting:8,
    heading:'从路程差算合成强度',scope:'5 GHz 波长取 6 cm，反射波幅度为直达的 0.8 倍。不计反射本身的相移。',refs:['paths','loss'],
    example:'额外路径 3 cm，刚好差半波。合成幅度 1 − 0.8 = 0.2，相对功率 0.2² = 4%。',
    limit:'单频、两条路径、固定幅度。不能直接预测整条宽信道吞吐量。保护间隔能减轻跨符号干扰，仍可能有频率选择性衰落。',
    run(i,v){
      const d=i*1.5,a=v/10,angle=-Math.PI*i/2,{gain,power,angle:shift}=echoResponse(a,angle);
      return lessonResult('蓝色直达，橙色反射','粗绿线是合成波',sinePlot([[1,0],[a,angle],[gain,shift]],'相位相差 '+90*i+' 度'),
        '相对功率 '+concise(100*power)+'%',['两路一起起伏，合起来比单独的直达波更强。','两路错开四分之一周期，波峰不再同时到达。','波峰遇到波谷，互相抵消。两路一样强时，这个频点甚至能完全抵消。'][i],
        [['路程差',d+' cm'],['相差',90*i+'°'],['合成幅度',concise(gain,3)]],
        `相位差 = 360° × ${d} ÷ 6。相对功率 = 1 + ${a}² + 2 × ${a} × cos(${90*i}°) = ${concise(power,4)}。`,[
          ['取波长','5 GHz','6 cm','取光速 3 × 10⁸ m/s，除以 5 × 10⁹ Hz。'],
          ['对齐波峰','反射路径',90*i+'°','额外的 '+d+' cm 占波长的 '+i+'/4。'],
          ['合成','接收端',concise(power*100)+'%','直达波幅度取 1，两路按相位相加后，合成幅度为 '+concise(gain,3)+'。平方得到相对功率。']
        ]);
    }
  },
  csi:{
    ledger:'放大第 5 个频点的接收记录',
    check:'训练符号已知，接收值除以发送值就能估计这个频点的响应。幅度表示强弱，角度表示相位变化。',
    trial(i,v,m){
      const {bins}=m;
      const points=bins.map(({gain},j)=>[30+70*j,110-55*gain]);
      const low=Math.min(...bins.map(b=>b.gain));
      const weakest=bins.flatMap(({gain},j)=>Math.abs(gain-low)<1e-8?[j+1]:[]);
      const graph=plotLine([[6,55],[334,55]],'#858981',1)+plotLine(points,'#146e60',2.5)+
        points.map(([x,y],j)=>{
          const tone=i&&weakest.includes(j+1)?'#b43c0c':'#146e60';
          return plotDot(x,y,tone,5)+plotLabel(x,y-10,concise(bins[j].gain,3),tone)+plotLabel(x,124,'第 '+(j+1)+' 点');
        }).join('');
      const label=i?'最弱在第 '+weakest.join('、')+' 点':'五个点一样强';
      return scene('五个频点的相对幅度','灰线是只有直达波时的 1 倍',
        lessonPlot('频点 1 到 5 的幅度依次为 '+bins.map(b=>concise(b.gain,3)).join('、'),graph,136)+
        trialNote('横轴从低频到高频，相邻两点相隔 312.5 kHz。连线只帮助比较这五个采样值。'),
        label,i?'回波晚到 '+v+' ns 时，最低幅度为 '+concise(low,3)+' 倍。中心点保持同相，两边的频点会随延迟改变。':
        '没有回波参与叠加，五个点都在基线上。');
    },
    basis:'IEEE 802.11ax-2021 第 27.3.11.10 节定义 HE-LTF。接收机可用训练信号估计信道，图中的五组结果是本地观测。',
    inactive:i=>!i?'只有直达路径。加一条回波后，才能改变它的延迟。':'',
    application:'一对天线得到一列复数，多对天线则在每个频点组成矩阵。压缩波束成形报告可用于计算发送方向，但只凭报告里的量化角度不能恢复任意设备的原始测量。',
    name:'CSI',title:'信道状态信息',term:'Channel State Information',tags:'信道响应 频率选择性 信道探测 子载波 幅度 相位',
    intro:'手机不只知道整条信号强不强，还可以分频率看哪些变弱、哪些节奏被推迟。把这些变化记下来，就得到一份更细的信道描述。',
    question:'五个频点会一起变强或变弱吗？',options:['只有直达','加一条回波'],
    introScene(i){
      const m=this.run(i,this.setting);
      const rows=[['发送',[1,1,1,1,1].map(x=>[x,'silent'])],
        ['收到',m.bins.map(({gain})=>[concise(gain),gain<1?'lost':'pass'])],
        ['偏转',m.bins.map(({angle})=>[concise(angle*180/Math.PI,0)+'°','signal'])]];
      return scene('发出相同的五个训练值','收到的幅度和相位分别读',
        scenarioTable(null,'从低到高五个频点，发送相位均为零',['频点',1,2,3,4,5],rows,'slot-map')+
        signalReadout([['中心 · 第 3 点',concise(m.bins[2].gain)+' 倍'],['右端 · 第 5 点',concise(m.bins[4].gain)+' 倍']]),m.result,
        i?'回波在中心同向叠加，在两端反向抵消。第 2、4 点虽然一样强，偏转方向却相反。':'发送幅度都为 1、相位都是 0°。本例只有直达波，收到的每个点都和发送时一样。');
    },
    more:['CSI 等于信号格数吗？','格数把接收情况浓缩成一个提示。CSI 可以逐个频点、逐对天线记录幅度与相位。把 CSI 压缩后提供的波束反馈，也不等于完整的原始观测。'],
    body:'固定一对收发天线，观察五个频点。中心点上两路同相，离中心越远，相同的延迟对应的相位差越大。看哪几个点的幅度最低。',
    variable:'传播路径',ask:'改变回波延迟，哪些频点受影响最大？',adjust:'额外延迟',range:[100,1200,'ns'],setting:800,
    heading:'第 5 个频点的幅度怎么算？',scope:'五个频点间隔为 312.5 kHz，中心为参考频率。有回波时，它比直达晚 800 ns，额外幅度为 0.6。',refs:['recover','paths','coding','he'],
    example:'最右频点相差 625 kHz。多走 800 ns 等于多转半圈，所以幅度为 1 − 0.6 = 0.4。中心点幅度为 1.6。',
    limit:'频点是局部采样，中心不特指 OFDM 的直流子载波。没有天线校准、噪声或量化。原始 CSI 没有固定的通用 MAC 载荷字段。',
    run(i,v){
      const bins=estimateBins(v,i*.6),g=bins.map(b=>b.gain),min=Math.min(...g);
      return {...lessonResult('幅度与相位','下排是频点编号',channelDots(bins),
        i?'最弱只有 '+concise(min)+' 倍':'五个频点一样强',i?'同样的回波在不同频率上错开的角度不同。有些地方叠加，有些地方抵消。':'只有直达路径，图里没有额外的强弱起伏。',
        [['最小幅度',concise(min)],['最大幅度',concise(Math.max(...g))],['右端相位',concise(bins[4].angle*180/Math.PI,1)+'°']],
        i?`H(f) = 1 + 0.6 exp(−j2π fτ)。f 是相对中心频率的偏移，τ = ${v} ns。取五个复数的模，最小 ${concise(min,3)}，最大 ${concise(Math.max(...g),3)}。`:'只有一条幅度为 1 的直达路径，五个频点的响应均为 1，相位均为 0°。',[
          ['选频点','接收端','+625 kHz','第 5 点比中心高两个间隔。用接收的训练值除以已知发送值，就得到这个频点的信道响应 H。'],
          ['算相位','回波',i?'滞后 '+concise(v*.225)+'°':'没有回波',i?'625000 × '+v+' × 10⁻⁹ = '+concise(v*.000625,5)+' 圈。'+(v===800?'半圈刚好与直达波反向。':'按角度叠加。'):'只有直达波，作为参考。'],
          ['叠加','接收端','幅度 '+concise(g[4]),i?(v===800?'相反的两路相减，1 − 0.6 = 0.4。':'把回波和直达波相加。')+'这是本地估计，不能据此断定已经反馈。':'没有额外路径，幅度仍为 1。']
        ]),bins};
    }
  }
};
