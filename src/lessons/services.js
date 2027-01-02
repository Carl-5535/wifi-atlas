// Service agreements, access selection and sensing. All identities are fictional.
// One slot to send the voice packet. Its deadline is 2 ms after arrival.
// The first view moves the reservation. The lab changes the slot duration.
function voiceSchedule(scenario,unit,reserved=2) {
  const download=scenario===0?4:reserved;
  const start=download+(scenario===2?1:0);
  const wait=(start-1)*unit,elapsed=wait+unit;
  const slots=Array.from({length:5},(_,i)=>
    i<download?'download':i<start?'interference':i===start?'voice':'idle');
  return {slots,start,wait,elapsed,onTime:elapsed<=2};
}

function addressVisits(mode,samePeriod) {
  return [0,mode?1:0,mode===2&&!samePeriod?2:0];
}

// A phone only picks a block after its own counter reaches zero.
function randomAccessPlan(mode,n) {
  const initial=[1,mode===2?5:2];
  const remaining=initial.map(value=>Math.max(0,value-n));
  const picks=remaining.map((left,j)=>left?null:mode===1?0:j);
  const collision=picks[0]!==null&&picks[0]===picks[1];
  const ok=collision?0:picks.filter(block=>block!==null).length;
  return {initial,remaining,picks,collision,ok};
}

function providerCheck(mode,rejected) {
  const expected='home.test',answers=['away.test',['away.test',expected,null][mode]];
  const match=answers[1]===expected,absent=answers[1]===null;
  return {expected,answers,match,absent,ok:match&&!rejected};
}

