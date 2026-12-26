// Three ways to look at a transmission. Each lesson uses its own local example.
const radioLessons = {
  ofdm: {label:'子载波', diagram:ofdmLab, detail:guardInterval, refs:['ofdm','he']},
  ofdma: {label:'分配频率', diagram:ofdmaLab, detail:()=>exchange('ofdma'), refs:['ru','trigger'],
    question:'速率没提高，为什么小包能更快传完？', model:airtimeModel},
  mu: {label:'复用空间', diagram:muMimoLab, detail:()=>exchange('mu'), refs:['sounding','trigger','ru'],
    question:'预编码怎样抵消用户间干扰？', model:precodingModel}
};
function radioLinks(id) {
  if (!radioLessons[id]) return '';
  return `<nav class="radio-nav" aria-label="从 OFDM 到多用户传输">
    ${Object.entries(radioLessons).map(([key,item])=>`<a href="#features/${key}" ${key===id?'aria-current="page"':''}>
      <b>${features[key][0]}</b><span>${item.label}</span></a>`).join('')}
  </nav>`;
}

// Ideal rectangular observation window. Positions are normalized by subcarrier spacing.
function ofdmLab() {
  const he=pick('he',1), offset=pick('detune',0)/4;
  const useful=he?12.8:3.2, spacing=1000/useful;
  const sinc=x=>x===0?1:Math.abs(Math.sin(Math.PI*x)/(Math.PI*x));
  const bins=[-2,-1,0,1,2];
  const x=f=>300+100*f, y=a=>143-a*125;
  const curve=k=>Array.from({length:301},(_,i)=>{
    const f=i/50-3;
    return (i?'L':'M')+x(f).toFixed(1)+' '+y(sinc(f-k-offset)).toFixed(2);
  }).join('');
  const graph=`<div class="tones">
    <div class="scope-line"><span>20 MHz · ${he?256:64} 点 FFT</span><span>归一化幅度</span></div>
    <svg viewBox="0 0 600 158" role="img" aria-label="五条相邻子载波的幅度谱，橙点标记中间子载波在各接收频点的幅度">
      <path d="M0 143H600" stroke="#9a9a93"/>
      ${bins.map(k=>`<path d="M${x(k)} 5V143" stroke="#acada7" stroke-dasharray="4 4"/>`).join('')}
      ${bins.filter(k=>k).map(k=>`<path d="${curve(k)}" fill="none" stroke="#607b80" stroke-width="1.8"/>`).join('')}
      <path d="${curve(0)}V143H0Z" fill="#f4511b15"/>
      <path d="${curve(0)}" fill="none" stroke="#ed5017" stroke-width="3"/>
      ${bins.map(k=>`<circle r="5.5" cx="${x(k)}" cy="${y(sinc(k-offset))}" stroke="#fff" stroke-width="1.5" fill="#d43e08"/>`).join('')}
    </svg>
    <div class="tone-axis">${bins.map(k=>`<span>${k?'k '+(k>0?'+':'−')+' '+Math.abs(k):'k'}</span>`).join('')}</div>
    <p>虚线标记接收机的 FFT 频点，橙点显示子载波 k 在这些频点的幅度。</p>
  </div>`;
  const leak=(sinc(1-offset)**2*100).toFixed(1);
  return experiment('频谱重叠，为什么还能分开？',
    choices('he','20 MHz 数据符号',['802.11a','Wi-Fi 6 · HE'],1)+choices('detune','收发频率偏差',['对齐','右偏 ¼ 个间隔']),
    graph+metrics(['有效符号时长',useful+' μs'],['子载波间隔',spacing+' kHz'],['泄漏到 k + 1',leak+'%']),
    `相邻子载波间隔 Δf = 1 / 有效符号时长。${offset?
      `所有子载波相对接收频点向右偏移，橙色子载波有约 ${leak}% 的理想峰值功率落到右邻频点，形成载波间干扰（ICI）。`:
      '在一个完整的有效符号内，相邻子载波恰好多走一个周期。接收机在 k 处取值时，其他曲线都过零，这就是正交。'} 这里仅画出 ${he?'242 个有效子载波中的 5 个。共 234 个数据子载波和 8 个导频。':'52 个有效子载波中的 5 个。共 48 个数据子载波和 4 个导频。'}`);
}

