// Story IDs are stable across changes to the order of the catalogue.
const journeyGroups=[
  ['网络发现与连接','connect find6 security roam bands quickjoin'],
  ['数据发送与调度','send upload downlink recover voice group legacyair'],
  ['无线信号与速率','encode receive antennas rate speed adapt evolution denseqam'],
  ['频谱与可靠性','channel reuse links holes sleep delay'],
  ['组网与定位','mesh coverage locate nearby']
];
function journey(id,title,tag,subjects,intro,first,second,note,model,initial=[0,0]){
  storyDefs.push({id,title,tag,icon:subjects.split(' ')[0],subjects,intro,
    controls:[first.split('|'),second.split('|')],note,model,initial});
}
function guidedTour(flow,...args){
  return {...tour(...args),flow};
}
function tour(figure,caption,result,...events){
  const list=events.map(([topic,title,from,to,event,why,fail])=>storyStep(title,from,to,event,why,topic,!!fail));
  return {list,figure,caption,result};
}
function journeyBars(rows,active,unit,max,marker=null){
  const totals=rows.map(([,parts])=>parts.reduce((a,b)=>a+b,0));
  return measuredRows(rows.map(([name,parts],j)=>[name,parts.map((x,k)=>[x,['extra','gain','cost','fixed'][k]]),concise(totals[j],2)+' '+unit]),max||Math.max(1,...totals),active,marker);
}
function journeyTable(head,rows,active){
  return storyMatrix(head,rows.map(([label,...values])=>[label,...values.map(x=>Array.isArray(x)?x:[x])]),active);
}
function ticks(rows,active){
  return '<div class="journey-grid">'+rows.map(([s,items],i)=>'<div class="journey-line" aria-current="'+(i===active)+'"><b>'+s+'</b>'+items.map(x=>{
    const [label,tone]=Array.isArray(x)?x:[x,x==='·'?'idle':'on'];
    return '<span class="'+tone+'">'+label+'</span>';
  }).join('')+'</div>').join('')+'</div>';
}
const lit=(text,ok)=>[text,ok?'ok':'bad'];
function routeSketch(pos,left,right){
  return '<div class="journey-space"><b>'+icon('router',26)+left+'</b><div><i style="left:'+pos+'%">'+icon('phone',27)+'</i></div><b>'+icon('router',26)+right+'</b></div>';
}
journey('roam','走到隔壁，通话会断吗？','扫描、选站与重新接入','roam neighbor btm ft pmksa',
  '带着手机从会议室走向走廊。比较缩短扫描和加快重新接入，看看哪一步用完了语音缓冲。',
  '手机位置|靠近 A|门口|靠近 B','切换策略|普通|k + v|k + v + r|k + v + 缓存|拒绝建议',
  '假设低于 −70 dBm 触发，除拒绝示例外，收到建议时终端采纳 BTM。八条或两条信道各听 6 ms，选择需 8 或 3 ms，另计 4 ms 恢复。接入取 40、8 或 18 ms，缓存只在已访问过 B 且匹配时使用。语音缓冲 40 ms。',
  (p,m)=>{
    const a=[-45,-72,-81][p],b=[-81,-60,-43][p];
    const rows=['普通','k + v','加 FT','加缓存'].map((label,j)=>{
      const rec=roamModel(j>0,Number(j>0),Number(j===2));
      const restore=rec.total-rec.scan-rec.decision-rec.reauth;
      return [label,p?[rec.scan,rec.decision,(j===3?18:rec.reauth)+restore]:[0,0,0]];
    });
    if(m===4&&p){
      const flow=i=>routeSketch([12,50,88][p],'A '+a,'B '+b)+progressLanes('候选与实际连接',i,[
        ['候选',[['发现 B',0],['建议去 B',1]]],['连接',[['仍在 A',0],['拒绝',2,'warn'],['保持 A',3]]]
      ]);
      return guidedTour(flow,journeyTable(['阶段','候选','已关联'],[['收到建议','B','A'],['拒绝之后','B','A']],1),
        'B 的信号更强，手机仍有权拒绝。本例原 AP 没有断开连接。','手机拒绝切换，仍关联 A。没有发生重新接入。',
        ['neighbor','看候选','手机','候选表','B '+b+' dBm','A 已低于本例门限，扫描发现 B。'],
        ['btm','建议','AP A','手机','建议去 B','当前接入点发出切换建议，候选表不等于关联记录。'],
        ['btm','答复','手机','AP A','拒绝建议','本例终端策略选择暂不切换，不发起重关联。',true],
        ['roam','核对','手机','AP A','BSSID 未变','手机还在用 A，弱信号仍可能影响通话。']);
    }
    const [scan,select,join]=rows[m===4?0:m][1],t=scan+select+join;
    const intro=['roam','看信号','手机','原 AP','A '+a+' dBm',p?'原连接弱于示例门限，开始寻找下一站。':'A 仍够强，不启动切换。'];
    const rest=p?[
      [m?'neighbor':'roam','找候选','手机','候选表',scan+' ms',m?'邻居报告把扫描范围从八条缩到两条。':'逐条查八个信道，实测 B 的信号。'],
      [m?'btm':'roam','选目标','手机','AP B',select+' ms',m?'终端检查建议并选择 B，接受建议后仍需接入。':'自行比较信号，选择 B。'],
      [m===2?'ft':m===3?'pmksa':'roam','再接入','手机','AP B',(join-4)+' + 4 ms',['完整接入。','候选找得快，认证仍走普通流程。','移动域匹配，完成 FT 与重关联。','返回已访问的 B，缓存命中后仍需握手。'][m]],
      ['roam','播语音','AP B','手机',t+' ms',t>40?'切换超过缓冲，出现缺口。':'缓冲覆盖了切换等待。',t>40]
    ]:[['roam','保持','手机','AP A','不切换','即使有邻居报告，本例也不会主动离开 A。'],['roam','播语音','AP A','手机','无切换等待','试试把手机移到门口。']];
    const flow=i=>{
      const elapsed=i===0?0:i===1?scan:i===2?scan+select:t;
      return routeSketch([12,50,88][p],'A '+a,'B '+b)+progressLanes('从 A 出发 · 接收功率 dBm',i,[
      ['连接',p?[['仍在 A',[0,1,2]],['接入 B',3,'info'],['已换站',4]]:[['A 信号好',0],['保持 A',1],['语音继续',2]]],
      ...(p?[['用时 ms',[[scan+' 扫描',1,'info'],[select+' 选站',2,''],[join+' 恢复',3,'warn']]]]:[]),
      ['缓冲',[[elapsed>40?'用完 · 缺 '+(elapsed-40)+' ms':'余 '+(40-elapsed)+' ms',i,elapsed>40?'warn':''],[elapsed+' ms 已过',0,'muted']]]
    ],'本例信号低于 −70 dBm 才尝试换站，恢复用时含重新接入。');};
    return guidedTour(flow,journeyBars(rows,m,'ms',100,40),'蓝色扫描，绿色选站，橙色接入与恢复。竖线是 40 ms 语音缓冲，超出的部分会断音。','中断 '+t+' ms，语音缺口 '+Math.max(0,t-40)+' ms。',intro,...rest);
  },[1,2]);

journey('recover','一批数据出错后怎么恢复？','确认位图、补发与按序交付','reorder fcs amsdu ampdu blockack addba retry',
  '八份内容按 A 到 H 排队。点坏其中一份，分清已经收下、还要补发和暂时不能往上交的部分。',
  '打包|A-MSDU|A-MPDU','首次损坏|C|C 和 G|没有|C 未补回',
  '每份 512 B。A-MSDU 放在一个 MPDU 内，A-MPDU 包含八个独立 MPDU。块确认会话已建立，默认补发成功。选「C 未补回」时，假设补发仍失败，独立校验的重排序等待上限取 5 ms，仅为示例。',
  (m,d)=>{
    const ids=Array.from('ABCDEFGH'),bad=[['C'],['C','G'],[],['C']][d],lost=ids.map(x=>m?bad.includes(x):!!bad.length),k=lost.filter(Boolean).length,left=lost.indexOf(true),held=k?8-left-k:0;
    const line=(label,step,cell)=>[label,ids.map((x,j)=>{
      const [text,tone]=cell(x,j);
      return [text,step,tone];
    })];
    const flow=i=>progressLanes('从 A 到 H · 每份 512 B',i,[
      line('内容',0,x=>[x]),
      line('校验',1,(x,j)=>lost[j]?['×','warn']:['✓']),
      m?line('位图',2,(x,j)=>lost[j]?['0','warn']:['1']):['回复',[[k?'没有 ACK，整帧重发':'ACK，整帧收到',2,k?'warn':'']]],
      line('首交',3,(x,j)=>lost[j]?['·','muted']:k&&j>left?['等','info']:[x]),
      line('补发',4,(x,j)=>lost[j]?[d===3?'×':x,d===3?'warn':'info']:['·','muted']),
      line('交付',4,(x,j)=>d===3&&lost[j]?['—','muted']:[x])
    ],i<4?'灰色虚线格还没有结果。':d===3?'× 表示损坏，横线表示最终没能交付。':'× 表示不能保留，等表示收到后暂存。补齐缺口后按顺序交付。');
    // A-MPDU keeps successfully checked frames after the first gap even
    // while the reader inspects the alternative A-MSDU row.
    const buffered=bad.length?ids.length-ids.indexOf(bad[0])-bad.length:0;
    const compare=[0,1].map(j=>[j?'A-MPDU':'A-MSDU',(bad.length?(j?bad.length:8):0)*512+' B',j?buffered+' 份':'0 份']);
    return guidedTour(flow,journeyTable(['方式','需补发','暂存'],compare,m),
      d===3?'暂存数按首次接收后计算。等待超时可以放行后面的好帧，不能修复坏帧。':'本例只等一轮补发，缺口没补齐前，后到的好帧也交不出去。共用校验时只能整包重发，独立校验时能留下其余好帧。',d===3?(m?'暂存 5 份，5 ms 超时跳过 C，共交付 7 份。':'共用校验，整组仍失败，交付 0 份。'):'补发 '+k*512+' B，暂存 '+held+' 份，最终按序交付 8 份。',
      [m?'ampdu':'amsdu','打包','发送端','信道',m?'8 个校验单元':'共用一个校验',m?'每份有自己的帧头和 FCS。':'先合在一帧中再做一次校验。'],
      ['fcs','校验','接收端','缓存','收下 '+(8-k)+' 份',k?'损坏所在的整个校验单元被丢弃。':'没有发现损坏。',k],
      [m?'blockack':'retry','回复','接收端','发送端',m?lost.map(x=>x?0:1).join(''):k?'没有 ACK':'ACK',m?'位图由左到右对应 A 至 H，零表示本例未收到。':'只确认整个 MPDU，无法分开确认子帧。'],
      ['reorder','等缺口','接收端','上层','先交 '+(k?left:8)+' 份',held?'缺口之后已经收好的内容先留下。':'没有需要暂存的后续内容。'],
      d===3?[m?'reorder':'retry','看结果','接收端','上层',m?'超时跳过 C':'整帧丢弃',m?'补发仍失败。等满示例的 5 ms 后，按序交出 D 到 H。':'补发也失败，八份都不能用。',true]:['retry','补发','发送端','接收端',k+' 份',k?'只重发未确认的完整 MPDU，补齐后按序交付。':'全部确认，无需重发。']);
  },[1,1]);

