// The five protocol walkthroughs share navigation, but never overwrite a lab's URL or controls.
const trailIndex={
  wpa2:['从 PSK 到数据帧',accessTrail,0],wpa3:['SAE 与安全能力',accessTrail,1],
  rsn:['企业认证与四次握手',accessTrail,2],pmf:['管理帧如何受保护',accessTrail,4],
  amsdu:['子帧与重传范围',aggregateTrail,0],ampdu:['分隔符与错误恢复',aggregateTrail,1],
  blockack:['窗口与多 TID 确认',ackTrail,0],
  ofdma:['上行触发与确认',scheduleTrail,0],mu:['探测反馈与用户分流',scheduleTrail,3],
  mlo:['从建链到链路切换',multiLinkTrail,0],
  bss:['双方能力如何取交集',associationTrail,0],roam:['从邻居建议到 FT',handoffTrail,0]
};
const trailKeywords={
  wpa2:'PSK M1 M2 M3 M4',wpa3:'RSNXE Hash-to-Element H2E SAE Commit Confirm',
  rsn:'EAPOL-Key Replay Counter Key Information OWE',pmf:'MMIE BIP 管理帧保护 解除认证',
  amsdu:'子帧填充 两层聚合',ampdu:'MPDU Delimiter CRC-8 分隔符 重传范围',
  blockack:'Multi-TID BA 256 位图 多 TID',ofdma:'Multi-STA BA Multi-STA Block Ack HE SIG-B 多站确认',
  mu:'HE MIMO Control 压缩反馈 量化角度',mlo:'Per-STA Profile TID-to-Link Mapping EML Operating Mode',
  bss:'VHT MCS Map 基本速率',roam:'FTIE MDIE Over-the-DS Over-the-Air 移动域'
};
function trailStep(label,role,value,note,frame=null,key='',warn=false) {
  return {label,role,value,note,frame,key,warn};
}
function trailModel(id,state={}) {
  const [heading,build,initial]=trailIndex[id];
  const mode=state.mode??initial;
  const result=build(mode,state.condition);
  const title=mode===initial?heading:result.modes[mode]+' · 收发过程';
  const index=state.index??result.start??0;
  return {...result,mode,title,index,active:result.steps[index]};
}
function trailChoices(name,items,picked) {
  return `<div class="wire-flags" role="group" aria-label="${name==='mode'?'过程选择':'对照条件'}">${items.map((label,i)=>`<button data-trail-${name}="${i}" aria-pressed="${i===picked}">${label}</button>`).join('')}</div>`;
}
function trailView(id,state) {
  const t=trailModel(id,state),{active:a,index,steps,mode}=t;
  const frame=a.frame,show=state.inspect&&frame;
  const field=frame?.fields.find(f=>f.key===a.key);
  return `<header><h3>${t.title}</h3><button class="trail-reset" data-trail-reset>${icon('reset',15)} 重置过程</button></header>
    <p class="wire-note">独立合成示例 · ${t.scope}</p>
    <div class="trail-options">${trailChoices('mode',t.modes,mode)}${trailChoices('condition',t.conditions,t.condition)}</div>
    <div class="trail-canvas">
      ${t.figure}
      <div class="trail-route" role="group" aria-label="按先后选择步骤">${steps.map((s,i)=>`<button data-trail-step="${i}" aria-pressed="${index===i}" class="${s.warn?'interrupted':''}"><span>${String(i+1).padStart(2,'0')}${s.warn?' !':''}</span>${s.label}</button>`).join('')}</div>
      <div class="trail-detail" role="status">
        <div class="trail-stamp"><b>${a.role}</b><span>${a.value}</span></div>
        <p>${a.note}</p>
        ${field?`<div class="trail-focus">${field.name}<code>${hexBytes(field.octets.slice(0,12))}${field.octets.length>12?' …':''}</code></div>`:''}
      </div>
      <div class="trail-nav"><button aria-label="上一步" data-trail-move="-1" ${index===0?'disabled':''}>${icon('left',16)}</button>
        <span>${index+1} / ${steps.length}</span>
        <button aria-label="下一步" data-trail-move="1" ${index===steps.length-1?'disabled':''}>${icon('right',16)}</button>
        ${frame?`<button data-trail-inspect aria-expanded="${!!show}">${show?'收起字节':'查看字节'} · ${frame.bytes.length} B ${icon('down',14)}</button>`:'<small>此步无报文字节</small>'}
      </div>
    </div>
    ${show?`<div class="trail-reader">${wireInspector(frame,state.field||a.key,state.selectedOctet??a.byte)}</div>`:''}
    ${t.costs?trailCosts(t):''}
    <div class="case-takeaway">${t.result}</div>
    <p class="wire-note">${t.limit}</p>${caseSources(t.refs)}`;
}
function handleTrail(root,el,keyboard) {
  const host=root.querySelector('.protocol-trail'),d=el.dataset,id=root.dataset.lesson;
  if ('jumpTrail' in d) {
    host.focus({preventScroll:true});
    host.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    return;
  }
  const old=el.getBoundingClientRect().top,table=host.querySelector('.wire-table')?.open;
  const scroll=host.querySelector('.wire-hex')?.scrollTop||0;
  const s=root.trail??={};
  let target;
  if (d.field||el.matches('[data-wire-select]')) {
    target=wireSelection(el,s);
    const active=trailModel(id,s).active;
    if(d.byte===undefined&&s.field===active.key)s.selectedOctet=active.byte;
  }
  else if ('trailInspect' in d) {
    s.inspect=!s.inspect;
    target='[data-trail-inspect]';
  } else {
    delete s.field;delete s.selectedOctet;
    if('trailReset' in d) {
      root.trail={};
      target='[data-trail-reset]';
    } else if('trailMode' in d||'trailCondition' in d) {
      const mode='trailMode' in d;
      if(mode){
        const prior=trailModel(id,s);
        s.mode=Number(d.trailMode);
        delete s.condition;
        const next=trailModel(id,{mode:s.mode});
        const same=next.conditions.indexOf(prior.conditions[prior.condition]);
        if(same!==-1)s.condition=same;
      }
      else s.condition=Number(d.trailCondition);
      delete s.index;
      target=mode?'[data-trail-mode][aria-pressed=true]':'[data-trail-condition][aria-pressed=true]';
    } else if('trailStep' in d||'trailMove' in d) {
      s.index='trailStep' in d?Number(d.trailStep):trailModel(id,s).index+Number(d.trailMove);
      target='trailMove' in d?`[data-trail-move="${d.trailMove}"]:enabled`:'[data-trail-step][aria-pressed=true]';
    } else return;
  }
  host.innerHTML=trailView(id,root.trail);
  if(table&&host.querySelector('.wire-table'))host.querySelector('.wire-table').open=true;
  const box=host.querySelector('.wire-hex'),selected=box?.querySelector('[aria-current=true]');
  if(selected)box.scrollTop=d.byte!==undefined?scroll:selected.getBoundingClientRect().top-box.getBoundingClientRect().top+(selected.offsetHeight-box.clientHeight)/2;
  if(!host.querySelector(target))target='[data-trail-step][aria-pressed=true]';
  positionReader(host,target,old,keyboard);
}
function trailCosts({costs,modes,mode}) {
  const max=Math.max(...costs.map(x=>x?x[0]+x[1]:0));
  return `<div class="trail-cost"><div>交付同一批 12 B 载荷 <span>首发</span><span>补发</span></div>
    ${costs.map((x,i)=>`<div class="trail-cost-row ${i===mode?'picked':''}"><b>${modes[i]}</b>${x?
      `<div aria-hidden="true"><i style="width:${100*x[0]/max}%"></i><i style="width:${100*x[1]/max}%"></i></div><span>${x[0]} + ${x[1]} B</span>`:
      '<span>无分隔符，不适用</span>'}</div>`).join('')}</div>`;
}
function trailStrips(rows) {
  return `<div class="trail-strips">${rows.map(([label,parts])=>`<div><b>${label}</b><div>${parts.map(([text,weight=1,tone=''])=>`<span style="flex-grow:${weight}" class="${tone}">${text}</span>`).join('')}</div></div>`).join('')}</div>`;
}
function trailReadings(items) {
  return `<dl class="trail-readings">${items.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}
// Copy selected field groups without the previous FCS, always recomputing the offsets.
function trailCopy(packet,test=()=>true) {
  const out=wireFrame();
  for(const f of packet.fields) if(f.key!=='fcs'&&test(f))out.add(f.group,f.key,f.name,f.octets,f.note,f.format,f.bitBase);
  return out;
}
