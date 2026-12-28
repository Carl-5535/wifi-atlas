// Each station has the same batch. In contention mode the shared clock
// replaces every fixed forward access cost, including access for retries.
const batchModes=['single','amsdu','ampdu'];
const batchLabels=['逐包发送','A-MSDU','A-MPDU + BA'];
function throughputModel(state) {
  const mode=batchModes[state.mode];
  const link=trafficLink(state), phy=phyRate(link);
  const actual=simulateBatch(mode,state);
  const clean=simulateBatch(mode,{...state,loss:0});
  const race=state.contest?contentionRun(actual,state.contest):null;
  const n=race?.stations||1;
  const count=packetIds.length*n, batches=clean.bursts.length*n;
  const payload=actual.payload*n;
  const {access,preamble}=exchangeCost;
  const totalField=(field)=>n*clean.bursts.reduce((sum,b)=>sum+b.first[field],0);
  const extraBytes=totalField('length')-payload;
  const answer=clean.bursts[0].first.answer;
  const tcp=Boolean(state.tcp), headers={snap:8,ip:20,transport:tcp?20:8};
  const ackBytes=headers.snap+headers.ip+headers.transport;
  const back=tcp?simulateBatch(mode,{...state,bytes:ackBytes,loss:0},false,packetIds.length/2):null;
  const backTime=(back?.time||0)*n;
  const macTime=race?.elapsed??actual.time;
  const extraWait=n*(actual.firstTime-clean.firstTime);
  const retryTime=n*(actual.retryTime-(race?access*actual.rounds:0));
  const errorTime=extraWait+retryTime;
  const rows=[];
  let bits=payload*8, time=bits/phy.mbps, previous=phy.mbps;
  const add=(id,label,moreTime,lessBytes=0,endTime=time+moreTime)=>{
    time=endTime;
    bits-=lessBytes*8;
    const rate=bits/time;
    rows.push({id,label,moreTime,lessBytes,bits,time,rate,before:previous,loss:previous-rate});
    previous=rate;
  };
  add('frame','MAC 封装',extraBytes*8/phy.mbps);
  add('symbol','服务位与填充',totalField('dataTime')-time);
  add('preamble','物理层前导码',batches*preamble);
  add('access',race?'等待与退避':'信道接入',race?.access??batches*access);
  if (race?.rts) add('handshake','RTS/CTS 预约',race.handshake);
  if (race) add('collision','碰撞与超时',race.wasted);
  add('response',answer==='ba'?'间隔与块确认':'间隔与确认',batches*exchangeCost[answer],0,race?macTime-errorTime:clean.time);
  add('retry',race?'报文出错增量':'丢包与补发',errorTime,0,macTime);
  add('snap','LLC / SNAP',0,count*headers.snap);
  add('ip','IPv4 头',0,count*headers.ip);
  add('transport',tcp?'TCP 头':'UDP 头',0,count*headers.transport);
  if (tcp) add('reverse','反向 TCP ACK',backTime);
  const cleanApp=race?null:bits/(clean.time+backTime);
  return {mode,link,phy,actual,clean,back,headers,rows,batches,extraBytes,extraWait,race,
    count,payload,macTime,mac:payload*8/macTime,backTime,retryTime,errorTime,
    answer,symbols:totalField('symbols'),app:previous,bits,time,cleanApp};
}

