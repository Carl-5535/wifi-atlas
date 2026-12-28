// Compare the same eight MSDUs under identical first-pass damage.
// Fixed teaching assumptions, in microseconds. The model uses one successful
// retry per failed burst and never counts duplicate bytes as delivered data.
const aggregationPages={
  amsdu:'共用校验',ampdu:'分帧校验',blockack:'按位确认',throughput:'吞吐量损耗'
};
const isAggregation=id=>Object.hasOwn(aggregationPages,id);
const trafficDefault={bytes:512,group:8,loss:4,ssn:100,speed:0};
const trafficLinks=[
  {gen:6,bw:20,mcs:5,nss:1,gi:0.8},
  {gen:6,bw:80,mcs:5,nss:1,gi:0.8},
  {gen:6,bw:80,mcs:11,nss:2,gi:0.8}
];
const exchangeCost={access:100,preamble:44,ack:44,ba:48,timeout:64};
const packetIds=[0,1,2,3,4,5,6,7];
const letter=i=>'ABCDEFGH'[i];
const damaged=(loss,i)=>Boolean(loss & (1<<i));
const seqNo=(ssn,i)=>(ssn+i)%4096;
const pad4=bytes=>(4-bytes%4)%4;
const maskText=n=>'0x'+n.toString(16).padStart(2,'0').toUpperCase();

const trafficLink=state=>state.custom || trafficLinks[state.speed];
const linkKey=({gen,bw,mcs,nss,gi})=>[gen,bw,mcs,nss,gi].join('-');
function maxGroup(state) {
  if (state.bytes!==1500) return 8;
  // Keep a 1500 B batch short on the lowest single-stream rate.
  return phyRate(trafficLink(state)).mbps<10?2:4;
}
function useTrafficLink(state,link) {
  const index=trafficLinks.findIndex(preset=>linkKey(preset)===linkKey(link));
  state.speed=index<0?trafficLinks.length:index;
  if (index<0) state.custom=readRate(linkKey(link));
  else delete state.custom;
  state.group=Math.min(state.group,maxGroup(state));
}
function aggregationState(key,id) {
  // Legacy bookmarks use the five numeric fields only. Optional fields carry
  // the sending mode, protocol and a custom PHY combination from the calculator.
  const [batch,competition]=(key||'').split('!');
  const [base,mode,tcp,custom]=batch.replace(/_pct$/,'').split('_');
  const values=base.split('-').map(Number);
  const state={...trafficDefault};
  if (values.length===5) {
    const [bytes,group,loss,ssn,speed]=values;
    const link=custom && speed===trafficLinks.length && readRate(custom);
    if (values.every(Number.isInteger) && [128,512,1500].includes(bytes) &&
      [2,4,8].includes(group) && !(bytes===1500 && group===8) &&
      loss>=0 && loss<=255 && [100,4092].includes(ssn) &&
      (trafficLinks[speed] || (link && linkKey(link)===custom))) {
      Object.assign(state,{bytes,group,loss,ssn,speed});
      if (link) useTrafficLink(state,link);
      if (tcp==='1') state.tcp=1;
      if (batch.endsWith('_pct')) state.percent=1;
      const match=/^([2-5])-(\d{1,9})(?:-([hv])([01]))?$/.exec(competition);
      if (match) {
        state.contest={stations:Number(match[1]),seed:Number(match[2])};
        if (match[3]) Object.assign(state.contest,{hidden:match[3]==='h',rts:match[4]==='1'});
      }
    }
  }
  if (id==='throughput') {
    state.mode=mode==='0'||mode==='1'?Number(mode):2;
    state.tcp??=0;
    state.percent??=0;
  }
  return state;
}
function batchKey({bytes,group,loss,ssn,speed,custom,mode=2,tcp=0,percent=0,contest}) {
  let params=[bytes,group,loss,ssn,speed].join('-');
  if (mode!==2 || tcp || custom) params+='_'+mode+'_'+tcp;
  if (custom) params+='_'+linkKey(custom);
  if (percent) params+='_pct';
  if (contest) params+='!'+contest.stations+'-'+contest.seed;
  if (contest?.hidden!==undefined) params+='-'+(contest.hidden?'h':'v')+Number(contest.rts);
  return params;
}
function aggregationHash(id,state) {
  const key=batchKey(id==='throughput'?state:{...state,mode:2});
  return '#features/'+id+(key===batchKey(trafficDefault)?'':'/'+key);
}
function batchContext(id,state) {
  return {...state,mode:id==='amsdu'?1:id==='throughput'?state.mode:2};
}
function batchPhyHash(state) {
  return '#features/phy/'+linkKey(trafficLink(state))+'/'+batchKey(state);
}
function syncPhyTrafficLinks(link) {
  const origin=location.hash.split('/')[3];
  const batch=aggregationState(origin,'throughput');
  useTrafficLink(batch,link);
  for (const a of app.querySelectorAll('.chapter-items a,.lesson-nav a,.rate-related a,.phy-to-throughput')) {
    const target=a.hash.split('/')[1];
    if (isAggregation(target)) a.setAttribute('href',aggregationHash(target,batch));
  }
  return origin?batchPhyHash(batch):rateHash('phy',link);
}

