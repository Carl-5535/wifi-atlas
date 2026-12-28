function caseJump(id) {
  const study=separateCase(id);
  const discovery=id==='fd'||id==='upr';
  const packet=packetExamples[id]||discovery||id==='csma';
  if(!study&&!packet&&!trailIndex[id]) return '';
  return `<div class="case-jumps">
    ${trailIndex[id]?`<button class="case-jump" data-jump-trail>${icon('timeline',17)} ${discovery?'固定流程':trailIndex[id][0]} ${icon('down',14)}</button>`:''}
    ${study?`<button class="case-jump" data-jump-case>${icon('chart',16)} ${study[1]} ${icon('down',14)}</button>`:''}
    ${packet?`<button class="case-jump" data-jump-wire>${icon('field',16)} ${discovery?'参数实验的':id==='csma'?'WMM ':''}报文解析 ${icon('down',14)}</button>`:''}
  </div>`;
}
function caseStudyView(id,state) {
  const {intro,controls,stats,stages,note,formula,sources,unit,parallel,starts,packet,field}=studyCase(id,state.values);
  const active=Math.min(state.stage??0,stages.length-1);
  let position=0;
  const left=stages.map(([,v],i)=>{
    if (!unit) return 0;
    const x=starts?.[i]??(parallel?0:position);
    position=x+v;
    return x;
  });
  const max=unit?Math.max(...stages.map(([,v],i)=>v+left[i])):1;
  const simplified=['rsn','mu','mcs'].includes(id);
  let comparison='';
  if(id==='mu'||id==='rsn'){
    const security=id==='rsn',key=security?'network':'frames';
    const {labels,value}=controls.find(c=>c.key===key);
    const rows=labels.map((name,i)=>{
      const run=studyCase(id,{...state.values,[key]:i});
      return [name,...(security?[run.stages[1][1],run.stats[0][1],run.stats[1][1]]:run.stats.map(r=>r[1]))];
    });
    comparison=lessonTable(security?['网络','接入条件','链路加密','四次握手']:['数据帧数','探测','总用时','比分时'],rows,value);
  }
  return `<header><h3>${icon('chart',21)}${caseIndex[id][1]}</h3><button data-example-reset>${icon('reset',15)}重置示例</button></header>
    <p>${intro}</p>
    <div class="example-controls">${controls.map(({key,label,labels,value})=>`<div><b>${label}</b>
      <div class="wire-flags" role="group" aria-label="${label}">${labels.map((name,i)=>`<button data-example="${key}" data-value="${i}" aria-pressed="${i===value}">${name}</button>`).join('')}</div></div>`).join('')}</div>
    ${simplified?comparison:`<section class="example-plot">
      <div class="scope-line"><span>教学模拟 · 点选${parallel?'各行':'步骤'}查看依据</span><span>${unit?`${parallel?'时间轴上限':'合计'} · ${Number(max.toFixed(2))} ${unit}`:'按过程排列'}</span></div>
      <div class="example-stages ${unit?'with-axis':''}">${stages.map(([title,v],i)=>`<button data-example-stage="${i}" aria-pressed="${i===active}">
        <span>${title}</span>${unit?`<i><em style="left:${100*left[i]/max}%;width:${100*v/max}%"></em></i>`:''}<b>${v}${unit?' '+unit:''}</b></button>`).join('')}</div>
      <div class="case-takeaway" role="status">${icon('info',19)}<b>${stages[active][0]}　</b>${stages[active][2]}</div>
    </section>`}
    ${comparison?'':`<dl class="example-stats">${stats.map(([key,v])=>`<div><dt>${key}</dt><dd>${v}</dd></div>`).join('')}</dl>`}
    ${id==='mcs'?`<p>本例按门限选档，从 ${stages[1][1]} 调到 ${stages[2][1]}。起点按 8、18、30 dB 分为 MCS 0、2、5、9。最近十次有三次或更多未确认就降两档，最低为 0。上面的试发示例按交付评分选档。</p>`:''}
    <p>${formula}</p><p class="wire-note">${note}</p>${id==='rsn'?`<p>当前接入结果 · ${stats[2][1]}</p>`:''}
    ${packet?`<details class="sample-wire"><summary>报文解析 · 合成 Beacon · ${packet.bytes.length} B</summary>
      <p class="wire-note">保留 MAC 头、固定参数、SSID 和本例元素。省略其他 IE，FCS 按本片段重新生成。</p>
      ${wireInspector(packet,state.field||field,state.selectedOctet,state.wirePart)}</details>`:''}
    ${caseSources(sources)}`;
}
function mountExample(root) {
  const el=root.querySelector('.worked-example');
  if (!el) return;
  const expanded=el.querySelector('.sample-wire')?.open,view=captureWire(el);
  root.study??={values:{}};
  el.innerHTML=caseStudyView(root.dataset.lesson,root.study);
  if (expanded) el.querySelector('.sample-wire').open=true;
  restoreWire(el,view);
}
function handleExample(root,el,keyboard) {
  const d=el.dataset;
  if ('jumpCase' in d||'jumpWire' in d) {
    const target='jumpCase' in d?root.querySelector('.worked-example'):root.querySelector('.extra-wire')||root.querySelector('.discovery-reader,.sample-wire');
    if(!target)return;
    if(target.matches('details'))target.open=true;
    target.tabIndex=-1;
    (target.querySelector(':scope > summary')||target).focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    return;
  }
  const top=el.getBoundingClientRect().top;
  let target;
  if ('exampleReset' in d) {
    root.study={values:{}};
    target='[data-example-reset]';
  } else if (d.example) {
    root.study.values[d.example]=Number(d.value);
    delete root.study.field;
    delete root.study.selectedOctet;
    delete root.study.wirePart;
    target=`[data-example="${d.example}"][aria-pressed=true]`;
  } else if ('exampleStage' in d) {
    root.study.stage=Number(d.exampleStage);
    target='[data-example-stage][aria-pressed=true]';
  } else if (d.field||el.matches('[data-wire-select]')) {
    target=wireSelection(el,root.study);
  } else return;
  mountExample(root);
  positionReader(root.querySelector('.worked-example'),target,top,keyboard);
}
