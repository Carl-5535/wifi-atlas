// Regular HE / EHT data modes. One row per MCS index. DCM and DUP are excluded.
const mcsTable=[
  [1,1,2],[2,1,2],[2,3,4],[4,1,2],[4,3,4],[6,2,3],[6,3,4],
  [6,5,6],[8,3,4],[8,5,6],[10,3,4],[10,5,6],[12,3,4],[12,5,6]
].map(([bits,num,den])=>({bits,num,den,mod:bits===1?'BPSK':bits===2?'QPSK':2**bits+'-QAM'}));
const fullBandTones={20:234,40:468,80:980,160:1960,320:3920};
const guardTimes=[0.8,1.6,3.2];
const echoTimes=[0.4,1.2,2.4,3.6];
const streams=[1,2,3,4,5,6,7,8];
const rateDefault={gen:6,bw:80,mcs:11,nss:2,gi:0.8};
const rateLessons={
  mcs:{label:'调制与编码',diagram:mcsLesson},
  gi:{label:'符号时间',diagram:giLesson},
  nss:{label:'并行传输',diagram:nssLesson},
  phy:{label:'速率计算器',diagram:phyLesson}
};
function phyRate({bw,mcs,nss,gi},tones=fullBandTones[bw]) {
  const {bits,num,den}=mcsTable[mcs];
  const symbol=(128+gi*10)/10;
  const data=tones*bits*num*nss/den;
  return {tones,symbol,data,mbps:data/symbol};
}
const rateNumber=value=>Number(value.toFixed(1)).toString();
const rateText=cfg=>rateNumber(phyRate(cfg).mbps)+' Mbps';

// The five parameters travel together in the hash. Local demonstrations may
// also store a path delay or stream limits, never used as a rate multiplier.
function rateState(id,key) {
  const link=readRate(key);
  if (id==='gi') return {echo:1.2,...link};
  if (id==='nss') {
    const size=[2,4,8].find(n=>n>=link.nss);
    return {tx:Math.max(size,4),rx:size,rank:Math.max(size,4),...link};
  }
  return link;
}
function readRate(key) {
  if (!key) return {...rateDefault};
  const [gen,bw,mcs,nss,gi,echo,tx,rx,rank]=key.split('-').map(Number);
  if (![6,7].includes(gen) || !Object.hasOwn(fullBandTones,bw) || !Number.isInteger(mcs)
    || !mcsTable[mcs] || !streams.includes(nss) || !guardTimes.includes(gi)
    || (gen===6 && (mcs>11 || bw>160))) return {...rateDefault};
  const state={gen,bw,mcs,nss,gi};
  if (echoTimes.includes(echo)) state.echo=echo;
  if ([tx,rx,rank].every(v=>[1,2,4,8].includes(v) && v>=nss)) Object.assign(state,{tx,rx,rank});
  return state;
}
function rateHash(id,state) {
  const {gen,bw,mcs,nss,gi,echo,tx,rx,rank}={...rateDefault,...state};
  const parts=[gen,bw,mcs,nss,gi];
  if (id==='gi' && echo && echo!==1.2) parts.push(echo);
  if (id==='nss' && tx && (tx!==4 || rx!==2 || rank!==4)) parts.push(0,tx,rx,rank);
  const defaults=parts.join('-')===Object.values(rateDefault).join('-');
  return '#features/'+id+(defaults?'':'/'+parts.join('-'));
}
function toRate(id,title,state) {
  return `<a class="rate-inline" href="${rateHash(id,state)}">${title} ${icon('right',14)}</a>`;
}
function rateLinks(id) {
  if (!Object.hasOwn(rateLessons,id)) return '';
  return `<nav class="radio-nav rate-nav" aria-label="速率与吞吐量">
    ${Object.entries(rateLessons).map(([key,item])=>`<a href="#features/${key}" ${key===id?'aria-current="page"':''}><b>${features[key][0]}</b><span>${item.label}</span></a>`).join('')}
  </nav>`;
}
function syncRateLinks(id) {
  for (const link of app.querySelectorAll('.rate-nav a,.lesson-nav a,.chapter-items a')) {
    const target=link.hash.split('/')[1];
    if (Object.hasOwn(rateLessons,target)) link.setAttribute('href',rateHash(target,labState));
  }
  const hash=id==='phy'?syncPhyTrafficLinks(labState):rateHash(id,labState);
  if (location.hash!==hash) history.replaceState(history.state,'',hash);
}
function changeRate(root,button,keyboard) {
  const id=root.dataset.lesson,{choice,value}=button.dataset;
  if (button.hasAttribute('data-reset')) labState=rateState(id);
  else if (choice) {
    labState[choice]=Number(value);
    if (id==='mcs' && labState.mcs>11) labState.gen=7;
    if (labState.gen===6) {
      labState.bw=Math.min(labState.bw,160);
      labState.mcs=Math.min(labState.mcs,11);
    }
    if (id==='nss') labState.nss=Math.min(labState.nss,labState.tx,labState.rx,labState.rank);
  } else return;
  const lab=root.querySelector('.lab');
  lab.innerHTML=labFor(id);
  syncRateLinks(id);
  if (keyboard) {
    const selector=choice?`[data-choice="${choice}"][data-value="${value}"]`:'[data-reset]';
    lab.querySelector(selector)?.focus({preventScroll:true});
  }
}
function rateOptions(key,label,values,format=String,disabled=()=>false) {
  return `<div class="choice-row" role="group" aria-label="${label}"><b>${label}</b><div>${values.map(v=>
    `<button type="button" data-choice="${key}" data-value="${v}" aria-pressed="${labState[key]===v}" ${disabled(v)?'disabled':''}>${format(v)}</button>`).join('')}</div></div>`;
}
function rateStrip() {
  const {gen,bw,mcs,nss,gi}=labState;
  return `<a class="rate-strip" href="${rateHash('phy',labState)}">
    <span>Wi-Fi ${gen} · ${bw} MHz · MCS ${mcs} · ${nss} 条流 · GI ${gi} μs</span>
    <strong>${rateText(labState)}</strong><b>查看计算 ${icon('right',16)}</b>
  </a>`;
}

