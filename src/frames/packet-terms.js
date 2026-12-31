// Terms follow Wireshark 4.6.0 (packet-ieee80211.c). Keys are local to a
// family: e.g. "count" can be CSA, AKM or DTIM. Never infer a filter by translating a name.
const wireTypes={
  0:'Association Request',16:'Association Response',32:'Reassociation Request',48:'Reassociation Response',
  64:'Probe Request',80:'Probe Response',128:'Beacon frame',160:'Disassociation',176:'Authentication',
  192:'Deauthentication',208:'Action',36:'Trigger',84:'NDP Announcement',132:'Block Ack Request',148:'Block Ack',
  164:'PS-Poll',180:'Request-to-send',196:'Clear-to-send',212:'Acknowledgement',8:'Data',136:'QoS Data',200:'QoS Null'
};
const wireChinese={
  fc:'帧类型与控制标志',duration:'信道预约时长',da:'目的地址',sa:'源地址',ra:'接收地址',ta:'发送地址',third:'第三地址',
  bssid:'基本服务集标识',sequence:'序列与分片编号',seq:'序列与分片编号',qos:'服务质量控制',tsf:'接入点时钟',
  interval:'信标周期',cap:'网络能力',ssidHead:'网络名称元素头',identifier:'网络标识',ssid:'网络名称',
  primary:'主信道',offset:'次信道位置',htInfo:'工作参数',basic:'基本调制编码集合',width:'信道宽度',
  seg0:'频段 0 中心信道',seg1:'频段 1 中心信道',vhtBasic:'基本速率与空间流集合',params:'工作参数',
  color:'网络颜色',heWidth:'主频块带宽',he0:'主频段中心',he1:'第二中心频段',minRate:'最低速率',flags:'能力与存在标志',
  ehtBasic:'基本收发能力',ehtWidth:'整块带宽',eht0:'主频块中心',eht1:'整块中心',bitmap:'位图',indicator:'地址索引宽度',
  ctrl:'多链路控制',len:'公共信息长度',mld:'多链路设备地址',link:'链路编号',counter:'参数变更计数',eml:'增强多链路能力',
  mldcap:'多链路设备能力',length:'长度',uplink:'响应带宽与保护间隔',power:'接入点发射功率',reserved:'保留字段',
  userA:'用户 A 的资源分配',userB:'用户 B 的资源分配',basicA:'用户 A 的额外限制',basicB:'用户 B 的额外限制',
  header:'邻居记录布局',opclass:'工作类别',channel:'信道编号',time:'邻居信标时差',neighbor:'邻居标识',
  short:'网络短标识',psd:'功率谱密度',mldId:'多链路设备编号',linkInfo:'链路参数',prefix:'前置能力位',roles:'测距角色',
  category:'动作类别',action:'动作类型',token:'对话令牌',trigger:'测距触发',follow:'前次对话令牌',
  tod:'发送时刻',toa:'接收时刻',TODError:'发送时刻误差',TOAError:'接收时刻误差',candidate:'候选接入点',
  info:'参数信息',phy:'物理层类型',preference:'候选优先级',mode:'运行模式',timer:'解除关联倒计时',
  valid:'有效期',status:'处理状态',delay:'终止延迟',target:'目标地址',algorithm:'认证算法',algo:'认证算法',
  transaction:'认证事务序号',mdid:'移动域标识',policy:'快速切换策略',listen:'监听间隔',current:'原接入点',
  aid:'关联标识',control:'控制信息',request:'唤醒协商',min:'最短唤醒时间',mantissa:'唤醒间隔',count:'计数',version:'安全协议版本',
  groupCipher:'组播数据加密',cipher:'组播数据加密',pairCount:'成对密码套件数',pairs:'成对密码套件数',pairCipher:'单播数据加密',
  akmCount:'认证套件数量',akm:'认证与密钥管理方式',akm2:'第二种认证方式',pmf:'管理帧保护策略',pmkid:'密钥缓存标识数量',
  mgmtCipher:'组管理帧保护套件',rates:'支持速率',member:'基本服务集成员选择器',ba:'块确认类型',ssn:'起始序号',
  parameters:'块确认参数',timeout:'空闲超时',bar:'块确认请求',pad:'子帧填充',data:'数据载荷',
  operating:'工作类别和信道',fdcap:'发现帧能力',csn:'配置序号',ano:'接入网络选项',fdrsn:'安全摘要',seg:'中心频段',
  md:'移动域',next:'目标信道',ecsa:'扩展切换公告',wrapper:'切换参数封装',load:'网络负载',multi:'多网络通告',
  profile:'独立配置',capability:'未发送信标的网络能力',index:'网络索引',exclude:'不继承的元素',period:'通告周期',
  spr:'空间复用参数',srControl:'复用控制',maxOffset:'门限偏移上限',erp:'兼容性保护',oui:'厂商及格式标识',
  bit:'单播缓存提示',wmm:'省电服务请求',intervalTwt:'唤醒间隔',ampdu:'聚合参数',htMap:'支持的调制编码',
  htExtra:'附加能力',h2e:'密码元素生成能力',vhtInfo:'高速无线能力',rx:'接收能力',tx:'发送能力',
  rxrate:'最高接收速率',txrate:'最高发送速率',known1:'有效参数标志',known2:'有效时序标志',mcs:'接收调制编码',
  other:'附加接收信息',timing:'符号时序',nsts:'空时流数',llc:'上层协议标识',protocol:'协议版本',type:'报文类型',body:'帧体长度',
  descriptor:'密钥描述符类型',keyLength:'密钥长度',replay:'重放计数',nonce:'随机数',iv:'初始化向量',rsc:'接收序号',
  mic:'完整性校验值',dataLen:'密钥数据长度',keyData:'密钥数据',code:'认证消息类型',method:'认证方法',name:'示例身份',
  group:'协商组编号',public:'公钥占位数据',ccmp:'保护头',ciphertext:'加密帧体',reason:'断开原因',kid:'密钥标识',
  saeGroup:'有限循环群',scalar:'提交标量',element:'提交元素',saeId:'口令标识',sendConfirm:'确认计数',confirm:'确认值',
  deltaSnr:'多用户信噪比差值',ipn:'完整性包序号',mimo:'波束成形反馈控制',snr:'平均信噪比',angles:'压缩反馈角度',common:'公共信息长度',
  capOp:'多链路设备能力',staCtrl:'链路配置控制',staLen:'链路信息长度',innerCap:'该链路的能力',innerStatus:'该链路的状态',
  mapCtrl:'流量映射规则',presence:'映射存在标志',links:'参与链路',caps:'安全能力',micCtl:'校验控制',
  anonce:'接入点随机数',snonce:'终端随机数',r0:'初始密钥持有方标识',r1:'目标密钥持有方标识',station:'终端地址',fcs:'帧校验结果'
};
const wireFilterNames={
  fc:'fc',duration:'duration',da:'da',sa:'sa',ra:'ra',ta:'ta',bssid:'bssid',sequence:'seq',seq:'seq',tsf:'fixed.timestamp',
  interval:'fixed.beacon',cap:'fixed.capabilities',category:'fixed.category_code',token:'fixed.dialog_token',
  algo:'fixed.auth.alg',algorithm:'fixed.auth.alg',transaction:'fixed.auth_seq',listen:'fixed.listen_ival',
  pmf:'rsn.capabilities',caps:'rsn.capabilities',groupCipher:'rsn.gcs',cipher:'rsn.gcs',akm:'rsn.akms',akm2:'rsn.akms',
  akmCount:'rsn.akms.count',pairCount:'rsn.pcs.count',pairs:'rsn.pcs.count',pairCipher:'rsn.pcs',pmkid:'rsn.pmkid.count',
  version:'rsn.version',mgmtCipher:'rsn.gmcs',ba:'ba.control',ssn:'fixed.ssc.sequence',fcs:'fcs'
};
const wireFilterGroups={
  CSA:{mode:'csa.channel_switch_mode',channel:'csa.new_channel_number',count:'csa.channel_switch.count'},
  TIM:{count:'tim.dtim_count',period:'tim.dtim_period',control:'tim.bmapctl',bit:'tim.partial_virtual_bitmap'},
  RNR:{opclass:'rnr.tbtt_info.operating_class',channel:'rnr.tbtt_info.channel_num',time:'rnr.tbtt_info.tbtt_offset',
    neighbor:'rnr.tbtt_info.bssid',short:'rnr.tbtt_info.sh_ssid',params:'rnr.tbtt_info.bss_parameters',psd:'rnr.tbtt_info.psd_subfield',
    mldId:'rnr.tbtt_info.mld_parameters.mld_id',linkInfo:'rnr.tbtt_info.mld_parameters.link_id'},
  FD信息:{control:'fils_discovery.frame_control'},FD可选项:{fdcap:'fils_discovery.capability',primary:'fils_discovery.primary_channel'},
  BA:{bitmap:'ba.bm'},个体TWT:{mantissa:'twt.wake_interval_mantissa'},广播TWT:{intervalTwt:'twt.wake_interval_mantissa'}
};
const wireEnglish={
  duration:'Duration',da:'Destination address',sa:'Source address',ra:'Receiver address',ta:'Transmitter address',bssid:'BSS Id',
  seq:'Sequence number',sequence:'Sequence number',cap:'Capabilities Information',category:'Category code',token:'Dialog token',
  transaction:'Authentication SEQ',version:'RSN Version',groupCipher:'Group Cipher Suite',cipher:'Group Cipher Suite',
  pairCount:'Pairwise Cipher Suite Count',pairs:'Pairwise Cipher Suite Count',pairCipher:'Pairwise Cipher Suite',
  akmCount:'Auth Key Management (AKM) Suite Count',akm:'Auth Key Management (AKM) Suite',akm2:'Auth Key Management (AKM) Suite',
  mgmtCipher:'Group Management Cipher Suite',ba:'Block Ack Control',ssn:'Starting Sequence Number',fcs:'Frame check sequence',
  rx:'Rx MCS Map',tx:'Tx MCS Map',rxrate:'Rx Highest Data Rate',txrate:'Tx Highest Data Rate',angles:'Compressed angles'
};
