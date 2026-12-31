// Public, synthetic frames only. No live network, credential or key material.
// The same fields supply both the byte reader and the offline TShark fixtures.
function lessonPacket(kind,option,alternate=false) {
  const clock=kind==='beacon',response=kind==='dppResponse',dpp=kind==='presence'||response||kind==='dppRequest';
  if(kind==='he')return codingMetadata(option);
  if(kind==='random')return triggerFrame(3);
  const p=wireFrame(),{add}=p,g='MAC 头',ap=alternate?targetAp:exampleAp;
  const sta=kind==='private'?[2,0,0,0,0,10+option]:exampleSta;
  const pc=[2,0,0,0,0,9],group=[1,0,94,0,0,1];
  function field(key,name,cn,octets,note,format,filter){
    Object.assign(add('示例字段',key,name,octets,note,format),{cn,filter});
  }
  if(kind==='ack'){
    add(g,'fc','Frame Control',[212,0],'控制帧，子类型 13。普通 ACK 只需要一个接收地址。');
    add(g,'duration','Duration/ID',[0,0],'本次交换结束，不再预约后续传输。');
    add(g,'ra','Receiver Address',option==='ap'?ap:sta,'填入被确认帧的发送地址。这里没有序列号或接收位图。',byOrder);
    return p.finish(true);
  }
  const data=kind==='data',bridge=option==='bridge',up=['up','retry'].includes(option);
  const broadcast=clock||kind==='presence'||kind==='restricted'||option==='broadcast';
  const down=clock||kind==='reply'||kind==='restricted'||kind==='dppRequest';
  const flags=data?bridge?3:up?option==='retry'?9:1:2:0;
  const first=data?8:kind==='private'?0:clock||kind==='restricted'?128:208;
  add(g,'fc','Frame Control',[first,flags],data?
    'B8 To DS = '+(flags&1)+'，B9 From DS = '+((flags>>1)&1)+'。'+(bridge?'两个方向位都置位，序列控制后还有第四个地址。':'基础网络使用三个地址。'):
    '管理帧，子类型 '+(first>>4)+'。方向位都为零。');
  const groupFrame=broadcast||option==='group';
  add(g,'duration','Duration/ID',[groupFrame?0:44,0],groupFrame?'组地址不逐一等待普通 ACK。':'本例预留 16 μs 间隔和 28 μs 确认。');
  if(data){
    add(g,'ra','Address 1 · RA',bridge?targetAp:up?ap:broadcast?broadcastAddr:option==='group'?group:sta,
      bridge?'桥乙是这一跳的接收者。':up?'AP 先接收，再转发。':groupFrame?'首字节最低位是 1，表示组地址。全 FF 为广播。':'下行单播直接交给手机。',byOrder);
    add(g,'ta','Address 2 · TA',up?sta:ap,up?'手机发出这一帧，同时是源地址。':'发送者是本跳 AP 或桥甲。',byOrder);
    add(g,'third','Address 3',pc,up||bridge?'电脑是最终目的地。':'电脑是原始来源。',byOrder);
    add(g,'seq','Sequence Control',wireLE(37*16,2),'B4～15 为序号 37，B0～3 为分片号 0。重发时沿用。');
    if(bridge)field('fourth','Address 4','原始源地址',sta,'两方向位都为 1，第四地址记下原始发送者。',byOrder,'wlan.sa');
    add('载荷','data0','MSDU',[65,65,3],'3 B LLC 示例，服务接入点字节取 41，控制字节 03。未附应用数据。',byOrder);
    return p.finish(true);
  }
  add(g,'da','Address 1 · DA',broadcast?broadcastAddr:down?sta:ap,'本次管理消息的接收者，广播时为全 FF。',byOrder);
  add(g,'sa','Address 2 · SA',down?ap:sta,kind==='private'?'首字节 02 的 B0 为 0、B1 为 1，表示本地单播地址。':'发出管理帧的设备。',byOrder);
  add(g,'bssid','Address 3 · BSSID',dpp?broadcastAddr:ap,dpp?'尚未关联，使用通配标识。':'本例所属基本服务集。',byOrder);
  add(g,'seq','Sequence Control',wireLE(16*(clock?option+1:response?2:1),2),'序号按本例发出的帧递增，分片号为 0。');
  if(clock||kind==='private'||kind==='restricted'){
    const beacon=clock||kind==='restricted';
    if(beacon){
      add('固定参数','tsf','Timestamp',wireLE(1024000+(clock?option*102400:0),8),'小端，接入点时钟单位是微秒。');
      add('固定参数','interval','Beacon Interval',[100,0],'信标间隔 100 TU。');
    }
    add('固定参数','cap','Capability Information',[1,0],'B0 ESS 为 1，仅演示基础设施网络，省略其他能力。');
    if(!beacon)field('listenGap','Listen Interval','监听间隔',[2,0],'以信标间隔为单位，本例为 2。不是承诺每两帧一定唤醒。');
    const ssid=alternate?'Work':'Home';
    add('SSID','ssidHead','ID / Length',[0,4],'SSID 后随 4 字节名称。',byOrder);
    add('SSID','identifier','SSID',Array.from(ssid,c=>c.charCodeAt(0)),'示例网络名 '+ssid+'，用来区分两次接入。',byOrder);
    field('rateHeader','ID / Length','支持速率头',[1,3],'元素 1，接下来 3 个字节。',byOrder);
    for(const [i,value] of [140,152,176].entries()){
      add('支持速率','airRate'+i,'Rate '+(i+1),[value],'B7 为基本速率标志，低七位乘 0.5 得 Mbps。',oneByte);
    }
    if(kind==='restricted'){
      field('wakeHeader','ID / Length','唤醒元素头',[216,13],'TWT 元素。控制 1 B、广播参数 9 B 和受限业务信息 3 B。',byOrder);
      field('wakeCtrl','Control','协商类型',[8],'B2～3 取 2，使用广播 TWT 参数集。B5 为零，最短时间单位 256 μs。');
      field('wakeType','Request Type','广播参数类型',[104,2],'小端 0x0268。B1～3 取 4，B5 是最后一组，B7～9 推荐值 4。指数为 0。');
      field('wakeAt','Target Wake Time','目标时刻',[232,3],'短目标时刻取 1000，按 TSF 的局部位解释，不能单独还原完整时钟。');
      field('wakeMin','Nominal Minimum TWT Wake Duration','最短唤醒时长',[4],'本例最短时长为 4 × 256 μs = 1024 μs。');
      field('wakeCycle','TWT Wake Interval Mantissa','唤醒间隔尾数',wireLE(10240,2),'尾数 10240，乘 2 的零次幂得到 10240 μs。');
      field('wakeInfo','Broadcast TWT Info','广播唤醒信息',[9,1],'B0 置位，后续有受限业务信息。B3～7 为广播 TWT ID 1。高字节为持续性编码。');
      field('trafficFlags','Traffic Info Control','方向有效位',[1],'B0 为 1，下行位图有效。B1 为 0，上行位图不据此解释。高六位保留。');
      field('dlMap','Restricted TWT DL TID Bitmap','下行业务位图',[64],'0x40 的 B6 为 1，标出下行 TID 6。后续还需核对成员资格和实际发送。');
      field('ulMap','Restricted TWT UL TID Bitmap','上行业务位图',[0],'上行有效位未置位，不把零解释成上行拒绝。');
    }
    return {...p.finish(true),wireNote:'独立管理帧。只保留讲解所需的元素，未构造完整的设备能力、TIM 或安全配置。'};
  }
  add('动作','category','Category',[4],'类别 4，公共动作。',oneByte);
  if(dpp){
    add('动作','action','Public Action',[9],'9 表示厂商定义的公共动作，继续看组织标识和类型。',oneByte);
    field('wfaId','WFA OUI','组织标识',[80,111,154],'按原序读 50 6F 9A，代表 Wi-Fi Alliance。',byOrder);
    field('dppType','OUI Type','组织类型',[26],'0x1A 标识 DPP，后面还有套件与帧类型。');
    field('suiteId','Crypto Suite','套件标识',[1],'示例套件编号 1。这里只读标识。');
    if(kind!=='presence'){
      field('dppSubtype','DPP Frame Type','认证消息类型',[+response],response?'1 表示 Authentication Response。继续读 Status。':'0 表示 Authentication Request。只看公开消息头，不能据此确认认证结果。',oneByte);
      if(response){
        field('attributeId','Attribute ID','状态属性编号',[0,16],'按小端读作 0x1000，DPP Status。');
        field('attributeLength','Attribute Length','属性长度',[1,0],'只计算紧随其后的 1 B 状态值。');
        field('dppStatus','DPP Status','认证响应状态',[option],option?'1 表示不兼容。此轮在认证阶段停止，不能继续交付配置。':'0 表示该响应返回 OK。认证确认、配置和网络接入仍须逐项核对。',oneByte);
      }
      return {...p.finish(true),wireNote:'DPP 公开字段节选，省略其余属性和保护内容。FCS 只覆盖展示字节。'};
    }
    field('dppSubtype','DPP Frame Type','在场公告',[13],'类型 13 提示对端在场，不代表已获网络配置。');
    field('attributeId','Attribute ID','属性编号',[2,16],'0x1002，响应方引导密钥摘要属性。');
    field('attributeLength','Attribute Length','属性长度',[32,0],'32 B。编号与长度本身不计入。');
    field('dummyId','Bootstrap Key Hash','合成摘要占位',Array(32).fill(90),'固定的占位内容，不关联任何实际设备或密钥。',byOrder);
    return {...p.finish(true),wireNote:'独立 DPP 在场公告教学样本。32 B 为无效占位，不能用于认证。'};
  }
  add('动作','action','Public Action',[down?11:10],down?'GAS 初始响应，检查状态和对话令牌。':'GAS 初始请求，查询接入前的信息。',oneByte);
  add('动作','token','Dialog Token',[7],'双方用相同的令牌 7 配对。',oneByte);
  if(down){
    field('gasStatus','Status Code','查询状态',[0,0],'成功只指本次查询，不是接入许可。');
    field('gasDelay','GAS Comeback Delay','延后读取时间',[0,0],'为 0，响应直接带回所需内容。');
  }
  field('advHead','ID / Length','通告协议头',[108,2],'元素 108，后面是 2 B 通告协议元组。',byOrder);
  field('advRule','Query Response Info','查询响应信息',[0],'低七位和 B7 均清零。此例不分片。');
  field('advId','Advertisement Protocol ID','通告协议编号',[0],'编号 0 选择 ANQP。');
  field('queryLen','Query Length','查询载荷长度',wireLE(down?14:6,2),'包含整个 ANQP 元素，连同编号、长度各两字节。');
  field('anqpId','Info ID','查询元素编号',wireLE(down?268:256,2),down?'268 是域名列表。':'256 是查询列表。');
  field('anqpLen','Info Length','元素数据长度',wireLE(down?10:2,2),'只算此元素后面的内容，不含编号和长度。');
  if(down){
    field('domainLen','Domain Length','域名长度',[9],'后面紧跟 9 B 域名，无终止符。');
    field('domain','Domain Name','域名',Array.from(option?'home.test':'away.test',c=>c.charCodeAt(0)),'依次读出域名，再与本地服务资料比较。',byOrder);
  }else field('queryId','Query ID','请求的元素编号',wireLE(268,2),'0C 01 按小端得到 268，请求域名列表。');
  return p.finish(true);
}
function codingMetadata(option){
  const stbc=option==='stbc',dcm=option==='dcm',ldpc=option==='ldpc';
  const p=wireFrame(),g='Radiotap · HE';
  p.add(g,'known1','Data 1',[224,66],'HE SU。B5、6、7、9、14 标明 MCS、DCM、编码、STBC 和带宽已知。');
  p.add(g,'known2','Data 2',[6,0],'B1、2 置位，GI 与 LTF 符号数量已知。');
  p.add(g,'mcs','Data 3',[0,(dcm?16:0)+(ldpc?32:0)+(stbc?128:0)],
    `B8～11 是 MCS 0。B12 DCM = ${+dcm}，B13 编码为 ${ldpc?'LDPC':'BCC'}，B15 STBC = ${+stbc}。先查 Data 1 的已知位。`);
  p.add(g,'other','Data 4',[0,0],'未声明空间复用值有效，不从零推断。');
  p.add(g,'timing','Data 5',[128,stbc?1:0],'20 MHz，GI 0.8 μs，2× LTF。B8～10 给出 LTF 符号数编码。');
  p.add(g,'nsts','Data 6',[stbc?2:1,0],'低四位是时空流数，STBC 时两条时空流在本例只承载一条独立流。');
  return {...p.finish(false),wireNote:'截取接收端的 12 B HE 元数据。偏移从 Data 1 开始，未含 Radiotap 外层、MAC 帧与 FCS。'};
}