function stepDescription(row,model) {
  const {actual,clean,back,headers,extraBytes,extraWait,batches,answer,phy,symbols,race,payload,count}=model;
  const c=exchangeCost;
  const size=row.lessBytes/count;
  switch(row.id) {
    case 'frame':
      return `首发帧长共 ${payload+extraBytes} B，减去 ${payload} B 的 MSDU，剩下 ${extraBytes} B。这里包含 MAC 头、FCS、分隔符、子帧头及对齐字节。按 PHY 速率折算占用 ${row.moreTime.toFixed(2)} μs。`;
    case 'symbol':
      return `每次发送另加 16 个服务位，分别向上取整到完整的 OFDM 符号。首发共 ${symbols} 个符号，每个 ${phy.symbol} μs。最后一个符号没装满的部分也占时间。`;
    case 'preamble':
      return `接收端需要前导码完成同步和信道估计。本例每次按 ${c.preamble} μs 估算，${batches} 次首发共 ${row.moreTime} μs。聚合后的报文可以共享这段时间。`;
    case 'access':
      if (race) return `所有终端共用一条时间轴。${race.rounds} 次 DIFS × ${dcfTiming.difs} μs ＋ ${race.idle} 个空闲时隙 × ${dcfTiming.slot} μs，包括每次重传前的竞争，已替代固定接入时间。`;
      return `每次接入先等待信道空闲并退避。这里用固定的 ${c.access} μs 代表一次接入，${batches} 次首发共 ${row.moreTime} μs。实际等待时间随竞争状况变化。`;
    case 'handshake': {
      const {rts,cts,sifs}=protectionTiming;
      return `完成 ${race.rounds-race.collisions} 次预约。每次计 RTS ${rts} μs、CTS ${cts} μs 和两段 ${sifs} μs 的 SIFS。失败的 RTS 和超时单列在碰撞损耗中，NAV 期间的传输不会重复计时。`;
    }
    case 'collision':
      return race.collisions?`${race.collisions} 次${race.rts?'预约':'数据发送'}冲突占用 ${(race.wasted-race.collisions*c.timeout).toFixed(1)} μs，另加每次 ${c.timeout} μs 的超时。从第一帧起发计到最后一帧结束，重叠部分只算一次。`:'本轮没有碰撞，碰撞损耗为零。';
    case 'response':
      return `先假设所有首发都成功。短帧间隔与 ${answer==='ba'?'Block ACK':'ACK'} 合计按每次 ${c[answer]} μs 估算，${batches} 次共 ${row.moreTime} μs。若失败时需要等到超时，多等的部分计入下一步。`;
    case 'retry':
      if (race) return actual.resent?`每台终端的报文出错位置相同。合计多等 ${extraWait.toFixed(1)} μs，补发 ${actual.resent*race.stations} B 另用 ${model.retryTime.toFixed(1)} μs。重新接入和碰撞均已单列。`:'没有额外指定报文出错。碰撞造成的时间损耗已单列。';
      return actual.resent?
        `首发比正常确认多等 ${extraWait.toFixed(1)} μs，补发 ${actual.resent} B MSDU 另用 ${actual.retryTime.toFixed(1)} μs，包含再次接入、前导码、数据和确认。本批耗时从 ${clean.time.toFixed(1)} 增至 ${actual.time.toFixed(1)} μs。重复数据不计入交付量。`:
        '首次全部成功，没有超时或重传。点选上方任一报文，即可看到 MAC 层吞吐量如何下降。';
    case 'snap':
      return `每个 MSDU 内有 ${size} B 的 LLC/SNAP 封装。${count} 份共扣除 ${row.lessBytes} B，耗时保持不变。`;
    case 'ip':
      return `假设每份数据携带一个无选项、未分片的 IPv4 数据报。每份扣除 ${size} B 头部，共 ${row.lessBytes} B。`;
    case 'transport':
      return `每份再扣除 ${size} B 的 ${back?'TCP 基本头（无选项）':'UDP 头'}，每份应用载荷剩 ${row.bits/(8*count)} B。${back?'下一步再考虑接收端回传 TCP ACK 的时间。':'本例不安排 UDP 应用层回包。'}`;
    case 'reverse':
      return `每两段数据回一个纯 TCP ACK。每台终端对应 4 个 ${headers.snap+headers.ip+headers.transport} B 的反向 MSDU，采用相同速率和聚合方式，分 ${back.bursts.length} 次发完。${race?'AP 在正向竞争结束后依次回传，':''}每次接入按 ${c.access} μs 估算，均首发成功并获得 MAC 层确认。`;
  }
}