journey('voice','语音为什么通常能先发？','业务标记、队列竞争与连发','edca qosmap csma txop',
  '路由器给手机发数据时，四个队列都想抢先。换一组退避数，看看下载能否赢过语音。',
  '抽签|语音占先|下载占先|两队同刻','机会预算|440 μs|740 μs|1510 μs',
  '5 GHz 示例。空闲等待为 16 + AIFSN × 9 μs。每份完整交换含预留间隔 370 μs，预算为获胜队列可用时间。只演示设备内部竞争。',
  (p,b)=>{
    const labels=['语音','视频','下载','后台'],draw=[[0,3,6,7],[3,4,0,6],[2,4,1,8]][p],base=[2,2,3,7].map(x=>16+x*9),times=draw.map((d,i)=>d*9+base[i]),t=Math.min(...times),j=times.indexOf(t),limit=[440,740,1510][b],n=Math.floor(limit/370);
    const flow=i=>flowBars('四个队列同时开始 · μs',i,160,
      labels.map((name,k)=>[name,[[base[k],1,'extra'],[9*draw[k],2,'gain']],times[k]+'']))+
      flowLanes('谁先到 0，就看谁的发送预算',i,[
        ['分队',[['语音 VO',0],['下载 BE',0,'info']]],
        ['胜出',[[labels[j]+' · '+t+' μs'+(p===2?'（同刻优先）':''),3]]],
        ['连发',Array.from({length:n},(_,k)=>['第 '+(k+1)+' 份',4,'info'])]
      ],'蓝色是先等空闲，绿色是退避。数字是无人插入时最早能发送的时刻。');
    return guidedTour(flow,journeyTable(['预算','完整交换','剩余'],[440,740,1510].map(x=>[x+' μs',Math.floor(x/370)+' 份',x%370+' μs']),b),
      '每份连同间隔占 370 μs。预算只决定赢了以后能连发几份。',labels[j]+'在 '+t+' μs 赢得机会，最多完成 '+n+' 份。',
      ['qosmap','分类','数据包','路由器','EF 46 → UP 6','本例语音进入 VO，普通下载进入 BE。'],
      ['edca','等空闲','四个队列','信道','语音 34 μs','普通队列先等 43 μs，语音少等一个时隙。'],
      ['csma','倒计时','路由器','信道',draw.join(' / ')+' 格','从语音到后台，逐队把退避格数乘 9 μs，加到空闲等待上。'],
      ['edca','判胜负','路由器',labels[j],t+' μs',p===2?'语音和下载同刻归零，内部冲突由较高优先级胜出。':'最早归零的队列先走，其他队列让出信道。'],
      ['txop','连发',labels[j],'手机',limit+' μs','每份占 370 μs，余下 '+(limit-n*370)+' μs 放不下下一份。']);
  },[1,1]);

journey('reuse','两个路由器能同时发吗？','识别邻居、判断门限与干扰','color cca obss interference retry mapc',
  '两家人共用信道。让邻居靠近，分别看发送端是否愿意等、接收端能否听清。',
  '收到邻居|弱 −78|中 −73|强 −65','判断方式|传统|同色|异色复用',
  '单位 dBm。常规门限 −82，允许的异色门限 −72。假设无预约且符合功率限制。并发时目标信号 −55，接收端干扰取 −78、−64、−50。简化判据为信干比至少 12 dB，不计噪声。',
  (p,m)=>{
    const level=[-78,-73,-65][p],sir=-55-[-78,-64,-50][p],go=m===2&&level< -72,ok=!go||sir>=12;
    const flow=i=>routeSketch([20,48,74][p],'A · 11',i===0?'邻居 B':'B · '+(m===1?'11':'23'))+progressLanes('先听邻居，再看手机能否听清',i,[
      ['AP A 收到',[[level+' dBm',0]]],
      ['分来源',[[['按普通规则','同色 · 保守等待','异色 · 可查复用'][m],1]]],
      ['比较',[[level+(go?' < ':' ≥ ')+(m===2?-72:-82)+' dBm',2,go?'':'warn']]],
      ['手机接收',[[go?'A 与 B 同时发 · '+sir+' dB':'B 发完，A 再发',3,ok?'info':'warn']]],
      ['回应',[[ok?'手机 → ACK':'未解出 · 超时',4,ok?'':'warn']]]
    ],i<3?'先看 AP 听到的强度，手机收到的干扰要另外算。':go?'接收端要达到 12 dB，发送端能竞争还不够。':'本例两次发送错开，不计算并发信干比。');
    return guidedTour(flow,routeSketch([20,48,74][p],'A · 11','B · '+(m===1?'11':'23'))+
      journeyTable(['策略','发送','接收','补发'],['传统','同色','异色'].map((x,j)=>[x,j===2&&p<2?'并发':'错开',lit(j===2&&p===1?'失败':'通过',j!==2||p!==1),j===2&&p===1?'需要':'无']),m),
      '两端数字是网络颜色。中间的手机越靠近 B，受到的干扰越强。',go?(ok?'并发成功，省下一轮等待。':'能争到信道，手机却听不清，需要重发。'):'等邻居结束后再发，按两轮交付。',
      ['cca','侦听','邻居 B','AP A',level+' dBm','高于常规门限，直接按普通规则需要等待。'],
      [m?'color':'cca','辨来源','AP A','本地判断',['普通侦听','颜色相同','颜色不同'][m],m===2?'异色才进入本例的放宽判据。':'本例保守处理，不放宽侦听。'],
      [m===2?'obss':'cca','比门限','AP A','信道',go?'允许再竞争':'等待',m===2?level+' dBm 与 −72 dBm 比较。功率限制与其余检查均假设满足。':'沿用常规侦听。'],
      ['interference','看接收','AP A','手机',go?'信干比 '+sir+' dB':'错开发送',go?'本例接收至少需要 12 dB。':'邻居已经结束，不再干扰这次接收。',!ok],
      ['retry','看回复','手机','AP A',ok?'收到 ACK':'等到超时',ok?'本轮成功。':'接收端未正确解出数据，发送端需要再次竞争。',!ok]);
  },[1,2]);

journey('sleep','睡着的手机怎样收消息？','缓存提示、触发与约定唤醒','tim pspoll uapsd twt smps retry wur',
  '一份语音单播到达路由器，试着改变到达时刻。在同一张图上对比何时醒、何时取到。',
  '到达时刻|第 2 格|第 3 格|第 5 格|没有消息','查看|一直醒|传统|U-APSD|TWT',
  '每格代表一次观察机会，消息在格初到达。传统每两格查 TIM 并立即轮询，语音触发在第 3、6 格，TWT 在第 4、8 格。仅数清醒格，不换算电量。',
  (p,m)=>{
    const a=[2,3,5][p],plans=[[1,2,3,4,5,6,7,8],[2,4,6,8],[3,6],[4,8]],names=['常醒','传统','触发','约好'],got=plans[m].find(n=>n>=a);
    if(p===3){
      const flow=i=>flowLanes('没有消息时的八格',i,[
        ['缓存',[['一直为空',0]]],
        ['计划',plans[m].map(n=>[n+'',1])],
        ['接收机',Array.from({length:8},(_,k)=>plans[m].includes(k+1)?['醒',2]:['睡',2,'muted'])]
      ],'保留上行语音或约定的唤醒计划，本轮没有下行消息。');
      return guidedTour(flow,ticks(plans.map((plan,j)=>[names[j],Array.from({length:8},(_,k)=>plan.includes(k+1)?'醒':'·')]),m),
        '按原计划醒来，没有下行可取。只数醒格，不比较额外设备耗电。','没有下行消息，仍醒 '+plans[m].length+' 格。',
        ['tim','查缓存','网络','路由器','没有下行','手机没有待取单播，路由器无需在 TIM 中提示它。'],
        [['tim','tim','uapsd','twt'][m],'看计划','手机','接收机',names[m],['持续守听。','定期醒来查信标。','上行语音仍触发服务期。','按预约时间醒来。'][m]],
        ['smps','数醒格','手机','接收机',plans[m].length+' 格','清醒时也消耗能量。还可单独了解减少接收链或低功耗守听。']);
    }
    const cells=fn=>Array.from({length:8},(_,j)=>fn(j+1));
    const flow=i=>flowLanes('消息在第 '+a+' 格到达',i,[
      ['时刻',cells(x=>[x,x===a?0:-1,x===a?'warn':'muted'])],
      ['路由器',cells(x=>x<a||x>got?['·',-1,'muted']:x===got?['发',2]:['存',1,'info'])],
      [names[m],cells(planCell)],
    ],got===a?'到达时正好能收，不用等。':'从第 '+a+' 格存到第 '+got+' 格，等了 '+(got-a)+' 格。');
    function planCell(x){
      if(x===got)return ['收',[1,2,3],'info'];
      return plans[m].includes(x)?['醒',3]:['睡',-1,'muted'];
    }
    return guidedTour(flow,ticks([['时刻',Array.from('12345678').map(x=>+x===a?[x,'bad']:x)],...plans.map((plan,i)=>[names[i],cells(x=>x===plan.find(n=>n>=a)?['收','blue']:plan.includes(x)?'醒':'·')])],m+1),
      '橙格为到达时刻，蓝格表示收到。点表示休眠。','第 '+got+' 格收到，多等 '+(got-a)+' 格。八格内共醒 '+plans[m].length+' 格。',
      ['tim','到达','网络','路由器','第 '+a+' 格','本例是单播。传统省电队列可在信标里提示该设备，组播才另看 DTIM。'],
      [['tim','tim','uapsd','twt'][m],'等机会','手机','路由器','第 '+got+' 格',['一直清醒，无需睡后再查缓存提示。','醒来查 TIM，发现自己有缓存。','手机有上行语音，顺便触发服务期。','双方提前约好这格醒来接收。'][m]],
      [['retry','pspoll','uapsd','twt'][m],'取件','路由器','手机','交付成功',['直接接收并回复确认。','手机用 PS-Poll 取这一份。','路由器在服务期结束时标出 EOSP。','AP 在服务窗口内发送。'][m]],
      ['smps','数醒格','手机','接收链',plans[m].length+' 个清醒格','这里仅数清醒格。另一个省电办法是少开接收链，见 SMPS。']);
  },[1,3]);


journey('downlink','路由器怎么同时给两台手机发数据？','时间、频率与空间','csma ofdma mu sounding csi beam mru retry',
  '两台手机各要收一份数据。试试把时间分开、频率分开，或让两份内容沿不同空间方向送达。',
  '发送方式|轮流|分频|分空间','信道反馈|可分|方向接近|已过期',
  '固定两份等量数据。满带宽送一份用两格，每轮另用一格控制，分频平分带宽。时间格不计前期信道探测。这里只比较理想化资源占用。',
  (m,p)=>{
    const j=m===2&&p?0:m,why=['训练结果显示两路可分。','两台方向过于相似。','移动后原报告超过示例期限。'][p];
    const flow=i=>progressLanes('甲和乙怎样分这一轮？',i,[
      ['准备',[[m===2?'训练并收集反馈':'路由器竞争信道',0,'info']]],
      ['选择',[[m===2&&p?'反馈不适用，退回轮流':['按时间','按频率','按空间'][j],1,j!==m?'warn':'']]],
      ['资源',j===0?[['甲先用全带',2],['乙再用全带',2,'info']]:j===1?[['甲半带',2],['乙半带',2,'info']]:[['甲方向 · 全带',2],['乙方向 · 全带',2,'info']]],
      ...['甲','乙'].map((who,k)=>[who,Array.from({length:6},(_,t)=>{
        const control=t===0||(!j&&t===3),receive=j?t>0&&t<=(j===1?4:2):t===1+3*k||t===2+3*k;
        return control?['控',2,'muted']:receive?['收',3,k?'info':'']:['·',-1,'muted'];
      })])
    ],'甲乙两行共用六个时间格。两人同一列都标“收”，就是并行。');
    return guidedTour(flow,ticks([['轮流',Array.from('控甲甲控乙乙')],['分频',Array.from('控双双双双·')],['空间',Array.from(p?'控甲甲控乙乙':'控双双···')]],m),
      '双表示同一格服务两台。分频各占一半，空间分流可各占全带。控表示本轮控制开销。', (j!==m?'空间模式退回轮流。':'')+'两份数据共用 '+[6,5,3][j]+' 格。',
      [m===2?'sounding':'csma','准备','路由器',m===2?'两台手机':'信道',m===2?'NDP 训练':'取得发送机会',m===2?'先取得两台手机的信道反馈，给空间分流提供依据。':'本轮先争取发送机会，轮流和分频均不依赖空间分流。'],
      [m===2?'csi':m?'ofdma':'csma','选方式','路由器','调度器',m===2?['可分','相近','过期'][p]:m?'按频率分':'按时间分',m===2?why:'整轮对照中，信道反馈只影响分空间一行。',m===2&&p>0],
      [['csma','ofdma','beam'][j],'分资源','路由器','信道',['分两轮','各半带宽','两路全带'][j],['给每台各一次完整发送。','各分到一个 RU。允许组合时，Multi-RU 也可让同一人使用多块。','发射权重让各自的数据在目标处可分。'][j]],
      [['retry','ofdma','mu'][j],'收数据','路由器','两台手机',j?'同一轮':'先甲后乙','各自解出数据后再确认。轮流发送时，每次只服务一台。']);
  },[2,0]);

