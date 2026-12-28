// Keep comparisons local to the mounted lesson. Neither snapshots nor
// inspection controls change the link passed to another lesson.
function lessonTools(id) {
  if (isAggregation(id)||['rts','csma'].includes(id)||radioLessons[id]) return '';
  return `<div class="lesson-tools">
    <div class="studio-actions"><button data-studio="pin">${icon('compare',16)}保存对照</button>
      ${beaconTopics.has(id)?`<button data-studio="beacon">${icon('waves',15)}查看 Beacon ${icon('down',14)}</button>`:''}
    </div><div class="studio-ref" aria-live="polite" hidden></div>
  </div>`;
}
function currentReference(root) {
  const lab=root.querySelector('.lab');
  const names=Array.from(lab.querySelectorAll('.choice-row button[aria-pressed=true]'),b=>b.innerText.trim());
  const state=structuredClone(labState);
  const metrics=Array.from(lab.querySelectorAll('.readings>div'),div=>div.querySelector('dt').textContent+' '+div.querySelector('dd').textContent);
  if (Object.hasOwn(rateLessons,root.dataset.lesson)) {
    const {gen,bw,mcs,nss,gi}=state;
    return {state,label:`Wi-Fi ${gen} · ${bw} MHz · MCS ${mcs} · ${nss} 流 · GI ${gi} μs`+
      (root.dataset.lesson==='gi'?` · 回波 ${state.echo} μs`:'')+
      (root.dataset.lesson==='nss'?` · ${state.tx} 发 ${state.rx} 收 · 可分离 ${state.rank} 流`:''),
      speed:phyRate(state).mbps,result:rateText(state)};
  }
  for (const label of lab.querySelectorAll('.studio-range label')) {
    const value=label.querySelector('output').textContent;
    if (!names.includes(value)) names.push(value);
  }
  const focus=lab.querySelector('[data-outcome]');
  if (focus) metrics.push(focus.textContent);
  return {state,label:names.join(' · '),result:metrics.join(' / ')||lab.querySelector('.conclusion p')?.textContent||''};
}
function updateReference(root) {
  const box=root.querySelector('.studio-ref');
  if (!box) return;
  const base=root.reference;
  const button=root.querySelector('[data-studio=pin]');
  button.setAttribute('aria-pressed',Boolean(base));
  button.innerHTML=icon('compare',16)+(base?'清除对照':'保存对照');
  box.hidden=!base;
  if (!base) { box.innerHTML=''; return; }
  const now=currentReference(root);
  const delta=now.speed-base.speed;
  const diff=Number.isFinite(delta)?`<strong class="${delta<0?'ref-loss':''}">${delta===0?'速率不变':(delta>0?'+':'−')+Math.abs(delta).toFixed(1)+' Mbps'}</strong>`:'';
  box.innerHTML=`<div><b>对照</b><span>${base.label}</span><strong>${base.result}</strong><button data-studio="restore">恢复参数 ${icon('reset',14)}</button></div>
    <div><b>当前</b><span>${now.label}</span><strong>${now.result}</strong>${diff}</div>`;
}
function studioAction(root,button,keyboard) {
  const {studio,choice}=button.dataset;
  const id=root.dataset.lesson;
  if (button.dataset.rateGi||button.dataset.rateBw) {
    const key=button.dataset.rateGi?'gi':'bw';
    labState[key]=Number(button.dataset.rateGi||button.dataset.rateBw);
    renderStudio(root);
    syncRateLinks(id);
    if (keyboard) root.querySelector(`[data-rate-${key}][aria-pressed=true]`).focus({preventScroll:true});
    return true;
  }
  if (button.hasAttribute('data-reset')) {
    delete root.reference;
    root.differencesOnly=false;
  }
  if (!studio) {
    if (['band','auth','plan','ap','client','radar','sync','streams','limit'].includes(choice)) delete labState.explain;
    if (choice==='band') delete labState.channel;
    if (choice==='mode'||choice==='interval') {delete labState.inspectTick;delete labState.field;delete labState.selectedOctet}
    if (choice==='distance') delete labState.meters;
    if (choice==='pos') delete labState.position;
    if (choice==='qam') {delete labState.iPoint;delete labState.qPoint}
    return false;
  }
  if (studio==='beacon') {
    const box=root.querySelector('.beacon-box');
    box.tabIndex=-1;
    box.focus({preventScroll:true});
    box.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  } else if (studio==='diff') {
    root.differencesOnly=!root.differencesOnly;
    button.setAttribute('aria-pressed',root.differencesOnly);
    button.textContent=root.differencesOnly?'显示全部字段':'只看差异';
  } else if (studio==='pin') {
    root.reference=root.reference?null:currentReference(root);
    updateReference(root);
  } else if (studio==='restore') {
    labState=structuredClone(root.reference.state);
    renderStudio(root);
    if (Object.hasOwn(rateLessons,id)) syncRateLinks(id);
    if (keyboard) root.querySelector('[data-studio=restore]').focus({preventScroll:true});
  }
  return true;
}
function mountStudio(root) {
  const id=root.dataset.lesson;
  if (id==='fd'||id==='upr') mountDiscovery(root);
  if (root.querySelector('.lesson-tools')) {
    const board=root.querySelector('.drawing');
    if (!board.classList.contains('standard-board') && !Object.hasOwn(rateLessons,id)) {
      board.classList.add('standard-board');
      enrichBoard(id,board);
    }
    updateReference(root);
  }
  const box=root.querySelector('.beacon-box');
  if (!box || box.querySelector('.beacon-filter')) return;
  const rows=Array.from(box.querySelectorAll('tbody tr'));
  const equal=rows.filter(r=>new Set(Array.from(r.querySelectorAll('td'),c=>c.textContent)).size===1);
  if (!equal.length) return;
  equal.forEach(r=>r.classList.add('same-field'));
  box.querySelector('header').insertAdjacentHTML('beforeend',`<button data-studio="diff" class="beacon-filter" aria-pressed="${!!root.differencesOnly}">${root.differencesOnly?'显示全部字段':'只看差异'}</button>`);
  box.querySelector('.field-table').insertAdjacentHTML('afterend',`<div class="beacon-delta">${rows.length-equal.length} 项不同，已隐藏 ${equal.length} 项相同字段</div>`);
}
function renderStudio(root,input) {
  const id=root.dataset.lesson;
  const lab=root.querySelector('.lab');
  const view=document.createElement('template');
  view.innerHTML=labFor(id);
  const board=view.content.querySelector('.drawing');
  if (!Object.hasOwn(rateLessons,id)) {
    board.classList.add('standard-board');
    enrichBoard(id,board);
  }
  if (input) {
    // Keep the live slider mounted while updating the diagram on both sides.
    const old=lab.querySelector('.drawing');
    for (const child of Array.from(old.children)) if (!child.contains(input)) child.remove();
    const anchor=input.closest('.studio-range');
    const fresh=board.querySelector(`[data-adjust="${input.dataset.adjust}"]`).closest('.studio-range');
    anchor.querySelector('output').textContent=fresh.querySelector('output').textContent;
    const children=Array.from(board.children),index=children.indexOf(fresh);
    anchor.before(...children.slice(0,index));
    anchor.after(...children.slice(index+1));
    lab.querySelector('.lab-controls').replaceWith(view.content.querySelector('.lab-controls'));
    lab.querySelector('.conclusion').replaceWith(view.content.querySelector('.conclusion'));
  } else lab.replaceChildren(view.content);
  root.querySelector('.beacon-view').innerHTML=beaconView(id);
  mountStudio(root);
  saveLessonSettings(id);
}
document.addEventListener('input',event=>{
  const input=event.target, root=input.closest('.lesson');
  if (!root) return;
  if (input.id==='mcs-slider') return updateReference(root);
  const key=input.dataset.adjust;
  if (!key) return;
  labState[key]=input.valueAsNumber;
  if (key==='arrival') {delete labState.inspectTick;delete labState.field;delete labState.selectedOctet;delete labState.wirePart}
  if (key==='meters') labState.distance=[3,6,12].indexOf(labState.meters);
  if (key==='position') labState.pos=[0,50,100].indexOf(labState.position);
  if (key==='offset') labState.primary=pick('primary',1);
  renderStudio(root,input);
});
function studioSlider(key,title,min,max,value,display) {
  return `<div class="studio-range"><label for="tune-${key}">${title}<output>${display}</output></label>
    <input id="tune-${key}" type="range" min="${min}" max="${max}" step="1" value="${value}" data-adjust="${key}"></div>`;
}
function studioResult(label,text) {
  return `<div class="studio-focus" role="status">${icon('info',18)}<strong data-outcome>${label}</strong>${text}</div>`;
}
function selectableSteps(board,notes) {
  const steps=Array.from(board.querySelectorAll('.steps span'));
  if (!steps.length) return;
  const active=Math.min(steps.length-1,pick('explain',0));
  steps.forEach((step,i)=>step.outerHTML=`<button data-choice="explain" data-value="${i}" aria-pressed="${i===active}">${step.textContent}</button>`);
  board.querySelector('.steps').insertAdjacentHTML('afterend',studioResult(steps[active].textContent,notes[active]));
}
function chooseBlock(board,key,index) {
  board.querySelectorAll('.blocks span').forEach((el,i)=>el.outerHTML=`<button class="${el.className}" data-choice="${key}" data-value="${i}" aria-label="第 ${i+1} 格，${el.textContent}" aria-pressed="${i===index}">${el.textContent}</button>`);
}
function selectBar(board,key,index) {
  board.querySelectorAll('.meters>div').forEach((el,i)=>el.outerHTML=`<button data-choice="${key}" data-value="${i}" aria-pressed="${i===index}" class="meter-select">${el.innerHTML}</button>`);
}
function enrichBoard(id,board) {
  const append=html=>board.insertAdjacentHTML('beforeend',html);
  const prepend=html=>board.insertAdjacentHTML('afterbegin',html);
  const slider=(...args)=>append(studioSlider(...args));
  if (['psc','wide','bond','band6','bw320'].includes(id)) {
    const {legacy,total,count:n,offset,blocks,stride}=spectrumPlan(id,labState);
    const first=offset*stride;
    // Cell i is channel 1 + 4i, so every fourth cell from index 1 is a PSC (5 + 16n).
    const psc=i=>!legacy&&i%4===1;
    const cells=Array.from({length:total},(_,i)=>`<i class="${i>=first&&i<first+n?'included':''} ${i===first+pick('primary',1)?'primary':''} ${psc(i)?'psc':''}"></i>`).join('');
    const overview=legacy?'5 GHz 示例频谱中的当前频块':'6 GHz 全频段示意，共 59 个 20 MHz 信道，底边带标记的 15 个是优先扫描信道：'+pscChannels.join('、');
    prepend(`<div class="full-spectrum" aria-label="${overview}"><div class="studio-line"><b>${legacy?'5 GHz · CH 36–64':'6 GHz 全频段示意'}</b><span>${legacy?'每格 20 MHz':'每格 20 MHz · 底边标记为 PSC'}</span></div><div>${cells}</div></div>`);
    if (id==='psc') {
      const active=first+pick('primary',1),placed=pscChannels.map(ch=>pscPlace(ch));
      const missing=pscChannels.filter((_,i)=>!placed[i]);
      board.querySelector('.full-spectrum').insertAdjacentHTML('afterend',`<div class="psc-index" role="group" aria-label="优先扫描信道一览，共 15 个。点击跳到该信道">
        <div class="studio-line"><b>优先扫描信道 PSC · 15 个</b><span>编号 5 + 16 × n · 频率 5950 + 5 × 编号 MHz</span></div>
        <div class="psc-chips">${pscChannels.map((ch,i)=>{const label=`CH ${ch} · ${5950+5*ch} MHz${placed[i]?'':'，当前宽度下不在可选频块内'}`;
          return `<button type="button" data-psc="${ch}" aria-pressed="${(ch-1)/4===active}" aria-label="${label}" title="${label}" ${placed[i]?'':'disabled'}>${ch}</button>`;}).join('')}</div>
        ${missing.length?`<p class="studio-hint">当前宽度下 CH ${missing.join('、')} 不在可选频块内：频段末尾 CH 225–233 只剩 60 MHz。</p>`:''}</div>`);
    }
    if(blocks>1) slider('offset','拖动频块位置',0,blocks-1,offset,`第 ${offset+1} / ${blocks} 块`);
  } else if (id==='fd'||id==='upr') {
    const {arrival,next,ready,step,mode}=discoverySchedule(id,labState);
    const band=(start,end,extra='')=>`<span class="listen-marker ${extra}" style="left:calc(13px + (100% - 26px) * ${start/100});width:calc((100% - 26px) * ${(end-start)/100})"></span>`;
    board.querySelector('.time-strip').insertAdjacentHTML('beforeend',band(arrival,next)+(ready>next?band(next,ready,'wait-beacon'):''));
    prepend(studioSlider('arrival','手机开始监听',0,99,arrival,arrival+' TU'));
    const timing=mode?`额外帧间隔 ${step} TU（${(step*1.024).toFixed(2)} ms）。`:'仅信标用作对照。';
    append(studioResult(`${ready} TU 信息齐全`,`绿色虚线标出监听起点。${ready>next?'橙色阴影表示还要等信标。':''}${timing}信标间隔 100 TU（102.4 ms）。1 TU = 1.024 ms。`));
  } else if (id==='rnr') {
    const enabled=pick('broadcast',1),same=pick('ssid',0);
    const cues=['5 GHz 信标',enabled?'RNR 提示':'自主扫描','发现目标'];
    const step=pick('cue',0);
    const chip=v=>`<button type="button" data-choice="cue" data-value="${v}" aria-pressed="${step===v}">${cues[v]}</button>`;
    const seq=`<div class="trail-seq" role="group" aria-label="发现过程时序图：消息按顺序排列，点击标签查看对应说明">
      <div class="seq-head"><span>时刻</span><span>发送方</span><span>消息 → 终端</span></div>
      <div class="seq-row msg ${step===0?'on':''}"><span class="seq-time">0 TU</span><span class="seq-actor">${icon('router',15)}AP A · 5 GHz</span><div class="seq-flow"><b>Beacon</b><span class="seq-chips">${chip(0)}</span></div></div>
      <div class="seq-row note ${step===1?'on':''}"><span class="seq-time">—</span><span class="seq-actor">${icon('phone',15)}终端</span><div class="seq-flow"><span class="seq-chips">${chip(1)}</span><span>${enabled?`读出邻居卡片：6 GHz 主信道 CH 37 · ${same?'同名':'不同名'}`:'没有信道线索：逐个扫描 PSC 或全部信道'}</span></div></div>
      <div class="seq-row msg ${step===2?'on':''}"><span class="seq-time">100 TU</span><span class="seq-actor">${icon('router',15)}AP B · 6 GHz</span><div class="seq-flow"><b>Beacon</b><span class="seq-chips">${chip(2)}</span></div></div>
    </div>`;
    append(seq+choices('cue','查看发现过程',cues)+studioResult(cues[step],['终端先在低频段接收 Studio 的通告。',enabled?'从邻居信息定位到 6 GHz 的 CH 37，缩小搜索范围。':'没有邻居信息，需要尝试其他发现途径。','收到目标网络的帧后，仍需检查接入条件。'][step]));
  } else if (id==='ftm') {
    const meters=labState.meters??[3,6,12][pick('distance',1)];
    prepend(studioSlider('meters','移动手机，观察往返时间',1,30,meters,meters+' m'));
  } else if (id==='csa') {
    const {phase,last,mode,active,target}=csaState();
    const channel=phase===last?target:36;
    append(`<div class="switch-bands">${[36,target].map(c=>`<div class="${c===channel?'tuned':''}"><b>CH ${c}</b><span>${c!==channel?'空闲示意':active&&mode?'AP 公告 · 终端暂停':'AP 与终端收发'}</span></div>`).join('')}</div>`);
  } else if (id==='acs') {
    const {loads,selections,channels}=channelScenario(),chosen=selections[pick('policy',2)],i=pick('inspect',chosen);
    selectBar(board,'inspect',i);
    append(studioResult(`CH ${channels[i]} 空闲 ${100-loads[i]}%`,`橙色条为策略选中的信道。点选任一行，与最空闲信道相比，忙碌比例高 ${loads[i]-Math.min(...loads)} 个百分点。`));
  } else if (['band5','dual'].includes(id)) {
    const band=pick('band',id==='band5'?1:0),i=pick('channel',0);
    const ch=(band?[36,40,44,48]:[1,6,11])[i];
    chooseBlock(board,'channel',i);
    board.querySelectorAll('.blocks button').forEach((b,j)=>b.classList.toggle('on',j===i));
    const dd=board.querySelectorAll('dd');
    dd[0].textContent='CH '+ch;
    dd[1].textContent=((band?5000:2407)+ch*5)+' MHz';
    prepend('<div class="studio-line"><b>点选一个 20 MHz 主信道</b><span>信道编号 →</span></div>');
  } else if (id==='dfs') {
    const dfs=pick('plan',1)>0;
    selectableSteps(board,dfs?['检查整个频块覆盖的所有子信道。','CAC 期间先静默侦听，确认是否有雷达。',pick('radar',0)?'发现雷达，不能继续在受影响的信道上发送。':'示例中 CAC 通过，可以开始发送。',pick('radar',0)?'避开受影响的频率，按照当地规定选择可用频块。':'启用后仍需留意雷达信号。']:['核对实际占用的每一个子信道。','示例频块没有覆盖需 DFS 的子信道。','按所在地区的信道和功率要求启动。']);
  } else if (id==='bss'||id==='mbssid') {
    const n=pick('n',1)+1,multi=pick('multi',id==='mbssid'?1:0);
    const selected=Math.min(pick('network',0),n-1);
    board.querySelectorAll('.bss-cards>div').forEach((card,i)=>card.insertAdjacentHTML('beforeend',`<button data-choice="network" data-value="${i}" aria-pressed="${selected===i}">${i===selected?'正在查看':'查看通告'}</button>`));
    append(studioResult(`BSS ${selected+1}`,multi&&selected?'通过 BSS 1 发送的信标获得非发送 BSSID 配置。':multi&&n>1?`此信标还携带 ${n-1} 个非发送 BSSID 配置。`:'本 BSS 在本例中独立发送信标。'));
  } else if (id==='compat'||id==='legacy') {
    const rates=pick('legacy',1)?[1,2,5.5,11,6,12,24,54]:[6,12,24,54];
    const i=Math.min(rates.length-1,pick('speedIndex',0));
    selectBar(board,'speedIndex',i);
    append(studioResult(`${rates[i]} Mbps · ${Math.round([300,1500][pick('size',1)]*8/rates[i])} μs`,`点选速率查看载荷时间。发同样的数据，用时约为 54 Mbps 的 ${Number((54/rates[i]).toFixed(2))} 倍。`));
  } else if (id==='roam') {
    const position=labState.position??[0,50,100][pick('pos',1)];
    const [a,b]=roamSignal(position);
    prepend(studioSlider('position','从会议室移动到走廊',0,100,position,position+'%'));
    append(studioResult(`当前关联 AP ${position>55?'B':'A'}`,`接收信号相差 ${Math.abs(a-b)} dB。本例沿固定路线前进，超过 55% 位置后切换，并不代表所有终端的策略。`));
  } else if (id==='pmf') {
    selectableSteps(board,['终端需要支持管理帧保护，才能连接要求 PMF 的网络。','MFPC 表示接入点是否具备保护能力。','MFPR 表示接入点是否要求终端启用保护。','将终端能力与接入点的要求一起检查。']);
  } else if (id==='wpa2'||id==='wpa3') {
    const sae=pick('auth',id==='wpa3'?1:0)===1;
    selectableSteps(board,[...(sae?['双方交换本次认证的提交消息。','双方确认认证结果，之后再进入关联。']:['开放系统认证不代表后续数据没有加密。']),'终端发起关联，双方确认连接所需的能力。','完成密钥协商后才进入受保护的数据传输。']);
  } else if (id==='rsn') {
    const item=pick('item',0),profile=pick('profile',1);
    append(studioResult(['AKM','Pairwise','Group'][item]+' · 类型 '+(item===0?(profile?8:2):profile===2?9:4),'点击上方字段，结合下方 Beacon 表对照套件类型。'));
  } else enrichSignals(id,board);
}
function roamSignal(p) {
  const left=p<=50;
  return [Math.round(left?-42-.4*p:-62-.36*(p-50)),Math.round(left?-80+.38*p:-61+.36*(p-50))];
}
function enrichSignals(id,board) {
  const append=html=>board.insertAdjacentHTML('beforeend',html);
  const prepend=html=>board.insertAdjacentHTML('afterbegin',html);
  if (id==='mlo') {
    const links=pick('links',1),busy=pick('busy',0);
    const units=links+1-busy;
    const chunks=Array.from('ABCDEFGH',(name,i)=>{
      const line=units===2?i%2:busy?1:0;
      return `<span class="${!units?'waiting':line?'six':''}">${name}<small>${!units?'等待':line?'6 GHz':'5 GHz'}</small></span>`;
    }).join('');
    append(`<div class="link-chunks">${chunks}</div>`+studioResult(units?`${8/units} 个时段`:'等待信道','假设每条可用链路每个时段发送一份。切换忙闲，观察八份数据的分配。'));
  } else if (id==='siso'||id==='mimo') {
    const mode=pick('streams',id==='mimo'?1:0),n=mode&&pick('limit',1)?2:1;
    const other=mode===2&&n===2;
    const paths=Array.from({length:n},(_,i)=>`<div><b>流 ${i+1}</b><i></i><span>终端 ${i&&other?'B':'A'}</span></div>`).join('');
    prepend(`<div class="stream-route"><b>${icon('waves',25)} AP</b><div>${paths}</div></div>`);
    selectableSteps(board,['天线数决定可用硬件上限，单天线无法传输两条独立空间流。','切换信道可分离维度，观察实际使用的独立数据流。',other?'两个用户同时各接收一条流。':'当前所有空间流都发给同一台终端。']);
  } else if (id==='uhr') {
    const limit=pick('deadline',20);
    let missed=0;
    board.querySelectorAll('.delay-plot i').forEach(el=>{
      if (+el.textContent>limit) {el.classList.add('overdue');missed++}
    });
    board.querySelector('.delay-plot').insertAdjacentHTML('beforeend',`<span style="bottom:${limit*2+12}px"></span>`);
    append(studioSlider('deadline','设定到达时限',1,70,limit,limit+' ms')+studioResult(`${missed} / 10 超时`,'橙色表示超过时限。切换传输样本，比较相同均值下的按时到达率。'));
  } else if (id==='mru') {
    const mode=pick('ru',2),slot=pick('piece',3);
    const names=Array.from(board.querySelectorAll('.blocks span'),el=>el.textContent);
    chooseBlock(board,'piece',slot);
    const owner=names[slot];
    prepend('<div class="studio-line"><b>点选频块查看分配</b><span>低频 → 高频</span></div>');
    append(studioResult(`频块 ${slot+1} · ${owner==='—'?'空闲':'终端 '+owner}`,owner==='—'?'本次没有分配给任何用户。':mode?`终端 ${owner} 使用第 ${names.map((n,i)=>n===owner?i+1:null).filter(Boolean).join('、')} 块。`:'整段频率由同一终端使用。'));
  } else if (id==='twt') {
    const period=[1,2,4][pick('period',2)],arrival=pick('arrival',1);
    const wait=(period-arrival%period)%period;
    chooseBlock(board,'arrival',arrival);
    prepend('<div class="studio-line"><b>点选数据到达的时隙</b><span>1 → 8</span></div>');
    append(studioResult(`等待 ${wait} 格`,`数据在第 ${arrival+1} 格到达，终端${wait?'到第 '+(arrival+wait+1)+' 格唤醒':'已醒，可以接收'}。`));
  } else if (id==='mapc') {
    const sync=pick('sync',0);
    board.querySelector('.meters').outerHTML=`<div class="ap-slots"><i></i><span>时隙 1</span><span>时隙 2</span>
      ${['A','B'].map((name,i)=>`<b>AP ${name}</b>${[0,1].map(j=>j===i*sync?`<strong class="${sync?'':'overlap'}">发送</strong>`:'<i>空闲</i>').join('')}`).join('')}</div>`;
    selectableSteps(board,[sync?'AP A 独占第一个时隙。':'两个接入点同时发送，边缘终端可能受到干扰。',sync?'AP B 在第二个时隙发送。':'没有接入点在此时隙发送。']);
  } else if (id==='dsss') {
    const i=pick('chip',0),s=Array.from(board.querySelectorAll('.blocks span'),e=>e.textContent);
    const pts=s.map((sign,i)=>`H${i*40}V${sign==='+'?13:65}H${(i+1)*40}`).join('');
    chooseBlock(board,'chip',i);
    prepend(`<svg class="chip-scope" role="img" aria-label="十一段码片的极性变化" viewBox="0 0 440 78" preserveAspectRatio="none">
      <rect x="${i*40}" width="40" height="78" fill="#ffead9"/><path d="M0 39 H440" stroke="#babeb6" stroke-dasharray="3 4"/>
      <path d="M0 39${pts}" stroke="#176e62" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/></svg>`);
    append(studioResult(`码片 ${i+1} · ${s[i]}1`,'点选码片可定位波形。切换比特后，所有码片的极性一起翻转。'));
  } else if (id==='cck') {
    const count=pick('fast',1)?8:4, index=pick('bitIndex',2);
    chooseBlock(board,'bitIndex',index);
    append(studioResult(`b${index} · ${index<count?'使用':'未使用'}`,`当前每个符号传 ${count} bit，${count} × 1.375 = ${count*1.375} Mbps。点选格子查看该信息位是否使用。`));
  } else if (id.startsWith('qam')) {
    const q=board.querySelector('.qam');
    const n=Number(q.style.getPropertyValue('--n'));
    q.tabIndex=0;
    q.setAttribute('role','group');
    q.setAttribute('aria-label','星座图，点击或用方向键移动取样点');
    q.dataset.order=n;
    q.innerHTML='<i></i><b></b><span></span>';
    board.querySelector('.demo-view').insertAdjacentHTML('beforeend',`<section class="iq-stats"><b>${n*n}-QAM</b>
      <p>每个轴各有 ${n} 个电平</p><strong data-outcome></strong><p class="iq-coords"></p>
      <small>点击星座图或用方向键选择信号点。I、Q 使用相对电平，坐标原点在图中央。</small></section>`);
    moveQam(q,labState.iPoint??Math.floor(n*.7),labState.qPoint??Math.floor(n*.75));
  }
}
function moveQam(q,x,y) {
  const n=Number(q.dataset.order),clamp=a=>Math.max(0,Math.min(n-1,a));
  const i=labState.iPoint=clamp(x),k=labState.qPoint=clamp(y);
  q.style.setProperty('--px',100*(i+.5)/n+'%');
  q.style.setProperty('--py',100*(n-k-.5)/n+'%');
  const stats=q.parentElement.querySelector('.iq-stats');
  stats.querySelector('strong').textContent=`I = ${2*i-n+1}　Q = ${2*k-n+1}`;
  stats.querySelector('.iq-coords').textContent=`第 ${i+1} 列 · 自下向上第 ${k+1} 行`;
}
document.addEventListener('click',e=>{
  const q=e.target.closest('.qam[data-order]');
  if (!q) return;
  const r=q.getBoundingClientRect(),n=Number(q.dataset.order);
  moveQam(q,Math.floor((e.clientX-r.left)*n/r.width),Math.floor((r.bottom-e.clientY)*n/r.height));
  updateReference(q.closest('.lesson'));
});
document.addEventListener('keydown',e=>{
  const q=e.target.closest('.qam[data-order]');
  if (!q||!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  moveQam(q,labState.iPoint+(e.key==='ArrowRight')-(e.key==='ArrowLeft'),labState.qPoint+(e.key==='ArrowUp')-(e.key==='ArrowDown'));
  updateReference(q.closest('.lesson'));
});
