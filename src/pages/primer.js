// Teaching examples are local to each visit. The full lab owns its parameters and URL.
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
  return `<div class="brief-feedback"><strong>${icon('waves',18)}${model.result}</strong><p>${model.reason}</p></div>
    <div class="brief-board"><div class="brief-key"><b>${model.label}</b><span>${model.guide}</span></div>
    ${model.diagram}</div>`;
}
// A guided visit owns a temporary example. Never overwrite the atlas defaults.
function lessonExample(id,origin){
  const [page,key]=origin.slice(1).split('/');
  const branch=page==='paths'&&Object.hasOwn(scenarios,key)?scenarios[key].branches[scenarioChoice(key,origin)]:null;
  if(!branch&&page!=='stories')return;
  const base=primers[id],independent={...base,note:'本页用独立示例演示这项原理。'};
  const {def,model,choice,index}=storyState(branch?'#stories/'+branch.story:origin);
  if(!def)return independent;
  const [a,b]=choice,story=def.id;
  const pick=start=>({...base,start,note:'已按'+(branch?'场景':'专题')+'条件选择示例，切换可看差异。'});
  const questions={csma:'谁先数到零，谁就能先发吗？',ampdu:'分别校验后，需要补发几份？',amsdu:'共用一次校验，需要补发几份？',
    mcs:'本轮调制和编码能装多少位？',nss:'空间流数如何影响速率？',gi:'保护间隔占了多少时间？',throughput:'应用真正拿到多少数据？',
    reorder:'缺口后面的好帧要等多久？',rnr:'有了邻居提示，去哪里听？',psc:'只听优先信道，会漏掉目标吗？'};
  const custom=sample=>({...pick(base.choices.length),question:questions[id]||base.question,choices:[...base.choices,'本轮'],
    show:i=>i===base.choices.length?sample:base.show(i)});
  if(story==='rate'&&Object.hasOwn(rateLessons,id)){
    const cfg=storyRate(a,b),r=phyRate(cfg);
    const result=custom(scene('Wi-Fi 6',cfg.bw+' MHz · MCS '+cfg.mcs+' · '+cfg.nss+' 流',
      strip([['每符号',[concise(r.data,2)+' bit']],['时长',[['12.8 + '+cfg.gi+' = '+r.symbol+' μs','orange']]]]),
      rateText(cfg),mcsTable[cfg.mcs].mod+'，编码率 5/6。每符号的有效位数除以 '+r.symbol+' μs，就是本轮连接速率。展开参数实验可单独改变条件。'));
    result.labKey=linkKey(cfg);return result;
  }
  if(story==='speed'){
    if(id==='phy')return pick(1);
    if(id==='throughput'){
      const result=a===2&&b<2?pick(b):custom(scene('应用到手','8 × 512 B',
        strip([['打包',[def.controls[0][a+1]]],['首次损坏',[def.controls[1][b+1]]]]),
        model.list.at(-1).event,model.list.at(-1).why));
      result.labKey=model.link.split('/')[2];return result;
    }
    if(id===(a===2?'ampdu':a===1?'amsdu':null)){
      const result=custom(scene('八份数据',a===2?'逐份校验':'整组校验',
        strip([['首轮',Array.from('ABCDEFGH',name=>b&&(a===1||name==='C'||b===2&&name==='G')?[name,'orange']:name)]]),
        model.list[4].event,model.list[4].why));
      result.labKey=model.link.split('/')[2];return result;
    }
  }
  if(story==='roam'&&a){
    if(id==='ft'&&b<3)return pick(b===2?1:0);
    if(id==='btm'&&b===4)return pick(0);
  }
  if(story==='sleep'&&id==='tim'&&a!==3)return pick(0);
  if(story==='group'&&id==='tim')return pick(a===1?0:1);
  if(story==='recover'&&id==='reorder'&&a&&b===3)return custom(scene('C 一直未到','D 到 H 已经收到',
    strip([['先交',['A','B',['缺 C','orange']]],['暂存',Array.from('DEFGH')]]),model.list.at(-1).event,model.list.at(-1).why));
  if(story==='send'){
    if(id==='rts')return pick(b);
    if(id==='retry'&&a<3)return pick(a);
    if(id==='csma'&&a===3)return pick(0);
  }
  if(story==='links'&&id==='tidmap'&&a!==3)return pick([2,0,1][b]);
  if(story==='antennas'&&id==='beam'&&a===2)return pick(0);
  if(story==='security'){
    if(id==='fourway'&&b!==2)return pick(b?2:1);
    if(b===2&&![2,4].includes(a)&&(id==='rsn'||id===model.list.at(-1).topic)){
      const ap=a===0?'PSK':a===3?'OWE':'SAE',phone=a===0?'SAE':a===3?'传统开放':'PSK';
      return {...custom(scene('先找共同方式','本轮双方各支持一种方式',
        strip([['AP',[ap]],['手机',[[phone,'orange']]]]),model.list.at(-1).event,model.list.at(-1).why)),
        question:'双方可以用同一种方式接入吗？'};
    }
    if(id==='dot1x'&&[2,4].includes(a))return pick(b===2?2:1);
  }
  if(story==='find6'){
    if(id==='band6'){
      return {...pick(0),question:'手机能听到这个频段吗？',choices:['双方支持','手机不支持'],show:i=>
        scene('第一关','先检查双方有没有共同频段',strip([['AP',['6 GHz']],['手机',[i?['仅 2.4 / 5 GHz','orange']:'支持 6 GHz']]]),
          i?'无法收听 6 GHz':'能听，再看扫描范围',i?'即使知道目标信道，也无法调到那里。':'还要去对的信道听。'+(a===2?'本轮只扫 5、21、37，漏掉了 9 号。':'接着看手机如何找到目标。'))};
    }
    if(['rnr','psc'].includes(id)){
      const hinted=a===0||a===3,target=a>=2?9:37;
      return custom(scene('目标在 '+target+' 号',hinted?'收到 RNR，直接去目标信道':'未见 RNR，只扫优先信道',
        strip([['监听',hinted?[target+' 号']:['5','21','37']],['目标',[[target+' 号',a===2?'orange':'green']]]]),
        a===2?'漏掉 9 号信道':'抵达 '+target+' 号信道',a===2?'手机有接收能力，但从未调到 9 号。若收到指向 9 号的邻居提示，就能去那里听。':'找到信道后还要读取完整接入信息。'));
    }
  }
  if(story==='upload'){
    if(id==='csma')return custom(scene('AP 也要先竞争','以下倒计时取示例值',
      strip([['AP',['2','1','0','发通知']],['其他站',['4','3','2',['暂停','orange']]]]),
      '路由器先取得发送机会','AP 倒数到零，其他站听到信道忙就暂停。接着 AP 才能询问三台手机的队列。'));
    if(id==='bsr')return {...pick(index===1?0:1),show:i=>reportScene(i,[model.bytes,model.b,model.c])};
    if(id==='trigger')return custom(scene('本轮 Basic Trigger','甲、乙、丙分别占两格、一格、一格',strip([['授权',['甲','甲','乙','丙']],['收到',['甲','甲',a===1?['漏听','orange']:'乙','丙']]]),model.list[4].event,model.list[4].why));
    if(id==='ofdma')return custom(scene('甲占两格，上限是乙的两倍','甲乙丙共享四格，单位为字节',
      strip([['手机',['甲 · 两格','乙 · 一格','丙 · 一格']],['上限',[2*model.size,model.size,model.size]],
        ['计划',[model.grant,model.second,model.third]],...(index>=6?[['实发',[model.grant,a===1?'空闲':model.second,model.third]]]:[])]),
      model.list[index===6?6:3].event,model.list[index===6?6:3].why));
    if(id==='ulpower')return custom(scene('目标 −60 dBm','同一轮上行 · 发射上限 18 dBm',
      strip([['手机',['甲','乙','丙']],['发射',[5,a===1?'未发':15,18]],['到达',[-60,a===1?'—':-60,['−67','orange']]]]),
      '丙到达 AP 时只有 −67 dBm',model.list[5].why));
    if(id==='blockack')return custom(scene('本轮多站确认','按手机汇总，省略每台的序号和位图',
      strip([['手机',['甲','乙','丙']],['结果',['确认',a?[a===1?'没发':'损坏','orange']:'确认','确认']],
        ['剩余 B',model.completion.rounds[0].left]]),
      '本轮确认 '+model.delivered+' B',model.list[7].why));
  }
  return independent;
}
function primerView(id,sample) {
  const {question,choices,show,start,follow,explain,note}=sample||primers[id];
  return `<section class="brief" aria-labelledby="brief-heading">
    ${note?'<small class="example-source">'+note+'</small>':''}
    <div class="brief-top"><h2 id="brief-heading">${icon(id,22)}${question}</h2>
      <div class="brief-modes" role="group" aria-labelledby="brief-heading">${choices.map((label,i)=>
        `<button data-brief="${i}" aria-pressed="${i===start}">${label}</button>`).join('')}</div></div>
    ${id==='tim'?timControls(start):''}
    <div class="brief-live" aria-live="polite" aria-atomic="true">${primerScene(show(start))}</div>
    <div class="brief-foot">
      <details class="brief-more"><summary>${follow}</summary><p>${explain}</p></details>
      <button data-brief-compare>${icon('compare',16)}概念对照</button>
    </div>
  </section>`;
}
function changePrimer(root,button) {
  const index=Number(button.dataset.brief),live=root.querySelector('.brief-live');
  // Reserve both the diagram and feedback before replacing content. Otherwise
  // a layout read during term marking may clamp the scroll position.
  live.style.minHeight=live.getBoundingClientRect().height+'px';
  const previous=live.querySelector('.brief-feedback').getBoundingClientRect();
  root.querySelectorAll('[data-brief]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  root.querySelectorAll('[data-tim]').forEach(el=>el.disabled=timDisabled(el.dataset.tim,index));
  const settings=Object.fromEntries([...root.querySelectorAll('[data-tim]')].map(el=>[el.dataset.tim,Number(el.value)]));
  live.innerHTML=primerScene(root.dataset.lesson==='tim'?timTimeline(index,settings):(root.sample||primers[root.dataset.lesson]).show(index));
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