// Count pre-EOF bytes. A HE single MPDU also has a four-byte delimiter.
// Subframe padding is only inserted between adjacent subframes.
function burstBytes(mode,count,bytes) {
  const mac=26+4, delimiter=4;
  if (mode==='amsdu') {
    const subframe=14+bytes;
    return delimiter+mac+count*subframe+(count-1)*pad4(subframe);
  }
  const mpdu=delimiter+mac+bytes;
  return count*mpdu+(count-1)*pad4(mpdu);
}
function simulateBatch(mode,params,replayWhole=false,count=packetIds.length) {
  const {bytes,loss,ssn}=params;
  const width=mode==='single'?1:Math.min(count,params.group);
  const link=phyRate(trafficLink(params));
  const c=exchangeCost;
  const bursts=[],retries=[];
  const measure=(count,silent)=>{
    const length=burstBytes(mode,count,bytes);
    const symbols=Math.ceil((16+8*length)/link.data);
    const answer=silent?'timeout':mode==='ampdu' && count>1?'ba':'ack';
    const dataTime=symbols*link.symbol;
    return {length,symbols,answer,dataTime,time:c.access+c.preamble+dataTime+c[answer]};
  };
  for (let start=0;start<count;start+=width) {
    const ids=packetIds.slice(start,start+width);
    const bad=ids.filter(i=>damaged(loss,i));
    const missing=mode==='amsdu' && bad.length?ids:bad;
    const silent=missing.length===width;
    const retry=missing.length && replayWhole?ids:missing;
    const bitmap=silent || mode!=='ampdu'?null:ids.reduce((mask,i,bit)=>mask+(damaged(loss,i)?0:2**bit),0);
    const first=measure(width,silent);
    const repeat=retry.length?measure(retry.length,false):null;
    const seq=seqNo(ssn,mode==='amsdu'?bursts.length:start);
    bursts.push({seq,ids,missing,retry,bitmap,first,repeat});
    retries.push(...retry);
  }
  const firstTime=bursts.reduce((sum,b)=>sum+b.first.time,0);
  const retryTime=bursts.reduce((sum,b)=>sum+(b.repeat?.time||0),0);
  const rounds=bursts.filter(b=>b.repeat).length;
  const time=firstTime+retryTime;
  const payload=count*bytes;
  return {mode,bursts,retries,firstTime,retryTime,time,payload,rounds,
    goodput:payload*8/time,resent:retries.length*bytes};
}
function compareBatch(state) {
  return ['single','amsdu','ampdu'].map(mode=>({
    ...simulateBatch(mode,state),clean:simulateBatch(mode,{...state,loss:0})
  }));
}