function throughputControls(model) {
  const {link,actual}=model, {loss}=labState;
  const failed=packetIds.filter(i=>damaged(loss,i));
  const packets=packetIds.map(i=>{
    const bad=damaged(loss,i), shared=!bad && actual.retries.includes(i);
    return `<button data-packet="${i}" aria-pressed="${bad}" class="${shared?'collateral':''}" aria-label="报文 ${letter(i)}，${bad?'首发出错':shared?'随整帧补发':'首发成功'}，点击切换出错状态">${letter(i)}</button>`;
  }).join('');
  return `<div class="tp-params">
    <div class="lab-controls tp-modes">
      ${rateOptions('mode','发送方式',[0,1,2],v=>batchLabels[v])}
      ${rateOptions('tcp','传输层协议',[0,1],v=>v?'TCP':'UDP')}
    </div>
    <div class="tp-packets">
      <div><b>${model.race?'每台额外出错的报文':'点选首发出错的报文'}</b><button data-choice="loss" data-value="0">清空错误</button></div>
      <div class="tp-tiles" role="group" aria-label="首发出错位置">${packets}</div>
      <span>${failed.length?'出错 '+failed.length+' 份，补发 '+actual.retries.length+' 份 · '+actual.resent+' B':model.race?'无额外报文错误，仍可能因碰撞重传':'全部首发成功，无需补发'}${actual.retries.length>failed.length?'，斜纹表示随整帧补发':''}</span>
    </div>
    <details class="lab-fold tp-extra"><summary>${labState.bytes} B · ${model.phy.mbps.toFixed(1)} Mbps · ${model.race?'多台竞争':'固定接入'}<br>调整报文、速率和竞争方式</summary>
    <div class="tp-settings">
      ${aggregationControls('throughput')}
    <div class="tp-link">
      <span>Wi-Fi ${link.gen} · ${link.bw} MHz · MCS ${link.mcs} · ${link.nss} 条流 · GI ${link.gi} μs</span>
      <a class="rate-inline" href="${batchPhyHash(labState)}">调整 PHY 参数 ${icon('right',14)}</a>
    </div>
    <div class="csma-access">
      ${choices('accessModel','信道接入',['固定 100 μs','CSMA/CA'],model.race?1:0)}
      <div><a class="rate-inline" href="${csmaHash(labState)}">${model.race?'回放竞争过程':'查看多台终端竞争'} ${icon('right',14)}</a>
        <a class="rate-inline rts-link" href="${rtsHash(labState)}">${labState.contest?.hidden!==undefined?'对比 RTS/CTS 开关':'模拟隐藏节点与 RTS/CTS'} ${icon('right',14)}</a>
        <p>${model.race?`${model.race.stations} 台 · ${csmaScenario(model.race.seed)} · ${rtsStatus(labState)}每台各发 8 份${failed.length?'，相同位置出错':''}`:'单台终端，每次发送按固定接入时间估算。'}</p>
      </div>
    </div></div></details>
  </div>`;
}
function throughputTotals(model,baseline) {
  const {phy,actual,app,cleanApp,race}=model;
  const metric=(label,value,extra)=>`<div><span>${label}</span><strong>${value.toFixed(1)} <small>Mbps</small></strong><span>${extra}</span></div>`;
  const share=n=>100*n/phy.mbps;
  const major=model.rows.reduce((a,b)=>a.loss>b.loss?a:b);
  const delta=baseline?app-baseline.app:0;
  const deltaText=Math.abs(delta)<.005?'无变化':(delta>0?'+':'−')+Math.abs(delta).toFixed(2)+' Mbps';
  return `<div class="tp-dashboard">
    <div class="tp-totals" role="status">
      ${metric('PHY Rate',phy.mbps,'物理层速率')}
      ${icon('right',21)}
      ${metric(race?'MAC 合计吞吐量':'MAC 吞吐量',model.mac,race?`${race.rounds} 次竞争 · ${race.collisions} 次碰撞`:`无丢包 ${model.clean.goodput.toFixed(1)} Mbps`)}
      ${icon('right',21)}
      ${metric(race?'应用合计吞吐量':'应用吞吐量',app,baseline?'较对照 '+deltaText:race?`平均每台 ${(app/race.stations).toFixed(2)} Mbps`:`占 PHY ${share(app).toFixed(1)}%`)}
      ${baseline?`<span class="tp-mobile-delta">较对照 ${deltaText}</span>`:''}
    </div>
    <div class="drawing tp-analysis">
      <div class="tp-ratio" aria-hidden="true"><i style="width:${share(app)}%"></i><b style="width:${share(model.mac-app)}%"></b></div>
      <div class="tp-key"><span>应用载荷 ${share(app).toFixed(1)}%</span><span>上层开销 ${share(model.mac-app).toFixed(1)}%</span><span>无线开销 ${share(phy.mbps-model.mac).toFixed(1)}%</span></div>
      <div class="tp-baseline" aria-live="polite">
        ${baseline?`<div><span>对照 ${baseline.app.toFixed(2)} Mbps</span><strong class="${delta<-.005?'down':''}">${deltaText}</strong></div>
          <span>${baseline.label}</span>
          <div><button data-compare="restore">恢复对照参数</button><button data-compare="clear">清除对照</button></div>`:
          `<button data-compare="save">${icon('plus',15)}保存当前对照</button><span>调整参数后，可查看吞吐量差值。</span>`}
      </div>
      <div class="tp-insight">
        <button data-compare="inspect" data-row="${major.id}">最大损耗 · ${major.label}　−${major.loss.toFixed(2)} Mbps ${icon('right',14)}</button>
        <p>${race?`${model.count} 份报文的接入等待共 ${race.access} μs，碰撞与超时共 ${race.wasted.toFixed(1)} μs。${model.back?'反向 TCP ACK 另按固定接入时间估算。':''}`:actual.resent?`若无丢包，应用可达 ${cleanApp.toFixed(1)} Mbps。本批因丢包下降 ${(cleanApp-app).toFixed(1)} Mbps。`:'本批无需重传。协议封装、信道等待和收发确认仍会消耗带宽。'}</p>
      </div>
    </div>
  </div>`;
}