// A three-tone, complex baseband example. The same six coded bits are used
// in both directions, so the receiver can undo the transmitter's permutation.
function miniSignal(index){
  const pair=['01','10','11','00'][index],bits=pair[0].repeat(3)+pair[1].repeat(3),mixed=pair.repeat(3);
  const point=Array.from(pair,x=>x==='1'?-1:1);
  const samples=Array.from({length:32},(_,j)=>[1,2,3].reduce((sum,k)=>{
    const a=2*Math.PI*j*k/32;
    return sum+point[0]*Math.cos(a)-point[1]*Math.sin(a);
  },0));
  const quadrature=Array.from({length:32},(_,j)=>[1,2,3].reduce((sum,k)=>{
    const a=2*Math.PI*j*k/32;
    return sum+point[0]*Math.sin(a)+point[1]*Math.cos(a);
  },0));
  return {pair,bits,mixed,point,samples,quadrature};
}
const bitChoices='输入|01|10|11|00';
const miniNote='为便于逐位核对，采用三次重复码、交织、QPSK 和三条载波的归一化基带示例。省略实际 BCC / LDPC、导频和标准排列。';
journey('encode','一串比特怎样变成无线电波？','从编码到合成波形','ofdm fec interleave qam64 gi preamble dcm ehtdup',
  '选两个比特，观察它们如何变成三个星座点，再把三个不同频率的波加在一起。',
  bitChoices,'保护间隔|复制 4 点|复制 8 点',miniNote+' 图只画实部，横轴为样点。前导码另行添加。',
  (i,v)=>{
    const {pair,bits,mixed,point,samples}=miniSignal(i),n=4+4*v,all=samples.slice(-n).concat(samples);
    const line=all.map((a,k)=>[12+k*312/(all.length-1),60-a*11]);
    const graph=lessonPlot('橙色复制尾部，绿色为有效符号',plotLine([[12,60],[324,60]],'#cacbc8',1)+plotLine(line.slice(0,n+1),'#bd4c19')+plotLine(line.slice(n)));
    const constellation='<div class="qpsk-map"><span>QPSK<br>每点两位</span><div>'+['10','00','11','01'].map(code=>'<b aria-current="'+(pair===code)+'">'+code+'</b>').join('')+'</div><span>选中 '+pair+'<br>坐标 ('+point.join(', ')+')</span></div>';
    const flow=k=>{
      const label=['输入 → 三次重复','交替抽取两组比特','三对比特映射到同一坐标','三条载波相加 · 实部','从尾部复制到符号前','从左到右送上空口'][k];
      const stages=flowLanes(label,k,[
        ['输入',Array.from(pair,b=>[b,0])],['编码',Array.from(bits,b=>[b,0,'info'])],
        ['交织',Array.from(mixed,(b,j)=>[b,1,j%2?'info':''])],
        ['三条载波',Array.from({length:3},()=>[pair,2])],
        ['符号',[['前导',5,'muted'],[n+' 点',4,'warn'],['32 点',3,'',2]]]
      ]);
      if(k<2)return stages;
      if(k===2)return stages+constellation;
      const waves=[1,2,3].map((tone,j)=>plotLine(samples.map((_,t)=>{
        const a=2*Math.PI*t*tone/32;
        return [12+t*10,22+26*j-10*(point[0]*Math.cos(a)-point[1]*Math.sin(a))];
      }),['#287562','#5064a0','#bb5729'][j],1.6)).join('');
      const combined=plotLine(samples.map((v,t)=>[12+t*10,137-10*v]));
      return stages+(k===3?lessonPlot('上方三路相加得到下方合成波',waves+combined,185):
        graph+'<small>'+(k===4?'橙色是复制的最后 '+n+' 个样点。':'先送前导，再送前缀和有效符号。图中波形仅画后两段。')+'</small>');
    };
    return guidedTour(flow,journeyTable(['前缀','有效部分','合计'],[4,8].map(length=>[length+' 点','32 点',(length+32)+' 点']),v),
      '输入决定波形，前缀长度只改变复制的样点数。这里没有计入前导码。','2 个原始比特 → 6 个编码位 → 3 个调制点 → '+all.length+' 个样点。',
      ['fec','加冗余','输入','编码器',bits,'每位写三遍。同一位有三个观察机会。'],
      ['interleave','交织','编码器','映射器',mixed,'从两组中交替取一位，把同一位的三个副本分散到三个载波。'],
      ['qam64','映射','比特对','星座点','('+point.join(', ')+')','本例用 QPSK，每两位选一个点。0 取正、1 取负。第一个比特定横坐标，第二个定纵坐标。另可对照 64-QAM，每六位选一个点。'],
      ['ofdm','合成','三条载波','时域','32 个样点','三个点分别乘不同频率的波，再把同一时刻的值相加。'],
      ['gi','加前缀','符号尾部','符号头部',n+' 个样点','把尾部复制到前面，为较晚到达的回波留余量。'],
      ['preamble','发送','发送端','空中','前导在先','发射时把已知训练序列放在数据前，再转换到射频。']);
  });
journey('receive','接收端如何还原比特？','校正、判决与纠错','equalizer preamble cfo csi evm interleave fec',
  '沿用发送专题的三个点。给它们加上共同的旋转，再把一两路推过判决边界，看看能否还原。',
  bitChoices,'失真|仅旋转|一路受扰|两路受扰',miniNote+' 假定训练准确估出共同相位偏差 30°。受扰点在补偿后横坐标翻转。',
  (i,v)=>{
    const {pair,point,samples,quadrature}=miniSignal(i),[x,y]=point,other=String(1-Number(pair[0]))+pair[1],out=v===2?other:pair;
    const seq=Array.from({length:3},(_,j)=>j<v?other:pair),evm=concise(100*Math.sqrt(2*v/3),1);
    const graph=lessonPlot('三个子载波补偿后的星座位置',[0,1,2].map(j=>{
      const a=57+j*112;
      return plotLine([[a-42,50],[a+42,50]],'#c3c6c3',1)+plotLine([[a,8],[a,92]],'#c3c6c3',1)+plotDot(a+25*x,50-25*y,'#a9caba',8)+plotDot(a+(j<v?-25:25)*x,50-25*y,j<v?'#c24612':'#136955',5)+plotLabel(a,113,seq[j]);
    }).join(''));
    const flow=k=>{
      const data=seq.map((s,j)=>[s,j<v?'warn':'']);
      const trace=flowLanes('沿用发送端输入 '+pair,k,[
        ['对齐',[['前导',0],['有效符号',0,'info']]],
        ['旋转',[['+30°',1,'warn'],['补偿到 0°',1]]],
        ['估计',[['载波 1',2],['载波 2',2],['载波 3',2]]],
        ['均衡后',seq.map((_,j)=>[j<v?'横坐标翻转':'正常',3,j<v?'warn':''])],
        ['判决',data.map(([s,t])=>[s,4,t])],
        ['排回',[0,1].map(j=>[seq.map(s=>s[j]).join(''),5,'info'])],
        ['输出',[[out+(v===2?' · 误判':' · 恢复'),6,v===2?'warn':'']]]
      ]);
      if(k>1)return trace;
      const rotated=samples.map((a,t)=>[14+t*10,55-10*(a*Math.cos(Math.PI/6)-quadrature[t]*0.5)]);
      return lessonPlot('已对齐符号的实部，橙色为旋转后，绿色为校正后',plotLine(rotated,'#bb5729')+
        (k?plotLine(samples.map((a,t)=>[14+t*10,55-10*a])):''),108)+trace+
        '<small>橙线只加共同相移。绿色为校正后波形，局部干扰在后面的载波判决中加入。</small>';
    };
    return guidedTour(flow,graph+ticks([['判决',Array.from(seq.join(''))],['还原',Array.from(seq.map(s=>s[0]).join('')+seq.map(s=>s[1]).join(''))]]),
      '浅圆是预期位置，实点是收到的位置。下排把同一原始位的三次观察移回一起。','原始 '+pair+'，多数表决得到 '+out+'。'+(v===2?'两路同错，恢复失败。':'恢复成功。'),
      ['preamble','找开头','空中','手机','对齐符号','利用已知前导定位开头，再找到数据段。'],
      ['cfo','校旋转','接收机','频率参考','反转 30°','根据训练估计频偏，在这个观察时刻抵消累积的 30°。'],
      ['csi','估信道','训练信号','接收机','三路估计','各载波分别估计传播带来的幅度和相位变化。'],
      ['equalizer','均衡','接收机','星座图',v+' 路受扰','补偿已知信道影响，额外干扰仍然存在。'],
      ['evm','判决','星座图','解调器','EVM '+evm+'%','误差能量与参考能量之比开根号。同一象限对应同一对比特。'],
      ['interleave','排回','解调器','译码器',seq.join(' '),'先取三个横坐标的判决，再取三个纵坐标的判决。'],
      ['fec','表决','译码器','输出',out,'每组三个读数，少数服从多数。两次相同的错误会让多数表决失败。',v===2]);
  },[0,1]);
journey('antennas','多一根天线能多送一份吗？','分集、定向与独立流','mimo nss stbc beam csi siso',
  '给路由器两根天线。让手机只有一条接收链，或让两条传播路径看起来一样，观察能分开几份数据。',
  '目标|送两份|重复保护|定向增强','接收条件|两路可分|路径相似|单链手机',
  '固定两根发送天线。用理想矩阵可分性表示空间秩，不折算速率、编码收益或覆盖距离。',
  (m,v)=>{
    const n=m===0&&!v?2:1;
    const flow=i=>progressLanes('从两根天线到接收机',i,[
      ['收发链',[['发射 × 2',0],['接收 × '+(v===2?1:2),0,'info']]],
      ['路径',[[['可以分开两路','两路太像','手机只能接一路'][v],1,v?'warn':'']]],
      ['天线甲',[[m===1?'A → −B*':m?'A · 调相':'A',2]]],
      ['天线乙',[[m===1?'B → A*':n===2?'B':m?'A · 调相':'同一份 A',2,'info']]],
      ...(m===2?[['合成幅度',[['调相前 1.41',1,'warn'],['调相后 2',2,'info']]]]:[]),
      ['独立流',n===2?[['A',3],['B',3,'info']]:[[m===1?'分时还原 A、B · 一流':'A · 一流',3]]]
    ],m===2&&i>=2?'接收门限假设为 1.6。左侧调相前听不清，右侧调相后听清同一份 A。':'独立流按同一时刻能分开的内容计数。');
    return guidedTour(flow,ticks([['天线甲',m===1?['A','−B*']:['A',m?'同向':v?'同流':'独立']],['天线乙',m===1?['B','A*']:[n===2?'B':'A',m?'调相':v?'同流':'独立']]] )+
      journeyTable(['方式','独立流','目的'],[['复用',v?1:2,'多送'],['STBC',1,'抗衰落'],['波束',1,'定向']],m),
      m===2?'两路单位振幅示例。相差 90° 时合成幅度约 1.41，调到同相后为 2。若接收门限是 1.6，就从听不清变成能接收。':'STBC 行表示两个时刻的正交编码，星号为共轭。另两种画的是发送内容和处理方式。','本例使用 '+n+' 条独立数据流。'+(m===0&&v?'双流条件不足，退到一流。':''),
      ['mimo','看硬件','路由器','手机',v===2?'2 发 1 收':'2 发 2 收','发射和接收资源都限制独立流数量。'],
      ['csi','看路径','手机','路由器',v?'最多一流':'可分两流',v===1?'两路信道太像，无法可靠分开两份内容。':'再结合终端接收能力决定。'],
      [['mimo','stbc','beam'][m],'用天线','发送端','空间',['空间复用','跨时编码','调整权重'][m],[v?'本例只发 A，两根天线不承载两份独立数据。':'条件足够时同时送 A 与 B。','分两个时刻组织 A、B 的冗余观察。','围绕同一份内容调整两根天线的相位。'][m]],
      ['nss','数独立流','接收机','解码器',n+' 流','只数能够同时承载独立内容的流，不能直接数天线。']);
  });
