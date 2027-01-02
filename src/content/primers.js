// Each switch changes one condition in a bounded example. Keep the legend,
// result and explanation together so the first view can stand on its own.
// Same network and receiver in both views. Only the AP's announcement changes.
function discoveryPrimer(id) {
  const intro=id==='fd'
    ?'路由器先发一条短提示。手机发现网名可能匹配，就等下一份网络公告（信标）来确认连接要求。'
    :'手机还没问，路由器就主动广播一份完整的探测响应。信息齐了，手机就能开始认证。';
  return primer(intro,'听到这条消息，还要等信标吗？',['FILS Discovery','UPR'],upr=>{
    const path=upr?[
      ['主动广播','路由器主动发出完整的探测响应。'],
      ['认出目标','手机核对完整网名 Studio 和接入点地址。'],
      ['直接读取','这份响应里就有安全要求、能力和信道设置。','ready']
    ]:[
      ['发短提示','路由器广播一条精简的发现消息。'],
      ['筛选目标','手机核对网名的短标识和接入点地址。'],
      ['等信标','短标识吻合，还缺安全信息。','wait'],
      ['读取信标','确认网名、安全要求、能力和信道设置。']
    ];
    path.push(['认证 → 关联','条件匹配，先认证，再申请加入网络。']);
    const diagram=numberedPath(path);
    return scene('手机要连 Studio','6 GHz · 约每 20 毫秒一次',diagram,
      upr?'本例不用等信标':'本例还要等信标',
      upr?'手机从响应里就能看全接入条件。路由器仍会定期发信标。':'这里每 102.4 毫秒发一次信标。短提示让手机提前发现网络。');
  },'手机在什么情况下还要等？','看信息是否齐全。收到短提示后，手机若有可用的缓存，或先收到合适的探测响应，就不必等下一次信标。若 UPR 缺少必要信息，手机也要继续收集。',id==='fd'?0:1);
}

