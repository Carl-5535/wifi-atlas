// HE downlink in 20 MHz, one spatial stream per user and a common MCS.
// The group sizes include pilots. Only data tones carry the modeled payload.
const ruPlans=[
  [[242,'A']],
  [[106,'A'],[26,'B'],[106,'C']],
  Array.from('ABCDEFGHI',name=>[26,name]),
  [[106,'AD'],[26,'B'],[106,'C']]
];
const ruDataTones={26:24,106:102,242:234};
const userColors=['#c65121','#147669','#5264a5','#84569c','#327f95','#95612f','#ab4e71','#677532','#505d68'];
const userColor=name=>userColors[name.charCodeAt(0)-65];
function allocationModel({plan=1,unit=0,mcs=1,sizes={},recipient}={}) {
  const units=ruPlans[plan], index=[0,5,11][mcs];
  const rate=tones=>phyRate({mcs:index,gi:0.8,nss:1},ruDataTones[tones]);
  const clients=units.flatMap(([tones,names],i)=>Array.from(names,name=>{
    const bytes=sizes[name]??96;
    const phy=rate(tones);
    return {name,unit:i,tones,bytes,phy,symbols:Math.ceil(bytes*8/phy.data)};
  }));
  const active=clients.find(c=>c.unit===unit && c.name===recipient)||clients.find(c=>c.unit===unit)||clients[0];
  const longest=Math.max(...clients.map(c=>c.symbols));
  const total=clients.reduce((n,c)=>n+c.phy.mbps,0);
  return {units,index,active,clients,total,longest,whole:rate(242).mbps};
}
function radioHeader(title) {
  return `<div class="lab-head"><h2>${icon('waves',20)}${title}</h2><button data-reset>${icon('reset',16)}重置</button></div>`;
}
function allocationGrid({units,active}) {
  const columns=units.map(([n])=>`minmax(0,${n}fr)`).join(' ');
  return `<div class="multi-heading"><h3>20 MHz 频率分配</h3><span>低频 ${icon('right',14)} 高频</span></div>
    <div class="ru-grid" role="group" aria-label="点选一个资源单元" style="grid-template-columns:${columns}">
      ${units.map(([n,names],i)=>`<button data-choice="unit" data-value="${i}" aria-pressed="${active.unit===i}"
        aria-label="终端 ${Array.from(names).join(' 和 ')}，${n} 个子载波">
        <span>${Array.from(names,name=>`<b data-ru-user="${name}" class="${active.name===name?'chosen':''}" style="--user:${userColor(name)}">${name}</b>`).join('')}</span><small>${n}</small>
      </button>`).join('')}
    </div>
    <div class="ru-guide"><span>点选色块查看 RU，数字为子载波数</span><span>${units[0][1].length===2?'A 和 D 共用左侧 RU，各占一条空间流':'按 RU 大小示意，省略空子载波'}</span></div>`;
}
function ruCalc({active,index}) {
  const {name,tones,phy}=active;
  const {bits,num,den}=mcsTable[index];
  return `<div class="ru-calc">
    <div class="multi-heading"><h3><i class="user-symbol" style="--user:${userColor(name)}">${name}</i> ${tones} 个子载波</h3>
      <b>${phy.mbps.toFixed(1)} Mbps</b></div>
    <p>${phy.tones} 个数据子载波 + ${tones-phy.tones} 个导频</p>
    <div class="ru-formula">${phy.tones} × ${bits} × ${num}/${den} ÷ ${phy.symbol} μs</div>
  </div>
  <div class="ru-size">
    <label for="ru-bytes">终端 ${name} 的报文长度 <output for="ru-bytes">${active.bytes} B</output></label>
    <input id="ru-bytes" type="range" min="96" max="1500" step="1" value="${active.bytes}" aria-valuetext="${active.bytes} 字节">
    <div>${[96,512,1500].map(n=>`<button data-bytes="${n}" aria-pressed="${active.bytes===n}">${n} B</button>`).join('')}</div>
  </div>`;
}
function ruSchedule({active,clients,longest}) {
  const time=(longest*active.phy.symbol).toFixed(1);
  const padding=longest-active.symbols;
  const last=clients.filter(c=>c.symbols===longest).map(c=>c.name);
  const end=last.length===clients.length?'':`${last.join('、')} 最晚发完。`;
  const note=padding?`${active.name} 的数据用 ${active.symbols} 个符号，剩余 ${padding} 个符号需要填充。`:
    end?`${active.name} 的数据占满本轮，无需额外填充。`:`${clients.length>1?'所有终端同时发完，':''}数据占 ${longest} 个符号，无需额外填充。`;
  return `<div class="multi-heading"><h3>下行数据时长</h3><strong>${time} μs</strong></div>
    <div class="ru-users" role="group" aria-label="选择终端调整报文长度">
      ${clients.map(c=>`<button data-recipient="${c.name}" aria-pressed="${c.name===active.name}" style="--user:${userColor(c.name)}" aria-label="终端 ${c.name}，${c.bytes} 字节，数据 ${c.symbols} 个符号，填充 ${longest-c.symbols} 个符号">
        <b>${c.name}</b><span>${c.bytes} B</span>
        <i><em style="width:${100*c.symbols/longest}%"></em></i><span>${c.symbols} 符号</span>
      </button>`).join('')}
    </div>
    <div class="ru-chart-key"><span>数据</span><span>填充</span><span>共 ${longest} × 13.6 μs</span></div>
    <p class="ru-wait" role="status">${end}${note}</p>`;
}
function ofdmaLab() {
  const m=allocationModel(labState);
  const {mod,num,den}=mcsTable[m.index];
  return radioHeader('同一段频率，怎样分给多台终端？')+`
    <div class="lab-controls multi-options">
      ${choices('plan','资源分配',['单用户','3 个 RU','9 个 RU','混合复用'],1)}
      ${choices('mcs','调制与编码',['MCS 0','MCS 5','MCS 11'],1)}
    </div>
    <div class="drawing multi-board ru-map">
      ${allocationGrid(m)}
      <div class="multi-columns">
        <div class="multi-pane ru-user">${ruCalc(m)}</div>
        <div class="multi-pane ru-schedule">${ruSchedule(m)}</div>
      </div>
    </div>
    <div class="multi-summary">
      ${metrics(['同时服务',m.clients.length+' 台'],['整带单流',m.whole.toFixed(1)+' Mbps'],['合计 PHY 速率',m.total.toFixed(1)+' Mbps'])}
      <p>${[
        '整段信道给 A 使用。切到多个 RU，比较同一时刻能服务多少台终端。',
        '相同长度的报文在较小的 RU 上传得更久。调长 A 的报文，观察谁决定整轮时长。',
        '9 个小 RU 可以并行发数据，但每个 RU 都要留出导频。合计速率仍低于整带单流。',
        'A、D 在同一 RU 内通过 MU-MIMO 并发。合计速率增加来自额外的空间流。点选下行图中的 A 或 D 可单独调节。'
      ][pick('plan',1)]}</p>
      <p>每台终端一条流，${mod}，码率 ${num}/${den}，GI 为 0.8 μs。按净载荷估算完整数据符号数，忽略帧头、信令、编码尾位和重传。${toRate('mcs','拆解 MCS '+m.index,{mcs:m.index,nss:1,bw:20})} ${toRate('phy','计算整带速率',{mcs:m.index,nss:1,bw:20})}</p>
    </div>`;
}
function updateRuSize(lab,bytes) {
  const {active}=allocationModel(labState);
  labState.sizes??={};
  labState.sizes[active.name]=bytes;
  const input=lab.querySelector('#ru-bytes');
  input.value=bytes;
  input.setAttribute('aria-valuetext',bytes+' 字节');
  lab.querySelector('.ru-size output').textContent=bytes+' B';
  lab.querySelectorAll('[data-bytes]').forEach(el=>el.setAttribute('aria-pressed',bytes===Number(el.dataset.bytes)));
  lab.querySelector('.ru-schedule').innerHTML=ruSchedule(allocationModel(labState));
}
document.addEventListener('input',e=>{
  if (e.target.id==='ru-bytes') updateRuSize(e.target.closest('.lab'),Number(e.target.value));
});