function guardInterval() {
  const gi=guardTimes[pick('guard',0)], delay=[0.4,1.2,2.4][pick('echo',1)];
  const excess=Math.max(0,delay-gi);
  return `<header><h2>反射波晚到，保护间隔能挡住多少？</h2><span>Wi-Fi 6 · HE</span></header>
    <div class="lab-controls">${choices('guard','保护间隔 GI',['0.8 μs','1.6 μs','3.2 μs'])}
      ${choices('echo','反射路径额外时延',['0.4 μs','1.2 μs','2.4 μs'],1)}</div>
    ${echoDiagram(gi,delay)}
    <p class="radio-caption">仅放大符号开头的 8 μs。斜纹代表上一个符号，虚线标出取样起点。</p>
    <p class="radio-result" role="status">${excess?`上一符号的反射尾部侵入取样窗口 ${excess.toFixed(1)} μs，可能造成符号间干扰（ISI）。`:'延迟落在 GI 内。接收机开始取样时，上一符号的尾部已经过去。'}GI 从当前符号末尾复制而来，称为循环前缀。加长它能容纳更长的回波，也会让每个符号占用更多时间。当前总时长为 12.8 + ${gi} = ${(12.8+gi).toFixed(1)} μs。${toRate('gi','比较三档 GI 的速率',{gi,echo:delay})}</p>`;
}

function echoDiagram(gi,delay) {
  const scale=t=>(100*t/8).toFixed(3)+'%';
  return `<div class="gi-chart" style="--gi:${scale(gi)};--delay:${scale(delay)}">
    <div><b>直达</b><div><i>GI</i><span>有效符号</span></div></div>
    <div><b>反射</b><div><em></em><i>GI</i><span>${delay+gi>6.4?'符号':'有效符号'}</span></div></div>
    <div><b>接收</b><div>${delay>gi?`<em style="width:${scale(delay-gi)}"></em>`:''}<span>FFT 取样窗口 →</span></div></div>
  </div>`;
}

