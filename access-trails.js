// Training values only. No secret material or cryptographic operations.
const authNames=['WPA2 · PSK','WPA3 · SAE','企业 802.1X','公共 OWE','管理帧保护'];
const authTypes=[2,8,1,18,2];
const networkOrder='高字节在前';
const trailBE=(value,n)=>wireLE(value,n).reverse();
const dummyOctets=(size,value=0)=>Array(size).fill(value);
function trailRsn(add,m) {
  const pmf=m===1||m===3||m===4;
  const g='安全能力';
  add(g,'rsn','RSN · ID / Length',[48,pmf?26:20],'ID 48，长度从 Version 起算。本例启用保护时另列 2 B PMKID 数量和 4 B 组管理套件。',byOrder);
  add(g,'version','Version',[1,0],'示例采用 RSN 版本 1。');
  add(g,'cipher','Group Data Cipher',[0,15,172,4],'类型 4，组数据采用 CCMP-128。',byOrder);
  add(g,'pairs','Pairwise Cipher Count',[1,0],'接下来只有一个 4 B 的单播套件。');
  add(g,'pairCipher','Pairwise Cipher',[0,15,172,4],'本例成对数据套件为 CCMP-128。',byOrder);
  add(g,'count','AKM Count',[1,0],'本例只列一种认证与密钥管理方案。');
  add(g,'akm','AKM Suite',[0,15,172,authTypes[m]],`类型 ${authTypes[m]} 在本例指向 ${m===4?'PSK':authNames[m]}。先看发送方，区分 AP 提供与终端选择。`,byOrder);
  add(g,'pmf','RSN Capabilities',[pmf?192:0,0],pmf?'本例 B7 MFPC、B6 MFPR 都为 1。接入要求支持管理帧保护。':'本例 B7、B6 均为 0。这里单独设定保护策略，不能从 AKM 编号推断。');
  if(pmf){
    add(g,'pmkid','PMKID Count',[0,0],'无 PMKID 列表。');
    add(g,'mgmtCipher','Group Management Cipher',[0,15,172,6],'类型 6 为 BIP-CMAC-128，组地址健壮管理帧按此验证完整性。',byOrder);
  }
  if(m===1) {
    add(g,'rsnxe','RSNXE · ID / Length',[244,1],'独立元素 ID 244，只携带一字节扩展能力。',byOrder);
    add(g,'h2e','Extended RSN Capabilities',[32],'低四位为能力字段长度减 1。B5 置位，表明 SAE Hash-to-Element 能力。仅凭该位不能确定本次具体使用的方法。',oneByte);
  }
}
function accessFrame(m,kind) {
  if(kind==='sae') {
    const p=exchangeHeader(176,exampleAp,false,21);
    p.add('认证','algo','Authentication Algorithm',[3,0],'算法 3 为 SAE。这里展示事务头，省去组参数和认证材料。');
    p.add('认证','transaction','Transaction Sequence',[1,0],'事务号 1 标记 Commit。双方交换 Commit 后还要交换 Confirm。');
    p.add('认证','status','Status Code',[0,0],'示例 Commit 填 0，未借此宣称已经完成认证。');
    return p.finish(true);
  }
  const beacon=kind==='beacon',reply=kind==='reply',p=trailCopy(beacon?discoveryFrame('beacon',0,{mode:0}):joinSample(reply?5:4),f=>f.group!=='RSN');
  if(!reply||m===3)trailRsn(p.add,m);
  if(!beacon&&m===3) {
    p.add('OWE','owe','DH Parameter · ID / Length / Ext',[255,35,32],'扩展编号 32，内容为扩展号 1 B、组号 2 B 和本例 32 B 占位数据。',byOrder);
    p.add('OWE','group','Finite Cyclic Group',[19,0],'两端在关联交换中使用同一示例组号 19。');
    p.add('OWE','public','Public Key',dummyOctets(32,reply?187:170),'教学占位，不能当作有效公钥。这里仅比较出现时机和长度。',byOrder);
  }
  return p.finish(true);
}
function eapolPacket(m,n) {
  const identity=n<1,down=n===-2||n===0||n===1||n===3;
  const {add,finish}=wireFrame(),g='数据头',h='EAPOL';
  add(g,'fc','Frame Control',[8,down?2:1],down?'数据帧，From DS 为 1。示例从 AP 发给终端。':'数据帧，To DS 为 1。示例从终端发给 AP。');
  add(g,'duration','Duration/ID',[44,0],'预留示例 SIFS 与 ACK 共 44 μs。');
  add(g,'ra','Address 1 · RA',down?exampleSta:exampleAp,'无线接收地址。',byOrder);
  add(g,'ta','Address 2 · TA',down?exampleAp:exampleSta,'无线发送地址。',byOrder);
  add(g,'third','Address 3',exampleAp,'本例 AP 同时承担认证方角色，第三地址为其本地地址。',byOrder);
  add(g,'seq','Sequence Control',wireLE((30+n)*16,2),'高 12 位为示例 MAC 序号，不能与 EAP 标识或 EAPOL 重放计数混用。');
  add('封装','llc','LLC / SNAP',[170,170,3,0,0,0,136,142],'最后两字节 88 8e 表示 EAPOL。AP 与后端的消息不在这条无线链路中。',byOrder);
  const keyData=n===2?accessFrame(m,'assoc').fields.filter(f=>f.group==='安全能力').flatMap(f=>f.octets):n===3?dummyOctets(56,204):[];
  const size=identity?(n===-1?9:n===-2?5:4):95+keyData.length;
  add(h,'protocol','Protocol Version',[2],'本例 EAPOL 版本 2。',oneByte);
  add(h,'type','Packet Type',[identity?0:3],identity?'0 表示 EAP Packet。':'3 表示 EAPOL-Key。',oneByte);
  add(h,'body','Packet Body Length',trailBE(size,2),`共 ${size} B，不含 4 B EAPOL 头和外层 FCS。`,networkOrder);
  if(identity){
    add('EAP','code','Code',[n+3],['1 为 Request，认证方询问身份。','2 为 Response，终端按原标识响应。','3 为 Success。本例跳过中间的 EAP 方法交换。'][n+2],oneByte);
    add('EAP','identifier','Identifier',[n===0?9:1],n===0?'本例最后一个方法响应使用标识 9。':'本次 Identity 请求和响应配对使用 1。',oneByte);
    add('EAP','length','Length',trailBE(size,2),'从 Code 起包含 EAP 自身头。',networkOrder);
    if(n<0)add('EAP','method','Type',[1],'类型 1 为 Identity。成功消息没有这个字节。',oneByte);
    if(n===-1)add('EAP','name','Identity',[68,101,109,111],'演示标识 Demo，不涉及真实身份。',byOrder);
  }else{
    const version=m===1||m===3?0:2;
    const info=[0,0x88,0x108,0x13c8,0x308][n]+version;
    const k='消息 M'+n;
    add(k,'descriptor','Descriptor Type',[2],'2 表示 RSN Key Descriptor。',oneByte);
    add(k,'info','Key Information',trailBE(info,2),`大端 0x${info.toString(16).padStart(4,'0')}。B0–2 版本 ${version}${!version?'（由 AKM 定义）':''}，B3 成对密钥，B6 Install = ${info>>6&1}，B7 ACK = ${info>>7&1}，B8 MIC = ${info>>8&1}，B9 Secure = ${info>>9&1}，B12 加密数据 = ${info>>12&1}。其余为 0。`,networkOrder);
    add(k,'keyLength','Key Length',trailBE(down?16:0,2),down?'本例成对密钥长度为 16 B。':'本例终端响应填零。',networkOrder);
    add(k,'replay','Replay Counter',trailBE(n<=2?1:2,8),'M1、M2 对应 1，M3、M4 对应 2。此处仅说明同一轮请求与回应的关系。',networkOrder);
    add(k,'nonce','Key Nonce',dummyOctets(32,n===4?0:n===2?34:17),n===4?'M4 示例为零。':n===2?'SNonce 占位。':'ANonce 占位，M1 与 M3 相同。',byOrder);
    add(k,'iv','Key IV',dummyOctets(16),'示例填零，保留固定位置。',byOrder);
    add(k,'rsc','Key RSC',dummyOctets(8),'组密钥接收序列计数位置，本例清零。',byOrder);
    add(k,'reserved','Reserved',dummyOctets(8),'保留区域，填零。',byOrder);
    add(k,'mic','Key MIC',dummyOctets(16,n===1?0:153),n===1?'M1 未设置 MIC 标志，保留 16 B 零值。':'16 B 占位，不能用于验证身份或完整性。',byOrder);
    add(k,'dataLen','Key Data Length',trailBE(keyData.length,2),`接着读取 ${keyData.length} B。长度为零时后面就是本例 MAC FCS。`,networkOrder);
    if(keyData.length)add(k,'keyData','Key Data',keyData,n===2?'示例重复关联请求中的 RSN 等元素。':'仅用固定字节标记加密数据所占空间。未编码真实组密钥。',byOrder);
  }
  return finish(true);
}
function protectedNotice(group) {
  const p=wireFrame(),{add}=p,g='管理头';
  add(g,'fc','Frame Control',[192,group?0:64],group?'本例组地址解除认证使用 BIP，正文可见，Protected Frame 位为 0。检查末尾 MMIE。':'单播解除认证，第二字节 B6 即整体 B14 置位。帧体按成对保护方式处理。');
  add(g,'duration','Duration/ID',[group?0:44,0],group?'组播不预留单播 ACK。':'预算 44 μs。');
  add(g,'da','Address 1 · DA',group?broadcastAddr:exampleSta,'先判断是组地址还是单播。',byOrder);
  add(g,'sa','Address 2 · SA',exampleAp,'来自本例 AP。',byOrder);
  add(g,'bssid','Address 3 · BSSID',exampleAp,'所属 BSS。',byOrder);
  add(g,'seq','Sequence Control',[16,0],'序号 1，分片号 0。');
  if(group) {
    add('正文','reason','Reason Code',[3,0],'这里使用离开网络的示例原因码 3。原因可读，仍需确认来源与完整性。');
    add('组地址保护','mmie','MMIE · ID / Length',[76,16],'ID 76，16 B 内容适用于本例 BIP-CMAC-128。',byOrder);
    add('组地址保护','kid','Key ID',[4,0],'示例组管理密钥标识为 4。');
    add('组地址保护','ipn','IPN',[1,0,0,0,0,0],'6 B 序号供接收端检查新鲜性。');
    add('组地址保护','mic','MIC',dummyOctets(8,153),'8 B 教学占位，不提供有效完整性证明。',byOrder);
  }else{
    add('单播保护','ccmp','CCMP Header',[1,0,0,32,0,0,0,0],'示例 PN 为 1，第四字节 B5 为扩展 IV 标志。',byOrder);
    add('单播保护','ciphertext','Encrypted Body',[170,170],'两字节密文占位，不能直接按明文原因码读取。',byOrder);
    add('单播保护','mic','MIC',dummyOctets(8,153),'完整性标签占位。仅有 Protected 位不代表校验通过。',byOrder);
  }
  return p.finish(true);
}
function accessTrail(mode,condition=0) {
  const s=trailStep,pmf=mode===4,group=condition===1,failed=pmf?condition===2:condition===1;
  const steps=[s('通告','AP → 全部',pmf?'MFPC / MFPR = 1 / 1':'AKM 类型 '+authTypes[mode],
    pmf?'先检查 AP 要求，再看终端是否能接受。要求保护的网络不应在策略不符时继续建立普通连接。':'本例只提供一种 AKM。AP 允许的方案要和终端请求中选择的方案配对。',accessFrame(mode,'beacon'),pmf?'pmf':mode===1?'h2e':'akm')];
  if(mode===1)steps.push(s('SAE','双方交换','Commit → Confirm','首先交换 SAE Commit，再相互确认。下方只保留第一个 Commit 的认证头。SAE 成功后仍要关联和完成四次握手。',accessFrame(1,'sae'),'algo'));
  if(pmf&&failed){
    const p=trailCopy(joinSample(6),f=>!['status','aid','rates'].includes(f.key));
    p.add('关联','status','Status Code',[31,0],'31 表示健壮管理帧保护策略不匹配。');
    p.add('关联','aid','AID',[0,0],'失败时本例不分配有效 AID。');
    steps.push(s('请求','终端 → AP','MFPC = 0','终端未通告管理帧保护支持，本例 AP 明确要求它。',accessFrame(0,'assoc'),'pmf'),
      s('拒绝','AP → 终端','状态 31','关联被拒，后续不会出现本次连接的受保护管理帧。',p.finish(true),'status',true));
  }else{
    steps.push(s('关联请求','终端 → AP',mode===3?'组号 19':pmf?'同意保护':'选择 '+authNames[mode],
      mode===3?'本例选择 AKM 18，公钥参数元素随关联请求发出。后续需核对回应中的组号。':'核对终端选中的 AKM、成对套件和管理帧保护能力。',accessFrame(mode,'assoc'),mode===3?'group':pmf?'pmf':'akm'),
      s('关联响应','AP → 终端','状态 0 · AID 3',mode===3?'AP 在响应中也携带组号 19 和自己的公钥。OWE 不提供热点身份认证。':'关联成功后仍要看后续交换，不能只靠 AID 判断加密数据已经畅通。',accessFrame(mode,'reply'),mode===3?'public':'status'));
    if(pmf) {
      steps.push(s('建立保护','双方','握手已完成','本例假设双方已建立成对和组管理保护。切换到家庭 PSK 可单独跟踪 EAPOL 消息。'),
        s('解除认证','AP → '+(group?'全部':'终端'),group?'BIP · MMIE':'单播 · CCMP',group?'检查组管理密钥标识、IPN 和完整性标签。正文可见，接收方仍须验证才能采信。':'检查单播帧的 Protected 位及保护封装。受保护的原因码需要在接收端验证后读取。',protectedNotice(group),group?'mmie':'fc'));
    }else{
      if(mode===2)steps.push(s('询问身份','AP → 终端','EAP Request','AP 是无线链路上的认证方，向终端发出 Identity 请求。',eapolPacket(mode,-2),'code'),
        s('身份响应','终端 → AP','EAP Response','Identifier 仍为 1。身份响应交给认证服务，随后还要完成具体 EAP 方法。',eapolPacket(mode,-1),'identifier'),
        s('EAP 成功','AP → 终端','EAP Success','省略后端往返和具体 EAP 方法。这里假设已成功获得密钥材料，继续四次握手。',eapolPacket(mode,0),'code'));
      const messages=['AP 发出本轮随机数，ACK 标志置位，MIC 标志尚未设置。','终端回送自己的随机数和安全信息，沿用 M1 的计数。AP 还要验证消息。','AP 继续使用先前的随机数，计数变为 2，Install、Secure 和加密数据标志置位。','终端以相同计数回应，Key Data 长度为 0。还需接收端确认通过，再看受保护数据。'];
      for(let n=1;n<=(failed?3:4);n++)steps.push(s('M'+n,n%2?'AP → 终端':'终端 → AP','计数 '+Math.ceil(n/2),messages[n-1],eapolPacket(mode,n),'info'));
      steps.push(failed?s('等待超时','AP 等待','未见 M4','本例 AP 未收到最后一条回应，可能再次发出 M3。需要双端记录才能区分 M3 漏收、M4 丢失或监听遗漏。',null,'',true):
        s('数据','接收端记录','首份数据通过','教学日志显示首份受保护数据已通过接收端校验并交付。只看握手头部不能得出这一结论。'));
    }
  }
  return {modes:authNames,conditions:pmf?['单播','组地址','终端不支持']:['正常完成','未收到 M4'],condition,steps,start:pmf||failed?steps.length-1:steps.findIndex(x=>x.label==='M1'),
    scope:'5 GHz · 展开一个步骤，比较帧头与下一步。认证与关联只保留相关元素。',
    figure:pmf?trailReadings([['AP 要求','必需'],['终端支持',failed?'否':'是'],['后续处理',failed?'拒绝':group?'验证 MMIE':'单播解密']]):
      trailStrips([['AP 发送',[['M1 · 1',1,'yes'],['',1,'skip'],['M3 · 2',1,'yes'],['',1,'skip']]],['终端回应',[['',1,'skip'],['M2 · 1',1,'yes'],['',1,'skip'],[failed?'超时':'M4 · 2',1,failed?'no':'yes']]]]),
    result:pmf?(failed?'保护策略不匹配，停在关联阶段。':'同一份保护策略下，单播查成对保护，组地址查 MMIE。普通 Beacon 不属于这里演示的解除认证流程。'):
      '图中 M 后为消息序号，圆点后为本轮计数。'+(failed?'AP 只确认到 M3 的发送，未证实握手完成。':['共享凭据已就绪，关联成功后再用 M1～M4 确认双方的密钥状态。','SAE 在关联前完成。关联成功后仍需经过 M1～M4。','EAP Success 之后还有 M1～M4。两段交换完成后，再检查数据是否交付。','OWE 在关联时交换公钥，再进行 M1～M4。数据受到保护，热点身份仍未验证。'][mode]),
    limit:'身份、Nonce、密钥相关内容、密文与完整性标签均为教学占位，仅 FCS 按展示字节计算。未执行真实认证或密钥处理。',
    refs:{'Cisco · 802.11w':'https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/212576-configure-802-11w-management-frame-prote.pdf#page=2','Wireshark 4.6 · Key Info':dissector+'#L57499-L57568','RFC 3748 · EAP':'https://www.rfc-editor.org/rfc/rfc3748.html#section-4','RFC 8110 · OWE':'https://www.rfc-editor.org/rfc/rfc8110.html#section-4.3','RSNXE · H2E':hostFields+'#618','Linux 6.12 · MMIE':wlanSource+'#L1445-L1462'}};
}
