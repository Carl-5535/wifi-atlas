// DCF teaching model. Each station offers the same eight MSDUs. A queue entry
// is a transmission from simulateBatch, including any selective MAC retry.
// The shared clock advances once per busy interval, even for simultaneous TX.
const dcfTiming={difs:34,slot:9,cwMin:15,cwMax:1023};
// Example control frames at 24 Mbps. The wait after DATA already includes SIFS.
const protectionTiming={rts:28,cts:28,sifs:16};
const staggeredSeed=17908; // A draws 2 and B draws 11.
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
function contentionRun(batch,{stations,seed,hidden=false,rts=false}) {
  const {difs,slot,cwMin}=dcfTiming;
  const {rts:request,cts,sifs}=protectionTiming;
  const queue=batch.bursts.flatMap(({first,repeat})=>repeat?[first,repeat]:[first]);
  const retries=new Set(batch.bursts.map(b=>b.repeat).filter(Boolean));
  const events=[];
  let now=0, rounds=0, idle=0, collisions=0, wasted=0, handshake=0;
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
  const record=(kind,duration,senders=[],retrying=[],info={})=>{
    events.push({kind,duration,start:now,round:rounds,senders,retrying,...info,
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
    for (let s=0;s<slots;) {
      // Preserve the ends of long backoffs without making the player walk
      // through hundreds of otherwise identical idle slots.
      const ticks=(hidden||rts) && s===2 && slots>12?slots-5:1;
      for (const n of ready) n.left-=ticks;
      record('slot',slot*ticks,[],[],{ticks});
      s+=ticks;
    }
    const tx=ready.filter(n=>n.left===0);
    const first=tx[0];
    const air=n=>rts?request:exchangeCost.preamble+queue[n.cursor].dataTime;
    const start=now;
    // A and B cannot sense each other. Every other station can sense both.
    // Their local countdown overlaps the first uplink, never the global idle clock.
    const peer=hidden && tx.length===1 && first.i<2?ready.find(n=>n.i===1-first.i):null;
    const delay=peer?peer.left*slot:Infinity;
    const vulnerable=air(first)+sifs;
    const offset=delay<vulnerable?delay:0;
    const frame=rts?'RTS':'DATA';
    const isRetry=n=>n.failed||retries.has(queue[n.cursor]);
    if (offset) {
      const ticks=peer.left;
      peer.left=0;
      record('blind',offset,[first.i],isRetry(first)?[first.i]:[],{blind:peer.i,ticks,frame});
      tx.push(peer);
    }
    const senders=tx.map(n=>n.i);
    const retrying=tx.filter(isRetry).map(n=>n.i);
    const collision=tx.length>1;
    const reply=collision?'timeout':queue[first.cursor].answer;
    const dataTime=exchangeCost.preamble+queue[first.cursor].dataTime;
    // Reserve the expected response even if the simulated DATA is later lost.
    const normalAck=batch.mode==='ampdu' && batch.bursts[0].ids.length>1?'ba':'ack';
    const expected=reply==='timeout'?normalAck:reply;
    const nav=rts && !collision?Math.ceil(sifs+dataTime+exchangeCost[expected]):0;
    const countdown=until=>{
      if (!peer) return {};
      const ticks=Math.min(peer.left,Math.floor(until/slot)-Math.floor((now-start)/slot));
      peer.left-=ticks;
      return {blind:peer.i,ticks};
    };
    if (collision) {
      collisions++;
      const busy=Math.max(...tx.map(n=>air(n)+(n===first?0:offset)));
      record('collision',busy-offset,senders,retrying,{frame,offset,lengths:tx.map(air),gap:offset>=air(first)});
      wasted+=busy+exchangeCost.timeout;
    } else {
      const retryData=retries.has(queue[first.cursor])||(!rts && first.failed);
      if (rts) {
        record('rts',request,senders,retrying,{...countdown(request),reservation:nav+sifs+cts});
        record('cts',sifs+cts,senders,retrying,{...countdown(vulnerable),nav});
        handshake+=request+cts+2*sifs;
      }
      record(retryData?'retry':'send',dataTime+(rts?sifs:0),senders,retrying,
        rts?{nav,protected:true}:countdown(dataTime));
    }
    const partial=reply==='ba' && retries.has(queue[first.cursor+1]);
    record(reply,exchangeCost[reply],senders,retrying,{partial,frame:collision?frame:'DATA',
      ...(!collision&&!rts?countdown(vulnerable):{})});
    if (collision && rts) events.at(-1).ctsTimeout=true;
    if (peer && !collision) peer.frozen+=now-start-vulnerable;
    for (const n of ready) {
      if (!tx.includes(n)) {
        if (n!==peer) n.frozen+=now-start;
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
  return {events,nodes,stations,seed,elapsed:now,rounds,idle,collisions,wasted,hidden,rts,handshake,
    access:rounds*difs+idle*slot};
}
function csmaScenario(seed) {
  return seed===0?'错峰起步':seed===1?'同槽碰撞':seed===staggeredSeed?'先后起发':'随机退避';
}
function csmaSummary(model) {
  const r=model.race;
  const items=[
    ['等待与退避',r.access,'idle'],
    ['碰撞与超时',r.wasted,'crash'],
    ['正常交换',model.macTime-r.access-r.wasted-r.handshake-model.errorTime,'data'],
    ['RTS/CTS 预约',r.handshake,'control'],
    ['报文出错增量',model.errorTime,'damage'],
    ['反向 TCP 确认',model.backTime,'reverse']
  ].filter(([,amount],i)=>i<3||amount>0);
  return `<section class="csma-summary">
    <div class="csma-head"><h3>这一轮时间花在哪里？</h3><span>共 ${model.time.toFixed(1)} μs</span></div>
    <div class="csma-cost" aria-hidden="true">${items.map(([,amount,kind])=>`<i class="${kind}" style="width:${100*amount/model.time}%"></i>`).join('')}</div>
    <div class="csma-key">${items.map(([name,amount,kind])=>`<div><i class="${kind}"></i>${name} <b>${amount.toFixed(1)} μs</b></div>`).join('')}</div>
    <p>共等待 ${r.rounds} 次 DIFS，倒数 ${r.idle} 个空闲时隙。${r.collisions?
      `发生 ${r.collisions} 次${r.rts?'预约':'数据发送'}冲突，重叠部分只计一次，每次冲突另计一次超时。`:
      '本次没有发生碰撞。'}终端冻结时，信道上的交换已经计时，无需再把冻结时间相加。${model.errorTime?'报文出错增量只计额外等待和补发，不含重新接入时间。':''}</p>
    <details class="csma-stats"><summary>各台终端分别${r.rts?'重试':'重传'}了几次？${icon('down',16)}</summary>
      <table><thead><tr><th>终端</th><th>尝试</th><th>碰撞</th><th>重试</th><th>冻结时间</th></tr></thead>
      <tbody>${r.nodes.map(n=>`<tr><th scope="row">${csmaNames[n.i]}</th><td>${n.sent}</td><td>${n.collisions}</td>
        <td>${n.sent-model.actual.bursts.length}</td><td>${n.frozen.toFixed(1)} μs</td></tr>`).join('')}</tbody></table>
      <p>每次${r.rts?'请求发送':'发送数据'}都计一次尝试，包括重试。同一次碰撞会记在所有参与终端名下。冻结时间只统计其他终端交换期间，本机暂停倒计时的时长。</p>
    </details>
  </section>`;
}

const csmaLabels={
  draw:'抽签',difs:'DIFS',slot:'空闲',send:'发送',collision:'碰撞',timeout:'超时',
  resume:'更新',retry:'重传',ba:'BA',ack:'ACK',done:'完成',rts:'RTS',cts:'CTS',blind:'倒数'
};
const csmaList=indexes=>indexes.map(i=>csmaNames[i]).join('、');
function csmaExplanation(event,race,index) {
  const {kind,senders,lanes}=event;
  const names=csmaList(senders);
  const protection=(race.hidden||race.rts||csmaPlayer?.rtsPage)?rtsExplanation(event,race):null;
  if (protection) return protection;
  const paused=lanes.flatMap((lane,i)=>!lane.done && lane.left>0?[i]:[]);
  const waiting=paused.length?`${csmaList(paused)} 冻结剩余计数。`:'';
  const ready=lanes.flatMap((lane,i)=>!lane.done && lane.left===0?[i]:[]);
  switch(kind) {
    case 'draw':
      return ['每台终端先选一个退避值',`初始竞争窗口 CW 为 15，可选 0～15 个时隙。${race.seed===1?'A 和 B 都选了 2，听到的信道也一样。':race.seed===0?'这次特意让起始值错开，A 的计数最小。':'这里用随机数抽取退避值。点「重新抽取」可换一组。'}`];
    case 'difs':
      return ['先听满一个 DIFS',`信道连续空闲 ${event.duration} μs，这一段不减计数。${ready.length?csmaList(ready)+' 已经为零，接下来可以发送。':'接下来每过一个完整的空闲时隙，计数减 1。'}`];
    case 'slot':
      if (event.ticks>1) return ['连续空闲，继续倒数',`合并显示 ${event.ticks} 个空闲时隙，共 ${event.duration} μs。所有仍在竞争的终端各减 ${event.ticks}。`];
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
  if (event.blind===i && !['cts','ack','ba','timeout'].includes(kind)) return `<span class="unheard">${lane.left}</span>`;
  if (active && kind==='blind') return `<span class="send">${event.frame}</span>`;
  if (!active && event.protected) return '<span class="nav">NAV</span>';
  if (kind==='resume' && active) return `<span class="fresh">${lane.left}</span>`;
  if (!active && event.senders.length && kind!=='resume') return `<span class="frozen">${lane.left}</span>`;
  if (active) return `<span class="${kind}">${event.partial?'部分':csmaLabels[kind]}</span>`;
  return `<span class="${lane.left===0?'zero':''}">${lane.left}</span>`;
}
// A delayed hidden sender joins the first transmission at the collision.
// A protected DATA frame belongs to the access attempt that sent its RTS.
function csmaAttempts(race,station) {
  const attempts=[];
  race.events.forEach((e,index)=>{
    if (!e.senders.includes(station)) return;
    if (e.kind==='blind'||e.kind==='rts'||
        (e.kind==='send'||e.kind==='retry')&&!e.protected||
        e.kind==='collision'&&(!e.offset||e.senders[0]!==station)) attempts.push(index);
  });
  return attempts;
}
function stationPhase(event,i) {
  const {kind,senders,lanes,protected:reserved,blind}=event;
  const lane=lanes[i], active=senders.includes(i);
  if (lane.done) return ['已完成','done'];
  if (kind==='draw'||kind==='resume'&&active) return [kind==='draw'?'抽取退避值':'重新抽取','drawn'];
  if (kind==='difs') return ['等待 DIFS','idle'];
  if (kind==='slot'||kind==='resume') return [lane.left?'退避倒数':'准备发送',lane.left?'idle':'ready'];
  if (active) {
    if (kind==='collision') return [event.frame+' 碰撞','clash'];
    if (kind==='timeout') return ['响应超时','clash'];
    if (kind==='cts') return ['收到 CTS','held'];
    if (kind==='rts') return ['请求预约','held'];
    if (kind==='ba'||kind==='ack') return [event.partial?'部分确认':'收到确认','sent'];
    return [kind==='retry'?'重传数据':kind==='blind'?'发送 '+event.frame:'发送数据','sent'];
  }
  if (reserved||kind==='cts') return ['NAV 保护','held'];
  if (blind===i && !['ack','ba','timeout'].includes(kind)) return ['继续倒数','ready'];
  return ['冻结计数','frozen-count'];
}
function csmaMonitor(stations) {
  return `<div class="csma-focus">
    <div class="csma-counters" role="group" aria-label="选择要跟踪的终端" style="--stations:${stations}">
      ${csmaNames.slice(0,stations).map((name,i)=>`<button data-watch="${i}">
        <span class="csma-dial"><strong></strong></span>
        <span class="csma-identity">${icon('phone',16)}${name}<small></small></span>
        <span class="csma-phase"></span></button>`).join('')}
    </div>
    <div class="csma-watch"><span></span><button data-attempt></button></div>
  </div>`;
}
function paintCounters({root,model:{race},index,watch}) {
  const event=race.events[index];
  root.querySelectorAll('[data-watch]').forEach((button,i)=>{
    const lane=event.lanes[i], [label,phase]=stationPhase(event,i);
    const selected=i===watch;
    const left=lane.done?'✓':lane.left;
    button.setAttribute('aria-pressed',selected);
    button.setAttribute('aria-label',`跟踪终端 ${csmaNames[i]}，${label}${lane.done?'':`，剩余 ${lane.left} 格，CW ${lane.cw}`}`);
    button.dataset.phase=phase;
    button.style.setProperty('--arc',(lane.done?100:100*lane.left/lane.cw)+'%');
    button.querySelector('strong').textContent=left;
    button.querySelector('small').textContent=lane.done?'':'CW '+lane.cw;
    button.querySelector('.csma-phase').textContent=label;
  });
  const attempts=csmaAttempts(race,watch);
  const next=attempts.find(i=>i>index);
  const sent=attempts.filter(i=>i<=index).length;
  const collisions=race.events.slice(0,index+1).filter(e=>e.kind==='collision'&&e.senders.includes(watch)).length;
  const name=csmaNames[watch], lane=event.lanes[watch];
  root.querySelector('.csma-watch span').textContent=`跟踪 ${name} · ${lane.done?'已交付':`剩 ${lane.left} 格`} · 已尝试 ${sent} 次 · 碰撞 ${collisions} 次`;
  const jump=root.querySelector('[data-attempt]');
  jump.dataset.jump=next??attempts[0];
  jump.innerHTML=`${next===undefined?'回看':'定位'} ${name} ${next===undefined?'首次':'下次'}起发 ${icon('right',14)}`;
  root.querySelectorAll('.csma-jumps button').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.jump)===index?'step':'false'));
}
function csmaTimeline(race,index,width,watch) {
  const events=race.events;
  const current=events[index];
  const capacity=width<450?Math.floor((width-48)/47):Math.floor((width-74)/54);
  const count=Math.min(events.length,11,Math.max(4,capacity));
  const start=Math.min(events.length-count,Math.max(0,index-Math.floor(count/2)));
  const columns=events.slice(start,start+count).map((event,offset)=>{
    const step=start+offset;
    const cells=event.lanes.map((lane,i)=>{
      const cell=csmaCell(event,lane,i);
      return i===watch?cell.replace('<span ','<span data-watched '):cell;
    }).join('');
    const label=event.lanes.map((lane,i)=>csmaNames[i]+(lane.done?'已完成':` 剩 ${lane.left}`)).join('，');
    return `<button type="button" data-step="${step}" aria-current="${step===index?'step':'false'}"
      aria-label="第 ${step+1} 步，${csmaLabels[event.kind]}，${label}" title="第 ${step+1} 步 · ${event.duration.toFixed(1)} μs">
      <b>${csmaLabels[event.kind]}</b>${cells}</button>`;
  });
  return `<div class="csma-lanes"><b>终端</b>${current.lanes.map((lane,i)=>`<div ${i===watch?'data-watched':''}><strong>${csmaNames[i]}</strong><small>${lane.done?'已完成':'CW '+lane.cw}</small></div>`).join('')}</div>${columns.join('')}`;
}

function accessChoice(group,label,values,current) {
  return `<div class="choice-row" role="group" aria-label="${label}"><b>${label}</b>
    <div>${values.map(([value,name])=>`<button data-${group}="${value}" aria-pressed="${value===current}">${name}</button>`).join('')}</div></div>`;
}
let csmaPlayer=null;
function csmaLab(rtsPage=false) {
  const model=throughputModel(labState);
  const {race,app,phy,back}=model;
  const {stations,seed,events}=race;
  csmaPlayer={model,index:0,timer:null,speed:1,rtsPage,watch:0};
  if (rtsPage) csmaPlayer.pair=rtsPair(model,labState);
  const collision=events.findIndex(e=>e.kind==='collision');
  const freeze=events.findIndex(e=>['collision','send','retry','cts'].includes(e.kind)&&e.lanes.some((l,i)=>!l.done&&l.left>0&&i!==e.blind));
  const jumps=[
    ['开局',rtsPage?0:-1],
    ['隐藏倒数',events.findIndex(e=>e.kind==='blind')],
    [collision===freeze?'碰撞与冻结':'首次碰撞',collision],
    ['首次冻结',freeze===collision||race.rts?-1:freeze],
    ['RTS 请求',events.findIndex(e=>e.kind==='rts')],
    ['CTS 预约',events.findIndex(e=>e.kind==='cts')],
    ['保护数据',events.findIndex(e=>e.protected)],
    ['确认超时',events.findIndex(e=>e.kind==='timeout')],
    ['重新退避',events.findIndex((e,i)=>e.kind==='resume'&&events[i-1].kind==='timeout')],
    [race.rts?'首次重试':'首次重传',events.findIndex(e=>e.kind==='retry'||(e.kind==='rts'&&e.retrying.length))],
    ['结束',events.length-1]
  ];
  const errors=packetIds.filter(i=>damaged(labState.loss,i)).map(letter);
  return `<div class="lab-head"><h2>${icon('waves',20)}${rtsPage?'预约如何改变碰撞结果？':'谁先用上信道？'}</h2><button data-reset>${icon('reset',16)}重置</button></div>
    ${rtsPage?rtsControls(race):`<div class="lab-controls csma-options">
      ${accessChoice('stations','终端数量',[2,3,4,5].map(n=>[n,n+' 台']),stations)}
      ${accessChoice('seed','起始场景',(seed===staggeredSeed?[staggeredSeed,1,2]:[0,1,2]).map(i=>[i,csmaScenario(i)]),seed===staggeredSeed?seed:Math.min(seed,2))}
      <button class="reroll" data-roll>${icon('reset',14)}重新抽取</button>
    </div>
    <div class="rts-context">${rtsStatus(labState)}<a class="rate-inline" href="${rtsHash(labState)}">${labState.contest.hidden===undefined?'加入隐藏节点，观察 RTS/CTS':'对比 RTS/CTS 开关'} ${icon('right',15)}</a></div>`}
    <div class="drawing csma-board">
      <div class="csma-now"></div>
      ${rtsPage?rtsStage(csmaPlayer.pair):`${csmaMonitor(stations)}
      <div class="csma-timeline" role="group" aria-label="逐步查看终端的剩余时隙"></div>
      <div class="csma-legend"><span><i class="frozen"></i>冻结</span><span><i class="collision"></i>碰撞</span><span><i class="retry"></i>重传</span><span><i class="ack"></i>发送 / 确认</span>${race.hidden?'<span><i class="unheard"></i>继续倒数</span>':''}<small>点选终端跟踪倒数。数字为剩余时隙，列宽不代表时长。</small></div>`}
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
    ${rtsPage?rtsCompare(model,csmaPlayer.pair):`<section class="csma-result">
      <div class="csma-head"><h3>整轮应用吞吐量</h3><a class="rate-inline" href="${aggregationHash('throughput',labState)}">在 Throughput 查看损耗 ${icon('right',15)}</a></div>
      <div class="csma-metrics">
        <div><span>${stations} 台合计</span><strong>${app.toFixed(2)} <small>Mbps</small></strong></div>
        <div><span>平均每台</span><strong>${(app/stations).toFixed(2)} <small>Mbps</small></strong></div>
        <div><span>碰撞次数 / 总竞争次数</span><strong>${race.collisions} <small>/ ${race.rounds}</small></strong></div>
      </div>
      <p>PHY ${phy.mbps.toFixed(1)} Mbps · ${batchLabels[labState.mode]}${labState.mode?'（每组 '+labState.group+' 份）':''} · ${back?'TCP':'UDP'} · 每台 8 × ${labState.bytes} B${errors.length?' · 每台另设报文 '+errors.join('、')+' 出错':''}</p>
      ${back?'<p>上方回放只展示正向竞争。反向 TCP ACK 由 AP 依次回传，每次接入另按 100 μs 估算。</p>':''}
    </section>`}<details class="lab-fold race-costs"><summary>展开本轮时间分配与各终端重试</summary>${csmaSummary(model)}</details>`;
}
function paintCsma() {
  const {model:{race},index,root,timer,speed}=csmaPlayer;
  const event=race.events[index];
  const [title,detail]=csmaExplanation(event,race,index);
  const last=race.events.length-1;
  const step=root.querySelector('.csma-timeline');
  if (step) {
    paintCounters(csmaPlayer);
    step.innerHTML=csmaTimeline(race,index,step.clientWidth,csmaPlayer.watch);
  }
  else paintRts(csmaPlayer);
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
  csmaPlayer.observer?.disconnect();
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
  const hash=csmaPlayer.rtsPage?rtsHash(labState):csmaHash(labState);
  if (location.hash!==hash) history.replaceState(history.state,'',hash);
  const related=csmaPlayer.rtsPage?'csma':'rts';
  for (const link of app.querySelectorAll('.chapter-items a,.lesson-nav a')) {
    if (link.hash.split('/')[1]===related) link.href=related==='rts'?rtsHash(labState):csmaHash(labState);
    if (link.hash.split('/')[1]===(csmaPlayer.rtsPage?'rts':'csma')) link.href=hash;
  }
  const player=csmaPlayer;
  const root=player.root=app.querySelector('.lab');
  root.querySelector('input').addEventListener('input',event=>{
    pauseCsma();
    player.index=Number(event.target.value);
    paintCsma();
  });
  const diagram=root.querySelector('.csma-timeline');
  if (!diagram) return paintCsma();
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
  const {control,step,jump,stations,seed,hidden,size,view}=button.dataset;
  const protect=button.dataset.protect??view;
  const player=csmaPlayer;
  const last=player.model.race.events.length-1;
  const playing=Boolean(player.timer);
  if (button.dataset.watch!==undefined) {
    player.watch=Number(button.dataset.watch);
    return paintCsma();
  }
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
    if (keyboard && step!==undefined) player.root.querySelector('[aria-current=step]')?.focus({preventScroll:true});
    return;
  }
  let focus;
  if (button.hasAttribute('data-reset')) {
    labState=player.rtsPage?rtsState():csmaState();
    focus='[data-reset]';
  } else if (protect!==undefined || hidden!==undefined || size!==undefined) {
    if (hidden!==undefined) labState.contest.hidden=hidden==='1';
    if (protect!==undefined) labState.contest.rts=protect==='1';
    if (size!==undefined) {
      labState.bytes=Number(size);
      labState.group=Math.min(labState.group,maxGroup(labState));
    }
    focus=`[data-${size?'size':protect?'protect':'hidden'}][aria-pressed=true]`;
  } else if (stations!==undefined) {
    labState.contest.stations=Number(stations);
    focus='[data-stations][aria-pressed=true]';
  } else if (seed!==undefined || button.hasAttribute('data-roll')) {
    labState.contest.seed=[0,1,staggeredSeed].includes(Number(seed))?Number(seed):2+Math.floor(Math.random()*999999998);
    focus=seed?'[data-seed][aria-pressed=true]':'[data-roll]';
  } else return;
  stopCsma();
  const opened=Array.from(player.root.querySelectorAll('details[open]'),el=>el.className);
  player.root.innerHTML=csmaLab(player.rtsPage);
  for(const fold of player.root.querySelectorAll('details'))fold.open=opened.includes(fold.className);
  if (!player.rtsPage && !button.hasAttribute('data-reset')) {
    csmaPlayer.watch=Math.min(player.watch,csmaPlayer.model.race.stations-1);
    csmaPlayer.speed=player.speed;
  }
  if (view!==undefined) {
    const e=player.model.race.events[player.index];
    csmaPlayer.index=rtsAtTime(csmaPlayer.model.race,e.start+e.duration);
    focus=`[data-view="${view}"]`;
  }
  mountCsma();
  if (keyboard) player.root.querySelector(focus).focus({preventScroll:true});
}

function csmaNotes() {
  return lessonNotes('读懂竞争过程',[
    ['为什么计数会停在原地？','多台终端共用同一个信道。听到其他终端发送时，剩余的时隙数会冻结。等交换结束，信道再次连续空闲满 DIFS 后，才从剩余值继续倒数。斜纹格里保留了当时的数值。'],
    ['碰撞以后为什么要扩大 CW？','如果两台终端总是同时重试，可能再次碰撞。示例中未收到确认时，CW 按 2 × (CW + 1) − 1 增大，从 15 到 31、63，最大为 1023。终端在 0 到 CW 之间重新抽取整数，收到确认后恢复到 15。'],
    ['没有收到 ACK 就一定发生了碰撞吗？','发送端只能知道确认没有按时到达。无线干扰、数据损坏或确认帧丢失也会造成超时。这里能看到所有终端的发送时刻，所以可以标出碰撞。Throughput 中单独选中的报文错误会叠加在竞争过程上。'],
    ['这个示例简化了哪些细节？','采用 DCF 风格的单信道竞争，所有终端同时进入退避，默认彼此可听见。通过 RTS/CTS 页可让 A、B 互为隐藏节点。DIFS 取 34 μs，时隙取 9 μs，碰撞后统一等待 64 μs，再一起从 DIFS 开始。预设固定开局抽签，同槽碰撞还固定首次重抽。之后按链接中的随机种子取值。为便于比较，碰撞重试直到成功，忽略重试上限、EIFS、捕获效应和不同业务优先级。']
  ],['dcf','ifs','cw']);
}