// HE, 20 MHz. Tone counts include pilot tones. Each letter has one spatial stream.
const ruPlans=[
  [[242,'A']],
  [[106,'A'],[26,'B'],[106,'C']],
  Array.from('ABCDEFGHI',name=>[26,name]),
  [[106,'AD'],[26,'B'],[106,'C']]
];
function ofdmaLab() {
  const plan=pick('plan',1), units=ruPlans[plan], selected=pick('unit',0);
  const [tones,users]=units[selected];
  const index=[0,5,11][pick('mcs',1)];
  const {mod,bits,num,den}=mcsTable[index];
  const dataTones={26:24,106:102,242:234};
  const rate=n=>phyRate({mcs:index,gi:0.8,nss:1},dataTones[n]).mbps;
  const total=units.reduce((sum,[n,names])=>sum+rate(n)*names.length,0);
  const count=units.reduce((sum,[,names])=>sum+names.length,0);
  const map=`<div class="ru-map">
    <div class="scope-line"><span>20 MHz · 同一时刻</span><span>低频 → 高频</span></div>
    <div class="ru-grid" role="group" aria-label="选择一个资源单元" style="grid-template-columns:${units.map(([n])=>n+'fr').join(' ')}">
      ${units.map(([n,names],i)=>`<button data-choice="unit" data-value="${i}" aria-pressed="${i===selected}" aria-label="终端 ${names.split('').join(' 和 ')}，${n} 个子载波">
        <span>${Array.from(names,name=>`<b>${name}</b>`).join('')}</span><small>${n}</small>
      </button>`).join('')}
    </div>
    <p>${plan?'点选色块查看 RU。':'整段信道留给终端 A。'}字母代表终端，数字是子载波数。${plan===3?'A 和 D 在同一个 RU 上各用一条空间流。':'图中省略空子载波。'}</p>
    <div class="ru-calc"><strong>${users.split('').join('、')} · ${tones} 个子载波</strong>
      <span>${dataTones[tones]} 个数据 + ${tones-dataTones[tones]} 个导频</span>
      <div>${dataTones[tones]} × ${bits} × ${num}/${den} ÷ 13.6 μs = <b>${rate(tones).toFixed(1)} Mbps</b> / 流</div>
    </div>
  </div>`;
  const result=[
    '单用户使用整个 20 MHz 的 242 个有效子载波。切换到多用户分配，比较每条流的速率和所有用户的总和。',
    'A 和 C 各用 106 个子载波，B 只用中间的 26 个。三台终端能同时传输，分到较小 RU 的终端每个符号携带的比特更少。',
    '9 台终端可以同时接收各自的短报文。小 RU 也要留出导频，因此各流的标称速率相加仍低于整段单流速率。',
    '横向划分 RU 用的是 OFDMA，左侧 RU 内再用 MU-MIMO 分开 A 和 D。此处总速率增加来自额外的空间流。'
  ][plan];
  return experiment('20 MHz 能分给几台终端？',
    choices('plan','资源分配',['单用户','3 个 RU','9 个 RU','混合复用'],1)+choices('mcs','调制与编码方案',['MCS 0','MCS 5','MCS 11'],1),
    map+metrics(['同时服务',count+' 台'],['全带宽单流',rate(242).toFixed(1)+' Mbps'],['本次合计',total.toFixed(1)+' Mbps']),
    `${result}本例每台终端用一条流，采用 ${mod}、${num}/${den} 码率和 0.8 μs 保护间隔。上方计算的是物理层速率，未扣除协议开销。${toRate('mcs','拆解 MCS '+index,{mcs:index,nss:1,bw:20})} ${toRate('phy','计算 20 MHz 整带单流速率',{mcs:index,nss:1,bw:20})}`);
}

// A and B each have two equal blocks of data. Each block uses two streams for one interval.
function muMimoLab() {
  const requested=pick('parallel',1), condition=pick('separation',0);
  const parallelRounds=requested?[2,1,0][condition]:0;
  const rounds=[];
  for (let i=0;i<2;i++) {
    if (i<parallelRounds) rounds.push('AB');
    else rounds.push('A','B');
  }
  const bands=`<div class="mu-map">
    <div class="mu-topology">
      <b>${icon('waves',22)}AP · 4×4</b><span>同一信道</span>
      <b>${icon('phone',20)}A · 2×2</b><b>${icon('phone',20)}B · 2×2</b>
    </div>
    <div class="scope-line"><span>可用空间流 ↑</span><span>发送时间 →</span></div>
    <div class="mu-slots" role="img" aria-label="${rounds.map((r,i)=>`第 ${i+1} 段给 ${r==='AB'?'A 和 B':r}`).join('，')}">
      <div class="mu-axis"><span>2 条</span><span>2 条</span><small>时段</small></div>
      ${[0,1,2,3].map(i=>{
        const names=rounds[i]||'';
        const block=name=>name?`<b class="user-${name}">${name}<small> × 2</small></b>`:'<i></i>';
        return `<div class="mu-slot">${block(names[1])}${block(names[0])}<small>${names?(names.length===2?'MU':'SU')+' '+(i+1):'—'}</small></div>`;
      }).join('')}
    </div>
    <p>每个色块用两条空间流传一份数据。上下对齐的色块同时发送，斜纹表示没有使用的空间或时间。</p>
  </div>`;
  const result=!requested?'采用单用户 MIMO 时，每个时段由一台终端接收两条流。A、B 各有两份数据，共需四个时段。':[
    '两组信道能分开。接入点在每个时段给 A 和 B 各发两条流，两个时段就能完成。',
    '第一轮可以并发。之后两组信道变得相似，示例中的接入点改为先发给 A，再发给 B。',
    '两组信道过于相似，难以压低另一用户的干扰。示例中的接入点退回单用户传输，逐台发送。'
  ][condition];
  return experiment('四条空间流，能同时给谁用？',
    choices('parallel','下行调度',['仅分时 SU','允许并发 MU'],1)+
      (requested?choices('separation','两台终端的信道特征',['容易区分','随后变相似','始终相似']):''),
    bands+metrics(['最多同时服务',parallelRounds?'2 台':'1 台'],['最多并发流',parallelRounds?'4 条':'2 条'],['传完四份数据',rounds.length+' 个时段']),
    result+'这里固定每条流的速率，省略探测、确认和重传。实际调度也会考虑队列中有多少数据。'+toRate('nss','查看单台终端的两条空间流',{nss:2}));
}

