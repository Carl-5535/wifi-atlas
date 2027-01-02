// Packet Details comes from the same synthetic bytes dissected by TShark.
// Reuse the timeline layout while the clock, sequence and resulting FCS move.
function packetReference(frame) {
  const {fields,bytes}=frame;
  let key=bytes.map(frameHex).join('');
  if(frame.kind&&fields.some(f=>f.key==='tsf')){
    const trailer=fields.at(-1).key==='fcs';
    const body=trailer?bytes.slice(0,-4):bytes.slice();
    for(const f of fields)if(['sequence','tsf'].includes(f.key))body.fill(0,f.offset,f.offset+f.octets.length);
    key=(trailer?'+':'-')+body.map(frameHex).join('');
  }
  return packetRoots[key];
}
function packetDisplay(text){
  const i=text.indexOf(': ');
  return i<0?{name:text,value:''}:{name:text.slice(0,i),value:text.slice(i+2)};
}
function wireTreeModel(frame) {
  const rows=frame.fields.map(f=>decodeWireField(frame,f));
  const roots=packetReference(frame),all=[];
  function unpack(index){
    const [filter,label,pos,size,bit,width,...kids]=packetNodes[index];
    const node={filter,label,pos,size,bit,width,id:'pdml-'+all.length,children:[]};
    all.push(node);
    if(frame.kind){
      if(filter==='wlan.seq')node.label='Sequence number: '+(frame.bytes[22]>>4|frame.bytes[23]<<4);
      if(filter==='wlan.fixed.timestamp')node.label='Timestamp: '+wireNumber(rows.find(r=>r.f.key==='tsf').f);
      if(filter==='wlan.fcs')node.label='Frame check sequence: '+rows.at(-1).value;
    }
    node.children=kids.map(unpack);
    return node;
  }
  const tree=(roots||[]).map(unpack);
  const candidates=all.filter(n=>n.filter&&n.size&&!['wlan','wlan.mgt','wlan.tagged.all','wlan.fixed.all','wlan_aggregate'].includes(n.filter));
  function locate(row,part){
    const {f}=row,k=localKey(f),g=wireGroup(f),target=part||row;
    const pos=f.offset,end=pos+f.octets.length;
    const nodes=candidates.filter(n=>n.pos<end&&n.pos+n.size>pos);
    const filter=id=>nodes.find(n=>n.filter===id);
    if(part?.sequence!=null||k==='deltaSnr')return;
    if(part?.scidx!=null)return nodes.find(n=>n.filter===part.filter&&n.pos===part.at);
    if(target.filter&&filter(target.filter))return filter(target.filter);
    if(part){
      const mask=nodes.find(n=>n.width===part.width&&n.bit%8===part.start%8&&
        n.pos+(f.format==='高字节在前'?n.size-1-(n.bit>>3):n.bit>>3)===part.at);
      if(mask)return mask;
      if(part.width===8)return nodes.find(n=>n.pos===part.at&&n.size===1&&!n.width);
      return;
    }
    // Some local rows cover several fields. Select the primary PDML field
    // and keep its siblings in their original place in the tree.
    if(wireHeader(f)&&f.octets[0]===255)return filter('wlan.ext_tag');
    if(k==='htInfo')return filter('wlan.ht.info.delim2');
    if(k==='htExtra')return filter('wlan.htex.capabilities');
    if(k==='prefix')return filter('wlan.extcap');
    if(k==='preference')return filter('wlan.nreport.subelem.bss_trn_can_pref');
    if(k==='operating')return filter('wlan.rnr.tbtt_info.operating_class');
    if(k==='oui')return filter('wlan.tag.oui');
    if(k==='qos'&&g==='WMM参数')return filter('wlan.wfa.ie.wme.qos_info');
    if(k==='rsn'&&g==='FT参数')return filter('wlan.rsn.version');
    if(k==='r0'||k==='r1')return filter('wlan.ft.subelem.'+k+'kh_id');
    if(k==='exclude')return filter('wlan.ext_tag.non_inheritance.element_id_list.element_id');
    if(k==='period'&&g==='轮播周期')return filter('wlan.ext_tag.multiple_bssid_configuration.full_set_rx_periodicity');
    if(/^profile/.test(k))return filter('wlan.multiple_bssid.subelem.id')||filter('wlan.eht.multi_link.sta_profile.subelt_id');
    if(/^id\d+$/.test(k))return filter('wlan.bar.mtid.tidinfo.value')||filter('wlan.ba.multi_sta.aid_tid_info');
    if(k==='angles')return all.find(n=>n.pos===pos&&n.label==='Feedback Matrices');
    if(k==='third')return filter('wlan.da')||filter('wlan.sa')||filter('wlan.bssid');
    if(k==='ssid')return filter('wlan.ssid');
    if(k==='ssn'||/^ssn\d+$/.test(k))return filter('wlan.fixed.ssc.sequence');
    if(g==='公共信息')return filter('wlan.trigger.he.'+({length:'trigger_type',uplink:'gi_and_ltf_type',power:'ap_tx_power',reserved:'ul_he_sig_a2_reserved'})[k]);
    if(k==='header'&&wireOrigin(g)==='RNR')return filter('wlan.rnr.tbtt_info');
    const exact=nodes.filter(n=>n.pos===pos&&n.size===f.octets.length);
    return exact.find(n=>!n.width&&!n.filter.endsWith('.list'))||exact[0];
  }
  const extra=[];
  function bind(node,row,part,index){
    const entry=part||row;
    entry.display={...packetDisplay(node.label),filter:node.filter,teaching:!!node.teaching};
    if(node.row===row)row.display=entry.display;
    node.row=row;node.part=part;node.index=index;
  }
  function study(entry){
    const prefix=entry.f?.group.startsWith('MPDU')?entry.f.group+' · ':'';
    const label=entry.sequence!=null?entry.name:'['+prefix+entry.name+']';
    return {id:'extra-'+extra.length,label:label+': '+entry.value,filter:'',children:[],teaching:true};
  }
  for(const row of rows){
    const target=locate(row),parts=row.parts.map(p=>locate(row,p));
    const host=target||parts.find(Boolean);
    if(!host||host.row){
      const item=study(row);
      extra.push(item);
      bind(item,row,null,-1);
    }else bind(host,row,null,-1);
    for(const [i,part] of row.parts.entries()){
      let item=parts[i];
      if(!item||item.row&&item.row!==row){
        item=study(part);
        (host?.children||extra.at(-1).children).push(item);
      }
      bind(item,row,part,i);
    }
  }
  function visible(n) {
    n.children.forEach(visible);
    n.focus=!!n.row||n.children.some(child=>child.focus)||['wlan.fc.type_subtype','wlan.fcs.status','data.data','wlan.ba.bm.missing_frame',
      'wlan.ba.bm.last_ack_frame','wlan.frag','wlan.fixed.auth_seq','wlan_rsna_eapol.keydes.msgnr','wlan.he.action.he_mimo_control.scidx',
      'wlan.rnr.tbtt_info.channel_num','wlan.rnr.tbtt_info.mld_parameters.bss_params_change_count',
      'wlan.ht.info.delim3','wlan.txbf','wlan.asel','wlan.ext_tag.multiple_bssid_configuration.bssid_count',
      'wlan.eht.multi_link.sta_profile.subelt_len','wlan.multiple_bssid.subelem.len',
      'wlan.ba.multi_sta.aid11','wlan.ba.multi_sta.tid','wlan.wfa.ie.wme.qos_info','wlan.wfa.ie.wme.version',
      'wlan.ext_tag.he_operation.6ghz.control.channel_width','wlan.eht.eht_operation_information.control.channel_width'].includes(n.filter);
  }
  if(extra.length)tree.push({id:'extra',label:'[Teaching details]',teaching:true,children:extra});
  tree.forEach(visible);
  return {rows,tree,verified:!!roots};
}
function wireAction(row) {
  const k=localKey(row.f),g=wireOrigin(wireGroup(row.f));
  if(row.next)return row.next;
  if(g==='拆除')return '用 DELBA 发送者、发起方标志和 TID 找出要释放的那条会话。保留其他方向或队列。';
  if(g==='初始控制')return '核对本机 AID 和链路，查看主收发资源何时就绪，并查找对应的 CTS。';
  if(g==='组主协商')return '按令牌匹配协商消息。先排除双方都选 15，再比较意愿和裁决位，最后核对状态。';
  if(g==='数据路径')return '核对发布实例、对话令牌和数据路径编号，检查对方响应以及后续可用事件。';
  if(g==='过渡入口')return '在另一份信标中核对 BSSID，再看终端向哪个地址发出关联请求。';
  if(g==='缓存状态')return '先核对报告的范围和单位，再汇总已收到的队列量。授权和实际发送需要另外核对。';
  if(g==='业务标记')return '比较 IP 的 DSCP 和 QoS Control 的 TID，区分原标记和实际映射。';
  if(g==='工作信道')return '用同一接入点的接收频道和工作记录验证选频结果。';
  if(g==='PREP')return '先按目标和序号核对新鲜度，再加入本地一跳代价，决定是否更新下一跳。';
  if(k==='gcrGroup')return '在同组、同一业务下按发送成员逐一核对位图。';
  if(k==='cacheId')return '查目标 AP 缓存和后续接入记录，判断这次是否复用。';
  if(g==='随机接入')return '只扣除本终端有资格使用的随机资源数量，再用剩余退避计数决定能否发送。';
  if(k==='fourth')return '将第四地址与当前发送者分开，找到这份数据最初的来源。';
  if(g==='示例字段'){
    if(/^(wake|trafficFlags|dlMap|ulMap)/.test(k))return '先检查受限时段和业务方向有效位，再把相应业务标识与协商记录对照。';
    if(/^(wfaId|dpp|suiteId|attribute|dummyId)/.test(k))return '区分设备在场与认证完成。需要后续认证和配置结果才知道能否接入。';
    if(k==='listenGap')return '监听间隔用于评估省电缓存安排，接入还要查看关联响应。';
    return '结合令牌、返回状态和声明的长度，按本地服务资料核对实际回复。';
  }
  if(k==='token'||k==='follow')return '核对发起方、接收方和令牌，避免把不同对话的响应配在一起。';
  if(k==='category'||k==='action')return '结合类别和动作码确认消息用途，再按该动作的格式读取后续字段。';
  if(k==='algo'||k==='transaction')return '对照另一方向的认证消息和状态码，确认这次交互能否继续。';
  if(k==='qos')return '按业务标识选择队列，再根据聚合标志决定是否拆分子帧。';
  if(k==='count'&&g==='RSN'||/^(pairCount|pairs|akmCount|pmkid)$/.test(k))return '按声明的数量读取后续列表。数量为零时直接跳到下一字段。';
  if(k==='channel'||k==='operating')return '先核对工作类别，再到目标信道检查是否实际出现该网络。';
  if(g==='RNR')return '用邻居地址和信道缩小扫描范围，到目标频段核对完整信标。';
  if(g==='RSN'||g==='OWE'||g==='FT参数')return '把双方的选择与后续响应对照，通告本身无法证明已建立安全连接。';
  if(g==='个体TWT'||g==='广播TWT')return '在同一个时间基准下区分唤醒时刻、间隔和持续时间。';
  if(g.includes('工作信息')||g==='6GHz信息')return '将主信道、带宽和中心频段一起读，确定本例实际覆盖哪些子信道。';
  if(g.includes('测距')||g==='时间戳'||g==='误差')return '核对跟随令牌和本地收发时刻，排除未回报的占位值。';
  if(g==='EAP'||g==='EAPOL'||g.startsWith('消息'))return '结合消息方向和标识或计数器核对前后两帧。';
  if(g.startsWith('MPDU')||g.startsWith('载荷')||g.startsWith('子帧'))return '按长度和填充找下一边界。重传范围要看这份载荷属于哪个 MPDU。';
  if(g.includes('链路')||g==='BasicML'||g==='映射')return '按链路编号核对对端响应，再从实际收发记录确认使用了哪条链路。';
  if(g==='FD信息'||g==='FD可选项')return '先检查发现帧的存在标志，再到完整信标中核对网络和接入要求。';
  if(g==='Radiotap·HE')return '只有对应的有效标志置位时，才能用这项接收记录判断本次传输参数。';
  if(g==='支持速率'||g==='扩展速率'||g==='ERP')return '将网络的基本要求与终端声明的能力逐项比较。';
  if(g.includes('配置')||g.includes('轮播')||g==='多BSSID')return '区分发送信标的网络与附带的配置，结合索引和继承规则还原目标网络。';
  if(g.startsWith('FT')||g==='持有方'||g==='移动域')return '结合目标地址、移动域和 FT 响应判断切换能否继续。';
  if(g==='工作类别'||g==='工作带宽'||g==='CSA')return '把切换时刻、主信道和带宽放在一起核对，到目标信道检查后续信标。';
  if(g==='空间复用')return '再看对方网络的接收功率和本端发射功率约束，判断能否复用信道。';
  if(g==='WMM'||g==='WMM参数')return '接着检查对应业务队列的请求与实际交付记录。';
  if(g==='反馈')return '接入点结合反馈矩阵安排空间流，实际传输结果还要看后续数据和确认。';
  if(g==='探测名单')return '从关联表查出 AID 对应的终端，再核对反馈的发送地址和探测令牌。';
  if(g==='运行模式')return '把模式通知与后续链路活动对照，能力通告本身不能证明已启用。';
  if(g==='邻居报告'||g==='切换建议')return '终端结合候选优先级和本地扫描结果决定是否切换，最后核对重关联响应。';
  if(g==='协商'||g==='BAR'||g.includes('TID'))return '在相同队列里核对请求、响应和起始序号，再判断哪些数据已经确认。';
  if(g==='单播保护'||g==='组地址保护'||g==='正文')return '结合保护封装和接收端的完整性检查结果判断这帧能否被接受。';
  if(g.startsWith('用户'))return '核对当前用户的基本触发参数，再按字段长度确定下一项的位置。';
  if(g==='封装')return '根据类型定位后面的 EAPOL 消息，再区分身份和密钥交换。';
  if(g==='帧体')return '结合这个 MPDU 的校验结果和后续确认判断是否需要补发。';
  if(g==='外层')return '对照子配置中的不继承列表，判断此负载信息是否适用。';
  if(g==='扩展能力'||g.endsWith('能力')||g==='固定参数'||g==='网络发现'||g.endsWith('关联'))return '把双方通告的能力和实际请求逐项比较，最后查响应结果。';
  return '';
}
function wireEscape(text) {
  return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function wireDetails(model,selected,part) {
  const row=model.rows.find(r=>r.f===selected);
  const index=part??row.prefer,sub=row.parts[index],active=sub||row;
  const {filter,teaching}=active.display;
  const action=active.next||wireAction(row);
  const related=active.scidx!=null?(row.f.key==='angles'?'deltaSnr':'angles'):null;
  const peer=related&&model.rows.find(r=>r.f.key===related).parts[index];
  const jump=peer?'<button class="wire-proof" data-related="'+related+'-'+index+'" data-field="'+related+
    '" data-part="'+index+'" data-at="'+peer.at+'">同一子载波 · 查看'+(related==='angles'?'压缩角度':'信噪比差值')+'</button>':'';
  const detail='<div class="decode-note" role="status">'+
    '<div class="decode-label">'+icon('info',16)+wireEscape(active.cn)+'</div>'+
    '<h4>'+wireEscape(active.meaning)+'</h4>'+
    (action?'<b>接下来怎么做</b><p>'+wireEscape(action)+'</p>':'')+
    (filter?'<code lang="en" aria-label="Wireshark 过滤字段">'+wireEscape(filter)+'</code>':'')+
    (teaching?'<small>教学解读 · 依据示例字节与上下文推算</small>':'')+
    '<button class="wire-proof" data-wire-proof>'+icon('field',16)+'查看原始字节'+(sub?'与位':'')+icon('down',14)+'</button>'+jump+'</div>';
  // A combined byte range (e.g. Tag Number + length) shares the first
  // displayed PDML field with its first selectable child.
  const selectedNode=node=>node.row===row&&(node.part||node.row).display===active.display;
  const contains=n=>selectedNode(n)||n.children.some(contains);
  function pick(node,on){
    const x=node.part||node.row,{name,value}=x.display;
    const key=node.row.f.key,ref=node.part?key+'-'+node.index:key;
    return '<button class="decode-field" data-field="'+key+'" data-pick="'+ref+'" data-part="'+node.index+'" data-at="'+(x.at??'')+'" aria-pressed="'+on+'">'+
      '<span>'+wireEscape(name)+(value?': ':'')+'<strong data-reading>'+wireEscape(value)+'</strong></span></button>';
  }
  function html(node){
    const on=selectedNode(node),open=contains(node),more=node.focus?'':' decode-more';
    const inline=on?'<div class="decode-inline" lang="zh-CN">'+detail+'</div>':'';
    const label=node.row?pick(node,on):'<span>'+wireEscape(node.label)+'</span>';
    if(!node.label)return node.children.map(html).join('');
    if(!node.children.length)return node.row?label+inline:'<div class="decode-readout'+more+'">'+label+'</div>';
    const grouped=n=>n.part?.sequence!=null||n.part?.scidx!=null;
    const seq=node.children.filter(grouped);
    let kids=node.children.filter(n=>!grouped(n)).map(html).join('');
    if(seq.length<=8)kids+=seq.map(html).join('');
    else for(let i=0;i<seq.length;i+=8){
      const batch=seq.slice(i,i+8),first=batch[0].part.sequence,last=batch.at(-1).part.sequence;
      const count=batch.filter(x=>x.part.value==='Acknowledged').length;
      const tones=batch[0].part.scidx!=null;
      const title=tones?'[SCIDX '+batch[0].part.scidx+' … '+batch.at(-1).part.scidx+']':'[Sequence '+first+(last<first?'–4095, 0–':'–')+last+']';
      kids+='<details class="decode-branch" data-branch="seq-'+node.row.f.key+'-'+i+'" '+(batch.some(selectedNode)?'open':'')+'><summary><span>'+title+'</span><small>'+(tones?'':count+' / ')+batch.length+'</small></summary><div>'+batch.map(html).join('')+'</div></details>';
    }
    const optional=node.focus&&!node.children.some(n=>n.focus)?' decode-optional':'';
    const size=!node.row&&node.size&&!node.label.endsWith(' bytes)')?'<small>'+node.size+' B</small>':'';
    return '<details class="decode-branch'+more+optional+(node.row?' decode-bits':'')+'" data-branch="'+node.id+'" '+(open?'open':'')+'><summary>'+label+size+'</summary><div>'+inline+kids+'</div></details>';
  }
  const derived=model.rows.some(r=>r.parts.some(p=>p.sequence!=null));
  const hint=model.rows.some(r=>r.f.key==='saeGroup'||r.f.key==='sendConfirm')?
    'SAE 使用公开测试消息。TShark 可读出字段，接收方仍需核验确认值。':
    model.rows.some(r=>r.f.key==='deltaSnr')?'TShark 解出 64 组角度。[Teaching details] 单独解读其后的 32 字节 MU 信噪比差值。':
    derived?'[Sequence] 按本轮发送清单推算，只统计已发数据。分组读数为已确认数 / 已发数。':
    model.rows.some(r=>r.display.teaching||r.parts.some(p=>p.display.teaching))?'方括号内的字段由教学样例补充，TShark 未单独列出。':'';
  return '<div class="wire-decoded"><div class="decode-column"><div class="decode-head">'+icon('field',17)+'Packet Details <small>协议树</small>'+
    (model.verified?'<label><input type="checkbox" data-tree-more>更多字段</label>':'')+'</div>'+
    '<div class="decode-hint decode-origin">TShark 4.6.0 · 灰色行显示补充读数，点选深色字段查看中文解读。</div>'+
    '<div class="decode-tree" lang="en">'+model.tree.map(html).join('')+'</div>'+
    (hint?'<div class="decode-hint">'+hint+'</div>':'')+
    '</div><div class="decode-side">'+detail+'</div></div>';
}
// The four hosts redraw independently. Carry UI state only across redraws of
// the same host. The selected branch must stay reachable after a layout change.
function captureWire(host) {
  const tree=host.querySelector('.decode-tree');
  if(!tree)return null;
  const readings=new Map();
  for(const el of tree.querySelectorAll('[data-pick]')){
    const label=el.firstElementChild.firstChild.textContent;
    readings.set(el.dataset.pick,{label,value:el.querySelector('strong').textContent,previous:el.querySelector('del')?.textContent});
  }
  return {readings,more:host.querySelector('[data-tree-more]')?.checked,open:[...tree.querySelectorAll('details[open]')].map(el=>el.dataset.branch),
    raw:host.querySelector('.wire-raw').open,table:host.querySelector('.wire-table').open,layout:host.querySelector('.fd-layout')?.open,hint:host.querySelector('.wire-hint details')?.open,
    top:tree.scrollTop,hex:host.querySelector('.wire-hex').scrollTop};
}
function revealWireInside(box,cell){
  if(!cell||!box.clientHeight)return;
  const top=cell.getBoundingClientRect().top-box.getBoundingClientRect().top;
  if(top<0||top+cell.offsetHeight>box.clientHeight)box.scrollTop+=top+(cell.offsetHeight-box.clientHeight)/2;
}
function restoreWire(host,view,compare=false) {
  const tree=host.querySelector('.decode-tree');
  if(!tree)return;
  if(view){
    const more=host.querySelector('[data-tree-more]');
    if(more)more.checked=view.more;
    for(const el of tree.querySelectorAll('details'))if(view.open.includes(el.dataset.branch))el.open=true;
    for(const el of tree.querySelectorAll('[data-pick]')){
      const prev=view.readings.get(el.dataset.pick),strong=el.querySelector('strong');
      if(!prev||prev.label!==el.firstElementChild.firstChild.textContent)continue;
      const old=compare?prev.value:prev.previous;
      if(!old||old===strong.textContent)continue;
      const del=document.createElement('del');
      del.textContent=old;
      strong.before(del,' → ');
    }
    host.querySelector('.wire-raw').open=view.raw;
    host.querySelector('.wire-table').open=view.table;
    if(view.layout&&host.querySelector('.fd-layout'))host.querySelector('.fd-layout').open=true;
    if(view.hint&&host.querySelector('.wire-hint details'))host.querySelector('.wire-hint details').open=true;
    tree.scrollTop=view.top;
    host.querySelector('.wire-hex').scrollTop=view.hex;
  }
  revealWireInside(tree,tree.querySelector('[data-pick][aria-pressed=true]'));
  const box=host.querySelector('.wire-hex');
  revealWireInside(box,box.querySelector('[aria-current=true]'));
}
document.addEventListener('change',event=>{
  if(!event.target.matches?.('[data-tree-more]'))return;
  const tree=event.target.closest('.decode-column').querySelector('.decode-tree');
  revealWireInside(tree,tree.querySelector('[data-pick][aria-pressed=true]'));
});
function jumpWireProof(button) {
  const reader=button.closest('.wire-inspector'),raw=reader.querySelector('.wire-raw');
  if(button.hasAttribute('data-return-tree')){
    const selected=reader.querySelector('[data-pick][aria-pressed=true]');
    for(let el=selected.parentElement;el!==reader;el=el.parentElement)if(el.matches('details'))el.open=true;
    selected.focus({preventScroll:true});
    selected.scrollIntoView({block:'center'});
    return;
  }
  raw.open=true;
  const cell=raw.querySelector('[aria-current=true]');
  revealWireInside(raw.querySelector('.wire-hex'),cell);
  raw.querySelector('summary').focus({preventScroll:true});
  raw.scrollIntoView({block:'start'});
}
document.addEventListener('toggle',event=>{
  if(!event.target.matches?.('.wire-raw[open],.extra-wire[open],.sample-wire[open]'))return;
  const box=event.target.querySelector('.wire-hex');
  if(box)revealWireInside(box,box.querySelector('[aria-current=true]'));
  const tree=event.target.querySelector('.decode-tree');
  if(tree)revealWireInside(tree,tree.querySelector('[data-pick][aria-pressed=true]'));
},true);
