// DCF teaching model. Each station offers the same eight MSDUs. A queue entry
// is a transmission from simulateBatch, including any selective MAC retry.
// The shared clock advances once per busy interval, even for simultaneous TX.
const dcfTiming={difs:34,slot:9,cwMin:15,cwMax:1023};
const csmaNames=['A','B','C','D','E'];
function csmaState(key) {
  const batch=aggregationState(key,'throughput');
  if (!key) batch.loss=0;
  batch.contest??={stations:3,seed:1};
  return batch;
}
function csmaHash(state) {
  const key=batchKey({...state,contest:state.contest||state.savedContest||{stations:3,seed:1}});
  return '#features/csma'+(key===batchKey(csmaState())?'':'/'+key);
}
function nextWindow(cw) {
  return Math.min(dcfTiming.cwMax,2*(cw+1)-1);
}
function contentionRun(batch,{stations,seed}) {
  const {difs,slot,cwMin}=dcfTiming;
  const queue=batch.bursts.flatMap(({first,repeat})=>repeat?[first,repeat]:[first]);
  const retries=new Set(batch.bursts.map(b=>b.repeat).filter(Boolean));
  const events=[];
  let now=0, rounds=0, idle=0, collisions=0, wasted=0;
  // A reproducible draw makes scrubbing and following a link deterministic.
  let sequence=seed+1;
  const random=cw=>{
    sequence=(Math.imul(1664525,sequence)+1013904223)>>>0;
    return Math.floor(sequence/4294967296*(cw+1));
  };
  // For the two scripted starts, only the first few draws are prescribed.
  const initial=seed===1?[2,2,5,8,14]:[2,4,7,10,13];
  const nodes=Array.from({length:stations},(_,i)=>({
    i,cw:cwMin,left:seed<2?initial[i]:random(cwMin),cursor:0,failed:0,
    sent:0,collisions:0,frozen:0
  }));
  const record=(kind,duration,senders=[],retrying=[])=>{
    events.push({kind,duration,start:now,round:rounds,senders,retrying,
      lanes:nodes.map(n=>({left:n.left,cw:n.cw,done:n.cursor===queue.length}))});
    now+=duration;
  };
  const pending=()=>nodes.filter(n=>n.cursor<queue.length);
  record('draw',0);
  while (pending().length) {
    rounds++;
    const ready=pending();
    record('difs',difs);
    const slots=Math.min(...ready.map(n=>n.left));
    idle+=slots;
    for (let s=0;s<slots;s++) {
      for (const n of ready) n.left--;
      record('slot',slot);
    }
    const tx=ready.filter(n=>n.left===0);
    const senders=tx.map(n=>n.i);
    const retrying=tx.filter(n=>n.failed||retries.has(queue[n.cursor])).map(n=>n.i);
    const collision=tx.length>1;
    const longest=Math.max(...tx.map(n=>queue[n.cursor].dataTime));
    const frameTime=exchangeCost.preamble+longest;
    const reply=collision?'timeout':queue[tx[0].cursor].answer;
    record(collision?'collision':retrying.length?'retry':'send',frameTime,senders,retrying);
    record(reply,exchangeCost[reply],senders,retrying);
    if (reply==='ba' && retries.has(queue[tx[0].cursor+1])) events.at(-1).partial=true;
    if (collision) {
      collisions++;
      wasted+=frameTime+exchangeCost.timeout;
    }
    for (const n of ready) {
      if (n.left>0) {
        n.frozen+=frameTime+exchangeCost[reply];
        continue;
      }
      n.sent++;
      if (collision) n.collisions++;
      else n.cursor++; // A channel error already has its own retry in queue.
      if (reply==='timeout') {
        n.cw=nextWindow(n.cw);
        n.failed++;
      } else {
        n.cw=cwMin;
        n.failed=0;
      }
      if (n.cursor<queue.length) {
        n.left=seed===1 && rounds===1?[4,9][n.i]:random(n.cw);
      }
    }
    if (pending().length) record('resume',0,senders);
  }
  record('done',0);
  return {events,nodes,stations,seed,elapsed:now,rounds,idle,collisions,wasted,
    access:rounds*difs+idle*slot};
}
function csmaScenario(seed) {
  return seed===0?'错峰起步':seed===1?'同槽碰撞':'随机退避';
}
function csmaSummary(model) {
  const r=model.race;
  const items=[
    ['等待与退避',r.access,'idle'],
    ['碰撞与超时',r.wasted,'crash'],
    ['正常交换',model.macTime-r.access-r.wasted-model.errorTime,'data'],
    ['报文出错增量',model.errorTime,'damage'],
    ['反向 TCP 确认',model.backTime,'reverse']
  ].filter(([,amount],i)=>i<3||amount>0);
  return `<section class="csma-summary">
    <div class="csma-head"><h3>这一轮时间花在哪里？</h3><span>共 ${model.time.toFixed(1)} μs</span></div>
    <div class="csma-cost" aria-hidden="true">${items.map(([,amount,kind])=>`<i class="${kind}" style="width:${100*amount/model.time}%"></i>`).join('')}</div>
    <div class="csma-key">${items.map(([name,amount,kind])=>`<div><i class="${kind}"></i>${name} <b>${amount.toFixed(1)} μs</b></div>`).join('')}</div>
    <p>共等待 ${r.rounds} 次 DIFS，倒数 ${r.idle} 个空闲时隙。${r.collisions?
      `发生 ${r.collisions} 次碰撞，同一时刻发出的帧只按最长的一帧和一次超时计时。`:
      '本次没有发生碰撞。'}终端冻结时，信道上的交换已经计时，无需再把冻结时间相加。${model.errorTime?'报文出错增量只计额外等待和补发，不含重新接入时间。':''}</p>
    <details class="csma-stats"><summary>各台终端分别重传了几次？${icon('down',16)}</summary>
      <table><thead><tr><th>终端</th><th>发送</th><th>碰撞</th><th>重传</th><th>冻结时间</th></tr></thead>
      <tbody>${r.nodes.map(n=>`<tr><th scope="row">${csmaNames[n.i]}</th><td>${n.sent}</td><td>${n.collisions}</td>
        <td>${n.sent-model.actual.bursts.length}</td><td>${n.frozen.toFixed(1)} μs</td></tr>`).join('')}</tbody></table>
      <p>每次发送都计一次，包括重传。同一次碰撞会记在所有参与终端名下。冻结时间只统计其他终端发送和等待响应时，本机暂停倒计时的时长。</p>
    </details>
  </section>`;
}