function storyRate(p,m){return {gen:6,bw:20<<p,mcs:m?11:9,nss:m>=2?2:1,gi:m===3?3.2:0.8}}
journey('rate','连接速率怎么算出来？','从一个符号到每秒比特','phy mcs qam1024 nss gi',
  '先数一条空间流的一个符号装下多少有效比特，再看一秒能发多少个这样的符号。',
  '带宽|20 MHz|40 MHz|80 MHz','组合|MCS 9 单流|MCS 11 单流|MCS 11 双流|双流长 GI',
  'Wi-Fi 6 全带宽数据。前三组 GI 为 0.8 μs，末组 MCS 11、GI 3.2 μs。忽略接入、前导和确认。',
  (p,m)=>{
    const cfg=storyRate(p,m),r=phyRate(cfg),mcs=mcsTable[cfg.mcs];
    const bits=concise(r.data,2);
    const flow=i=>flowLanes('把本轮参数代入公式',i,[
      ['数据载波',[[cfg.bw+' MHz → '+r.tones+' 条',0]]],
      ['每载波',[[mcs.bits+' 位 × 5/6',1]]],
      ['每符号',[[r.tones+' × '+mcs.bits+' × 5/6 × '+cfg.nss+' 流',2,'info']]],
      ['时间',[['12.8 μs',3,'',4],[cfg.gi+' μs',3,'warn',1]]],
      ['速率',[[bits+' ÷ '+r.symbol+' ≈ '+rateText(cfg),4]]]
    ],'每微秒传一比特就是 1 Mbps。时长格只表示相加的两部分。');
    return guidedTour(flow,journeyBars([20,40,80].map(bw=>[bw+' MHz',[phyRate({...cfg,bw}).mbps]]),p,'Mbps',1201),
      '不同带宽使用相同调制、流数和保护间隔。每个符号按平均有效比特数计算，结果显示时取近似值。',bits+' bit ÷ '+r.symbol+' μs ≈ '+rateText(cfg)+'。',
      ['phy','数载波','信道','符号',r.tones+' 条数据载波','只数承载数据的子载波，不能把整个频谱都算作数据。'],
      ['mcs','定档位','MCS '+cfg.mcs,'每条载波',mcs.mod,'每个调制点装 '+mcs.bits+' 位，编码率 5/6，冗余不算新数据。'],
      ['nss','加空间流','单流','全部流',bits+' bit',r.tones+' × '+mcs.bits+' × 5/6 × '+cfg.nss+' 条流。'],
      ['gi','算时长','有效符号','含保护',r.symbol+' μs','12.8 μs 加 '+cfg.gi+' μs 保护间隔。'],
      ['phy','换速率','比特数','每秒',rateText(cfg),'用每符号的有效比特数除以一个符号的总时间。']);
  },[2,2]);


journey('security','连接怎样得到安全保护？','身份、密钥和数据保护','rsn wpa2 wpa3 dot1x owe fourway pmf dpp passpoint privacy',
  '换一种网络，追踪谁在验证身份、何时能传受保护的数据。再让最后一次确认缺席。',
  '网络|WPA2|WPA3|企业|OWE|Passpoint 企业热点|6 GHz WPA3','接入结果|收到 M4|未见 M4|接入受阻',
  '除标明 6 GHz 外均以 5 GHz 首次接入举例。Passpoint 示例已保存有效资料。企业采用带密钥派生的 EAP。前两种结果假设此前步骤成功，未见回应只表示 AP 在本轮观察期内没收到。',
  function securityStory(m,d){
    if(m>=4){
      const hotspot=m===4,demo=securityStory(hotspot?2:1,d);
      const nextFlow=demo.flow;
      demo.flow=i=>flowLanes('接入之前',i,[['发现',[[hotspot?'热点资料匹配':'收到 6 GHz 公告',0]]]])+nextFlow(i-1);
      if(hotspot)demo.list.unshift(storyStep('选热点','手机','热点','Passpoint 匹配','手机查询热点提供的服务信息，与已保存的运营商和认证资料匹配后，才尝试企业认证。','passpoint'));
      else demo.list.unshift(storyStep('发现','6 GHz AP','手机','完整公告已收到',d===2?'已经收到公告，接下来还需核对双方能否用同一种方式接入。':'本例已找到目标并支持 WPA3。继续看接入过程，观察 AP 能否收到最后一条确认。','rsn'));
      demo.caption=(d===2?'':hotspot?'已匹配热点，接着看企业一行。':'已发现目标，接着看家庭 3 一行。')+demo.caption;
      return demo;
    }
    const methods=['PSK','SAE','EAP','OWE'],id=['wpa2','wpa3','dot1x','owe'][m];
    if(d===2){
      const enterprise=m===2;
      const problem=['手机只接受 SAE，AP 只提供 PSK','手机只支持 PSK，AP 要求 SAE','认证服务器拒绝了本次身份验证','手机仅支持传统开放，热点只提供 OWE'][m];
      const stop=enterprise?'EAP 未通过':m===3?'没有共同入口':'方式不匹配';
      const flow=i=>progressLanes('从公告到放行',i,[
        ['热点公告',[[methods[m],0]]],
        ['核对条件',[[enterprise?'已关联，继续验证身份':stop,1,enterprise?'info':'warn']]],
        ['结果',[[enterprise?'身份被拒':'未关联',2,'warn'],['握手未开始',2,'muted']]]
      ],'改选「收到 M4」可对照条件满足时的后续过程。');
      return guidedTour(flow,journeyTable(['关联','握手','业务'],[[enterprise?'已完成':'未完成','未开始','未放行']]),
        problem+'。',stop+'，无法传送业务数据。',
        ['rsn','读条件','热点','手机',methods[m],'先看热点允许的接入方式，知道密码还不够。'],
        [id,'比条件','手机','热点',enterprise?'关联完成':stop,problem+'。',!enterprise],
        [enterprise?'dot1x':id,'看停止点','网络','手机',stop,enterprise?'已关联不等于已授权。认证失败后没有进入四次握手。':'双方找不到共同接入方式，不能继续关联。',true]);
    }
    const flow=i=>progressLanes('手机与接入点的交换顺序',i,[
      ['公告',[['AP → '+methods[m]+' → 手机',0]]],
      ['关联前',[[['已有共享凭据','SAE · 双方交换 Commit，再核对 Confirm','选企业认证','准备交换参数'][m],1]]],
      ['关联',[[['选定 PSK','选定 SAE','关联后完成 EAP','交换 OWE 参数'][m],1,'info']]],
      ...(m===2?[['验证',[['手机 → AP → 认证服务',1],['EAP 成功 ←',1]]]]:[]),
      ['密钥',[[i<2?'有密钥基础，尚未确认':d?'AP 等最后确认':'握手完成，已建立保护',i<2?1:2,'info']]],
      ['握手',[['M1 →',2,'',1,'AP 发出随机数，手机据此准备本次连接的密钥。'],['← M2',2,'',1,'手机回送自己的随机数和校验信息，AP 据此推导并核对密钥。'],['M3 →',2,'',1,'AP 发出受保护的密钥信息，手机验证通过后安装密钥。'],[d?'缺 M4':'← M4',2,d?'warn':'',1,d?'AP 等不到最后回应，可能重发 M3。不能仅凭前三条认定成功。':'手机回应，AP 验证通过，本轮四次握手结束。']]],
      ['管理帧',[[d?'待核实':m===1?'PMF 已启用':'检查 PMF 协商',3,d?'warn':'info']]]
    ],'握手箭头从 AP 一侧看，向右是 AP 发给手机。');
    return guidedTour(flow,journeyTable(['入口','依据','发生时机','握手'],['家庭 2','家庭 3','企业','OWE'].map((x,j)=>[x,methods[j],['预先配置','关联前','关联后','关联中'][j],lit(d?'待查':'完成',!d)]),m),
      '时机描述获得密钥基础的方式。OWE 不能单独验证热点身份。',d?'AP 缺少最后确认，本轮无法确认连接已就绪。':m===3?'链路已加密，热点身份仍未核实。':'本例已建立数据保护。',
      ['rsn','读条件','路由器','手机',methods[m],'先核对公告中的认证方式、数据保护和管理帧要求。'],
      [id,'建基础','手机','网络',methods[m],['双方已配置相同的共享凭据，关联后再验证。','先做 SAE，再关联。','先关联，再由认证服务验证个人身份。','关联时交换必要参数，不验证热点身份。'][m]],
      ['fourway','握手','双方','无线链路',d?'未见 M4':'M1 至 M4','前两条交换随机数并确认信息，第三条发出后，AP 还要检查第四条回应。',d],
      ['pmf','查保护','双方','接收机',d?'待核实':m===1?'启用 PMF':'查协商结果','数据保护与关键管理帧保护要分别核对。WPA3 个人网络要求 PMF。']);
  });
journey('channel','路由器如何选信道和换信道？','允许范围与迁移时序','acs dfs csa afc bond overlap interference',
  '路由器要从几个信道里选一个。把首选位置变成不可用，看看还有哪条路。',
  '环境|普通 5 GHz|DFS 信道|美国标准功率 6 GHz|2.4 GHz 邻频','首选位置|可用|受限|繁忙',
  '2.4 GHz 用 20 MHz 矩形近似频谱，忽略带外泄漏。5 GHz 假定有可立即使用的备选，6 GHz 示例有有效的 AFC 响应，备选也在允许清单内。迁移公告仅在允许且有时间时发送。',
  (m,p)=>{
    if(m===3){
      const reason=['两条都允许且空闲，优先避开邻居。','首选受当地条件限制。','首选信道更忙。'][p];
      const spectrum=(label,start)=>[label,Array.from({length:9},(_,k)=>k>=start&&k<start+4?[k<4&&start?'叠':'占',k<4&&start?'bad':'blue']:'·')];
      const flow=i=>flowLanes('同一频率轴 · 每格 5 MHz',i,[['邻居 1',0],['备选 3',2],['首选 6',5]].map(([name,start],j)=>
        [name,Array.from({length:9},(_,k)=>[k>=start&&k<start+4?(j===1&&k<4?'叠':'占'):'·',j===0?0:j===(p?1:2)?[1,2]:1,k<start||k>=start+4?'muted':j===1&&k<4?'warn':''])]
      ),i===2?reason+'选 '+(p?'3':'6')+' 号。':'上下同一列表示同一段频率。');
    return guidedTour(flow,ticks([spectrum('邻居 1',0),spectrum('备选 3',2),spectrum('首选 6',5)],p?1:2),
        '每格 5 MHz，三行在同一频率轴上。橙格是重叠部分，实际影响还取决于强度和忙时。',
        '1 和 3 号重叠约 10 MHz。'+reason+'本例选 '+(p?'3':'6')+' 号。',
        ['overlap','看位置','邻居','路由器','邻居在 1 号','这里 1、3、6 号的中心频率分别为 2412、2422、2437 MHz。'],
        ['interference','比范围','路由器','频谱','相距 10 和 25 MHz','各占约 20 MHz。3 号与 1 号有一半重叠，6 号与 1 号错开。'],
        ['acs','做选择','路由器','候选表',p?'改用 3 号':'采用 6 号',reason+'本例只比较这两个候选，繁忙时优先避开高占用。']);
    }
    const names=['5 GHz','DFS','6 GHz'],rules=['当地限制','检测雷达','授权清单'],why=['首选空闲且允许。',['当地条件不允许。','在检查中检测到雷达。','首选未获准使用。'][m],'两者均允许，但首选忙时更长。'][p];
    const flow=i=>flowLanes(names[m]+' · 从候选到启用',i,[
      ['资格',[[rules[m],0,'info']]],
      ['候选',[[p===1?'首选排除':p?'首选忙':'采用首选',1,p?'warn':''],[p?'采用备选':'备选保留',1,p?'':'muted']]],
      ['定宽度',[['主信道',2],['查相邻块',2,'info']]],
      ['原信道',[['公告 2',3],['公告 1',3],['切换',3,'warn']]],
      ['新信道',[['收到新信标',4]]]
    ],'倒数仅为迁移示例，假设原信道允许提前通知。');
    return guidedTour(flow,journeyTable(['频段','先查','首选','采用'],names.map((s,j)=>[s,rules[j],lit(p===1?'排除':p?'繁忙':'可用',!p),p?'备选':'首选']),m),
      '每行是一种独立环境。只在适用的频段判断对应限制。',why+'采用'+(p?'备选。':'首选。'),
      [['acs','dfs','afc'][m],'查资格','路由器','候选表',rules[m],['先确认当地是否允许该信道。','需要时先做信道可用性检查（CAC），发现雷达则避开。','在此类设备上，先按位置核对获准频率和功率。'][m]],
      ['acs','比较','候选表','路由器',p?'改选备选':'首选可用',why+'只对合格候选比较忙时。'],
      ['bond','定宽度','路由器','信道','检查相邻块','需要更宽频带时继续检查相邻块是否合规可用。'],
      ['csa','通知','原信道','终端','CSA 倒数','假设已有客户端并从另一信道迁来，提前告诉终端新位置和切换时间。'],
      ['csa','核对','新信道','终端','新信标','到新位置核对实际信标，通知本身不能证明迁移完成。']);
  },[1,1]);