// Compare all three schedules on one clock. Only the arrival changes.
function wakePrimer() {
  const arrivals=[2,3,4];
  const slots=Array.from({length:8},(_,i)=>i+1);
  const names=['每格都醒','每两格醒','每四格醒'];
  return primer('手机和路由器提前约好什么时候醒来。手机睡着时，路由器先把消息存起来，等手机醒了再送。',
    '同一条消息，手机第几格能收到？',arrivals.map(n=>'第 '+n+' 格到'),i=>{
      const arrival=arrivals[i];
      const schedules=names.map((_,j)=>wakeSchedule(j,arrival-1));
      const rows=schedules.map(({period,wait,wake},j)=>{
        const cells=slots.map(n=>{
          if(n===wake)return '<td class="green">收</td>';
          if(n>=arrival&&n<wake)return '<td class="waiting">等</td>';
          return (n-1)%period?'<td class="idle">睡</td>':'<td class="awake">醒</td>';
        });
        return `<tr><th scope="row">${names[j]}<small>${wait?'等 '+wait+' 格':'马上收'}</small></th>${cells.join('')}</tr>`;
      });
      const chart=`<table class="wake-compare" aria-label="第 ${arrival} 格到达路由器，三种唤醒计划的等待与收取时间">
        <thead><tr><th scope="col">时间格</th>${slots.map(n=>`<th scope="col" ${n===arrival?'class="arrival" aria-label="第 '+n+' 格，消息到达"':''}>${n}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody></table>
        <div class="wake-key"><span><b class="waiting">等</b>睡着，消息在等</span><span><b class="green">收</b>醒着，收到消息</span></div>`;
      const [,two,four]=schedules;
      const extra=four.wait-two.wait;
      return scene('第 '+arrival+' 格，消息到达路由器','从第 1 格起，每次醒 1 格',chart,
        extra?'每四格醒，多等 '+extra+' 格':'两种计划都在第 '+four.wake+' 格收',
        extra?`每两格醒，${two.wait?'第 '+two.wake+' 格就能收':'第 '+arrival+' 格正好醒着，马上收'}。每四格醒，要等到第 ${four.wake} 格。8 格里，手机多睡了 2 格。`:
          `每两格醒和每四格醒的手机都在第 ${four.wake} 格醒来。这次多睡了 2 格，消息也只等 ${four.wait} 格。`);
    },'发出请求就能照这个时间睡吗？','要先收到接受应答。若路由器拒绝，手机要重新协商或用其他省电方式。即使约定成功，错过窗口或信道繁忙也可能推迟收取。',0);
}

function voiceTimeline(names,schedules) {
  const labels={download:'下载',interference:'干扰',voice:'语音',idle:'–'};
  const axis=schedules[0].slots.map((_,i)=>`<th scope="col">${i}–${i+1}</th>`);
  const rows=schedules.map(({slots,wait,elapsed,onTime},i)=>{
    const cells=slots.map(slot=>`<td class="${slot}">${labels[slot]}</td>`);
    return `<tr><th scope="row">${names[i]}<small>${wait?'等 '+wait+' ms':'不用等'}</small></th>${cells.join('')}
      <td class="voice-total ${onTime?'on-time':'late'}">${elapsed} ms<small>${onTime?'按时':'迟到'}</small></td></tr>`;
  });
  return `<table class="wake-compare voice-compare" aria-label="同一条下行语音，1 毫秒到达，3 毫秒截止。时间单位为毫秒，第三行是有预约时遇到干扰。">
    <thead><tr><th scope="col">时间段</th>${axis.join('')}<th scope="col">用时</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    <div class="voice-key"><span>虚线是截止时间</span><span>用时 = 等待 + 发送 1 毫秒</span></div>`;
}

const primers={
  ...Object.fromEntries(Object.entries(extraLessons).map(([id,p])=>[id,visualPrimer(id,p)])),
  psc:primer('手机找 6 GHz 网络时，可以先听一小批约好的信道，叫优先扫描信道（PSC）。要是路由器在清单外发信标，手机只照清单找就会漏掉它。',
    '只听优先信道，能找到路由器吗？',['主信道 5','主信道 9','9 号有提示'],i=>{
      const stop=['–','idle'],found=['找到','green'],listen=['先听','blue'];
      const channels=[5,9,21,37].map(n=>n+' 号<small>'+(pscChannels.includes(n)?'优先':'非优先')+'</small>');
      const chart=scenarioTable(i,'按信道编号排列，找到目标后不再往下听',['目标',...channels],[
        ['5 号',[found,stop,stop,stop]],
        ['9 号',[listen,['跳过','orange'],['再听','blue'],['继续听','blue']]],
        ['9 号',[listen,found,stop,stop],'有提示']
      ]);
      return scene('6 GHz · 只列出部分信道','从左往右看，找到就停',chart,
        ['第 1 次就找到','这轮找不到','按提示找到'][i],
        ['手机先听 5 号，收到信标，核对网名和地址后就找到了目标。',
         '优先清单从 5 号直接跳到 21 号。路由器在 9 号发信标，手机却没去听。',
         '听完 5 号，手机从 5 GHz 信标的邻居报告（RNR）得知目标在 9 号，转过去就找到了。'][i]);
    },'听了一会儿没收到，能确定没有网络吗？','不能。手机可能刚好错过公告，也可能没有调到主信道。这里假定听对信道、听到信标时就能认出目标。',0),
  rnr:primer('手机听到 5 GHz 路由器的公告时，可以从邻居报告（RNR）里读出 6 GHz 网络在哪条信道，直接过去听。',
    '同一个网络，有提示能少听几次？',['没有提示','有邻居提示'],i=>{
      const searches=[neighborSearch(false),neighborSearch(true)];
      const [full,direct]=searches,saved=(full.ms-direct.ms).toFixed(1);
      const rows=searches.map(({path,ms},j)=>{
        const cells=path.map((ch,k)=>k===path.length-1?[ch+' 号 ✓','green']:[ch+' 号','blue']);
        if(j)cells.push(['省 '+saved+' ms','idle',full.count-direct.count]);
        return [j?'有提示':'没提示',cells,ms+' ms'];
      });
      const chart=scenarioTable(i,'从收到同一份 5 GHz 信标开始，勾表示听到目标信标',
        ['监听顺序',...full.path.map((_,j)=>'第 '+(j+1)+' 次')],rows);
      const {count,ms}=searches[i];
      return scene('目标在 6 GHz 的 37 号','每格听 '+direct.ms+' 毫秒',chart,
        '听 '+count+' 个信道 · '+ms+' 毫秒',
        i?'5 GHz 信标里有邻居提示，手机跳过 5 号和 21 号，直接听 37 号，省下 '+saved+' 毫秒。':
          '收到 5 GHz 信标时还不知道目标在哪。手机按优先清单从小到大听，直到在 37 号听到目标信标。');
    },'邻居报告能保证连上吗？','报告只提供位置线索。手机还要核对目标的网名、地址和接入要求，匹配后才开始认证和关联。找不到时还得重新扫描。'),
  fd:discoveryPrimer('fd'),
  upr:discoveryPrimer('upr'),
  ftm:primer('手机可以用无线信号来回跑一趟的时间估算距离。先扣掉对方准备回复的时间，再把来回路程除以二。',
    '信号多跑一会儿，相距多远？',['往返 20 纳秒','往返 40 纳秒'],i=>{
      const time=20*(i+1),meters=time*0.30/2;
      return scene('已扣除回复等待','按直线传播估算',
        strip([['去程',[[time/2+' ns','orange',i+1],...(!i?[['','idle']]:[])]],['回程',[[time/2+' ns','green',i+1],...(!i?[['','idle']]:[])]]]),
        '约 '+meters+' 米','一纳秒约走 0.3 米。来回共走 '+meters*2+' 米，手机到路由器的单程距离约为 '+meters+' 米。');
    },'为什么隔墙测量会偏远？','信号可能经过反射才到达。实际走过的路比直线更长，按直线换算就可能高估距离。一次测距也无法确定方向。'),
  band6:primer('支持 6 GHz 的设备可以多用一段频谱。有了更多可用频率，附近几个网络更有机会各用一条宽信道。',
    '两家都要用宽信道，放得下吗？',['只剩一条','新增一条'],extra=>scene('两家各要一条 80 MHz 信道','可用信道示意',
      strip([['5 GHz',[extra?'甲家':['甲家和乙家共用','orange']]],['6 GHz',[extra?['乙家','blue']:['不可用','idle']]]]),
      extra?'各用一条':'两家共用',extra?'乙家搬到可用的 6 GHz 信道。甲乙分开后，可以减少相互等待。':'本例只剩一条合适的信道，两家要分享发送时间。'),
    '所有地方都有这么多信道吗？','示例只画两条候选信道。当地允许的频率范围、双方支持的频段和周围网络都会限制选择。'),
  bw320:widthPrimer(160,320,'6 GHz','Wi-Fi 7 可以把更多相邻频率合在一起用。要开到 320 MHz，路由器和终端都得支持，还得有足够的可用频谱。'),
  dfs:primer('有些 5 GHz 信道也供雷达使用。路由器要先静静听一段时间，开始工作后还得继续听。发现雷达就要让开。',
    '雷达什么时候出现，会影响谁？',['没有雷达','启用前发现','工作中发现'],i=>{
      const clear=['通过','awake'],online=['已连接','blue'],radar=['有雷达','orange'];
      const chart=scenarioTable(i,'从启用前检查到工作中监测，比较 52 号信道的使用情况',
        ['雷达出现','先检查','手机','再监测','下一步'],[
          ['未发现',[clear,online,['无雷达','awake'],['留在 52','green']]],
          ['启用前',[radar,['未接入','idle'],['–','idle'],['另选','waiting']]],
          ['工作中',[clear,online,radar,['换到 44','waiting']]]
        ]);
      return scene('准备使用 52 号信道','按先后顺序看，格子不代表时长',chart,
        ['继续在 52 号工作','原信道未启用','已连接的手机要换台'][i],
        ['检查时路由器只听，不发信标。通过后才能开始服务，连上手机后仍要监测雷达。',
         '路由器在检查时就发现雷达，得另选信道。还没有手机连上 52 号，无需通知它们换台。',
         '手机已经连上，路由器才发现雷达。本例中它先发切换公告，再换到可用的 44 号。'][i]);
    },'主信道不用避让，整段频率就都能用吗？','还要检查宽信道覆盖的各个子信道。检查时间和发现雷达后的禁用期由当地规则决定。',2),
  csa:primer('路由器换信道前，可以发切换公告（CSA），告诉手机去哪里、何时换。手机记住了安排，即使漏听最后一次提醒，也有机会跟上。',
    '从 36 号换到 44 号，手机跟得上吗？',['都收到','只收信标','全部漏收','不支持目标'],i=>{
      const heard=['收到','awake'],miss=['漏收','waiting'],move=['去 44','blue'];
      const ok=['跟上','green'],lost=['重找','orange'];
      const chart=scenarioTable(i,'从 36 号切换到 44 号，手机收到的两次通知和换台结果',
        ['手机','信标<small>倒数 2</small>','单播<small>倒数 1</small>','换台时','结果'],[
          ['都收到',[heard,heard,move,ok]],
          ['只收信标',[heard,miss,move,ok]],
          ['全部漏收',[miss,miss,['留在 36','idle'],lost]],
          ['不支持 44',[heard,heard,['去不了','waiting'],lost]]
        ]);
      return scene('路由器从 36 号换到 44 号','两次通知，约的是同一时刻',chart,
        ['一起换到 44 号','一起换到 44 号','暂时失联','知道目标也跟不上'][i],
        ['手机从信标和单独发来的提醒里都读到换台安排。换到 44 号后，再听信标确认还是同一个接入点。',
         '第一份信标已给出目标和倒计时。即使漏收最后一次提醒，手机仍能按预定时间去 44 号确认。',
         '手机不知道去哪、何时换，还在 36 号等。等不到原来的信标，就得重新找网络。',
         '两次公告都收到了，但手机不能用 44 号，只好在它支持的信道上重新找网络。'][i]);
    },'可以从通知看出换信道的原因吗？','公告告诉手机换台的安排。避让雷达和减轻干扰都可能促成切换，需要结合路由器的检测记录判断。',1),
  acs:primer('路由器可以先听听哪些信道更忙，再挑一条较空的使用。周围环境变了，选出来的信道也可能变。',
    '邻居开始下载，哪条信道更空？',['下载前','下载时'],busy=>{
      const loads=[busy?85:15,35,60],best=loads.indexOf(Math.min(...loads)),names=[1,6,11];
      return scene('2.4 GHz · 三条候选信道','示例忙碌时间占比',
        gauges(loads.map((v,i)=>[names[i]+' 号',v,'%',i===best?'green':'gray']),100),
        '选 '+names[best]+' 号',busy?'1 号现在大部分时间都有人用。重新选频时，6 号的忙碌占比最低。':'1 号只有 15% 的时间被占用，按本例的规则，它最合适。');
    },'路由器一定选最空的信道吗？','自动选频的规则由实现决定。这里仅比较忙碌比例，实际还可能考虑噪声、相邻信道和雷达避让。何时重新选择也由设备决定。'),
  band5:primer('5 GHz 和 2.4 GHz 使用不同的频率。周围的 2.4 GHz 网络很挤时，换到 5 GHz 有机会避开它们。',
    '邻居一直在发，我还要等吗？',['同一条信道','改用 5 GHz'],other=>scene('邻居占用 2.4 GHz','假设 5 GHz 空闲',
      strip([['邻居',['2.4 GHz 发送',['','idle']]],['我家',other?[['','idle'],['5 GHz 发送','blue']]:[['2.4 GHz 等待','orange'],['','idle']]]]),
      other?'频率分开':'等待空闲',other?'两家使用不同频段，可以同时发送。这里假设双方都支持 5 GHz。':'两家在同一信道上且能听见彼此。我家听到邻居在发，就先等一等。'),
    '5 GHz 一定比 2.4 GHz 快吗？','还要看信号质量、信道宽度和其他网络占用。这个例子只说明换频段可以绕开一部分干扰。'),
  dual:primer('双频设备能用两种频段。普通单链路连接会选其中一个来传数据，即使两个频段都能收到信号。',
    '手机连上了哪个频段？',['选 2.4 GHz','选 5 GHz'],i=>scene('同一台双频路由器','普通单链路连接',
      strip(['2.4 GHz','5 GHz'].map((name,j)=>[name,[i===j?['正在传数据','green']:['可选，未连接','idle']]])),
      '只用一条链路','手机正在用 '+(i?'5':'2.4')+' GHz。另一频段可以供其他设备使用，这次连接不会把两边的速率相加。'),
    '和多链路操作（MLO）有什么区别？','双频说明设备有哪些频段可选。MLO 允许在一次连接中建立多条链路，能否同时收发还要看双方能力。'),
  bond:widthPrimer(20,40,'5 GHz','把两条相邻的 20 MHz 信道合起来用，一次就能占用更宽的一段频率，给同一台设备并行传更多数据。'),
  wide:widthPrimer(80,160,'5 GHz','信道越宽，可以同时用来传数据的频率就越多。Wi-Fi 5 可以用 80 MHz，部分设备还能用到 160 MHz。'),
  bss:primer('Wi-Fi 列表里的网名叫 SSID。即使两处都叫“小屋”，手机仍能靠各自的标识（BSSID）分清信号来自哪里。',
    '看到一个名字，就只有一个接入点吗？',['不同名','同一 ESS','一机两网','隐藏网名'],same=>{
      if(same===2)return scene('一台 AP · 两个 BSS','同一台硬件可以开两个入口',
        strip([['硬件',['客厅 AP']],['入口',['小屋 · 01','访客 · 02']],['手机',['小屋','访客']]]),
        '1 台 AP，2 个 BSSID','一个给家人，一个给访客，各用独立标识。两个网名也可能来自同一台设备。');
      if(same===3)return scene('信标没有带出网名','手机事先保存了目标名称',
        strip([['信标',['BSSID …01',['网名为空','idle']]],['手机',['定向询问「小屋」']],['AP',['回应并带上网名']]]),
        '没报名字，仍可发现信号','隐藏网名只是少了一条线索。知道名称的手机仍可能找到它，也仍需完成接入验证。');
      const sources=[['客厅','小屋','BSSID …01'],['走廊',same?'小屋':'书房','BSSID …02']];
      const entries=same?[['小屋','2 个来源 · 01 和 02','match']]:
        [['小屋','来源 01','match'],['书房','来源 02','other']];
      return scene('上方是两个接入点','下方是手机按网名合并的列表',hotspotPair(sources,entries),
        entries.length+' 个名字，2 个来源',same?'这里两台 AP 同属一个 ESS。两条线汇到“小屋”。手机仍能分清 01 和 02，这次只选其中一个接入。':
          '“小屋”和“书房”各列一项。即使把走廊也改叫“小屋”，两个接入点仍然用原来的标识。');
    },'一个接入点只能提供一个网名吗？','一台设备可以提供多个基本服务集（BSS），各有自己的 BSSID。只数列表上的名字，推不出有几台设备。仅凭同名也不能确定两个 BSS 属于同一个 ESS。'),
  mbssid:primer('同一个信道上有多个网络时，可以让其中一个把其他网络的信息也带上。这样就能少发几次重复的公告。',
    '三个网络要发几次信标？',['各发各的','合在一起'],shared=>scene('同一信道 · 一个公告周期','每行一份信标',
      strip(shared?[['信标 1',['办公',['访客','blue'],['会议','orange']]]]:['办公','访客','会议'].map((s,i)=>['信标 '+(i+1),[[s,['green','blue','orange'][i]]]])),
      shared?'只发 1 次':'分别发 3 次',shared?'办公网络在信标里附带另外两份配置。访客和会议网络仍有各自的标识和接入条件。':'三个网络分别介绍自己，每份信标都要单独占用发送时间。'),
    '合并公告也会合并网络吗？','各个网络仍然独立。这里固定三个网络，每个周期都通告全部配置，省略了分批轮换的情况。'),
  legacy:primer('同一份数据，发送得越慢，占住信道的时间越长。其他设备即使能发得很快，也要等这次传输结束。',
    '发同一份数据要占多久？',['1 Mbps','11 Mbps'],i=>{
      const rate=[1,11][i],time=Math.round(1500*8/rate);
      return scene('1500 字节 · 只算数据','单位为微秒',gauges([['1 Mbps',12000,'',i?'gray':'green'],['11 Mbps',Math.round(12000/11),'',i?'green':'gray']],12000),
        '约 '+time+' 微秒',i?'发送速率提高到 11 倍，同样的数据只占原来约十一分之一的时间。':'在这两种传统速率里，1 Mbps 发送更慢，后面排队的设备要等得更久。');
    },'有慢设备就会拖慢所有人吗？','要看它实际发送了多少数据、用了多久。这里只比较载荷时间，完整发送还包括竞争、帧头和确认。'),
  compat:primer('新旧设备可以共享一个网络。旧设备听不懂新格式时，可以先用它听得懂的方式提醒它等一等。',
    '老设备听不懂新格式怎么办？',['不作提醒','提前提醒'],guard=>scene('示例 · 新旧设备共用信道','按发生顺序',
      steps(['新设备',guard?'先作提醒':'直接发送'],['旧设备',guard?'读到时长':'不懂格式',guard?'green':'orange'],['旧设备',guard?'按约等待':'依靠侦听',guard?'blue':'idle']),
      guard?'多一次保护':'可能互相干扰',guard?'旧设备能读懂提醒里的占用时间，按约推迟发送。这个提醒本身也要占用时间。':'旧设备无法从新格式里读到预约信息，但有时仍能听出信道正忙。'),
    '兼容旧设备会让所有数据都降速吗？','支持新格式的设备仍可用较高速率互传。旧设备自己的慢速传输和额外的保护消息都会占用共享时间。'),
  csma:primer('设备发数据前先听一听。信道空闲后，各自随机等几格，谁先数到零谁先发。中途听到别人发送就暂停倒数。',
    '两台手机都想发，谁先开始？',['同时数完','错开倒数'],apart=>scene('两台手机彼此能听见','从左到右 · 每格一步',
      strip([['手机 A',['2','1',[apart?'发':'撞','orange']]],['手机 B',apart?['4','3',['暂停','idle']]:['2','1',['撞','orange']]]]),
      apart?'A 先发，B 暂停':'可能碰撞',apart?'A 数到零时 B 还剩两格。等信道重新满足空闲条件，B 再接着数。':'两台手机碰巧选了相同的等待格数，一起起发。这次可能都收不到确认，需要重试。'),
    '语音一定比下载先发吗？','下载也可能先数完。到 <a href="#features/edca">EDCA</a> 的收发过程选「队列争用」，比较同一台设备中的两支队列。同刻归零时，设备内部只放行一支。'),
  rts:primer('两台手机都能听到路由器，却可能听不到彼此。发送前先请路由器回一句“这段时间有人用”，另一台就知道该等了。',
    '互相听不见，怎么少撞车？',['直接发','先预约'],reserve=>scene('A 和 B 都能听见路由器','顺序示意',
      strip([['手机 A',reserve?['询问',['等回复','idle'],'发数据']:['发数据','发数据',['碰撞','orange']]],['手机 B',reserve?[['等待','idle'],['听到回复','blue'],['推迟','idle']]:[['等待','idle'],['起发','blue'],['碰撞','orange']]]]),
      reserve?'B 让出时间':'两份数据重叠',reserve?'路由器的回复带有预约时长。B 虽然听不到 A，也能据此推迟发送。':'B 以为信道没人用，提前发了数据。两份数据在路由器那里撞到一起。'),
    '为什么不每次都预约？','请求发送（RTS）和允许发送（CTS）都要占用时间。短报文或碰撞很少时，省下的重试时间可能还抵不上预约成本。'),
  roam:primer('手机从一个房间走到另一个房间，网名可能一直没变。看手机关联的接入点地址（BSSID），才能知道它有没有换站。',
    '同一个网名，怎么判断换了接入点？',['靠近 A','走到门口','进入走廊'],i=>{
      const diagram=scenarioTable(i,'同一个网络“小屋”，从左到右看手机接入哪一台',
        ['所在位置','原连接','手机判断','新记录'],[
          ['会议室',[['A','blue'],['够强','green'],['A','blue']]],
          ['门口',[['A','blue'],['接近','idle'],['A','blue']]],
          ['走廊',[['A','blue'],['B 更好','green'],['B','green']]]
        ]);
      return scene('网名始终是“小屋”','A、B 代表两个不同的 BSSID',diagram,
        ['保持 A','暂不切换','从 A 切到 B'][i],
        ['手机当前连接够好，继续使用 A。','两边信号接近。为避免反复切换，本例手机仍选 A。','B 的信号明显更好。手机向 B 重新关联，收到成功回应后，关联记录从 A 变为 B。'][i]);
    },'看到另一个更强的信号就会马上换吗？','切换由终端决定，可能同时考虑信号差距、持续时间和当前业务。只有发现候选或收到建议，都不能证明已经切换。',2),
  wpa2:primer('在 WPA2 个人网络里，手机和路由器都要有匹配的凭据。双方通过几次消息交换确认密钥，之后才能安全地传数据。',
    '已经关联，为什么还不能上网？',['凭据不匹配','凭据匹配'],ok=>scene('家庭网络 · 只看接入','按发生顺序',
      steps(['关联','已完成'],['四次握手',ok?'完成':'未通过',ok?'green':'orange'],['数据',ok?'受保护传输':'暂不能传',ok?'blue':'idle']),
      ok?'可以传数据':'停在握手阶段',ok?'双方确认了密钥，并准备好保护接下来的数据。能否访问互联网还取决于后续网络。':'手机已经和路由器建立关联，双方却没能确认相同的密钥，受保护的数据传输还不能开始。'),
    '四次握手会把 Wi-Fi 密码发出去吗？','双方使用已有的密钥材料来确认和建立会话保护，无需直接发送口令。这里省略具体算法，下面可以对照每条消息的方向。',0),
  wpa3:primer('连家里的 Wi-Fi 时，WPA3 个人版先用 SAE 让手机和路由器互相验证，再申请加入网络（关联）。WPA2 个人版要到关联后的四次握手才核对密钥。',
    '如果口令不一致，连接会停在哪一步？',['口令一致','口令不一致'],wrong=>{
      const joined=['成功','awake'],skip=['未进行','idle'];
      const verify=method=>[`<b>${method}</b><span>${wrong?'× 失败':'✓ 通过'}</span>`,wrong?'orange':'green'];
      const chart=scenarioTable(null,'个人网络首次接入，比较验证和关联的先后顺序',
        ['个人版','关联前','关联','关联后','传数据'],[
          ['WPA2',[['开放认证<span>不查口令</span>','plain-step'],joined,verify('四次握手'),wrong?skip:['加密','awake']]],
          ['WPA3',[verify('SAE'),wrong?skip:joined,wrong?skip:['四次握手<span>完成</span>','awake'],wrong?skip:['加密','awake']]]
        ],'join-compare');
      return scene('同一部手机首次接入','✓ 或 × 标出首次核对凭据的步骤',chart,
        wrong?'WPA3 在关联前就停了':'两种方式都要四次握手',
        wrong?'WPA2 可以先关联，但四次握手无法完成。WPA3 在 SAE 验证时就发现不匹配，不再发起关联。':
          'WPA3 把双方验证提前到关联之前。关联后仍要完成四次握手，才能用协商好的密钥保护数据。');
    },'手机会把口令直接发给路由器吗？','不会。双方利用各自保存的凭据来验证对方。本例比较首次接入的 WPA2-PSK 和 WPA3-SAE，假定其他接入条件都满足。过渡模式下，要看手机实际选了哪一种。',1),
  rsn:primer('路由器会列出它接受的身份验证和数据保护方式。手机逐项找双方都支持的组合，条件合得上才能继续连接。',
    '密码对了，方式不匹配能连吗？',['只支持旧方式','支持新方式'],match=>scene('路由器只接受 WPA3 个人','简化接入条件',
      steps(['路由器','要求 WPA3'],['手机',match?'支持 WPA3':'仅有 WPA2',match?'green':'orange'],['下一步',match?'继续验证':'无法匹配',match?'blue':'idle']),
      match?'有共同选项':'缺少共同选项',match?'双方有兼容的认证方式，手机可以继续验证。这里只通过了选项检查。':'手机不支持路由器要求的方式，即使知道密码也无法按这组要求连接。'),
    '看到安全公告就能知道最终选项吗？','RSN 信息里会列出认证、单播和组播保护等条件。公告列的是候选项，最终选择还要看关联请求和实际握手。',0),
  pmf:primer('连接建立后，手机还会收到“断开连接”之类的管理消息。启用管理帧保护后，它能检查某些重要通知是否可信。',
    '路由器要求保护，旧手机能加入吗？',['手机不支持','手机支持'],yes=>scene('路由器要求管理帧保护','只看这一项条件',
      steps(['路由器','要求保护'],['手机',yes?'支持保护':'缺少能力',yes?'green':'orange'],['接入',yes?'可继续':'被拒绝',yes?'blue':'idle']),
      yes?'满足保护要求':'无法满足要求',yes?'双方都支持保护。密钥建立后，接收方可核验受保护的断开通知。':'即使密码正确，手机也无法满足路由器要求的保护条件。'),
    '所有无线公告都被加密了吗？','保护只覆盖规定的管理消息，例如解除认证和解除关联。普通信标不会因为启用了 PMF 就全部加密。',0),
  mlo:primer('手机和路由器可以在一次连接里建立多条链路。碰上一条链路正忙，数据有机会改走另一条。',
    '5 GHz 忙了，消息能改道吗？',['单链路','双链可用','业务受限'],i=>{
      const ways=['单链路','双链路','业务受限'];
      const chart=scenarioTable(i,'两条链路的资格和实际去向',['连接','5 GHz','6 GHz','这份消息'],
        ways.map((label,k)=>[label,[['忙','lost'],[[ '未建链','空闲','此类禁用'][k],k===1?'pass':'silent'],[k===1?'走 6 GHz':'等 5 GHz',k===1?'green':'signal']]]),'slot-map');
      return scene('5 GHz 忙，6 GHz 空闲','同一份数据',chart,i===1?'改走 6 GHz':'等待 5 GHz',
        ['手机只建立了 5 GHz 链路，不能直接使用旁边的空闲频段。','两条链路都已建立，也都允许传这份数据。这里选空闲的一条。','两条链路都连好了，但这类业务只允许走第一条。另一条空闲也帮不上忙。'][i]);
    },'两条链路能同时收发吗？','还要看双方的无线能力和工作模式。有的设备可以跨链路同时收发，有的需要等待或切换。下方实验可比较三种工作方式。',1),
  siso:primer('发送端和接收端各用一根天线，数据沿一条空间流送到手机。再来一份数据，就在这条流里接着传。',
    '一条流能怎样送完这些数据？',['两份数据','四份数据'],i=>{
      const n=i?4:2;
      return scene('每格送一份等长数据','从左到右是时间',strip([['一条流',Array.from({length:4},(_,j)=>j<n?letter(j):['空','idle'])]]),
        '需要 '+n+' 格','同一条流一次送一份，'+(i?'后两份排在前两份之后，所以用时加倍。':'前两格已经送完，后两格空出来。'));
    },'加一根天线就能同时发两份吗？','需要收发双方都能处理多条流，传播条件还要让接收方分得开。单独增加一根天线没有这样的保证。'),
  mimo:primer('多根天线可以在同一时间、同一频率上给一台手机送不同数据。手机利用信号走过的路径差异，把混在一起的数据分开。',
    '两根天线能分两路传吗？',['路径太相似','路径可区分'],separate=>streamScene(separate?2:1,separate?'接收方能分开两条流，四份数据分成两路，同时送给一台手机。':'接收方很难分清两路信号，本例退回一条流，依次传送四份数据。'),
    'MIMO 和 MU-MIMO 差在哪里？','这里的两条流都给同一台手机。多用户 MIMO 还可以把不同的流送给不同的手机。'),
  mu:primer('路由器可以利用不同手机到各根天线的信号差异，在同一段频率上同时给多台手机发数据。',
    '同一频率上，两台手机要轮流收吗？',['路径相似','路径可分'],parallel=>{
      const rows=[0,1].map(k=>mimoSchedule({separation:k?0:2}).slots);
      const chart=scenarioTable(parallel,'同一频块上的接收者',['路径','时段 1','时段 2','时段 3','时段 4'],
        rows.map((slots,j)=>[j?'可分':'相似',Array.from({length:4},(_,n)=>{
          const s=slots[n];
          return !s?['空','silent']:s.length===2?['A + B','green']:[s,s==='A'?'pass':'signal'];
        })]),'slot-map');
      const paths=phasePanel([['A 的路径',0,1,'→'],['B 的路径',parallel?Math.PI/2:0,1,parallel?'↑':'→'] ],-1,'路径特征示意');
      return scene('同一频块 · A、B 各收两份','方向示意信道差异，非手机方位',paths+chart,rows[parallel].length+' 个时段送完',
        parallel?'两路信道特征不同，路由器可以让各自的数据在目标手机处突出。A 和 B 每轮都收一份。':'两台手机听到的混合信号太相似。本例改为轮流发，避免另一份内容盖住目标。');
    },'和 OFDMA 有什么区别？','OFDMA 可以把不同频率块分给不同手机。MU-MIMO 利用空间差异，让多台手机共用同一块频率。两种方法也能一起用。这里忽略探测和确认开销。',0),
  uhr:primer('视频通话里，哪怕大多数消息来得很快，偶尔有一份来得太晚也可能卡顿。提高可靠性还要关心这些掉队的消息。',
    '平均都是 11 毫秒，体验一样吗？',['稳定到达','偶尔迟到'],i=>{
      const deadline=20,groups=[callDelays(false),callDelays(true)];
      const max=Math.max(...groups.flat());
      const onTime=groups.map(times=>times.filter(t=>t<=deadline).length);
      const rows=groups.map((times,j)=>{
        const bars=times.map(t=>[`<div class="delay-bar" style="--limit:${deadline/max*100}%"><i class="${t>deadline?'orange':'green'}" style="height:${t/max*100}%"></i></div>${t}`,'delay-cell']);
        return [j?'偶尔迟到':'稳定到达',bars,onTime[j]+' 份按时'];
      });
      const chart=scenarioTable(i,'按消息顺序比较每份用时，单位为毫秒，虚线是播放截止时间',
        ['第几份',...groups[0].map((_,n)=>n+1)],rows,'delay-chart');
      return scene('每份用时（毫秒）','虚线是 '+deadline+' 毫秒的播放期限',chart,
        onTime[i]+' 份按时到',i?'前九份各用 5 毫秒，最后一份却用了 65 毫秒，晚了 45 毫秒。平均仍是 11 毫秒，播放却可能卡顿。':
          '每一份都用 11 毫秒，全部赶上了播放时间。对照下面一行，两组平均一样，最慢的一份相差 54 毫秒。');
    },'为什么还要单独看丢包？','丢失的消息没有到达时间。只统计收到的消息，可能看不见这些损失。下方用更多样本对照慢消息和丢包。'),
  ofdma:primer('路由器把一条信道按频率分成几块，每块叫一个 RU（资源单元）。几台手机各用一块，就能同时收到各自的消息。',
    '三台手机各收一条消息，要发几轮？',['轮流发','同时发 · OFDMA'],together=>{
      const {clients}=allocationModel({plan:1});
      const colors={A:'orange',B:'green',C:'blue'};
      const round=users=>'<div class="spectrum-pair">'+users.map(c=>'<b class="'+colors[c.name]+'" style="flex:'+c.tones+'">'+c.name+'</b>').join('')+'</div>';
      const diagram=scenarioTable(together,'同一信道轮流发三轮，分频只要一轮',['方式','每行一轮 · 低频 → 高频'],[
        ['轮流',[[clients.map(c=>round([c])).join(''),'']]],
        ['分频',[[round(clients),'']]]
      ],'slot-map')+signalReadout(clients.map(c=>['手机 '+c.name,c.tones+' 子载波']));
      return scene('同一条 20 MHz 信道','分频一行按 RU 大小绘制',diagram,
        (together?1:clients.length)+' 轮发给 3 台',together?'A、B、C 在同一轮各收一段频率。B 分到的子载波少，同样的消息可能需要更长时间。':'每轮用整条信道服务一台。A 收完才轮到 B，C 要等到第三轮。下方数字是改用分频后的分配。');
    },'少发两轮，总时间一定更短吗？','不一定。每轮都要花时间准备，但分开后 B 拿到的频率最少，同样长的消息要传更久。图中每行只代表一轮，行高不表示时长。分给手机的一块频率资源叫资源单元（RU）。'),
  mru:primer('路由器把信道分块后，某台设备可能还有很多数据要收。Wi-Fi 7 允许把符合规则的多块频率资源一起分给它。',
    '空出来的一块也能给 A 吗？',['每台只拿一块','允许组合'],multi=>scene('三台设备 · 四块资源','只画归属，不按大小',
      strip([['',[['A','orange'],'B',['C','blue'],multi?['A','orange']:['空闲','idle']]]],'spectrum-demo'),
      multi?'A 拿到两块':'A 只拿一块',multi?'本例假设这两块允许组合。A 可以同时用它们收数据，B 和 C 仍各用一块。':'本次每台只能拿一块。A 即便还有数据要收，也不能直接加用剩下的一块。'),
    '能把任意两块拼起来吗？','只能用规定的组合。每块叫资源单元（RU），多块给同一个用户叫 Multi-RU。具体有哪些组合还要看带宽和调度信息。'),
  twt:wakePrimer(),
  mapc:primer('相邻路由器可以一起安排发送时间。如果同时发会互相干扰，错开时间就有机会让边缘的手机听得更清楚。',
    '两台路由器同时发，能错开吗？',['各自安排','互相协调'],sync=>scene('同一信道 · 每台发一格','草案思路示例',
      strip([['路由器 A',['发送',['空闲','idle']]],['路由器 B',sync?[['空闲','idle'],['发送','blue']]:[['发送','orange'],['空闲','idle']]]]),
      sync?'没有重叠':'重叠 1 格',sync?'B 把发送挪到第二格，手机不再同时听到两路信号。代价是 B 多等了一格。':'两台都选了第一格。处在覆盖交界处的手机可能难以听清。'),
    '总是错开发送更好吗？','如果两台本来就能同时发送且互不影响，强行排队反而少用了资源。这里只画一种协调思路，不能据此断定最终标准的安排。'),
  dsss:primer('发送一个 0 或 1 时，可以用一串更快的短变化来表示。接收方知道约好的排列，就能对照整串信号来读这个数。',
    '同一串短变化，怎样区分 0 和 1？',['发送 0','发送 1'],bit=>{
      const code=[1,-1,1,1,-1,1,1,1,-1,-1,-1];
      const chips=sign=>code.map(x=>x*sign>0?['+','green']:['−','blue']);
      return scene('一位数据用 11 个码片','正负表示方向',
        strip([['参照',chips(1)],['发送',chips(bit?-1:1)]],'compact'),
        bit?'整串相反':'整串相同',bit?'每个位置都和参照相反，接收方在这个例子里把它读成 1。':'每个位置都和参照一致，接收方在这个例子里把它读成 0。');
    },'一个短变化出错就一定会读错吗？','接收方会比较整串信号，少量偏差不一定改变判断。图中每个小格叫码片，这里只展示相对极性，省略同步和差分编码。',0),
  cck:primer('双方事先约好许多组信号排列。发送方从中选一组，接收方认出这组排列，就能一次读出好几位信息。',
    '发一组信号，能带几位信息？',['5.5 Mbps','11 Mbps'],fast=>{
      const n=fast?8:4;
      return scene('每组都是 8 个码片','位数示意',
        strip([['码片',Array.from({length:8},(_,i)=>[i+1,'blue'])],['信息',Array.from({length:n},(_,i)=>'10100110'[i])]],'compact'),
        '一组带 '+n+' 位',fast?'可用的排列更多。同样时间内能分辨 8 位信息，速率是低档的两倍。':'每组选出的排列对应 4 位信息。两档每秒发送的组数一样。');
    },'两行小格是一一对应的吗？','上排只数码片，下排只数信息位。整组码片的相位组合一起表达信息，不能从单个位置直接读出一位。'),
  ofdm:primer('把一串数据拆成小份，用许多不同的频率同时发给一台设备。接收方再把各路数据分别读出来。',
    '两路频谱叠在一起，手机怎样分开读？',['对准频点','偏了 ¼ 格'],i=>
      scene('只画两条子载波 · 相对幅度','虚线是固定读数位置',toneOverlap(i/4),
        i?'读 A 时也混进了 B':'读 A 时，B 刚好为零',
        i?'两条曲线一起向右偏。接收机还在原位置读取，蓝线在第一条虚线处已经不为零。':'绿色 A 在自己的位置达到峰值，蓝色 B 正好降到零。换到第二条虚线，情况反过来。'),
    '为什么叫正交？','间隔取有效符号时长的倒数。对准时，在一个有效符号内读取一路，另一路的贡献恰好抵消。这里只看理想矩形时间窗下各路的幅度。',0),
  qam64:constellationPrimer(16,64),
  qam256:constellationPrimer(64,256),
  qam1024:constellationPrimer(256,1024),
  qam4096:constellationPrimer(1024,4096),
  mcs:primer('发送方有好几档传输方式可选。高档一次能带更多信息，但信号差时更容易重试，换低一档反而可能更快送到。',
    '隔了一面墙，为什么要降档？',['信号好','信号变弱'],weak=>{
      const wins=weak?8:19;
      const score=(mcs,n)=>phyRate({bw:20,nss:1,gi:0.8,mcs}).mbps*n/20;
      const lower=score(4,19)>score(7,wins);
      const diagram=scenarioTable(lower?1:0,'每个数据子载波的调制和编码',['档位','调制','编码率','信息位','成功'],[7,4].map((k,j)=>{
        const {mod,num,den,bits}=mcsTable[k],n=j?19:wins;
        return ['MCS '+k,[[mod,'signal'],[num+'/'+den,'pass'],[bits*num/den+' 位','green'],[n+'/20',n<10?'lost':'pass']]];
      }),'slot-map')+signalReadout([7,4].map((k,j)=>['档位 '+k+' · 折算',rateNumber(score(k,j?19:wins))+' Mbps']));
      return scene('一次调制能带多少信息？','折算值 = 理论速率 × 成功比例',diagram,
        lower?'优先用低档':'优先用高档',lower?'高档每个点带 6 位，按 5/6 编码折算为 5 位，却只成功 8 次。低档每点折算 3 位，成功 19 次，反而交付更多。':'高档 6 × 5/6 = 5 位，低档 4 × 3/4 = 3 位。两档成功次数一样，高档更快。');
    },'信号强度决定了唯一的档位吗？','MCS 把调制方式和编码率组合成档位。示例按理论速率乘以试发成功比例来选，省略固定开销。实际选择还受干扰、重试记录和设备策略影响。'),
  gi:primer('同一份信号沿不同路径到达，有的会晚一点。发送方在每段新信号前留出一小段时间，免得上一段的回波混进来。',
    '回波迟到 1.2 微秒，留多久够用？',['留 0.8 微秒','留 1.6 微秒'],i=>{
      const guard=guardTimes[i],safe=guard>=1.2;
      const chart=scenarioTable(i,'每格 0.4 微秒，回波持续三个格子',['μs','0.4','0.8','1.2','1.6','2.0','2.4'],[
        ['短间隔',[['保护','signal',2],['冲突','lost'],['读数据','pass',3]]],
        ['长间隔',[['保护','signal',4],['读数据','pass',2]]],
        ['旧回波',[['还在 · 1.2 μs','orange',3],['已消退','silent',3]]]
      ],'slot-map');
      return scene('每格 0.4 μs · 只画符号开头','上排数字是每格终点',chart,
        safe?'回波落在保护区':'回波超出保护区',safe?'接收方开始读新数据时，上一段回波已经过去。代价是每次要多留一点时间。':'回波比保护区多出 0.4 微秒，有机会干扰下一段的读取。');
    },'保护间隔越长越好吗？','保护时间也占用信道。如果短间隔已经够用，再拉长就会让相同的数据花更多时间。这里假设接收方的取样时机已对齐。'),
  nss:primer('同一时间、同一频率上，收发双方能分开几路独立数据，就能用几条空间流。发送端有四路，手机未必能接四路。',
    '路由器有四路，手机能收几路？',['手机收一路','手机收两路','手机收四路'],i=>streamScene(2**i,'假设路由器能发四路，信号也能分开。瓶颈在手机，它一次能接 '+2**i+' 份。'),
    '天线数就是空间流数吗？','同一条流也能由多根天线共同发送。实际能分开的流数要看发送能力、接收能力和传播环境，任意一项都可能限制结果。'),
  phy:primer('手机显示的连接速率，描述的是无线电在传数据的那段时间里有多快。等别人发完、确认和重传都要花时间，下载通常达不到这个数字。',
    '带宽、流数和保护间隔怎样影响速率？',['40 MHz','80 MHz','单流','长间隔'],i=>{
      const changes=[{bw:40},{},{nss:1},{gi:3.2}];
      const {bw,mcs,nss,gi}={...rateDefault,...changes[i]},rate=phyRate({bw,mcs,nss,gi});
      const {bits,num,den}=mcsTable[mcs];
      const graph=strip([1,2].map(j=>['流 '+j,j>nss?[['未启用','idle']]:[[rate.tones+' 个位置',j===1?'green':'blue',rate.tones],...(bw===40?[['未使用','idle',fullBandTones[80]-rate.tones]]:[])]]));
      return scene('Wi-Fi 6 · MCS 11','每个位置带 '+bits+' 位，编码率 '+num+'/'+den,graph+
        signalReadout([['每符号信息量',concise(rate.data,1)+' bit'],['每符号耗时',rate.symbol+' μs']]),
        rateNumber(rate.mbps)+' Mbps',['频率位置从 980 减到 468，其他条件相同，每次能带的信息量减少。','每条流用 980 个位置，两条流同时发。把每个符号的信息位除以微秒数，就得到 Mbps。','带宽保持 80 MHz，只开一条流，每次的信息量减半。','仍是 80 MHz 双流。保护间隔从 0.8 增到 3.2 微秒，信息量相同，耗时更长。'][i]);
    },'为什么常看到 1201 Mbps？','这里使用 Wi-Fi 6、80 MHz、两条空间流、MCS 11 和 0.8 微秒保护间隔。每个符号按编码率折算的信息量除以时长，取整后得到 1201 Mbps。'),
  amsdu:packetPrimer('amsdu'),
  ampdu:packetPrimer('ampdu'),
  blockack:packetPrimer('blockack'),
  throughput:primer('下载速度取决于应用真正收到多少新数据，以及总共等了多久。连接速率再高，争取发送机会、等确认和补发都要花时间。',
    '同样的连接速率，出错一次会怎样？',['全部成功','一份出错'],bad=>{
      const model=loss=>throughputModel({...trafficDefault,speed:2,mode:2,tcp:0,loss});
      const m=model(bad?4:0),max=m.cleanApp,rate=Number(m.app.toFixed(1));
      return scene('连接速率 1201 Mbps · 8 份小报文','应用吞吐量估算',
        gauges([['无丢包',Number(max.toFixed(1)),' Mbps',bad?'gray':'green'],['本次',rate,' Mbps',bad?'orange':'green']],Math.ceil(max)),
        rate+' Mbps',bad?'哪怕只补发一份，也得再争取一次发送机会并等确认。交付的数据一样多，总时间却更长了。':'八份一起发送，一次成功。即使没有丢包，准备发送和确认也会花时间。');
    },'1201 Mbps 的连接平时就只能跑这么快吗？','这只是一小批数据的教学估算。每份 512 字节，使用 UDP，每次固定等待 100 微秒，分帧校验。连续传大批数据时，固定开销占比可能更低。')
};

function widthPrimer(narrow,wide,band,intro) {
  return primer(intro,'这段带宽相当于几个 20 MHz？',[narrow+' MHz',wide+' MHz'],i=>{
    const width=i?wide:narrow,blocks=width/20;
    return scene(band+' · 每块 20 MHz','低频 → 高频',
      strip([['',Array.from({length:wide/20},(_,n)=>n<blocks?[n+1,n<narrow/20?'green':'blue']:['–','idle'])]],'spectrum-demo compact'),
      blocks+' 块合成 '+width+' MHz',i?'信道加宽一倍，能同时传更多数据。这里假设相邻的频率都可用。':'只占用左边这段频率，右边的空间还可以留给其他网络。');
  },'带宽翻倍，下载就能翻倍吗？','还要看双方支持的带宽、信号质量和等待时间。空闲频率不够时，较窄的信道也可能更合适。');
}
function streamScene(n,text) {
  const rounds=4/n;
  return scene('给同一台设备送四份数据','每列一轮',
    strip(Array.from({length:n},(_,i)=>['流 '+(i+1),Array.from({length:4},(_,j)=>j<rounds?[letter(j*n+i),['green','blue','orange','violet'][i]]:['–','idle'])])),
    rounds+' 轮送完',text);
}
function constellationPrimer(low,high) {
  const descriptions={
    64:['横向和纵向各选一个电平，就能在网格里找到一个点。两个方向各有八种选择。','横轴和纵轴怎样拼成 6 位？',['左侧点','右侧点']],
    256:['同样发一个点，把横纵两个方向的选择各翻一倍，就能各多带一位信息。','从 64 到 256，能多带几位？',['64 个点','256 个点']],
    1024:['把更多点挤进相同功率的信号里，点与点的距离就近了。原本不碍事的小偏差也可能让接收端选错邻居。','同样偏移 0.06，会认错哪个点？',['256 个点','1024 个点']],
    4096:['每个方向有 64 个电平。点很密，角落里的点只旋转一点，或者幅度稍微变小，就可能落到另一格。','相位和幅度怎样让角落的点越界？',['原位','转 1°','缩小 2%']]
  };
  const [intro,question,labels]=descriptions[high];
  return primer(intro,question,labels,i=>{
    const n=high===64||high===4096||i?high:low,side=Math.sqrt(n),bits=Math.log2(n);
    const result='每次 '+bits+' 比特';
    if(high===64||high===256){
      const gap=128/side,x=high===64?(i?6:1):side-2,y=5;
      const code=k=>(k^(k>>1)).toString(2).padStart(bits/2,'0');
      const grid='<svg aria-hidden="true" viewBox="0 0 128 128" width="128" height="128">'+
        '<pattern id="brief-grid" patternUnits="userSpaceOnUse" width="'+gap+'" height="'+gap+'">'+
        '<circle cx="'+gap/2+'" cy="'+gap/2+'" r="'+gap/5+'" fill="#438477"/></pattern>'+
        '<rect width="128" height="128" fill="url(#brief-grid)"/>'+
        '<path d="M0 '+(128-(y+.5)*gap)+' H'+(x+.5)*gap+' V128" fill="none" stroke="#b8420b" stroke-width="2"/>'+
        '<circle cx="'+(x+.5)*gap+'" cy="'+(128-(y+.5)*gap)+'" r="5" fill="#ba440c"/></svg>';
      return scene(side+' 行 × '+side+' 列','橙点为当前符号 · 示意格雷码',
        '<div class="brief-dots">'+grid+'<p>I 横轴 '+code(x)+'<br>Q 纵轴 '+code(y)+'<b>'+bits/2+' + '+bits/2+' 位</b></p></div>',
        result,high===64?'保持第 6 行，改选第 '+(x+1)+' 列。横轴编码变成 '+code(x)+'，纵轴仍是 '+code(y)+'。':
          i?'点数变四倍，但每个方向只多一位。每符号从 6 位增到 8 位。':'横纵各有 8 档，各用 3 位就能编号。试试把每个方向变成 16 档。');
    }
    const dense=high===4096;
    const half=Math.sqrt(1.5/(n-1)),shift=dense?[0,63*(1-Math.cos(Math.PI/180)+Math.sin(Math.PI/180)),63*.02][i]*half:.06;
    const scale=dense?1900:560,edge=198-half*scale,rx=198-shift*scale;
    const ry=dense?61+[0,-63*(Math.cos(Math.PI/180)+Math.sin(Math.PI/180)-1),63*.02][i]*half*scale:61;
    const crossed=shift>half;
    const drawing='<svg class="air-map" viewBox="0 0 300 134" aria-label="判决边界与接收点" role="img">'+
      '<path d="M'+edge+' 8V120'+(dense?' M62 '+(61+half*scale)+'H260':'')+'" stroke="#a85838" stroke-dasharray="4 3"/>'+
      '<circle cx="198" cy="61" r="7" fill="none" stroke="#127260" stroke-width="2"/>'+
      '<circle cx="'+(198-2*half*scale)+'" cy="61" r="5" fill="#708b87"/><path d="M198 61 L'+rx+' '+ry+'" stroke="#b4430e" stroke-width="2"/>'+
      '<circle cx="'+rx+'" cy="'+ry+'" r="4" fill="#b4430e"/><g font-size="13" fill="#304742"><text x="30" y="65">邻点</text><text x="214" y="65">原点位</text><text x="'+edge+'" y="131" text-anchor="middle">判决边界</text></g></svg>';
    return scene(crossed?'越过分界':'仍在原格','平均功率归一 · 绿圈发送，橙点接收',drawing,result,
      (dense?['没有偏差。','逆时针旋转使横坐标变小。','幅度变小让点向中心靠近。'][i]:'两次向左偏移相同距离。')+
      '横向偏移 '+shift.toFixed(3)+(crossed?'，超过':'，未超过')+'半格 '+half.toFixed(3)+'，'+(crossed?'读成别的点。':'仍能读对。'));
  },'点数变成四倍，速率也会变成四倍吗？','每增加一位，能表示的状态就翻一倍。点数变成四倍只多两位。实际速率还要看编码和发送节奏。');
}
function packetPrimer(id) {
  const shared=id==='amsdu',ack=id==='blockack';
  const intro=ack?'接收方把一批数据的接收情况放在一条回复里。每份占一格，发送方对照这排格子，就知道该补发哪些。':
    shared?'把多份数据装进同一帧，可以共用一份外层信息。它们也共用一次校验，一处损坏就可能让整组都要重发。':
    '一次发送里可以带上多帧，每帧单独检查。接收方留下正确的帧，发送方只补发有问题的部分。';
  return primer(intro,ack?'一条回复怎样指出漏了哪份？':'C 出错，哪几份要重发？',
    ack?['只漏 C','漏 C 和 F']:['共同校验','分别校验'],i=>{
      const together=!ack&&!i,loss=ack&&i?36:4;
      const {retries,bursts}=simulateBatch(together?'amsdu':'ampdu',{...trafficDefault,loss});
      const received=k=>Boolean(bursts[0].bitmap&(1<<k));
      const rows=[['首发',packetIds.map(k=>[letter(k),damaged(loss,k)?'orange':'green'])]];
      if(ack)rows.push(['回复',packetIds.map(k=>received(k)?['1','green']:['0','orange'])]);
      rows.push(['补发',packetIds.map(k=>retries.includes(k)?[letter(k),'orange']:['–','idle'])]);
      return scene(ack?'1 已收到 · 0 未确认':'八份一起发 · C 出错',ack?'按发送顺序读':together?'A-MSDU':'A-MPDU',
        strip(rows,'compact'),'补发 '+retries.length+' 份',ack?'本例八份都发过。回复里为 0 的位置对应 '+retries.map(letter).join('、')+'，其余位置都已经确认。':
        together?'八份共用一次校验。C 出错后整帧校验失败，其他七份也跟着补发。':'每份都有独立校验，另外七份已经收好，只需要再发一次 C。');
    },ack?'所有 0 都表示丢包吗？':'独立校验一定更划算吗？',ack?'要先对照发送清单。还没有发过的位置也可能是 0。要是连回复都没收到，就没有位图可读。':
      '每帧单独带头部和校验会增加开销。共同校验能省下这些字节，但一处损坏就会连累整组。这里假设接收方能反馈各帧状态，补发一次成功。',shared?0:1);
}

// The rows are parallel answers to one question, not a second lesson directory.
// The first column sets a lesson's preferred group. Every row can also
// participate in other groups and can be found directly through search.
const topicComparisons=[
  ['neighbor btm ft pmksa','切换时哪一步省了时间？',[
    ['neighbor','少扫描','报告提供候选位置。'],['btm','给建议','终端评估目标。'],['ft','快过渡','在移动域内完成快速过渡。'],['pmksa','复用记录','双方命中可用缓存时减少认证往返。']]],
  ['edca txop','先发和连发由谁决定？',[
    ['edca','取得机会','分类竞争，按等待与退避决定先后。'],['txop','使用机会','时间预算决定能送几份。']]],
  ['color obss','看到异色就能同时发送吗？',[
    ['color','识别','先区分帧的来源。'],['obss','判断','再比较功率并核对限制。']]],
  ['tim pspoll uapsd wur','睡着时的消息怎么拿？',[
    ['tim','提示','信标告诉终端有缓存。'],['pspoll','取件','请求交付一份缓存。'],['uapsd','触发','打开一段服务期。'],['wur','叫醒','低功耗接收机启动主无线电。']]],
  ['trigger sounding','哪种通知决定本轮怎么发？',[
    ['trigger','指派','Basic Trigger 给出本轮上行安排。'],['sounding','测量','探测后收集信道反馈。']]],
  ['emlsr tidmap puncture','看的是哪一层资源？',[
    ['emlsr','收发资源','主收发资源切到选中的链路。'],['tidmap','业务范围','约束某类业务可走的链路。'],['puncture','信道内部','避开指定的 20 MHz 频块。']]],
  ['autorate','链路变差时，谁决定下一次怎么发？',[
    ['mcs','可选的档位','每一档对应一种调制和编码组合。'],['autorate','选择档位','根据近期成功与重试情况，决定下次沿用、降档还是试探更快的档位。']]],
  ['ranging','测距和定位用的是什么信息？',[
    ['ftm','测时间','根据帧的往返时间扣除回复等待，估算到一个接入点的距离。'],['ranging','改善测量','802.11az 引入新的测距训练方式。测到一个距离还不能唯一确定位置。']]],
  ['addba gcr','怎样知道还要不要补发？',[
    ['addba','会话','先约定块确认的接收窗口。'],['gcr','组播','可以主动重复或根据组内反馈补发。']]],
  ['dot1x owe fourway','谁检查身份，谁保护数据？',[
    ['dot1x','控制接入','通过选定的认证方法核验身份。'],['owe','免口令','建立加密基础，不能单独核验热点身份。'],['fourway','确认密钥','建立本次链路的数据保护。']]],
  ['beam','多根天线是让一个人听清，还是让多人一起收？',[
    ['beam','把信号送向目标','调整各天线发出的信号，让它们在目标处更好地叠加。'],
    ['mimo','利用多根天线','在单用户空间复用的例子里，同一台手机同时接收多路数据。'],
    ['mu','同时服务多台','利用空间差异，在同一段频率上分别给不同手机送数据。']]],
  ['smps','要接几路数据，就得一直开着多条接收链吗？',[
    ['nss','数数据流','两条独立空间流一起发送，接收方要能把它们分开。'],
    ['smps','管接收电路','省电时减少开启的接收链。是否能临时恢复多流接收取决于协商的模式。']]],
  ['cca','没有听到声音，为什么还不能发？',[
    ['cca','先看 CCA 和 NAV','CCA 看此刻信道忙不忙，NAV 看别人之前宣布的占用时间是否已过。'],
    ['csma','再竞争','两项都允许后，还要按规则等候、倒数。中途变忙就暂停。'],
    ['rts','让旁人知道要等多久','听到 RTS 或 CTS 的邻居可以据此更新预约计时。']]],
  ['qosmap','语音和下载，谁能先发、连续发多久？',[
    ['qosmap','进哪支队伍','把业务标记映射到用户优先级，再选访问类别。'],
    ['edca','谁先发','不同队列按各自的等待和退避参数竞争。语音也可能输。'],
    ['txop','能发多久','赢得机会后，还要看本次允许占用的时间。']]],
  ['bsr ulpower','路由器怎样安排手机上传？',[
    ['bsr','看需求','终端报告排队情况。'],['ofdma','分频率','指定各终端的资源单元。'],['ulpower','调强度','终端根据目标和损耗控制发射功率。']]],
  ['fcs reorder','数据收到了，为什么还不能交给应用？',[
    ['fcs','查差错','校验不符就丢弃。'],['retry','确认一帧','没有等到 ACK，可能是数据丢了，也可能是回话丢了。'],
    ['blockack','确认一批','位图标出已收的帧，发送方可以只补缺口。'],['reorder','等次序','暂存排在缺口后面的帧。']]],
  ['fils','名字里都有 FILS，分别省在哪一步？',[
    ['fd','先发现候选','短广播让手机尽早判断要不要继续听。它不负责验证身份。'],
    ['upr','另一种发现方式','主动广播完整探测响应。本例收到后已有接入所需的信息。'],
    ['fils','再加快接入','找到目标后，条件满足时能减少认证和关联阶段的往返。听到短广播不代表启用了快速认证。']]],
  ['afc','路由器选信道前，要先过哪些关？',[
    ['afc','先查许可','适用地区的 6 GHz 标准功率设备先查允许使用的频率和功率。'],
    ['dfs','遇雷达避让','在有 DFS 要求的 5 GHz 信道上侦听并避开雷达。'],
    ['acs','从可用范围挑选','比较候选信道的忙闲和干扰，选择合适的一条。']]],
  ['direct aware','设备在附近，发现和连接是同一件事吗？',[
    ['aware','发现服务','按服务名称找到附近的同伴。'],['direct','建立群组','由组主组织其他成员加入，建立直接通信的网络。']]],
  ['hwmp mesh','数据经过多个节点，谁决定下一跳？',[
    ['mesh','逐跳转发','同频无线回程还要为下一跳再花一次空口时间。'],
    ['hwmp','找路径','在 802.11s 网状网络里发现和维护到目的节点的路径。'],
    ['roam','换接入点','手机改连另一个节点，和节点之间怎么转发是两件事。']]],
  ['cfo','星座点为什么偏了？',[
    ['cfo','先校正频差','收发频率有偏差时，星座会随时间转动。'],['equalizer','再补偿信道','依据估计结果补偿不同频率的增益和相位变化。'],['evm','看剩下的误差','统计接收点与理想位置还有多大偏差。']]],
  ['interleave','一段连续的干扰，怎样减少损失？',[
    ['interleave','打散位置','发前打乱，收后还原，让相邻的错误分散开。它本身不增加校验位。'],['fec','利用冗余纠错','编码时增加冗余，接收端才有机会恢复错误的数据。']]],
  ['ehtdup','占用更多频率，换来了什么？',[
    ['dcm','成对承载','把同一组信息映射到不同子载波上，降低局部干扰的影响。'],['ehtdup','跨频率重复','在不同频率区域重复发送数据，代价是同样的频带能装下的新信息变少。']]],
  ['overlap interference','两个网络换了信道就互不影响了吗？',[
    ['overlap','先看位置','比较两条信道的频率范围，看有没有重合。'],
    ['interference','再看收发','发送端能否避让，接收端能否听清，还要看两处的功率。'],
    ['acs','最后选频','综合附近网络和忙闲等观测，决定使用哪条信道。']]],
  ['pathloss budget fading','隔一堵墙，为什么两边的体验可能不同？',[
    ['pathloss','距离与墙','估算平均损耗，决定信号大致还剩多少。'],
    ['fading','反射','多条路径还会叠加，局部位置可能忽强忽弱。'],
    ['budget','两个方向','要分别核算手机和接入点收到的功率。']]],
  ['macaddr','多一个中间节点，地址和时间怎么变？',[
    ['macaddr','每一跳的地址','原始端点可以不变，当前收发方可能换人。'],
    ['mesh','每一跳的时间','同频接力还得为转发留出时间。']]],
  ['retry multicast','发出去后，谁会回话？',[
    ['retry','普通单播','接收方回 ACK。确认丢失时重发还要去重。'],
    ['multicast','组地址','常规广播和组播不逐台等待 ACK。'],
    ['blockack','批量确认','一个接收者可用位图确认多帧。']]],
  ['tsf rtwt','约好醒来，就一定能马上发吗？',[
    ['tsf','先对时间','手机从信标里读时钟和周期。'],
    ['twt','约好醒来','双方商量什么时候醒着交换数据。醒来时仍可能要等别人。'],
    ['rtwt','协调业务','在约定时段减少其他业务的竞争，外来干扰仍可能让消息迟到。']]],
  ['fairness uora','大家都要传，资源怎么分？',[
    ['fairness','按时间分','示例中路由器控制各下行队列占用的时间。'],
    ['ofdma','点名分块','路由器可指定谁在哪块频率发送。'],
    ['uora','自己抽签','合格终端也可以在留出的随机资源里选块。']]],
  ['preamble equalizer csi','收到的信号变形了，怎样读懂它？',[
    ['preamble','先找开头','训练信号让接收机找到起点和参考。'],
    ['csi','记录变化','分频点和天线描述信号怎么变了。'],
    ['equalizer','尝试还原','借助估计值校正收到的符号。']]],
  ['fec stbc dcm','传得更稳，多花了什么？',[
    ['fec','多带校验信息','用额外编码位帮助恢复数据。'],
    ['stbc','利用天线和时间','跨天线、跨时刻安排同一组符号。'],
    ['dcm','利用不同频率','让两处频点承载相关信息。']]],
  ['evm','信号偏了，结果一定错了吗？',[
    ['evm','误差大小','统计接收点与理想点相差多远。'],
    ['qam256','认成哪个点','还要看点间距和判决边界。']]],
  ['dpp passpoint privacy','接入前后，手机分别做了什么？',[
    ['dpp','交给设备配置','让没有键盘的设备拿到入网设置。'],
    ['passpoint','选择服务','用已有服务资料寻找合适的热点。'],
    ['privacy','选择地址','每个网络看到的终端地址可以不同。']]],
  ['sensing','无线测量到底在看什么？',[
    ['ftm','看往返时间','扣除回复等待，再把传播时间换成距离。'],
    ['csi','看信道','记录不同频率上的增益与相位。'],
    ['sensing','看前后变化','对齐两份测量，分析环境变化可能带来的差异。']]],
  ['psc rnr fd upr','手机到哪里找网络，听到的又是什么？',[
    ['psc','先听哪里','从约好的几条 6 GHz 信道开始听。'],
    ['rnr','谁来指路','从别的频段读到目标信道，直接过去。'],
    ['fd','先筛选','本例只听到短标识和安全摘要，还要等信标补齐信息。'],
    ['upr','直接核对','路由器主动广播探测响应。信息齐全就能开始认证，无需等下一次信标。']]],
  ['bss mbssid','手机里的网络名称、信号来源和公告怎么数？',[
    ['bss','名字和身份','SSID 是名字，BSSID 区分具体来源。两个来源可以同名。'],
    ['mbssid','公告的份数','三个来源可以共用一份信标，仍然各有自己的身份。'],
    ['rnr','别处的线索','一份公告还能指出其他信道上的网络。']]],
  ['ftm','手机离路由器有多远，能从哪个量判断？',[
    ['ftm','测传播时间','信号往返 40 纳秒，按直线估算约 6 米。'],
    ['mcs','看传输档位','隔墙后可能降档。噪声和重试也能改变档位，不能用它反推距离。'],
    ['roam','看连接对象','手机可能转到更合适的接入点。信号更强也不一定离得更近。']]],
  ['band5 band6','2.4、5、6 GHz 和 160 MHz 分别说的是什么？',[
    ['overlap','2.4 GHz 频段','可用空间较窄，相邻信道的频率范围可能重叠。'],
    ['band5','用哪段频率','与 2.4 GHz 分开，可以绕开那里的部分干扰。'],
    ['band6','多一段可选频率','当地允许、两端支持时，多一些安排宽信道的空间。'],
    ['wide','一条信道有多宽','160 MHz 表示占多宽。它和 5 GHz 这个频段名称回答不同的问题。']]],
  ['bond wide bw320','一条信道占了多少个 20 MHz 小块？',[
    ['bond','2 块','把两块相邻的频率绑在一起。'],
    ['wide','8 块','从 80 MHz 加宽到 160 MHz，所需小块从 4 个变为 8 个。'],
    ['bw320','16 块','本例在 6 GHz 上再加宽一倍，还得有足够的可用频率。']]],
  ['acs dfs csa','路由器准备换信道，谁负责哪一步？',[
    ['acs','挑选信道','比较候选信道的忙碌程度，可以选出相对空闲的一条。'],
    ['dfs','避让雷达','在需要避让的频率上发现雷达时，要停止使用受影响的频率。'],
    ['csa','通知换台','提前告诉手机换到哪里、什么时候换。通知本身不能说明原因。']]],
  ['legacy compat','老设备和新设备一起联网，会多花什么时间？',[
    ['legacy','发送数据','同样的 1500 字节，用 1 Mbps 发比用 11 Mbps 占用更久。'],
    ['compat','兼容保护','为了让旧设备知道该等多久，有时需要多发一条它能听懂的提醒。'],
    ['csma','等待机会','设备听到信道正忙，要等空闲后再继续竞争。']]],
  ['csma rts mapc','几个设备都想发送，怎样减少互相干扰？',[
    ['csma','先听再等','能听见对方时，用随机倒数错开发送时刻。'],
    ['rts','请接收方帮忙提醒','两个发送方互相听不到时，可能都听得到接收方的预约回复。'],
    ['mapc','商量发送安排','相邻接入点可以尝试错开发送时段。这是 Wi-Fi 8 草案思路。']]],
  ['roam','看到候选、收到建议、完成漫游有什么区别？',[
    ['neighbor','知道去哪找','邻居报告只提供候选地址和信道。'],
    ['btm','愿意尝试','接受建议后还要尝试接入目标。'],
    ['roam','已经切换','从重关联成功和新的 BSSID 确认切换结果。']]],
  ['rsn wpa2 wpa3 pmf','同一个家庭网络，哪些消息决定能不能加入？',[
    ['rsn','先看可选条件','路由器先列出支持的认证和数据保护方式。'],
    ['wpa2','个人网络 · 预共享密钥','关联后，四次握手确认密钥并建立保护。'],
    ['wpa3','个人网络 · SAE','关联前先互相验证，关联后仍有四次握手。'],
    ['pmf','保护管理消息','保护断开通知等重要消息。接入点要求启用时，手机也得支持。']]],
  ['dual mlo','同一台手机能利用哪些频率和链路？',[
    ['dual','两种频段可选','能在 2.4 和 5 GHz 工作，一次普通连接仍可只用一个。'],
    ['mlo','一次连接多条链路','5 GHz 忙时可以改走 6 GHz。两边同时收发需要额外能力。'],
    ['mimo','同一条链路多路并行','即使只用 5 GHz，也能在同一频率上给手机送多条数据流。']]],
  ['siso mimo nss','给同一台手机发四份数据，几路可以并行？',[
    ['siso','一路发送','一根天线发送，一根接收，四份依次到达。'],
    ['mimo','多路发送','两端利用多根天线和不同的传播路径，可能同时送两份。'],
    ['nss','数实际用了几路','空间流数描述并行的独立数据流，天线多不保证流数一样多。'],
    ['mlo','多条链路','还可以使用不同链路。每条链路内部各有自己的空间流。']]],
  ['ofdm ofdma mu mru','同一条信道上，怎样把消息送给手机？',[
    ['ofdm','分数据','用许多不同频率并行传数据，接收方可以只有一台。'],
    ['ofdma','分频率','把这些频率分成几块，A、B、C 各用一块。每块叫资源单元（RU）。'],
    ['mu','用空间差异','A 和 B 共用相同频率，利用信号到各根天线的路径差异分开数据。'],
    ['mru','多块给同一台','A 数据较多时，在允许的组合里，一次给它两块。']]],
  ['twt','手机睡着时来了消息，怎样拿到？',[
    ['twt','约好时间','手机和路由器提前商量什么时候醒来。'],
    ['tim','提醒有缓存','手机醒来读信标，查看路由器是否替自己留了消息。'],
    ['uapsd','触发交付','手机可以用上行发送触发路由器送出缓存的数据。']]],
  ['','把频率分成小块后，一台手机能用几块？',[
    ['ofdma','多台分用','路由器把不同的资源单元分配给不同手机，大家可以同时传。'],
    ['mru','一台用多块','允许的组合下，一台手机能在同一次传输里用多个资源单元。']]],
  ['','上行和下行 OFDMA，谁安排、谁发数据？',[
    ['ofdma','下行，路由器发','路由器在不同频块里装入各台手机的数据，手机读取分给自己的部分。'],
    ['trigger','调度上行，手机发','路由器先通知每台手机用哪一块、发多久，手机再按统一安排同时上传。']]],
  ['uhr','通话偶尔卡一下，哪些环节值得看？',[
    ['uhr','看最慢的消息','平均只用 11 毫秒，也可能有一份耗时 65 毫秒。'],
    ['csma','看发送前的等待','信道一直有人用，设备就得延后发送。'],
    ['roam','看切换中断','走动时重新寻找和接入网络，也可能造成短暂停顿。']]],
  ['dsss cck','同样是在传一串数字，用什么表达它？',[
    ['dsss','一位展开成一串','用约好的短序列代表一个比特。'],
    ['cck','一组代表好几位','从多种码片排列中挑一组，一次表达 4 位或 8 位。'],
    ['ofdm','多个频率并行','不同数据各用一个频率，在同一段时间送出。']]],
  ['qam64 qam256 qam1024 qam4096','同样发一个调制符号，最多表示几位？',
    [64,256,1024,4096].map(n=>['qam'+n,Math.log2(n)+' 比特',Math.sqrt(n)+' 行 × '+Math.sqrt(n)+' 列。'+(n===64?'这里的点间距最大。':'比上一档多两位，信号点更难分清。')])],
  ['mcs gi','连接速率为什么会变？',[
    ['mcs','每次能带多少信息','调制和编码决定一次能携带的信息量和纠错余量。'],
    ['gi','每次需要多久','保护间隔给回波留时间，间隔更长，传完同样的信息就更久。'],
    ['nss','有几路一起传','其他条件相同，能同时分开的独立数据流越多，可传的信息越多。'],
    ['phy','合起来有多快','把各路一次能带的信息加起来，再除以发送这一段信号的时间。']]],
  ['phy throughput','连接显示 1201 Mbps，下载能收到多少？',[
    ['phy','传数据的那段时间','本例用 80 MHz、两条流，得到约 1201 Mbps 的理论速率。'],
    ['throughput','从开始等到收到为止','本例八份小报文中一份补发，应用只收到约 70.1 Mbps。换批量和等待条件会改变结果。']]],
  ['amsdu ampdu blockack','八份数据里 C 出错，另外七份怎么办？',[
    ['amsdu','一起检查','八份共用一次校验，整组出错，八份都要重发。'],
    ['ampdu','分别检查','每份单独校验。其余七份保留，只需补发 C。'],
    ['blockack','一次回复','接收方用一排格子指出哪些已收好，发送方据此找出 C。']]]
];
function comparisonFor(id) {
  return topicComparisons.find(([ids])=>ids.split(' ').includes(id));
}
// Primer controls describe a cause. The lab keeps the numeric protocol inputs.
function timTimeline(i,{period=3,arrival=1,wake=2}={}){
  const beacons=Array.from({length:6},(_,k)=>k+1);
  const counts=beacons.map(n=>(period-n%period)%period);
  const unicast=i!==1?Math.max(wake,arrival):0;
  const group=i!==0?Math.ceil(arrival/period)*period:0;
  const line=end=>beacons.map(n=>!end||n<arrival||n>end?['·','idle']:n===end?['收','green']:['存','orange']);
  const text=[unicast&&'单播第 '+unicast+' 格',group&&'组播第 '+group+' 格'].filter(Boolean).join('，');
  return {...scene('连续六次信标','存 = AP 仍有缓存，收 = 本格完成交付',
    strip([['信标',beacons],['Count',counts.map(n=>[n,n?'idle':'blue'])],['单播',line(unicast)],['组播',line(group)]]),
    text,i===0?'手机从选定的信标开始每次查自己的提示位，有消息就请求取件。':i===1?'组播在 Count 为 0 且有组提示时才发送。这里手机会准时醒来听 DTIM。':'本例消息在信标前到达。单播按查位时间取件，组播另在 DTIM 醒来收，互不等待。'),
    counts,unicast,group};
}
function timDisabled(key,mode){return key==='wake'&&mode===1||key==='period'&&mode===0}
function timControls(mode){
  const select=(key,title,values,chosen)=>'<label>'+title+'<select data-tim="'+key+'"'+(timDisabled(key,mode)?' disabled':'')+'>'+values.map(n=>
    '<option value="'+n+'"'+(n===chosen?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
  return '<div class="tim-controls">'+select('period','DTIM 周期',[2,3],3)+select('arrival','到达格',[1,2,3,4],1)+
    select('wake','开始查单播',[1,2,3,4,5,6],2)+'</div>';
}
function coverageDrawing(other,heard=true){
  const same=other===11,ink=same?'#116b5d':'#505f9e';
  return '<svg class="air-map" viewBox="0 0 300 116" role="img" aria-label="手机位于两个网络的交叠区域">'+
    '<ellipse cx="98" cy="57" rx="87" ry="52" fill="#d5ede6" stroke="#259781"/>'+
    '<ellipse cx="202" cy="57" rx="87" ry="52" fill="'+ink+'" fill-opacity=".11" stroke="'+ink+'"/>'+
    '<path d="M215 49 L158 66 l9 -9 m-9 9 l13 2" stroke="'+ink+'" stroke-width="2" fill="none" '+(heard?'':'stroke-dasharray="4 4"')+'/>'+
    '<g font-size="13" font-weight="600" text-anchor="middle" fill="#263c39"><text x="76" y="44">本地 A</text><text x="76" y="65">颜色 11</text>'+
    '<text x="226" y="37">邻居 B</text><text x="230" y="70">'+(other?'颜色 '+other:'未着色')+'</text><circle cx="150" cy="68" r="5"/><text x="150" y="90">手机</text></g></svg>';
}
function joinLanes(names,rows){
  return '<div class="role-lanes"><header>'+names.map(x=>'<b>'+x+'</b>').join('')+'</header>'+
    rows.map(([a,b,label,tone=''])=>'<div class="'+tone+'"><span style="grid-column:'+(Math.min(a,b)+1)+' / '+(Math.max(a,b)+2)+'">'+
      (a>b?'← ':'')+label+(a<b?' →':'')+'</span></div>').join('')+'</div>';
}
function reportScene(i,queue){
  const known=queue.map((n,k)=>i===0||i===2&&k===1?null:n);
  const sum=known.reduce((a,n)=>a+(n??0),0);
  return scene('手机知道多少，AP 就知道多少吗？','同一轮 · 单位为字节',
    strip([['手机',['甲','乙','丙']],['实际',queue],['上报',known.map(n=>[n===null?i?'漏报':'未问':'↓',n===null?'orange':'blue'])],
      ['AP 记录',known.map(n=>[n??'未知',n===null?'idle':'green'])]]),
    i?'已知 '+sum+' B':'三台队列都未知',['AP 没有旧记录，还没问，三台的需求都未知。','三台都响应了 BSRP。报告只说明队列里有多少，还没有传数据。','乙没有回复，AP 只知道甲和丙有多少。未知不能当成零。'][i]);
}
function visualPrimer(id,p){
  const base=extraPrimer(p);
  const question={tim:'消息已经到路由器了，手机哪一格能收？',btm:'是手机不想换，还是目标不接收？',
    dot1x:'谁负责转交，谁决定放行？',owe:'无线链路加密，就能认出真热点吗？',txop:'下一份连同确认，还塞得进去吗？',
    addba:'从哪一刻开始能用块确认？',wur:'听见唤醒信号，能立刻收数据吗？',stbc:'只听见天线甲，怎样找回第二份？',
    ehtdup:'一半频谱被挡住，还能读出什么？',ulpower:'路上损耗不同，AP 收到的强度能一样吗？'};
  const choices={
    tim:['一条私信','一份组播','同时到达'],neighbor:['全扫','只查候选','候选失效'],btm:['手机拒绝','B 拒绝','手机沉默'],
    ft:['从头验证','快速通过','等超时再试'],pmksa:['首次到访','及时返回','回来太晚'],dot1x:['报出身份','验证通过','服务拒绝'],
    owe:['普通入口','加密入口','两种入口'],color:['撞色','不同色','没有颜色'],qosmap:['去标记','按位取值','识别语音'],
    txop:['短机会','刚好两份','长机会'],bsr:['询问前','全员应答','乙没回应'],ulpower:['甲 · 近','乙 · 远','丙 · 隔墙'],
    addba:['没谈成','已建会话','已拆除'],emlsr:['通知 0','通知 1','无通知'],smps:['双路常开','单路常开','按需开两路'],
    wur:['非本机','叫醒本机','漏听'],ehtdup:['两份不同','一份两遍'],stbc:['单次发送','再发一拍'],fils:['从头接入','复用资料','复用失败']};
  if(!choices[id])return base;
  return {...base,start:id==='tim'?2:base.start,question:question[id]||base.question,choices:choices[id],show(i){
    if(id==='tim')return timTimeline(i);
    if(id==='bsr')return reportScene(i,[1200,600,300]);
    const m=p.run(i,p.setting),chart=(label,guide,diagram,reason=m.reason)=>scene(label,guide,diagram,m.result,reason);
    switch(id){
    case 'neighbor':{
      const channels=[36,40,44,48,149,153,157,161];
      const order=i?[44,149,...channels.filter(n=>n!==44&&n!==149)]:channels;
      return chart('同样八条信道','从左向右，每听一条用 6 ms',
        strip([['全扫',channels],['先听',order.map((n,k)=>!i||k<2?[n,'blue']:['·','idle'])],
          ['补听',order.map((n,k)=>i===2&&k>=2?[n,'orange']:['·','idle'])]]),
        ['没拿到清单，八条都要听。','只听清单里的 44 和 149 就找到了目标，省去六次停留。','两条候选都不可用，再查剩余六条。旧清单这次没有省时间。'][i]);
    }
    case 'btm':return chart('两次决定，分开看','箭头指向收消息的一方',
      joinLanes(['原 AP A','手机','目标 B'],[[0,1,'建议去 B'],i===2?[1,1,'未答复','wait']:[1,0,i?'接受建议':'拒绝建议','reply'],
        ...(i===1?[[1,2,'重关联请求'],[2,1,'拒绝关联','wait']]:[[1,2,i?'无法推断后续':'不发请求','wait']])]),
      ['手机拒绝建议，根本没有去问 B。本例仍连 A。','手机愿意换，B 却不同意接入。答应建议不能保证换站成功。','A 没听见回答，不能据此推断手机是否已换站。'][i]);
    case 'ft':return chart('同一条 60 ms 时间轴','蓝色是快速尝试，绿色是普通接入，橙色是超时',
      measuredRows([['普通',[[40,'gain']],'40 ms'],['FT',[[8,'extra']],'8 ms'],['回退',[[20,'cost'],[40,'gain']],'60 ms']],60,i)+
      strip([['本轮',[['开始','blue'],...([['普通接入'],['FT 确认'],[['等 20','orange'],'普通接入']][i]),'已关联']]]));
    case 'pmksa':return chart('离开后再回来','缓存要两边都认得，而且没有过期',
      strip([['上次',[i?'建立记录':'未访问过',i?'离开':'无记录']],['本次',[[['首次来','有效期内','已过期'][i],i===1?'green':'orange'],i===1?'命中':'未命中']],
        ['后续',[i===1?'跳过完整 EAP':'完整 EAP','仍要握手']]]));
    case 'dot1x':return chart('AP 控制通道，认证服务核实身份','以企业网、集中认证为例',
      joinLanes(['手机','AP','认证服务'],[[0,1,'身份回应'],[1,2,'转交 EAP'],...(i?[[2,1,i===1?'接受':'拒绝',i===1?'reply':'wait'],[1,0,i===1?'成功 · 继续握手':'失败 · 不放行',i===1?'reply':'wait']]:[[1,2,'等待验证','wait']])]));
    case 'owe':return chart('两个热点都叫「咖啡」','入口决定加密方式，名称不能证明身份',
      strip([['名称',['咖啡 · A','咖啡 · B']],['入口',[['传统开放',i?'idle':'blue'],['OWE',i?'blue':'idle']]],
        ...(i===2?[['过渡',['A 与 B 配对']]]:[]),['本次',[i?'未选择':'明文',i?'已加密':'未选择']],['身份',[['仍未知','orange'],['仍未知','orange']]]]),
      ['选择传统开放入口，链路未加密，网名也不证明身份。','选中仅支持 OWE 的 B，交换密钥后加密。仿冒热点也可以支持 OWE。','过渡网络把开放入口与 OWE 入口配对，支持的手机可选 B，仍不能凭加密认定归属。'][i]);
    case 'color':return chart('帧来自邻居 B','颜色只用于辅助区分来源',coverageDrawing([11,23,0][i])+
      strip([['帧头',[[['同为 11','23 ≠ 11','没有颜色'][i],i===1?'green':'orange'],i===1?'可辨异网':'还要看地址']]]));
    case 'qosmap':return chart('跟着同一份语音包','入口 DSCP 为 46，映射策略由网络选择',
      steps(['DSCP','46'],['UP',String([0,5,6][i]),'blue'],['队列',['BE','VI','VO'][i]])+
      strip([['入队',['BE','BK','VI','VO'].map((name,j)=>[[0,2,3][i]===j?'↓ '+name:name,[0,2,3][i]===j?'blue':'idle'])]]));
    case 'txop':{
      const n=m.stats[2][1],budget=m.stats[0][1];
      return chart('一次完整交换占 370 μs','教学预算 · 数据 300，间隔 16，确认 38，下一间隔 16',
        '<div class="burst-track">'+Array.from({length:n},()=>'<span style="flex:370"><b>数据</b><i></i><em></em><i></i></span>').join('')+
        '<div style="flex:'+(budget-n*370)+'"></div></div><small>绿为数据，白为间隔，蓝为 ACK，灰为剩余。每行总长为本次预算。</small>'+
        strip([['用时',[n+' × 370 μs',['余 '+(budget-370*n)+' μs','idle']]]]));
    }
    case 'ulpower':return chart('同一目标 −60 dBm','发射上限 18 dBm · 每行从左往右读',
      strip([['手机',['发射 dBm','损耗 dB','到达 dBm']],...Array.from('甲乙丙',(name,j)=>{
        const [loss,tx,rx]=p.run(j,1).stats.map(x=>x[1]);
        return [name,[tx,loss,rx].map((n,k)=>[n+(k===2&&rx< -60?' ↓':''),i!==j?'idle':k===2&&j===2?'orange':'blue'])];
      })]),'本轮看'+ '甲乙丙'[i]+'。'+m.reason);
    case 'addba':return chart('同一条业务的确认方式','示例从序号 10 开始，接收方可接受 32 帧窗口',
      strip([['协商前',['10 → ACK','11 → ACK']],['会话',['请求 32',i?'同意':['拒绝','orange'],...(i===2?[['DELBA','orange']]:[])]],
        ['范围',[i===1?'12 ～ 43 · 32 帧':'无块确认窗口']],['下一批',i===1?['12、13、14','块确认']:['12 → ACK','13 → ACK']]]));
    case 'emlsr':return chart('只集中一套主收发资源','横向为事件顺序，恢复后才重新同时守听',
      strip([['阶段',['等候','通知','切换','数据','恢复']],...[0,1].map(j=>['链路 '+j,i===2?Array(5).fill('听'):j===i?['听','收到','准备',['收','blue'],'听']:['听','听',['停','idle'],['停','idle'],'听']]),
        ['主资源',i===2?['未集中']:['分散','选 '+i,'转 '+i,'用 '+i,'复位']]]));
    case 'smps':return chart('同一轮四格','亮色表示接收链开启，最后两格有数据',
      strip([['链 1',['开','开','开','开']],['链 2',[0,1,2,3].map(j=>!i||i===2&&j>=2?'开':['关','idle'])],
        ['空间流',['·','·',i===1?'1 流':'2 流',i===1?'1 流':'2 流']]]),i===2?'先用握手唤起第二路，再收双流。前两格可以少开一路。':m.reason);
    case 'wur':return chart('叫醒与接收分两步','低功耗接收机只认唤醒消息',
      strip([['阶段',['监听','核对','启动','收件']],['低功耗',['听',['别人的','本机号','漏听'][i],['·','idle'],['·','idle']]],
        ['主机',i===1?[['睡','idle'],['睡','idle'],['5 ms','orange'],'收数据']:Array(4).fill(['睡','idle'])]]));
    case 'ehtdup':return chart('同一带宽的左右两半','左半受扰，斜纹区域未能解出',
      spectrumCopies(i,1),i?'右半保留了同一份 A。这样做牺牲了传第二份新数据的机会。':'左半 A 丢失，只收到右半的 B。');
    case 'stbc':return chart('只剩天线甲的路径','用实数 A = 1，B = 2 看两拍，省略信道归一化',
      strip([['时刻',['第一拍','第二拍']],['天线甲',['A = 1',i?'−B = −2':'不发']],['天线乙',[['B = 2','idle'],[i?'A = 1':'不发','idle']]],
        ['甲路收到',['1',i?'−2':'—']],['还原',['A = 1',i?'B = −(−2)':['缺 B','orange']]]]),
      i?'第二拍从甲路收到 −2，取反找回 B。复数符号还要按规则取共轭。':'乙路听不见，第一拍仅剩 A，没有第二拍就无法补 B。');
    case 'fils':{
      const budget=path=>filsBudget(path,extraLessons.fils.setting);
      return chart('从已发现目标开始',`示例常规 ${budget('normal').total} ms，快速 ${budget('success').total} ms，失败后重来多花 ${budget('authFailure').fast} ms`,
      strip([['资料',[['无可用资料','资料有效','尝试失败'][i]]],['认证',i===1?['快速认证']:i===2?[['尝试失败','orange'],'常规认证']:['常规认证']],
        ['关联',i===1?['关联时确认']:['关联','另行确认']]]));
    }
    }
  }};
}
function spectrumCopies(dup,mask){
  const copy=dup?'A':'B';
  return '<div class="dup-bands">'+['A',copy].map((label,j)=>
    '<div class="'+(mask>j?'blocked':'')+'"><b>'+label+'</b><span>'+(mask>j?'受扰 ×':'可解码 ✓')+'</span></div>').join('')+'</div>';
}
