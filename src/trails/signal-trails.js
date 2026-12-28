const modulationRefs={'IEEE 802.11-2007 · 表 18-12～14':'https://people.iith.ac.in/tbr/teaching/docs/802.11-2007.pdf#page=724','IEEE 802.11b-1999 · 码字公式':'https://simson.net/ref/1999/802.11b-1999.pdf#page=50','Barker 序列与同步':'https://pmc.ncbi.nlm.nih.gov/articles/PMC6767237/'};
function cckSymbol(bits,odd) {
  // Work in quarter turns. d0 is first in time, not the MSB of a printed hex byte.
  const pair=i=>2*Number(bits[i])+Number(bits[i+1]);
  const a=([0,1,3,2][pair(0)]+2*Number(odd))%4;
  const [b,c,d]=bits.length===4?[1+2*bits[2],0,2*bits[3]]:[pair(2),pair(4),pair(6)];
  return {phases:[a,b,c,d],chips:[a+b+c+d,a+c+d,a+b+d,a+d+2,a+b+c,a+c,a+b+2,a].map(k=>k%4)};
}
function spreadTrail(mode,condition=0) {
  const s=trailStep,modes=['DSSS 解扩','5.5 Mbps CCK','11 Mbps CCK'];
  const common={modes,condition,calculation:true,refs:modulationRefs};
  if(!mode) {
    const ref=[1,-1,1,1,-1,1,1,1,-1,-1,-1],sign=condition===1?1:-1;
    const received=ref.map((_,i)=>sign*(ref[i-(condition===2?1:0)]||0));
    const sum=received.reduce((v,y,i)=>v+y*ref[i],0);
    const cells=list=>list.map(n=>[n>0?'+':n?'−':'0',1,n>0?'yes':n?'':'skip']);
    return {...common,conditions:['相位翻转','相位不变','错开一码片'],sum,
      scope:'1 Mbps DBPSK，上一符号相关值固定为 +11。图按发送顺序从左向右读。',
      figure:trailStrips([['本地序列',cells(ref)],['接收采样',cells(received)]]),
      steps:[s('扩频','发送端','11 码片','11 Mchip/s，每码片约 90.91 ns。上一符号为正极性，本轮根据输入保持或反转整串 Barker 码。'),
        s('求相关','接收端','相关和 '+sum,`将两行对应位置相乘，再将 11 项相加。${condition===2?'错开一位，窗外按零处理，十个非零乘积相互抵消。':'全部乘积为 '+sign+'，合计 '+sum+'。'}`),
        s('判决','差分检测',sum===0?'重新同步':'比特 '+Number(sum<0),sum===0?'没有相关峰，不能由零值猜测比特。':'比较相邻符号的相关极性。正负相反判 1，保持不变判 0。',null,'',!sum)],
      result:sum?'单独看一串码片的正负无法排除整体相位翻转。比较相邻符号才能得到本例的信息位。':'码片内容没有改变。接收窗口错位就足以失去本次判决。',
      limit:'仅算离散基带采样。错位时假定相邻区间静默，未模拟脉冲成形、噪声和真实射频波形。'};
  }
  const bits=(condition===2?'01101100':'01001100').slice(0,mode===1?4:8);
  const {phases,chips}=cckSymbol(bits,condition===1);
  const names=['1','j','−1','−j'],values=chips.map(i=>names[i]);
  return {...common,conditions:['偶数符号','奇数符号','翻转 d2'],phases,chips,
    scope:'CCK · 前一符号的 φ₁ 为 0。相位以 90° 为单位，按 d0 到末位输入。',
    figure:trailStrips([['输入位',[...bits].map((v,i)=>[v,1,i<2?'yes':''])],['相位',phases.map((v,i)=>['φ'+(i+1)+' = '+v])],['八码片',values.map((v,i)=>[v,1,i===3||i===6?'no':'yes'])]]),
    steps:[s('差分相位','d0、d1 = 01','φ₁ = '+phases[0]+' × 90°','首对 01 增加 90°，奇数序号再加 180°。符号编号从 0 开始。改变奇偶性会反转整组码片。'),
      s('码字相位','d2 起',phases.slice(1).join(' / '),mode===1?'以 90° 为单位，φ₂ = 1 + 2d2，φ₃ = 0，φ₄ = 2d3。':'余下三对各自按 00、01、10、11 映射为 0、1、2、3 个直角。这里采用二进制顺序。'),
      s('生成码片','c0 → c7',values.join(' '),'设 a、b、c、d 依次为四个相位。八项为 a+b+c+d、a+c+d、a+b+d、a+d+2、a+b+c、a+c、a+b+2、a。各项模 4 后查 1、j、−1、−j。斜纹两项额外反相。'),
      s('核对速率','11 Mchip/s',1.375*bits.length+' Mbps',`每符号 8 码片，11 ÷ 8 = 1.375 Msym/s。乘每符号 ${bits.length} 位。`)],
    result:'改变 d2 对比哪些码片翻转。输入是信息位，输出是复数基带码片，j 表示正交方向。',
    limit:'本例只算单个符号，参考相位固定，未模拟扰码、整帧的差分累积和接收机噪声。'};
}
function leakageTrail(mode,condition=1) {
  const delta=[0,0.25,0.5][condition],n=64;
  const bins=Array.from({length:n},(_,k)=>{
    let re=0,im=0;
    for(let i=0;i<n;i++) {
      const a=2*Math.PI*i/n,weight=mode?(1-Math.cos(a))/2:1;
      re+=weight*Math.cos(a*(delta-k));
      im+=weight*Math.sin(a*(delta-k));
    }
    return re*re+im*im;
  });
  const total=bins.reduce((a,b)=>a+b,0),power=bins.map(p=>100*p/total),khz=delta*312.5;
  const bars=[-3,-2,-1,0,1,2,3].map(k=>{
    const v=power[(k+n)%n];
    return `<div><span>${v.toFixed(1)}</span><div><i style="height:${v}%"></i></div><b>${k>0?'+':''}${k}</b></div>`;
  }).join('');
  const s=trailStep;
  return {modes:['矩形观察窗','周期 Hann 窗'],conditions:['无频偏','偏 1/4 格','偏半格'],condition,calculation:true,power,
    scope:'20 MHz · 64 点单音实验，横轴为相对频格，纵轴为各格功率占比（%）。',
    figure:`<div class="trail-bins">${bars}</div>`,
    steps:[s('定频格','单个有效符号','312.5 kHz','采样率 20 MHz 除以 64。有效时长为 3.2 μs。相对频格 0 指选中的数据载波，并非实际直流载波。'),
      s('加频偏','接收机',khz+' kHz',`第 n 个样点相位为 2π × ${delta} × n / 64。${mode?'再乘 0.5 − 0.5 cos(2πn/64)。':'矩形窗的 64 个样点权重都为 1。'}`),
      s('读相邻格','64 点 DFT','右邻 '+power[1].toFixed(2)+'%','对每个 k，将样点乘 exp(−j2πkn/64) 后求和。幅度平方除以全部 64 格的功率和。图只列中心附近七格。')],
    result:`目标格占 ${power[0].toFixed(2)}%，其余格合计 ${(100-power[0]).toFixed(2)}%。${mode?'Hann 窗会拓宽主瓣，零频偏也可能占用邻格。':'频偏为零且同步时，本例能量集中在目标格。'}`,
    limit:'这里改变接收分析窗，与发射端循环扩展和加窗不同。单音只示意干扰来源，不由图推算整包误码率。',
    refs:{'MathWorks · OFDM':'https://www.mathworks.com/help/wireless-hdl/ug/intro-custom-ofdm.html','周期 Hann 窗':'https://www.mathworks.com/help/signal/ref/hann.html'}};
}
function cornerDecision(m,angle){
  const edge=Math.sqrt(m)-1,scale=Math.sqrt(2*(m-1)/3);
  const a=angle*Math.PI/180;
  const x=edge*(Math.cos(a)-Math.sin(a)),y=edge*(Math.cos(a)+Math.sin(a));
  const chosen=Math.max(-edge,Math.min(edge,edge+2*Math.round((x-edge)/2)));
  return {x,y,edge,scale,chosen,wrong:chosen!==edge,margin:1/scale};
}
function evmTrail(mode,condition=1) {
  const levels=[64,256,1024,4096],m=levels[mode],angle=[0,2,5][condition],a=angle*Math.PI/180;
  const {edge,scale,x,y,chosen,wrong,margin}=cornerDecision(m,angle);
  const error=Math.hypot(x-edge,y-edge)/scale,evm=200*Math.abs(Math.sin(a/2));
  const f=v=>v.toFixed(3),s=trailStep,pt=(x,y)=>[211+17*(x-edge),94-17*(y-edge)];
  const [rx,ry]=pt(x,y);
  const dots=Array.from({length:16},(_,i)=>{
    const [cx,cy]=pt(edge-2*(i%4),edge-2*Math.floor(i/4));
    return `<circle cx="${cx}" cy="${cy}" r="3" fill="#77837f"/>`;
  }).join('');
  const chart=`<svg class="trail-evm" viewBox="0 0 300 210" role="img" aria-label="星座右上角放大，偏转 ${angle} 度，${wrong?'跨过':'未跨过'} 判决边界">
    <path d="M194 12V204M160 12V204M126 12V204M74 111H282M74 145H282M74 179H282" stroke="#b3bcb5" stroke-dasharray="4 4"/>
    ${dots}<circle cx="211" cy="94" r="7" fill="none" stroke="#127462" stroke-width="2"/>
    <path d="M211 94L${rx} ${ry}" stroke="#b43c0c" stroke-width="2"/><circle cx="${rx}" cy="${ry}" r="4" fill="#b43c0c"/>
    <text x="9" y="39" fill="#127462">○ 参考点</text><text x="9" y="62" fill="#b43c0c">● 接收点</text><text x="9" y="85" fill="#626461">┄ 边界</text></svg>`;
  return {modes:levels.map(v=>v+'-QAM'),conditions:['无偏转','偏转 2°','偏转 5°'],condition,calculation:true,margin,evm,wrong,
    scope:'比较同一相位误差。图放大右上角 4 × 4 个参考点，各图按自身格距放大。',
    figure:chart+trailReadings([['半格距离',f(margin)],['整图 RMS EVM',evm.toFixed(2)+'%'],['角点判决',wrong?'越界':'正确']]),
    steps:[s('归一化','等概率方形星座',Math.log2(m)+' bit / 点',`每轴取奇数 ±1 到 ±${edge}，平均功率为 2 × (${m} − 1) / 3。各坐标除以其平方根 ${f(scale)}，半格距离变为 ${f(margin)}。`),
      s('加相位误差','右上角点',angle+'°',`原坐标为 (${edge}, ${edge})。绕原点旋转后为 (${f(x)}, ${f(y)})。两者再除以 ${f(scale)}，该点误差长度为 ${f(error)}。`),
      s('最近点判决','看左侧边界',wrong?'选错点':'仍是原点位',`未归一化时，横坐标边界为 ${edge-1}，收到 ${f(x)}，最近横坐标为 ${chosen}。纵坐标仍选最上排。`,null,'',wrong),
      s('整图统计','RMS EVM',evm.toFixed(2)+'%','所有点统一旋转 θ。误差功率和除以参考功率和再开方，得到 2|sin(θ/2)|。只看角点误差不能代替整图 RMS。')],
    result:'本过程固定 '+m+'-QAM。统一旋转时，各阶整图 EVM 相同。上方参数实验可在同一误差下比较四种阶数的判决。',
    limit:'只加入统一残余相位，不做相位跟踪、随机噪声或信道编码。单点判决不等于实际误包率。',
    refs:{'MathWorks · EVM 归一化':'https://www.mathworks.com/help/comm/ref/evmmeasurement.html','方形 QAM':'https://www.mathworks.com/help/comm/ref/qammod.html'}};
}