function exchange(id) {
  const spatial=id==='mu', uplink=pick('uplink',spatial?0:1);
  const steps=uplink?[
    ['Basic Trigger','AP → 终端',spatial?
      'AP 在用户信息中为 A 和 B 指定同一个 RU，分配不同的起始空间流及流数。例如 A 用第 1、2 条，B 用第 3、4 条。':
      'AP 用关联标识 AID 指明要发送的终端，为各终端分配不同的 RU，并给出上行长度、调制编码等参数。'],
    ['HE TB PPDU','终端 → AP',`终端对齐发送时刻和频率，调整功率，再发送触发式物理层数据包（HE TB PPDU）。${spatial?'多台终端在同一 RU 上发数据，AP 利用训练字段估计各路信道，再分离各用户的信号。':'各终端在各自的 RU 内发送，AP 从不同子载波组取回各台终端的数据。'}`],
    ['Multi-STA BlockAck','AP → 终端','AP 可以在一帧里分别报告各终端哪些数据已收到，便于它们只重传缺失的部分。']
  ]:spatial?[
    ['NDPA → NDP','AP → 终端','AP 先用 NDPA 通知要参加探测的终端，再发没有业务载荷的 NDP。终端用已知的训练信号测量各根天线到自己的信道。'],
    ['BFRP Trigger','AP → 终端','在这个触发式反馈示例中，AP 用波束成形报告轮询帧安排终端回传测量结果。此时调度的是反馈。'],
    ['压缩波束成形反馈','终端 → AP','各终端回报压缩后的信道信息。AP 据此选择能同时服务的用户，计算每根天线发射各条流时的幅度与相位权重。'],
    ['HE MU PPDU','AP → 终端','AP 对数据流加权后同时发射，让每台终端容易接收自己的数据，并减小另一台终端所受的干扰。看同一 RU 上是否有多个用户和各自的空间流。']
  ]:[
    ['选择用户与 RU','AP 调度','AP 根据每台终端的待发数据和链路条件选择 RU 与调制编码。短报文可以用小 RU，数据量大的用户可以用较大的 RU。'],
    ['HE-SIG-B','AP → 终端','下行多用户传输的信令字段给出 RU 布局和用户信息。终端找到自己的标识，确定该接收哪些子载波。'],
    ['HE Data','AP → 终端','多个用户的数据位于同一个物理层传输单元（PPDU）的不同 RU 上。各 RU 共享结束时间，数据提前发完的用户可能需要填充。'],
    ['BlockAck','终端 → AP','一种确认方式是 AP 通过 MU-BAR 请求确认，终端按分配的资源回传块确认。']
  ];
  const hint=uplink?'Basic Trigger 表明 AP 作了安排。还要核对随后同一响应时段内的上行数据，才能判断有几台终端真正参与。':
    spatial?'探测和反馈可以先完成，再用于后面的多次发送。终端移动会让反馈逐渐失效，AP 可能重新探测或改用分时。':'HE-SIG-B 和 HE Data 是同一个下行 PPDU 的不同部分。只有看到不同用户占用不同 RU，才能确认这里使用了频分多址。';
  return `<header><h2>${spatial?'空间流是怎样分开的？':'终端怎样知道该用哪个 RU？'}</h2><span>Wi-Fi 6 · 帧交换示例</span></header>
    <div class="lab-controls">${choices('uplink','传输方向',['下行 · AP 发给终端','上行 · 终端发给 AP'],spatial?0:1)}</div>
    <ol class="radio-steps">${steps.map(([frame,who,explain],i)=>`<li>
      <i>${i+1}</i><div><strong>${frame}</strong><small>${who}</small></div><p>${explain}</p>
    </li>`).join('')}</ol>
    <p class="radio-result" role="status">${hint}</p>`;
}

