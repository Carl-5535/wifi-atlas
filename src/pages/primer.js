// Fixed, independent teaching examples. The full lab owns its parameters and URL.
function primer(intro,question,choices,show,follow,explain,start=1) {
  return {intro,question,choices,show,follow,explain,start};
}
function scene(label,guide,diagram,result,reason) {
  return {label,guide,diagram,result,reason};
}
function numberedPath(rows) {
  return `<ol class="discovery-path">${rows.map(([label,detail,tone=''])=>
    `<li class="${tone}"><b>${label}</b><span>${detail}</span></li>`).join('')}</ol>`;
}
// Keep every condition in the same place while the reader selects a row.
function scenarioTable(selected,title,headings,rows,style='') {
  const header=headings.map(name=>`<th scope="col">${name}</th>`).join('');
  const body=rows.map(([name,cells,note],i)=>{
    const contents=cells.map(([label,tone,span])=>
      `<td class="${tone}"${span?` colspan="${span}"`:''}>${label}</td>`).join('');
    return `<tr${i===selected?' aria-current="true"':''}><th scope="row">${name}${note?`<small>${note}</small>`:''}</th>${contents}</tr>`;
  }).join('');
  return `<table class="wake-compare scenario-table ${style}" aria-label="${title}">
    <thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}

// Share one zero and scale. Round the displayed totals only after summing.
function durationChart(selected,title,unit,rows,legend) {
  const totals=rows.map(([,parts])=>parts.reduce((sum,[time])=>sum+time,0));
  const max=Math.max(...totals);
  const scale=`<div class="duration-scale">${[0,1,2,3,4].map(n=>`<span>${max*n/4}</span>`).join('')}</div>`;
  const tracks=rows.map(([label,parts,description],i)=>{
    const bars=parts.map(([time,tone,text])=>
      `<b class="${tone}" style="width:${time/max*100}%">${text}</b>`).join('');
    const remaining=totals[i]<max?`<span class="idle">省 ${Math.round(max-totals[i])} ${unit}</span>`:'';
    const chart=`<div class="duration-track" role="img" aria-label="${description}">${bars}${remaining}</div>`;
    return [label,[[chart,'duration-cell']],Math.round(totals[i])+' '+unit];
  });
  return scenarioTable(selected,title,['用时 '+unit,scale],tracks,'duration-chart')+
    `<div class="duration-key">${legend.map(([tone,text])=>`<span><i class="${tone}"></i>${text}</span>`).join('')}</div>`;
}

// The arrows describe the path of the data, not the order of the address fields.
function devicePath(label,devices,links,reverse=false) {
  const nodes=devices.map(([symbol,name],i)=>{
    const [medium,tone]=links[i]||[];
    const arrow=links[i]?`<span class="hop-line ${tone}">${medium}<i></i></span>`:'';
    return `<b>${icon(symbol,26)}${name}</b>${arrow}`;
  });
  return `<div class="device-path${reverse?' reverse':''}" role="img" aria-label="${label}">${nodes.join('')}</div>`;
}

// Two separate BSSs can feed one list entry. A missing reply leaves an open path.
function hotspotPair(sources,entries) {
  const merged=entries.length===1;
  const cards=sources.map(([place,name,detail])=>
    `<div>${icon('router',25)}<b>${place} · ${name}</b><small>${detail}</small></div>`);
  const paths=sources.map((_,i)=>{
    const [,,tone]=entries[merged?0:i];
    const x=i?75:25;
    return `<path class="${tone}" d="M${x} 0 V7 Q${x} 10 ${merged?(i?72:28):x} 10 H${merged?50:x} V${tone==='unknown'?15:28}"/>`;
  });
  const list=entries.map(([name,status,tone])=>
    `<div class="${tone}">${icon('phone',21)}<b>${name}</b><small>${status}</small></div>`);
  return `<div class="hotspot-pair">
    <div class="hotspot-sources">${cards.join('')}</div>
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg>
    <div class="hotspot-entries">${list.join('')}</div></div>`;
}

// The same slot width always represents the same quantity within a comparison.
function strip(rows,style='') {
  return `<div class="brief-rows ${style}">${rows.map(([name,items])=>`<div class="brief-row">
    ${name?`<small>${name}</small>`:''}<div>${items.map(item=>{
      const [label,tone='green',weight=1]=Array.isArray(item)?item:[item];
      return `<b class="${tone}" style="flex:${weight} 1 0%">${label}</b>`;
    }).join('')}</div></div>`).join('')}</div>`;
}
function steps(...parts) {
  return `<div class="brief-steps">${parts.map((part,i)=>{
    const [label,caption,tone='green']=part;
    return `${i?icon('right',16):''}<div class="${tone}"><b>${label}</b><span>${caption}</span></div>`;
  }).join('')}</div>`;
}
function gauges(rows,max) {
  return `<div class="brief-gauges">${rows.map(([name,value,unit,tone='green'])=>
    `<div><span>${name}</span><i><em class="${tone}" style="width:${value/max*100}%"></em></i><b>${value}${unit}</b></div>`).join('')}</div>`;
}
function primerScene(model) {
  return `<div class="brief-board"><div class="brief-key"><b>${model.label}</b><span>${model.guide}</span></div>
    ${model.diagram}</div><div class="brief-feedback"><strong>${icon('waves',18)}${model.result}</strong><p>${model.reason}</p></div>`;
}
function primerView(id) {
  const {question,choices,show,start,follow,explain}=primers[id];
  return `<section class="brief" aria-labelledby="brief-heading">
    <div class="brief-top"><h2 id="brief-heading">${icon(id,22)}${question}</h2>
      <div class="brief-modes" role="group" aria-labelledby="brief-heading">${choices.map((label,i)=>
        `<button data-brief="${i}" aria-pressed="${i===start}">${label}</button>`).join('')}</div></div>
    <div class="brief-live" aria-live="polite" aria-atomic="true">${primerScene(show(start))}</div>
    <div class="brief-foot">
      <details class="brief-more"><summary>${follow}</summary><p>${explain}</p></details>
      <button data-brief-compare>${icon('compare',16)}概念对照</button>
    </div>
  </section>`;
}
function changePrimer(root,button) {
  const index=Number(button.dataset.brief),live=root.querySelector('.brief-live');
  // A shorter explanation must not pull a reader at the bottom of the page upward.
  const previous=live.querySelector('.brief-feedback').getBoundingClientRect();
  root.querySelectorAll('[data-brief]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  live.innerHTML=primerScene(primers[root.dataset.lesson].show(index));
  const feedback=live.querySelector('.brief-feedback');
  feedback.style.minHeight=previous.height+'px';
  feedback.dataset.width=String(previous.width);
}

function showComparison(id,fromSearch=false) {
  const [,question,rows]=comparisonFor(id);
  const single=rows.every(([key])=>key===id);
  const content=rows.map(([key,label,text])=>{
    const current=!fromSearch&&id===key,tag=current?'div':'a';
    const href=fromSearch?"#features/"+key:document.querySelector(`.lesson-nav a[href="#features/${key}"],.lesson-nav a[href^="#features/${key}/"]`)?.hash||pathLink(currentPath,key);
    const link=current?'':` href="${href}" data-dismiss`;
    return `<${tag}${link} class="compare-topic">
      <strong>${icon(key,21)}${single?label:features[key][0]}${current?'':icon('right',15)}</strong>
      <p>${single?'':`<b>${label}</b>`}${text}</p>
    </${tag}>`;
  }).join('');
  openPanel('概念对照',`<div class="brief-compare"><h3>${question}</h3>${content}</div>`);
}
