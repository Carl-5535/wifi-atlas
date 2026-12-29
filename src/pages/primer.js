// Fixed, independent teaching examples. The full lab owns its parameters and URL.
// A shared origin makes differences in direction and length visible.
function phasePanel(items,active,label){
  return '<div class="phase-panel">'+items.map(([name,angle,length,caption],j)=>{
    const dx=length*33*Math.cos(angle),dy=-length*33*Math.sin(angle);
    const x=46+dx,y=46+dy,ink=j===active?'#ad3b0c':'#146e60';
    return '<div'+(active===j?' aria-current="true"':'')+'><b>'+name+'</b>'+
      '<svg viewBox="0 0 92 92" role="img" aria-label="'+label+' '+caption+'">'+
      '<circle cx="46" cy="46" r="33" stroke="#c2cec7" stroke-dasharray="3 3" fill="none"/>'+
      '<path d="M6 46H86 M46 6V86" stroke="#c2cec7"/>'+
      '<line x1="46" y1="46" x2="'+x+'" y2="'+y+'" stroke="'+ink+'" stroke-width="3"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+ink+'"/></svg><small>'+caption+'</small></div>';
  }).join('')+'</div>';
}
function signalReadout(items){
  return '<div class="signal-readout">'+items.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join('')+'</div>';
}
function toneOverlap(offset){
  // Magnitude of a rectangular one-symbol window, frequency in bins.
  const sinc=x=>Math.abs(x)<1e-9?1:Math.abs(Math.sin(Math.PI*x)/(Math.PI*x));
  const x=f=>110+120*f,y=v=>113-87*v;
  const lobes=[0,1].map((k,j)=>{
    const points=Array.from({length:321},(_,n)=>{
      const f=(n+10-110)/120;
      return [x(f),y(sinc(f-k-offset))];
    });
    return plotLine(points,j?'#5264a5':'#146e60',2.5);
  }).join('');
  const reads=[0,1].map(k=>[sinc(k-offset),sinc(k-1-offset)]);
  const marks=reads.map(([a,b],k)=>'<path d="M'+x(k)+' 12V116" stroke="#a5441a" stroke-dasharray="4 3"/>'+
    plotDot(x(k),y(a),'#146e60',5)+plotDot(x(k),y(b),'#5264a5',4)+plotLabel(x(k),134,'读 '+(k?'B':'A'))).join('');
  return lessonPlot('两路频谱的幅度，虚线是接收机固定的读数位置',plotLine([[8,113],[332,113]],'#b5bbb3',1)+lobes+marks,144)+
    signalReadout([['读 A 时 · 绿线 A',concise(reads[0][0],2)],['混入的蓝线 B',concise(reads[0][1],2)]]);
}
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
  if(typeof markTerms==='function')markTerms(live);
  const feedback=live.querySelector('.brief-feedback');
  feedback.style.minHeight=previous.height+'px';
  feedback.dataset.width=String(previous.width);
}

function showComparison(id,fromSearch=false,index){
  const groups=topicComparisons.filter(([, ,rows])=>rows.some(([key])=>key===id));
  const group=groups.find(g=>g===topicComparisons[index])||comparisonFor(id);
  const [,question,rows]=group;
  const more=groups.filter(g=>g!==group).map(g=>
    `<button data-concept="${id}" data-source="${fromSearch?'search':'lesson'}" data-group="${topicComparisons.indexOf(g)}">${g[1]}${icon('right',15)}</button>`).join('');
  const content=rows.map(([key,label,text])=>{
    const current=!fromSearch&&id===key,tag=current?'div':'a';
    const href=fromSearch?"#features/"+key:document.querySelector(`.lesson-nav a[href="#features/${key}"],.lesson-nav a[href^="#features/${key}/"]`)?.hash||pathLink(currentPath,key);
    const link=current?'':` href="${href}" data-dismiss`;
    return `<${tag}${link} class="compare-topic">
      <strong>${icon(key,21)}${features[key][0]}${current?'':icon('right',15)}</strong>
      <p><b>${label}</b>${text}</p>
    </${tag}>`;
  }).join('');
  openPanel('概念对照',`<div class="brief-compare"><h3 tabindex="-1">${question}</h3>${content}
    ${more?'<div class="concept-links"><b>继续比较 '+features[id][0]+'</b>'+more+'</div>':''}</div>`);
  panel.querySelector('.brief-compare h3').focus({preventScroll:true});
}