const serviceLessons={
  uora:{introStart:1,
    ledger:'从 Trigger 到接收确认',
    check:'触发帧能说明有几块可选。谁已倒数到零要看终端记录，谁发成功还得看接入点的确认。',
    trial(i,v,m){
      const n=v+2,{initial,remaining,picks,collision}=randomAccessPlan(i,n);
      const used=new Set(picks.filter(k=>k!==null)).size;
      const rows=this.values.map((name,j)=>[name,...[0,2].map(mode=>{
        const left=randomAccessPlan(mode,j+2).remaining[1];
        return left?'还剩 '+left:'可选块';
      })]);
      return scene('乙什么时候能选块？','甲从 1 起，每行都可选块',
        labTable(['合格块数','乙从 2 起','乙从 5 起'],rows,v)+
        trialNote('各行独立计算。本轮乙从 '+initial[1]+' 起。下图每列一块，斜纹表示这台没选。')+m.diagram,
        '本轮空着 '+(n-used)+' 块',
        remaining[1]?'乙还差 '+remaining[1]+' 才归零。有空块也要等下一轮。':collision?'两台都归零，却选中了同一块。多留几块也可能相撞。':'两台各挑一块。再增加合格块，本例里也只有两台要发。');
    },
    basis:'IEEE 802.11ax-2021 第 9.3.1.22 节定义 Trigger 帧格式。按 IEEE 802.11be-2024 第 156～158 页的 HE 用户格式核对起始块、数量和保留位。',
    application:'同样的 Trigger 用户信息，先看 AID12 再解释后续比特。定向分配下可读空间流位置，关联终端随机接入的例子在同一位置表示连续随机资源数量。实际上传需查响应和确认。',
    wire:true,name:'UORA',title:'上行随机接入',term:'Uplink OFDMA Random Access',tags:'RA-RU OBO OCW 争抢 随机退避 触发式 AID12',gen:['ax','axe','be'],
    intro:'路由器先留几小块频率。每台手机从自己的数字开始倒数，每有一块可用就减一。数到零的手机才能挑一块发消息，两台挑到同一块就可能撞车。',
    question:'两台手机自己挑，会抢到同一块吗？',options:['选不同块','选同一块','乙从 5 倒数'],start:0,
    introScene(i){
      const n=this.setting+2;
      const plans=this.options.map((_,j)=>randomAccessPlan(j,n));
      const {initial,remaining,picks}=plans[i];
      const counters=initial.map((start,j)=>{
        const left=remaining[j];
        const tokens=Array.from({length:start},(_,k)=>`<i class="${k<start-left?'spent':'pending'}"></i>`).join('');
        return `<div>${icon('phone',21)}<b>${'甲乙'[j]}　${start} → ${left}</b>
          <span aria-hidden="true">${tokens}</span><strong>${left?'等下次':'选第 '+(picks[j]+1)+' 块'}</strong></div>`;
      });
      const rows=plans.map(({picks,collision,ok},j)=>{
        const blocks=Array.from({length:n},(_,k)=>{
          const users=['甲','乙'].filter((_,index)=>picks[index]===k);
          if(!users.length)return ['空','idle'];
          if(collision)return ['甲乙相撞','orange'];
          return [users[0],users[0]==='甲'?'green':'blue'];
        });
        return [this.options[j],blocks,ok+' 台成功'];
      });
      const chart=`<div class="obo-counts">${counters.join('')}</div>`+
        scenarioTable(i,'手机归零后才能挑选频率块。本例碰撞时两份都失败',
          ['本轮结果','第 1 块','第 2 块'],rows);
      const {result}=this.run(i,this.setting);
      return scene('这次有 2 块可选','各减 2，最小到 0',chart,result,
        ['甲和乙都数到 0，各自挑了一块。这次选得不同，两份消息能同时送到。',
         '两台都有资格发，却都挑了第 1 块。第 2 块空着，路由器没听清撞在一起的两份消息。',
         '乙从 5 减到 3，还没到 0。即使第 2 块空着，乙也得等下一次机会。'][i]);
    },
    more:['能用的块越多就一定越好吗？','多留随机接入的块可以减少争抢，但也可能空着。路由器已经知道谁有数据时，可以直接点名分配。'],
    body:'收到 Basic Trigger 后，已关联终端识别适用的随机接入资源单元（RA-RU）。把 OFDMA 退避计数 OBO 按合格块数扣到最小为 0，归零才随机选一块。这里把抽签结果固定，便于重现。',
    variable:'两台的选择',ask:'改变可用块数，谁有资格发？',adjust:'合格的块',values:['2 块','3 块','4 块','5 块'],setting:0,
    heading:'看触发、扣退避、再选块',scope:'20 MHz，两台已关联终端。两个连续 106-tone RA-RU。甲 OBO = 1，乙为 2 或 5，均有数据且侦听允许。',refs:['random','he','heRandom','address'],
    example:'合格块数 2，乙的 OBO 为 5 时，本轮减为 3，不能发送。若初值 2 则归零，仍需与甲各自随机选块。',
    limit:'图中抽签、无捕获效应及碰撞后均未解码是教学假设。主实验改变块数时只做抽象计数。',
    run(i,v){
      const n=v+2,{remaining:[,left],picks,collision,ok}=randomAccessPlan(i,n);
      return lessonResult('每列一块可用频率','斜纹这次没选',strip(['甲','乙'].map((s,j)=>[s,Array.from({length:n},(_,k)=>k===picks[j]?[s,collision?'orange':j?'blue':'green']:['–','idle'])])),
        ok+' 台发成功',left?'乙还剩 '+left+'，这次只让甲发。':collision?'两台都选了第一块，本例里路由器两份都没听清。':'两台都数到了零，又正好挑了不同的块。',
        [['合格块',n+' 个'],['乙剩余计数',String(left)],['成功终端',ok+' 台']],
        `甲剩 max(0, 1 − ${n}) = 0，乙剩 max(0, ${i===2?5:2} − ${n}) = ${left}。只有计数为零才选块。`,[
          ['看触发','AP → 全部','AID12 = 0','已关联终端可随机接入。从编号 53 开始，B26～30 编码 1，加一得到两块，即 53 和 54。公共信息 More TF 为 0，B31 保留，不参与计数。',['random'],'raUser'],
          ['扣计数','终端本地','甲 0，乙 '+left,'只扣自己有资格用的块。未归零的终端保留剩余值等后续触发。'],
          ['选块','上行',left?'仅甲发送':collision?'同选第一块':'各占一块','这里固定一次随机选择。记录里没有可用的上行帧时，不能单凭触发帧判断发生碰撞。',null,'',collision],
          ['核回执','接入点',ok+' 台成功','按实际解码和随后的确认核对，失败终端按相应退避规则等待下一次机会。']
        ]);
    }
  },
  rtwt:{
    check:'从公告核对业务安排，从协商记录确认成员资格，最后用实际发送时间验证是否按时。',
    basis:'IEEE 802.11be-2024 扩展了广播 TWT 参数。先核对受限业务信息是否存在和方向是否有效，再解释对应的 TID 位图。',
    application:'先从通告识别受限服务期与有效业务方向，再核对成员协商和数据帧的业务标识。即便匹配，也需要用实际收发时间和截止时间相减，才能判断是否迟到。',
    wire:true,name:'R-TWT',title:'受限目标唤醒时间',term:'Restricted Target Wake Time',tags:'受限TWT 低时延 延迟敏感 TID 服务期 游戏 通话',gen:['be'],
    intro:'路由器给手机发语音时，下载可能正占着信道。双方提前约好一段时间，下载就可以先停下来，让语音先发。其他网络仍可能抢先占用信道。',
    question:'约好从哪一刻给语音让路？',options:['普通竞争','约好时段','外来干扰'],
    introChoices:['1 毫秒','2 毫秒','3 毫秒'],
    introScene(i){
      const schedules=this.options.map((_,scenario)=>voiceSchedule(scenario,1,i+1));
      const [ordinary,scheduled,blocked]=schedules;
      const result=scheduled.onTime?(blocked.onTime?'这次有干扰也能按时':'按约发送，刚好赶上'):'三种情况都迟到';
      const reason=[
        '语音一到就能发。即使邻居先占了 1 毫秒，语音也刚好能在第 3 毫秒发完。',
        `下载提前停下，语音少等了 ${ordinary.wait-scheduled.wait} 毫秒。第三行也有预约，但邻居先占了 1 毫秒，语音就迟到了。`,
        '等到第 3 毫秒才让路，已经到了截止时间。语音还需要 1 毫秒才能发完。'
      ][i];
      return scene('语音在 1 毫秒到达，3 毫秒截止','限时 2 毫秒 · 每格 1 毫秒',
        voiceTimeline(this.options,schedules),result,reason);
    },
    more:['约好就能保证不卡吗？','其他网络未必配合。消息赶不上约定时段、信道被外来发送占住或需要重传，都可能增加等待。'],
    body:'普通 TWT 约好手机何时醒来。Wi-Fi 7 的 R-TWT 还可以为指定业务安排受限服务期。这里路由器要把语音发给已加入的手机，另一份下载原本要用 4 格。语音在第 2 格开头到达，需要 1 格发完。',
    variable:'信道安排',ask:'等待加上发送，能赶上 2 ms 的期限吗？',adjust:'每格时间',values:['0.5 ms','1 ms','2 ms'],setting:1,
    heading:'从时段公告查到语音发送',scope:'下行语音 · 每格 1 ms。语音在 1 ms 到达，最迟要在 3 ms 发完。若有预约，服务期从 2 ms 开始，假定手机已获准参与。',refs:['rtwt','eht'],
    example:'从语音到达算起，普通竞争要等 3 ms，再发 1 ms。按约发送只等 1 ms，正好满足 2 ms 的期限。邻居再占用 1 ms 就会迟到。',
    limit:'时格是调度日志，未模拟 EDCA、重传和跨 BSS 协商。独立信标示例展示业务位图，不能用公告推断某台终端已经获得服务。',
    run(i,v){
      const unit=[.5,1,2][v];
      const {slots,start,wait,elapsed,onTime}=voiceSchedule(i,unit);
      const symbols={download:['下','blue'],interference:['扰','orange'],voice:'话',idle:['–','idle']};
      const row=slots.map(slot=>symbols[slot]);
      const result=lessonResult('下 · 下载　话 · 语音　扰 · 干扰','每格 '+unit+' 毫秒',
        strip([['事件',[['','idle'],['到达','orange'],[i?'约定':'–',i?'green':'idle'],['','idle'],['','idle']]],['占用',row]],'compact'),
        (onTime?'按时':'迟到')+' · 共 '+elapsed+' 毫秒',i===0?'下载先占用信道，语音排在后面。':i===1?
          `和普通竞争相比，语音少等了 ${2*unit} 毫秒。剩余的下载数据稍后再发。`:
          `邻居的发送又占了 ${unit} 毫秒，约好时间也可能迟到。`,
        [['发送前等待',wait+' ms'],['到达至发完',elapsed+' ms'],['2 ms 内',onTime?'按时':'迟到']],
        `语音在 ${unit} ms 到达，${start*unit} ms 开始发送，${(start+1)*unit} ms 发完。等待 ${wait} ms + 发送 ${unit} ms = ${elapsed} ms。`,[
          ['看安排',i?'AP → 全部':'调度记录',i?'下行 TID 6':'普通竞争',i?'看广播 TWT 参数中的受限业务信息。下行位图有效，0x40 选中 TID 6。本例路由器将它用于发往手机的语音。':'本例没有约定，按已有竞争结果由路由器先传下载数据。',i?['restricted']:null,i?'dlMap':''],
          ...(i?[['查成员','协商记录','假定已获准','信标只说明有安排。切到「查成员与期限」，对照两台手机的加入结果、下行 TID 和发送日志。']]:[]),
          ['语音到达','AP 的队列',unit+' ms','路由器收到发往手机的语音，开始计算排队时间。此时下载仍在占用信道。'],
          ['开始发送','AP → 终端',start*unit+' ms',i===2?'下载已收尾，另一个网络又占了一格。':i?'下载先停下来，路由器按约开始发语音。':'等下载这轮传完才开始发语音。',null,'',i===2],
          ['核对期限','发送记录',elapsed+' ms 用时',onTime?'从到达到发完，满足 2 ms 的期限。':'从到达到发完超过 2 ms。等待和发送都要计入。',null,'',!onTime]
        ]);
      return {...result,wait,elapsed,onTime};
    }
  },
  dpp:{introStart:0,
    check:'确认设备身份、交付入网配置、完成网络接入分别需要证据。只有在场公告时，后两项仍未知。',
    basis:'Wi-Fi Easy Connect 使用 DPP。本例按 DPP 2.0 区分带外引导和空口在场公告。IEEE 802.11 规定承载公告的公共动作帧格式。',
    inactive:i=>i!==1?'配网还没走到连接网络这一步。选「完成配置」后再改变网络状态。':'',
    application:'扫码提供引导资料，在场公告只帮助发现设备。认证结果、配置结果和最后的网络接入记录是三个独立证据。这里的公告不包含家庭网络口令。',
    wire:true,name:'DPP',title:'扫码配网',term:'Device Provisioning Protocol · Wi-Fi Easy Connect',tags:'二维码 无屏 入网 配置者 Enrollee Configurator 智能家居',
    intro:'没有键盘的灯泡也能连 Wi-Fi。手机先扫灯泡的设备码，确认正在和哪台设备说话，核对通过后再把入网配置交给它。',
    question:'扫完码，灯泡就已经上网了吗？',options:['只有扫码','完成配置','核对失败'],
    more:['这是把家里密码写在灯泡标签上吗？','本例的设备码提供初始公钥等引导信息，和直接分享网络名、口令的普通 Wi-Fi 码用途不同。配置完成后还要接入目标网络。'],
    body:'DPP 让配置者与待配置设备通过带外信息建立引导关系，再完成认证和配置交换。这里以手机作为配置者，设备作为待配置方。仅展示公开消息类型与阶段结果。',
    ask:'改变目标网络的可用性，哪一步能算接入成功？',variable:'配网过程',adjust:'目标网络',values:['可以接入','暂时不可达'],setting:0,
    heading:'区分引导、认证、配置与接入',scope:'教学日志只看一台灯的配网。另展示 DPP 2.0 可选的在场公告，使用虚构标识。假设目标网络可用。',refs:['dpp','mac'],
    example:'设备公告含 3 B 组织标识 50 6F 9A 和 1 B 类型 1A。听见公告只说明有设备发出提示，不说明后续认证或配置成功。',
    limit:'公告是可选的独立帧例，摘要是合成占位字节。未展示真实密钥、二维码或加密配置，未执行认证。接入网络也不能证明可以访问互联网。',
    run(i,v){
      const sent=i===1,up=sent&&!v;
      const trace=[['读设备码','手机','获得引导信息','二维码属于带外输入，没有空口 MAC 帧。配置者仍需与设备完成协议交互。'],
        ['认公告','独立在场公告','DPP · 0x1A','公共动作帧中的组织标识和类型标出 DPP。此处的在场公告只提示设备存在，不是认证成功消息。',['presence'],'dppType']];
      if(i)trace.push(['核对','手机 ↔ 灯泡',sent?'成功':'失败','核对认证交换的结果。失败时停止配置，不继续交付网络设置。',null,'',!sent]);
      if(sent)trace.push(['交配置','手机 ↔ 灯泡','已收到','待配置方请求配置，配置者回复。还要检查配置结果。'],['连接','灯泡 → AP',up?'已接入':'没有连上','最后检查目标网络的接入与授权记录，配置成功本身无法证明这一点。',null,'',!up]);
      return lessonResult('灯泡配网','每格一个阶段',steps(['引导','已扫码'],['核对',i?sent?'通过':'失败':'待核对',sent?'green':i?'orange':'idle'],['配置',sent?'已交付':'未交付',sent?'green':'idle'],['接入',up?'连上了':sent?'没找到':'未开始',up?'green':sent?'orange':'idle']),
        up?'已连上 Wi-Fi':sent?'设置好了，没连上':i?'停在核对':'只认出设备',
        up?'手机完成核对并送出配置，灯泡随后自己接入了目标网络。':sent?'配置已经送到，但灯泡暂时找不到网络。':i?'核对没有通过，手机停止交付配置。':'手机只读到了引导信息，灯泡还没拿到网络设置。',
        [['引导','已扫码'],['交付配置',sent?'完成':'未交付'],['接入',up?'完成':'未完成']],
        '先看灯泡有没有收到配置，再看路由器有没有接入记录。',trace);
    }
  },
  passpoint:{
    check:'请求和响应的对话令牌要配对。域名只用于筛选，认证结果来自另一次交换。',
    basis:'Passpoint 使用接入前查询辅助选择网络。这里按 IEEE 802.11 的 GAS 交换配对请求与响应，再检查 ANQP 的域名列表。',
    inactive:i=>i!==1?'还没有匹配的热点。选「只匹配乙」后，才会尝试认证。':'',
    application:'先对齐查询双方与对话令牌，再检查返回状态、是否需要延后取回、通告协议和域名长度。只有匹配到配置才进入本例的认证步骤。不同服务商也可能使用相同网络名。',
    wire:true,name:'Passpoint',title:'热点发现与自动匹配',term:'Hotspot 2.0 · Access Network Query Protocol',tags:'自动连接 热点漫游 运营商 ANQP GAS 域名 802.11u',
    intro:'手机在连上公共热点之前，就能先问这里由谁提供服务。对得上已经保存的服务资料，手机才有理由进一步尝试认证。',
    question:'两个同名热点，手机该试哪一个？',options:['都不匹配','只匹配乙','乙没有回复'],
    introScene(i){
      const {answers,expected}=providerCheck(i,this.setting);
      const sources=answers.map((reply,j)=>['甲乙'[j],'广场 Wi-Fi',reply?'回复 '+reply:'没有回复']);
      const decisions=answers.map(reply=>reply===null?['? 未知','等待或再问','unknown']:
        reply===expected?['✓ 匹配','尝试认证','match']:['× 不匹配','跳过','mismatch']);
      const {result,reason}=this.run(i,this.setting);
      return scene('手机保存的服务域名是 '+expected,'先问两家，再决定试哪家',hotspotPair(sources,decisions),
        result,reason);
    },
    more:['服务商名字对上就能直接上网吗？','还需要相应的配置和有效凭据。网络选择可以参考域名、漫游联盟、认证域等多种信息，真正的认证与接入结果要另外确认。'],
    body:'这里用通用通告服务 GAS 承载 ANQP。只比较 Domain Name List 与本地配置，不模拟完整的 Passpoint 网络选择。查询与响应通过同一对话令牌配对。',
    ask:'域名匹配后，认证失败会怎样？',variable:'查询结果',adjust:'认证结果',values:['如果尝试，通过','如果尝试，拒绝'],setting:0,
    heading:'核对 GAS 令牌与 ANQP 域名',scope:'两台 AP 使用同名网络。本地配置只接受 home.test。甲回复 away.test，乙按所选情形响应。例中匹配后假定认证通过。',refs:['passpoint','mac'],
    example:'请求的 Query List 包含编号 268。响应中的 home.test 有 9 个 ASCII 字节，前加一个长度字节，所以该 ANQP 元素的数据长度是 10 B。',
    limit:'示例只包含域名查询，未展开漫游联盟、证书与 EAP。没有回复表示未知，不能据此声明服务商不符。服务发现独立于后续认证。',
    run(i,v){
      const {match,ok,absent,answers,expected}=providerCheck(i,v);
      return lessonResult('手机保存了 '+expected,'只看服务域名',
        lessonTable(['热点','回复的域名','是否匹配'],answers.map((domain,j)=>['甲乙'[j],domain??'未收到',!domain?'未知':domain===expected?'是':'否'])),
        ok?'选乙并通过认证':match?'选乙但认证失败':absent?'乙还不能判断':'没有匹配项',
        match?'乙的域名和保存的资料一致。'+(ok?'手机随后完成了本例的认证。':'后续认证没有通过，匹配只是第一步。'):absent?'没听见乙回答，不能把它算成明确不匹配。':'两家虽然同名，给出的服务域都和保存的资料不同。',
        [['收到回复',absent?'1 份':'2 份'],['候选',match?'1 家':'0 家'],['认证通过',ok?'1 家':'0 家']],
        `两次查询 − ${+absent} 次无回复 − ${match||absent?1:2} 次不匹配 = ${+match} 个候选。`,[
          ['问乙','终端 → AP','查询 268','GAS 初始请求带对话令牌 7，ANQP 查询列表指定 Domain Name。',['query'],'queryId'],
          ['看响应','AP → 终端',absent?'等待超时':match?'home.test':'away.test',absent?'本轮没有收到对话令牌 7 的应答。':'令牌相同，状态成功，延迟为零。本例响应直接携带域名。',absent?null:['reply',match],'domain',absent],
          ['比资料','候选选择',match?'乙可尝试':'无候选',match?'取出预存的对应配置，再尝试企业认证。':'只能按实际收到的应答筛选。本例不继续认证。'],
          ...(match?[['查认证','另一次交换',ok?'假设通过':'假设拒绝','需要独立的认证、关联和授权记录。此处的 GAS 帧不包含这些证据。']]:[])
        ]);
    }
  },
  privacy:{
    check:'核对三次关联请求中偏移 10～15 的完整发送地址。首字节的本地管理位不能单独证明地址更换策略。',
    basis:'IEEE 802.11bh-2024 讨论变化地址下的操作。图中的三个选择是便于对比的地址策略，具体周期由实现决定。',
    inactive:i=>i!==2?'只有选择「定期更换」时，回家时是否已到下一周期才会影响地址。':'',
    application:'接入时读关联请求中的发送地址，和扫描阶段的探测请求分开看。首字节的本地管理位描述地址类别，不能说明设备如何选址或多久更换一次。',
    wire:true,name:'随机 MAC',title:'按网络使用不同地址',term:'Randomized and Changing MAC Addresses',tags:'隐私地址 私有地址 随机地址 MAC随机化 802.11bh 本地管理',
    intro:'同一部手机连到不同网络时，可以用不同的无线地址。再回到原来的网络时，是否沿用之前的地址，取决于手机采用的策略。',
    question:'家里和公司看到的是同一个地址吗？',options:['一直相同','按网络固定','定期更换'],
    introScene(i){
      const rows=this.options.map((label,j)=>{
        const visits=addressVisits(j,this.setting);
        const cells=visits.map(id=>['ABC'[id],['green','blue','violet'][id]]);
        return [label,cells,new Set(visits).size+' 个地址'];
      });
      const chart=scenarioTable(i,'同一部手机三次接入，字母相同代表发送地址相同',
        ['地址策略','家','公司','回到家<small>下一周期</small>'],rows);
      const {result,reason}=this.run(i,this.setting);
      return scene('同一部手机，三次接入','相同字母表示同一个地址',chart,result,reason);
    },
    more:['看到三个地址，就说明有三部手机吗？','一部手机可以在不同连接中使用不同地址。地址的本地管理位也不能证明它由随机算法生成，更不能据此识别用户身份。'],
    body:'以三个独立关联请求比较地址选择。首字节低位 I/G 标记单播或组地址，次低位 U/L 标记全局或本地管理。802.11bh 处理变化地址下的操作，具体更换周期由实现决定。',
    ask:'同一网络换期前后，哪种策略会换地址？',start:2,introStart:1,variable:'地址策略',adjust:'第三次回家',values:['换期之后','同一周期'],setting:0,
    heading:'对照关联请求里的发送地址',scope:'同一部手机依次接入家、公司，再于下一周期回家。图中的 A、B、C 是三个合成的本地单播地址。',refs:['privacy','mac'],
    example:'02 的最低两位为 10。按 B0、B1 读，B0 为 0 表示单播，B1 为 1 表示本地管理。按网络固定时，家、公司、家依次为 A、B、A。',
    limit:'三个地址均为合成值。此处只比较关联时使用的地址，不涉及扫描阶段的策略。请求帧无法证明关联成功或解释实现如何生成地址。',
    run(i,v){
      const ids=addressVisits(i,v),count=new Set(ids).size,names=ids.map(j=>'ABC'[j]);
      return lessonResult('同一部手机的三次请求','字母代表地址',steps(...['家','公司','回到家'].map((n,j)=>[n,'地址 '+names[j],['green','blue','orange'][ids[j]]])),
        '共用过 '+count+' 个地址',i===0?'三次都用 A，两个网络看到相同的发送地址。':i===2&&!v?'换到下一周期，回家也启用了新地址 C。':i===2?'还在同一周期，回家仍用地址 A。':'每个网络各有一个地址，回家又用回 A。',
        [['访问','3 次'],['不同地址',count+' 个'],['首尾地址',ids[2]?'不同':'相同']],
        `把 ${names.join('、')} 去重后有 ${count} 个地址。设备数由本例事先给定，不能从这个数字反推。`,
        ids.map((addr,j)=>[['初次在家','到公司','回到家'][j],'终端 → AP','地址 '+names[j],'关联请求偏移 10～15 为发送地址。首字节 02 表示本地单播。比较完整六字节，末字节为 '+[10,11,12][addr]+'（十进制）。',['private',addr,j===1],'sa']));
    }
  },
  sensing:{
    check:'先确认两份报告属于同一测量安排，再按频点配对。没有第二份报告时，应保留未知状态。',
    basis:'IEEE 802.11bf-2025 描述无线感知的测量和反馈。五个频点的平均绝对变化由本例选择，标准没有为这个算例指定人员识别门限。',
    application:'核对发起者、响应者和 Measurement Setup ID，再按 Measurement Instance ID 区分同一安排下的多次观测。实例日志用 A、1、2 标记这些关系。只有配置和采样位置相容才比较反馈。',
    name:'Wi-Fi 感知',title:'无线信道变化',term:'WLAN Sensing · IEEE 802.11bf-2025',tags:'Wi-Fi Sensing 感知 测量反馈 无线感应 802.11bf CSI 环境变化',
    intro:'同一对设备隔一会儿测一次信号。如果房间里的反射路径变了，不同频率上收到的强弱也可能跟着变。对比前后两次，就能看到变化。',
    question:'有人经过，哪几个频点变了？',options:['房间没变','反射改变','报告缺失'],
    more:['能直接知道是谁经过吗？','这里只能看出观测变了。移动物体、天线位置和噪声都可能改变信号。测量过程与识别环境事件的算法需要分开判断。'],
    body:'WLAN 感知可建立测量安排，按约定执行测量并反馈。这里只模拟一对收发设备、五个频点的幅度。用测量设置标识区分安排，用测量实例区分先后，计算平均绝对变化。',
    ask:'反射路径变化时，差值怎样变？',variable:'第二次测量',adjust:'反射波幅度',range:[1,9,'成'],setting:6,
    heading:'从测量安排到两次反馈',scope:'教学日志，安排 A 的两次测量。参考回波为 400 ns，改变时取 800 ns。相邻频点间隔 312.5 kHz，回波幅度 0.6。',refs:['sensing','measurements','bfLog','paths'],
    example:'第一次和第二次都用同一组频点。若每个幅度都相同，五个绝对差相加再除以五，结果为零。少一份报告时不计算差值。',
    limit:'这里只展示测量设置、实例和报告的逻辑关联，A、1、2 是教学日志标签，不对应空口位号。省略帧编码、量化和分类算法，不将变化归因于具体人或动作。',
    run(i,v){
      const a=estimateBins(400,v/10),b=i===2?null:estimateBins(i?800:400,v/10);
      const diffs=b?.map(({gain},j)=>Math.abs(gain-a[j].gain)),total=diffs?.reduce((s,x)=>s+x,0);
      const values=z=>z?z.map(x=>concise(x.gain)):Array(5).fill('—');
      const bars=a.map((bin,j)=>{
        const x=36+j*67;
        const col=(dx,gain,color)=>`<rect x="${x+dx}" y="${73-gain*34}" width="16" height="${gain*34}" rx="2" fill="${color}"/>`;
        return col(-18,bin.gain,'#5264a5')+(b?col(2,b[j].gain,'#146e60'):plotLabel(x+10,60,'?','#b7491c'))+plotLabel(x,96,String(j+1));
      }).join('');
      const chart=lessonPlot('蓝色是初次测量，绿色是第二次。问号表示无报告。',bars,102);
      const table=lessonTable(['次数','①','②','③','④','⑤'],[['初次',...values(a)],['再测',...values(b)]]);
      return {...lessonResult('蓝色初测，绿色再测','频点从低到高',chart,!b?'无法比较':i?'两边变化更大':'前后相同',
        !b?'没收到第二份结果，不能把缺失的数据填成零。':i?'离中间越远的几个频点，在本例里变化越明显。单看中间一个就会漏掉。':'相同条件下两次读数一样。真实测量还会有噪声。',
        [['频点','5 个'],['有效报告',b?'2 份':'1 份'],['平均变化',b?concise(total/5,3):'缺数据']],
        b?'上表保留两位小数。复算时按频点逐列相减取绝对值，以下列出八位小数。<br>'+
          a.map(({gain},j)=>`${'①②③④⑤'[j]} |${gain.toFixed(8)} − ${b[j].gain.toFixed(8)}| ≈ ${diffs[j].toFixed(8)}`).join('<br>')+
          `<br>按未舍入值求和约 ${total.toFixed(8)}，再除以 5 ≈ ${(total/5).toFixed(4)}。结果栏从原值取三位小数。`:'缺第二组观测，五对数据均不能配对，不计算平均值。',[
          ['建安排','测量双方','安排 A','先核对双方能力，约定测量方向、频点与报告方式。本例假定对方接受。'],
          ['取基线','实例 1','5 个数','按同一安排执行第一次测量，保留报告中的频点顺序。'],
          ['再测量','实例 2',b?'收到报告':'未收到',b?'检查两次报告属于相同测量安排、不同实例。':'缺报告可能由多种原因导致，不能断言环境没有变化。',null,'',!b],
          ['对照','本地计算',b?concise(total/5,3):'未知','固定天线和频点，按列配对。检测阈值属于应用选择，协议没有给出“有人经过”的结论。']
        ]),detail:table};
    }
  }
};
