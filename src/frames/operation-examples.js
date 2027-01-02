// Read the advertised operating parameters separately from a data PPDU.
// Preserve public variant order. Other lessons select by field values, not by button position.
const acsSamples=[
  {label:'颜色 7',color:7},{label:'颜色 11',color:11},{label:'禁用颜色',color:11,disabled:true},
  {label:'环境 A',environment:0},{label:'环境 B',environment:1},{label:'环境 C',environment:2}
];
function acsColorBeacon(color,disabled=false){
  const variant=acsSamples.findIndex(s=>s.color===color&&!!s.disabled===disabled);
  if(variant<0)throw Error('Missing ACS color sample: '+color+', disabled='+disabled);
  return managementSample('acs',variant);
}
const operationExamples={
  bond:['HT 主信道与辅助方向',['20 MHz','36 主、40 辅','40 主、36 辅'],1,'offset'],
  band5:['5 GHz 主信道',['CH 36','CH 40'],0,'primary'],
  dual:['同名网络的信道与地址',['2.4 GHz','5 GHz'],0,'primary'],
  dfs:['同一主信道上的带宽变化',['80 MHz','160 MHz'],1,'seg1'],
  wide:['VHT 中心段的不同写法',['80 MHz','160 MHz','160 MHz 旧写法','80 + 80 MHz'],1,'seg1'],
  psc:['6 GHz 主信道与 PSC',['主信道 5','主信道 9'],0,'primary'],
  band6:['6 GHz 工作信道',['20 MHz','80 MHz','160 MHz'],1,'heWidth'],
  bw320:['从 HE 到 EHT 的中心段',['160 MHz','320 MHz','320 MHz 打孔'],1,'eht1'],
  acs:['核对选频后的信标',acsSamples.map(s=>s.label),acsSamples.findIndex(s=>s.environment===0),'color'],
  mbssid:['非发送配置与 BSSID 索引',['独立通告','附一个配置','附两个配置'],2,'index1'],
  mlo:['链路地址和多链路设备地址',['链路 0','链路 1','不含 EML 能力','EMLSR 位为零'],0,'mld']
};
const linuxTree='https://github.com/torvalds/linux/blob/v6.12/';
const linuxChannel=linuxTree+'net/mac80211/util.c';
function operationSources(id) {
  if(id==='mlo') return {'Basic Multi-Link · 可选字段':wlanSource+'#L4943-L5024','Link ID 定位':wlanSource+'#L5081-L5101'};
  if(id==='mbssid') return {'Linux 6.12 · 配置解析':linuxTree+'net/wireless/scan.c#L2433-L2530','BSSID 地址计算':linuxTree+'include/net/cfg80211.h#L7304-L7322'};
  if(['acs','psc','band6','bw320'].includes(id)) return {
    ...(id==='acs'?{'DS Parameter Set · 当前信道':dissector+'#L48435-L48438'}:{}),
    'HE Operation 结构':wlanSource+'#L2142-L2155','BSS 颜色与 6 GHz 信息':wlanSource+'#L2748-L2788','6 GHz 中心段':linuxChannel+'#L2795-L2826',
    ...(id==='bw320'?{'EHT 字段 · 源码注释引 D2.0':wlanSource+'#L2311-L2342','EHT 基本 MCS 与 NSS':wlanSource+'#L2207-L2242','中心段计算':linuxChannel+'#L2873-L2899','打孔组合':linuxTree+'net/wireless/chan.c#L63-L123'}:{})
  };
  return {'HT Operation':wlanSource+'#L1911-L1925',...(['wide','dfs'].includes(id)?{'VHT 带宽与中心段':linuxChannel+'#L2709-L2747'}:{})};
}
function networkFields(add,id,v) {
  if(id==='mbssid') {
    if(!v) return ['仅看见 Studio','本例中没有 IE 71。仅凭一帧不能排除其他信道、独立信标或其他周期中的配置。'];
    const names=['Guest','IoT'].slice(0,v);
    const size=names.reduce((n,s)=>n+13+s.length,1);
    add('多 BSSID','ie','Multiple BSSID · ID / Length',[71,size],`ID 71，内容共 ${size} B，包括指示值和 ${v} 个子元素。`,byOrder);
    add('多 BSSID','indicator','Max BSSID Indicator',[2],'n = 2，最多可用 2² = 4 个地址位置，含发送 BSSID。它不直接给出本帧配置个数。',oneByte);
    names.forEach((name,i)=>{
      const k=i+1,g='配置 '+k;
      add(g,'profile'+k,'Nontransmitted BSSID Profile',[0,11+name.length],'子元素编号 0。其内容包含能力、SSID 和索引元素，长度不含本子元素头。',byOrder);
      add(g,'cap'+k,'Nontransmitted BSSID Capability',[83,2,1,0],'ID 83，长 2 B，能力值 0x0001 仅置 ESS。每个非发送配置单独给出。',byOrder);
      add(g,'ssid'+k,'SSID',[0,name.length,...Array.from(name,c=>c.charCodeAt(0))],`ID 0，长度 ${name.length} B，名称 ${name}，覆盖外层 Studio。`,byOrder);
      add(g,'index'+k,'Multiple BSSID-Index',[85,3,k,3,0],`ID 85，内容依次是索引 ${k}、DTIM 周期 3 和计数 0。发送 BSSID 末尾为 01，低两位 (1 + ${k}) mod 4 = ${k+1}，其余位不变。`,byOrder);
    });
    return [`${1+v} 个 BSS`,`同一个发送地址还通告了 ${names.join('、')}。按配置覆盖和继承规则还原，不能把外层所有字段原样复制。这里未模拟跨周期 EMA。`];
  }
  const g='多链路',eml=v!==2,n=1+6+1+1+(eml?2:0)+2,link=v===1?1:0;
  add(g,'ie','Multi-Link · ID / Length / Ext',[255,n+3,107],'ID 255，扩展 ID 107。内容包括扩展编号、两字节控制和公共信息。省略逐链路配置。',byOrder);
  add(g,'ctrl','Multi-Link Control',[eml?176:48,1],`B0–2 为 0，Basic 类型。B4、B5、B8 分别指示链路编号、BSS 参数变化计数和 MLD 能力。B7 = ${+eml}，${eml?'携带':'省去'} EML 能力。`);
  add(g,'len','Common Info Length',[n],`公共信息 ${n} B，含长度字节本身。去掉 EML 能力会让后面的字段提前 2 B。`,oneByte);
  add(g,'mld','MLD MAC Address',[2,0,0,0,1,0],'这 6 B 标识同一多链路设备。切换到另一链路，比较变化的外层 BSSID 和不变的 MLD 地址。',byOrder);
  add(g,'link','Link ID Info',[link],`低四位为链路编号 ${link}，高四位置零。编号未指定频段。`,oneByte);
  add(g,'counter','BSS Parameters Change Count',[4],'示例变化计数为 4，供终端比较配置更新。它不代表链路数量。',oneByte);
  if(eml) add(g,'eml','EML Capabilities',[v===3?0:1,0],`B0 为 ${+(v!==3)}，${v===3?'没有通告 EMLSR 支持':'通告 EMLSR 支持'}。其他位为 0。还需对端能力、模式通知和所选链路的活动记录。`);
  add(g,'mldcap','MLD Capabilities and Operations',[1,0],'低四位的最大同时链路数编码为 1，按加一读得 2。其余位在本例中置零。不能凭此认定任意一对链路都可同时收发。');
  return ['链路 '+link,['同一 MLD 的第一份信标。切换链路 1，跟踪地址和 Link ID。','BSSID 已改变，MLD 地址保持一致。要判断是否确实并发，还需比较两条链路上的数据时刻。','B7 为 0，EML 字段未出现。不能从它的原偏移处读出支持位。','EML 字段存在，支持位为 0。与省略字段相比，长度仍增加 2 B。'][v]];
}
function beaconGuide(add,id,v) {
  if(id==='acs'&&acsSamples[v].environment!=null){
    const {channel,busy}=acsChoice(acsSamples[v].environment);
    add('工作信道','dsHead','DS Parameter Set · ID / Length',[3,1],'元素 3 的内容为一个字节，给出当前信道编号。',byOrder);
    Object.assign(add('工作信道','dsChannel','Current Channel',[channel],
      '2.4 GHz 信标通告 CH '+channel+'。接收端还应核对同一 BSSID 的实际收帧信道。',oneByte),{cn:'当前信道',filter:'wlan.ds.current_channel'});
    return ['通告 CH '+channel,'按参数实验的 ACS 示意，最低忙时占比为 '+busy+'%。信标 03 01 '+frameHex(channel)+' 只能核对通告。选频原因来自扫描日志，颜色也不能说明选了哪条信道。'];
  }
  if(id==='mlo'||id==='mbssid') return networkFields(add,id,v);
  if(['acs','psc','band6','bw320'].includes(id)) return heFields(add,id,v);
  return htFields(add,id,v);
}
function heFields(add,id,v) {
  const six=id!=='acs',eht=id==='bw320';
  const {color,disabled=false}=six?{color:7}:acsSamples[v];
  const g='HE 工作信息';
  add(g,'he','HE Operation · ID / Length / Ext',[255,six?12:7,36],`扩展 ID 36。长度含扩展编号本身${six?'及末尾 5 B 的 6 GHz 信息':'，这里未附 6 GHz 信息'}。`,byOrder);
  add(g,'params','HE Operation Parameters',[240,63,six?2:0],`B4–13 取 1023，B14、B15 为 0，跳过 VHT 和共址 BSS 信息。B17 = ${+six}，${six?'基本速率集之后再读 5 B':'本例没有 6 GHz 子字段'}。其他位置零。`);
  add(g,'color','BSS Color Information',[color+(disabled?128:0)],`B0–5 是颜色 ${color}，B6 部分颜色标志为 0。B7 禁用位为 ${+disabled}，${disabled?'不能按该颜色判断异色复用。':'还需在 HE 前导中观察实际收发。'}`,oneByte);
  add(g,'basic','Basic HE-MCS and NSS Set',[252,255],'低两位为 0，本例要求一流 MCS 0～7。其余两位一组取 3，未列入基本要求。');
  if(!six) return [disabled?'颜色已禁用':'颜色 '+color,disabled?'低六位仍为 '+color+'。先看禁用位，再决定能否使用这个值。':'假设本地颜色为 7。'+(color!==7?'邻居通告不同颜色，还需核对 HE 前导、接收功率、门限和发射约束。':'同色可能来自本 BSS，也可能是邻居颜色冲突。')];
  const p=id==='psc'&&v?9:5;
  const width=eht?3:id==='psc'?2:[0,2,3][v],seg0=width===0?p:7,seg1=width===3?15:0;
  const h='6 GHz 信息';
  add(h,'primary','Primary Channel',[p],`主 20 MHz 为 CH ${p}（${5950+5*p} MHz）。${p===5?'满足':'不满足'} 5 + 16 × n 的 PSC 规律，帧中没有额外 PSC 开关。`,oneByte);
  add(h,'heWidth','Control',[width],`B0–1 取 ${width}，本例对应 ${20*2**width} MHz。取 3 时还要比较中心段。B2 未置重复信标，B3–5 监管信息取 0，不能据此推定当地许可。`,oneByte);
  add(h,'he0','CCFS0',[seg0],`CH ${seg0} 为${width===3?'主 80 MHz':'该频块'}中心，中心频率 ${5950+5*seg0} MHz。`,oneByte);
  add(h,'he1','CCFS1',[seg1],seg1?'CH 15 与 CH 7 相差 8，指向连续 160 MHz 的中心。':'此处填 0，示例仅用第一个中心。',oneByte);
  add(h,'minRate','Minimum Rate',[6],'按 1 Mbps 为单位读取，值 6。它不表示当前数据帧使用 6 Mbps。',oneByte);
  if(!eht) return ['CH '+p+' · '+20*2**width+' MHz',id==='psc'?'改变主信道，检查是否满足 PSC 编号规律。两次的整块中心都为 CH 7。':'从 B17 判断可选字段存在，再合读主信道、宽度和两个中心段。附加 IE 和具体地区条件已省略。'];
  const punctured=v===2,t='EHT 工作信息',center=v?31:15;
  add(t,'eht','EHT Operation · ID / Length / Ext',[255,punctured?11:9,106],'扩展 ID 106。本例带工作信息，另带禁用位图时元素长度再增加 2 B。',byOrder);
  add(t,'flags','EHT Operation Parameters',[punctured?3:1],`B0 为 1，存在 3 B 工作信息。B1 为 ${+punctured}，${punctured?'再读 2 B 禁用位图。':'不再读取位图。'}其他位置零。`,oneByte);
  add(t,'ehtBasic','Basic EHT-MCS and NSS Set',[17,0,0,0],'4 B 分别对应 MCS 0～7、8～9、10～11 和 12～13。首字节低、高四位各为 1，本例基本集合只列首档收发各一流。',byOrder);
  add(t,'ehtWidth','Control',[v?4:3],`B0–2 为 ${v?4:3}，对应 ${v?320:160} MHz。高五位在此为 0。`,oneByte);
  add(t,'eht0','EHT CCFS0',[v?15:7],`主 ${v?160:80} MHz 的中心编号。这里比整块中心低 ${v?16:8}。`,oneByte);
  add(t,'eht1','EHT CCFS1',[center],`整块中心 CH ${center}，即 5950 + 5 × ${center} = ${5950+5*center} MHz。`,oneByte);
  if(punctured) add(t,'bitmap','Disabled Subchannel Bitmap',[0,192],'从低频到高频，每位对应 20 MHz。0xc000 置 B14、B15，排除 CH 57 与 61。主信道 CH 5 的 B1 保持为 0。');
  return [v?'320 MHz':'160 MHz',punctured?'名义宽度不变，剩 14 × 20 = 280 MHz 频谱。不能由此推断每次发送的有效吞吐量。':v?'HE 部分仍指向主 160 MHz。继续读 EHT 的宽度码 4 和中心 CH 31 才能识别整块。':'两个元素都指向 160 MHz。改看 320 MHz 时，注意 HE 部分保持不变。'];
}
function htFields(add,id,v) {
  const wide=id==='wide'||id==='dfs';
  const p=id==='dual'&&!v?6:(id==='bond'&&v===2||id==='band5'&&v)?40:36;
  const offset=wide||id==='bond'&&v?(p===36?1:3):0;
  const g='HT 工作信息',freq=(p===6?2407:5000)+5*p;
  add(g,'ht','HT Operation · ID / Length',[61,22],'ID 61，长度 22 B。它描述 BSS 工作方式，和设备的 HT 能力元素分开。',byOrder);
  add(g,'primary','Primary Channel',[p],`主信道 CH ${p}。在本例 ${p===6?'2.4':'5'} GHz 频段，中心为 ${freq} MHz。`,oneByte);
  add(g,'offset','HT Operation Information · 1',[offset?offset+4:0],`B0–1 为 ${offset}，${offset?'辅助信道在'+(offset===1?'上':'下')+'方的 CH '+(p===36?40:36):'无辅助信道'}。2 保留。B2 = ${+!!offset}，${offset?'允许更宽的工作方式':'仅用 20 MHz'}。B3–7 本例清零。`,oneByte);
  add(g,'htInfo','HT Operation Information · 2 / 3',[0,0,0,0],'两个 16 位子集在此置零。第一个子集 B0–1 的 HT 保护模式为 0。');
  add(g,'basic','Basic HT-MCS Set',[255,...Array(15).fill(0)],'首字节 B0–7 置位，示例要求 MCS 0～7。后面各字节为零。实际选速要看数据帧。',byOrder);
  if(!wide) return ['主信道 CH '+p,id==='dual'?'两个信标的 SSID 同为 Studio。比较 Address 3 与主信道，分别识别两个 BSS。':offset?'两条 20 MHz 信道的中心编号平均为 38。对调主辅不会改变 5190 MHz 的整块中心。':'当前仅通告 20 MHz。要判断是否曾经动态降宽，还需要前后的数据帧。'];
  const [width,seg0,seg1]=[[1,42,0],[1,42,50],[2,50,0],[1,42,106]][v];
  const title=['80 MHz','160 MHz','160 MHz','80 + 80 MHz'][v];
  const h='VHT 工作信息';
  add(h,'vht','VHT Operation · ID / Length',[192,5],'ID 192，内容 5 B。在本例中先按 HT Operation 找主信道，再按 VHT 找宽度。',byOrder);
  add(h,'width','Channel Width',[width],width===1?'取 1 时还要看两个中心段。在本例的新写法中，它不能单独证明只有 80 MHz。':'这里用旧写法，2 直接表示连续 160 MHz。',oneByte);
  add(h,'seg0','Center Frequency Segment 0',[seg0],`CH ${seg0} = ${5000+5*seg0} MHz，指向${v===2?'整块 160':'主 80'} MHz 的中心。`,oneByte);
  add(h,'seg1','Center Frequency Segment 1',[seg1],['0 表示本例不另给第二个中心。宽度 1 与该值合读为 80 MHz。','50 与 42 相差 8。CH 50 是连续 160 MHz 的中心，频率为 5250 MHz。','旧写法把整块中心写入段 0，段 1 在本例中填零。','106 与 42 相差 64，大于 8。本例第二段在 CH 100～112，与主 80 MHz 不连续。'][v],oneByte);
  add(h,'vhtBasic','Basic VHT-MCS and NSS Set',[252,255],'每条流按两位读。最低两位为 0，要求一流 MCS 0～7。其他各对为 3，未列入基本要求。');
  return [title,id==='dfs'?(v?'带宽扩展至 CH 52～64。本例监管条件下还须检查 DFS 和 CAC 记录，信标只能证明通告的信道配置。':'使用 CH 36～48，本例未覆盖需要 DFS 的子信道。'):['段 1 为 0，段 0 直接给出 80 MHz 中心。','段 1 与段 0 相差 8。与旧写法对照，实际覆盖范围相同。','段 0 改写为 CH 50，带宽码从 1 变为 2。仍覆盖 CH 36～64。','两个 80 MHz 频块分离。是否支持该组合还取决于双方能力与当地频谱规则。'][v]];
}
