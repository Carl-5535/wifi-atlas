// Five neighboring tones over one useful symbol. Keep the vertical scale
// fixed so muting a carrier doesn't amplify the remaining components.
const ofdmBins=[-2,-1,0,1,2];
const ofdmColors=['#5460a2','#19798a','#dc5019','#277562','#96603a'];
const ofdmLabel=k=>k?'k '+(k<0?'−':'+')+' '+Math.abs(k):'k';
const ofdmActive=(mask,i)=>Boolean(mask & (1<<i));
function ofdmModel({he=1,mask=31,offset=0}={}) {
  const useful=he?12.8:3.2;
  const spacing=1000/useful;
  const delta=offset/100;
  const tone=(i,t)=>Math.sin(2*Math.PI*(i+3+delta)*t);
  const wave=t=>ofdmBins.reduce((a,k,i)=>a+(ofdmActive(mask,i)?tone(i,t):0),0);
  const spectrum=(k,f)=>{
    const z=Math.PI*(f-k-delta);
    return Math.abs(z)<1e-9?1:Math.abs(Math.sin(z)/z);
  };
  return {useful,spacing,delta,mask,he,tone,wave,spectrum,
    leak:ofdmActive(mask,2)?100*spectrum(0,1)**2:null};
}
function ofdmPath(count,x,y) {
  const points=[];
  for (let j=0;j<=count;j++) {
    const t=j/count;
    points.push((j?'L':'M')+x(t).toFixed(2)+' '+y(t).toFixed(2));
  }
  return points.join('');
}
function ofdmTones(m) {
  return ofdmBins.map((k,i)=>`<button type="button" data-tone="${i}" style="--tone:${ofdmColors[i]}"
    aria-pressed="${ofdmActive(m.mask,i)}" aria-label="子载波 ${ofdmLabel(k)}">
    <span>${ofdmLabel(k)}</span><svg viewBox="0 0 112 30" preserveAspectRatio="none" aria-hidden="true">
      <path d="${ofdmPath(132,t=>112*t,t=>15-11*m.tone(i,t))}"/></svg>
  </button>`).join('');
}
function ofdmFigures(m) {
  const tx=t=>400*t, fy=a=>151-134*a;
  const timePath=ofdmPath(256,tx,t=>83-m.wave(t)*15);
  const freqX=f=>(f+3)*400/6;
  const paths=ofdmBins.map((k,i)=>{
    if (!ofdmActive(m.mask,i)) return '';
    const curve=ofdmPath(360,tx,t=>fy(m.spectrum(k,6*t-3)));
    return `<path d="${curve}" fill="none" stroke="${ofdmColors[i]}" stroke-width="${k?1.7:2.8}"/>`;
  });
  const center=ofdmActive(m.mask,2);
  const dots=center?ofdmBins.map(k=>`<circle cx="${freqX(k)}" cy="${fy(m.spectrum(0,k))}" r="4.2" fill="${ofdmColors[2]}" stroke="white" stroke-width="1.5"/>`).join(''):'';
  return `<div class="of-chart">
      <div class="of-title"><h3>时域合成波</h3><span>${ofdmBins.filter((_,i)=>ofdmActive(m.mask,i)).length} 路叠加</span></div>
      <div class="of-scope">
        <svg viewBox="0 0 400 166" preserveAspectRatio="none" role="img" aria-label="已开启子载波的瞬时幅度之和">
          <path d="M0 83H400" stroke="#b5c6bf"/>
          <path d="${timePath}L400 83H0Z" fill="#18796c13"/>
          <path d="${timePath}" fill="none" stroke="#146e60" stroke-width="2.5"/>
          <path class="of-cursor" stroke="#1c3934" stroke-dasharray="3 3"/>
          <circle class="of-dot" r="5" stroke="white" stroke-width="2" fill="#146e60"/>
        </svg>
        <input type="range" min="0" max="1000" value="${labState.probe??375}" aria-label="在有效符号内选取时刻" data-probe>
      </div>
      <div class="of-axis"><span>0</span><span>${m.useful/2}</span><span>${m.useful} μs</span></div>
      <div class="of-legend"><span>拖动取样线</span><output class="of-sample"></output></div>
    </div>
    <div class="of-chart">
      <div class="of-title"><h3>频域幅度谱</h3><span>${m.he?256:64} 点 FFT</span></div>
      <div class="of-scope of-frequency">
        <svg viewBox="0 0 400 166" preserveAspectRatio="none" role="img" aria-label="虚线代表 FFT 频点，橙点是子载波 k 在这些频点上的幅度">
          <path d="M0 151H400" stroke="#a3b5b2"/>
          ${ofdmBins.map(k=>`<path d="M${freqX(k)} 5V151" stroke="#abb5b3" stroke-dasharray="4 4"/>`).join('')}
          ${paths.filter((_,i)=>i!==2).join('')}${paths[2]}${dots}
        </svg>
      </div>
      <div class="of-axis of-bins">${ofdmBins.map(k=>`<span>${ofdmLabel(k)}</span>`).join('')}</div>
      <div class="of-legend"><span>虚线为 FFT 频点</span><b>${center?'橙点为 k 的幅度':'k 已关闭'}</b></div>
    </div>`;
}
function ofdmResult(m) {
  const leakage=m.leak===null?'—':m.delta && m.leak<.05?'&lt;0.1%':m.leak.toFixed(1)+'%';
  const text=m.leak===null?'打开中间的 k，可观察它在右邻频点的功率。':
    m.delta?`所有已开启的子载波一起右移。k 在 k + 1 频点的功率${m.leak<0.05?'不到理想峰值的 0.1%':'约为理想峰值的 '+leakage}，会干扰该频点的接收。`:
    '观察橙点。k 在自己的频点达到峰值，在其他 FFT 频点恰好为零。这就是频谱重叠时仍能分开各路信号的关键。';
  const trial=[['单载波',4,0],['五路对齐',31,0],['五路偏频',31,25]].map(([label,mask,offset])=>{
    const test=ofdmModel({mask,offset,he:m.he});
    return [label,offset+'%',test.leak.toFixed(1)+'%'];
  });
  return '<div class="of-compare">'+labTable(['发送情况','频偏','k 漏到右邻'],trial,m.delta===.25&&m.mask===31?2:m.delta===0&&m.mask===31?1:m.delta===0&&m.mask===4?0:-1)+
    '<p class="trial-note">固定对照只看中间一路。对齐时，它在右邻采样位置恰好为零，即使五路一起发也能分开。下面是当前设置。</p></div>'+metrics(['有效符号时长',m.useful+' μs'],['子载波间隔',m.spacing+' kHz'],['k 泄漏到 k + 1',leakage])+
    `<p class="of-caption">${text}</p>`;
}
function ofdmLab() {
  const m=ofdmModel(labState);
  return `<div class="lab-head"><h2>${icon('waves',20)}子载波如何合成一个符号？</h2><button data-reset>${icon('reset',16)}重置</button></div>
    <div class="of-settings">
      ${choices('he','20 MHz',['802.11a','Wi-Fi 6 · HE'],1)}
      <div class="of-offset">
        <label for="of-offset">频率偏差 <output></output></label>
        <input type="range" min="0" max="50" step="1" value="${labState.offset||0}" id="of-offset" aria-label="频率偏差，占子载波间隔的百分比">
        <button data-choice="detune" data-value="0">对齐</button>
        <button data-choice="detune" data-value="1">偏移 ¼</button>
      </div>
    </div>
    <div class="drawing of-board">
      <div class="of-title"><b>点选子载波，观察合成波形</b><button data-solo></button></div>
      <div class="of-tones" role="group" aria-label="切换各路子载波">${ofdmTones(m)}</div>
      <div class="of-graphs">${ofdmFigures(m)}</div>
    </div>
    <div class="of-result" aria-live="polite">${ofdmResult(m)}</div>
    <details class="of-method"><summary>图中的波形是怎样计算的？${icon('down',15)}</summary>
      <p>横向画出一个有效符号，不含 GI。取 k = 5，用 3～7 个周期的等幅、同初相正弦波表示五路相邻子载波，合成波为各路瞬时值之和。幅度按单个正弦波的峰值归一化。实际数据符号的幅度和相位会随调制而变。</p>
      <p>子载波间隔 Δf = 1 / 有效符号时长。频谱采用矩形时间窗对应的理想 sinc 幅度曲线。泄漏百分比只计 k 在右邻频点的功率与自身理想峰值功率之比。20 MHz 下，HE 使用 234 个数据子载波和 8 个导频，802.11a 使用 48 个数据子载波和 4 个导频。</p>
    </details>`;
}
function markOfdmSample(root,m) {
  const input=root.querySelector('[data-probe]');
  const t=Number(input.value)/1000;
  const x=400*t, a=m.wave(t);
  const dot=root.querySelector('.of-dot');
  dot.setAttribute('cx',x);
  dot.setAttribute('cy',83-a*15);
  root.querySelector('.of-cursor').setAttribute('d',`M${x} 0V166`);
  const label=`${(t*m.useful).toFixed(2)} μs · 幅度 ${a.toFixed(2)}`;
  root.querySelector('.of-sample').textContent=label;
  input.setAttribute('aria-valuetext',label);
}
function paintOfdm(root,redraw=true) {
  const m=ofdmModel(labState);
  if (redraw) {
    root.querySelector('.of-graphs').innerHTML=ofdmFigures(m);
    root.querySelector('.of-result').innerHTML=ofdmResult(m);
    root.querySelectorAll('[data-tone]').forEach((el,i)=>{
      el.setAttribute('aria-pressed',ofdmActive(m.mask,i));
      el.querySelector('path').setAttribute('d',ofdmPath(132,t=>112*t,t=>15-11*m.tone(i,t)));
    });
  }
  const offset=labState.offset||0;
  root.querySelector('[data-solo]').textContent=m.mask===31?'只看 k':'全部开启';
  root.querySelectorAll('[data-choice=he]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.value)===m.he));
  root.querySelectorAll('[data-choice=detune]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.value)*25===offset));
  root.querySelector('#of-offset').value=offset;
  const label=`${offset}% Δf · ${(m.spacing*m.delta).toFixed(2)} kHz`;
  root.querySelector('.of-offset output').textContent=label;
  root.querySelector('#of-offset').setAttribute('aria-valuetext',label);
  markOfdmSample(root,m);
}
function changeOfdm(button) {
  const {tone,choice,value,solo}=button.dataset;
  if (tone!==undefined) labState.mask=(labState.mask??31)^(1<<Number(tone));
  else if (solo!==undefined) labState.mask=(labState.mask??31)===31?4:31;
  else if (choice==='he') labState.he=Number(value);
  else if (choice==='detune') labState.offset=Number(value)*25;
  else return;
  paintOfdm(button.closest('.lab'));
}
document.addEventListener('input',e=>{
  const input=e.target;
  if (input.id==='of-offset') {
    labState.offset=Number(input.value);
    paintOfdm(input.closest('.lab'));
  } else if (input.matches('[data-probe]')) {
    labState.probe=Number(input.value);
    markOfdmSample(input.closest('.lab'),ofdmModel(labState));
  }
});