function aggregationLinks(id) {
  if (!isAggregation(id)) return '';
  return `<nav class="radio-nav agg-nav" aria-label="报文聚合与重传">
    ${Object.entries(aggregationPages).map(([key,label])=>`<a href="#features/${key}" ${key===id?'aria-current="page"':''}><b>${features[key][0]}</b><span>${label}</span></a>`).join('')}
  </nav>`;
}
function syncAggregationLinks(id) {
  const context=batchContext(id,labState);
  for (const a of app.querySelectorAll('.agg-nav a,.lesson-nav a,.chapter-items a')) {
    const target=a.hash.split('/')[1];
    if (isAggregation(target)) a.setAttribute('href',aggregationHash(target,context));
    if (target==='phy') a.setAttribute('href',batchPhyHash(context));
  }
  const hash=aggregationHash(id,labState);
  if (location.hash!==hash) history.replaceState(history.state,'',hash);
}
function changeAggregation(root,button,keyboard) {
  const id=root.dataset.lesson,{choice,value,packet}=button.dataset;
  if (button.dataset.tx!==undefined) {
    selectTransmission(root,id,Number(button.dataset.tx),keyboard);
    return;
  }
  if (button.hasAttribute('data-reset')) labState=aggregationState(null,id);
  else if (packet!==undefined) labState.loss^=1<<Number(packet);
  else if (choice==='accessModel') {
    if (value==='1') labState.contest??=labState.savedContest||{stations:3,seed:1};
    else if (labState.contest) {
      labState.savedContest=labState.contest;
      delete labState.contest;
    }
    if (labState.contest) delete labState.savedContest;
  } else if (choice) {
    labState[choice]=Number(value);
    if (choice==='speed' && labState.speed<trafficLinks.length) delete labState.custom;
    labState.group=Math.min(labState.group,maxGroup(labState));
  } else return;
  const lab=root.querySelector('.lab');
  if (id==='throughput') {
    updateThroughput(lab,button,keyboard);
    syncAggregationLinks(id);
    return;
  }
  const opened=Array.from(lab.querySelectorAll('details[open]'),el=>el.className);
  const oldWidths=Array.from(lab.querySelectorAll('.agg-track b'),el=>el.style.width);
  const oldTop=button.getBoundingClientRect().top;
  if (button.hasAttribute('data-reset')) delete root.inspectedTx;
  if (packet!==undefined) root.inspectedTx={packet:Number(packet),repeat:false};
  lab.innerHTML=aggregationLab(id,root.inspectedTx);
  for(const fold of lab.querySelectorAll('details'))fold.open=opened.includes(fold.className);
  syncAggregationLinks(id);
  const selector=packet!==undefined?`[data-packet="${packet}"]`:choice?`[data-choice="${choice}"][data-value="${value}"]`:'[data-reset]';
  const control=lab.querySelector(selector);
  if (keyboard) control?.focus({preventScroll:true});
  // A changed explanation can reflow above the comparison on a narrow screen.
  if (choice==='loss' && (oldTop<0||control.getBoundingClientRect().top+control.offsetHeight>innerHeight)) control.scrollIntoView({block:'center'});
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lab.querySelectorAll('.agg-track b').forEach((bar,i)=>{
      bar.animate([{width:oldWidths[i]},{width:bar.style.width}],{duration:230,easing:'ease-out'});
    });
  }
}