const csmaLabels={
  draw:'抽签',difs:'DIFS',slot:'空闲',send:'发送',collision:'碰撞',timeout:'超时',
  resume:'更新',retry:'重传',ba:'BA',ack:'ACK',done:'完成'
};
const csmaList=indexes=>indexes.map(i=>csmaNames[i]).join('、');
function csmaExplanation(event,race,index) {
  const {kind,senders,lanes}=event;
  const names=csmaList(senders);
  const paused=lanes.flatMap((lane,i)=>!lane.done && lane.left>0?[i]:[]);
  const waiting=paused.length?`${csmaList(paused)} 冻结剩余计数。`:'';
  const ready=lanes.flatMap((lane,i)=>!lane.done && lane.left===0?[i]:[]);
  switch(kind) {
    case 'draw':
      return ['每台终端先选一个退避值',`初始竞争窗口 CW 为 15，可选 0～15 个时隙。${race.seed===1?'A 和 B 都选了 2，听到的信道也一样。':race.seed===0?'这次特意让起始值错开，A 的计数最小。':'这里用随机数抽取退避值。点「重新抽取」可换一组。'}`];
    case 'difs':
      return ['先听满一个 DIFS',`信道连续空闲 ${event.duration} μs，这一段不减计数。${ready.length?csmaList(ready)+' 已经为零，接下来可以发送。':'接下来每过一个完整的空闲时隙，计数减 1。'}`];
    case 'slot':
      return ['空闲一个时隙，计数减 1',`经过 ${event.duration} μs。${ready.length?csmaList(ready)+' 数到 0，下一步开始发送。':'所有仍在竞争的终端继续倒数。'}`];
    case 'collision':
      return [names+' 同时发送，发生碰撞',`它们在同一时隙边界起发，发出前都没听见对方。这里假设 AP 无法解码。${waiting}`];
    case 'send':
      return [names+' 占用信道',`只有 ${names} 数到 0，开始向 AP 发送。${waiting||'其余终端已发完。'}`];
    case 'retry':
      return [names+' 重新赢得信道',`${names} 重传未获确认的数据，仍要等待 AP 确认。${waiting}`];
    case 'timeout':
      return [names+' 没有等到确认',`${senders.length>1?'碰撞后':'本次额外设置的报文错误使整帧无法确认，'}等待 ${event.duration} μs 后超时。发送方将扩大 CW 并重新抽取退避值。`];
    case 'resume': {
      const previous=race.events[index-1];
      const failed=previous.kind==='timeout';
      const redraw=senders.filter(i=>!lanes[i].done);
      const frozen=paused.filter(i=>!senders.includes(i));
      const kept=frozen.length?`${csmaList(frozen)} 保留冻结的计数，等信道空闲满 DIFS 再继续。`:'';
      const draws=redraw.map(i=>`${csmaNames[i]} 在 0～${lanes[i].cw} 中选了 ${lanes[i].left}`).join('，');
      const growth=failed?`CW ${previous.lanes[senders[0]].cw} → ${lanes[senders[0]].cw}`:'';
      const sameWindow=senders.every(i=>lanes[i].cw===lanes[senders[0]].cw && previous.lanes[i].cw===previous.lanes[senders[0]].cw);
      return [failed?(sameWindow?'重新退避，'+growth:'重新选择退避值'):redraw.length?'确认后重新退避':names+' 已发完',
        (draws?draws+'。':'')+kept];
    }
    case 'ack': case 'ba':
      return [`AP 向 ${names} 返回 ${kind==='ba'?'Block ACK':'ACK'}`,`含短帧间隔共 ${event.duration} μs。${event.partial?'位图中有缺口，下一次只补发缺失的 MPDU。':'本次数据已确认。'}${waiting}`];
    case 'done':
      return ['全部终端已成功交付',`共完成 ${race.stations*packetIds.length} 份报文的正向传输。经历 ${race.rounds} 次竞争，其中 ${race.collisions} 次发生碰撞。`];
  }
}
function csmaCell(event,lane,i) {
  const active=event.senders.includes(i);
  const {kind}=event;
  if (lane.done) return '<span class="finished">完</span>';
  if (kind==='resume' && active) return `<span class="fresh">${lane.left}</span>`;
  if (!active && event.senders.length && kind!=='resume') return `<span class="frozen">${lane.left}</span>`;
  if (active) return `<span class="${kind}">${event.partial?'部分':csmaLabels[kind]}</span>`;
  return `<span class="${lane.left===0?'zero':''}">${lane.left}</span>`;
}
function csmaTimeline(race,index,width) {
  const events=race.events;
  const current=events[index];
  const capacity=width<450?Math.floor((width-48)/47):Math.floor((width-74)/54);
  const count=Math.min(events.length,11,Math.max(4,capacity));
  const start=Math.min(events.length-count,Math.max(0,index-Math.floor(count/2)));
  const columns=events.slice(start,start+count).map((event,offset)=>{
    const step=start+offset;
    const cells=event.lanes.map((lane,i)=>csmaCell(event,lane,i)).join('');
    const label=event.lanes.map((lane,i)=>csmaNames[i]+(lane.done?'已完成':` 剩 ${lane.left}`)).join('，');
    return `<button type="button" data-step="${step}" aria-current="${step===index?'step':'false'}"
      aria-label="第 ${step+1} 步，${csmaLabels[event.kind]}，${label}" title="第 ${step+1} 步 · ${event.duration.toFixed(1)} μs">
      <b>${csmaLabels[event.kind]}</b>${cells}</button>`;
  });
  return `<div class="csma-lanes"><b>终端</b>${current.lanes.map((lane,i)=>`<div><strong>${csmaNames[i]}</strong><small>${lane.done?'已完成':'CW '+lane.cw}</small></div>`).join('')}</div>${columns.join('')}`;
}

