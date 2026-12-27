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
  const stage=pick('stage',0);
  const [frame,who,explain]=steps[stage];
  const local=who==='AP 调度', reverse=who==='终端 → AP';
  return `<header><h2>${spatial?'空间流是怎样分开的？':'终端怎样知道该用哪个 RU？'}</h2><span>Wi-Fi 6 · 帧交换示例</span></header>
    <div class="lab-controls">${choices('uplink','传输方向',['下行 · AP 发给终端','上行 · 终端发给 AP'],spatial?0:1)}</div>
    <ol class="radio-steps" aria-label="点选帧交换步骤" style="--steps:${steps.length}">${steps.map(([title,direction],i)=>`<li>
      <button data-choice="stage" data-value="${i}" aria-pressed="${i===stage}">
        <i>${i+1}</i><strong>${title}</strong><small>${direction}</small>
      </button>
    </li>`).join('')}</ol>
    <div class="radio-exchange" role="status">
      <div class="radio-direction" aria-label="${who}">
        <b class="${reverse?'':'sending'}">${icon('waves',20)}AP</b>
        <span>${frame}<i>${local?'':icon(reverse?'left':'right',20)}</i></span>
        <b class="${reverse?'sending':''}">${icon('phone',19)}终端</b>
      </div>
      <p>${explain}</p>
    </div>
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