// Independent, deliberately small models to isolate scheduling overhead and precoding.
function airtimeModel() {
  const pattern=pick('traffic',0);
  const bytes=Array(9).fill(pattern===1?1500:96);
  if (pattern===2) bytes[0]=1500;
  const symbols=(size,data)=>Math.ceil(size*8/(data*4));
  const su=bytes.reduce((sum,size)=>sum+symbols(size,234),0);
  const mu=Math.max(...bytes.map(size=>symbols(size,24)));
  const times=[su*13.6+9*100,mu*13.6+160];
  const longest=Math.max(...times);
  const bars=times.map((t,i)=>`<div>
    <strong>${i?'9 个 RU':'逐台传输'}</strong>
    <span><i style="width:${t/longest*100}%"><b style="width:${(i?160:900)/t*100}%"></b></i></span>
    <output>${t.toFixed(1)} μs</output>
  </div>`).join('');
  return `${choices('traffic','9 台终端的下行数据量',['各 96 B','各 1500 B','仅 A 为长包'])}
    <div class="airtime-chart">${bars}</div>
    <div class="airtime-key"><span>信令等开销</span><span>数据符号时间</span></div>
    <p role="status">${[
      '9 台终端各收一个小包。逐台发送要承担 9 次开销，OFDMA 只调度一轮，所以节省的时间主要来自信令和确认。',
      '9 台终端各收 1500 字节。分给每台的带宽变小，传数据的时间更长，合并调度仍可节省一部分开销。',
      'A 收 1500 字节，其他 8 台各收 96 字节。均分 9 个小 RU 时，整轮要等 AP 把长包发给 A，短包所在的 RU 需要填充。此时逐台发送反而更快，也可以考虑给 A 更大的 RU。'
    ][pattern]}</p>
    <p>逐台发送共 ${su} 个数据符号，9 个 RU 并行时用时最长的终端需要 ${mu} 个符号。两种方案分别加上 9 × 100 μs 和 1 × 160 μs 的示例开销。</p>
    <small>独立估算，固定 20 MHz、单流 MCS 5、每符号 13.6 μs。整带每符号传 936 位，26 个子载波的 RU 传 96 位。符号数向上取整。开销为教学假设，省略服务位、尾位和重传。</small>`;
}
function precodingModel() {
  const coded=pick('weighted',1), same=pick('samePath',0);
  const a=coded?'2a':'a + b', b=same?a:coded?'2b':'a − b';
  return `<div class="model-controls">
      ${choices('weighted','接入点发送方式',['分别发送','预编码'],1)}
      ${choices('samePath','两台终端的信道',['可区分','完全相同'])}
    </div>
    <p>换成更小的例子。AP 用两根天线同时发送符号 a 和 b，终端 A 只想收到 a，终端 B 只想收到 b。</p>
    <div class="precoding">
      <div><span>天线 1</span><b>x₁ = ${coded?'a + b':'a'}</b></div>
      <div><span>天线 2</span><b>x₂ = ${coded?'a − b':'b'}</b></div>
      <div><span>终端 A</span><b>x₁ + x₂ = ${a}</b></div>
      <div><span>终端 B</span><b>x₁ ${same?'+':'−'} x₂ = ${b}</b></div>
    </div>
    <p role="status">${same?'两台终端都收到相同的叠加信号。无论怎样调整发送权重，都不能在这里分出两个独立数据流。':coded?
      '第二根天线的信号到达 B 时相位翻转。A 处的 b 与 −b 抵消，B 处的 a 与 −a 抵消，两台终端就能同时收到各自的数据。':
      '两台终端都收到了两根天线的信号。A 收到 a 与 b 的和，B 收到两者的差，各自都混入了另一用户的数据。'}</p>
    <small>这里只看一个子载波，信道系数简化成 +1 和 −1，忽略噪声与发射功率归一化。2a 表示振幅相加，数据量没有翻倍。</small>`;
}
function radioModel(id) {
  const item=radioLessons[id];
  if (!item?.model) return '';
  return `<details class="radio-model"><summary>${icon('tune',18)}${item.question}${icon('down',18)}</summary>
    <div class="model-body">${item.model()}</div></details>`;
}