journey('links','两条链路怎样一起工作？','可用链路、业务范围与切换','mlo tidmap emlsr dual',
  '链路 0 正在上行，此时来了一份语音下行。能不能立即从链路 1 接收？',
  '模式|STR|NSTR|EMLSR|只建链路 0','语音限制|两条均可|只走 0|只走 1',
  '前三种模式两条均建链。只建一条时演示业务策略与可用范围的交集，0 上行占前两格。示例 NSTR 链路对禁止同时收发。EMLSR 转到另一条前单独留一格，忽略竞争和公共开销。',
  (m,p)=>{
    if(m===3){
      const blocked=p===2;
      const flow=i=>progressLanes('先建链，再筛选',i,[
        ['候选',[['0 · 5 GHz',0],['1 · 6 GHz',0]]],
        ['建链',[['0 已建立',1],['1 未建立',1,'warn']]],
        ['策略',[[['两条均可','只走 0','只走 1'][p],2]]],
        ['下行',[[blocked?'没有可用链路':'等上行结束后走 0',3,blocked?'warn':'info']]]
      ]);
      return guidedTour(flow,ticks([['链路 0',['发','发',blocked?'·':'收','·']],['链路 1',['—','—','—','—']]],0),
        '发是手机上行，收是语音下行。横线表示链路不存在，不能把它当成空闲链路。','只建立链路 0。'+(blocked?'策略只允许 1，本轮无法发送。':'语音等 2 格后再走 0。'),
        ['dual','查频段','手机','路由器','支持两个频段','能听见两个频段，还要看实际接纳了几条链路。'],
        ['mlo','建链','手机','路由器','只接纳 0','链路 1 未建立，不能在上面收发。'],
        ['tidmap','筛选','调度器','语音',blocked?'没有交集':'只剩 0','先将业务策略与已建链路取交集。这里模拟本地限制，未在不存在的链路上协商映射。'],
        ['mlo','判结果','路由器','手机',blocked?'暂不发送':'等 2 格',blocked?'需调整策略或先建链。':'同一条链路还在上行，等它结束。',blocked]);
    }
    const start=j=>p===1?2:[0,2,3][j],target=p===1?0:1,n=start(m);
    const flow=i=>progressLanes('同一列就是同一时刻',i,[
      ['频段',[['0 · 5 GHz',0],['1 · 6 GHz',0]]],
      ['语音可走',[['0 '+(p===2?'排除':'可用'),2,p===2?'muted':''],['1 '+(p===1?'排除':'可用'),2,p===1?'muted':'']]],
      ...[0,1].map(link=>['链路 '+link,Array.from({length:4},(_,k)=>{
        if(link===0&&k<2)return ['发',[1,3],'info'];
        if(link!==target||k>n)return ['·',1,'muted'];
        if(k===n)return ['收',4];
        return [k===2?'切':'等',3,'warn'];
      })]),
      ['收发资源',[[n===0?'跨链可并发':m===2&&target?'等待上行结束并切换':'先完成上行',3,'info']]]
    ],'发是手机上行，收是语音下行。切表示这格用来切换，不能收数据。');
    return guidedTour(flow,ticks([['上行 0',['发','发','·','·']],...['STR','NSTR','EMLSR'].map((s,j)=>[s,lineCells(4,k=>k===start(j)?'收':k<start(j)?j===2&&k===2?'切':'等':'·',k=>k===start(j)?'green':k<start(j)?'blue':'idle')])],m+1),
      '每列同一时段。能用链路 1 时优先选它。'+(m===2&&p!==1?'这一轮两格上行、一格切换、一格下行。四格仅三格在传数据，平均每格 0.75 份（假设传输格各送一份），两条链路没能同时送。':''),'下行使用链路 '+target+'，等 '+n+' 格。',
      ['dual','查频段','手机','路由器','5 和 6 GHz','支持两个频段还要有多链路能力。'],
      ['mlo','建链','手机','AP','0 和 1','两条链路分别被接纳。链路 0 在发，上行还剩两格。'],
      ['tidmap','筛选','调度器','语音','候选 '+['0、1','0','1'][p],'先按下行业务映射排除不可用的链路。'],
      [m===2?'emlsr':'mlo','看冲突','手机','无线资源',n+' 格等待',!target?'同一条链正在上行。':['本例可跨链同时收发。','这对链路不能边发边收。','先结束原交换，再恢复监听并切换。'][m]],
      ['mlo','接收','AP','手机','链路 '+target,'真正收到了这份消息，才能计入交付。']);
  });
journey('delay','平均延迟很低，为什么还会卡？','迟到的消息和播放截止时间','uhr csma retry rtwt mlo cca',
  '把 100 份消息排成一列，只拖慢最后两份。即使平均时延看着很小，它们仍可能错过播放。',
  '额外等待|排队|重传|外来干扰','策略|普通竞争|约好窗口|换空闲链',
  '98 份固定为 4 ms，其余两份采用表内相同延迟。播放期限 20 ms，P99 取排序后第 99 个。各策略收益为指定假设，忽略切换失败，无丢包。',
  (m,p)=>{
    const tail=[[42,8,14],[36,32,12],[48,48,16]][m],t=tail[p],avg=(392+2*t)/100;
    const flow=i=>flowBars('播放截止线 20 ms · 每行最长 50 ms',i,50,[
      ['常规',[[4,0,'extra']],'4 ms'],
      ['遇阻',[[4,0,'extra'],[tail[0]-4,1,'cost']],tail[0]+' ms'],
      ['所选',[[4,0,'extra'],[t-4,2,'gain']],t+' ms']
    ],20)+flowLanes('按时延从小到大排 · ms',i,[
      ['序号',[96,97,98,99,100].map(x=>[x,x===99?3:-1,'muted'])],
      ['耗时',[4,4,4,t,t].map((v,k)=>[v,k===3?[2,3]:k<3?0:2,v>20?'warn':''])]
    ],'前 98 份各用 4 ms。第 99 份就是本例的 P99。');
    return guidedTour(flow,journeyBars(['普通','R-TWT','换链'].map((x,i)=>[x,[4,tail[i]-4]]),p,'ms',50),
      '蓝色为基础 4 ms，绿色为慢消息额外等待。对比同一阻碍下三种策略的总用时。','平均 '+concise(avg)+' ms，P99 为 '+t+' ms，'+(t>20?'2 份迟到。':'全都按时。'),
      ['csma','入队','应用','手机','100 份','先让 98 份各用 4 ms 送达。'],
      [['csma','retry','cca'][m],'遇阻','手机','信道',['等待发送','确认超时','外部占用'][m],'普通竞争时，两份慢消息各需 '+tail[0]+' ms。'],
      [['csma','rtwt','mlo'][p],'应对','路由器','手机',t+' ms',['继续等信道。','窗口能减少内部竞争，却不能约束外来干扰。','假定另一条链路可用且映射允许，时间已含切换。'][p]],
      ['uhr','看尾部','接收端','播放器','P99 '+t+' ms','把 100 个耗时排序，第 99 个落在慢消息中。只看平均值容易漏掉它。',t>20]);
  });
journey('mesh','Mesh 节点怎么把数据转回去？','路径选择与回程占用','mesh hwmp macaddr fairness bss',
  '手机连上了最近的节点。再追踪两份数据从节点回到主路由器的过程。',
  '回程|同频|独立信道|有线','经中继代价|低|高|中继断开',
  '为看清流水发送，假设每一跳用一格。同频不能重叠，独立信道有独立收发资源。有线只计无线段。用 HWMP 举例，实际 Mesh 不一定采用它。',
  (m,p)=>{
    const via=!p&&m!==2,h=m===2?1:via?3:2,t=m===0?h*2:h+1;  // Hops in the wireless part of the selected route.
    const flow=i=>progressLanes('同一份数据的去向',i,[
      ['接入',[['手机 → A',0]]],
      ['路径',[[m===2?'A → 有线 → 主节点':via?'A → B → 主节点':'A → 主节点',1,'info']]],
      ['逐跳地址',Array.from({length:h},(_,k)=>{
        const from=['手机','A','B'][k],to=['A',via?'B':'主节点','主节点'][k];
        return [(k+1)+' 格 · '+from+' → '+to,2,'',1,'第 '+(k+1)+' 格，发送地址 TA 是'+from+'，接收地址 RA 是'+to+'。'+(m===2?'随后走有线。':k===h-1?'已到主节点。':'下一跳由'+to+'接着发。')];
      })],
      ['耗时',Array.from({length:t},(_,k)=>[k+1,3,m&&k>0&&k<t-1?'info':''])]
    ],'箭头从本跳发送者指向接收者，最终都去主节点。每格一跳。两份数据'+(m===0?'共用信道，逐跳轮流发。':m===2?'只统计手机接入段。':'可以在不同信道上交错转发。'));
    return guidedTour(flow,ticks(['接入','回程一','回程二'].slice(0,h).map((s,j)=>[s,lineCells(6,k=>k===j?'甲':k===j+(m?1:h)?'乙':'·',k=>k===j?'green':k===j+(m?1:h)?'blue':'idle')]))+
      journeyBars(['同频','独立','有线'].map((s,j)=>[s,[[p?4:6,p?3:4,2][j]]]),m,'格',6),
      '甲乙是两份消息，同列可以重叠。独立示例给每一无线跳单独的信道。','两份共走 '+2*h+' 个无线跳次，占用 '+t+' 格时间。',
      ['bss','选接入','手机','节点 A','接入 A','先把接入点选定。之后的回程由网络侧决定。'],
      [m===2?'mesh':'hwmp','选路','节点 A','主节点',m===2?'有线直达':via?'经 B':'无线直达',m===2?'本例有线直达，不使用无线中继。':'直达代价 6，经 B 为 '+['4','9','不可用'][p]+'，取可用的较低者。'],
      ['macaddr','转发','节点 A','下一跳',h+' 次无线传输 / 份','下一跳接收者可能改变，最终目的仍是同一个。'],
      ['fairness','数时间','信道','主节点',t+' 格',m?'独立资源可以在转发第一份时接收第二份。':'每一次无线转发都要重新占用相同信道。']);
  });


journey('adapt','为什么 Wi-Fi 会自动升降速？','试发、选档与再次探测','autorate mcs retry throughput',
  '拿同样多的数据试发三档。让信号变差，观察最高速率和最能交付数据的档位如何分开。',
  '环境|清晰|一般|较差','策略|自动|固定低档|固定高档',
  '每档十次，沿用速率自适应页的记录。只比较成功比例乘速率，忽略协议开销，不代表标准指定算法或实际测速。',
  (v,p)=>{
    const scores=sampleRates(v),j=p?p===1?0:2:scores.indexOf(Math.max(...scores)),n=rateSamples[v][j],rate=[12,24,48][j];
    const flow=i=>flowLanes('同一环境，各试发十次',i,[
      ['档位',[12,24,48].map(x=>[x+' Mbps',0])],
      ['确认',rateSamples[v].map(x=>[x+' / 10',1,'info'])],
      ['选择',scores.map((s,k)=>[k===j?'选 '+[12,24,48][k]:'—',2,k===j?'':'muted'])],
      ['交付分数',scores.map((s,k)=>[s.toFixed(1),3,k===j?'':'info'])]
    ],'下方曲线按单档试发顺序展示累计确认率。')+lessonPlot('所选档的累计成功率，成功样本排在前面',
      plotLine([[16,8],[16,85],[324,85]],'#aab4b1',1)+plotLine(Array.from({length:10},(_,k)=>[16+34*k,85-76*Math.min(n,k+1)/(k+1)]),i===3?'#146e60':'#5264a5')+
      plotLabel(16,105,'1','currentColor','start')+plotLabel(320,105,'10 次 · 成功样本排在前面','currentColor','end'));
    return guidedTour(flow,journeyBars(scores.map((s,k)=>[[12,24,48][k]+' Mbps',[s]]),j,'Mbps',48)+ticks([['试发',lineCells(10,k=>k<n?'✓':'×',k=>k<n?'green':'bad')]]),
      '同一环境下的交付分数。下方只数所选档的成功与失败次数。','采用 '+rate+' Mbps，估算有效速率 '+scores[j]+' Mbps。',
      ['mcs','设档位','发送端','信道','12 / 24 / 48','不同调制编码决定每次能承载多少。高档位需要更好的信号条件。'],
      ['retry','看确认','接收端','发送端',rateSamples[v].join(' / ')+' 次','按从低到高的顺序统计每十次发送收到的确认数。'],
      ['autorate','做选择','本地记录','发送端',rate+' Mbps',p?'手动固定一个档位，比较它离最佳分数有多远。':'取当前分数最高的一档，环境变化后再试探。'],
      ['throughput','算交付','发送端','接收端',scores[j]+' Mbps',rate+' × '+n+' ÷ 10。失败也占时间，更高档位可能更慢。']);
  },[1,0]);
