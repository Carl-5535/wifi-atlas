// The default seed draws 2 and 11. Both comparisons start with exactly
// the same traffic and random stream, including when opened from another lab.
const rtsStart={stations:2,seed:staggeredSeed,hidden:true,rts:false};
function withProtection(state) {
  return {...state,contest:{...rtsStart,...(state.contest||state.savedContest)}};
}
function rtsState(key) {
  return withProtection(key?aggregationState(key,'throughput'):{...csmaState(),contest:null});
}
function rtsHash(state) {
  const key=batchKey(withProtection(state));
  return '#features/rts'+(key===batchKey(rtsState())?'':'/'+key);
}
function rtsStatus({contest:c}) {
  if (c?.hidden===undefined) return '';
  return `A、B ${c.hidden?'互为隐藏节点':'互相可听'} · RTS/CTS ${c.rts?'开启':'关闭'} · `;
}
function rtsControls(race) {
  const {hidden,rts,seed}=race;
  const options=[[staggeredSeed,'先后起发'],[1,'同槽起发'],[2,'随机']];
  if (seed===0) options.unshift([0,'错峰起步']);
  return `<div class="lab-controls rts-options">
    ${accessChoice('hidden','A 与 B 的关系',[[1,'互相听不到'],[0,'互相可听']],Number(hidden))}
    ${accessChoice('protect','逐步讲解',[[0,'关闭 RTS/CTS'],[1,'开启 RTS/CTS']],Number(rts))}
    ${accessChoice('seed','初始退避',options,seed===staggeredSeed?seed:Math.min(seed,2))}
  </div>`;
}

function rtsExplanation(e,race) {
  const {kind,senders,lanes,frame,blind,ticks}=e;
  const name=csmaList(senders);
  const peer=csmaNames[blind];
  const who=csmaNames[senders[0]];
  const hiddenPeer=blind!==undefined;
  if (kind==='draw') return ['先看两台终端抽到的退避值',
    `A 抽到 ${lanes[0].left}，B 抽到 ${lanes[1].left}。${race.hidden?'它们都能听到 AP，但听不到对方发出的帧。':'其中一台发出信号，另一台就能听到。'}每个空闲时隙为 9 μs。`];
  if (kind==='blind') return [`${who} 先发，${peer} 仍在倒数`,
    `${who} 数到 0 后发出 ${frame}。${peer} 听不到它，又数了 ${ticks} 个时隙，${e.duration} μs 后也准备发送。`];
  if (kind==='collision') {
    if (e.gap) return ['两次发送挤在响应间隔内',`${csmaNames[senders[1]]} 在 AP 即将回送响应时起发。本模型把这次${frame} 交换视为失败，随后重新竞争。`];
    return [e.offset?`${frame} 在 AP 处重叠`:`${name} 同时发出 ${frame}`,
      (e.offset?`${csmaNames[senders[1]]} 听不到 ${who}，晚 ${e.offset} μs 起发，AP 无法解码两帧。`:'两台或更多终端在同一时隙归零，AP 无法解码。')+
      (race.rts?'这次只损失短请求和等待时间，尚未发送数据。':'发送方等不到确认，会扩大窗口后重试。')];
  }
  if (kind==='timeout' && e.ctsTimeout) return [name+' 没有等到 CTS',
    `请求失败，数据仍留在队列里。等待 ${e.duration} μs 后，发送方扩大竞争窗口并重新抽签。`];
  if (kind==='rts') return [name+(e.retrying.length?' 重新发送 RTS':' 先发送短请求 RTS'),
    `RTS 的 Duration 为 ${e.reservation} μs，包含接下来的 CTS、数据、确认和帧间间隔。${hiddenPeer?peer+' 听不到这个请求，仍会倒数。':'其他可听的终端暂停退避。'}`];
  if (kind==='cts') return [`AP 回送 CTS，${hiddenPeer?peer+' 暂停倒数':'预约信道'}`,
    `${hiddenPeer?peer+' 听不到 '+who+'，却能听到 AP。':'其他终端也能听到 AP。'}CTS 的 Duration 为 ${e.nav} μs，旁听者据此设置 NAV，等预约结束再竞争。`];
  if (e.protected) return [`${name} 在预约期内${kind==='retry'?'补发':'发送'} DATA`,
    `CTS 之后等待 ${protectionTiming.sifs} μs，再发送数据。其他终端即使听不到这段数据，也会因 NAV 尚未归零而推迟发送。`];
  if (kind==='send'||kind==='retry') return [name+(kind==='retry'?' 重传 DATA':' 直接发送 DATA'),
    hiddenPeer?`${peer} 听不到 ${name}，又倒数了 ${ticks} 个时隙。这次它没有在数据结束前起发。`:
    lanes.some(l=>!l.done&&l.left>0)?'其他终端能侦听到信号，立即冻结倒计时，不需要额外预约。':'其他终端已完成发送，这次没有竞争对手。'];
  if (kind==='ack'||kind==='ba') return [`AP 向 ${name} 返回 ${kind==='ba'?'Block ACK':'ACK'}`,
    (e.partial?'位图中有缺口，稍后补发未确认的数据。':'本次数据成功交付。')+(race.rts?'预约随确认结束，仍有报文的终端等待 DIFS 后恢复倒数。':'其他终端能听到 AP 的确认，接下来重新等待 DIFS。')];
  return null;
}