function radioNotes(id) {
  if (!radioLessons[id]) return '';
  const notes={
    ofdm:[
      ['FFT 有 256 个频点，为什么只用 242 个？','以 20 MHz 的 Wi-Fi 6 单用户数据为例，直流附近和频带边缘留有空频点。242 个有效子载波里还有 8 个导频，只有 234 个用于传数据。保护间隔占用的是时间，空频点占用的是频率。']
    ],
    ofdma:[
      ['26 个子载波对应多宽的频率范围？','Wi-Fi 6 的子载波间隔是 78.125 kHz。26 × 78.125 kHz 约为 2.03 MHz，其中 24 个载数据、2 个作导频。20 MHz 还可使用 52、106 或 242 个子载波的 RU。更宽的信道还能容纳 484、996 或 2×996 等规格。RU 的大小与位置需要符合规定的分配表。'],
      ['速率公式中的 13.6 和 6 从哪里来？','以 MCS 5 为例，64-QAM 的每个星座点承载 6 个编码比特，码率 2/3。一个数据符号的有效时长是 12.8 μs，加上 0.8 μs 的 GI 共 13.6 μs。106 个子载波中有 102 个传数据，所以单流约为 102 × 6 × 2/3 ÷ 13.6 = 30 Mbps。'],
      ['只看到 HE MU，能确认用了 OFDMA 吗？','HE MU 描述下行物理层格式。要分辨 OFDMA 与 MU-MIMO，还要对照同一次传输中的用户和 RU。不同用户分占不同 RU 是频分复用，多个用户共用同一 RU 的不同空间流是空间复用。两者可以同时出现。']
    ],
    mu:[
      ['看到了 MU-RTS，为什么还不能说两台终端在并发？','MU-RTS 用于保护接下来的传输。即使看到了控制帧，仍需核对紧随其后的数据。上行应检查触发帧的用户、RU 和空间流分配，再看相应的 HE TB 数据。只见一个用户时，证据不足以说明发生了多用户并发。'],
      ['两台终端都在传数据，怎样区分分时与并发？','对照同一物理层传输单元内的用户分配。下行若连续两次各服务一台终端，就是分时。若同一次在同一 RU 给 A、B 分配不同的空间流，就是 MU-MIMO。仅看到 QoS Data，或采集设备未导出完整物理层信息时，应保留判断。'],
      ['空口能并发，为什么端到端吞吐量没翻倍？','终端 A 通过同一半双工信道的 AP 把数据发给 B 时，要先上行再下行。MU-MIMO 可以让多个用户在同一方向并发，无法省掉另一个方向的转发。探测反馈、速率差异、重传和有线出口也会影响结果。']
    ]
  };
  return lessonNotes(id==='mu'?'怎样读懂多终端测试结果？':id==='ofdma'?'读懂 RU 和速率':'子载波与数据',notes[id],radioLessons[id].refs);
}
function lessonNotes(title,notes,refs) {
  return `<section class="radio-notes"><h2>${title}</h2>
    ${notes.map(([q,a])=>`<details><summary>${q}${icon('down',16)}</summary><p>${a}</p></details>`).join('')}
    <div>${refs.map(ref=>`<a href="${reading[ref][1]}" target="_blank" rel="noopener noreferrer">${reading[ref][0]} ${icon('external',12)}</a>`).join('')}</div>
  </section>`;
}