// Two equal payloads per receiver, with two streams per payload. One slot
// is an abstract scheduling interval, not the DCF slot used in CSMA/CA.
function mimoSchedule({parallel=1,separation=0,moment=0}={}) {
  const concurrent=parallel?[2,1,0][separation]:0;
  const slots=[];
  for (let i=0;i<2;i++) {
    if (i<concurrent) slots.push('AB');
    else slots.push('A','B');
  }
  const index=Math.min(moment,slots.length-1);
  const users=slots[index];
  const delivered=name=>slots.slice(0,index+1).filter(s=>s.includes(name)).length;
  return {concurrent,slots,index,users,countA:delivered('A'),countB:delivered('B')};
}
function mimoTopology(m) {
  const end=(name,count)=>`<div class="mu-device ${m.users.includes(name)?'online':''}" style="--user:${userColor(name)}">
    <b>${icon('phone',19)}${name} · 2×2</b><span>${m.users.includes(name)?'接收 2 条流':count===2?'已完成':'等待调度'}</span>
    <div aria-label="累计完成 ${count} 份">${[1,2].map(n=>`<i class="${count>=n?'filled':''}"></i>`).join('')}</div></div>`;
  const paths=Array.from('AABB',(name,i)=>{
    const y1=62+i*19,y2=[28,56,124,152][i];
    const d=`M8 ${y1} C80 ${y1},116 ${y2},192 ${y2}`;
    return `<g class="${m.users.includes(name)?'online':''}" style="--user:${userColor(name)}">
      <path d="${d}"/><circle cx="8" cy="${y1}" r="4"/><path class="arrowhead" d="M185 ${y2-5} l7 5 -7 5"/>
      <path class="mu-travel" d="${d}" pathLength="100"/></g>`;
  }).join('');
  return `<div class="multi-heading"><h3>同一信道 · 下行</h3><strong>${m.users.length*2} / 4 条流</strong></div>
    <div class="mu-topology">
      <div class="mu-ap">${icon('waves',28)}<b>AP · 4×4</b></div>
      <svg viewBox="0 0 200 180" preserveAspectRatio="none" role="img" aria-label="AP 向 ${Array.from(m.users).join('、')} 各发两条空间流">${paths}</svg>
      ${end('A',m.countA)}${end('B',m.countB)}
    </div>
    <p>连线表示空间流，终端下方每格表示一份数据。</p>`;
}
function mimoSlots({slots,index}) {
  const cell=name=>name?`<b class="user-${name}" style="--user:${userColor(name)}">${name}<small>× 2</small></b>`:'<i></i>';
  return `<div class="multi-heading"><h3>四份数据的发送顺序</h3><span>时间 ${icon('right',14)}</span></div>
    <div class="mu-slots">
      <div class="mu-ref"><span>仅 SU</span>${Array.from('ABAB',n=>`<span style="--user:${userColor(n)}">${n}</span>`).join('')}</div>
      <div class="mu-axis"><span>2 条流</span><span>2 条流</span><small>时段</small></div>
      ${[0,1,2,3].map(i=>{
        const names=slots[i]||'';
        return `<button class="mu-slot" data-choice="moment" data-value="${i}" aria-pressed="${i===index}" ${!names?'disabled':''}
          aria-label="第 ${i+1} 时段，${names?'发送给 '+Array.from(names).join(' 和 '):'已完成'}">
          ${cell(names[1])}${cell(names[0])}<small>${names?(names.length===2?'MU':'SU')+' '+(i+1):'—'}</small>
        </button>`;
      }).join('')}
    </div>
    <div class="mu-play">
      <button data-mu="play">${muTimer?icon('pause',14)+'暂停':icon('play',14)+(index===slots.length-1?'重播':'播放')}</button>
      <button data-mu="prev" aria-label="上一时段" ${index===0?'disabled':''}>${icon('left',16)}</button>
      <button data-mu="next" aria-label="下一时段" ${index===slots.length-1?'disabled':''}>${icon('right',16)}</button>
      <span>第 ${index+1} / ${slots.length} 时段</span>
    </div>`;
}
function mimoBoard(m) {
  const {index,users}=m;
  return `<div class="multi-columns">
    <div class="multi-pane mu-network">${mimoTopology(m)}</div>
    <div class="multi-pane mu-clock">${mimoSlots(m)}</div>
  </div>
  <div class="mu-status" role="status"><strong>第 ${index+1} 时段 · ${users.length===2?'并发':'分时'}</strong>
    <span>${users.length===2?'A 和 B 同时各收一份。':`这一段只发给 ${users}，另外两条流空闲。`}累计完成 ${m.countA+m.countB} / 4 份。</span></div>`;
}
function muMimoLab() {
  const m=mimoSchedule(labState);
  const {concurrent,slots}=m;
  const enabled=pick('parallel',1);
  const condition=pick('separation',0);
  const verdict=!enabled?'仅分时发送，每个时段只有一台终端接收。':[
    '两台终端的信道容易区分，AP 可以同时发送四条流。',
    '第一轮能并发。随后信道变得相似，剩余两份数据改为分时发送。',
    '两组信道过于相似，AP 退回单用户传输，分别发给 A 和 B。'
  ][condition];
  return radioHeader('四条空间流，什么时候能一起用？')+`
    <div class="lab-controls multi-options">
      ${choices('parallel','下行调度',['仅分时 SU','允许并发 MU'],1)}
      ${enabled?choices('separation','两台终端的信道特征',['容易区分','随后变相似','始终相似']):''}
    </div>
    <div class="drawing multi-board mu-map">${mimoBoard(m)}</div>
    <div class="multi-summary">
      ${metrics(['最多同时服务',concurrent?'2 台':'1 台'],['最多并发流',concurrent?'4 条':'2 条'],['传完四份数据',slots.length+' 个时段'])}
      <p><strong>${concurrent?'比分时节省 '+concurrent+' 个时段（'+concurrent*25+'%）。':'与分时用时相同。'}</strong>${verdict}</p>
      <p>示例中两台终端各有两份等长数据，每份用两条流传一个时段。斜纹格表示未使用的资源。固定每条流的速率，省略探测、确认和重传。${toRate('nss','查看单台终端的两条空间流',{nss:2})}</p>
    </div>`;
}
let muTimer=null;
function stopMu() {
  clearTimeout(muTimer);
  muTimer=null;
}
function playMu(lab) {
  const m=mimoSchedule(labState);
  if (m.index<m.slots.length-1) {
    muTimer=setTimeout(()=>{
      stopMu();
      if (!lab.isConnected) return;
      labState.moment=m.index+1;
      playMu(lab);
    },1700);
  }
  const area=lab.querySelector('.mu-map');
  const focused=area.querySelector(':focus')?.dataset.mu;
  area.innerHTML=mimoBoard(m);
  if (focused) area.querySelector(`[data-mu="${focused}"]`)?.focus({preventScroll:true});
}
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden||!muTimer) return;
  stopMu();
  const button=document.querySelector('[data-mu=play]');
  if (button) button.innerHTML=icon('play',14)+'播放';
});
function changeMultiuser(id,button,event) {
  const lab=button.closest('.lab');
  const {choice,value,bytes,recipient,mu}=button.dataset;
  const keyboard=event.detail===0;
  const playing=muTimer!==null;
  if (id==='mu') stopMu();
  let focus;
  if (bytes!==undefined) return updateRuSize(lab,Number(bytes));
  if (recipient!==undefined) {
    labState.recipient=recipient;
    labState.unit=allocationModel(labState).clients.find(c=>c.name===recipient).unit;
    focus=`[data-recipient="${recipient}"]`;
  } else if (mu) {
    const m=mimoSchedule(labState);
    if (mu==='play' && !playing) {
      if (m.index===m.slots.length-1) labState.moment=0;
      return playMu(lab);
    }
    if (mu!=='play') labState.moment=m.index+(mu==='next'?1:-1);
    focus=`[data-mu="${mu}"]`;
  } else if (choice) {
    if (choice==='plan') labState.unit=0;
    if (choice==='plan'||choice==='unit') labState.recipient=event.target.closest('[data-ru-user]')?.dataset.ruUser;
    if (choice==='parallel'||choice==='separation') labState.moment=0;
    labState[choice]=Number(value);
    focus=`[data-choice="${choice}"][aria-pressed=true]`;
  } else return;
  lab.innerHTML=id==='mu'?muMimoLab():ofdmaLab();
  if (keyboard) {
    const target=lab.querySelector(focus);
    (target.disabled?lab.querySelector('[data-mu=play]'):target).focus({preventScroll:true});
  }
}