let csmaPlayer=null;
function csmaLab() {
  const model=throughputModel(labState);
  const {race,app,phy,back}=model;
  const {stations,seed,events}=race;
  csmaPlayer={model,index:0,timer:null,speed:1};
  const choice=(group,label,values,current)=>`<div class="choice-row" role="group" aria-label="${label}"><b>${label}</b>
    <div>${values.map(([value,name])=>`<button data-${group}="${value}" aria-pressed="${value===current}">${name}</button>`).join('')}</div></div>`;
  const collision=events.findIndex(e=>e.kind==='collision');
  const freeze=events.findIndex(e=>['collision','send','retry'].includes(e.kind)&&e.lanes.some(l=>!l.done&&l.left>0));
  const jumps=[
    [collision===freeze?'碰撞与冻结':'首次碰撞',collision],
    ['首次冻结',freeze===collision?-1:freeze],
    ['确认超时',events.findIndex(e=>e.kind==='timeout')],
    ['重新退避',events.findIndex((e,i)=>e.kind==='resume'&&events[i-1].kind==='timeout')],
    ['首次重传',events.findIndex(e=>e.kind==='retry')],
    ['结束',events.length-1]
  ];
  const errors=packetIds.filter(i=>damaged(labState.loss,i)).map(letter);
  return `<div class="lab-head"><h2>${icon('waves',20)}谁先用上信道？</h2><button data-reset>${icon('reset',16)}重置</button></div>
    <div class="lab-controls csma-options">
      ${choice('stations','终端数量',[2,3,4,5].map(n=>[n,n+' 台']),stations)}
      ${choice('seed','起始场景',[0,1,2].map(i=>[i,csmaScenario(i)]),Math.min(seed,2))}
      <button class="reroll" data-roll>${icon('reset',14)}重新抽取</button>
    </div>
    <div class="drawing csma-board">
      <div class="csma-now"></div>
      <div class="csma-timeline" role="group" aria-label="逐步查看终端的剩余时隙"></div>
      <div class="csma-legend"><span><i class="frozen"></i>冻结</span><span><i class="collision"></i>碰撞</span><span><i class="retry"></i>重传</span><span><i class="ack"></i>发送 / 确认</span><small>数字为剩余时隙，列宽不代表时长</small></div>
      <div class="csma-play">
        <button data-control="play"></button>
        <button data-control="prev" aria-label="上一步" title="上一步">${icon('left',18)}</button>
        <button data-control="next" aria-label="下一步" title="下一步">${icon('right',18)}</button>
        <input type="range" aria-label="竞争过程进度" min="0" max="${events.length-1}" value="0">
        <output></output>
        <button data-control="speed" title="切换播放倍速">1×</button>
      </div>
      <div class="csma-jumps"><b>跳到</b>${jumps.filter(([,i])=>i>=0).map(([name,i])=>`<button data-jump="${i}">${name}</button>`).join('')}</div>
    </div>
    <section class="csma-result">
      <div class="csma-head"><h3>整轮应用吞吐量</h3><a class="rate-inline" href="${aggregationHash('throughput',labState)}">在 Throughput 查看损耗 ${icon('right',15)}</a></div>
      <div class="csma-metrics">
        <div><span>${stations} 台合计</span><strong>${app.toFixed(2)} <small>Mbps</small></strong></div>
        <div><span>平均每台</span><strong>${(app/stations).toFixed(2)} <small>Mbps</small></strong></div>
        <div><span>碰撞次数 / 总竞争次数</span><strong>${race.collisions} <small>/ ${race.rounds}</small></strong></div>
      </div>
      <p>PHY ${phy.mbps.toFixed(1)} Mbps · ${batchLabels[labState.mode]}${labState.mode?'（每组 '+labState.group+' 份）':''} · ${back?'TCP':'UDP'} · 每台 8 × ${labState.bytes} B${errors.length?' · 每台另设报文 '+errors.join('、')+' 出错':''}</p>
      ${back?'<p>上方回放只展示正向竞争。反向 TCP ACK 由 AP 依次回传，每次接入另按 100 μs 估算。</p>':''}
    </section>${csmaSummary(model)}`;
}
function paintCsma() {
  const {model:{race},index,root,timer,speed}=csmaPlayer;
  const event=race.events[index];
  const [title,detail]=csmaExplanation(event,race,index);
  const last=race.events.length-1;
  const step=root.querySelector('.csma-timeline');
  step.innerHTML=csmaTimeline(race,index,step.clientWidth);
  root.querySelector('.csma-now').innerHTML=`<div><h3>${title}</h3><b>${event.duration?`<small>本步 +${event.duration.toFixed(1)} μs</small>`:''}累计 ${(event.start+event.duration).toFixed(1)} μs</b></div><p>${detail}</p>`;
  const range=root.querySelector('input');
  range.value=index;
  range.setAttribute('aria-valuetext',`第 ${index+1} 步，${title}。${detail}`);
  root.querySelector('output').textContent=`${index+1} / ${last+1}`;
  const play=root.querySelector('[data-control=play]');
  play.innerHTML=timer?icon('pause',15)+'暂停':icon('play',15)+(index===last?'重播':'播放');
  root.querySelector('[data-control=prev]').disabled=index===0;
  root.querySelector('[data-control=next]').disabled=index===last;
  root.querySelector('[data-control=speed]').textContent=speed+'×';
}
function pauseCsma() {
  clearTimeout(csmaPlayer.timer);
  csmaPlayer.timer=null;
}
function stopCsma() {
  if (!csmaPlayer) return;
  pauseCsma();
  csmaPlayer.observer.disconnect();
  csmaPlayer=null;
}
function advanceCsma() {
  const player=csmaPlayer;
  const {events}=player.model.race;
  if (player.index===events.length-1) pauseCsma();
  else {
    const duration=events[player.index].kind==='slot'?670:1800;
    player.timer=setTimeout(()=>{
      player.index++;
      advanceCsma();
    },duration/player.speed);
  }
  paintCsma();
}
function mountCsma() {
  const hash=csmaHash(labState);
  if (location.hash!==hash) history.replaceState(null,'',hash);
  const player=csmaPlayer;
  const root=player.root=app.querySelector('.lab');
  root.querySelector('input').addEventListener('input',event=>{
    pauseCsma();
    player.index=Number(event.target.value);
    paintCsma();
  });
  const diagram=root.querySelector('.csma-timeline');
  player.observer=new ResizeObserver(()=>{
    if (player===csmaPlayer && diagram.clientWidth!==player.width) {
      player.width=diagram.clientWidth;
      paintCsma();
    }
  });
  player.width=diagram.clientWidth;
  player.observer.observe(diagram);
  paintCsma();
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && csmaPlayer?.timer) {
    pauseCsma();
    paintCsma();
  }
});
function controlCsma(button,keyboard) {
  const {control,step,jump,stations,seed}=button.dataset;
  const player=csmaPlayer;
  const last=player.model.race.events.length-1;
  const playing=Boolean(player.timer);
  pauseCsma();
  if (control==='play' && !playing) {
    if (player.index===last) player.index=0;
    return advanceCsma();
  }
  if (control==='speed') {
    player.speed=player.speed===4?1:player.speed*2;
    if (playing) return advanceCsma();
  }
  if (control==='next') player.index=Math.min(last,player.index+1);
  if (control==='prev') player.index=Math.max(0,player.index-1);
  if (step!==undefined || jump!==undefined) player.index=Number(step??jump);
  if (control || step!==undefined || jump!==undefined) {
    paintCsma();
    if (keyboard && step!==undefined) player.root.querySelector('[aria-current=step]').focus({preventScroll:true});
    return;
  }
  let focus;
  if (button.hasAttribute('data-reset')) {
    labState=csmaState();
    focus='[data-reset]';
  } else if (stations!==undefined) {
    labState.contest.stations=Number(stations);
    focus='[data-stations][aria-pressed=true]';
  } else if (seed!==undefined || button.hasAttribute('data-roll')) {
    labState.contest.seed=seed==='0'||seed==='1'?Number(seed):2+Math.floor(Math.random()*999999998);
    focus=seed?'[data-seed][aria-pressed=true]':'[data-roll]';
  } else return;
  stopCsma();
  player.root.innerHTML=csmaLab();
  mountCsma();
  if (keyboard) player.root.querySelector(focus).focus({preventScroll:true});
}