// A centered lattice with an even number of levels on each I/Q axis.
// The BPSK points lie on the I axis. Scale is normalized to fit the plot.
function constellation(bits) {
  const points=2**bits,side=Math.sqrt(points),step=176/side;
  const dots=bits===1?'<circle cx="64" cy="108" r="6"/><circle cx="152" cy="108" r="6"/>':
    `<defs><pattern id="iq" x="20" y="20" width="${step}" height="${step}" patternUnits="userSpaceOnUse">
      <circle cx="${step/2}" cy="${step/2}" r="${Math.min(5,step*.27)}" fill="#256b69"/></pattern></defs>
      <rect x="20" y="20" width="176" height="176" fill="url(#iq)"/>`;
  return `<svg class="iq-plot" viewBox="0 0 216 216" fill="#256b69" role="img" aria-label="${points} 个理想星座点，横轴 I，纵轴 Q">
    <path d="M8 108H208M108 8V208" stroke="#bec1ba"/><g font-size="12" fill="#565953"><text x="201" y="102">I</text><text x="114" y="14">Q</text></g>
    ${dots}</svg>`;
}
function mcsLesson() {
  const {mcs}=labState, {bits,num,den,mod}=mcsTable[mcs];
  const info=12*num/den,efficiency=bits*num/den;
  const ladder=`<div class="mcs-scale" role="group" aria-label="选择 MCS 档位">
    <div class="scope-line"><span>每个数据子载波的信息量 ↑</span><span>12、13 仅限 Wi-Fi 7</span></div>
    <div>${mcsTable.map((row,i)=>`<button data-choice="mcs" data-value="${i}" aria-pressed="${i===mcs}" aria-label="MCS ${i}，${row.mod}，编码率 ${row.num}/${row.den}"><i style="height:${row.bits*row.num/row.den*4.2}px"></i>${i}</button>`).join('')}</div>
  </div>`;
  const diagram=`<div class="mcs-example">
    <figure>${constellation(bits)}<figcaption>${2**bits} 个星座点 · ${bits} bit / 点</figcaption></figure>
    <div class="mcs-code">
      <h3>MCS ${mcs} <span>${mod}</span></h3>
      <div>编码率 <strong>${num}/${den}</strong></div>
      <div class="code-cells" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i class="${i<info?'info':''}"></i>`).join('')}</div>
      <small>${info} 位信息</small><small>${12-info} 位冗余</small>
      <p>按 12 个编码比特折算比例，方块不表示实际的比特排列。</p>
      <div class="code-sum">${bits} × ${num}/${den} ≈ <strong>${Number(efficiency.toFixed(2))} bit</strong></div>
      <p>每条流的一个数据子载波，每个符号平均承载的信息量。</p>
    </div>
  </div>`;
  let note='MCS 0 每个星座点表示 1 个编码比特，编码率为 1/2，平均每两个点传 1 个信息比特。';
  if (mcs) {
    const prev=mcsTable[mcs-1],gain=100*(efficiency*prev.den/(prev.num*prev.bits)-1);
    note=`从 MCS ${mcs-1} 到 ${mcs}，${prev.bits===bits?
      `调制仍是 ${mod}，编码率从 ${prev.num}/${prev.den} 提高到 ${num}/${den}，留给纠错的比例变小`:
      `每个星座点从 ${prev.bits} 位增加到 ${bits} 位，编码率${prev.num*den===num*prev.den?'仍为 '+num+'/'+den:'从 '+prev.num+'/'+prev.den+' 变为 '+num+'/'+den}`}。其余参数相同时，物理层速率提高约 ${rateNumber(gain)}%。`;
  }
  return experiment('换一个 MCS 档位，哪些量会变？',ladder,diagram+rateStrip(),
    note+(bits>=6?`<a class="rate-inline" href="#features/qam${2**bits}">查看 ${mod} 星座图 ${icon('right',14)}</a>`:''));
}

function giLesson() {
  const {gi,echo:delay}=labState;
  const margin=gi-delay;
  const controls=rateOptions('gi','保护间隔 GI',guardTimes,t=>t+' μs')+
    rateOptions('echo','回波比直达信号晚到',echoTimes,t=>t+' μs');
  const paths=`<div class="rate-paths">
    <div class="scope-line"><span>符号开头的 8 μs</span><span>时间 →</span></div>
    ${echoDiagram(gi,delay)}
    <p>斜纹是上一个符号的尾部，虚线是取样起点。<b class="${margin<0?'late':''}">${margin<0?'回波侵入 '+(-margin).toFixed(1):'剩余裕量 '+margin.toFixed(1)} μs</b></p>
  </div>`;
  const compare=`<div class="guard-list">
    <div class="scope-line"><span>完整数据符号</span><span>物理层速率</span></div>
    ${guardTimes.map(t=>{
      const config={...labState,gi:t};
      return `<button class="guard-row ${t===gi?'chosen':''}" data-rate-gi="${t}" aria-pressed="${t===gi}">
        <b>${t} μs</b><span class="guard-bar"><i style="width:${100*t/16}%"></i><span>12.8 μs</span></span>
        <span>${phyRate(config).symbol.toFixed(1)} μs</span><strong>${rateText(config)}</strong></button>`;
    }).join('')}
  </div>`;
  const {symbol}=phyRate(labState);
  const note=margin<0?`上一个符号的回波进入了取样窗口，可能造成符号间干扰。${delay>3.2?'本例最长的 GI 仍盖不住这条回波。':'将 GI 加到 '+guardTimes.find(t=>t>=delay)+' μs 可以覆盖这条回波。'}`:
    '接收机开始取样时，上一个符号的回波已结束。继续加长 GI 会占用更多时间。';
  return experiment('保护间隔多长才够用？',controls,paths+compare+rateStrip(),
    `${note}当前每个符号用时 12.8 + ${gi} = ${symbol.toFixed(1)} μs，其中 ${rateNumber(100*gi/symbol)}% 用于 GI。只改变回波时延不会改变标称速率，实际接收效果却可能变差。`);
}
function nssLesson() {
  const {tx,rx,rank,nss}=labState, limit=Math.min(tx,rx,rank);
  const caps=[1,2,4,8];
  const controls=rateOptions('tx','AP 发射链',caps)+rateOptions('rx','终端接收链',caps)+
    rateOptions('rank','信道可分离的流数上限',caps)+rateOptions('nss','本次使用的空间流 NSS',streams,String,v=>v>limit);
  const steps=Math.ceil(8/nss);
  const routes=`<div class="nss-example">
    <div class="nss-limit">
      <b>${icon('waves',21)} AP · ${tx} 发</b>
      <span>最多 ${limit} 条流</span>
      <b>${icon('phone',19)} 终端 · ${rx} 收</b>
    </div>
    <div class="scope-line"><span>并行的空间流 ↓</span><span>发送轮次 →</span></div>
    <div class="nss-grid" role="img" aria-label="${nss} 条流分 ${steps} 轮发送八份数据">
      <b></b>${streams.map(i=>`<b>${i}</b>`).join('')}
      ${streams.slice(0,nss).map(i=>`<b>流 ${i}</b>${streams.map(j=>{
        const chunk=(j-1)*nss+i;
        return chunk<=8?`<span>${String.fromCharCode(64+chunk)}</span>`:'<i></i>';
      }).join('')}`).join('')}
    </div>
    <p>A 到 H 是八份等量数据。同一列同时发送，斜纹表示空闲。</p>
  </div>`;
  const limits=['AP 发射链','终端接收链','信道可分离的流数'].filter((_,i)=>[tx,rx,rank][i]===limit);
  return experiment('一台终端能同时收几条流？',controls,
    routes+metrics(['单流速率',rateNumber(phyRate({...labState,nss:1}).mbps)+' Mbps'],['本次并行',nss+' 条'],['发完八份数据',steps+' 轮'])+rateStrip(),
    `上限由${limits.join('、')}决定，取三者最小值 min(${tx}, ${rx}, ${rank}) = ${limit}。${nss<limit?'当前只用 '+nss+' 条流，还可以增加 NSS。':'已用满可分离的空间流。'}每流 MCS 相同时，标称速率是单流的 ${nss} 倍。${8%nss?'最后一轮有空闲位置，所以总用时不会按同样比例缩短。':''}`);
}

function phyLesson() {
  const {gen,mcs}=labState;
  const he=gen===6, max=he?11:13;
  const controls=rateOptions('gen','协议代际',[6,7],g=>'Wi-Fi '+g+(g===6?' · HE':' · EHT'))+
    rateOptions('bw','信道宽度 · MHz',[20,40,80,160,320],String,v=>he&&v===320)+
    `<div class="rate-range"><label for="mcs-slider">调制与编码 <b>MCS ${mcs}</b></label>
      <div><span>0</span><input id="mcs-slider" type="range" min="0" max="${max}" value="${mcs}" step="1" aria-label="MCS 档位"><span>${max}</span></div></div>`+
    rateOptions('nss','空间流 NSS',streams)+rateOptions('gi','保护间隔 GI',guardTimes,t=>t+' μs');
  return `<div class="lab-head"><h2>${icon('tune',20)}选择链路参数</h2><button data-reset>${icon('reset',16)}重置</button></div>
    <div class="phy-console">
      <div class="lab-controls">${controls}</div>
      <div class="drawing">${phyDisplay()}</div>
    </div>
    <div class="phy-equation">${phyFormula()}</div>`;
}
function phyDisplay() {
  const {gen,bw,nss,mcs}=labState, {mod,num,den}=mcsTable[mcs];
  const widths=Object.keys(fullBandTones).map(Number).filter(w=>gen===7||w<=160);
  return `<div class="phy-speed" role="status">
      <span>单链路 PHY Rate</span>
      <div><strong>${rateNumber(phyRate(labState).mbps)}</strong> Mbps</div>
      <small>${mod} · ${num}/${den} 码率 · ${nss} 条流</small>
    </div>
    <div class="phy-widths">
      <div class="scope-line"><span>只改变带宽 · MHz</span><span>Mbps</span></div>
      ${widths.map(w=>`<button data-rate-bw="${w}" aria-pressed="${w===bw}" class="${w===bw?'chosen':''}"><b>${w}</b><span><i style="width:${100*fullBandTones[w]/fullBandTones[widths.at(-1)]}%"></i></span>
        <b>${rateNumber(phyRate({...labState,bw:w}).mbps)}</b></button>`).join('')}
    </div>
    <p>${gen===6?'Wi-Fi 6 / 6E 支持到 160 MHz、MCS 11。切换到 Wi-Fi 7 可用 320 MHz 和 MCS 12、13。':'这里用 6 GHz 举例。切回 Wi-Fi 6 时，超过范围的参数会降到 160 MHz 或 MCS 11。'}
      <a class="phy-to-throughput rate-inline" href="#features/throughput">用当前参数查看吞吐量 ${icon('right',14)}</a></p>`;
}
function phyFormula() {
  const {gi,mcs,nss}=labState, {mod,bits,num,den}=mcsTable[mcs];
  const {tones,data,symbol,mbps}=phyRate(labState);
  function factor(id,title,value) {
    const href=Object.hasOwn(rateLessons,id)?rateHash(id,labState):'#features/'+id;
    return `<a href="${href}"><span>${title} ${icon('external',12)}</span><b>${value}</b></a>`;
  }
  return `<div class="scope-line"><h3>把参数代入公式</h3><span>点击各项查看原理</span></div>
    <div class="rate-fraction">
      <div>${factor('ofdm','数据子载波',tones)}<i>×</i>${factor(bits>=6?'qam'+2**bits:'mcs',mod,bits+' bit')}<i>×</i>${factor('mcs','编码率',num+'/'+den)}<i>×</i>${factor('nss','空间流',nss)}</div>
      <div>${factor('ofdm','有效符号', '12.8 μs')}<i>+</i>${factor('gi','保护间隔',gi+' μs')}</div>
    </div>
    <ol class="rate-math">
      <li>每个符号平均传 <b>${tones} × ${bits} × ${num}/${den} × ${nss} ≈ ${rateNumber(data)} bit</b>。</li>
      <li>每个符号历时 <b>12.8 + ${gi} = ${symbol.toFixed(1)} μs</b>。</li>
      <li>每微秒传输的比特数就是 Mbps，<b>${rateNumber(data)} ÷ ${symbol.toFixed(1)} ≈ ${rateNumber(mbps)} Mbps</b>。</li>
    </ol><p>中间值按完整精度计算，显示时最多保留一位小数。这里用的是数据子载波数，已去掉导频和空频点。</p>`;
}

// Keep the native slider mounted during a drag, including keyboard changes.
document.addEventListener('input',event=>{
  if (event.target.id!=='mcs-slider') return;
  labState.mcs=event.target.valueAsNumber;
  const lab=event.target.closest('.lab');
  lab.querySelector('.rate-range b').textContent='MCS '+labState.mcs;
  lab.querySelector('.drawing').innerHTML=phyDisplay();
  lab.querySelector('.phy-equation').innerHTML=phyFormula();
  syncRateLinks('phy');
});
function rateNotes(id) {
  const related={
    mcs:[['ofdma','看一个 RU 能传多少数据'],['ofdm','观察数据子载波']],
    gi:[['ofdm','观察相邻子载波的零点']],
    nss:[['mimo','比较单流与多流'],['mu','看两台终端如何共享空间流']],
    phy:[['throughput','用当前速率拆解吞吐量损耗'],['amsdu','比较聚合前后的有效吞吐量'],['ofdma','改用小 RU 计算速率'],['mu','看多台终端如何共享空间流']]
  };
  if (!Object.hasOwn(related,id)) return '';
  return `<div class="rate-related">${related[id].map(([target,title])=>`<a href="#features/${target}">${features[target][0]} · ${title} ${icon('right',15)}</a>`).join('')}</div>`+rateExplanation(id);
}
function rateExplanation(id) {
  if (id==='mcs') return lessonNotes('从星座图读到速率',[
    ['MCS 变高，编码率也一定变高吗？','从 MCS 9 到 10，调制从 256-QAM 变成 1024-QAM，每个点多表示两位。虽然编码率从 5/6 降到 3/4，每个数据子载波承载的平均信息量仍从约 6.67 bit 提高到 7.5 bit。'],
    ['为什么会算出小数位的比特？','编码器处理的是一段数据。把信息位数均摊到每个子载波、每条流和每个符号，就可能得到小数。例如 64-QAM 按 3/4 编码，两个点合计 12 个编码比特，平均对应 9 个信息比特。']
  ],['mcs','rate']);
  if (id==='gi') return lessonNotes('理解取样窗口',[
    ['GI 里面是静默的吗？','GI 也在发送波形。比如 GI 为 1.6 μs 时，把 12.8 μs 有效符号最后的 1.6 μs 复制到前面。延迟 1.2 μs 的回波在取样起点落在这个副本里。'],
    ['更短的 GI 总能让文件传得更快吗？','在其他参数相同的情况下，GI 从 3.2 μs 缩短到 0.8 μs，每个符号从 16 μs 缩短到 13.6 μs，标称速率提高约 17.6%。如果回波超出 GI，解码失败和重传可能抵消这部分收益。这里假设接收机与直达路径对齐，只有一条额外的反射路径。']
  ],['he','rate']);
  if (id==='nss') return lessonNotes('天线、空间流与用户',[
    ['为什么多根天线只能传一条流？','假设两个接收通道都只观察到同样的 a + b，就无法分别求出 a 和 b。如果第二个通道能观察到 a − b，才有两个独立方程来分离数据。实际还要看噪声和信道质量。图中的信道上限独立可调，用来模拟空间路径是否容易区分。'],
    ['两台终端各收两条流，单台速率会翻倍吗？','在同一资源上并发时，接入点总共发出四条流，每台终端仍然只接收自己的两条流。单机速率要按分给这台终端的 NSS 计算。']
  ],['mimo','he']);
  if (id==='phy') return lessonNotes('读懂连接速率',[
    ['80 MHz 为什么用 980 个数据子载波？','本例用整带传输。80 MHz 的 996 个有效子载波中，有 16 个用于导频，余下 980 个传数据。20、40、80、160、320 MHz 的数据子载波数依次为 234、468、980、1960、3920。分配了小 RU 时，要按对应 RU 的数据子载波数计算。'],
    ['为什么带宽或代际变化后，速率没有刚好翻倍？','40 MHz 到 80 MHz 时，数据子载波从 468 增到 980，比例略大于 2。只切换 Wi-Fi 6 和 Wi-Fi 7，保持同样的完整信道、MCS、NSS 和 GI，公式中的量没有变化，结果也相同。'],
    ['能从 Beacon 判断当前连接速率吗？','Beacon 中的能力信息可以说明接入点支持哪些组合。每次传输实际用了多少条空间流、哪个 MCS 和多长的 GI，还要结合对应的物理层信息。上下行也可能选取不同参数。']
  ],['rate','he','mcs']);
  return '';
}
