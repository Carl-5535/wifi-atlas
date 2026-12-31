// Training values only. No secret material or cryptographic operations.
const authNames=['WPA2 · PSK','WPA3 · SAE','企业 802.1X','公共 OWE','管理帧保护'];
const authTypes=[2,8,1,18,2];
const networkOrder='高字节在前';
const trailBE=(value,n)=>wireLE(value,n).reverse();
const dummyOctets=(size,value=0)=>Array(size).fill(value);
function trailRsn(add,m,pairwise=4) {
  const pmf=m===1||m===3||m===4;
  const g='安全能力';
  add(g,'rsn','RSN · ID / Length',[48,pmf?26:20],'ID 48，长度从 Version 起算。本例启用保护时另列 2 B PMKID 数量和 4 B 组管理套件。',byOrder);
  add(g,'version','Version',[1,0],'示例采用 RSN 版本 1。');
  add(g,'cipher','Group Data Cipher',[0,15,172,4],'类型 4，组数据采用 CCMP-128。',byOrder);
  add(g,'pairs','Pairwise Cipher Count',[1,0],'接下来只有一个 4 B 的单播套件。');
  add(g,'pairCipher','Pairwise Cipher',[0,15,172,pairwise],pairwise===9?'类型 9 为 GCMP-256。与组数据套件分别核对。':'类型 4 为 CCMP-128。',byOrder);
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
// Public messages only, from IEEE P802.11-REVmd/D2.1 Annex J.10 as
// checked by wpa_supplicant's sae_tests(). No passwords or keys are bundled.
const saeReference='https://android.googlesource.com/platform/external/wpa_supplicant_8/+/2d52b3e57e5fee158a15f26ab9977ce0c62688a4/src/common/common_module_tests.c';
const saeOctets=hex=>hex.match(/../g).map(byte=>parseInt(byte,16));
const saeSta=saeOctets('827b919dd4b9'),saeAp=saeOctets('1eec49ea6488');
const saeBodies=[
  '1300eb3bab1964e4a0ab05925ddf3339519138bc65d6cdc0f813dd6fd4344eb4bfe44b5c21597658f4e3eddfb4b99f25b4d6540f32ff1fd5c530c60a794448610bc6de3d92bdbbd47d935980ca6cf8988ab6630be6764c885ceb9793970f695217eeff0d2170736b34696e7465726e6574',
  '13005564f045b2ea1e566cf1dd741f70d9be35d2df5b9a5502946ee03cf8dae27e1e05b8430eb7a99e24877ce69baf3dc580e309633d6b385f83ee1c3ec3591f1a5393c06e805ddceb2fde50930dd7cfebb987c6ff9666af164eb5184d8e6662ed6aff0d2170736b34696e7465726e6574',
  '010012d9d5c78c500526d36c41dbc56aedf2914cedddd7cad4a58c48f83dbde9fc77',
  '010002871cf906898b8060ec184143be77b8c08a8019b13eb6d0aef0d8383dfac2fd'
].map(saeOctets);
function saeExchange(step) {
  const down=step%2===1,commit=step<2,body=saeBodies[step],g='SAE';
  const {add,finish}=exchangeHeader(176,exampleAp,down,1+Math.floor(step/2));
  add(g,'algo','Authentication Algorithm',[3,0],'算法 3 是 SAE。双方先提交各自的参数，再分别确认本次交换。');
  add(g,'transaction','Authentication SEQ',[commit?1:2,0],commit?
    '事务号 1 表示 Commit。终端和 AP 各发一份，按地址区分方向。':
    '事务号 2 表示 Confirm。它与 MAC 序号和 Send-Confirm 分别计数。');
  add(g,'status','Status Code',[0,0],commit?
    '本例沿用公开测试向量的传统 SAE 流程。状态码 0 没有指示拒绝，也不能证明双方完成了确认。':
    '本帧状态码为 0。接收方还要核验确认值，才能采信对端的确认。');
  if(commit){
    add(g,'saeGroup','Group Id',body.slice(0,2),'组 19 对应 P-256。本组的标量占 32 字节，元素由两个各 32 字节的坐标组成。');
    add(g,'scalar','Scalar',body.slice(2,34),'发送方本轮提交的公开标量。双方各自生成，数值通常不同。只比较两行是否相等无法判断认证结果。',byOrder);
    add(g,'element','Finite Field Element',body.slice(34,98),'组 19 的公开元素共 64 字节。前 32 字节是 X 坐标，后 32 字节是 Y 坐标，与同方向的标量配套。',byOrder);
    add(g,'idHead','Password Identifier · ID / Length / Ext',body.slice(98,101),'扩展编号 33 指向口令标识。长度 13 包含扩展编号及其后的 12 字节标识。',byOrder);
    add(g,'saeId','Password Identifier',body.slice(101),'psk4internet 是公开向量中的口令标识，供双方选择约定的凭据。帧中没有传输口令本身。',byOrder);
  }else{
    add(g,'sendConfirm','Send-Confirm',body.slice(0,2),'这是发送方的确认计数。本例双方第一次发送都取 1，两个方向分别计数。');
    add(g,'confirm','Confirm',body.slice(2),'本例确认值为 32 字节。接收方根据本次交换验证对端的确认值。两个方向的值不同，只凭报文能解码无法判定核验成功。',byOrder);
  }
  return saeAddresses(finish(false),down);
}
function saeAddresses(frame,down,beacon=false){
  const dst=down?saeSta:saeAp,src=down?saeAp:saeSta;
  return amendTrail(frame,{da:[beacon?broadcastAddr:dst],sa:[src],bssid:[saeAp],ra:[dst],ta:[src],third:[saeAp]});
}
function accessFrame(m,kind,pairwise=4) {
  if(kind==='sae')return saeExchange(0);
  const beacon=kind==='beacon',reply=kind==='reply',p=trailCopy(beacon?discoveryFrame('beacon',0,{mode:0}):joinSample(reply?5:4),f=>f.group!=='RSN');
  if(!reply||m===3)trailRsn(p.add,m,pairwise);
  if(!beacon&&m===3) {
    p.add('OWE','owe','DH Parameter · ID / Length / Ext',[255,35,32],'扩展编号 32，内容为扩展号 1 B、组号 2 B 和本例 32 B 占位数据。',byOrder);
    p.add('OWE','group','Finite Cyclic Group',[19,0],'两端在关联交换中使用同一示例组号 19。');
    p.add('OWE','public','Public Key',dummyOctets(32,reply?187:170),'教学占位，不能当作有效公钥。这里仅比较出现时机和长度。',byOrder);
  }
  return m===1?saeAddresses(p.finish(false),beacon||reply,beacon):p.finish(true);
}
function eapolPacket(m,n,eapFailure=false) {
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
    const code=n===0&&eapFailure?4:n+3;
    add('EAP','code','Code',[code],['1 为 Request，认证方询问身份。','2 为 Response，终端按原标识响应。','3 为 Success。本例跳过中间的 EAP 方法交换。','4 为 Failure。和 Success 一样，长度为 4 B，无 Type 或失败原因字段。'][code-1],oneByte);
    add('EAP','identifier','Identifier',[n===0?9:1],n===0?'本例最后一个方法响应使用标识 9。':'本次 Identity 请求和响应配对使用 1。',oneByte);
    add('EAP','length','Length',trailBE(size,2),'从 Code 起包含 EAP 自身头。',networkOrder);
    if(n<0)add('EAP','method','Type',[1],'类型 1 为 Identity。Success 和 Failure 都没有这个字节。',oneByte);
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
  return m===1?saeAddresses(finish(false),down):finish(true);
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
  const conditions=pmf?['单播','组地址','终端不支持']:['正常完成','未收到 M4'];
  if(mode===0)conditions.push('凭据不一致');
  if(mode===2)conditions.push('EAP 失败','只见身份响应');
  const mismatch=mode===0&&condition===2,denied=mode===2&&condition===2,partial=mode===2&&condition===3;
  const steps=[s('通告','AP → 全部',pmf?'MFPC / MFPR = 1 / 1':'AKM 类型 '+authTypes[mode],
    pmf?'先检查 AP 要求，再看终端是否能接受。要求保护的网络不应在策略不符时继续建立普通连接。':'本例只提供一种 AKM。AP 允许的方案要和终端请求中选择的方案配对。',accessFrame(mode,'beacon'),pmf?'pmf':mode===1?'h2e':'akm')];
  if(mode===1)steps.push(
    s('终端提交','终端 → AP','Commit · 组 19','终端发送第一份 Commit。组号决定怎么读后面的标量和元素。这里使用公开测试向量，信标的 H2E 能力位只说明支持该方法。',accessFrame(1,'sae'),'saeGroup'),
    s('AP 提交','AP → 终端','Commit · 组 19','AP 也用事务号 1，返回自己的标量与元素。两份 Commit 选择同一组和同一口令标识，双方还要互相确认。',saeExchange(1),'element'),
    s('终端确认','终端 → AP','Confirm · 计数 1','事务号变成 2。终端发出第一份确认值，由 AP 核验。Confirm 不再携带 Commit 中的组号、标量和元素。',saeExchange(2),'sendConfirm'),
    s('AP 确认','AP → 终端','Confirm · 计数 1','AP 发送它的确认值，终端也要核验。本例假设双方核验通过，接下来才是关联和 EAPOL 四次握手。',saeExchange(3),'confirm'));
  if(pmf&&failed){
    const p=trailCopy(joinSample(6),f=>!['status','aid','rates'].includes(f.key));
    p.add('关联','status','Status Code',[31,0],'31 表示健壮管理帧保护策略不匹配。');
    p.add('关联','aid','AID',[0,0],'失败时本例不分配有效 AID。');
    p.add('关联','rates','Supported Rates',[1,3,140,152,176],'基本速率为 6、12 和 24 Mbps。关联结果看状态码。',byOrder);
    steps.push(s('请求','终端 → AP','MFPC = 0','终端未通告管理帧保护支持，本例 AP 明确要求它。',accessFrame(0,'assoc'),'pmf'),
      s('拒绝','AP → 终端','状态 31','关联被拒，后续不会出现本次连接的受保护管理帧。',p.finish(true),'status',true));
  }else{
    steps.push(s('关联请求','终端 → AP',mode===3?'组号 19':pmf?'同意保护':'选择 '+authNames[mode],
      mode===3?'本例选择 AKM 18，公钥参数元素随关联请求发出。后续需核对回应中的组号。':'核对终端选中的 AKM、成对套件和管理帧保护能力。',accessFrame(mode,'assoc'),mode===3?'group':pmf?'pmf':'akm'),
      s('关联响应','AP → 终端','状态 0 · AID 3',mode===3?'AP 在响应中也携带组号 19 和自己的公钥。OWE 不提供热点身份认证。':'关联成功后仍要看后续交换，不能只靠 AID 判断加密数据已经畅通。',accessFrame(mode,'reply'),mode===3?'public':'status'));
    if(pmf) {
      steps.push(s('建立保护','双方','握手已完成','本例假设成对和组管理保护均已就绪。可在 <a href="#features/wpa2">WPA2 的收发过程</a>跟踪四次握手。'),
        s('解除认证','AP → '+(group?'全部':'终端'),group?'BIP · MMIE':'单播 · CCMP',group?'检查组管理密钥标识、IPN 和完整性标签。正文可见，接收方仍须验证才能采信。':'检查单播帧的 Protected 位及保护封装。受保护的原因码需要在接收端验证后读取。',protectedNotice(group),group?'mmie':'fc'));
    }else{
      if(mode===2){
        steps.push(s('询问身份','AP → 终端','EAP Request','AP 是无线链路上的认证方，向终端发出 Identity 请求。',eapolPacket(mode,-2),'code'),
          s('身份响应','终端 → AP','EAP Response','Identifier 仍为 1。身份响应交给认证服务，随后还要完成具体 EAP 方法。',eapolPacket(mode,-1),'identifier'));
        if(partial)steps.push(s('记录中断','观察端','后续未知','记录到 Identity Response 为止。此时业务尚未放行，之后是否通过、端口最终是否开放均未知。',null,'',true));
        else if(denied)steps.push(
          s('方法交换','认证方 · 教学日志','末次 Response · ID 9','省略具体方法和后端交互。日志记下最后一份方法响应的标识 9。用它配对最终结果，不能沿用身份阶段的 1。'),
          s('EAP 失败','AP → 终端','Failure · ID 9','偏移 36 起为 04 09 00 04。Code 为 4，Identifier 为 9，长度按高字节在前读作 4 B。消息没有 Type，也未说明失败原因。',eapolPacket(mode,0,true),'code',true),
          s('查端口','AP · 授权日志','业务未放行','本次认证失败，AP 没有开始密钥握手。受控端口保持未授权，先前的关联成功仍然成立。',null,'',true));
        else steps.push(s('EAP 成功','AP → 终端','Success · ID 9','Code 为 3。省略的认证方法交换中，末次响应的标识是 9。假定已获得密钥材料，继续四次握手。仅靠 Success 还不能确认业务放行。',eapolPacket(mode,0),'code'));
      }
      if(denied||partial)return {modes:authNames,conditions,condition,steps,ledger:true,
        scope:'5 GHz · 企业接入。以 AP 的教学记录和空口消息核对关联、EAP 与授权。',figure:'身份响应之后，能否确定结果？',
        result:partial?'看到了身份响应，认证结果未知。没有结果帧就不能判定拒绝。':'收到 EAP Failure，AP 的端口记录也显示未授权。仅凭失败码无法定位具体原因。',
        limit:'身份为示例文本。省略具体认证方法、后端协议和其他接入尝试。',refs:{'RFC 3748 §4.2 · 成功与失败':'https://www.rfc-editor.org/rfc/rfc3748.html#section-4.2'}};
      const messages=['AP 发出本轮随机数，ACK 标志置位，MIC 标志尚未设置。','终端回送自己的随机数和安全信息，沿用 M1 的计数。AP 还要验证消息。','AP 继续使用先前的随机数，计数变为 2，Install、Secure 和加密数据标志置位。','终端以相同计数回应，Key Data 长度为 0。还需接收端确认通过，再看受保护数据。'];
      const last=mismatch?2:failed?3:4;
      for(let n=1;n<=last;n++)steps.push(s('M'+n,n%2?'AP → 终端':'终端 → AP','计数 '+Math.ceil(n/2),messages[n-1],eapolPacket(mode,n),'info'));
      if(mismatch){
        steps.push(s('核对结果','AP · 接收日志','M2 未通过','AP 收到与 M1 计数相同的 M2，但完整性核对未通过。M2 中的 Key MIC 标志只表示带有校验字段。该日志没有给出失败原因。',null,'',true),
          s('对照配置','两端 · 教学记录','凭据不一致','同一网络、同一次尝试，额外的配置记录确认两端使用的凭据不一致。这里结束观察，没有 M3 或 M4 可读。',null,'',true));
        return {modes:authNames,conditions,condition,steps,ledger:true,figure:'关联成功后停在 M2',
          scope:'5 GHz · PSK。对照「未收到 M4」，比较 AP 最后核实到哪一步。',
          result:'本例由两端记录确认凭据不同。只看到 M2 核对失败，或只发现缺少 M4，都不能单独证明口令错误。',
          limit:'教学日志单独给出核对结果。报文使用占位字节，只读消息顺序和标志，不执行密钥处理。',
          refs:{'Wireshark 4.6 · Key Info':dissector+'#L41904-L41914'}};
      }
      steps.push(failed?s('等待超时','AP 等待','未见 M4','本例 AP 未收到最后一条回应，可能再次发出 M3。需要双端记录才能区分 M3 漏收、M4 丢失或监听遗漏。',null,'',true):
        s('数据','接收端记录','首份数据通过','教学日志显示首份受保护数据已通过接收端校验并交付。只看握手头部不能得出这一结论。'));
    }
  }
  return {modes:authNames,conditions,condition,steps,
    scope:mode===1?'5 GHz · SAE 使用 IEEE P802.11-REVmd/D2.1 附录 J.10 的公开测试消息和地址。关联及后续握手为合成示例。':'5 GHz · 展开一个步骤，比较帧头与下一步。认证与关联只保留相关元素。',
    figure:pmf?trailReadings([['AP 要求','必需'],['终端支持',failed?'否':'是'],['后续处理',failed?'拒绝':group?'验证 MMIE':'单播解密']]):
      trailStrips([['AP 发送',[['M1 · 1',1,'yes'],['',1,'skip'],['M3 · 2',1,'yes'],['',1,'skip']]],['终端回应',[['',1,'skip'],['M2 · 1',1,'yes'],['',1,'skip'],[failed?'超时':'M4 · 2',1,failed?'no':'yes']]]]),
    result:pmf?(failed?'保护策略不匹配，停在关联阶段。':'同一份保护策略下，单播查成对保护，组地址查 MMIE。普通 Beacon 不属于这里演示的解除认证流程。'):
      '图中 M 后为消息序号，圆点后为本轮计数。'+(failed?'AP 已发出 M3，未见 M4。不能凭缺帧确定凭据有误或握手已完成。':['共享凭据已就绪，关联成功后再用 M1～M4 确认双方的密钥状态。','SAE 在关联前完成。关联成功后仍需经过 M1～M4。','EAP Success 之后还有 M1～M4。两段交换完成后，再检查数据是否交付。','OWE 在关联时交换公钥，再进行 M1～M4。数据受到保护，热点身份仍未验证。'][mode]),
    limit:mode===1?'SAE 展示公开测试消息的字段与收发顺序。本站不执行认证，后续 EAPOL 材料为教学占位。FCS 按展示字节计算。':'身份、Nonce、密钥相关内容、密文与完整性标签均为教学占位，仅 FCS 按展示字节计算。未执行真实认证或密钥处理。',
    refs:{...(mode===1?{'SAE · 公开测试消息':saeReference+'#254','Wireshark 4.6 · Commit 与 Confirm':dissector+'#L13952-L14085'}:{}),'Cisco · 802.11w':'https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/212576-configure-802-11w-management-frame-prote.pdf#page=2','Wireshark 4.6 · Key Info':dissector+'#L41904-L41914','RFC 3748 · EAP':'https://www.rfc-editor.org/rfc/rfc3748.html#section-4','RFC 8110 · OWE':'https://www.rfc-editor.org/rfc/rfc8110.html#section-4.3','RSNXE · H2E':hostFields+'#613','Linux 6.12 · MMIE':wlanSource+'#L1552-L1568'}};
}
