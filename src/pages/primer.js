// Fixed, independent teaching examples. The full lab owns its parameters and URL.
function primer(intro,question,choices,show,follow,explain,start=1) {
  return {intro,question,choices,show,follow,explain,start};
}
function scene(label,guide,diagram,result,reason) {
  return {label,guide,diagram,result,reason};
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
  const index=Number(button.dataset.brief);
  root.querySelectorAll('[data-brief]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  root.querySelector('.brief-live').innerHTML=primerScene(primers[root.dataset.lesson].show(index));
}

function showComparison(id) {
  const [,question,rows]=comparisonFor(id);
  const single=rows.every(([key])=>key===id);
  const content=rows.map(([key,label,text])=>{
    const current=id===key,tag=current?'div':'a';
    const href=document.querySelector(`.lesson-nav a[href="#features/${key}"],.lesson-nav a[href^="#features/${key}/"]`)?.hash||pathLink(currentPath,key);
    const link=current?'':` href="${href}" data-dismiss`;
    return `<${tag}${link} class="compare-topic">
      <strong>${icon(key,21)}${single?label:features[key][0]}${current?'':icon('right',15)}</strong>
      <p>${single?'':`<b>${label}</b>`}${text}</p>
    </${tag}>`;
  }).join('');
  openPanel('概念对照',`<div class="brief-compare"><h3>${question}</h3>${content}</div>`);
}