function csmaNotes() {
  return lessonNotes('读懂竞争过程',[
    ['为什么计数会停在原地？','多台终端共用同一个信道。听到其他终端发送时，剩余的时隙数会冻结。等交换结束，信道再次连续空闲满 DIFS 后，才从剩余值继续倒数。斜纹格里保留了当时的数值。'],
    ['碰撞以后为什么要扩大 CW？','如果两台终端总是同时重试，可能再次碰撞。示例中未收到确认时，CW 按 2 × (CW + 1) − 1 增大，从 15 到 31、63，最大为 1023。终端在 0 到 CW 之间重新抽取整数，收到确认后恢复到 15。'],
    ['没有收到 ACK 就一定发生了碰撞吗？','发送端只能知道确认没有按时到达。无线干扰、数据损坏或确认帧丢失也会造成超时。这里能看到所有终端的发送时刻，所以可以标出碰撞。Throughput 中单独选中的报文错误会叠加在竞争过程上。'],
    ['这个示例简化了哪些细节？','采用 DCF 风格的单信道竞争，所有终端同时进入退避，彼此可听见。DIFS 取 34 μs，时隙取 9 μs，碰撞后统一等待 64 μs，再一起从 DIFS 开始。两种预设固定开局抽签，同槽碰撞还固定首次重抽。之后按链接中的随机种子取值。为便于比较，碰撞重试直到成功，忽略重试上限、EIFS、隐藏节点、捕获效应和不同业务优先级，速率与聚合沿用 Throughput 的教学参数。']
  ],['dcf','ifs','cw']);
}
