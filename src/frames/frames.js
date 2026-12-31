// Synthetic teaching fragments. Offsets, hex cells and field lengths have a
// single source of truth. Nothing here transmits, captures or reads a radio.
const fdFlags=[
  [6,'短标识','short','B6 选择 Short SSID，B0–B4 记录标识长度减 1。'],
  [12,'长度','length','B12 决定 Length 是否存在。缺失时仍按各存在位逐项读取。'],
  [5,'能力','fdcap','B5 指示 2 B FD Capability。'],
  [10,'主信道','opclass','B10 同时控制工作类别和主信道，各 1 B。'],
  [7,'配置序号','csn','B7 指示 1 B 配置序号。'],
  [8,'网络选项','ano','B8 指示 1 B 接入网络选项。'],
  [11,'安全摘要','fdrsn','B11 指示 5 B 安全摘要。'],
  [9,'中心段 1','seg','B9 指示 1 B 中心频段索引。'],
  [13,'移动域','md','B13 指示 3 B 移动域信息。']
];
const fdDefaults=0x1860;
const frameHex=n=>n.toString(16).padStart(2,'0');
const hexBytes=bytes=>bytes.map(frameHex).join(' ');
const wireLE=(n,len)=>Array.from({length:len},(_,i)=>Math.floor(n/256**i)%256);
function wifiCrc(bytes,trace) {
  let crc=0xffffffff;
  for (const octet of bytes) {
    crc^=octet;
    for(let i=0;i<8;i++){
      const low=crc&1;
      crc=(crc>>>1)^(low?0xedb88320:0);
      if(trace)trace.push({low,register:crc>>>0});
    }
  }
  return (crc^0xffffffff)>>>0;
}
function wireFrame() {
  const bytes=[],fields=[];
  function add(group,key,name,octets,note,format='低字节在前',bitBase=0) {
    fields.push({group,key,name,octets,note,format,offset:bytes.length,bitBase});
    bytes.push(...octets);
    return fields.at(-1);
  }
  function finish(showFcs) {
    const check=wifiCrc(bytes);
    if (showFcs) add('校验','fcs','FCS',wireLE(check,4),'只校验此处构造的 MAC 头和帧体。接收端重算并比对，校验失败通常丢弃。采集端可能去掉这 4 B。');
    return {bytes,fields,check};
  }
  return {add,finish,get length(){return bytes.length}};
}
function discoverySchedule(id,s) {
  const mode=s.mode??(id==='fd'?1:2),step=mode?(s.interval===0?10:20):100;
  const ticks=Array.from({length:100/step+1},(_,i)=>i*step);
  const arrival=s.arrival??37, next=Math.ceil(arrival/step)*step;
  const tick=ticks.includes(s.inspectTick)?s.inspectTick:next;
  // In this passive example FD lacks the full RSN. The selected byte sample
  // is independent of the first frame the station can actually hear.
  const kindAt=t=>t%100?(mode===1?'fd':'upr'):'beacon';
  const first=kindAt(next),ready=first==='fd'?100:next;
  return {mode,step,ticks,arrival,next,first,ready,tick,kind:kindAt(tick)};
}
function discoveryFrame(kind,tick,s={}) {
  const fd=kind==='fd',beacon=kind==='beacon',shortName=[83,116,117,100,105,111];
  const address=[2,0,0,0,0,1],one='单字节',ordered='按字节顺序';
  const {add,finish}=wireFrame();
  const head='MAC 头',fixed=fd?'公共动作':'固定参数';
  const step=s.mode===0?100:s.interval===0?10:20;
  const seq=step===100?tick/step:(4097+(tick-40)/step)%4096;
  add(head,'fc','Frame Control',[fd?208:beacon?128:80,0],`B0–1 版本 0，B2–3 类型 0 为管理帧。B4–7 子类型 ${fd?'13 表示 Action，接着读类别和动作码':beacon?'8 表示 Beacon':'5 表示 Probe Response，需从上下文判断发送原因'}。第二字节标志均为 0。`);
  add(head,'duration','Duration/ID',[0,0],'广播示例为 0 μs，不为后续应答保留额外时间。');
  add(head,'da','Address 1 · DA',Array(6).fill(255),'目的地址为广播。单看地址无法断定是主动发送，也不能判断是否漏收了请求。',ordered);
  add(head,'sa','Address 2 · SA',address,'本例 AP 的发送地址。把同一来源的帧按时间排列，再核对附近的请求。',ordered);
  add(head,'bssid','Address 3 · BSSID',address,'用于识别基本服务集。同名网络可能拥有不同的 BSSID。',ordered);
  add(head,'sequence','Sequence Control',wireLE(seq*16,2),`B4–15 为序列号 ${seq}，B0–3 分片号为 0。为方便追踪，按图中帧顺序编排示例序号，实际序号与 TU 无固定关系。`);
  const mask=(s.fdMask??fdDefaults)&0x3fe0,has=b=>Boolean(mask&(1<<b));
  const identifier=has(6)?wireLE(wifiCrc(shortName),4):shortName;
  const control=mask|(identifier.length-1);
  if (fd) {
    add(fixed,'category','Category',[4],'4 表示 Public Action。继续读动作码才能确认具体用途。',one);
    add(fixed,'action','Public Action',[34],'0x22 即十进制 34，表示 FILS Discovery。收到此帧不能推断终端将采用 FILS 认证。',one);
    add('FD 信息','control','FD Frame Control',wireLE(control,2),`0x${control.toString(16).padStart(4,'0')}。B0–4 为 ${identifier.length-1}，加 1 得 ${identifier.length} B。B6 为 ${+has(6)}。B14–15 在所示格式下保留，不追加字段。其他存在位见上方开关。`);
  }
  const timePart=fd?'FD 信息':fixed;
  add(timePart,'tsf','Timestamp',wireLE(tick*1024,8),`AP 的 TSF 时钟。示例从 0 计时，${tick} TU × 1024 = ${tick*1024} μs，未模拟争用偏移。`);
  add(timePart,'interval','Beacon Interval',[100,0],'0x0064 = 100 TU = 102.4 ms。它描述目标信标周期。额外发现帧的发送间隔需要比较连续的时间戳。');
  if (fd) {
    add('FD 信息','identifier',has(6)?'Short SSID':'SSID',identifier,has(6)?'Studio 的 6 个名称字节计算 CRC-32，得到 0x4d870280。不同名称可能有相同短标识，匹配后仍需确认完整名称。':'B6 为 0，按 B0–4 加 1 连续读取名称，解为 Studio。这里没有额外的 SSID 元素头。',has(6)?'低字节在前':ordered);
    const opts=[],put=(...args)=>opts.push(args);
    if (has(5)) put('fdcap','FD Capability',[43,16],'0x102b。B0 ESS、B1 Privacy 均为 1。B2–4 = 2 表示 80 MHz，B5–7 = 1 对应最多 2 条流。B8 保留，B9 未指示多 BSSID。B10–12 = 4 表示 HE，B13–15 = 0 表示 HE-MCS 0 最低速率编码，无法推出实际速率。');
    if (has(10)) {
      put('opclass','Operating Class',[133],'示意采用全球工作类别 133，按 6 GHz 的 80 MHz 信道解释。',one);
      put('primary','Primary Channel',[37],'主 20 MHz 信道为 37，中心频率 5950 + 5 × 37 = 6135 MHz。',one);
    }
    if (has(7)) put('csn','AP Configuration Sequence Number',[3],'示例配置序号为 3。与缓存值不同，终端应重新检查网络配置。',one);
    if (has(8)) put('ano','Access Network Options',[0],'值为 0，低四位对应私有网络，其余标志未置位。字段存在且取零，与未携带此字段不同。',one);
    if (has(11)) put('fdrsn','FD RSN Information',[192,0,132,65,0],'前 2 B 的 B6、B7 均为 1，要求且支持 PMF。后 3 B 组成 0x004184，从低到高每 6 位依次为 4、6、4、0。分别对应组数据、组管理、成对密码和 AKM 选择值。末项 0 要回到完整 RSN 查 AKM。');
    if (has(9)) put('seg','Channel Center Frequency Segment 1',[0],'本例为 0，演示字段存在时占 1 B。实际中心频段含义需结合工作带宽核对。',one);
    if (has(13)) put('md','Mobility Domain',[52,18,0],'前 2 B 为示例移动域标识 34 12，末字节 FT 能力与策略标志均为 0。是否能快速过渡还需核对双方的认证方式。',ordered);
    if (has(12)) add('FD 信息','length','Length',[opts.reduce((n,opt)=>n+opt[2].length,0)],'仅计此字节之后的 FD Information 子字段，不含本字段、前面的网络标识、后续独立 IE 和 FCS。',one);
    for (const args of opts) add('FD 可选项',...args);
  } else {
    add(fixed,'cap','Capability Information',[17,0],'0x0011。B0 ESS 与 B4 Privacy 置位，其他位为 0。FD Capability 的 Privacy 在 B1。要判断接入方式还需读取 RSN。');
    add('SSID','ssidHead','SSID · ID / Length',[0,6],'元素 ID 0，后面有 6 B 名称。Length 只计算元素内容。',ordered);
    add('SSID','identifier','SSID',shortName,'按顺序解码 ASCII 得到 Studio。名称相同无法证明是同一个 AP。',ordered);
    if (!s.omitRsn) {
      const group='RSN',suite=[0,15,172];
      add(group,'rsnHead','RSN · ID / Length',[48,26],'0x30 = 48，RSN 元素。0x1a 表示内容共 26 B，不包含这两个头字节。',ordered);
      add(group,'version','Version',[1,0],'RSN 版本为 1，后面按该格式读取套件和能力。');
      add(group,'groupCipher','Group Data Cipher',[...suite,4],'00 0f ac 是 IEEE 802.11 套件标识前缀。组数据套件类型 4 表示 CCMP-128。',ordered);
      add(group,'pairCount','Pairwise Cipher Count',[1,0],'数量 1，接着读一个 4 B 的成对密码套件选择器。');
      add(group,'pairCipher','Pairwise Cipher',[...suite,4],'单播数据可选 CCMP-128。选择器按字节顺序读取。',ordered);
      add(group,'akmCount','AKM Count',[1,0],'数量 1，后面有一个 4 B 的认证与密钥管理套件选择器。');
      add(group,'akm','AKM Suite',[...suite,8],'AKM 类型 8 表示 SAE。还需检查终端的关联请求、AP 的响应和后续密钥协商结果。',ordered);
      add(group,'pmf','RSN Capabilities',[192,0],'B6 MFPR = 1，B7 MFPC = 1。AP 支持并要求管理帧保护，终端需要兼容。');
      add(group,'pmkid','PMKID Count',[0,0],'计数为零，不读 PMKID 列表。下一字段从这两个字节之后开始。');
      add(group,'mgmtCipher','Group Management Cipher',[...suite,6],'类型 6 为 BIP-CMAC-128，用于组地址健壮管理帧的完整性保护。',ordered);
    }
  }
  return {...finish(s.includeFcs),kind,tick,control:fd?control:null};
}
const wireSources={
  'IEEE 802.11-2020 · 版本页':'https://standards.ieee.org/ieee/802.11/7028/',
  'IEEE 802.11ax-2021 · 修订页':'https://standards.ieee.org/ieee/802.11ax/7180/',
  '控制位 · 802.11-2020 图 9-900':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/88611417f21e6329aadf8f0e300392dd3738e804/src/common/ieee802_11_defs.h#2983',
  'hostapd · 组帧与长度':'https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2e360ea6dd30b6be11e31145f83993f5cebe1b9a/src/ap/beacon.c#1349',
  'Linux 6.12 · RNR 与 Short SSID':'https://github.com/torvalds/linux/blob/v6.12/net/wireless/scan.c#L518-L609',
  'Linux 6.12 · 套件编号':'https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h#L4284-L4314',
  'Cisco · 6 GHz 发现':'https://blogs.cisco.com/networking/something-new-ap-discovery-methods-for-6ghz-wi-fi-part-2'
};
function caseSources(entries) {
  return `<footer class="case-sources">${Object.entries(entries).map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ${icon('external',13)}</a>`).join('')}</footer>`;
}
const offsetLabel=f=>f.octets.length===1?String(f.offset):f.offset+'–'+(f.offset+f.octets.length-1);
function fieldPosition(field,total) {
  return `<span class="field-position" aria-hidden="true"><i style="left:${100*field.offset/total}%;width:${100*field.octets.length/total}%"></i></span>`;
}
function wireSelection(el,state) {
  const {field,byte}=el.dataset;
  state.field=field||el.value;
  state.selectedOctet=byte!==undefined?Number(byte):el.dataset.at?Number(el.dataset.at):undefined;
  state.wirePart=el.dataset.part===undefined?-1:Number(el.dataset.part);
  if(el.dataset.related)return `[data-pick="${el.dataset.related}"]`;
  if(el.dataset.pick)return `[data-pick="${el.dataset.pick}"]`;
  if(byte!==undefined) return `[data-byte="${byte}"]`;
  if(el.closest('.wire-table')) return `.wire-table [data-field="${field}"]`;
  if(el.matches('.wire-pick button')) return `.wire-pick [aria-label="${el.getAttribute('aria-label')}"]:enabled`;
  return '[data-wire-select]';
}
function positionReader(host,selector,top,keyboard) {
  const next=host.querySelector(selector)||host.querySelector('[data-wire-select]');
  if(!next)return;
  if(keyboard)next.focus({preventScroll:true});
  window.scrollBy(0,next.getBoundingClientRect().top-top);
}
function wireBits(bytes,offset,field,part) {
  const octet=bytes[offset],bits=octet.toString(2).padStart(8,'0');
  const big=field.format==='高字节在前',i=offset-field.offset;
  const start=field.bitBase+8*(big?field.octets.length-1-i:i);
  const scope=(big||field.format==='低字节在前')&&field.octets.length>1?`字段 B${start+7}–B${start}`:'单字节位号';
  return `<div class="wire-bits" role="img" aria-label="偏移 ${offset}，十六进制 ${frameHex(octet)}，二进制 ${bits}">
    <span>偏移 ${offset} · 0x${frameHex(octet)} · ${scope}</span>
    <div aria-hidden="true">${[...bits].map((bit,i)=>{
      const pos=start-field.bitBase+7-i;
      const active=part&&pos>=part.start&&pos<part.start+part.width;
      return `<span class="bit-${bit}${active?' bit-match':''}">B${7-i}<b>${bit}</b></span>`;
    }).join('')}</div>
  </div>`;
}
function wireInspector(frame,active,selectedOctet,wirePart) {
  const {fields,bytes,check,wireNote}=frame;
  const selected=fields.find(f=>f.key===active)||fields[0];
  const model=wireTreeModel(frame),row=model.rows[fields.indexOf(selected)];
  const part=row.parts[wirePart??row.prefer];
  const {key,offset,octets}=selected;
  const end=offset+octets.length;
  const showLast=['akm','akm2','groupCipher','pairCipher','mgmtCipher'].includes(key)||(key==='bitmap'&&octets.length===2)||selected.format==='高字节在前';
  const byte=selectedOctet>=offset&&selectedOctet<end?selectedOctet:part?.at??(showLast?end-1:offset);
  const data=f=>`data-field="${f.key}" aria-pressed="${f===selected}"`;
  return `<div class="wire-inspector">${wireDetails(model,selected,wirePart)}
  <details class="wire-raw"><summary>原始字节与位 · Packet Bytes · ${bytes.length} B</summary>
  <button class="wire-proof wire-return" data-wire-proof data-return-tree>${icon('field',16)}返回所选字段</button>
  <div class="wire-pick"><button data-field="${fields[fields.indexOf(selected)-1]?.key||''}" ${selected===fields[0]?'disabled':''} aria-label="上一字段">${icon('left',15)}</button>
    <select data-wire-select aria-label="按偏移定位字段">${fields.map(f=>`<option value="${f.key}" ${f===selected?'selected':''}>${offsetLabel(f)}　${f.name}</option>`).join('')}</select>
    <button data-field="${fields[fields.indexOf(selected)+1]?.key||''}" ${selected===fields.at(-1)?'disabled':''} aria-label="下一字段">${icon('right',15)}</button></div>
  <div class="wire-grid"><div class="wire-hex" role="group" aria-label="十六进制字节，行首偏移为十进制">${fields.map(f=>f.octets.map((n,i)=>`<button ${data(f)} data-byte="${f.offset+i}" ${f.offset+i===byte?'aria-current="true"':''} aria-label="偏移 ${f.offset+i}，${f.name}，0x${frameHex(n)}" title="${f.name}">${frameHex(n)}</button>`).join('')).join('')}</div>
    <section class="wire-explain" role="status"><small>${fieldPosition(selected,bytes.length)}偏移 ${offsetLabel(selected)} · ${selected.octets.length} B · ${selected.format}</small>
      <h4>${icon('field',17)}${selected.name}</h4><code>${hexBytes(selected.octets)}</code>${wireBits(bytes,byte,selected,part)}
      ${part?`<p><b>${part.cn} · B${selected.bitBase+part.start}${part.width>1?'–'+(selected.bitBase+part.start+part.width-1):''}</b>　${wireEscape(part.display.value||part.value)}</p>`:''}<p>${selected.note}</p></section>
  </div>
  <p class="wire-note">十六进制字节 · 行首为十进制偏移。${wireNote||('从 MAC 头的 0 开始。'+(fields.at(-1).key==='fcs'?'已追加合成 FCS。':`未附 FCS。若只校验这 ${bytes.length} B，帧尾为 ${hexBytes(wireLE(check,4))}。`))}</p>
  <details class="wire-table"><summary>完整字段表 · ${fields.length} 项</summary>
    <table><thead><tr><th>偏移 / B</th><th>字段与原始值</th><th>长度 / B</th></tr></thead><tbody>${fields.map(f=>`<tr><td>${offsetLabel(f)}</td><td><button ${data(f)}>${f.name}</button><code>${hexBytes(f.octets)}</code>${f===selected?`<span>${f.note}</span>`:''}</td><td>${f.octets.length}</td></tr>`).join('')}</tbody></table></details>
  </details></div>`;
}
function probeEvidence(step,tick,selection=0) {
  const trace=Array.from({length:100/step-1},(_,i)=>(i+1)*step);
  const [record,result]=[
    [`${tick} TU　广播响应`, '地址和子类型只说明这里有一帧广播探测响应。监听开始得晚或漏收了请求，也可能留下这样的记录。'],
    [trace.map(t=>t+' TU').join(' → '),`同一 BSSID 每隔 ${step} TU 都发出广播响应，连续监听期间未见匹配请求。这支持周期主动发送的判断。信标间隔仍是 100 TU。`],
    ['终端发出 Probe Request → AP 向该终端单播 Probe Response','另一组独立记录。响应地址匹配发起终端，时间紧随请求，支持应请求发送的判断。可到 BSS 页面核对两帧的地址。']
  ][selection];
  return `<section class="probe-evidence"><h4>结合前后帧判断发送原因</h4>
    <div class="wire-flags" role="group" aria-label="对照监听记录">${['只见当前帧','连续监听 100 TU','对照请求与单播'].map((label,i)=>`<button data-trace="${i}" aria-pressed="${selection===i}">${label}</button>`).join('')}</div>
    <div role="status"><strong>${record}</strong><p>${result}${selection===2?' <a href="#features/bss">对照 BSS 报文</a>':''}</p></div>
  </section>`;
}
function discoveryReader(id,s) {
  const {tick,kind,mode,step}=discoverySchedule(id,s);
  const frame=discoveryFrame(kind,tick,s);
  const fd=kind==='fd',beacon=kind==='beacon',flags=s.fdMask??fdDefaults;
  const active=s.field||(fd?'control':beacon?'interval':'akm');
  const short=flags&64,rsn=flags&2048;
  const next=frame.fields.find(f=>f.key==='fcs')?.offset??frame.bytes.length;
  const hint=s.hint??(mode===2?2:1);
  const check=(key,name,on)=>`<button data-wire-option="${key}" aria-pressed="${!!on}">${name} · ${on?'有':'无'}</button>`;
  return `<header><h3>${icon('field',21)}${tick} TU · ${fd?'FILS Discovery':beacon?'Beacon':'UPR · Probe Response'}</h3><strong>时间轴片段 · ${frame.bytes.length} B</strong></header>
    <p>${fd?'从公共动作类别 4 和动作码 34 确认帧类型。顺着控制位读取后续子字段。':beacon?'这是时间轴上的信标。核对名称、能力和安全要求，注意 Beacon Interval 描述的是信标间隔。':'在同一份 Probe Response 中找 SSID、BSSID 和 RSN。发送原因可在下方对照连续记录。'}</p>
    <div class="wire-flags">${fd?fdFlags.map(([bit,name,,note])=>`<button data-bit="${bit}" aria-pressed="${!!(flags&(1<<bit))}" title="${note}">${bit===6?(short?'短标识':'完整名称'):name+' · '+(flags&(1<<bit)?'有':'无')}</button>`).join(''):check('omitRsn','RSN 元素',!s.omitRsn)}${check('includeFcs','FCS',s.includeFcs)}</div>
    ${fd?`<details class="wire-note fd-layout"><summary>控制字与偏移</summary>FD 控制字 <b>0x${frame.control.toString(16).padStart(4,'0')}</b> · B0–4 = ${frame.control&31} · B14–15 保留为 0。下一个独立元素若存在，从偏移 ${next} 开始。切换位仅演示字段解析，组合未做部署合规校验。</details>`:''}
    ${wireInspector(frame,active,s.selectedOctet,s.wirePart)}
    <div class="case-takeaway">${icon('info',19)}${fd?(rsn?'摘要的 AKM 选择值为 0，仍要查完整 RSN。':'省略安全摘要不代表开放接入。')+'FD Capability 的 Privacy 在 B1，普通能力信息在 B4。':s.omitRsn?'省略 RSN 后只能看到 Privacy 提示，不能据此确定认证方式。':'本例 SSID 为 Studio。RSN 的 AKM 类型 8 指向 SAE，MFPR 与 MFPC 均为 1。通告无法证明某台终端已成功协商。'}</div>
    <p class="wire-note">这里截取参数实验中选定的帧，省略部分信息元素。开关只改变解析片段和字段偏移，不改变实验的等待时间。</p>
    ${kind==='upr'?probeEvidence(step,tick,s.trace):''}
    ${mode===2?`<section class="wire-hint"><details><summary>${icon('info',17)}5 GHz 信标里的邻居提示（RNR）</summary>
      <div class="wire-flags">${['缺少字段','未提示 UPR','提示 UPR'].map((name,i)=>`<button data-hint="${i}" aria-pressed="${hint===i}">${name}</button>`).join('')}</div>
      <p>${['没有该邻居的 BSS Parameters，不能把缺失当成 0。','有邻居参数，但未提示该邻居主动发送广播探测响应。','报告方提示邻居会主动发送广播探测响应。'][hint]}判断发送原因还要看目标信道上的收发记录。</p><p>${['未携带 BSS Parameters，无字节可查。','0x00 与掩码 0x20 按位与为 0，B5 未置位。','0x20 与掩码 0x20 按位与为 0x20，B5 置位。'][hint]}</p></details></section>`
      :''}
    <p class="wire-note">${mode===1?'FD 格式参见 IEEE 802.11-2020 第 9.6.7.36 节。':mode===2?`UPR 的周期发送见 <a href="https://android.googlesource.com/platform/external/wpa_supplicant_8/+/refs/tags/android-16.0.0_r4/hostapd/hostapd.conf#1029" target="_blank" rel="noopener noreferrer">hostapd 所引 P802.11ax/D8.0 第 26.17.2.3.2 节 ${icon('external',13)}</a>，草案编号仅供定位。`:''}<a href="docs/6ghz-discovery.md">离线逐字段说明</a></p>
    ${caseSources(wireSources)}`;
}
function mountDiscovery(root,compare=false) {
  const host=root.querySelector('.discovery-reader');
  if (!host) return;
  const id=root.dataset.lesson;
  const {tick}=discoverySchedule(id,labState);
  const view=captureWire(host);
  host.innerHTML=discoveryReader(id,labState);
  restoreWire(host,view,compare);
  for (const button of root.querySelectorAll('[data-tick]')) button.setAttribute('aria-pressed',+button.dataset.tick===tick);
}
function changeReader(root,el,keyboard) {
  const d=el.dataset;
  if(d.tick!==undefined||d.bit!==undefined||d.wireOption){delete labState.selectedOctet;delete labState.wirePart}
  let target;
  if (d.tick!==undefined) {
    labState.inspectTick=+d.tick;
    delete labState.field;
  } else if (d.bit!==undefined) {
    const bit=+d.bit;
    labState.fdMask=(labState.fdMask??fdDefaults)^(1<<bit);
    labState.field=bit===6?'identifier':labState.fdMask&(1<<bit)?fdFlags.find(f=>f[0]===bit)[2]:'control';
    target=`[data-bit="${bit}"]`;
  } else if (d.wireOption) {
    labState[d.wireOption]=!labState[d.wireOption];
    labState.field=d.wireOption==='includeFcs'?(labState.includeFcs?'fcs':'fc'):labState.omitRsn?'cap':'rsnHead';
    target=`[data-wire-option="${d.wireOption}"]`;
  } else if (d.hint!==undefined) {
    labState.hint=+d.hint;
    target=`[data-hint="${d.hint}"]`;
  } else if (d.trace!==undefined) {
    labState.trace=+d.trace;
    target=`[data-trace="${d.trace}"]`;
  } else if (d.field||el.matches('[data-wire-select]')) {
    target=wireSelection(el,labState);
  } else return false;
  const top=el.getBoundingClientRect().top;
  mountDiscovery(root,d.bit!==undefined||!!d.wireOption);
  if (target) positionReader(root.querySelector('.discovery-reader'),target,top,keyboard);
  return true;
}
document.addEventListener('change',e=>{
  if (!e.target.matches('[data-wire-select]')) return;
  const handle=e.target.closest('.protocol-trail')?handleTrail:e.target.closest('.extra-wire')?handlePacket:e.target.closest('.worked-example')?handleExample:changeReader;
  handle(e.target.closest('.lesson'),e.target,true);
});
