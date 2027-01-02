// Decode only the layouts built by this atlas. Fields retain their original byte
// ranges. Child offsets are relative to their field, LSB first in the field's byte order.
const wireGroup=f=>f.group.replace(/\s/g,'');
const localKey=f=>f.key.replace(/^\d+_/,'');
const bsrUnits=[16,256,2048,32768];
const wireNumber=f=>(f.format==='高字节在前'?f.octets:[...f.octets].reverse()).reduce((a,b)=>a*256+b,0);
const wireText=a=>String.fromCharCode(...a).replace(/[^\x20-\x7e]/g,'·');
const wireMac=a=>a.map(frameHex).join(':');
const wireValue=a=>a.length>8?a.length+' bytes':'0x'+[...a].reverse().map(frameHex).join('');
const wireHeader=f=>/ID \/ Length/.test(f.name)||/^(rnr|erpHead|mapHead|spr|multi|wrapper)$/.test(f.key);
const wireOrigin=g=>({低频段RNR:'RNR',切换通知:'CSA',安全能力:'RSN'})[g]||g;
const wireChannels=(mask,n)=>Array.from({length:n},(_,i)=>i).filter(i=>mask&(1<<i));
function decodeWireField(frame,f) {
  const a=f.octets,k=localKey(f),g=wireGroup(f),family=wireOrigin(g),b=a[0],big=f.format==='高字节在前';
  const n=wireNumber(f),get=key=>frame.fields.find(t=>t.key===key),number=key=>wireNumber(get(key));
  const parts=[],bit=(start,length=1)=>Math.floor(n/2**start)%2**length;
  const add=(name,cn,start,width,value,meaning,filter='',next='')=>{
    const index=i=>big?a.length-1-(i>>3):i>>3;
    parts.push({name,cn,value:String(value),start,width,at:f.offset+index(start),meaning,filter:filter?'wlan.'+filter:'',next});
  };
  function flag(name,cn,i,yes,no,filter='',labels=['Not set','Set']){
    add(name,cn,i,1,labels[bit(i)],bit(i)?yes:no,filter);
  }
  let name=wireEnglish[k]||f.name,cn=wireChinese[k],filter=wireFilterGroups[family]?.[k]||wireFilterNames[k]||'';
  let value=a.length===1||a.length<=4&&f.format!=='按字节顺序'?String(n):a.length+' bytes';
  let meaning='',next='',prefer=-1;
  const yesno=['No','Yes'],supported=['Not supported','Supported'],present=['Not present','Present'];
  if(wireHeader(f)){
    name='Tag Number / Tag length';cn='元素编号与内容长度';value=b+' / '+a[1]+' bytes';
    if(b!==255)add('Tag Number','元素编号',0,8,b,'编号决定使用哪一种元素格式。','tag.number');
    add('Tag length','元素长度',8,8,a[1]+' bytes',b===255?'扩展长度不含扩展编号，原始 Tag 长度还包括这一个字节。':'只计算编号和长度之后的内容。',b===255?'ext_tag.length':'tag.length');
    if(b===255&&a.length===3)add('Tag Number Extension','扩展编号',16,8,a[2],'结合扩展编号选择元素格式。','ext_tag.number');
    meaning=k==='ssidHead'&&a[1]===0?f.note:'元素 '+b+' 后声明了 '+a[1]+' 字节内容。'+(b===255?'其中包括扩展编号 '+a[2]+'。':'');
    next='按长度跳到下一元素，不能把编号和长度本身再算进去。';
  }else if(k==='fc'){
    value=wireTypes[b]||'Type '+bit(2,2)+' / Subtype '+bit(4,4);
    meaning='这是一帧 '+value+'。';next='先按帧类型确定地址和帧体格式，再核对收发双方。';
    add('Type','帧类别',2,2,['Management','Control','Data','Extension'][bit(2,2)],'管理帧、控制帧和数据帧使用不同的头部布局。','fc.type');
    add('Subtype','子类型',4,4,value,'同一类别下，子类型决定本帧的具体用途。','fc.subtype');
    flag('Retry','重传',11,'发送方标记为重传，结合序列号核对重复数据。','本帧未设置重传标志。','fc.retry');
    flag('Protected flag','受保护标志',14,'还需核对保护封装和校验结果。','此位未设置，不能据此判断整个网络的保护策略。','fc.protected');
  }else if(k==='fcs'){
    const start=get(f.key.slice(0,-3)+'fc')?.offset??0;
    const valid=wifiCrc(frame.bytes.slice(start,f.offset))===n;
    value=wireValue(a)+(valid?' [correct]':' [incorrect]');
    meaning=valid?'重算结果与收到的校验值一致。':'这份数据的校验失败。';
    next=valid?'继续解析本帧。校验通过只说明示例字节一致，不能证明对端完成了协商。':'丢弃损坏的 MPDU，结合后续确认判断是否需要重发。';
  }else if(k==='duration'){
    value=n+' µs';meaning=n?'本帧为后续交换预留 '+n+' 微秒。':'本帧没有追加信道预约时间。';
    next='邻站结合已有的预约和载波侦听结果决定何时竞争信道。';
  }else if(a.length===6&&(/^(da|sa|bssid|ta|ra|third|neighbor|candidate|current|mld|station|other|target|dest\d+|src\d+|source\d+)$/.test(k))){
    value=wireMac(a);if(a.every(x=>x===255))value='Broadcast ('+value+')';
    if(k==='other')cn='链路地址';
    cn=cn||(/dest/.test(k)?'子帧目的地址':'子帧源地址');
    next='用完整地址匹配同一设备的前后帧，不凭网络名称推断设备身份。';
  }else if(k==='seq'||k==='sequence'){
    value=n>>4;meaning='序号 '+value+'，分片号 '+(n&15)+'。';next='结合发送地址和重传标志核对重复帧。';
  }else if(k==='tsf'||f.name==='Target Wake Time'){
    value=String(n)+' µs';if(k==='target')cn='预定唤醒时刻';
    next=k==='tsf'?'比较同一接入点的连续记录，才能判断周期。':'确认调度被接受后，再按接入点的时间基准安排唤醒。';
  }else if(k==='interval'){
    value=n+' TU ('+n*1.024+' ms)';meaning='目标信标间隔为 '+n*1.024+' 毫秒。';
    next='按该周期估算下一次信标时刻。额外的发现帧可以有不同的间隔。';
  }else if(k==='cap'||k==='innerCap'){
    value=wireValue(a);
    meaning=bit(4)?'网络声明了隐私保护要求，还需核对具体的安全套件。':'本例未设置隐私保护标志。';
    flag('ESS','基础设施网络',0,'示例通告基础设施网络。','没有置位 ESS。','fixed.capabilities.ess');
    flag('Privacy','隐私保护',4,'还需查看 RSN 信息，确认接入要求。','没有置位隐私标志。','fixed.capabilities.privacy');
  }else if(k==='peerName'){
    value=wireText(a);
  }else if(f.name==='SSID'){
    value=wireText(k==='identifier'?a:a.slice(2))||'Wildcard';cn='网络名称';filter=g==='FD信息'?'':'ssid';
    meaning='按原顺序读取名称字节，得到 '+value+'。';next='再对照 BSSID 和安全要求，同名的接入点可能不同。';
  }else if(f.name==='Short SSID'){
    value=wireValue(a);cn='网络短标识';if(g==='FD信息')filter='fils_discovery.short_ssid';
    next='用完整网络名称复核候选，短标识可能重复。';
  }else if(f.name==='Supported Rates'||/^Rate \d+$/.test(f.name)){
    cn='支持速率';value=(a.length>1?a.slice(2):a).map(r=>(r&127)/2+(r&128?' (Basic)':'')).join(', ')+' Mb/s';
    meaning=a.length===1?'该速率为 '+(b&127)/2+' Mbps，'+(b&128?'网络要求终端必须支持。':'本例没有把它列为基本速率。'):'标注 Basic 的速率是本例的接入要求。';
    next='核对双方是否支持全部基本速率，再判断能否关联。';
  }else if(k==='pmf'||k==='caps'){
    const required=bit(6),capable=bit(7);
    value=wireValue(a);cn='管理帧保护策略';prefer=0;
    meaning=required?'发送方要求管理帧保护。':capable?'支持管理帧保护，未强制要求。':'没有通告管理帧保护能力。';
    next='核对关联请求和响应，再判断双方是否实际启用保护。';
    flag('Management Frame Protection Required','是否强制保护 · MFPR',6,
      '必须支持管理帧保护，才能满足这项要求。',capable?'支持保护，但允许不启用。':'没有强制要求保护。','rsn.capabilities.mfpr',['Not required','Required']);
    flag('Management Frame Protection Capable','是否支持保护 · MFPC',7,
      '发送方支持管理帧保护。还要看 Required 才知道是否强制。','发送方没有声明支持管理帧保护。','rsn.capabilities.mfpc',['Not capable','Capable']);
  }else if(/^(cipher|pairCipher|akm2?|groupCipher|mgmtCipher)$/.test(k)&&a.length===4){
    const t=a[3],type=k.startsWith('akm')?({1:'802.1X',2:'PSK',3:'FT over 802.1X',4:'FT using PSK',8:'SAE',9:'FT using SAE',18:'OWE'})[t]:({4:'CCMP-128',6:'BIP-CMAC-128',9:'GCMP-256'})[t];
    value=(type||'Type')+' ('+t+')';meaning='此处列出 '+(type||'套件 '+t)+'。';
    next='把通告列表与终端选择和接入点响应逐项比对，单独看到套件无法确认接入成功。';
  }else if(k==='count'&&family==='RSN'){
    name=wireEnglish.akmCount;cn='认证套件数量';filter='rsn.akms.count';
  }else if(k==='info'&&g.startsWith('消息')){
    cn='握手消息标志';value='0x'+a.map(frameHex).join('');
    for(const [i,label,zh] of [[6,'Install','安装指示'],[7,'Key ACK','密钥确认标志'],[8,'Key MIC','完整性校验标志'],[9,'Secure','安全标志'],[12,'Encrypted Key Data','密钥数据加密']]){
      flag(label,zh,i,'本条握手消息设置了'+zh+'。','本条握手消息没有设置'+zh+'。');
    }
    meaning='当前为四次握手的 '+g.slice(2)+'，'+(bit(8)?'带有完整性校验标志。':'未设置完整性校验标志。');
    next='结合方向、标志组合和重放计数配对应答。示例中的占位数据无法验证真实密钥。';
  }else if(g==='EAPOL'||g==='EAP'||g.startsWith('消息')){
    if(k==='type')value=b===0?'EAP Packet':'EAPOL-Key';
    if(k==='code')value=['','Request','Response','Success','Failure'][b]||b;
    if(k==='name')value=wireText(a);
    if(k==='identifier')cn='认证消息标识';
    if(k==='replay')value=n;
    if(k==='method')value='Identity ('+b+')';
    if(['body','length','dataLen','keyLength'].includes(k))value=n+' bytes';
    if(k==='reserved')cn='保留区域';
  }else if(k==='aid'){
    filter=g==='PS-Poll'?'':'fixed.aid';value=n&16383;meaning=value?'关联标识为 '+value+'。':'本例没有分配可用的关联标识。';
    next='关联成功后，终端可用自己的标识检查缓存提示或资源分配。';
  }else if(k==='status'||k==='innerStatus'){
    if(g!=='切换建议')filter='fixed.status_code';
    const request=frame.bytes[0]===176&&get('transaction')?.octets[0]===1;
    value=request?'0 (Request)':n?'Rejected ('+n+')':'Success (0)';
    next=request?'继续查看认证响应。请求中填写零不等于接入点批准。':n?'先查返回的原因码和对应请求，再决定是否重试。':'再核对后续收发记录，确认是否实际完成。';
  }else if(k==='category'){
    const label={0:'Spectrum Management',3:'Block Ack',4:'Public Action',5:'Radio Measurement',6:'Fast BSS Transition',10:'Wireless Network Management',22:'S1G',30:'HE',37:'Protected EHT'}[b];
    value=label?label+' ('+b+')':b;
  }else if(k==='algo'||k==='algorithm'){
    value=({0:'Open System',2:'Fast BSS Transition',3:'SAE',4:'FILS Shared Key without PFS'})[n]||n;
  }else if(k==='action'){
    const action={0:{4:'Channel Switch Announcement'},30:{0:'HE Compressed Beamforming and CQI'},3:['ADDBA Request','ADDBA Response','DELBA'],4:{9:'Vendor Specific',32:'FTM Request',33:'FTM',34:'FILS Discovery'},5:{4:'Neighbor Report Request',5:'Neighbor Report Response'},6:{1:'FT Request',2:'FT Response'},10:{7:'BSS Transition Management Request',8:'BSS Transition Management Response'},22:{6:'TWT Setup'},37:{0:'TID-to-Link Mapping Request',1:'TID-to-Link Mapping Response',6:'EML Operating Mode Notification'}}[get('category')?.octets[0]]?.[b];
    if(action){value=action+' ('+b+')';meaning='本帧执行的动作是 '+action+'。'}
  }else if(family==='CSA'){
    if(k==='count'){
      name='Channel Switch Count';cn='切换倒计数';
      meaning=n===0?'公告存在，接入点随时可能切换。':n===1?'接入点将在下一次信标目标时刻前切换。':'按目标信标时刻倒数 '+n+' 个周期，不能直接读出从收帧到换台的实际时长。';
      next='到公告指定的 CH '+(get('channel')||get('next')).octets[0]+' 核对是否完成切换。没有公告时，无法读取倒计数。';
    }else if(k==='mode'){
      cn='切换前发送限制';value=b?'Stop transmission (1)':'No restriction (0)';
    }else{cn='切换目标信道';filter='csa.new_channel_number';next='先确认支持目标信道，再按公告倒计数切换。'}
  }else if(family==='RNR'){
    if(k==='header'){
      value=(1+(b>>4))+' record(s), '+a[1]+' bytes each';cn='邻居记录布局';
      add('TBTT Information Count','记录条数',4,4,b>>4,'编码 '+(b>>4)+' 加一得到 '+(1+(b>>4))+' 条记录。','rnr.tbtt_info.info_count');
      add('TBTT Information Length','每条记录长度',8,8,a[1]+' bytes','按记录长度判断能否继续读取可选字段。','rnr.tbtt_info.info_len');
      meaning='每条记录占 '+a[1]+' 字节。'+(get('params')?'本例提供 BSS Parameters。':'本例没有 BSS Parameters，不能据此判断 UPR。');
      next='先按布局找出目标信道，再到该信道监听。';
    }else if(k==='params'){
      cn='邻居网络提示';value=wireValue(a);prefer=1;
      flag('Same SSID','是否同名',1,'两个网络使用相同名称，仍需核对各自的地址。','没有指示使用相同名称。','rnr.tbtt_info.bss_parameters.same_ssid',yesno);
      flag('Unsolicited Probe Responses','主动广播探测响应提示',5,'这份报告提示邻居启用了 UPR。','该提示没有置位。不能据此判定目标信道没有其他发现帧。','rnr.tbtt_info.bss_parameters.unsolicited_probe_responses',yesno);
      meaning=(bit(1)?'通告方与邻居同名。':'未标记同名。')+(bit(5)?'报告提示邻居启用了主动广播探测响应。':'报告没有给出主动广播探测响应提示。');
      next='到目标信道核对发送节奏。FILS Discovery 要另查公共动作帧。';
    }else if(k==='operating')value=a[0]+' / CH '+a[1];
    else if(k==='offset'||k==='time'){cn='邻居信标时差';value=b===255?'Unknown (255)':b+' TU';filter='rnr.tbtt_info.tbtt_offset'}
    else if(k==='linkInfo')value='Link ID '+bit(0,4)+', change count '+bit(4,8);
    else if(k==='channel')next='在 CH '+b+' 上检查实际通告，邻居报告不能证明已经关联。';
  }else if(g==='FD信息'&&k==='control'){
    value=wireValue(a);cn='发现帧布局';
    const labels={5:'Capability',6:'Short SSID',7:'AP-CSN',8:'ANO',9:'Channel Center Frequency Segment 1',10:'Primary Channel',11:'RSN Info',12:'Length',13:'MD'};
    const suffix={5:'capability',6:'short_ssid',7:'ap_csn',8:'ano',9:'channel_center_frequency',10:'primary_channel',11:'rsn_info',12:'length',13:'md'};
    for(const [i,label] of fdFlags){
      const short=i===6;
      flag(labels[i],label,i,short?'按短标识读取名称。':'继续读取'+label+'。',short?'按完整名称读取。':'本帧没有携带'+label+'，不为它留出字节。',
        'fils_discovery.frame_control.'+suffix[i],short?yesno:present);
    }
    meaning='本帧使用'+(bit(6)?'短标识':'完整名称')+'，'+(bit(11)?'带有':'未携带')+'安全摘要。';
    next='只读取标为存在的字段，后面各项的位置随实际长度变化。';
  }else if(k==='fdcap'){
    value=wireValue(a);
    meaning='发现帧通告的工作带宽为 '+20*2**bit(2,3)+' MHz。具体接入要求仍需完整报文确认。';
    flag('Privacy','隐私标志',1,'存在隐私保护提示，还需检查完整安全参数。','未声明隐私保护。','fils_discovery.capability.privacy');
    add('BSS Operating Channel width','工作带宽',2,3,20*2**bit(2,3)+' MHz','按发现帧中的带宽编码读取。','fils_discovery.capability.bss_operating_channel_width');
  }else if(k==='primary'){
    value='CH '+b;
    const six=g==='6GHz信息'||g==='FD可选项';
    if(g==='6GHz信息')filter='ext_tag.he_operation.6ghz.primary_channel';
    meaning='主 20 MHz 信道为 CH '+b+'。'+(six?('中心频率为 '+(5950+5*b)+' MHz，'+(b%16===5?'属于':'不属于')+'优先扫描信道。'):'');
    next='核对终端扫描列表和工作带宽。主信道编号与整块中心编号要分开读。';
  }else if(k==='ehtWidth'||k==='heWidth'){
    value=20*2**bit(0,k==='heWidth'?2:3)+' MHz';meaning=(k==='heWidth'?'HE 工作信息给出的主频块带宽':'EHT 工作信息给出的整块带宽')+'为 '+value+'。';next='再核对中心频段和禁用位图，确定可用频谱。';
  }else if(k==='bitmap'&&g==='EHT工作信息'){
    cn='被禁用的子信道';value=wireValue(a);
    const off=wireChannels(n,16);
    meaning='本例禁用 '+off.map(i=>'CH '+(1+i*4)).join('、')+'，可用频谱为 '+((16-off.length)*20)+' MHz。';
    next='先核对标称带宽和主信道。实际吞吐量还取决于调度和传输开销。';
    for(const i of off)add('Disabled Subchannel','禁用信道',i,1,'CH '+(1+4*i),'该 20 MHz 子信道不参与本例的数据传输。');
  }else if(k==='eml'){
    value=wireValue(a);prefer=0;
    meaning=bit(0)?'通告方具备 EMLSR 能力，还没有说明已进入该模式。':'能力字段存在，但发送方未声明支持 EMLSR。';
    flag('EMLSR Support','增强单无线电模式',0,'设备通告支持 EMLSR。','未通告 EMLSR 支持。','',supported);
    next='先核对另一端能力，再查模式通知和链路活动记录。';
  }else if(k==='ctrl'||f.name==='Multi-Link Control'){
    cn='多链路控制';value='Basic ('+wireValue(a)+')';
    meaning=bit(7)?'公共信息中带有增强多链路能力。':'本次公共信息没有携带增强多链路能力。';
    flag('EML Capabilities Present','是否携带增强多链路能力',7,'解析公共信息里的增强多链路能力。','跳过该字段，后续内容会提前。','',present);
  }else if(/^tid\d+$/.test(k)||k==='links'){
    cn='参与链路';value=wireChannels(n,8).map(i=>'Link '+i).join(', ')||'None';
    meaning=(k==='links'?'这组链路参与模式切换':'该业务可以使用的链路')+'为 '+value+'。';
    next='对照实际数据的链路记录，映射允许的链路不一定都在发送。';
  }else if(k==='rx'||k==='tx'){
    value=[0,1].map(i=>'NSS '+(1+i)+': '+['MCS 0–7','MCS 0–8','MCS 0–9','Not supported'][bit(2*i,2)]).join(', ');
    next='对照对端的收发能力，再查实际使用的调制和流数。';
  }else if(k==='timing'){
    value='GI '+[0.8,1.6,3.2][bit(4,2)]+' µs';
    meaning='本次接收记录的保护间隔为 '+value.slice(3)+'。';
    next='先核对有效标志，再把保护间隔计入符号时长。这里读到的是接收元数据。';
  }else if(k==='mcs'&&g==='Radiotap·HE')value='MCS '+bit(8,4);
  else if(f.name==='BA Control'){
    cn='块确认格式';name='Block Ack Control';filter='ba.control';value=({2:'Compressed',3:'Multi-TID',6:'GCR',11:'Multi-STA'})[bit(1,4)]||n;
    meaning='本帧采用 '+value+' 格式，'+(bit(1,4)===2?'只报告一个业务队列。':bit(1,4)===6?'按发送成员、组地址与 TID 配对。':'有多个确认项，需要分别读取。');
    next='先找匹配的终端和业务队列，再读取对应的起始序号。';
  }else if(/^ssn\d*$/.test(k)){
    cn='起始序号';name='Starting Sequence Number';value=n>>4;
    if(g==='BA'||g.includes('TID'))filter='fixed.ssc.sequence';
    meaning='确认窗口从序号 '+value+' 开始。';next='从这个序号顺序映射，超过 4095 后从 0 继续。';
  }else if(k==='bitmap'||/^map\d+$/.test(k)){
    const idx=k==='bitmap'?'':k.slice(3),ssn=number('ssn'+idx)>>4;
    const sent=frame.sentCounts[+idx],miss=[];
    cn='块确认位图';name='Block Ack Bitmap';filter='ba.bm';value=a.length*8+' bits';
    for(let i=0;i<sent;i++){
      const seq=(ssn+i)%4096,ok=(a[i>>3]>>(i%8))&1;
      if(!ok)miss.push(seq);
      add('[Sequence '+seq+']','序号 '+seq,i,1,ok?'Acknowledged':'Unacknowledged',
        '从 '+ssn+' 开始的第 '+(i+1)+' 份数据'+(ok?'已获确认。':'没有得到确认。'),'ba.bm',ok?'本例无需重发这份数据。':'本例把序号 '+seq+' 放回重试队列。');
      parts.at(-1).sequence=seq;
    }
    prefer=parts.findIndex(x=>x.value==='Unacknowledged');
    meaning='按本轮已发送的 '+sent+' 份计，'+(miss.length?'未确认的序号为 '+miss.join('、')+'。':'全部得到确认。');
    next='其余 '+(a.length*8-sent)+' 位没有对应的本轮发送记录，不能把这些零计入丢包。';
  }else if(/^id\d+$/.test(k)){
    cn='确认所属的队列';value=(f.name.startsWith('Per AID')?'AID '+bit(0,11)+', ':'')+'TID '+bit(12,4);
  }else if(k==='bsrControl'){
    const unit=bsrUnits[bit(14,2)];
    add('Control ID','控制标识',2,4,bit(2,4),'3 表示缓存状态报告。','htc.he.a_control.ctrl_id');
    const bsr=(key,cn,start,width,desc)=>add(key,cn,start,width,bit(start,width),desc,'htc.he.a_control.bsr.'+key);
    bsr('aci_bitmap','报告类别',6,4,'最低位置位，本例只报告 BE。');
    bsr('delta_tid','额外业务标识',10,2,'本例只标一个类别，差值为 0，对应一个 TID。');
    bsr('aci_high','最高优先级类别',12,2,'本例取 0，选 BE。');
    bsr('scaling_factor','计量单位',14,2,'本例每单位 '+unit+' B。');
    bsr('queue_size_high','高优先级队列',16,8,'本例只有一个队列，与全部报告量相同，不能重复相加。');
    bsr('queue_size_all','总报告量',24,8,'本例 '+bit(24,8)+' × '+unit+' = '+bit(24,8)*unit+' B。零值是明确回复，不能代替漏报。');
    prefer=6;
  }else if(k==='dsByte'){
    add('DSCP','区分服务代码点',2,6,b>>2,'取高六位，再查发送端使用的映射策略。');
    add('ECN','显式拥塞通知',0,2,b&3,'低两位独立，本例不用于选择队列。');
    parts[0].filter='ip.dsfield.dscp';parts[1].filter='ip.dsfield.ecn';
  }else if(k==='qos'&&g!=='WMM参数'){
    const packed=!!(b&128);
    value='TID '+(b&15)+(packed?', A-MSDU':'');
    add('TID','业务队列',0,4,b&15,'按同一个业务标识核对数据和块确认。','qos.tid');
    if(get('bsrControl')){
      add('Ack Policy','确认策略',5,2,bit(5,2),'本例取 1，No Ack。发送队列报告不要求 AP 立即确认。','qos.ack');
      next='在 HT Control 中读缓存报告。预约余量与是否要求立即确认分别判断。';
      prefer=1;
    }
    if(get(f.key.slice(0,-3)+'fc')?.octets[0]!==200)flag('A-MSDU Present','聚合载荷',7,'按子帧头和长度拆分载荷。','没有设置 A-MSDU 标志。','',present);
  }else if(/^length\d+$/.test(k)&&f.name==='MPDU Length'){
    value=(n>>4)+' bytes';cn='聚合单元长度';next='先核对分隔符校验，再按长度定位 MPDU 的末尾。';
  }else if(/^crc\d+$/.test(k)){
    cn='分隔符校验';const valid=delimiterCrc(number('length'+k.slice(3)))===b;
    value=frameHex(b)+(valid?' [correct]':' [incorrect]');meaning=valid?'长度字段通过校验。':'分隔符校验失败，长度不可信。';
    next=valid?'按声明的长度提取 MPDU，再单独校验 FCS。':'按四字节边界寻找下一个有效分隔符。';
  }else if(/^sig\d+$/.test(k))cn='分隔符签名';
  else if(/^(len|length)\d+$/.test(k)){cn='子帧载荷长度';value=n+' bytes'}
  else if(/^(pad|outer)\d+$/.test(k)){cn='对齐填充';value=a.length+' bytes'}
  else if(/^data\d*$/.test(k)){cn='数据载荷';value=a.length+' bytes'}
  else if(g==='公共信息'){
    if(k==='length'){
      name='Trigger Type / UL Length';cn='触发类型与上行长度';value=(b%16===4?'BSRP':'Basic')+', '+(n>>4);
      meaning=f.note;
      add('UL Length','上行长度编码',4,12,n>>4,'用于响应的 L-SIG 长度指示，不能直接当作载荷字节数。','trigger.he.ul_length');
      if(b%16===0)prefer=0;
    }else if(k==='uplink'){
      name='UL BW / GI and LTF Type';value=20*2**bit(2,2)+' MHz, GI 1.6 µs';
      meaning='本轮使用 20 MHz 带宽和 1.6 微秒保护间隔，终端响应前还要侦听信道。';
      add('UL BW','上行带宽',2,2,20*2**bit(2,2)+' MHz','所有被调度用户使用相同的上行带宽。','trigger.he.ul_bw');
      flag('CS Required','响应前检查信道',1,'响应前要检查信道状态。','未设置侦听要求。');
      flag('More TF','后续触发指示',0,'还会有后续触发。','B16 为 0。若用户项分配随机块，B31 保留。','trigger.he.more_tf');
    }else if(k==='power'){
      name='AP Tx Power';value=(number('uplink')>>12)+16*bit(0,2)-20+' dBm';filter='trigger.he.ap_tx_power';
      meaning='合并相邻两段的功率编码，得到 '+value+'。';
    }
    next='结合本轮用户列表中的 AID 查找自己的分配。';
  }else if(k==='raUser'){
    cn='随机接入分配';filter='trigger.he.user_info';
    const moreTf=number('uplink')&1;
    add('AID12','随机接入对象',0,12,bit(0,12),'0 表示已关联终端可随机接入。','trigger.he.user_info.aid12');
    add('RU Allocation','起始资源单元',13,7,bit(13,7),'20 MHz 示例从 53 开始，即第一个 106-tone RU。','trigger.he.ru_allocation');
    add('Number of RA-RU','连续随机块数',26,5,bit(26,5)+1,'编码 '+bit(26,5)+' 加一，得到连续的同尺寸资源单元数。','trigger.he.ru_number_of_ra_ru');
    add('More RA-RU',moreTf?'后续随机接入指示':'随机接入保留位',31,1,bit(31),
      (moreTf?'B31 指示本次 TWT 服务期内后续 Trigger 是否继续分配同类随机块。':'公共信息 B16（More TF）为 0，B31 保留并填 0。不能用它判断后续还有没有随机块。')+
      'TShark 4.6.0 显示名为 No More RA-RU。标准图 9-90h 中称为 More RA-RU。','trigger.he.ru_no_more_ra_ru');
  }else if(/^user[AB]$/.test(k)){
    const aid=bit(0,12),ru=bit(13,7),mcs=bit(21,4),start=bit(26,3),streams=1+bit(29,3);
    name='User Info';value='AID '+aid+', RU '+ru+', MCS '+mcs;filter='trigger.he.user_info';
    const user=(label,zh,i,len,val,desc,fid)=>add(label,zh,i,len,val,desc,'trigger.he.'+fid);
    user('AID12','关联标识',0,12,aid,'终端只使用与自身标识匹配的用户分配。','user_info.aid12');
    user('RU Allocation','资源单元',13,7,ru+' ('+(ru===61?242:106)+' tones)','20 MHz 下，B12 为 0。按 802.11ax 表 9-29i 读 B13～19，53、54 分别是两个 106-tone RU，61 对应一个 242-tone RU。同块用户还要比较空间流。','ru_allocation');
    user('UL MCS','上行调制编码',21,4,mcs,'这是接入点指定的响应参数。','ul_mcs');
    user('Starting Spatial Stream','起始空间流',26,3,start+1,'起始空间流编码为 '+start+'，对应第 '+(start+1)+' 条流。','ru_starting_spatial_stream');
    user('Number Of Spatial Streams','空间流数量',29,3,streams,'编码加一得到实际流数。','ru_number_of_spatial_stream');
    user('UL Target RSSI','目标接收功率',32,7,bit(32,7)-110+' dBm','这是上行功率控制的目标，并非实测值。','ul_target_rssi');
    meaning='终端 '+aid+' 分到 RU '+ru+'，从第 '+(start+1)+' 条空间流开始使用 '+streams+' 条流。';
    next='按本次 Trigger 指定的公共参数响应。还需接收记录来确认有无实际发送。';
  }else if(g.endsWith('TWT')){
    const cmd=(number('request')>>1)&7,exp=(number('request')>>10)&31;
    if(k==='request'){
      const label=['Request','Suggest','Demand','Grouping','Accept','Alternate','Dictate','Reject'][cmd];
      value=label;name='Request Type';cn='唤醒协商结果';
      meaning=g==='广播TWT'?'这组广播参数通告唤醒安排，间隔指数为 '+exp+'。':cmd===4?'接入点接受了唤醒安排。':cmd===7?'接入点拒绝了这份提议。':'终端提出唤醒时间表，等待接入点决定。';
      add('Setup Command','协商动作',1,3,label,'结合请求和响应的方向判断是否达成协议。','twt.setup_cmd');
      add('Wake Interval Exponent','间隔指数',10,5,exp,'间隔等于尾数乘以 2 的该次方，单位为微秒。','twt.wake_interval_exp');
    }else if(k==='min'){
      value=b+' ('+(b*256)+' µs)';filter='twt.nom_min_twt_wake_duration';meaning='最短唤醒时间为 '+b*256+' 微秒。';
    }else if(k==='mantissa'||k==='intervalTwt'){
      value=n;meaning='每隔 '+n*2**exp/1000+' 毫秒唤醒一次。间隔由尾数 '+n+' 和指数 '+exp+' 共同决定。';
    }else if(k==='target'){cn='广播唤醒时间编码';filter='twt.target_wake_time_short'}
    else if(k==='info')cn='广播唤醒标识与持久性';
    next=g==='广播TWT'?'按广播标识和时间基准核对本轮服务期。':cmd===4?'接入点已经接受这项安排。终端可按约定时刻醒来。':cmd===7?'接入点拒绝了提议，终端不能按此时间表休眠。':'还需接入点接受，单凭请求无法确认调度已生效。';
  }else if(g==='WMM参数'&&/^ac\d$/.test(k)){
    const ac=f.name.slice(3).toLowerCase(),txop=bit(16,16),min=bit(8,4),max=bit(12,4);
    cn=['普通数据','后台流量','视频','语音'][+k[2]]+'接入参数';value='AIFSN '+bit(0,4)+', TXOP '+txop*32+' µs';
    filter='wfa.ie.wme.acp';
    add('AIFSN','等待时隙数',0,4,bit(0,4),'在固定帧间间隔之外还要等这些时隙。',filter+'.aifsn_'+ac);
    add('ECW Min','最小竞争窗口指数',8,4,min,'初始竞争窗口上限为 '+(2**min-1)+'。',filter+'.ecw.min_'+ac);
    add('ECW Max','最大竞争窗口指数',12,4,max,'竞争窗口上限可增至 '+(2**max-1)+'。',filter+'.ecw.max_'+ac);
    add('TXOP Limit','发送机会限制',16,16,txop+' ('+txop*32+' µs)',txop?'每单位 32 微秒。':'零不表示禁止发送。',filter+'.txop_limit_'+ac);
    meaning='本例初始退避从 0 到 '+(2**min-1)+' 个时隙中抽取。';next='按该队列的参数竞争信道，较短等待不能保证一定先发。';
  }else if(g==='TIM'){
    cn=({count:'距离组播通告的信标数',period:'组播通告周期',control:'组地址缓存提示',bit:'单播缓存提示'})[k];
    if(k==='bit'){value=b&8?'AID 3: buffered':'AID 3: no indication';meaning=b&8?'接入点为终端 3 缓存了数据。':'本次没有看到终端 3 的缓存提示。'}
    if(k==='control')meaning=bit(0)?'这次 DTIM 之后有组地址数据等待交付。':'没有通告待交付的组地址流量。';
    if(k==='control')flag('Multicast','组地址流量',0,'本次 DTIM 提示有组地址数据。','本次未置组地址提示。','tim.bmapctl.multicast');
    next='区分自己的单播队列和 DTIM 后的组地址流量，再决定是否保持唤醒。';
  }else if(k==='roles'){
    value=wireValue(a);
    flag('FTM Responder','测距应答方',6,'通告可以应答测距。','未通告应答能力。','',supported);
    flag('FTM Initiator','测距发起方',7,'通告可以发起测距。','未通告发起能力。','',supported);
    next='结合另一端的角色能力，继续核对实际测距交换。';
  }else if(k==='mapCtrl'){value=bit(2)?'Default mapping':'Explicit mapping';next='查看有无各业务队列的链路位图。'}
  else if(g==='运行模式'&&k==='mode'){value=bit(0)?'EMLSR enabled':'EMLSR disabled';cn='增强单无线电工作模式'}
  else if(/^profile\d+$/.test(k))cn='非发送网络配置';
  else if(/^index\d+$/.test(k)){cn='多网络索引';value=a[2]}
  else if(/^cap\d+$/.test(k))cn='非发送网络能力';
  if(g==='FT参数'&&k==='rsn'){name='RSN Information (prefix)';cn='安全参数前段'}
  // Fields shared by more than one frame family need their local context.
  if(k==='color'){
    const disabled=bit(7),color=bit(0,6);
    value=disabled?'Disabled':'Color '+color;
    meaning=disabled?'接入点暂停使用颜色判别。':'当前网络通告的颜色为 '+color+'。';
    add('BSS Color','颜色编号',0,6,color,'核对颜色之前，先看是否禁用。');
    flag('BSS Color Disabled','颜色禁用',7,'本帧不启用颜色判别。','可结合颜色区分同网络与其他网络的传输。');
    next='再查空间复用参数和接收功率，颜色不同并不意味着可以直接发送。';
  }else if(k==='offset'&&g==='HT工作信息'){
    const dir=bit(0,2);
    value=['No secondary channel','Above','Reserved','Below'][dir];
    meaning=dir?'主信道为 CH '+number('primary')+'，辅助信道位于'+(dir===1?'上方':'下方')+'。':'没有配置辅助信道，本例只占一个 20 MHz 信道。';
    add('Secondary channel offset','辅助信道方向',0,2,value,meaning);
  }else if(k==='width'&&g==='VHT工作信息'){
    const delta=Math.abs(number('seg1')-number('seg0'));
    const width=b===2||delta===8?'160 MHz':number('seg1')?'80+80 MHz':'80 MHz';
    value=b;meaning='结合两个中心段，本例使用 '+width+'。';
    next='宽度编码为 1 时要看第二段是否存在，并比较两段中心的间距。';
  }else if(k==='params'&&g==='HE工作信息'){
    value=wireValue(a);meaning=bit(17)?'后面带有 6 GHz 工作信息。':'本例未携带 6 GHz 工作信息。';
    flag('6 GHz Operation Information Present','6 GHz 工作信息',17,'继续读取主信道和带宽。','跳过该可选项。','',present);
  }else if(k==='flags'&&g==='EHT工作信息'){
    value=wireValue(a);meaning=bit(1)?'本例提供子信道禁用位图。':'本例没有附带禁用位图。';
    flag('Disabled Subchannel Bitmap Present','禁用位图',1,'根据位图排除不参与传输的频块。','没有位图可读。','',present);
  }else if(k==='basic'||k==='vhtBasic'||k==='ehtBasic'||k==='htMap'){
    value=k==='htMap'&&a[1]===255?'MCS 0–15':'MCS 0–7';
    meaning=(k==='htMap'?'本例通告可支持 ':'本例基本集合要求 ')+value+'。';
    next='还需检查对端能力和实际传输参数，不能将通告的集合当成本次速率。';
  }else if(k==='flags'&&g==='HT能力'){
    value=wireValue(a);
    add('SM Power Save','空间复用省电',2,2,bit(2,2),['静态，限制为单流。','动态，多流前先唤醒接收链。','保留编码，不能推断模式。','关闭空间复用省电。'][bit(2,2)],'ht.capabilities.sm');
    flag('Supported Channel Width','支持 40 MHz',1,'支持 20 和 40 MHz。','仅支持 20 MHz。','',supported);
    flag('Short GI for 40 MHz','40 MHz 短保护间隔',6,'通告支持短保护间隔。','未通告短保护间隔。','',supported);
    meaning=f.note;
  }else if(k==='minRate')value=b+' Mb/s';
  else if(k==='rxrate'||k==='txrate')value=n?n+' Mb/s':'Not specified';
  else if(k==='member'){value='HT PHY';meaning='这里表示加入网络需要具备 HT 能力，不作为速率解码。'}
  else if(k==='erp'){
    value=bit(1)?'Protection required':'No protection requested';
    flag('Non ERP Present','早期终端',0,'检测到早期终端。','没有置位此提示。');
    flag('Use Protection','兼容保护',1,'本例要求兼容保护。','未请求兼容保护。');
    meaning=bit(1)?'需要保护与早期设备共享的传输。':'没有要求额外的兼容保护。';
  }else if(k==='srControl'){
    value=bit(1)?'Non-SRG OBSS PD disallowed':'Non-SRG offset present';
    meaning=bit(1)?'本例禁止对非复用组使用这项空间复用。':'可以继续读取门限偏移上限。';
  }else if(k==='maxOffset')value=b+' dB';
  else if(k==='ecsa'){value='Class '+a[3]+', CH '+a[4]+', count '+a[5];meaning='接入点通告切换到 CH '+a[4]+'，工作类别为 '+a[3]+'。'}
  else if(k==='width'&&g==='工作带宽')value='80 MHz, center '+a[3];
  else if(k==='index'){value=a[2];meaning='本次轮播的网络索引为 '+a[2]+'。'}
  else if(k==='load')value=(a[2]+a[3]*256)+' stations, '+a[4]/255*100+'% utilization';
  else if(k==='period'&&g==='轮播周期')value=a[3]+' BSSIDs, '+a[4]+' beacon intervals';
  else if(k==='exclude')value='Excluded tag '+a[4];
  else if(k==='info'&&g==='邻居报告'){value=wireValue(a);cn='候选接入点能力';meaning='报告方认为候选接入点可达，且处于同一移动域。'}
  else if(k==='mode'&&g==='切换建议'){cn='建议内容';value='Candidate list included';meaning='发送方附带了候选网络列表。'}
  else if(k==='mode'&&g==='运行模式')meaning=bit(0)?'此通知请求启用 EMLSR。':'此通知关闭 EMLSR，本例省略了链路位图。';
  else if(k==='preference')value=a[2];
  else if(k==='timer'||k==='listen'||k==='valid')value=n+' beacon intervals';
  else if(k==='trigger')value=b?'Start / Continue':'Stop';
  else if(k==='tod'||k==='toa'){
    const valid=number('follow')!==0;
    value=valid?n/10+' ns':'Not available';
    meaning=valid?'测距应答端记录的'+cn+'为 '+value+'。':'跟随令牌为零，当前时间戳是占位值，无法用于测距。';
  }else if(k==='mldcap'||k==='capOp'){
    value=wireValue(a);
    add('Maximum Number of Simultaneous Links','同时工作链路上限',0,4,bit(0,4)+1,'这是能力上限，仍要检查关联时接受了哪些链路。');
    meaning='本例通告最多同时使用 '+(bit(0,4)+1)+' 条链路。';
  }else if(k==='link'||k==='staCtrl'){
    value='Link '+bit(0,4);meaning='这份信息对应链路 '+bit(0,4)+'。编号本身不表示频段。';
    add('Link ID','链路编号',0,4,bit(0,4),meaning);
  }else if(k==='h2e'){
    value=bit(5)?'SAE H2E supported':'Not advertised';meaning='接入点通告支持 SAE Hash-to-Element，实际选择仍需对照认证过程。';
  }else if(k==='mdid')value=hexBytes(a);
  else if(k==='r0')value=wireText(a.slice(2));
  else if(k==='r1')value=wireMac(a.slice(2));
  else if(k==='micCtl')value='Element count '+a[1];
  else if(k==='parameters'&&g==='协商'){
    value='TID '+bit(2,4)+', buffer size '+bit(6,10);
    meaning='本例为队列 '+bit(2,4)+' 申请或确认 '+bit(6,10)+' 个缓冲位置。';
    add('TID','业务队列',2,4,bit(2,4),'按队列分别维护确认窗口。');
    add('Buffer Size','缓冲规模',6,10,bit(6,10),'窗口大小不等于本次已经发送的数据量。');
  }else if(k==='wmm'){value='U-APSD: AC_VO';meaning='终端为语音队列申请了自动省电交付，本次服务期最多接收两份。'}
  else if(k==='oui')value='Microsoft WMM Parameter';
  else if(k==='qos'&&g!=='WMM参数')meaning=get('bsrControl')?f.note:'这份数据属于 TID '+(b&15)+'，'+(bit(7)?'包含聚合子帧。':'未设置子帧聚合标志。');
  else if(k==='llc')value='EAPOL (0x888e)';
  else if(k==='ipn')value=n;
  else if(k==='mimo')value='Nc '+(bit(0,3)+1)+', Nr '+(bit(3,3)+1);
  else if(k==='snr')value=(88+(b>127?b-256:b))/4+' dB';
  else if(k==='mcs')meaning='接收记录给出的调制编码为 '+value+'。';
  else if(k==='known2')value='GI and LTF known';
  else if(k==='md'&&!wireHeader(f))value=hexBytes(g==='FD可选项'?a.slice(0,2):a.slice(2,4));
  else if(k==='fdrsn'){
    value='PMF required, check full RSN';
    meaning='摘要提示管理帧保护为必需，认证方式仍要查完整的 RSN 元素。';
  }
  if(k==='qos'&&g==='WMM参数')meaning=bit(7)?'接入点通告支持 U-APSD。':'接入点没有通告 U-APSD 支持。';
  if(k==='policy')meaning='本例不通告通过分布系统进行快速切换。';
  if(k==='bar')meaning='发送方请求对端从指定序号开始返回确认结果。';
  if(k==='vhtInfo')meaning='本例支持 80 MHz 短保护间隔，未声明支持更宽的信道。';
  if(k==='known2')meaning='本例明确给出有效的保护间隔和训练符号数量。';
  if(g==='SAE'){
    const commit=get('transaction').octets[0]===1,down=get('sa').octets.every((v,i)=>v===get('bssid').octets[i]);
    if(k==='transaction'){
      filter='fixed.sae_message_type';
      cn='SAE 消息类型';value=commit?'Commit (1)':'Confirm (2)';
    }
    if(k==='status')value='Successful (0x0000)';
    if(k==='saeId')value=wireText(a);
    if(k==='saeGroup')value='256-bit random ECP group (19)';
    if(['scalar','element','confirm'].includes(k))value=a.map(frameHex).join('');
    if(!wireHeader(f))meaning=f.note;
    next=commit?(down?'检查两份 Commit 的组号和口令标识是否一致，再看双方的 Confirm。':'查看 AP 发回的 Commit，核对组号、标识和发送地址。'):
      down?'本例假设双方核验通过。继续核对关联响应和 EAPOL 四次握手。':'AP 核验来自终端的确认值。再看反方向的 Confirm。';
  }
  if(k==='delbaSet'){
    add('Initiator','原数据发起方',11,1,bit(11),'1 表示发送 DELBA 的是原数据发起方，0 表示原数据接收方。','fixed.delba.param.initiator');
    add('TID','业务标识',12,4,bit(12,4),'只释放这个方向上对应业务的块确认会话。','fixed.delba.param.tid');
  }
  if(k==='muCommon'){
    add('Trigger Type','触发类型',0,4,b&15,'类型 3 是 MU-RTS，要求符合条件的目标回复 CTS。','trigger.he.trigger_type');
    add('UL BW','信道宽度',18,2,(a[2]>>2)&3,'编码 0 代表 20 MHz。','trigger.he.ul_bw');
  }
  if(k==='muTarget'){
    add('AID12','目标关联标识',0,12,bit(0,12),'核对本机的关联标识，不能只看广播接收地址。','trigger.he.user_info.aid12');
    add('RU Allocation','响应频段',13,7,bit(13,7),'本例取 61，在主 20 MHz 上回复 CTS。','trigger.he.ru_allocation');
  }
  if(k==='goIntent'){
    add('Tie Breaker','平局裁决位',0,1,bit(0),'双方都选 8 时，裁决位为 1 的一方成为组主。');
    parts.at(-1).filter='wifi_p2p.go_intent_tie_breaker';
  }
  if(k==='ndpState'){
    add('Type','消息类型',0,4,bit(0,4),'类型 0 为请求，1 为响应。');
    parts.at(-1).filter='wifi_nan.ndp.type';
    add('Status','响应状态',4,4,bit(4,4),'响应中 0 为继续，1 为接受，2 为拒绝。');
    parts.at(-1).filter='wifi_nan.status';
  }
  if(k==='ndpaToken'){
    add('Variant','公告格式',0,2,bit(0,2),'编码 2 表示 HE，每个 STA Info 占 4 字节。','ndp.token.variant');
    add('Token Number','探测令牌',2,6,bit(2,6),'与 HE MIMO Control 的 B30–35 比较。','ndp.token.number');
  }
  if(k.startsWith('ndpaSta')){
    add('AID11','关联标识',0,11,bit(0,11),'在发起探测的 AP 下核对关联表。','he_ndp.sta_info.aid11');
    add('RU Start Index','起始资源单元',11,7,bit(11,7),'本例从索引 0 开始。','he_ndp.sta_info.ru_start');
    add('RU End Index','结束资源单元',18,7,bit(18,7),'与反馈覆盖的最后一个资源单元核对。','he_ndp.sta_info.ru_end');
    add('Feedback Type and Ng','反馈类型与分组',25,2,bit(25,2),'本例请求 MU 反馈，Ng 为 4。核对报告中的反馈类型和分组。','he_ndp.sta_info.feedback_type_and_ng');
    add('Disambiguation','消歧位',27,1,bit(27),'B27 置 1，避免 VHT 终端按旧格式把后半段误认成自己的 AID。此位与 BCC 或 LDPC 的选择无关。','he_ndp.sta_info.disambiguation');
    add('Codebook Size','码本大小',28,1,bit(28),'本例 MU 码本 0 用 7 位表示 φ，5 位表示 ψ。','he_ndp.sta_info.codebook_size');
    add('Nc','矩阵列数编码',29,3,bit(29,3),'编码加一，要求反馈矩阵有 '+(bit(29,3)+1)+' 列。','he_ndp.sta_info.nc');
  }
  if(k==='mimo'){
    meaning='本例反馈矩阵为 '+(bit(3,3)+1)+' 行、'+(bit(0,3)+1)+' 列，探测令牌为 '+bit(30,6)+'。';
    const control=(key,cn,start,width,desc)=>add(key,cn,start,width,bit(start,width),desc,'he.mimo.'+key);
    control('nc_index','矩阵列数',0,3,'编码 0 加一得到一列，平均信噪比只占一个字节。');
    control('nr_index','矩阵行数',3,3,'编码 1 加一得到两行。两行一列的矩阵每个反馈位置用一对角度表示。');
    control('bw','反馈带宽',6,2,'带宽编码 0 表示 20 MHz。结合 RU 范围和分组方式确定反馈位置。');
    control('grouping','子载波分组',8,1,'Ng 为 4。带边和直流附近另有反馈位置，整个 20 MHz 示例共 64 组。');
    control('codebook_info','量化码本',9,1,'本例的 MU 码本 0 用 7 位表示 φ、5 位表示 ψ，每组共 12 位。');
    control('feedback_type','反馈类型',10,2,'类型 1 表示 MU 反馈。角度矩阵之后还有各位置的信噪比差值。');
    control('remaining_feedback_segs','剩余分段',12,3,'后面还有 0 段。结合首段标志，可知本帧装下了整份反馈。');
    control('first_feedback_seg','是否首段',15,1,'这是反馈的第一段。再看剩余段数，判断是否还要等待后续分段。');
    control('ru_start_index','起始资源单元',16,7,'从索引 0 开始反馈。本字段和 RU End Index 共同限定反馈频段。');
    control('ru_end_index','结束资源单元',23,7,'终点索引为 8。起止索引 0 到 8 在本例覆盖整个 20 MHz 频段。');
    control('sounding_dialog_token_num','探测对话令牌',30,6,'用令牌 '+bit(30,6)+' 回查同一 AP 的 NDPA，核对用户和探测轮次。');
  }
  if(k==='snr'){
    meaning='这条流的平均信噪比为 '+value+'。码值 12 代入 (88 + 12) ÷ 4 得到 25。';
    next='结合 MU 专用报告里的差值，查看同一条流在各个反馈位置的信噪比。';
  }
  if(k==='angles'||k==='deltaSnr'){
    const matrix=k==='angles',width=matrix?12:4;
    value=matrix?'64 matrices':'64 deltas';
    meaning=matrix?'每个反馈位置有一对量化角度。64 × 12 位共 96 字节。':'64 个差值各占 4 位，共 32 字节。按与反馈矩阵相同的子载波顺序排列。';
    next=matrix?'对照相同 SCIDX 的其他终端反馈，判断空间方向能否分离。':'把这些差值与平均信噪比一起读，观察频段内的起伏。';
    for(const [i,sc] of heTones.entries()){
      const start=i*width,byte=start>>3,word=(a[byte]|(a[byte+1]<<8))>>(start%8);
      if(matrix){
        const phi=word&127,psi=(word>>7)&31;
        add('SCIDX','子载波 '+sc+' · 压缩角度',start,width,sc+', φ11:'+phi+', ψ21:'+psi,
          '第 '+(i+1)+' 组的 φ₁₁ 索引是 '+phi+'，ψ₂₁ 索引是 '+psi+'。它们是量化码本中的编号，不能直接读成度数。',
          'he.action.he_mimo_control.scidx');
      }else{
        const delta=(word&7)-(word&8),avg=(88+number('snr'))/4;
        add('SCIDX '+sc,'子载波 '+sc+' · 信噪比差值',start,width,(delta>0?'+':'')+delta+' dB',
          '平均信噪比为 '+avg+' dB。此处'+(delta===0?'与平均值相同':(delta>0?'高出 ':'低于 ')+Math.abs(delta)+' dB')+'，本例得到 '+(avg+delta)+' dB。');
      }
      parts.at(-1).scidx=sc;
    }
    prefer=0;
  }
  if(k==='mapCtrl')meaning=bit(2)?'本轮使用默认链路映射。':'本轮逐个指定各业务队列可使用的链路。';
  if(/^id\d+$/.test(k))meaning='此项确认对应 '+value+'，后面的起始序号和位图只适用于该项。';
  if(k==='reserved'&&g==='公共信息')meaning='公共部分到这里结束，下一段开始逐个列出用户。';
  if(g.endsWith('TWT')&&k==='control')meaning=(g==='广播TWT'?'这是广播调度。':'这是个体唤醒协商。')+'本例以 256 微秒为最短唤醒时长的单位。';
  if(g==='广播TWT'&&k==='info')meaning='广播调度编号为 '+bit(3,5)+'，本例持续 '+(a[1]+1)+' 个信标间隔。';
  if(filter)filter='wlan.'+filter;
  if(g==='EAPOL')filter={protocol:'eapol.version',type:'eapol.type',body:'eapol.len'}[k];
  if(g==='EAP')filter={code:'eap.code',identifier:'eap.id',length:'eap.len',method:'eap.type',name:'eap.identity'}[k];
  if(g.startsWith('消息')){
    const fields={descriptor:'eapol.keydes.type',keyLength:'eapol.keydes.key_len',replay:'eapol.keydes.replay_counter',
      info:'key_info',mic:'mic',rsc:'rsc',nonce:'nonce',keyData:'data',dataLen:'data_len'};
    const field=fields[k];
    if(field)filter=field.includes('.')?field:'wlan_rsna_eapol.keydes.'+field;
    if(k==='info')for(const p of parts)p.filter=filter+'.'+p.name.toLowerCase().replaceAll(' ','_');
  }
  if(g==='Radiotap·HE'){
    name='HE '+f.name;
    filter='radiotap.he.data_'+f.name.at(-1);
    if(k==='timing')filter+='.gi';
    if(k==='mcs')filter+='.data_mcs';
  }
  if(g==='随机接入'&&k==='basicA')cn='随机接入的额外限制';
  if(f.cn)cn=f.cn;
  if(f.filter)filter=f.filter;
  if(!meaning)meaning=f.note;
  return {f,name,cn,value:String(value),filter,meaning,next,parts,prefer};
}
