// Show only selected decoded fields. A missing element has no readable subfields.
const beaconTopics = new Set(['tsf','psc','band6','bw320','rnr','fd','upr','bss','mbssid','legacy','compat','wpa2','wpa3','rsn','pmf','mlo','dfs','acs','ftm','csa','ofdma','mu']);

function csaBytes() {
  const {active,mode,target,count}=csaState();
  const bytes=[37,3,mode,target,count];
  return `<div class="csa-bytes">
    <div class="scope-line"><span>本帧 CSA · 十六进制</span><strong>${active?'5 字节':'无此元素'}</strong></div>
    <div>${['元素 ID','长度','Mode','新信道','Count'].map((label,i)=>`
      <span>${label}<b>${active?bytes[i].toString(16).toUpperCase().padStart(2,'0'):'—'}</b></span>`).join('')}
    </div>
  </div>`;
}

function ftmObservations() {
  return `<details class="ftm-sample"><summary>${icon('layers',18)}三频信标样本能说明什么？${icon('down',18)}</summary>
    <p>一组匿名空口记录中，开启应答后，2.4、5 和 6 GHz 三个 BSS 分别观察到 10、6、12 帧 Bit 70 为 1 的 Beacon。关闭应答后，对同一 2.4 GHz BSS 复测的 10 帧均为 0。</p>
    <p>这些数据说明应答能力的通告发生了变化。样本没有记录完整的测距交换，无法用它判断测距精度。上方的时间与距离均为模拟值。</p>
  </details>`;
}
function ftmBits() {
  const responder=pick('responder',1), initiator=pick('initiator',0);
  const masked=(initiator<<7)|(responder<<6);
  const roleBit=(key,bit,name,flag)=>`<button data-choice="${key}" data-value="${1-flag}" aria-pressed="${Boolean(flag)}" aria-label="切换 ${name} 位 ${bit}"><small>${bit}</small><b>${flag}</b></button>`;
  return `<div class="ftm-bits">
    <div class="scope-line"><span>第 9 字节 · 高位在左</span><strong>掩码 0xC0 后　0x${masked.toString(16).toUpperCase().padStart(2,'0')}</strong></div>
    <div class="ftm-octet">
      ${roleBit('initiator',71,'Initiator',initiator)}
      ${roleBit('responder',70,'Responder',responder)}
      ${[69,68,67,66,65,64].map(n=>`<span><small>${n}</small><b>·</b></span>`).join('')}
    </div>
    <p role="status">点选 70 或 71 可分别切换。当前 BSS ${responder?'通告':'未通告'}应答能力，${initiator?'通告':'未通告'}发起能力。其余六位省略。</p>
  </div>`;
}
function beaconView(id) {
  if (!beaconTopics.has(id)) return '';
  const switchKey = {tsf:'setting',rnr:'broadcast',fd:'mode',upr:'mode',pmf:'ap',rsn:'profile',wpa2:'auth',wpa3:'auth',
    mlo:'links',bss:'multi',mbssid:'multi',legacy:'legacy',compat:'legacy',dfs:'plan',acs:'policy',ftm:'responder',csa:'phase',
    ofdma:'randomAccess',mu:'beamformer'}[id];
  const table = (title,cols,active,rows,note,ref='bits',values=[]) => {
    const heading=(v,i)=>switchKey?`<button data-choice="${switchKey}" data-value="${values[i]??i}" aria-pressed="${active===i}" title="切换至${v}">${v}</button>`:v;
    const cell=(tag,s,i)=>`<${tag} class="${active===i?'current':''}" ${tag==='th'?'scope="col"':''}>${s}</${tag}>`;
    const link = reading[ref];
    return `<section class="beacon-box">
      <header><h2>${icon('waves',20)}Beacon 信标字段对照</h2><span>${title}</span></header>
      ${id==='ftm'?ftmBits():id==='csa'?csaBytes():''}
      <div class="field-table"><table>
        <thead><tr><th scope="col">${switchKey?'点击列名切换':'字段'}</th>${cols.map((v,i)=>cell('th',heading(v,i),i)).join('')}</tr></thead>
        <tbody>${rows.map(([label,...values])=>`<tr><th scope="row">${label}</th>${values.map((v,i)=>cell('td',v,i)).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <p>${note} <a href="${link[1]}" target="_blank" rel="noopener noreferrer">${link[0]} ${icon('external',13)}</a></p>
    </section>`;
  };
  if(id==='tsf')return table('时间同步',['50 TU','100 TU','200 TU'],pick('setting',1),[
    ['Beacon Interval','32 00','64 00','C8 00'],
    ['目标周期','51.2 ms','102.4 ms','204.8 ms'],
    ['Timestamp','8 B','8 B','8 B']
  ],'前两字节指间隔字段的低、高字节。时间戳使用微秒，实际发出时刻可能比目标时刻晚。','timeUnit');
  if (id==='ofdma') return table('HE MAC Capabilities · OFDMA RA',['未通告支持','通告支持'],pick('randomAccess',0),[
    ['OFDMA RA Support · 位 26','0','1'],
    ['第 4 字节与 0x04 按位与','0x00','0x04']
  ],'这里对照的是上行 OFDMA 随机接入（UORA）能力。终端可按竞争规则使用 AP 留出的随机接入 RU。即使位 26 为 0，AP 仍可为指定终端分配 RU。这一位不能用来判断上图的调度是否发生。','fields');
  if (id==='mu') return table('HE PHY Capabilities · 下行',['未通告支持','通告支持'],pick('beamformer',1),[
    ['MU Beamformer · 位 33','0','1'],
    ['第 5 字节与 0x02 按位与','0x00','0x02']
  ],'本表单独对照 Wi-Fi 6 接入点的下行多用户波束成形能力。位 33 为 1 也可能只调度了单用户传输。Wi-Fi 5 要另看 VHT Capabilities Info 的 MU Beamformer Capable（位 19）。这些位都不能证明上行并发。','fields');
  if (id==='csa') {
    const {phase,mode,target,anytime,count,last,active}=csaState();
    return table('Channel Switch Announcement · IE 37',['切换前','公告中','切换后'],active?1:phase===0?0:2,[
      ['信标所在信道',36,36,target],
      ['CSA · IE 37','无','携带','无'],
      ['Channel Switch Mode','—',mode,'—'],
      ['New Channel Number','—',target,'—'],
      ['Channel Switch Count','—',count??(anytime?0:'3 → 2 → 1'),'—']
    ],'元素 ID 37 写成十六进制是 25，长度 03 只计算后面三个字段。表中数值为十进制。“—”表示没有这个字段，00 表示字段存在且值为零。','csa',[0,active?phase:1,last]);
  }
  if (id==='ftm') {
    const initiator=pick('initiator',0);
    return table('Extended Capabilities · IE 127',['关闭应答','开启应答'],pick('responder',1),[
      ['FTM Responder · 位 70','0','1'],
      ['FTM Initiator · 位 71',initiator,initiator],
      ['第 9 字节与 0x40 按位与','0x00','0x40']
    ],'请对照同一 BSSID 的信标。位 70 和 71 分别表示应答和发起能力，互不替代。位 70 为 0 表示未通告应答能力，不能据此断言硬件不支持。图中假设该元素至少有 9 个数据字节。','fields');
  }
  if (id==='pmf') return table('RSN Capabilities · IE 48',['关闭','可选','必需'],pick('ap',2),[
    ['MFPC · 位 7','0','1','1'],['MFPR · 位 6','0','0','1'],['掩码 0x00C0 后','0x0000','0x0080','0x00C0']
  ],'MFPC 表示支持，MFPR 表示要求。表中仅保留这两位。改变终端能力不会改写接入点发出的信标。','fields');
  if(id==='rnr') return table('2.4 / 5 GHz 信标',['不携带','携带'],pick('broadcast',1),[
    ['Reduced Neighbor Report · IE 201','无此元素','有此元素'],['Channel Number','—','37'],['Same SSID · 位 1','—',pick('ssid',0)]
  ],'Same SSID 位于邻居的 TBTT 信息内的 BSS Parameters 字段。这里假设该字段存在。“—”代表无字段可读，和位值 0 含义不同。');
  if(id==='fd'||id==='upr') return table('接入信息从哪里来？',['仅信标','FD','UPR'],pick('mode',id==='fd'?1:2),[
    ['6 GHz Beacon 间隔','100 TU','100 TU','100 TU'],
    ['额外发送的帧','无','FILS Discovery','广播探测响应'],
    ['本例从哪一帧读完整 RSN','信标','信标','探测响应'],
    ['低频段 RNR · B5 示例','0','0','1']
  ],'位 5 指邻居 BSS Parameters 中的 Unsolicited Probe Responses Active。仅在低频段 RNR 包含该邻居和字段时才能读到。FILS Discovery 要看独立动作帧，不能通过此位判断。');
  if(['psc','band6','bw320'].includes(id)){
    const width=pick('width',id==='bw320'?3:1);
    const count=2**(width+1);
    const first=1+4*pick('offset',0)*(width===3?8:count);
    const ch=first+4*pick('primary',1);
    const psc=5 + Math.ceil((first-5)/16)*16;
    const actual=ch%16===5;
    const alternative=actual?first:psc;
    const allowed=alternative<first+4*count;
    return table('6 GHz Operation Information',['对照主信道','当前主信道'],1,[
      ['Primary Channel',allowed?alternative:'—',ch],
      ['是否属于 PSC',allowed?(actual?'否':'是'):'该频块无 PSC',actual?'是':'否'],
      ['频块中心编号',first+2*(count-1),first+2*(count-1)],
      ...(id==='bw320'?[['EHT Channel Width',width+1,width+1]]:[])
    ],'主信道来自 HE Operation（扩展 ID 36）。PSC 由信道编号推导，没有单独的开关位。'+(id==='bw320'?'EHT Operation（扩展 ID 106）的宽度值 4 表示 320 MHz。':'中心编号由图中的频块计算。'));
  }
  if (id==='bss'||id==='mbssid') {
    const n=pick('n',1)+1;
    return table('发送 BSSID 的信标',['独立发送','MBSSID'],pick('multi',id==='mbssid'?1:0),[
      ['SSID · IE 0','Studio','Studio'],['Multiple BSSID · IE 71','不携带',n>1?'携带':'无需携带'],['非发送配置数量',0,n-1]
    ],'本例采用完整配置通告。每个 BSS 仍有独立的 BSSID。普通 VAP 的启停没有一个统一的 Beacon 开关位。','eid');
  }
  if (id==='legacy'||id==='compat') return table('2.4 GHz · IE 1 / 50 / 45',['仅 OFDM','兼容 11b'],pick('legacy',1),[
    ['1 / 2 / 5.5 / 11 Mbps','不列出','列出'],['示例 1 Mbps 基本速率','—','0x82'],['示例 6 Mbps 速率','0x8C','0x0C'],
    ['HT · DSSS/CCK in 40 MHz · 位 12','示例为 0','可为 0 或 1']
  ],'速率字节低 7 位以 0.5 Mbps 为单位，最高位表示基本速率。这里假定仅 OFDM 时 6 Mbps 为基本速率，混合时为非基本速率。若有 HT Capabilities，位 12 仅描述 40 MHz 下的 DSSS/CCK 能力，不能单独判断是否支持 11b。','fields');
  if(id==='wpa2'||id==='wpa3'){
    const mode=pick('auth',id==='wpa3'?1:0);
    return table('RSN · IE 48',['WPA2','WPA3','过渡'],mode,[
      ['AKM 类型','2 · PSK','8 · SAE','2 和 8'],['MFPC / MFPR','0 / 0','1 / 1','1 / 0'],['数据保护示例','CCMP','CCMP','CCMP']
    ],'以 00:0F:AC 套件选择器为例，WPA2 一列假设关闭 PMF。这里对照不同配置的通告，6 GHz 个人口令网络只适用表中的 WPA3 一列。','security');
  }
  if(id==='rsn')return table('RSN · IE 48',['WPA2','WPA3 · A','WPA3 · B'],pick('profile',1),[
    ['AKM','PSK · 2','SAE · 8','SAE · 8'],['Pairwise','CCMP-128 · 4','CCMP-128 · 4','GCMP-256 · 9'],['Group','CCMP-128 · 4','CCMP-128 · 4','CCMP-128 · 4']
  ],'AKM 指认证和密钥管理，Pairwise 与 Group 分别保护单播和组数据。名称后是 00:0F:AC 套件类型编号，认证与数据套件分别编号。A、B 固定组数据套件，只改变单播套件。两列均为教学配置，未列全 6 GHz 或 Wi-Fi 7 的接入要求。','fields');
  if (id==='mlo') return table('接入点通告示例',['独立 AP','AP MLD'],pick('links',1),[
    ['Basic Multi-Link · 扩展 ID 107','不携带','携带'],['MLD 地址','—','包含']
  ],'这里假设接入点也随模式切换。仅终端改用单链路时，接入点仍可能通告多链路能力。实际连接的链路数要看关联协商。');
  if(id==='dfs'){
    const labels=dfsPlans.map(({primary,width})=>primary+' · '+width);
    return table('主信道 · 带宽（MHz）',labels,pick('plan',1),[
      ['主信道',...dfsPlans.map(p=>p.primary)],
      ['VHT 带宽码',1,1,1],
      ['中心段 0',...dfsPlans.map(p=>(p.range[0]+p.range[3])/2)],
      ['中心段 1',...dfsPlans.map(p=>p.width===160?(p.range[0]+p.range.at(-1))/2:0)]
    ],'这里对照参数实验中三种配置启用后的信标。主信道同为 36、带宽码同为 1 时，中心段 1 的 0 和 50 分别对应 80 和 160 MHz。信标能说明占用了哪段频率，是否检测到雷达要查路由器记录。','dfs');
  }
  const {selections,channels}=channelScenario();
  return table('2.4 GHz 选频结果',['固定','随机','ACS'],pick('policy',2),[
    ['DS Parameter Set · IE 3',...selections.map(i=>'CH '+channels[i])],['选频策略位','无','无','无']
  ],'信标能告诉终端去哪个信道。它不会记录设备如何选出这个信道。','eid');
}