function aggregationControls(id) {
  const {bytes,custom}=labState, single=id==='throughput' && labState.mode===0;
  const max=maxGroup(labState);
  return `<div class="lab-controls agg-controls">
    ${rateOptions('bytes','每份 MSDU',[128,512,1500],v=>v+' B')}
    ${single?'<div class="choice-row"><b>每次发送</b><span class="tp-single">1 份 · 无聚合</span></div>':rateOptions('group','每次聚合报文数',[2,4,8],String,v=>v>max)}
    ${rateOptions('speed','PHY 速率 · Mbps',custom?[0,1,2,3]:[0,1,2],v=>(v===3?'自选 ':'')+rateNumber(phyRate(trafficLinks[v]||custom).mbps))}
    ${id==='blockack'?rateOptions('ssn','首组起始序列号',[100,4092]):''}
    ${bytes!==1500||single?'':max===2?'<p>当前 PHY 速率低于 10 Mbps，本例将每组 1500 B 报文限制为 2 份，以缩短单次传输。</p>':'<p>本例将 A-MSDU 长度上限设为 7935 B。每份 1500 B 时，两种聚合都最多选 4 份，保持分组一致。</p>'}
  </div>`;
}
function packetTile(id,burst,i,bit,selected) {
  const error=damaged(labState.loss,i);
  const ba=id==='blockack', inner=id==='amsdu';
  const seq=seqNo(burst.seq,inner?0:bit);
  const pending=burst.missing.includes(i);
  const state=error?'bad':pending?'shared':'ok';
  const mark=ba?(burst.bitmap===null?'—':error?'0':'1'):error?'×':pending?'↻':'✓';
  const result=error?'出错':pending?'随整帧重传':'已确认';
  return `<button type="button" data-packet="${i}" class="agg-tile ${state}${selected?' traced':''}" aria-pressed="${error}"
    aria-label="报文 ${letter(i)}，序列号 ${seq}，${result}${ba&&burst.bitmap!==null?'，位 '+bit+' 为 '+mark:''}，点击切换首发错误">
    <strong>${letter(i)}</strong>${inner?'':`<small>${seq}</small>`}
    <span>${ba?`<small>b${bit}</small>`:inner?'':'<small>FCS</small>'}<b>${mark}</b></span>
  </button>`;
}
function burstMap(id,current,event) {
  const {group}=labState;
  const ba=id==='blockack', inner=id==='amsdu';
  const caption=inner?'同一框内共用一个 MAC 头和一个 FCS':ba?'每列对应一个序列号和一个确认位':'每个报文独立编号、独立校验';
  const boxes=current.bursts.map((b,i)=>{
    const ok=b.missing.length===0;
    const head=inner?'SN '+b.seq:ba?'SSN '+b.seq:'PPDU '+(i+1);
    const answer=b.bitmap===null?'超时':ba?maskText(b.bitmap):'BA · '+(group-b.missing.length)+'/'+group;
    return `<div class="agg-burst${event?.group===i?' tracing':''}" data-burst="${i}">
      <div class="agg-boundary"><b>${head}</b><span class="${ok?'':'warn'}">${inner?(ok?'FCS ✓':'FCS ×'):answer}</span></div>
      <div class="agg-tiles">${b.ids.map((n,j)=>packetTile(id,b,n,j,event?.ids.includes(n))).join('')}</div>
    </div>`;
  }).join('');
  const note=inner?'× 标记出错位置，↻ 表示同一帧内被连带重传的报文。':
    ba?'从左到右按 b0、b1… 排列。1 已确认，0 未确认，— 表示没有收到 BA。':'下方数字是序列号。✓ 表示该帧通过校验，× 表示该帧需要重传。';
  return `<div class="agg-map ${id}" data-width="${group}">
    <div class="scope-line"><span>点选报文模拟首发出错 · 可多选</span><span>${caption}</span></div>
    <div class="agg-bursts">${boxes}</div>
    <p>${note}</p>
    <div class="agg-queue"><b>补发队列</b>
      <div>${packetIds.map(i=>current.retries.includes(i)?
        `<span class="${damaged(labState.loss,i)?'bad':'shared'}">${letter(i)}</span>`:'<span>·</span>').join('')}</div>
      <strong>${current.resent} B</strong>
    </div>
  </div>`;
}
function batchSummary(id,current,results) {
  const {loss,group}=labState;
  const corrupt=packetIds.filter(i=>damaged(loss,i)).length;
  const extra=current.time-current.clean.time;
  const penalty=(1-current.goodput/current.clean.goodput)*100;
  const inner=id==='amsdu';
  let reason;
  if (!corrupt) {
    reason=`8 个报文全部首发成功。每 ${group} 份聚合为一组，首发只需 ${8/group} 次信道接入，逐包发送要 8 次。`;
  } else if (inner) {
    reason=`${corrupt} 份报文出错，${current.rounds} 个外层 MPDU 校验失败。${current.retries.length>corrupt?
      `因此另外 ${current.retries.length-corrupt} 份本来完好的报文也要随帧重传。`:'每个受影响的 MPDU 都要完整重传。'}`;
  } else {
    const silent=current.bursts.filter(b=>b.bitmap===null).length;
    reason=silent?`有 ${silent} 组没有任何 MPDU 通过校验，模型按等待超时后整组重传处理。`:
      `接收端保留 ${8-corrupt} 个通过校验的 MPDU，发送端只补发 ${corrupt} 个未确认的 MPDU。`;
    const saved=results[1].resent-current.resent;
    if (saved) reason+=`相同出错位置下，比 A-MSDU 少重传 ${saved} B 有效数据。`;
  }
  return `<div class="agg-summary" role="status">
    <div><span>模拟有效吞吐量</span><strong>${current.goodput.toFixed(1)} <small>Mbps</small></strong></div>
    <div><span>无丢包时</span><strong>${current.clean.goodput.toFixed(1)} <small>Mbps</small></strong></div>
    <div><span>吞吐量下降</span><strong>${penalty.toFixed(1)}%</strong></div>
    <div><span>丢包额外耗时</span><strong>${extra.toFixed(1)} <small>μs</small></strong></div>
  </div>
  <div class="conclusion"><span>${icon('eye',19)}</span><p>${reason}</p></div>`;
}
function throughputComparison(id,results) {
  const best=Math.max(...results.map(r=>r.clean.goodput));
  const worst=Math.max(...results.map(r=>r.time));
  const current=id==='amsdu'?'amsdu':'ampdu';
  const names={single:'逐包发送',amsdu:'A-MSDU',ampdu:'A-MPDU + BA'};
  const chart=results.map(r=>{
    const width=n=>(n/best*100).toFixed(3)+'%';
    return `<div class="agg-row ${r.mode===current?'active':''}">
      <strong>${names[r.mode]}</strong>
      <div class="agg-track"><i style="width:${width(r.clean.goodput)}"></i><b style="width:${width(r.goodput)}"></b></div>
      <output>${r.goodput.toFixed(1)}</output>
      <span>${r.clean.goodput.toFixed(1)}</span>
    </div>`;
  }).join('');
  const timeChart=results.map(r=>`<div class="agg-row ${r.mode===current?'active':''}">
    <strong>${names[r.mode]}</strong>
    <div class="agg-time">
      ${r.bursts.map(b=>[b.first,b.repeat].filter(Boolean).map((tx,i)=>`<i class="${i?'again':''}" style="width:${100*tx.time/worst}%"></i>`).join('')).join('')}
    </div>
    <output>${r.time.toFixed(1)}</output><span>${r.resent} B</span></div>`).join('');
  const [single,msdu,mpdu]=results;
  const chosen=id==='amsdu'?msdu:mpdu;
  const benefit=chosen.goodput/single.goodput;
  const replay=simulateBatch('ampdu',labState,true);
  const saved=replay.time-mpdu.time;
  const {loss,group}=labState;
  let placement='';
  if (loss===12 || loss===68) {
    placement=group===8?'每组 8 份时，C、D 和 C、G 都落在同一组。改成每组 4 份，就能看出两种出错位置的差别。':
      loss===12?'C 和 D 在同一组，一次补发就能完成。':'C 和 G 分属两组，需要分别补发，额外占用两次发送机会。';
  }
  const comment=id==='blockack'?
    `假设每次都把出错的 A-MPDU 整组再发，估算吞吐量为 ${replay.goodput.toFixed(1)} Mbps。${saved>0?`用位图选择补发内容，本批节省 ${saved.toFixed(1)} μs。`:replay.resent>mpdu.resent?'虽然选择性重传减少了字节数，两种方式向上取整后用的符号数相同，因此没有省下时间。':'当前没有可跳过的重传数据，两种方式耗时相同。'}`:
    `这批数据用 ${names[chosen.mode]} 发完，吞吐量是逐包发送的 ${benefit.toFixed(2)} 倍。${placement?'':loss?'把出错位置切到「无丢包」，可以单独观察聚合节省的开销。':'点选 C 让它出错，再比较两种聚合的重传字节数。'}`;
  return `<section class="agg-compare">
    <div class="agg-scenarios"><h3>同一批数据，三种发法</h3>
      <a class="rate-inline" href="${aggregationHash('throughput',batchContext(id,labState))}">查看应用层损耗 ${icon('right',14)}</a></div>
    <div class="agg-row agg-head"><b>有效吞吐量</b><span>Mbps · 浅色为无丢包时</span><b>当前</b><b>无丢包</b></div>
    ${chart}
    <div class="agg-row agg-head"><b>总耗时</b><span>μs · 橙色为补发</span><b>耗时</b><b>重传载荷</b></div>
    ${timeChart}
    <p>每段代表一次发送，含接入、前导码和确认或超时等待。${placement}${comment}</p>
  </section>`;
}
function aggregationDetail(id,current,groupIndex=0) {
  const {group,bytes}=labState;
  const burst=current.bursts[groupIndex];
  const frame=(label,fields)=>`<div class="agg-fields">
    <b>${label}</b><div>${fields.map(([name,size])=>`<span>${name}<strong>${size}</strong></span>`).join('')}</div>
  </div>`;
  let title,diagram,note;
  if (id==='amsdu') {
    const size=14+bytes,pad=pad4(size);
    title=`拆开第 ${groupIndex+1} 组，校验覆盖到哪里？`;
    diagram=frame('外层 MPDU',[['MAC 头','26 B'],['A-MSDU',group+' 个子帧'],['FCS','4 B']])+
      frame('首个子帧',[['目的地址','6 B'],['源地址','6 B'],['长度','2 B'],['MSDU',bytes+' B'],['对齐',pad+' B']]);
    note=`每个子帧头占 14 B。相邻子帧按 4 B 对齐，末尾无需再填充。本组帧体长 ${group} × ${size} + ${group-1} × ${pad} = ${burst.first.length-34} B。外层 FCS 一次校验整个 MAC 头和帧体，接收端无法只确认其中一份。`;
  } else if (id==='ampdu') {
    title='接收端怎样分开每个 MPDU？';
    const size=bytes+30, pad=pad4(size);
    diagram=frame('首个子帧',[['分隔符','4 B'],['MPDU',size+' B'],['对齐',pad+' B']])+
      frame('其中的 MPDU',[['MAC 头','26 B'],['MSDU',bytes+' B'],['FCS','4 B']]);
    note=`分隔符给出后面 MPDU 的长度。相邻子帧按 4 B 对齐，本组共 ${group} × ${size+4} + ${group-1} × ${pad} = ${burst.first.length} B。每个 MPDU 单独校验，共享的是一次发送机会和一个物理层前导码。`;
  } else {
    title=`从第 ${groupIndex+1} 组的首发位图读出补发序列号`;
    const value=burst.bitmap;
    const bits=Array.from({length:8},(_,i)=>i<group&&value!==null?String((value>>i)&1):'—');
    diagram=`<div class="agg-byte">
      ${bits.map((v,i)=>`<div class="${v==='0'?'bad':v==='1'?'ok':''}"><small>b${i}</small><b>${v}</b><span>${i<group?seqNo(burst.seq,i):'·'}</span></div>`).join('')}
    </div>`;
    const index=burst.missing.length?burst.ids.indexOf(burst.missing[0]):0;
    note=value===null?'本组全部出错，没有收到包含位图的块确认帧。本例等待超时，补发该组所有 MPDU。':
      `示例使用 64 位压缩位图，只放大首字节。假设未发送的高位为 0，按 b7 到 b0 写成二进制为 ${value.toString(2).padStart(8,'0')}，即 ${maskText(value)}。图上按序列号从 b0 开始，破折号表示未发送，不据此补发。b${index} 对应序列号 ${seqNo(burst.seq,index)}，${burst.missing.length?'此位为 0，需要补发。':'此位为 1，已经确认。'}`;
  }
  return `<section class="agg-detail"><h3>${title}</h3>${diagram}<p>${note}</p></section>`;
}
function aggregationMath(current) {
  const {bytes}=labState, link=trafficLink(labState), rate=phyRate(link);
  const c=exchangeCost;
  const phases={ba:'Block ACK',ack:'ACK',timeout:'超时'};
  const actual=batchTransmissions(current).map(({group,repeat,tx})=>[group+1,repeat?'补发':'首发',tx]);
  const first=current.bursts[0].first;
  return `<details class="agg-math">
    <summary>${icon('tune',17)}逐次查看耗时与计算假设 ${icon('down',17)}</summary>
    <p>正向交付的 MSDU 共 8 × ${bytes} B，重复传输不重复计入。MAC 层有效吞吐量 = ${current.payload*8} bit ÷ ${current.time.toFixed(1)} μs ≈ <b>${current.goodput.toFixed(1)} Mbps</b>。其中首发合计 ${current.firstTime.toFixed(1)} μs，补发合计 ${current.retryTime.toFixed(1)} μs。</p>
    <table><thead><tr><th>发送</th><th>帧长 B</th><th>符号数</th><th>响应</th><th>耗时 μs</th></tr></thead><tbody>
    ${actual.map(([group,phase,tx])=>`<tr><th>${group} · ${phase}</th><td>${tx.length}</td><td>${tx.symbols}</td><td>${phases[tx.answer]}</td><td>${tx.time.toFixed(1)}</td></tr>`).join('')}
    </tbody></table>
    <p>Wi-Fi ${link.gen} 单用户，${link.bw} MHz，MCS ${link.mcs}，${link.nss} 条空间流，GI ${link.gi} μs。每个符号平均携带 ${rateNumber(rate.data)} bit。第一组首发约需 (16 + 8 × ${first.length}) ÷ ${rateNumber(rate.data)} 个符号，向上取整为 ${first.symbols} 个。<a class="rate-inline" href="${batchPhyHash({...labState,mode:current.mode==='amsdu'?1:current.mode==='single'?0:2})}">查看 PHY 速率 ${icon('right',14)}</a></p>
    <p>每次耗时 = 信道接入 ${c.access} + 前导码 ${c.preamble} + 符号数 × ${rate.symbol} + 响应等待，单位为 μs。含帧间隔的 ACK、Block ACK 分别按 ${c.ack}、${c.ba} μs 计，未收到响应按 ${c.timeout} μs 计。这些固定时长是教学假设。</p>
    <p>每组首发独立竞争信道，组内失败的 MPDU 在下一次接入时一起补发，假设补发成功。单个 MPDU 用普通 ACK，多个 MPDU 用即时 Block ACK。整组校验失败则按超时处理。假设分隔符完好，确认帧不丢失。</p>
    <p>表中帧长含三地址 QoS MAC 头、FCS、分隔符和子帧间对齐。单个 MPDU 也计一个分隔符。符号估算另加 16 个服务位，忽略尾位、编码填充细节、加密和排队。表内仅统计正向数据及其无线确认，未扣除上层头部，也未计入反向 TCP 报文。</p>
  </details>`;
}
// The same list drives the time ruler, inspection panel and accounting table.
function batchTransmissions(current) {
  return current.bursts.flatMap((b,group)=>[
    {group,tx:b.first,ids:b.ids,repeat:false},
    ...(b.repeat?[{group,tx:b.repeat,ids:b.retry,repeat:true}]:[])
  ]);
}
// Track a packet, since a new loss pattern can shift all later indices.
function transmissionIndex(events,trace) {
  if (!trace) return 0;
  const first=events.findIndex(e=>!e.repeat&&e.ids.includes(trace.packet));
  if (first<0) return 0;
  const next=events[first+1];
  return trace.repeat&&next?.repeat&&next.ids.includes(trace.packet)?first+1:first;
}
function transmissionInspector(current,events,index) {
  const {group,tx,ids,repeat}=events[index];
  const end=events.slice(0,index+1).reduce((sum,e)=>sum+e.tx.time,0);
  const phases=[['接入',exchangeCost.access],['前导码',exchangeCost.preamble],['数据',tx.dataTime],
    [{ack:'ACK',ba:'Block ACK',timeout:'超时'}[tx.answer],exchangeCost[tx.answer]]];
  return `<div class="agg-inspector" data-index="${index}">
    <div class="agg-scenarios">
      <h3>逐次查看发送</h3>
      <div class="tx-buttons"><button data-tx="${index-1}" aria-label="前一次发送" ${index?'':'disabled'}>${icon('left',16)}</button>
        <span>${index+1} / ${events.length}</span><button data-tx="${index+1}" aria-label="后一次发送" ${index+1===events.length?'disabled':''}>${icon('right',16)}</button></div>
    </div>
    <div class="tx-ruler" role="group" aria-label="选中一次发送，按耗时比例排列">
      ${events.map((e,i)=>`<button data-tx="${i}" class="${e.repeat?'replayed':''}" style="flex:${e.tx.time}" aria-pressed="${index===i}"
        aria-label="第 ${e.group+1} 组${e.repeat?'补发':'首发'}，${e.tx.time.toFixed(1)} 微秒"><small>${e.group+1}</small><span> · ${e.repeat?'补发':'首发'}</span></button>`).join('')}
    </div>
    <div class="tx-legend"><span>首发</span><span>补发</span><span>共 ${current.time.toFixed(1)} μs</span></div>
    <div class="tx-receipt" role="status">
      <div><b>第 ${group+1} 组${repeat?'补发':'首发'} · ${ids.map(letter).join(' ')}</b><strong>${tx.time.toFixed(1)} μs</strong></div>
      <div class="tx-phases">${phases.map(([label,n])=>`<span>${label} <b>${Number(n.toFixed(1))} μs</b></span>`).join('')}</div>
      <p>帧长 ${tx.length}&nbsp;B · ${tx.symbols} 个数据符号 · 累计 ${end.toFixed(1)}&nbsp;μs</p>
    </div>
  </div>`;
}
function selectTransmission(root,id,index,keyboard) {
  const current=simulateBatch(id==='amsdu'?'amsdu':'ampdu',labState);
  const events=batchTransmissions(current),event=events[index];
  if (!event) return;
  root.inspectedTx={packet:event.ids[0],repeat:event.repeat};
  root.querySelector('.agg-inspector').outerHTML=transmissionInspector(current,events,index);
  root.querySelector('.agg-detail').outerHTML=aggregationDetail(id,current,event.group);
  const map=root.querySelector('.agg-map');
  map.querySelectorAll('[data-burst]').forEach((el,i)=>el.classList.toggle('tracing',i===event.group));
  map.querySelectorAll('[data-packet]').forEach(el=>el.classList.toggle('traced',event.ids.includes(Number(el.dataset.packet))));
  if (keyboard) root.querySelector('.tx-ruler [aria-pressed=true]').focus({preventScroll:true});
}
function aggregationLab(id,trace) {
  if (id==='throughput') return throughputLab();
  const results=compareBatch(labState),current=results[id==='amsdu'?1:2];
  const events=batchTransmissions(current),index=transmissionIndex(events,trace);
  const title={amsdu:'一处出错，整帧都要重传吗？',ampdu:'哪些帧可以留下？',blockack:'接收端确认了哪些帧？'}[id];
  return `<div class="lab-head"><h2>${icon('tune',20)}${title}</h2><button data-reset>${icon('reset',16)}重置</button></div>
    ${aggregationControls(id)}
    <div class="drawing agg-board">
      <div class="agg-scenarios"><h3>8 份报文 · ${current.bursts.length} 组</h3>
        ${rateOptions('loss','首发出错位置',[0,4,12,68],v=>({0:'无丢包',4:'仅 C',12:'C、D',68:'C、G'})[v])}</div>
      ${burstMap(id,current,trace&&events[index])}
    </div>
    ${batchSummary(id,current,results)}
    ${labState.contest?`<p class="csma-fixed">此页按单台终端、每次接入 100 μs 比较聚合方式。<a href="${aggregationHash('throughput',batchContext(id,labState))}">回到 ${labState.contest.stations} 台终端的竞争结果 ${icon('right',14)}</a></p>`:''}
    <details class="lab-fold tx-fold"><summary>逐次看发送、帧结构和确认</summary>
      <div class="agg-inspect-grid">${transmissionInspector(current,events,index)}${aggregationDetail(id,current,events[index].group)}</div>
    </details>
    <details class="lab-fold comparison-fold"><summary>比较三种发法的吞吐量和重传代价</summary>
      ${throughputComparison(id,results)}
    </details>
    ${aggregationMath(current)}`;
}
function aggregationNotes(id) {
  if (id==='throughput') return throughputNotes();
  if (!isAggregation(id)) return '';
  const notes={
    amsdu:[
      ['聚合越大越好吗？','每次发送都有接入和确认开销，合并短报文可以分摊它们。但凑齐更多报文需要等待，一处错误还会让同一 MPDU 中的报文一起重发。这里假设八份数据都已就绪，没有把等待聚合的时间算进去。'],
      ['同样错两处，为什么重传量不同？','把聚合数设为 4。C、D 位于同一个 MPDU，只需重发 A 到 D。C、G 落在两个不同的 MPDU，就要重发全部八份。']
    ],
    ampdu:[
      ['A-MSDU 和 A-MPDU 能一起用吗？','可以在双方支持且满足长度限制时，把几份 MSDU 先装入一个 MPDU，再把多个这样的 MPDU 组合发送。块确认仍然按 MPDU 反馈。图中把两种聚合分开，便于比较。'],
      ['为什么只补发一个小包，吞吐量也会明显下降？','补发时需要再次占用信道，发送前导码并等待确认。数据字段越短，固定开销在这次发送中占比越大。将报文长度改为 128 B，可以在耗时表中查看。']
    ],
    blockack:[
      ['每次发送前都要发 BAR 吗？','这里采用隐式请求的即时块确认。AP 发送聚合数据，终端在短帧间隔后直接回复 Block ACK。会话建立时的 ADDBA 和显式查询接收状态的 BAR 用途不同。'],
      ['位图里的 0 都要重传吗？','发送端还会对照已经发送但尚未确认的 MPDU。图中只追踪当前组，尚未发送的位置即使为 0 也无需补发。实际窗口可以跨越多次发送，还要结合起始序列号和窗口移动判断。'],
      ['确认了排在后面的帧，就能立即交给上层吗？','确认表示接收端已经正确收到。即使后面的帧已确认，接收端仍可能把它们放在重排序缓冲区里，等待前面的缺口补齐或超时。']
    ]
  };
  return lessonNotes('理解聚合与重传',notes[id],['macFrame','baMap','aggregation']);
}