journey('holes','320 MHz 中间受干扰怎么办？','缩窄、打孔与备用链路','puncture bw320 bond mru mlo cca wide',
  '十六块频谱，每块 20 MHz。移动受扰段，对比保留连续带宽、跳过受扰段和转向另一条链路。',
  '受扰段|中间 80|最高 80|主信道','选择|缩窄|打孔|换链路',
  '低端为主信道，按连续对齐的 20/40/80/160/320 MHz 选宽。示例只允许跳过对齐的非主 80 MHz，另有可独立使用的 80 MHz 链路。省略切换代价。',
  (p,m)=>{
    const start=[4,12,0][p],n=[4,8,0][p],w=[n*20,p===2?0:240,80][m];
    const row=(s,fn)=>[s,lineCells(8,k=>fn(k)?'用':'×',k=>fn(k)?'green':'idle')];
    const usable=k=>m===2?k<4:m===0?k<n:p!==2&&(k<start||k>=start+4);
    const flow=i=>{
      const cells=base=>Array.from({length:8},(_,j)=>{
        const k=j+base,busy=k>=start&&k<start+(p===2?1:4);
        const active=m!==2&&usable(k);
        return i===0?[k+1,0]:i===1?[busy?'忙':'空',1,busy?'warn':'']: [active?'用':'×',2,active?'':'muted'];
      });
      return flowLanes('从低频到高频 · 每块 20 MHz',i,[
        ['1–8',cells(0)],['9–16',cells(8)],
        ...(m===2?[['备用',Array.from({length:4},()=>['用',2,'info'])]]:[]),
        ['本轮',[[w?w+' MHz · 再分给用户':'主信道忙，等待',3,w?'info':'warn']]]
      ],['第一格是主信道。','橙格被占用。','× 表示本轮不用。','图中带宽还要在用户之间分配。'][i]);
    };
    return guidedTour(flow,ticks([row(m===2?'备用':'低半',usable),...(m===2?[]:[row('高半',k=>usable(k+8))])])+journeyBars([['缩窄',[n*20]],['打孔',[p===2?0:240]],['换链',[80]]],m,'MHz',320),
      '每格 20 MHz，× 为本轮不使用。备用链路只画八格刻度中的前四格可用。',w?'本轮可用 '+w+' MHz。':'主信道忙，当前链路先等待。',
      ['bw320','分块','路由器','频带','16 × 20 MHz','先从低到高编号 1 到 16，第一格为主信道。'],
      ['bond','查占用','接收机','信道',p===2?'主信道忙':'第 '+(start+1)+' 至 '+(start+4)+' 格忙','缩窄时保留包含主信道且符合对齐要求的连续部分。'],
      [['bond','puncture','mlo'][m],'选方案','调度器','发送端',w+' MHz',['最多保留 '+n+' 个连续块。',p===2?'不能直接打掉主信道。':'本例移除整段 80 MHz，保留其余十二格。','另一条已建立的链路上有 80 MHz 可用。'][m]],
      [w?'mru':'cca','看用户','AP','手机',w?'再分资源':'等待机会',w?'每个用户还要看资源分配。支持 Multi-RU 时，一人也可能拿到多块。':'主信道忙，本例没有发出用户数据。']);
  },[0,1]);
journey('coverage','看得见网络，为什么发不出去？','下行公告、上行数据与回复','budget pathloss tsf retry',
  '路由器能把网名送到手机，手机却可能喊不回去。加一堵墙，再分别调两边的发射功率。',
  '路径损耗|85 dB|95 dB|105 dB','AP / 手机|20 / 10|20 / 18|25 / 10',
  '两端发射功率单位 dBm，双向使用相同损耗和 −80 dBm 教学接收门限，不计增益、噪声与速率差异。功率为虚构示例。',
  (p,m)=>{
    const loss=85+10*p,ap=m===2?25:20,phone=m===1?18:10,down=ap-loss,up=phone-loss,seen=down>=-80,go=seen&&up>=-80;
    const flow=i=>flowLanes('双向链路 · 门限 −80 dBm',i,[
      ['传播',[['AP',0],['损耗 '+loss+' dB',0,'info',2],['手机',0]]],
      ['信标 →',[[ap+' − '+loss+' = '+down+' dBm',1,seen?'':'warn']]],
      ['← 上行',[[phone+' − '+loss+' = '+up+' dBm',2,up>=-80?'':'warn']]],
      ['确认 →',[[go?'收到 ACK':seen?'AP 没听清，未回复':'未发现网络，未发起',3,go?'':'warn']]]
    ],seen?'信标和上行要分别过门限。':'反向只做预算，手机实际没有发出数据。');
    return guidedTour(flow,journeyTable(['方向','发射','损耗','收到'],[['AP → 手机',ap,loss,lit(down,seen)],['手机 → AP',phone,loss,lit(up,up>=-80)]]),
      '接收功率 = 发射功率 − 路径损耗。橙格低于 −80 dBm。',!seen?'信标低于门限。':go?'上行和回复都能到达。':'手机听见了 AP，AP 却听不清手机。',
      ['pathloss','过墙','两端','传播路径',loss+' dB','距离或遮挡增加，两边都会损失信号强度。'],
      ['tsf','收信标','路由器','手机',down+' dBm',seen?'达到接收条件，能看到网名。':'未听到公告，本次发现停止。',!seen],
      ['budget','看上行','手机','路由器',up+' dBm',!seen?'这里仅做反向预算，不假设已连接。':'用手机自己的功率减损耗，不能用 AP 的发射功率代替。',up< -80],
      ['retry','看确认','路由器','手机',!seen?'未发起':go?'可确认':'收不到 ACK',go?'假设两端已关联且能正常解码，AP 可以回复。':'本次没有完成双向交换。',!go]);
  },[1,0]);
journey('group','同一条消息怎么送给一群人？','副本、反馈与睡眠','multicast tim gcr retry',
  '四台设备要同一条消息。让一台漏听，或让它睡到下一个组播窗口，比较传输成本。',
  '策略|组播|转单播|重复一次|按反馈补','一台设备|正常|首轮漏收|暂时休眠',
  '每轮组发占 2 格，单播含确认占 1 格，反馈占 1 格。睡眠示例统一等 3 格才开始，组播等 DTIM，单播等个体取件。补发必成功。',
  (m,p)=>{
    const wait=p===2?3:0,miss=+(p===1),cost=[2,4+miss,4,3+miss*2],got=m?4:4-miss;
    const flow=i=>flowLanes('每列跟踪同一台设备',i,[
      ['设备',Array.from('甲乙丙丁',(s,j)=>[wait&&j===3?'丁醒来':s,0,wait&&j===3?'warn':'muted'])],
      ['首轮',Array.from({length:4},(_,j)=>[miss&&j===3?'漏收':m===1?'单收':'组收',1,miss&&j===3?'warn':''])],
      ['处理',[[['无逐台确认',miss?'补丁的副本':'逐台确认','全组再发',miss?'收到反馈，再组发':'反馈齐全'][m],2,'info']]],
      ['交付',Array.from({length:4},(_,j)=>[j<got?'收到':'缺失',3,j<got?'':'warn'])]
    ],'每台最多交付一份。'+(wait?'本例先等 3 格。':''));
    return guidedTour(flow,journeyBars(['组播','逐台','重复','反馈'].map((s,j)=>[s,[wait,cost[j]]]),m,'格',8)+ticks([['首轮',['收','收','收',miss?['漏','bad']:'收']],['最终',['收','收','收',got===4?'收':['缺','bad']]]]),
      '蓝色等接收机会，绿色发送与反馈。每列是一台设备。','送达 '+got+' / 4 台，共 '+(wait+cost[m])+' 格。',
      [wait?'tim':'multicast','等设备','AP','接收组',wait+' 格',wait?'先等睡眠设备恢复接收。':'全部设备均清醒。'],
      ['multicast','发消息','AP','四台设备',m===1?'分别发四份':'发一份组帧',m===1?'逐台发送，分别等确认。':'一份帧覆盖四个接收者。'],
      [m===0?'multicast':m===1?'retry':'gcr','查结果','接收组','AP',['无逐台确认','逐份确认','主动重复','收集反馈'][m],['发送方不掌握每台设备是否收到。','有未确认的副本可以单独补。','无论首轮结果，总再发一次。','收到缺失反馈才额外组发。'][m]],
      [m===1?'retry':'multicast','算交付','接收端','上层',got+' 台收到','每台只交付一份，重复收到的副本不增加交付量。']);
  },[0,1]);
journey('locate','Wi-Fi 如何测出手机位置？','从往返时间到多点定位','ftm ranging fading sensing',
  '换个站位，看三个距离圆在哪里相交。再让第三条路径多绕两米，观察位置偏到哪里。',
  '手机位置|左侧|中间|右侧','测量|一个 AP|三个 AP|第三路绕远',
  '三个 AP 的坐标是 (0,0)、(8,0)、(0,6) 米。往返时间已扣处理等待。以圆方程相减做线性估计，存在测量误差时不保证落在圆上。',
  (p,m)=>{
    const x=[2,4,6][p],y=[2,3,4][p],aps=[[0,0],[8,0],[0,6]],r=aps.map(([a,b],j)=>Math.hypot(x-a,y-b)+(j===2&&m===2?2:0));
    const X=(r[0]**2-r[1]**2+64)/16,Y=(r[0]**2-r[2]**2+36)/12;
    const distances=aps.slice(0,m?3:1).map(([a,b],j)=>['ABC'[j],concise(Math.hypot(x-a,y-b),1)+' m',concise(r[j],1)+' m']);
    const graph=journeyTable(['参考点','真实距离','测得距离'],distances,m===2?2:-1);
    const flow=i=>{
      const count=m?Math.min(3,i+1):1;
      const candidates=m&&i===1?plotDot(126+11*x,86+11*y,'#c46a16',5)+plotDot(126+11*x,86-11*y,'#c46a16',5):'';
      const circles=aps.slice(0,count).map(([a,b],j)=>{
        const cx=126+11*a,cy=86+11*b,c=['#176c5b','#5264a5','#ad7114'][j];
        return '<circle fill="none" stroke="'+c+'" stroke-width="2" cx="'+cx+'" cy="'+cy+'" r="'+11*r[j]+'"/>'+plotDot(cx,cy,c)+plotLabel(cx,cy-10,'ABC'[j]);
      }).join('');
      return lessonPlot('逐条加入距离圆',circles+candidates+(i===3?plotDot(126+11*x,86+11*y,'#182225',7)+(m?plotDot(126+11*X,86+11*Y,'#ff7128',4):''):''),252)+
        flowLanes('距离读数 · 米',i,[['测距',Array.from({length:3},(_,j)=>[j<count?'ABC'[j]+' '+concise(r[j],1):'—',j<count?j:-1,j<count?'':'muted'])],
          ['位置',[[i<3?(m&&i===1?'两个交点，等第三个圆':m&&i===2?'第三条读数已到':'一个圆，有多种可能'):m?'估计 ('+concise(X)+', '+concise(Y)+')':'一个圆，仍有多解',m?3:[1,2,3],'info']]]],m?['圆周上的位置都符合这条距离。','橙点都满足 A 和 B 的距离，还不能二选一。',m===2?'第三个圆偏大，两个候选都不完全符合。':'第三个圆帮助排除另一侧的候选。','用三条读数估计坐标。'][i]:['只知道到 A 的距离。','缺少 B 的第二条距离。','没有 C 的第三条距离。','无法唯一定位。'][i]);
    };
    return guidedTour(flow,graph,m?'最后一步的黑点是真实位置，橙点是估计。测得距离偏大，圆就会向外扩。':'黑点标出真实位置。只凭 A 的读数无法判断它在圆周的哪一处。',m?'估计位置 ('+concise(X)+', '+concise(Y)+')，误差 '+concise(Math.hypot(x-X,y-Y))+' m。':'只有一个距离，圆周上都是候选。',
      ['ftm','计时','手机','AP A',concise(2*r[0]/0.3)+' ns','传播速度按 0.3 米每纳秒。往返时间乘传播速度再除以二。'],
      ['ranging','再测','测量端','手机',m?'两条距离':'仍只有 A',m?'加入 B，两个圆交于两点。只知道这两条距离，两处都可能。':'没有第二个参考点，候选范围仍是整个圆周。'],
      ['fading','看路径',m?'AP C':'AP A','手机',m?'第三条 '+concise(r[2],1)+' m':'没有新读数',m===2?'第三路绕远 2 m，测得的圆偏大，三圆不再交于同一点。':m?'第三个圆通过其中一个交点，排除另一个候选。':'即使 A 的距离完全准确，单靠它也无法判断方向。'],
      ['ftm','求位置','距离圆','平面',m?'三圆定位':'仍有多解',m?'用未取整读数。横坐标为 (A²−B²+64)/16，纵坐标为 (A²−C²+36)/12。':'再增加两个不共线的参考点。']);
  },[1,1]);