function throughputChart(model) {
  const {phy,rows,app,time,bits}=model;
  const length=value=>100*value/phy.mbps+'%';
  const percent=pick('percent',0);
  const amount=value=>value>0 && value<0.005?'&lt;0.005':value.toFixed(2);
  const display=value=>percent?amount(100*value/phy.mbps)+'%':amount(value);
  const line=row=>{
    const cost=(row.loss>0?'−':'')+display(row.loss);
    const units=row.lessBytes?'减去 '+row.lessBytes+' B':'增加 '+row.moreTime.toFixed(2)+' μs';
    return `<details class="tp-step" data-step="${row.id}">
      <summary class="tp-grid">
        <span>${icon('down',14)}${row.label}</span>
        <span class="tp-bar" aria-hidden="true"><i style="width:${length(row.rate)}"></i><b style="width:${length(row.loss)}"></b></span>
        <span>${cost}</span><strong>${display(row.rate)}</strong>
      </summary>
      <div><b>${units} · 本步损耗占初始速率 ${amount(row.loss/phy.mbps*100)}%</b>
        <p>${stepDescription(row,model)}</p>
        <p>本步剩余 ${row.bits} bit ÷ ${row.time.toFixed(2)} μs ≈ ${amount(row.rate)} Mbps</p>
      </div>
    </details>`;
  };
  return `<details class="lab-fold tp-breakdown"><summary>逐步查看速率损耗和计算</summary>
    <div class="tp-heading"><h3>每一步还剩多少？</h3>${choices('percent','显示单位',['Mbps','占 PHY %'])}</div>
    <div class="tp-grid tp-top"><span>展开查看计算</span><span>${percent?'占初始 PHY 速率的比例':'单位 · Mbps'}</span><span>本步损耗</span><span>${percent?'剩余占比':'剩余速率'}</span></div>
    <div class="tp-grid tp-start"><strong>PHY Rate</strong><span class="tp-bar"><i style="width:100%"></i></span><span>—</span><strong>${display(phy.mbps)}</strong></div>
    ${rows.map(row=>(row.id==='snap'?'<div class="tp-divider">从 MAC 数据中取出应用载荷</div>':'')+line(row)).join('')}
    <div class="tp-grid tp-end"><strong>应用层估算</strong><span class="tp-bar"><i style="width:${length(app)}"></i></span><span>−${display(phy.mbps-app)}</span><strong>${display(app)}</strong></div>
    <p class="tp-note">橙色是本步损耗，绿色是剩余速率。最后一行汇总全部损耗。加入开销的顺序会影响各步差值，总损耗不变。显示值分别四舍五入。</p>
    <div class="tp-result">
      <strong>${bits/8} B × 8 ÷ ${time.toFixed(1)} μs ≈ ${app.toFixed(2)} Mbps</strong>
      <p>${icon('info',17)}${model.payload} B 的 MSDU 中，有 ${bits/8} B 是应用载荷。正向传输耗时 ${model.macTime.toFixed(1)} μs${model.back?'，反向 TCP 确认另用 '+model.backTime.toFixed(1)+' μs':''}。</p>
    </div>
  </details>`;
}
function throughputMeasurement(model) {
  return `<details class="lab-fold measure-fold"><summary>与自己的实测值对照</summary>
    <section class="tp-measure">
    <p>${model.race?`请填入 ${model.race.stations} 台终端在相同方向、相同协议下的应用层合计实测速率。`:'可填入相同方向、相同协议的应用层实测速率。'}数值只用于本页对照，不写入链接。</p>
    <div><label for="tp-measured">实测 ${model.back?'TCP':'UDP'}</label>
      <input id="tp-measured" type="number" min="0" step="any" inputmode="decimal" placeholder="选填" autocomplete="off" data-estimate="${model.app}">
      <span>Mbps</span><output for="tp-measured" aria-live="polite"></output>
    </div>
    <div class="tp-observed" hidden>
      <span>模型估算</span><i></i><b>${model.app.toFixed(2)} Mbps</b>
      <span>输入实测</span><i></i><b></b>
    </div>
  </section></details>`;
}
function compareMeasured(input) {
  const measured=input.valueAsNumber, estimate=Number(input.dataset.estimate);
  const chart=input.closest('.tp-measure').querySelector('.tp-observed');
  chart.hidden=true;
  let text='';
  if (!input.validity.valid || measured<0) text='请输入非负数值。';
  else if (Number.isFinite(measured)) {
    const delta=measured-estimate;
    text=Math.abs(delta)<0.005?'实测与估算接近。':
      `实测比估算${delta>0?'高':'低'} ${Math.abs(delta).toFixed(2)} Mbps。`;
    chart.hidden=false;
    const max=Math.max(measured,estimate);
    chart.querySelectorAll('i').forEach((bar,i)=>bar.style.width=100*([estimate,measured][i]/max)+'%');
    chart.querySelector('b:last-child').textContent=measured.toFixed(2)+' Mbps';
  }
  input.parentElement.querySelector('output').textContent=text;
}
document.addEventListener('input',event=>{
  if (event.target.id==='tp-measured') compareMeasured(event.target);
});
function throughputLab(baseline) {
  const model=throughputModel(labState);
  return `<div class="lab-head"><h2>${icon('tune',20)}从 PHY 速率到应用吞吐量</h2><button data-reset>${icon('reset',16)}重置</button></div>
    <div class="tp-workspace">${throughputControls(model)}${throughputTotals(model,baseline)}${throughputChart(model)}</div>`+
    (model.race?csmaSummary(model):aggregationMath(model.actual))+throughputMeasurement(model);
}
// Keep the reference local to this visit. Never serialize it in shared links.
function compareThroughput(lab,button,keyboard) {
  const {compare,row}=button.dataset;
  if (compare==='inspect') {
    const step=lab.querySelector(`[data-step="${row}"]`);
    step.closest('.tp-breakdown').open=true;
    step.open=true;
    step.querySelector('summary').focus({preventScroll:true});
    step.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    return;
  }
  if (compare==='save') {
    const model=throughputModel(labState);
    const {mode,group,bytes,loss,tcp}=labState;
    const errors=packetIds.filter(i=>damaged(loss,i)).map(letter).join('');
    const label=[batchLabels[mode]+(mode?' × '+group:''),bytes+' B',model.phy.mbps.toFixed(1)+' Mbps',
      tcp?'TCP':'UDP',model.race?model.race.stations+' 台竞争'+(model.race.rts?' + RTS/CTS':''):'固定接入',errors?errors+' 出错':'无指定错误'].join(' · ');
    lab.tpBaseline={state:structuredClone(labState),app:model.app,label};
  } else if (compare==='restore') {
    const percent=labState.percent;
    labState=structuredClone(lab.tpBaseline.state);
    if (percent!==undefined) labState.percent=percent;
    else delete labState.percent;
  } else if (compare==='clear') delete lab.tpBaseline;
  updateThroughput(lab,button,keyboard);
  syncAggregationLinks('throughput');
}
function updateThroughput(lab,button,keyboard) {
  const {choice,value,packet,compare}=button.dataset;
  const reset=button.hasAttribute('data-reset');
  const open=Array.from(lab.querySelectorAll('details[open]'),el=>el.dataset.step||el.className);
  const measured=lab.querySelector('#tp-measured').value;
  // Extra rows appear with contention or TCP. Match by stage, not position.
  const stage=el=>el.closest('[data-step]')?.dataset.step||'application';
  const widths=new Map(Array.from(lab.querySelectorAll('.tp-step .tp-bar i,.tp-end .tp-bar i'),el=>[stage(el),el.style.width]));
  if (reset) delete lab.tpBaseline;
  lab.innerHTML=throughputLab(lab.tpBaseline);
  if (!reset) {
    for (const item of lab.querySelectorAll('details')) item.open=open.includes(item.dataset.step||item.className);
    // A measurement of one transport should not be attributed to another.
    if (choice!=='tcp' && choice!=='accessModel' && compare!=='restore') {
      const input=lab.querySelector('#tp-measured');
      input.value=measured;
      compareMeasured(input);
    }
  }
  if (keyboard) {
    const selector=compare?(lab.tpBaseline?'[data-compare="restore"]':'[data-compare="save"]'):
      packet!==undefined?`[data-packet="${packet}"]`:
      choice?`[data-choice="${choice}"][data-value="${value}"]`:'[data-reset]';
    lab.querySelector(selector)?.focus({preventScroll:true});
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lab.querySelectorAll('.tp-step .tp-bar i,.tp-end .tp-bar i').forEach(bar=>{
      const from=widths.get(stage(bar));
      if (from && from!==bar.style.width) bar.animate([{width:from},{width:bar.style.width}],{duration:200,easing:'ease-out'});
    });
  }
}
function throughputNotes() {
  return lessonNotes('怎样和实测结果对照？',[
    ['PHY 速率翻倍，吞吐量为什么没翻倍？','相同字节数在高速链路上需要的数据符号更少，接入信道、前导码和等待确认仍然要花时间。切换到 1201 Mbps，再比较逐包发送与聚合，能看出固定开销的影响。本例只发送八份报文，连续大批量传输可能得到更高的吞吐量。'],
    ['为什么 MAC 和应用的数字不同？','本例每个 MSDU 包含 8 B LLC/SNAP、20 B IPv4 基本头和 8 B UDP 头或 20 B TCP 基本头。每份 MSDU 长度已含这些字节，计算应用载荷时只扣除一次。无 IP 分片、协议选项、额外隧道或应用层头部。'],
    ['TCP ACK 和 Block ACK 会重复扣减吗？','Block ACK 用于确认收到哪些无线帧。TCP ACK 是接收端发回的传输层报文。本例假设每两段数据回一个纯 TCP ACK，四份反向报文按相同链路参数和发送方式集中发送一次或分组发送。确认策略、速率、聚合和调度都是示例假设。没有模拟拥塞窗口、TCP 重传或延迟确认计时器。'],
    ['怎样理解估算与实测的差距？','固定模式估算单台终端的吞吐量。CSMA/CA 模式按多台终端共享的时间轴计算合计吞吐量。两者都简化了前导码和确认时长。实际聚合深度、竞争、链路速率和设备队列都可能不同，实测差值只供对照。']
  ],['rate','snap','ipv4','udp','tcp']);
}