function rtsNode(race,event,i) {
  const {kind,senders,lanes,frame,blind}=event;
  const lane=lanes[i];
  let label=`剩 ${lane.left} 格`, tone='';
  if (lane.done) label='已完成';
  else if (senders.includes(i)) {
    label=({blind:'发送 '+frame,collision:frame+' 冲突',rts:'发送 RTS',cts:'收到 CTS',send:'发送数据',
      retry:'补发数据',ack:'收到 ACK',ba:'收到 BA',timeout:event.ctsTimeout?'等 CTS 超时':'确认超时'})[kind]||label;
    tone=['collision','timeout'].includes(kind)?'bad':kind==='resume'?'':'active';
  } else if (event.protected||kind==='cts') {
    label='NAV 保护';
    tone='reserved';
  } else if (blind===i && ['blind','rts','send','retry'].includes(kind)) {
    label=`倒数至 ${lane.left}`;
    tone='counting';
  } else if (senders.length && kind!=='resume') label=`冻结 ${lane.left} 格`;
  return `<div class="rts-device ${tone}"><strong>${icon('phone',20)}${csmaNames[i]}</strong><span>${label}</span></div>`;
}
function rtsLink(event,i) {
  const {kind,frame,senders,offset}=event;
  const response=['cts','ack','ba'].includes(kind);
  const sending=senders.includes(i) && ['blind','collision','rts','send','retry'].includes(kind);
  const label=response?csmaLabels[kind]:sending?frame|| (kind==='rts'?'RTS':'DATA'):event.protected?'NAV':'';
  const arrow=Boolean(i)===response?'right':'left';
  const late=offset && senders[1]===i;
  return `<div class="rts-path ${arrow} ${response?'reply':kind==='collision'&&sending?'bad':sending?'active':''}">
    <span>${label}</span><b>${sending||response?icon(arrow,18):''}</b><small>${late?'+'+offset+' μs':''}</small>
  </div>`;
}
// Two aligned tracks show the current exchange from the first transmission.
// A delayed start is drawn at its own offset, not at the start of the collision.
function rtsTracks(race,event) {
  const round=event.round||1;
  const entries=race.events.filter(e=>e.round===round);
  const tx=entries.find(e=>['blind','collision','rts','send','retry'].includes(e.kind));
  const last=entries.find(e=>['timeout','ack','ba'].includes(e.kind));
  const collision=entries.find(e=>e.kind==='collision');
  const end=last.start+last.duration;
  const duration=end-tx.start;
  const width=v=>100*v/duration;
  const bar=(start,time,color,label)=>`<i class="${color}" style="left:${width(start)}%;width:${width(time)}%" title="${label} · ${time.toFixed(1)} μs"><span>${label}</span></i>`;
  const cursor=width(Math.max(0,Math.min(duration,event.start+event.duration-tx.start)));
  const track=(name,bars)=>`<div><b>${name}</b><span>${bars}<em style="left:${cursor}%"></em></span></div>`;
  const response=entries.find(e=>e.kind==='cts');
  const lanes=event.lanes.map((lane,i)=>{
    let parts='';
    if (collision && collision.senders.includes(i)) {
      const delay=i===collision.senders[1]?collision.offset:0;
      const length=collision.lengths[collision.senders.indexOf(i)];
      parts=bar(delay,length,'lost',collision.frame);
    } else if (!collision && tx.senders.includes(i)) {
      const data=entries.find(e=>e.kind==='send'||e.kind==='retry');
      if (race.rts) parts+=bar(0,tx.duration,'request','RTS');
      const gap=race.rts?protectionTiming.sifs:0;
      parts+=bar(data.start-tx.start+gap,data.duration-gap,'useful','DATA');
    } else if (!tx.lanes[i].done && race.rts && !collision) {
      const start=response.start+response.duration-tx.start;
      parts=bar(start,response.nav,'held','NAV');
    }
    return track(csmaNames[i],parts);
  });
  const {sifs,cts}=protectionTiming;
  let ap=response?bar(response.start-tx.start+sifs,cts,'request','CTS'):'';
  if (last.kind==='timeout') ap+=bar(last.start-tx.start,last.duration,'silent','无响应');
  else ap+=bar(last.start-tx.start+sifs,last.duration-sifs,'useful',csmaLabels[last.kind]);
  lanes.splice(1,0,track('AP',ap));
  const caption=collision?`${collision.frame} 冲突 + 等待超时`:`${race.rts?'RTS → CTS → ':''}DATA → ${csmaLabels[last.kind]}`;
  return `<div class="rts-tracks"><div class="rts-caption"><b>第 ${round} 次竞争</b><span>${caption}</span><b>${duration.toFixed(1)} μs</b></div>
    ${lanes.join('')}</div>`;
}
function rtsPair(model,state) {
  const other=throughputModel({...state,contest:{...state.contest,rts:!model.race.rts}});
  return model.race.rts?[other,model]:[model,other];
}
// Stop on the frame ending at t. A finished peer stays at its final state.
function rtsAtTime(race,t) {
  if (t>=race.elapsed-1e-6) return race.events.length-1;
  return race.events.findIndex(e=>e.start+e.duration>=t-1e-6);
}
function rtsSnapshot(race,t) {
  const e=race.events[rtsAtTime(race,t)];
  const progress=t-e.start;
  if (!e.ticks || progress>=e.duration-1e-6) return e;
  // Lane snapshots are recorded at the end of an event. At intermediate
  // times the peer may still have slots left, including in a long backoff.
  const between=e.kind==='blind'||e.kind==='slot';
  const missing=between?e.ticks-Math.floor((progress+1e-6)/dcfTiming.slot):0;
  if (!missing) return e;
  const lanes=e.lanes.map((l,i)=>l.done||e.kind==='blind'&&e.blind!==i?l:{...l,left:l.left+missing});
  return {...e,lanes};
}
function rtsMap(race,e) {
  const {kind}=e;
  const ap=({collision:'碰撞',blind:'接收中',send:'接收中',rts:'收到 RTS',retry:'接收中',
    cts:'发出 CTS',ba:'发出 BA',ack:'发出 ACK',timeout:'无响应',done:'完成'})[kind]||'侦听中';
  return `<div class="rts-map">${rtsNode(race,e,0)}${rtsLink(e,0)}
    <div class="rts-device rts-ap ${kind==='collision'?'bad':''}"><strong>${icon('waves',22)}AP</strong><span>${ap}</span></div>
    ${rtsLink(e,1)}${rtsNode(race,e,1)}
    <div class="rts-visibility ${race.hidden?'blocked':''}">${race.hidden?'A × B　互相听不到':'A ↔ B　互相可听'}</div>
    </div>
    ${race.stations>2?`<div class="rts-more">${e.lanes.slice(2).map((_,i)=>rtsNode(race,e,i+2)).join('')}<small>其他终端与各方均可互听</small></div>`:''}`;
}
function rtsStage(pair) {
  const end=Math.max(...pair.map(m=>m.race.elapsed));
  const cards=pair.map(({race,app},i)=>`<section class="rts-side" data-side="${i}">
    <div class="rts-side-head">
      <button data-view="${i}" aria-pressed="${Boolean(i)===labState.contest.rts}" title="切换到这一侧的对应步骤">${i?'开启':'关闭'} RTS/CTS</button>
      <b></b>
    </div>
    <div class="rts-topology"></div>
    <div class="rts-side-foot"><span>整轮碰撞 <b>${race.collisions} 次</b></span><strong>${app.toFixed(2)} <small>Mbps</small></strong></div>
  </section>`).join('');
  const lanes=pair.map(({race})=>{
    const bars=race.events.filter(e=>e.duration).map(e=>{
      const color=['collision','timeout','blind'].includes(e.kind)?'failed':
        ['rts','cts'].includes(e.kind)?'control':['slot','difs'].includes(e.kind)?'idle':'data';
      return `<i class="${color}" title="${csmaLabels[e.kind]} · ${e.duration.toFixed(1)} μs" style="width:${100*e.duration/end}%"></i>`;
    }).join('');
    return `<div class="rts-lane"><b>${race.rts?'开启':'关闭'}</b><div>${bars}</div><span>${race.elapsed.toFixed(1)} μs</span></div>`;
  }).join('');
  return `<div class="rts-scene">
    <div class="rts-pair">${cards}</div>
    <div class="rts-clock">
      <div class="rts-time"><b>正向时间轴</b><span></span></div>
      <div class="rts-scale">${lanes}</div>
      <div class="rts-key"><span>等待</span><span>碰撞与超时</span><span>预约</span><span>数据与响应</span></div>
    </div>
  </div>`;
}
function paintRts({model,pair,index,root,timer}) {
  const {race}=model;
  const selected=race.events[index];
  const time=selected.start+selected.duration;
  const end=Math.max(...pair.map(m=>m.race.elapsed));
  root.querySelector('.rts-pair').classList.toggle('running',Boolean(timer));
  root.querySelectorAll('.rts-side').forEach((card,i)=>{
    const other=pair[i].race;
    const e=other===race?selected:rtsSnapshot(other,time);
    card.querySelector('.rts-topology').innerHTML=rtsMap(other,e);
    const status=e.protected?'NAV 保护':csmaLabels[e.kind];
    card.querySelector('.rts-side-head b').textContent=e.kind==='done'?'已结束':`第 ${e.round||1} 轮 · ${status}`;
  });
  root.querySelector('.rts-time span').textContent=`同一时刻 · ${time.toFixed(1)} μs`;
  root.querySelector('.rts-scale').style.setProperty('--position',100*time/end+'%');
  root.querySelector('.rts-detail').innerHTML=rtsTracks(race,selected);
  root.querySelectorAll('.csma-jumps button').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.jump)===index?'step':'false'));
}
function rtsCompare(model,[off,on]) {
  const {race,actual,phy,back}=model;
  const delta=on.app-off.app;
  const saved=off.race.wasted-on.race.wasted;
  const access=off.race.access-on.race.access;
  const peak=Math.max(off.app,on.app);
  const row=({race:r,app:rate})=>`<div class="rts-compare-row ${r.rts?'enabled':''}">
    <b>${r.rts?'开启':'关闭'}</b>
    <span>${r.collisions} 次 ${r.rts?'RTS':'DATA'}</span>
    <span>${r.wasted.toFixed(1)} μs</span>
    <span>${r.handshake.toFixed(1)} μs</span>
    <strong>${rate.toFixed(2)} Mbps<i style="width:${100*rate/peak}%"></i></strong>
  </div>`;
  const diff=(label,x)=>`${label}${Math.abs(x)<0.05?'不变':(x>0?'减少 ':'增加 ')+Math.abs(x).toFixed(1)+' μs'}`;
  const errors=packetIds.filter(i=>damaged(labState.loss,i)).map(letter);
  return `<details class="rts-exchange"><summary>查看${race.rts?'开启':'关闭'} RTS/CTS 时本次交换的逐帧时序 ${icon('down',16)}</summary>
      <div class="rts-detail"></div>
    </details>
    <section class="rts-compare">
    <div class="csma-head"><h3>同一批报文，打开预约划算吗？</h3>
      ${accessChoice('size','每份 MSDU',[128,512,1500].map(v=>[v,v+' B']),labState.bytes)}</div>
    <details class="lab-fold rts-costs"><summary>对照碰撞次数、预约耗时和吞吐量</summary>
    <p>${race.stations} 台 · 每台 8 份 · ${batchLabels[labState.mode]}${labState.mode?'（每组 '+labState.group+' 份）':''} · PHY ${phy.mbps.toFixed(1)} Mbps · ${back?'TCP':'UDP'}${errors.length?' · 每台另设 '+errors.join('、')+' 出错':''}</p>
    <div class="rts-compare-row rts-header"><b>RTS/CTS</b><span>碰撞次数</span><span>碰撞与超时</span><span>预约开销</span><strong>应用合计吞吐量</strong></div>
    ${row(off)}${row(on)}
    </details>
    <div class="rts-verdict"><strong>开启后，合计吞吐量${Math.abs(delta)<0.005?'基本不变':(delta>0?'提高 ':'降低 ')+Math.abs(delta).toFixed(2)+' Mbps'}。</strong>
      ${diff('碰撞与超时',saved)}，${diff('接入等待',access)}，另花 ${on.race.handshake.toFixed(1)} μs 完成 ${actual.bursts.length*race.stations+actual.rounds*race.stations} 次预约。</div>
    <p>两组使用相同的初始退避值和随机种子。竞争结果变化后，后续等待时间也会变化。${back?'TCP 反向确认单独按固定接入时间估算。':''}</p>
    <nav class="rts-related"><a class="rate-inline" href="${csmaHash(labState)}">在 CSMA/CA 看逐槽倒数 ${icon('right',15)}</a>
      <a class="rate-inline" href="${aggregationHash('throughput',labState)}">在 Throughput 查看损耗 ${icon('right',15)}</a></nav>
  </section>`;
}
function rtsNotes() {
  return lessonNotes('理解隐藏节点和预约',[
    ['为什么两台终端都做了载波侦听，仍会碰撞？','载波侦听反映的是发送端所在位置的信号。A 和 B 都能连到 AP，却可能因距离或遮挡听不到彼此。A 发数据时，B 仍认为信道空闲，退避归零便会发送。两帧在 AP 处发生重叠，可能都无法解码。'],
    ['B 没听到 RTS，为什么还会停下来？','AP 收到 RTS 后，等待一个 SIFS，再向请求方回复 CTS。B 能听到 AP，便按 CTS 的 Duration 设置 NAV。这个时间覆盖接下来的 SIFS、数据、SIFS 和 ACK 或 Block ACK。预约期间退避暂停，等预约结束且信道再次空闲满 DIFS 才恢复。'],
    ['开启后为什么还有碰撞，甚至吞吐量更低？','两台终端可能同时发 RTS，也可能在 AP 回复 CTS 前先后起发。短请求失败通常比长数据冲突浪费的时间少，但每次预约都有开销。切到「互相可听」或缩小报文，比较节约的碰撞时间能否抵消预约的代价。'],
    ['图里的时间和碰撞次数怎么算？','每轮只让 A 和 B 互为隐藏节点，其他终端均可互听。图中的横条按该次交换时长绘制，从首次起发算到确认或超时，未含接入等待。一次冲突只计一次，重叠部分不重复相加。RTS 和 CTS 各按 28 μs，SIFS 按 16 μs，成功预约共增加 88 μs。响应等待超时按 64 μs。'],
    ['这个模型简化了什么？','用一条共享时间轴演示竞争。关闭保护时直接发 DATA，开启时每次正向发送都先发 RTS。假设 AP 的 CTS 可被所有未发送的终端接收。若隐藏终端在 AP 开始响应前起发，包括短帧间隔内，统一按本次交换失败处理。冲突后从最后一帧结束统一等待超时，重试至交付。忽略捕获效应、重试上限、速率自适应、传播时延和 NAV 取整带来的亚微秒差异。']
  ],['hidden','duration','dcf']);
}