journey('legacyair','设备多和慢设备，谁占用的时间更长？','慢速发送与兼容保护','legacy csma compat fairness',
  '让老设备先发一份数据，看看新设备等了多久。再让它保持安静，单独观察保护消息的开销。',
  '排在前面|不发数据|11 Mbps|1 Mbps|4 台快设备','新设备|直接发|先发保护消息',
  '同一信道，假定双方都能听见对方。每份载荷 1500 字节，只算载荷位数除以速率，保护另给 100 μs 预算。省略帧头、取整、退避和确认。保护是否启用取决于网络条件。',
  (a,b)=>{
    const old=[0,12000/11,12000,4*12000/54],guard=b*100,fast=12000/54;
    const us=x=>Math.round(x)+' μs';
    const flow=i=>flowLanes('先看谁在用信道',i,[
      [a===3?'前四台':'老设备',a===3?Array.from('甲乙丙丁',name=>[name,0,'info']):[[a?'发送中':'空闲',0,'info'],[a?'让出信道':'继续空闲',null,'muted',2]]],
      ['新设备',[[a?'等候':'可竞争',1,'muted'],[b?'先保护':'省略',2,b?'warn':'muted'],['54 Mbps',3]]]
    ],'先发设备共用 '+us(old[a])+'、保护 '+us(guard)+'、新设备 '+us(fast)+'。');
    return guidedTour(flow,journeyBars(['不发','11 Mbps','1 Mbps','4 台快机'].map((s,j)=>[s,[old[j],guard,fast]]),a,'μs'),
      '蓝色是前面设备发数据，绿色是保护开销，橙色是新设备发数据。每行都只让新设备发一份。',
      (a===3?'排在 4 台之后，每台以 54 Mbps 发一份。':'')+'新设备开始发数据前多等 '+us(old[a]+guard)+'，它自己发这份仍只用约 '+us(fast)+'。',
      [a===3?'csma':'legacy','占用',a===3?'四台设备':'老设备','信道',us(old[a]),a===3?'相同速率，每台各占约 222 μs。四台占用相加，后面一台就得等。':a?'同样的 12000 位，发得越慢，留给别人的时间越少。':'本轮没有慢速载荷。单看连接的设备数量，推不出占用时间。'],
      ['csma','侦听','新设备','信道',a?'听见忙，暂停倒数':'可以开始争用',a?'其他设备发送时，新设备需要等信道空下来，之后才能继续竞争。':'假设本轮新设备赢得发送机会。'],
      ['compat','保护','新设备','老设备',b?'多用 100 μs':'无额外提醒',b?'先用双方都懂的格式告诉邻居要等多久，减少误发的机会。':'本例不加保护，假定没有碰撞。旧设备仍可能靠侦听判断忙闲。'],
      ['fairness','交付','新设备','路由器',us(fast),'给每台设备一次机会，占用时间却可能相差很大。比较同一段时间谁发了多少，才能看出差别。']);
  },[1,1]);

journey('bands','手机如何选择 2.4、5、6 GHz？','共同频段与双向余量','dual band5 band6 budget pathloss overlap',
  '先划掉双方不能一起用的频段，再看路由器能不能听见手机的回复。',
  '共同支持|三个频段|2.4 和 5 GHz|仅 2.4 GHz','位置|同一房间|隔墙后',
  '假定当地允许使用、负载相同。数值是示例接收功率，两个方向都至少达到 −72 dBm 才入选，合格时优先选较高频段。门限和偏好仅用于本例，实际还会考虑干扰、带宽和历史表现。',
  (a,b)=>{
    const bands=['2.4','5','6'],down=b?[-60,-67,-70]:[-40,-46,-49],up=down.map(x=>x-4);
    const common=j=>j<3-a,ok=j=>common(j)&&Math.min(up[j],down[j])>=-72;
    const chosen=bands.findLastIndex((_,j)=>ok(j));
    const flow=i=>flowLanes('一行一个频段，从左往右筛选',i,bands.map((name,j)=>[name+' GHz',[
      [common(j)?'都支持':'不支持',0,common(j)?'info':'muted'],
      [common(j)?'听得到':'跳过',1,common(j)?'':'muted'],
      [!common(j)?'跳过':ok(j)?'回得去':'回不去',2,!common(j)?'muted':ok(j)?'':'warn'],
      [j===chosen?'选中':'—',3,j===chosen?'':'muted']
    ]]));
    return guidedTour(flow,journeyTable(['GHz','下行','上行','较弱一侧余量'],bands.map((s,j)=>[s,...(common(j)?[down[j],up[j],up[j]+72+' dB']:['—','—','跳过'])]),chosen),
      '下行是手机听路由器，上行是路由器听手机。接收功率用 dBm 表示，越接近零越强。余量为负表示达不到本例要求。',
      '本轮选 '+bands[chosen]+' GHz。'+(b&&!a?'6 GHz 的下行合格，回复却差 2 dB。':'只在双向都够用的候选中选择。'),
      ['dual','看支持','手机','路由器',3-a+' 个共同频段','手机与路由器都能用，才有机会连接。这里只选一条链路。'],
      ['pathloss','听公告','路由器','手机',b?'隔墙后变弱':'距离近','距离和墙体会改变信号损耗。这里给出一组读数，换个房间或天线，排序也可能改变。'],
      ['budget','看回复','手机','路由器','上行低 4 dB','本例手机发射功率较低。两个方向分别和门限比较，任何一边不够就划掉。'],
      [chosen===2?'band6':chosen===1?'band5':'dual','选频段','候选','手机',bands[chosen]+' GHz','只在剩余选项中应用偏好。频率本身不能决定实际网速。']);
  },[0,1]);

journey('quickjoin','从发现网络到快速接入，时间省在哪里？','找信道、等公告与认证','rnr psc fd upr tsf rsn fils',
  '把连接前的等待拆成三段。换一种广播，再换认证方式，看看哪段时间变短了。',
  '找到目标|逐个扫 PSC + FD|RNR + FD|RNR + UPR','接入|常规|快速成功|失败后回退',
  '沿用 6 GHz 发现示例，目标在信道 37，每 TU 为 1.024 ms。接入沿用 FILS 认证的 10 ms 一格示意，假设网络允许所选流程。忽略切频和取得地址，时间不代表实测或标准规定的时限。',
  (a,b)=>{
    const auth=mechanismLessons.fils.run(b,1).stats[2][1];
    const rows=['PSC + FD','RNR + FD','RNR + UPR'].map((s,j)=>{
      const d=discoverySchedule('fd',{mode:j===2?2:1});
      return [s,[j?0:200*1.024,(d.ready-d.arrival)*1.024,auth]];
    });
    const [scan,listen]=rows[a][1],ms=n=>concise(n,2)+' ms';
    const [baseScan,baseListen]=rows[0][1],baseline=mechanismLessons.fils.run(0,1).stats[2][1];
    const saved=baseScan+baseListen+baseline-(scan+listen+auth);
    const flow=i=>flowLanes('先找网络，再接入',i,[
      ['发现',[[a?'直达 37':'5 → 21 → 37',0,'info',2],[a===2?'UPR':'短提示',1],[a===2?'已齐':'等信标',2]]],
      ['接入',[['等信息齐全',null,'muted',2],[['常规','快速','先试再退'][b],3,'warn',2]]]
    ],'FILS Discovery 帮助发现目标，FILS Authentication 处理接入，两者可以分开选。');
    return guidedTour(flow,journeyBars(rows,a,'ms',330),
      '蓝色是逐个找信道，绿色是到达后等齐资料，橙色是认证、关联到允许传数据。切换接入方式，三行一起更新。',
      ms(scan)+' + '+ms(listen)+' + '+ms(auth)+' ≈ '+ms(scan+listen+auth)+
        (saved?'。比逐个扫 PSC、等信标再常规接入（'+ms(baseScan+baseListen+baseline)+'）'+(saved>0?'少等 ':'多等 ')+ms(Math.abs(saved))+'。':'。这是逐个扫 PSC、等信标再常规接入的基准。'),
      [a?'rnr':'psc','找信道','手机','信道 37',ms(scan),a?'已有邻居报告指路，省去前两个信道的停留。':'在两个优先扫描信道各停 100 TU，再来到目标信道。'],
      [a===2?'upr':'fd','认目标','路由器','手机','第 40 TU',a===2?'第 37 TU 到达，3 TU 后从完整响应中核对网名和地址。':'第 37 TU 到达，3 TU 后用短网名标识和地址筛选目标。'],
      [a===2?'rsn':'tsf','补资料','手机','接入条件',a===2?'不用再等':'再等 60 TU',a===2?'这份 UPR 已给齐所需的安全和能力信息。':'本例还缺接入条件，到第 100 TU 从完整信标补齐。'],
      [b?'fils':'rsn','接入','手机','路由器',ms(auth),['常规接入按五格等待算，找到网络后仍要完成身份和密钥确认。','双方支持，已有认证资料可用，部分确认并入关联交换，本例只用两格。','快速尝试耗掉一格，再按允许的策略走五格常规接入。'][b]]);
  },[1,0]);

journey('evolution','Wi-Fi 怎样从 1 Mbps 提高到 54 Mbps？','扩频、选码与多载波调制','dsss cck ofdm qam64 mcs legacy',
  '同一串比特，可以一位一位铺开，也可以几位合成一组，还可以在多个频率上一起发。',
  '发送方式|DSSS|CCK|OFDM','有效信息|216 位|432 位',
  '取早期 1 Mbps、802.11b 的 11 Mbps 和 802.11a 的 54 Mbps 示例。只算连续载荷，不计前导、服务位、尾位和填充。三个例子是不同发送方案，各自的符号时长也不同。',
  (a,b)=>{
    const n=216*(b+1),names=['DSSS','CCK','OFDM'],bits=[1,8,216],count=n/bits[a];
    const flow=i=>flowLanes('相同输入，每次能带多少？',i,[
      ['DSSS',[['1 位',0,'info'],['11 个码片',1],['1 μs',2,'muted']]],
      ['CCK',[['8 位',0,'info'],['8 个码片',1],['约 0.73 μs',2,'muted']]],
      ['OFDM',[['216 位',0,'info'],['48 路并行',1],['4 μs',2,'muted']]]
    ],'码片是码序列里的一小段。OFDM 一行按整个符号算。',a);
    return guidedTour(flow,journeyBars(names.map((s,j)=>[s,[n/[1,11,54][j]]]),a,'μs'),
      '三行都是 '+n+' 位有效信息。横条越短，传完同一份数据用的时间越少。',
      names[a]+' 每个符号带 '+bits[a]+' 位有效信息，共需 '+count+' 个符号，约 '+concise(n/[1,11,54][a],2)+' μs。',
      [['dsss','cck','mcs'][a],'分组','输入','发送端',n+' ÷ '+bits[a]+' = '+count,['每个符号只带一位，用相位相对前一个符号的变化来区分。','每八位选一次码序列，取 11 Mbps 模式。','每个符号有 48 × 6 个编码位，编码率 3/4，留给信息的有 216 位。'][a]],
      [['dsss','cck','qam64'][a],'表示','发送端','信号',['11 个码片','8 个码片','48 个点'][a],['把这一位用约好的 11 个码片展开，接收端对照整串识别。','从多种排列里挑选一组，用八个码片传出这次的选择。','64-QAM 每个点表示六个编码位，48 条数据子载波各放一个点。'][a]],
      [['dsss','cck','ofdm'][a],'计时','信号','接收端',[1,11,54][a]+' Mbps',a===2?'48 条载波一起发，含保护间隔每轮 4 μs。216 除以 4 得 54。':'每微秒 11 个码片。'+(a?'每八个码片带八位，所以每微秒带 11 位。':'每 11 个码片只带一位，所以每微秒带一位。')]);
  },[2,0]);

