function matrixTrail(mode,condition=0) {
  const s=trailStep,modes=['单流与分集','两流解码','能力与实际流数'];
  const refs={'MIMO · 空间复用与分集':'https://www.mathworks.com/help/comm/ug/what-is-mimo.html','Linux 6.12 · MCS 表':wlanSource+'#L1840-L1890'};
  if(mode===2){
    const limited=condition===1,actual=condition===0?2:1;
    return {modes,conditions:['双流发送','接收只支持一流','双流能力但降流'],condition,start:1,
      scope:'5 GHz · VHT 单用户。用下行观察流数，假定不使用 STBC。',
      figure:trailReadings([['AP 发送上限','2 流'],['终端接收上限',limited?'1 流':'2 流'],['本包',actual+' 流']]),
      steps:[s('发送能力','AP → 终端','Tx Map · fa ff','每流两位，最低两组均为 2，AP 可发两流。',capabilityFrame(1,0),'tx'),
        s('接收能力','终端 → AP',limited?'Rx Map · fe ff':'Rx Map · fa ff',limited?'第二组为 3，终端收不到第二流。':'前两组均为 2，双方的能力交集允许两流。',capabilityFrame(4,+limited),'rx'),
        s('实际使用','VHT 接收日志',actual+' 流',condition===2?'本次信道相关性高，发送方只用一流。能力图保持不变。':'本包恰好达到能力上限。反向要重新配对终端 Tx 与 AP Rx。')],
      result:'先判断能否并行，再核对本包的接收元数据。物理天线数量和本次流数分开记录。',
      limit:'示例省略扩展 NSS 带宽信令，不推断其他频宽的最大能力。',refs};
  }
  const single=!mode,noise=condition===2?0.2:0;
  const h=condition===0?-1:condition===1?1:0.9,det=h-1;
  const y1=0,y2=1-h+noise;
  const x2=det?(y2-y1)/det:null,x1=det?y1-x2:null;
  const f=n=>Number(n.toFixed(2));
  const weak=condition!==0;
  const readings=single?['1','0.2','0.2 / 1'][condition]:y1+' / '+f(y2);
  const value=single?condition===2?'选第二路':'仅一路':det?f(x1)+' / '+f(x2):'不可分离';
  const steps=single?[
    s('发送','一条流','x = +1','本轮只有一个独立符号。发送和接收都只有一条链时没有第二份同时观测。'),
    s('接收','幅度记录',readings,'忽略噪声时 y = h × x。第一路增益为 '+(weak?'0.2':'1')+'。'+(condition===2?'再接入增益为 1 的第二个接收分支，成为 SIMO。':'本例只有一路观测。')),
    s('选路','接收判决',value,condition===2?'选择幅度较大的第二路。接收分集增加观测，承载的仍然只有一份信息。':'幅度变小会降低相同噪声下的判决余量，不能凭增益计算吞吐量。')
  ]:[
    s('输入','两路同时发送','x₁ = 1 · x₂ = −1','实数窄带示例。第一行信道为 [1, 1]，第二行为 [1, '+h+']。两行各给出一个观测方程。'),
    s('叠加','两条接收链','y = '+readings,`y₁ = 1 − 1 = 0。y₂ = 1 − (${h}) + ${noise} = ${f(y2)}。两行系数行列式为 ${f(det)}。`),
    s('分离','解线性方程',value,det?`先算 x₂ = (y₂ − y₁) / ${f(det)}，再算 x₁ = y₁ − x₂。${noise?'第二路仅加 0.2 的扰动，恢复的幅度就发生明显偏差。':'恢复出发送的两个值。'}`:'两个方程完全相同。多组输入都能得到同一观测，不能硬拆成两流。',null,'',weak)];
  return {modes,conditions:single?['单天线','深衰落','接收分集']:['方向可分','两行相同','近似相关加噪'],condition,steps,refs,start:1,calculation:true,
    scope:'在一个子载波上观察一次收发。幅度为无量纲示例值。',det,x1,x2,
    figure:trailReadings([['发送',single?'1':'1 / −1'],['收到',readings],['接收结果',value]]),
    result:single?'再多一条接收链也不一定增加独立流数。':'系数相同会丢失独立方程。系数接近时，解出来的幅度更容易受噪声影响。',
    limit:'只取实数信道和一轮采样，不包含完整信道估计、复数预编码或真实射频误差。'};
}
function heMetadata(index) {
  const p=wireFrame(),g='Radiotap · HE',ltf=index===2?3:2;
  p.add(g,'known1','Data 1',[96,66],'低两位 0 为 HE SU。B5、6、9、14 置位，已知 MCS、DCM、STBC 和带宽。');
  p.add(g,'known2','Data 2',[6,0],'B1、2 标记 GI 和 LTF 符号数量已知。没有 Known 标志时不能单凭零取值解读。');
  p.add(g,'mcs','Data 3',[0,4],'B8～11 为 MCS 4，DCM 与 STBC 均未使用。');
  p.add(g,'other','Data 4',[0,0],'空间复用等信息未声明有效。本例保留位置，不把零作测量结论。');
  p.add(g,'timing','Data 5',[index*16+ltf*64,0],`B0～3 为 0，即 20 MHz。B4～5 为 ${index}，GI ${guardTimes[index]} μs。B6～7 取 ${ltf}，训练符号为 ${ltf===3?4:2}×。B8～10 取 0 表示 1 个 LTF 符号。`);
  p.add(g,'nsts','Data 6',[1,0],'低四位为 1。本例没有 STBC，按一条空间流计算。');
  return {...p.finish(false),wireNote:'从接收元数据的 HE 字段起算，省去 Radiotap 外层。这里没有 MAC 头和 FCS，编码也不同于空口 HE-SIG-A。'};
}
const rateModes=['GI 与 LTF','短包符号','速率试发','瓶颈与排队'];
const heReading={'HE 接收字段':'https://radiotap.org/fields/HE.html','HE SU 参数':'https://www.mathworks.com/help/wlan/ref/wlanhesuconfig.html'};
function rateTrail(mode,condition=0) {
  const s=trailStep,base={modes:rateModes,condition,refs:heReading};
  const config={bw:20,nss:1,gi:0.8,mcs:4};
  if(mode===2){
    const fast=phyRate({...config,mcs:7}).mbps,slow=phyRate(config).mbps;
    const successes=[19,12,8][condition],rssi=[-53,-66,-74][condition];
    const score=fast*successes/20,backup=slow*19/20,useFast=score>backup;
    return {...base,conditions:['高信噪比','开始重试','信号较弱'],calculation:true,start:1,score,backup,
      scope:'20 MHz · 单流 · GI 0.8 μs。两档各试 20 次。成功次数和功率为设定的观测值。',
      figure:trailReadings([['SNR',rssi+92+' dB'],['MCS 7 评分',score.toFixed(1)+' Mbps'],['MCS 4 评分',backup.toFixed(1)+' Mbps']]),
      steps:[s('读功率','终端日志',rssi+' dBm',`噪声底 −92 dBm。SNR = ${rssi} − (−92) = ${rssi+92} dB。仅记录背景，不按固定阈值决定档位。`),
        s('试发','同长度数据',successes+' / 20 成功',`MCS 7 约 ${fast.toFixed(2)} Mbps，成功 ${successes} 次。MCS 4 约 ${slow.toFixed(2)} Mbps，成功 19 次。用未舍入的速率乘各自成功比例。`),
        s('选下一档','发送端',useFast?'MCS 7':'回退 MCS 4',useFast?'高速档试发收益更高。后面继续观察确认和重试。':'高档空口速率更高，却有更多失败。下次优先试低档，并保留向上试探。')],
      result:'这次判断取决于近期交付。即使 RSSI 不变，干扰和重试比例变化也能改变结果。',
      limit:'简化评分忽略固定空口开销、平滑和多速率重试链。仅说明试发结果影响选速。',
      refs:{...heReading,'Linux Wireless · 速率控制':'https://wireless.docs.kernel.org/en/latest/en/developers/documentation/mac80211/ratecontrol/minstrel.html'}};
  }
  if(mode===3){
    const wired=[1000,100,100][condition],wireless=320,offered=240,cap=Math.min(wired,wireless),good=Math.min(offered,cap);
    const buffer=condition===2?125000:2000000,excess=(offered-good)*100000/8,queue=Math.min(buffer,excess),discard=excess-queue,delay=queue*8/(cap*1000);
    return {...base,conditions:['千兆上联','百兆上联','百兆小缓存'],calculation:true,start:1,queue,delay,discard,
      scope:'独立下载模型。起始空队列，持续 100 ms，以应用层等效速率计。1 MB = 10⁶ B。',
      figure:trailReadings([['送达速率',good+' Mbps'],['末尾积压',queue/1e6+' MB'],['排队等待',delay+' ms']]),
      steps:[s('比较上限','下载路径','上联 '+wired+' Mbps',`发送需求 240 Mbps，无线可交付 320 Mbps。端到端速率取 min(240, 320, ${wired}) = ${good} Mbps。`),
        s('累积队列','上联出口',excess+' B 待处理',`本轮多出 (${offered} − ${good}) × 100000 ÷ 8 = ${excess} B。最多容纳 ${buffer} B，超出部分 ${discard} B 被丢弃。`,null,'',!!discard),
        s('停止注入','排空缓存',delay+' ms',`${queue} × 8 ÷ (${cap} × 1000) = ${delay} ms。这里只算窗口结束时排在末尾的等待量。`)],
      result:cap<offered?'无线仍有余量。减小缓存能降低排队时间，但同一批数据可能出现丢弃。':'本例需求低于每段可用速率，不形成持续积压。',
      limit:'恒定输入、单瓶颈、先进先出，不模拟 TCP 反馈或驱动队列。上方实验可另行调整 PHY、聚合和重试。',
      refs:{'RFC 7567 · 排队与拥塞':'https://www.rfc-editor.org/rfc/rfc7567.html#section-2'}};
  }
  const giIndex=mode?0:condition,gi=guardTimes[giIndex],rate=phyRate({...config,gi}),size=mode?[85,86,1500][condition]:1500;
  const bits=16+size*8+6,count=Math.ceil(bits/rate.data),unused=count*rate.data-bits,time=count*rate.symbol;
  const packet=heMetadata(giIndex);
  return {...base,conditions:mode?['85 B','86 B','1500 B']:['0.8 μs · 2×','1.6 μs · 2×','3.2 μs · 4×'],count,unused,time,start:0,
    scope:'HE SU · 20 MHz · 单流 MCS 4。先读接收元数据，再算符号预算。',
    figure:trailReadings([['每符号',rate.data+' bit'],['理论 PHY',rate.mbps.toFixed(2)+' Mbps'],['整符号预算',time.toFixed(1)+' μs']]),
    steps:[s('读元数据','Radiotap · HE',gi+' μs GI','先查 Known，再读 Data 5。LTF 倍数用于训练，数据符号时长单独计算。此处展示接收端的描述格式。',packet,mode?'mcs':'timing'),
      s('算 PHY','单流 16-QAM 3/4',rate.mbps.toFixed(2)+' Mbps',`234 个数据音调 × 4 × 3/4 = 702 bit。除以 12.8 + ${gi} = ${rate.symbol} μs。`),
      s('补整符号','简化 BCC 预算',count+' 个符号',`16 位 SERVICE + ${size} × 8 + 6 位尾部 = ${bits} bit。⌈${bits} / 702⌉ = ${count}，剩余 ${unused} bit 的符号容量。`),
      s('核对时长','仅数据部分',time.toFixed(1)+' μs',`${count} × ${rate.symbol} μs。切到「短包符号」，比较 85 和 86 B 对整符号预算的影响。`)],
    result:mode?'85 B 恰好占 702 bit。只多一个字节也要再安排一个符号。':'数据位数相同，GI 变长会直接改变速率和时长。训练字段不再叠加到每个数据符号。',
    limit:'只算单编码器的整符号预算，不拆分前后 FEC 填充，不含前导、包扩展、争用与确认。元数据为合成片段。'};
}
function coordinationTrail(mode,condition=0) {
  const s=trailStep,base={modes:['协调分时','协调复用','尾时延'],condition,calculation:true,start:1,
    refs:{'IEEE TGbn · 工作组进展':'https://www.ieee802.org/11/Reports/tgbn_update.htm','Co-TDMA 讨论':'https://www.ieee802.org/11/email/stds-802-11-tgbn/msg00735.html','项目范围':'https://www.ieee802.org/11/PARs/P802.11bn_PAR.pdf'}};
  if(mode===2) {
    const lost=condition===2?3:0,q=tailModel(condition!==0,lost),failed=lost+q.late;
    return {...base,conditions:['均匀到达','四份迟到','三份丢失'],q,failed,
      scope:'P802.11bn 目标背景 · 固定发送 200 份。40 ms 是本例应用的截止时间。',
      figure:trailReadings([['送达均值',q.mean.toFixed(2)+' ms'],['送达 P99',q.p99+' ms'],['逾期或丢失',failed+' / 200']]),
      steps:[s('发送清单','固定分母','200 份',condition?'前 196 份各用 8 ms，末四份原本各需 108 ms。切换丢包时，末三份没有送达时间。':'全部在 10 ms 到达。按相同总数比较不同分布。'),
        s('已送达','按时延升序',q.received.length+' 份',`P95 和 P99 分别取第 ${Math.ceil(q.received.length*.95)} 和 ${Math.ceil(q.received.length*.99)} 份，读到 ${q.p95} 和 ${q.p99} ms。丢失项没有按零毫秒插入。`),
        s('应用结果','播放截止时间',failed/2+'% 未赶上',`迟到 ${q.late} 份，加上丢失 ${lost} 份。总失败数除以发送的 200 份。`)],
      result:lost?'P99 降到 8 ms，因为慢包从送达样本里消失了。未按时收到的仍有四份。':'用全部发送数复核应用结果。均值相同，尾部时延可以完全不同。',
      limit:'合成数据仅说明统计口径，截止时间与分布均非 Wi-Fi 8 的强制性能要求。'};
  }
  const overlap=mode===1,close=condition===1,cost=condition===2?900:80;
  const accepted=overlap&&close?1:2,time=cost+(overlap?600:1200);
  const score=accepted*12000/time,reference=24000/1200;
  return {...base,conditions:['可安全并发','互相干扰','协调耗时较长'],accepted,time,score,
    scope:'P802.11bn 讨论方向 · 两个 AP 各发 1500 B。按同一批业务比较，时间单位为 μs。',
    figure:trailStrips(['A','B'].map((u,i)=>['AP '+u,[['协商',cost],...(!overlap&&i?[['等',600,'skip']]:[]),[i&&accepted===1?'失败':'发送',600,i&&accepted===1?'no':'yes'],...(!overlap&&!i?[['等',600,'skip']]:[])]])),
    steps:[s('交换意向','两个 AP',cost+' μs','示例日志先确认邻居可参与，并约定可用时间。预算包括信息交换和决策。协商失败时可回到独立接入。'),
      s('安排发送','调度结果',overlap?'同时发':'分时发送',overlap?'假设协调发射功率与干扰限制后允许并发。方向或干扰估计不准时，B 的数据可能仍然丢失。':close?'两个 600 μs 的发送窗口互不重叠。若此时强行并发，示例中 B 的数据会失败。':'两个 600 μs 的发送窗口互不重叠。两条链路本可并发，分时多用 600 μs。'),
      s('核对交付','收端确认',accepted+' / 2 成功',`${accepted} × 1500 × 8 ÷ (${cost} + ${overlap?600:1200}) = ${score.toFixed(2)} Mbps。这里按收到的有效比特统计。`,null,'',accepted<2)],
    result:`本轮 ${time} μs，合计 ${score.toFixed(2)} Mbps。对照无额外协调且都成功的串行参考 ${reference} Mbps，${score>reference?'并行节省了时间。':'协调开销或失败抵消了收益。'}`,
    limit:'Co-TDMA 与 Co-SR 的教学抽象。每个窗口含简化确认预算，两行共用一次协商，图示仅反映先后关系。方案和信令仍以最终标准为准。'};
}
