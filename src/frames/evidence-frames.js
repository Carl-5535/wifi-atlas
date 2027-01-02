// Short, synthetic captures for the independent evidence modes. Values used
// in a decision are read back from the fields shown in the packet inspector.
function evidenceField(p,group,key,name,cn,bytes,note,filter='',format='低字节在前'){
  return Object.assign(p.add(group,key,name,bytes,note,format),{cn,filter});
}
function evidenceValue(frame,key){
  return wireNumber(frame.fields.find(f=>f.key===key));
}
function deleteAgreement(byOriginator,tid){
  const p=exchangeHeader(208,exampleAp,!byOriginator,41);
  p.add('动作','category','Category',[3],'类别 3 为块确认动作。',oneByte);
  p.add('动作','action','Block Ack Action',[2],'2 为 DELBA。后面直接给出拆除参数和原因，不复用 ADDBA 对话令牌。',oneByte);
  evidenceField(p,'拆除','delbaSet','DELBA Parameter Set','拆除参数',wireLE((tid<<12)|(+byOriginator<<11),2),
    'B0～10 保留。B11 指示发送 DELBA 的一方是否为原数据发起方，B12～15 为 TID。','wlan.fixed.delba.param');
  evidenceField(p,'拆除','delbaReason','Reason Code','拆除原因',[37,0],
    '37 表示发送方不再使用这项约定。具体会话取决于地址、方向和 TID。','wlan.fixed.reason_code');
  return p.finish(true);
}
function initialMuRts(aid){
  const p=wireFrame(),g='控制头';
  p.add(g,'fc','Frame Control',[36,0],'类型 1、子类型 2 为 Trigger，具体用途见后面的公共信息。');
  p.add(g,'duration','Duration/ID',[200,0],'本例在 MU-RTS 帧尾后再预约 200 μs，包含 CTS 及后续交换。');
  p.add(g,'ra','Receiver Address',broadcastAddr,'广播地址，具体目标在 User Info 内。',byOrder);
  p.add(g,'ta','Transmitter Address',targetAp,'本例发起交换的 AP 在链路 1 的地址为 …:03。',byOrder);
  evidenceField(p,'初始控制','muCommon','Common Info','触发公共信息',[3,0,2,128,2,0,192,127],
    'B0～3 取 3，为 MU-RTS。B17 要求检查介质，B18～19 取 0，对应 20 MHz。这里请求 CTS，不能套用 Basic Trigger 的上行时长计算。','wlan.trigger.he.common_info');
  evidenceField(p,'初始控制','muTarget','User Info','目标用户',wireLE(aid+61*2**13,5),
    'B0～11 给出目标 AID12。RU Allocation 的高七位取 61，在本例的主 20 MHz 回 CTS。其余保留位清零。','wlan.trigger.he.user_info');
  return p.finish(true);
}
// Public Action fragments. Address 3 is the NAN cluster ID or the P2P responder address.
function peerAction(nan,subtype,reply){
  const p=wireFrame(),g='MAC 头',group=nan?'数据路径':'组主协商';
  p.add(g,'fc','Frame Control',[208,0],'管理动作帧。这里展示未加密的教学片段。');
  p.add(g,'duration','Duration/ID',[44,0],'示例预留 16 μs 帧间隔和 28 μs 确认。');
  p.add(g,'da','Address 1 · DA',reply?exampleSta:targetAp,'当前接收方的管理地址。',byOrder);
  p.add(g,'sa','Address 2 · SA',reply?targetAp:exampleSta,'当前发送方的管理地址。',byOrder);
  p.add(g,'bssid','Address 3 · BSSID',nan?[80,111,154,1,0,1]:targetAp,nan?'示例 NAN 集群标识。':'使用本轮协商响应者乙的设备地址。',byOrder);
  p.add(g,'seq','Sequence Control',wireLE((40+subtype)*16,2),'高 12 位是帧序号。配对本轮交换要另查对话令牌。');
  p.add('动作','category','Category',[4],'类别 4 为公共动作。',oneByte);
  p.add('动作','action','Public Action',[9],'9 为厂商特定公共动作，继续读组织标识和类型。',oneByte);
  evidenceField(p,group,'peerOui','OUI','组织标识',[80,111,154],'50 6f 9a 为 Wi-Fi 联盟的组织标识。','wlan.tag.oui',byOrder);
  evidenceField(p,group,'peerKind','OUI Type','公共动作类型',[nan?24:9],nan?'0x18 为 NAN Action。':'0x09 为 P2P 公共动作。','wlan.tag.oui.wfa_subtype',oneByte);
  evidenceField(p,group,'peerSubtype','Subtype','消息子类型',[subtype],nan?'5 为数据路径请求，6 为响应。':'0 为组主协商请求，1 为响应，2 为确认。',nan?'wifi_nan.action.subtype':'wifi_p2p.public_action.subtype',oneByte);
  return p;
}
function ownerFrame(subtype,intent,tie,status=0){
  const p=peerAction(false,subtype,subtype===1),g='组主协商';
  const byte=(key,name,cn,x,note,filter)=>evidenceField(p,g,key,name,cn,[x],note,'wifi_p2p.'+filter,oneByte);
  byte('goToken','Dialog Token','对话令牌',5,'本轮请求、响应与确认都使用令牌 5。','public_action.dialog_token');
  const attrs=[];
  if(subtype)attrs.push([0,'goStatus','Status','协商状态',status,status?'状态 9 表示两端都要求成为组主，本轮失败。':'状态 0 表示这一步成功，仍需检查后续入组。','status']);
  if(subtype!==2)attrs.push([4,'goIntent','GO Intent','组主意愿',intent*2+tie,
    'B1～4 取 '+intent+'，B0 裁决位为 '+tie+'。高三位保留。响应的裁决位与请求相反。','go_intent']);
  evidenceField(p,g,'p2pIe','ID / Length','直连信息元素',[221,4+4*attrs.length],'厂商元素 221，长度含组织标识、类型和各属性。','wlan.tag.number',byOrder);
  evidenceField(p,g,'p2pVendor','OUI','直连元素组织标识',[80,111,154],'该元素由 Wi-Fi 联盟定义。','wlan.tag.oui',byOrder);
  evidenceField(p,g,'p2pKind','OUI Type','直连元素类型',[9],'类型 9，后续按 P2P 属性读取。','wlan.tag.vendor.oui.type',oneByte);
  for(const [id,key,...args] of attrs){
    byte(key+'Id','Attribute ID','属性编号',id,'编号 '+id+' 代表'+args[1]+'属性。','type');
    evidenceField(p,g,key+'Length','Length','属性长度',[1,0],'属性长度占两字节，按小端读为 1，只计属性值。','wifi_p2p.length');
    byte(key,...args);
  }
  return p.finish(true);
}
// Wireshark 4.6.0 reads both nibbles from the low half when deciding whether
// to read the responder NDI. Show a rejected response as the exact attribute
// slice, without padding it with a nonexistent address or relaxing PDML checks.
function pathAttribute(reply,rejected=false){
  const tail=!reply?[8,7]:rejected?[0]:[16,2,0,0,0,0,19];
  return [16,10+tail.length,0,9,reply?(rejected?33:17):0,rejected?2:0,2,0,0,0,0,18,3,...tail];
}
function nanPathFrame(reply,bytes){
  const p=peerAction(true,reply?6:5,reply);
  const part=(at,n,key,name,cn,note,filter)=>evidenceField(p,'数据路径',key,name,cn,bytes.slice(at,at+n),note,'wifi_nan.'+filter,n===1?oneByte:byOrder);
  part(0,1,'ndpHead','Attribute ID','数据路径属性','编号 0x10 表示 NDP 属性。','attribute.type');
  part(1,2,'ndpLength','Length','属性长度','两字节按低字节在前读出属性体长度。','attribute.len');
  part(3,1,'ndpToken','Dialog Token','对话令牌','令牌 9 配对本轮请求和响应。','dialog_token');
  part(4,1,'ndpState','Type and Status','消息类型与状态',reply?'低四位 1 表示响应，高四位 1 表示接受。':'低四位 0 表示请求。此时还没有对方的接受结果。','type_status');
  part(5,1,'ndpReason','Reason Code','原因码','本例未报告失败原因，值为零。','reason_code');
  part(6,6,'ndpInitiator','Initiator NDI','发起方数据接口','数据接口 …:12 与发起方发现接口 …:02 分开。','ndp.initiator_ndi');
  part(12,1,'ndpId','NDP ID','数据路径编号','本例路径编号 3，需与发起方数据接口一起核对。','ndp.id');
  part(13,1,'ndpControl','NDP Control','数据路径控制',reply?'B4 为 1，附响应方数据接口。':'B3 为 1，附服务发布实例编号。','ndp.ctrl');
  if(reply)part(14,6,'ndpResponder','Responder NDI','响应方数据接口','对端给出 …:13，能否交付仍查路径状态。','ndp.responder.ndi');
  else part(14,1,'publishId','Publish ID','发布实例编号','选择 …:03 的发布实例 7，未向另一发布者发起请求。','publish_id');
  return p.finish(true);
}
function soundingAnnouncement(token){
  const p=wireFrame(),g='控制头',group='探测名单';
  p.add(g,'fc','Frame Control',[84,0],'类型 1、子类型 5 为 NDP Announcement。具体格式看探测令牌的低两位。');
  p.add(g,'duration','Duration/ID',wireLE(500,2),'为后续训练和反馈交换预留 500 μs，示例给定。');
  p.add(g,'ra','Receiver Address',broadcastAddr,'通知多台终端，逐个查看后面的 STA Info。',byOrder);
  p.add(g,'ta','Transmitter Address',exampleAp,'发起本轮探测的 AP。',byOrder);
  evidenceField(p,group,'ndpaToken','Sounding Dialog Token','探测对话令牌',[token*4+2],
    'B0–1 取 2，表示 HE 格式。B2–7 取 '+token+'，应与报告的六位令牌匹配。','wlan.ndp.token',oneByte);
  for(const aid of [3,4]){
    evidenceField(p,group,'ndpaSta'+aid,'STA Info','探测终端信息',[aid,0,32,10],
      'B0–10 是 AID '+aid+'。RU 起止索引为 0 和 8。末字节 0x0A 中，B25～26 编码 1 请求 MU 反馈，Ng 为 4。B27 置 1 用于消歧，B28 选码本 0，B29～31 编码 0 表示一列。','wlan.he_ndp.sta_info');
  }
  return p.finish(true);
}
// 5 GHz transition pair. Each vendor IE identifies the *other* BSS.
function hotspotFrame(secure,kind){
  const openName=Array.from('Studio',c=>c.charCodeAt(0)),oweName=[...openName,45,79,87,69];
  const self=secure?exampleAp:targetAp,peer=secure?targetAp:exampleAp,peerName=secure?openName:oweName;
  const beacon=kind==='beacon',request=kind==='assoc';
  const frame=secure?accessFrame(3,kind):beacon?discoveryFrame('beacon',0,{mode:0,omitRsn:true}):joinSample(request?4:5);
  const changes={bssid:[self], [request?'da':'sa']:[self]};
  if(!secure)changes.cap=[[1,0],'B0 ESS 为 1，B4 Privacy 为 0。这个开放入口没有 RSN 元素。'];
  if(secure&&request)changes.ssid=[[0,oweName.length,...oweName],'请求中填写 10 B 的 Studio-OWE，名称来自开放入口的过渡元素。'];
  if(secure&&beacon)changes.ssidHead=[[0,0],'加密入口在信标中隐藏名称，长度为 0。名称可从开放入口的过渡元素核对。'];
  const addressed=amendTrail(frame,changes);
  if(!beacon)return addressed;
  const p=trailCopy(addressed,f=>!secure||f.key!=='identifier'),g='过渡入口';
  p.add(g,'transitionHead','Vendor Specific · ID / Length',[221,11+peerName.length],'ID 221，内容为组织标识 3 B、类型 1 B、对端地址 6 B、名称长度 1 B 和名称。',byOrder);
  evidenceField(p,g,'transitionOui','WFA OUI','组织标识',[80,111,154],'按原序读取 50 6F 9A，继续核对厂商类型。','',byOrder);
  evidenceField(p,g,'transitionType','OUI Type','过渡模式类型',[28],'0x1C 表示 OWE Transition Mode。两个入口各发一份指向对方的信息。','',oneByte);
  evidenceField(p,g,'other','BSSID','另一入口地址',peer,'读到的是另一入口的 BSSID。当前信标的发送方另看 MAC 头。','',byOrder);
  evidenceField(p,g,'peerLength','SSID Length','另一入口名称长度',[peerName.length],'只计算紧接其后的名称字节。','',oneByte);
  evidenceField(p,g,'peerName','Transition SSID','另一入口名称',peerName,'按 ASCII 读作 '+wireText(peerName)+'。要确认实际去向，继续核对关联请求的目的地址。','',byOrder);
  return p.finish(true);
}
function cacheRequest(present){
  const base=accessFrame(2,'request');
  if(!present)return base;
  const p=trailCopy(amendTrail(base,{rsn:[[48,38],'20 B 安全参数后有 2 B 数量和一个 16 B 标识。']}));
  p.add('安全能力','pmkid','PMKID Count',[1,0],'按小端读取，01 00 表示列表里有一项。');
  evidenceField(p,'安全能力','cacheId','PMKID','缓存标识',Array.from({length:16},(_,i)=>i),
    '00 到 0f 是合成标识，按字节顺序比对全部 16 B。只表明终端提出复用候选，需核对目标记录。','wlan.pmkid.akms',byOrder);
  return p.finish(true);
}
function filsAuth(reply,failed=false){
  const frame=amendTrail(joinSample(reply?3:2),{
    algo:[[4,0],'04 00 表示 FILS 共享密钥认证，不使用 PFS。这里已找到目标 AP，与 FILS Discovery 分属不同阶段。'],
    status:[[+failed,0],!reply?'请求中的零不表示认证已通过。':failed?'状态 1，未指定具体失败原因。':'状态 0，仍需检查关联结果。']
  });
  for(const field of frame.fields)if(field.group==='开放系统认证')field.group='FILS 认证';
  return {...frame,wireNote:'只展示认证帧头与固定参数。省略 FILS 元素和认证材料，FCS 按所示字节计算。'};
}
function queueReportFrame(station,count,remaining){
  // One BE TID. 2 variant bits + Control ID (4) + BSR (26).
  const p=wireFrame(),g='MAC 头';
  p.add(g,'fc','Frame Control',[200,129],'上行 QoS Null，B15 为 1，QoS Control 后还有 4 B HT Control。');
  p.add(g,'duration','Duration/ID',wireLE(remaining,2),'从触发帧的预约中扣除 SIFS 和本轮上行，剩余 '+remaining+' μs。');
  p.add(g,'ra','Receiver Address',exampleAp,'本轮发起轮询的 AP。',byOrder);
  p.add(g,'ta','Transmitter Address',station,'查关联表，将发送地址与触发帧的 AID 配对。',byOrder);
  p.add(g,'third','Address 3',exampleAp,'本例为上行空数据帧，不含用户载荷。',byOrder);
  p.add(g,'seq','Sequence Control',[0,0],'本例填零，不能据此估计队列长度。');
  p.add(g,'qos','QoS Control',[32,0],'TID 0，B5–6 为 1，No Ack。积压量读下一字段的 BSR。');
  const report=3+3*4+2**6+2**14+count*2**16+count*2**24;
  evidenceField(p,'缓存状态','bsrControl','HT Control','缓存状态报告',wireLE(report,4),
    'B0–1 为 3，B2–5 为 3。B6–9 只选 BE，B10–11 为 0，B12–13 为 0。B14–15 为 1，每单位 256 B。B16–23 和 B24–31 分别为最高优先级队列和全部所报队列的量化值。','wlan.htc.he.a_control.ctrl_id');
  return p.finish(true);
}
function gcrResponse(member,acknowledged){
  const p=wireFrame(),g='块确认';
  p.add(g,'fc','Frame Control',[148,0],'Block Ack。检查 BA Control 判断是否为组播反馈。');
  p.add(g,'duration','Duration/ID',[0,0],'本例不继续预约。');
  p.add(g,'ra','RA',exampleAp,'AP 收集各成员反馈。',byOrder);
  p.add(g,'ta','TA',[2,0,0,0,0,member+2],'发送反馈的成员，不能用组地址代替它。',byOrder);
  p.add(g,'control','BA Control',[12,0],'B1–4 取 6，GCR BlockAck。B12–15 取 0，本例核对 TID 0。');
  p.add(g,'ssn','Starting Sequence Control',wireLE(100*16,2),'高 12 位为起始序号 100，低四位为零。');
  evidenceField(p,g,'gcrGroup','GCR Group Address','组地址',[1,0,94,0,0,1],'6 B 组地址相同，同一 TID 下再核对起始序号。','wlan.ba.gcr_group_addr',byOrder);
  p.add(g,'bitmap','Block Ack Bitmap',[+acknowledged,...dummyOctets(7)],'这份 BA 已收到。只发了序号 100，读首字节 B0，1 表示已确认，0 表示未确认。',byOrder);
  return {...p.finish(true),sentCounts:[1]};
}
function prepFrame(relayed,sn){
  const p=wireFrame(),g='MAC 头',a=exampleAp,b=exampleSta,c=targetAp;
  p.add(g,'fc','Frame Control',[208,0],'Action 帧，后续类别和动作码给出路径选择用途。');
  p.add(g,'duration','Duration/ID',[0,0],'不模拟后续预约。');
  p.add(g,'da','Address 1 · DA',a,'路径请求的发起者 A 收到回复。',byOrder);
  p.add(g,'sa','Address 2 · SA',relayed?b:c,'最后一跳的发送地址，也是 A 考虑的下一跳。',byOrder);
  p.add(g,'bssid','Address 3',relayed?b:c,'本例 Mesh 管理帧的第三地址取发送节点地址，路径的目标另看 PREP。',byOrder);
  p.add(g,'seq','Sequence Control',[16,0],'MAC 序号 1，判断路径新鲜度用帧体内的目标序号。');
  p.add('路径选择','category','Category',[13],'类别 13，Mesh。',oneByte);
  p.add('路径选择','action','Action',[1],'动作 1，HWMP 路径选择。',oneByte);
  evidenceField(p,'PREP','prepHead','ID / Length','路径回复元素',[131,31],'元素 131，内容 31 B。本例无外部地址。','',byOrder);
  const field=(key,cn,data,note)=>evidenceField(p,'PREP','prep_'+key,key,cn,data,note,'wlan.hwmp.'+key,data.length===6?byOrder:'低字节在前');
  field('flags','标志',[0],'地址扩展位为零，不插入额外地址。');
  field('hopcount','已过跳数',[+relayed],'发送这份回复前已经过的跳数，不含至 A 的一跳。');
  field('ttl','剩余跳数',[8-relayed],'转发时逐跳递减，不能当作路径代价。');
  field('targ_sta','目标地址',c,'目的节点 C，末字节 03。先确认比较的是同一个目的。');
  field('targ_sn','目标序号',wireLE(sn,4),'同一目的下比较目标序号。本例数值相邻且不回绕。');
  field('lifetime','有效时间',wireLE(1000,4),'示例有效期 1000 TU，两条候选均未超时。');
  field('metric','累计度量',wireLE(relayed?3:0,4),'只含到本跳发送者的累计值。A 还需加上自己的最后一跳代价。');
  field('orig_sta','发起地址',a,'A 是本次查路的发起节点。');
  field('orig_sn','发起序号',wireLE(7,4),'关联同一轮请求，不能替代目标序号判断新鲜度。');
  return p.finish(true);
}
// A documented IPv4 header (192.0.2.1 → 192.0.2.2) with empty UDP
// datagram. Keep the network-layer bytes unchanged across TID choices.
function markedData(tid,seq=1,ip=true){
  const p=wireFrame(),g='MAC 头';
  p.add(g,'fc','Frame Control',[136,1],'上行 QoS Data，To DS 为 1。');
  p.add(g,'duration','Duration/ID',[0,0],'本例不展开预约时长。');
  p.add(g,'ra','RA',exampleAp,'接收数据的 AP。',byOrder);
  p.add(g,'ta','TA',exampleSta,'同一台发送终端。',byOrder);
  p.add(g,'third','Address 3',[2,0,0,0,0,9],'最终目的地址。',byOrder);
  p.add(g,'seq','Sequence Control',wireLE(seq*16,2),'取高 12 位作为序号，同一发送端和 TID 下比较。');
  p.add(g,'qos','QoS Control',[tid,0],'B0–3 为 TID '+tid+'。本例按用户优先级写入，未聚合 MSDU。');
  if(ip){
    const field=(key,name,cn,bytes,note,filter)=>evidenceField(p,'业务标记',key,name,cn,bytes,note,filter,networkOrder);
    field('snap','LLC / SNAP','网络协议封装',[170,170,3,0,0,0,8,0],'末两字节 08 00 指向 IPv4。','llc.type');
    field('ipHead','Version / IHL','版本与首部长度',[69],'高半字节 4，低半字节 5，对应 20 B IPv4 头。','ip.version');
    field('dsByte','Differentiated Services','区分服务字段',[186],'0xba 右移两位得 DSCP 46，低两位 ECN 为 2，不参与本例映射。','ip.dsfield');
    field('ipRest','IPv4','其余网络层首部',[0,28,0,1,0,0,64,17,246,18,192,0,2,1,192,0,2,2],'总长 28 B，协议号 17。此处固定 18 B，不随无线队列改变。','ip.len');
    field('udpHeader','UDP','数据报头',[192,0,192,1,0,8,0,0],'长度 8 B，无应用数据，示例未使用 UDP 校验和。','udp.length');
  }else p.add('载荷','data0','MSDU',[65,65,3],'三字节教学载荷，仅核对序号与业务队列。',byOrder);
  return p.finish(true);
}
function smpsRequest(dynamic){
  const p=capabilityFrame(4,0);
  return amendTrail(p,{flags:[[dynamic?70:66,0],'B2–3 为 '+(dynamic?'01，动态':'00，静态')+'省电。B1、B6 保持置位。另查 HT MCS 位图识别双流接收能力。']});
}