journey('denseqam','为什么 4096-QAM 更怕信号偏差？','星座间距与判决边界','qam4096 qam256 qam1024 evm mcs',
  '让三个星座里的点向右偏同样远。哪一档先把它认成旁边的点？',
  '观察档位|256-QAM|1024-QAM|4096-QAM','向右偏移|1%|2.5%|5%',
  '方形等概率星座，平均功率归一为 1。取内侧点沿横轴向右移动，半个点距为 √[3 / (2 × (M − 1))]，M 为星座点数。单点误差不能代表整帧 RMS EVM、SNR 门限或误包率。',
  (a,b)=>{
    const shift=[1,2.5,5][b],orders=[256,1024,4096];
    const margins=orders.map(m=>100*Math.sqrt(3/(2*(m-1)))),cross=j=>shift>margins[j];
    const flow=i=>flowLanes('平均功率相同，放进更多点',i,orders.map((m,j)=>[m+' 点',[
      [Math.log2(m)+' 位',0,'info'],['偏 '+shift+'%',1,'muted'],[cross(j)?'越界':'未越界',2,cross(j)?'warn':'']
    ]]),'',a);
    const graph='<div class="decision-axis">'+orders.map((m,j)=>
      '<div aria-current="'+(j===a)+'"><b>'+m+'</b><span><i style="width:'+margins[j]*12+'%"></i><em style="left:'+shift*12+'%"></em></span><b>'+concise(margins[j],2)+'%</b></div>').join('')+'</div>';
    return guidedTour(flow,graph,
      '每条线从理想点向右量。绿色止于第一个判决边界，右侧标出边界距离。黑点是实收位置，所有距离都以信号均方根幅度为单位。',
      orders[a]+'-QAM 每点 '+Math.log2(orders[a])+' 位，偏 '+shift+'% '+(cross(a)?'已越界，判成别的点。':'仍在原来的判决区。'),
      ['qam'+orders[a],'排点','编码位','星座',Math.sqrt(orders[a])+' 行 × '+Math.sqrt(orders[a])+' 列','同样的平均功率，每个点能表示的位数越多，相邻点通常就挤得越近。'],
      ['evm','加偏差','理想点','实收点','右移 '+shift+'%','在三档里都施加同一个误差向量。实际噪声会让不同点向不同方向偏，信噪比降低时偏差往往更大。'],
      ['mcs','判决','接收端','解调器','边界 '+concise(margins[a],2)+'%',cross(a)?'另一个点更近，解调可能读错位。后面的纠错还有机会补救。':'原来的点仍然最近。这次读对，不保证整帧都能读对。',cross(a)]);
  },[2,1]);

journey('nearby','两台设备没有路由器也能通信吗？','发现设备与发现服务','direct aware',
  '一条路先找附近设备、组一个小网络，另一条路先找需要的服务、再建立数据通道。',
  '选择路线|Wi-Fi Direct|Wi-Fi Aware','对端|接受|没找到|拒绝连接',
  '假设双方都支持选定的机制。Direct 取协商新组的例子，Aware 取服务匹配后请求数据路径的例子。两条路线可各自使用，不要求互相衔接。省略配对细节和应用层传输。',
  (a,b)=>{
    const found=b!==1,ok=b===0,id=a?'aware':'direct',names=['Direct','Aware'];
    const flow=i=>flowLanes('两条独立路线，横向看每一条',i,names.map((s,j)=>[s,[
      [j?'找服务':'找设备',0,'info'],[!found?'没找到':j?'服务匹配':'发现对方',1,found?'':'warn'],
      [ok?j?'建通道':'组网':found?'被拒绝':'未开始',2,ok?'':found?'warn':'muted']
    ]]),'',a);
    return guidedTour(flow,journeyTable(['方式','寻找目标','数据连接'],[
      ['Direct','对端设备',ok?'组主和成员':found?'未成组':'未请求'],
      ['Aware','指定服务',ok?'数据路径已建':found?'路径被拒':'未请求']
    ],a),'发现阶段只确认附近有目标。双方还要同意并完成连接，应用才有路可走。',
    names[a]+' · '+(ok?'已可在本地交换数据，互联网连接另算。':found?'发现成功，连接未建立。':'本轮没找到目标，不发起连接。'),
    [id,'寻找','手机甲','附近',a?'订阅打印服务':'搜索可用设备',a?'甲关心谁提供打印服务。附近设备可以发布自己提供的服务。':'甲先搜索可通过 Wi-Fi Direct 连接的对等设备。'],
    [id,'匹配','手机乙','手机甲',!found?'无匹配':a?'服务相符':'找到乙',!found?'在这轮发现中没有合适的目标，不能据此判断对方一定不在附近。':a?'甲拿到匹配的对端信息，此时还没有建立数据路径。':'甲选中了乙，双方还没有加入同一组。',!found],
    [id,'连接','手机甲','手机乙',!found?'跳过':!ok?'对端拒绝':a?'数据路径建立':'建立直连组',!found?'要先看到合适的对象，才有下一步。':!ok?'发现和同意连接是两件事。本轮被拒，没有可用的数据连接。':a?'双方同意并建立 Aware 数据路径，应用可以在这条路径上通信。':'双方协商出一台组主，另一台作为成员加入，数据在组内传递。',b===2]);
  });

// No per-step copies of the PHY or queue models. These views project the
// same numbers onto the whole exchange.
function connectSequence(list,index){
  const dpp=list[0].topic==='dpp',sta=dpp?'新设备':'手机';
  const sae=list.some(s=>s.event==='SAE');
  const rows=list.map((s,j)=>{
    const reply=(right,left)=>[[right+' →',j],['← '+left,j,s.fail?'warn':'info']];
    const cells={
      扫码:[['配置端读取设备码',j]],核验:[['← 认证请求',j],['认证响应 →',j],['← 确认',j]],配网:reply('申请','网络配置'),
      发现:[['← Beacon',j]],比条件:[['本地核对 RSN',j]],
      认证:sae?[[s.fail?'Commit ⇄ Confirm 失败':'Commit ⇄ Confirm 通过',j,s.fail?'warn':'']]:reply('认证请求','成功'),
      关联:reply('关联请求','分配 AID'),
      握手:s.fail?[['← M1',j],['M2 未通过',j,'warn']]:[['← M1',j],['M2 →',j],['← M3',j],['M4 →',j]],
      放行:[['加密数据 →',j]]
    };
    return [s.title,cells[s.title]];
  });
  return progressLanes(sta+'　⇄　'+(dpp&&index<3?'配置端':'路由器'),index,rows,
    list[index].fail?'本轮停在这里，不能传业务数据。':'箭头按发送方向读。横向按先后顺序排列。');
}
function uploadRound(issue,load,other=1,capacity=1){
  const bytes=(load+1)*600,b=[75,300,600,600][other],c=[75,300,150,300][other],size=[150,300,600][capacity];
  const sent=[Math.min(bytes,2*size),Math.min(b,size),Math.min(c,size)];
  const [grant,second,third]=sent,ok=issue?0:second,total=bytes+b+c,delivered=grant+ok+third;
  const serial=sent.reduce((s,n)=>s+n,0)/(size*4)*100;
  const parallel=Math.max(grant/2,second,third)/size*100;
  const padding=parallel-serial;
  const timing=journeyBars([['轮流',[90,serial]],['并行',[60,serial,padding]]],padding>30?0:1,'μs');
  const table=journeyTable(['手机','待发 B','上限 B','已交 B','剩余 B'],[
    ['甲',bytes,size*2,lit(grant,true),bytes-grant],['乙',b,size,lit(issue===1?'未发':issue?'损坏':ok,!issue),b-ok],['丙',c,size,lit(third,true),c-third]],1);
  const flow=i=>progressLanes('三台手机共用四格频谱',i,[
    ['路由器',[['争用',0],['询问 ↓',1]]],
    ['待发 B',[['甲 '+bytes,2,'',2],['乙 '+b,2],['丙 '+c,2]]],
    ['分配',[['甲 · 两格',3,'',2],['乙',3,'info'],['丙',3]]],
    ['通知 ↓',[['收到',4,'',2],[issue===1?'漏听':'收到',4,issue===1?'warn':''],['收到',4]]],
    [i<5?'发射':'发 dBm',[['甲 5',5,'',2],[issue===1?'未调':'乙 15',5,issue===1?'muted':''],['丙 18',5]]],
    ['上行 B',[['甲 '+grant,6,'',2],[['乙 '+second,'空闲','损坏'][issue],6,['info','vacant','warn'][issue]],['丙 '+third,6]]],
    ['确认 ↓',[['甲 ✓',7,'',2],[issue?'乙 ×':'乙 ✓',7,issue?'warn':''],['丙 ✓',7]]],
    ['剩余 B',[['甲 '+(bytes-grant),7,'info',2],['乙 '+(b-ok),7,'info'],['丙 '+(c-third),7,'info']]]
  ],i<6?'灰色虚线表示尚未发生。':['三台同时发，各用自己的频块。','乙没听到通知，留给它的那格一直空着。','乙占用了频块，但数据未通过校验。'][issue]);
  // The first grant reserves the same airtime even if a station misses it.
  // Later rounds reuse the fixed allocation and only serve remaining queues.
  function finishUpload(firstB){
    const left=[bytes-grant,b-firstB,c-third],limits=[2*size,size,size];
    const rounds=[{duration:60+parallel,bytes:grant+firstB+third,left:[...left]}];
    while(left.some(Boolean)){
      const next=left.map((v,j)=>Math.min(v,limits[j]));
      const duration=60+100*Math.max(...next.map((v,j)=>v/limits[j]));
      rounds.push({duration,bytes:next.reduce((s,n)=>s+n,0)});
      next.forEach((v,j)=>left[j]-=v);
      rounds.at(-1).left=[...left];
    }
    const done=[0,0,0];
    let time=0;
    for(const r of rounds){
      time+=r.duration;
      r.waste=Math.round((r.duration-60)*4*size/100)-r.bytes;
      r.left.forEach((n,k)=>{if(!n&&!done[k])done[k]=time});
    }
    return {rounds,done,time,rate:8*total/time};
  }
  const completion=finishUpload(ok),{rounds,time}=completion;
  const extra=issue?time-finishUpload(second).time:0;
  const fullTime=90+100*total/(4*size);
  const serialAll={time:fullTime,rate:8*total/fullTime,done:[30+25*bytes/size,60+25*(bytes+b)/size,fullTime]};
  const us=x=>concise(x,2)+' μs';
  const finish='<h3>同样多的数据，谁先发完？</h3>'+
    journeyBars([['轮流',[90,fullTime-90]],['并行',[60*rounds.length,fullTime-90,Math.max(0,time-60*rounds.length-(fullTime-90))]]],time<fullTime?1:0,'μs')+
    '<small>蓝色是每次争用或调度，绿色是可交付的数据，橙色是未用来交付的容量。'+
    (rounds.length>1?'并行要调度 '+rounds.length+' 轮。每轮另花 60 μs，空出的频块也不会让给别人。':padding>30?'最慢的手机决定结束时间。对齐花掉的时间，比省下的争用时间还多。':'本例并行把多台的争用合在了一起。')+'</small>'+
    journeyTable(['全部','轮流','并行'],[
      ...Array.from('甲乙丙',(name,k)=>[name+' 完成',us(serialAll.done[k]),us(completion.done[k])]),
      ['有效速率',concise(serialAll.rate,2)+' Mbps',concise(completion.rate,2)+' Mbps']
    ])+'<details class="round-breakdown"><summary>逐轮看交付、空耗与剩余队列</summary>'+journeyTable(['轮次','交付 B','空耗 B¹','用时'],rounds.map((r,j)=>[j+1,r.bytes,r.waste,us(r.duration)]))+
    (rounds.length>1?'<h3>每轮结束还剩多少？</h3>'+journeyTable(['轮次','甲 B','乙 B','丙 B'],rounds.map((r,j)=>[j+1,...r.left])):'')+
    '<small>¹ 空耗按等效字节计算，包含填充、空置和未成功交付的容量。首轮对齐占 '+concise(padding,2)+' μs 等效时间。有效吞吐量 = '+total+' B × 8 ÷ '+concise(time,2)+' μs</small></details>';
  return {bytes,b,c,size,grant,second,third,ok,delivered,total,flow,completion,serialAll,
    figure:'<h3>首轮交付情况</h3>'+table+'<h3>首轮计划用时</h3>'+timing+
      '<small>同样的计划载荷。蓝色是调度或竞争，绿色是计划载荷，橙色是对齐开销。</small>',finish,
    caption:issue?(extra>0?'乙首轮没交付，后面还要补。把乙改为正常，全部发完能少用 '+concise(extra,2)+' μs。':
      '乙首轮没交付，但后续轮次有足够的空位，能一起补上。和乙正常时一样久。'):
      rounds.length===1?'首轮就全部发完。试试让乙漏听通知，看要不要再开一轮。':'首轮三台都发成功了。剩下的数据还得按原先的分配继续发。',
    result:'首轮交付 '+delivered+' B，剩 '+(total-delivered)+' B。按计划并行比轮流'+(Math.abs(30-padding)<1e-6?'耗时相同。':(padding>30?'多用 ':'少用 ')+concise(Math.abs(30-padding))+' μs。')+
      '轮流发完用 '+us(fullTime)+'。并行发完 '+total+' B 共 '+rounds.length+' 轮，耗时 '+concise(time,2)+' μs，有效吞吐量 '+concise(completion.rate,2)+' Mbps。'};
}
