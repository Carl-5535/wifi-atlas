// Optional offline browser smoke test. Run from the repo root with Playwright.
const {chromium}=require('playwright');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {checkInventory}=require('./check-sources.cjs');
const url=pathToFileURL(join(__dirname,'..','index.html')).href;

async function checkStories(page,touch=false){
  const press=selector=>page.locator(selector).first()[touch?'tap':'click']();
  const chosen=()=>page.locator('.story-steps [aria-pressed=true]').getAttribute('data-story');
  await page.goto(url+'#stories');
  assert.equal(await page.locator('.story-cards a').count(),31);
  const stories=await page.evaluate(()=>storyDefs.map(d=>d.id));
  for(const id of stories){
    await press('.story-cards [href="#stories/'+id+'"]');
    await page.waitForSelector('.story-stage');
    assert.equal(await chosen(),'go-0');
    const chart=page.locator('.flow-map');
    const initial=await chart.count()?await chart.innerHTML():'';
    await press('[data-story="next"]');
    assert.equal(await chosen(),'go-1');
    if(initial){
      assert.notEqual(await chart.innerHTML(),initial,id);
      assert.ok(await chart.locator('[aria-current=step]').count(),id);
    }
    const column=await page.locator('[data-story="pick-0-1"]').getAttribute('aria-pressed')==='true'?0:1;
    await press('[data-story="pick-0-'+column+'"]');
    assert.equal(await chosen(),'go-0');
    await press('[data-story="go-2"]');
    const href=page.url();
    await press('.story-event a');
    await press('.crumbs a[href^="#stories/"]');
    await page.waitForSelector('.story-stage');
    assert.equal(page.url(),href);
    assert.equal(await chosen(),'go-2');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await press('.story-back a');
    await page.waitForSelector('.story-cards');
    const card=page.locator('.story-cards [href="#stories/'+id+'"]');
    assert.ok(await card.evaluate(a=>a.getBoundingClientRect().bottom>0&&a.getBoundingClientRect().top<innerHeight),id);
  }
  await page.goto(url+'#paths');
  await press('.path-cards a[href="#paths/roam"]');
  await press('.path-feature a[href="#features/neighbor"]');
  await press('.crumbs a[href="#paths/roam"]');
  await page.waitForSelector('.path-feature');
  // A branch survives both a story round-trip and reloading the next lesson.
  await page.goto(url+'#paths/security');
  await press('[data-branch-choice="1"]');
  await press('.primary-story');
  await press('[data-story="next"]');
  await press('.story-event a');
  await press('.crumbs a[href^="#stories/"]');
  await press('.story-back a[href="#paths/security/1"]');
  await press('.path-links a');
  await press('.lesson-nav a:last-child');
  await page.waitForSelector('[data-lesson=dot1x]');
  await page.reload();
  await press('.crumbs a[href="#paths/security/1"]');
  await page.waitForSelector('[data-branch-choice="1"][aria-pressed=true]');
  await press('nav a[href="#stories"]');
  await press('.story-drafts a');
  await page.waitForSelector('.story-page>h1');
  assert.match(await page.locator('.story-page>h1').innerText(),/NPCA/);
}

// Use fixed viewport coordinates: locator.click() can scroll the target back
// into view and hide a jump between two clicks on the same button.
async function checkTrailPosition(page,touch=false) {
  await page.goto(url+'#features/fd');
  const trail=page.locator('.protocol-trail');
  await page.locator('.evidence-level>summary').click();
  const step=(area,i)=>trail.locator('.trail-'+area+' [data-trail-step="'+i+'"]');
  const move=dir=>trail.locator('[data-trail-move="'+dir+'"]');
  const anchor=async button=>{
    await button.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    return button.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return {scroll:scrollY,top:r.top,x:r.left+r.width/2,y:r.top+r.height/2};
    });
  };
  const stationary=async(button,point)=>{
    const [scroll,top]=await button.evaluate(async el=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return [scrollY,el.getBoundingClientRect().top];
    });
    assert.ok(Math.abs(scroll-point.scroll)<=1,'FD scroll '+point.scroll+' → '+scroll);
    assert.ok(Math.abs(top-point.top)<=1,'FD control '+point.top+' → '+top);
  };
  const press=async point=>touch?page.touchscreen.tap(point.x,point.y):page.mouse.click(point.x,point.y);
  const clue=step('route',0);
  assert.match(await clue.innerText(),/邻居线索/);
  const point=await anchor(clue);
  for(let i=0;i<3;i++){
    await press(point);
    await stationary(clue,point);
    for(const area of ['route','seq'])assert.equal(await step(area,0).getAttribute('aria-pressed'),'true');
    assert.match(await trail.locator('.trail-detail').innerText(),/13 B/);
  }
  for(const [area,index] of [['seq',1],['route',0]]){
    const button=step(area,index),pos=await anchor(button);
    await button.focus();
    await page.keyboard.press('Enter');
    await stationary(button,pos);
    assert.ok(await button.evaluate(el=>el===document.activeElement),area+' lost keyboard focus');
  }
  const nav=await anchor(move(1));
  for(let i=1;i<=4;i++){
    await press(nav);
    await stationary(move(1),nav);
    assert.equal(await step('route',i).getAttribute('aria-pressed'),'true');
  }
  assert.ok(await move(1).isDisabled());
  await trail.locator('[data-trail-inspect]').click();
  const back=await anchor(move(-1));
  await move(-1).focus();
  for(let i=3;i>=0;i--){
    await page.keyboard.press('Enter');
    await stationary(move(-1),back);
    assert.equal(await step('route',i).getAttribute('aria-pressed'),'true');
  }
  assert.ok(await move(-1).isDisabled());
  assert.ok(await move(1).evaluate(el=>el===document.activeElement));
  assert.equal(await trail.locator('.trail-reader select').inputValue(),'params');
  assert.equal(page.url(),url+'#features/fd');
}

// CSA has two independent sequences. Start both before the announcement.
async function checkCsaStart(page,touch=false){
  await page.goto(url+'#features/csa');
  const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const selected=()=>page.locator('.trail-route [aria-pressed=true]').innerText();
  const phase=()=>page.locator('.csa-stages [aria-pressed=true]').getAttribute('data-value');
  await press('.evidence-level>summary');
  assert.match(await selected(),/01\s*原信道/);
  assert.equal(await page.locator('.trail-nav span').innerText(),'1 / 4');
  assert.ok(await page.locator('[data-trail-move="-1"]').isDisabled());
  await press('[data-trail-move="1"]');
  assert.match(await selected(),/02\s*宣布切换/);
  assert.match(await page.locator('.trail-detail').innerText(),/102400 μs.*序号 37.*300 TU/);
  await press('.evidence-level>summary');
  await press('.evidence-level>summary');
  assert.match(await selected(),/02\s*宣布切换/);
  await press('[data-trail-condition="2"]');
  assert.match(await selected(),/01\s*原信道/);
  await press('.trail-route [data-trail-step="3"]');
  await press('[data-trail-reset]');
  assert.match(await selected(),/01\s*原信道/);
  await press('.experiment-level>summary');
  assert.equal(await phase(),'0');
  assert.match(await page.locator('.csa-bytes').innerText(),/无此元素/);
  await press('.csa-next');
  assert.equal(await phase(),'1');
  assert.match(await page.locator('.csa-bytes').innerText(),/5 字节/);
  await press('.csa-stages button:nth-last-child(2)');
  assert.match(await page.locator('.lab').innerText(),/标称间隔合计[\s\S]*102\.4 ms[\s\S]*80 ms/);
  await press('.lab [data-choice=anytime][data-value="1"]');
  assert.equal(await phase(),'0');
  await press('.csa-next');
  assert.equal(await page.locator('.csa-stages [aria-pressed=true] b').innerText(),'0');
  await press('.lab [data-reset]');
  assert.equal(await phase(),'0');
  assert.equal(page.url(),url+'#features/csa');
}

async function checkEvidence(page,touch=false){
  const press=selector=>page.locator(selector).first()[touch?'tap':'click']();
  await page.goto(url+'#features/bss');
  await press('[data-readpart=lab]');
  await press('.lab [data-choice=network][data-value="1"]');
  assert.match(await page.locator('.lab').innerText(),/不能证明 …:02/);
  await page.goto(url+'#features/csma');
  await press('[data-readpart=process]');
  await press('.evidence-level .sample-evidence > summary');
  assert.match(await page.locator('.sample-evidence').innerText(),/61 μs[\s\S]*52 μs/);
  await press('.evidence-level a[href="#features/edca"]');
  await page.waitForSelector('[data-lesson=edca]');
  for(const [id,variant,expected] of [['sensing',1,/2\.17222350/],['fcs',0,/8B 9E D9 D3/]]){
    await page.goto(url+'#features/'+id);
    await press('[data-readpart=lab]');
    await press('.lab [data-choice=variant][data-value="'+variant+'"]');
    await press('.lab-derivation summary');
    assert.match(await page.locator('.lab-derivation').innerText(),expected);
  }
  await page.goto(url+'#features/acs');
  await press('[data-readpart=packet]');
  await page.waitForSelector('.wire-inspector');
  assert.match(await page.locator('.evidence-level').innerText(),/03 01 06/);
  await page.goto(url+'#features/bsr');
  await press('[data-readpart=packet]');
  await page.waitForSelector('.trail-reader');
  assert.match(await page.locator('.trail-focus').innerText(),/Queue Size All/);
  await press('.trail-reader [data-wire-proof]:visible');
  await page.waitForSelector('.trail-reader .wire-raw[open]');
  await press('[data-trail-condition="2"]');
  await press('.trail-route [data-trail-step="2"]');
  assert.equal(await page.locator('.trail-reader,[data-trail-inspect]').count(),0);
  assert.match(await page.locator('.trail-detail').innerText(),/未见报告/);
  await press('[data-trail-condition="1"]');
  await press('.trail-route [data-trail-step="2"]');
  assert.match(await page.locator('.trail-detail').innerText(),/0 B/);
  await press('.trail-route [data-trail-step="3"]');
  assert.match(await page.locator('.trail-focus').innerText(),/632/);
  await press('.trail-route [data-trail-step="4"]');
  assert.match(await page.locator('.trail-focus').innerText(),/No Ack/);
  assert.equal(page.url(),url+'#features/bsr');
  for(const [id,mode,condition,step,key,expected] of [
    ['rsn',null,2,1,'pairCipher',/GCMP/],
    ['wpa2',null,2,5,null,/M2 未通过/],
    ['dot1x',1,2,6,'code',/Failure/],
    ['btm',2,1,3,'status',/重关联状态 17/],
    ['dpp',1,1,2,'dppStatus',/Not Compatible/],
    ['owe',2,1,2,'da',/02:00:00:00:00:03/],
    ['neighbor',2,0,2,'2_channel',/CH 48/],
    ['cca',1,0,0,'duration',/60 μs/],
    ['color',1,0,2,'ta',/02:00:00:00:00:03/],
    ['obss',2,0,4,null,/需降 5 dB/],
    ['interference',1,1,3,null,/FCS 失败/],
    ['mru',null,3,1,null,/STA-ID 4 → B 拿 106 \+ 26/],
    ['sounding',2,1,2,'mimo',/返回令牌 11/],
    ['sounding',2,0,1,'ndpaSta3',/令牌 12/],
    ['uora',null,0,0,'raUser',/More TF.*B31 保留/],
    ['pmksa',1,2,0,'rsn',/未列候选/],
    ['fils',1,2,3,null,/未收到/],
    ['ranging',1,2,2,null,/缺测/],
    ['gcr',1,0,2,'bitmap',/B0 = 0/],
    ['hwmp',1,2,1,'prep_targ_sn',/序号 43/],
    ['qosmap',1,2,2,'qos',/TID 0/],
    ['autorate',1,1,1,null,/未见 ACK/],
    ['trigger',2,2,3,null,/结束未知/],
    ['reorder',1,2,4,'map0',/0x1b/],
    ['smps',1,3,3,null,/未见回应/],
    ['puncture',2,2,2,null,/范围未知/],
    ['beam',1,3,2,null,/记录缺失/],
    ['ehtdup',1,2,1,null,/MCS 0/],
    ['preamble',1,1,2,null,/6 个符号/],
    ['wur',1,0,3,'ra',/还差 2 ms/],
    ['rtwt',1,1,5,null,/迟到 20 μs/],
    ['addba',2,1,2,'delbaSet',/B11 = 0/],
    ['emlsr',2,0,2,'muTarget',/MU-RTS · AID 3/],
    ['aware',1,0,2,null,/状态 2 · 原因 2/],
    ['aware',1,1,2,'ndpState',/状态 1 · 接受/],
    ['direct',1,1,1,'goIntent',/意愿 8 · 位 1/]
  ]){
    await page.goto(url+'#features/'+id);
    await press('[data-readpart=process]');
    if(mode!==null)await press('[data-trail-mode="'+mode+'"]');
    await press('[data-trail-condition="'+condition+'"]');
    await press('.trail-route [data-trail-step="'+step+'"]');
    assert.match(await page.locator('.trail-detail').innerText(),expected,id);
    if(key){
      await press('[data-trail-inspect]');
      assert.equal(await page.locator('.trail-reader select').inputValue(),key,id);
      if(key==='raUser'||key==='ndpaSta3'){
        const [pick,at,meaning]=key==='raUser'?['raUser-3',27,/More TF.*保留/]:['ndpaSta3-4',20,/B27.*VHT/];
        await press('.trail-reader [data-pick="'+pick+'"]');
        assert.match(await page.locator('.trail-reader .decode-note:visible').innerText(),meaning,id);
        await press('.trail-reader [data-wire-proof]:visible');
        assert.equal(await page.locator('.trail-reader [data-byte][aria-current=true]').getAttribute('data-byte'),String(at),id);
      }
      if(id==='gcr'){
        await press('.trail-route [data-trail-step="3"]');
        assert.match(await page.locator('.trail-detail').innerText(),/未知/);
        assert.equal(await page.locator('.trail-reader,[data-trail-inspect]').count(),0);
      }
    }else assert.equal(await page.locator('[data-trail-inspect]').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
    await press('[data-trail-reset]');
    assert.equal(await page.locator('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'0');
    assert.equal(page.url(),url+'#features/'+id);
  }
}

// Near the end of a short page, reducing the feedback height can clamp scrollY.
// Replay fixed screen coordinates so locator auto-scrolling cannot hide a jump.
async function checkPrimerPosition(page){
  for(const id of ['passpoint','dcm','wpa3','macaddr','mesh','bss','uora','tim','btm','qam4096','emlsr','bsr']){
    await page.goto(url+'#features/'+id);
    const brief=page.locator('[data-lesson="'+id+'"] .brief');
    const {top,points}=await brief.evaluate(el=>{
      el.scrollIntoView({block:'start',behavior:'instant'});
      const points=Array.from(el.querySelectorAll('[data-brief]'),button=>{
        const r=button.getBoundingClientRect();
        return [r.x+r.width/2,r.y+r.height/2];
      });
      return {top:scrollY,points};
    });
    for(const i of [...points.keys(),...points.keys()].reverse()){
      await page.touchscreen.tap(...points[i]);
      const state=await brief.evaluate(el=>[scrollY,+el.querySelector('[aria-pressed=true]').dataset.brief]);
      assert.ok(Math.abs(state[0]-top)<=1,id+' moved on tap');
      assert.equal(state[1],i,id);
    }
  }
}

// Compare the very same cells on every selection, also on touch screens.
async function checkScenarioTables(page,touch=false){
  for(const id of ['tsf','edca','trigger','obss','mlo','psc','rnr','dfs','csa','roam','multicast','uhr','privacy','mesh','macaddr','uora']){
    const href=url+'#features/'+id;
    await page.goto(href);
    const table=page.locator('[data-lesson="'+id+'"] .brief .scenario-table');
    await table.waitFor();
    const buttons=page.locator('.brief [data-brief]');
    const snapshot=async()=>table.evaluate(t=>Array.from(t.rows,r=>Array.from(r.cells,c=>[c.innerText,c.offsetLeft,c.offsetWidth,c.offsetHeight])));
    const first=await snapshot();
    assert.equal(first.length,1+await buttons.count());
    for(const [i,button] of (await buttons.all()).entries()){
      if(touch)await button.tap();
      else await button.click();
      assert.equal(await table.locator('tr[aria-current=true]').evaluate(row=>row.sectionRowIndex),i);
      assert.deepEqual(await snapshot(),first,id);
      assert.equal(page.url(),href);
    }
    if(id==='macaddr'){
      const route=page.locator('.brief .device-path');
      assert.equal(await route.locator('.hop-line').count(),3);
      assert.match(await route.getAttribute('aria-label'),/手机甲 → 桥甲 → 桥乙 → 电脑/);
    }
    if(id==='mesh')assert.equal(await page.locator('.brief .cable').count(),1);
    if(id==='uora')assert.equal(await page.locator('.brief .pending').count(),3);
    if(id==='uhr')assert.equal(await table.locator('.delay-bar').first().evaluate(el=>getComputedStyle(el,'::after').borderTopStyle),'dashed');
    if(id==='multicast'){
      assert.ok(await table.locator('.duration-scale').evaluate(el=>el.clientHeight<28),'single-line time scale');
    }
  }
  for(const [id,expected] of Object.entries({
    dcm:[['.blocked',4],['.paired .blocked',2],['.blocked',0]],
    wpa3:[['.join-compare .green',2],['.join-compare .idle',4]],
    bss:[['.hotspot-entries>div',2],['.hotspot-entries>div',1]],
    passpoint:[['.hotspot-entries .mismatch',2],['.hotspot-entries .match',1],['.hotspot-entries .unknown',1]]
  })){
    const href=url+'#features/'+id;
    await page.goto(href);
    const brief=page.locator('[data-lesson="'+id+'"] .brief');
    for(const [i,[selector,count]] of expected.entries()){
      const button=brief.locator('[data-brief="'+i+'"]');
      if(touch)await button.tap();
      else await button.click();
      assert.equal(await brief.locator(selector).count(),count,id);
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(page.url(),href);
    }
  }
}

// Replay the guided branches with both pointer and touch input.
async function checkGuidedLessons(page,touch=false){
  const at=s=>page.locator(s).first();
  const press=s=>touch?at(s).tap():at(s).click();
  const choose=(key,i)=>press('.lab [data-choice="'+key+'"][data-value="'+i+'"]');
  const condition=async n=>{
    await press('[data-trail-condition="'+n+'"]');
    assert.equal(await at('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'0');
  };
  const open=async id=>{
    await page.goto(url+'#features/'+id);
    await at('[data-lesson="'+id+'"]').waitFor();
    await press('.experiment-level>summary');
    await press('.evidence-level>summary');
  };
  const readings=()=>page.locator('.lab .readings dd').allTextContents();
  await open('dsss');
  for(let k=0;k<5;k++)await press('.chip-buttons [data-index="'+k+'"]');
  assert.deepEqual(await readings(),['5 个','1','0']);
  await press('.chip-buttons [data-index="5"]');
  assert.deepEqual(await readings(),['6 个','-1','1']);
  await open('cck');
  await press('.chip-buttons [data-index="2"]');
  assert.equal((await readings())[1],'4 / 8');
  await open('qam4096');
  const verdicts=()=>page.locator('.corner-grid strong').allTextContents();
  assert.deepEqual(await verdicts(),['正确','正确','越界','越界']);
  const slider=at('[data-adjust=rotation]');
  await slider.press('Home');
  assert.deepEqual(await verdicts(),Array(4).fill('正确'));
  await slider.press('End');
  assert.deepEqual(await verdicts(),['正确','越界','越界','越界']);
  await open('wide');
  await choose('primary',7);
  assert.deepEqual(await page.locator('.spectrum-strip [data-state="本次使用"]').allTextContents(),['52','56','60','64']);
  await choose('occupied',2);
  assert.equal((await readings()).at(-1),'等待');
  await open('bw320');
  await press('[data-studio=pin]');
  await choose('puncture',2);
  await choose('primary',15);
  assert.deepEqual(await page.locator('.spectrum-strip [data-state="已打孔"]').allTextContents(),['1','5','9','13']);
  assert.match(await at('.studio-ref').innerText(),/280 MHz[\s\S]*240 MHz/);
  await open('gi');
  await press('[data-studio=pin]');
  await choose('echo',0.4);
  assert.match(await at('.studio-ref').innerText(),/侵入[\s\S]*保护足够/);
  await open('fec');
  await choose('erasure',2);
  assert.match(await at('.lab').innerText(),/无法唯一恢复/);
  await open('mlo');
  assert.equal((await readings())[1],'4 个时段');
  await choose('busy',1);
  for(const policy of [1,2,3]){
    await choose('policy',policy);
    assert.deepEqual(await readings(),policy===3?['6 GHz','8 个时段']:['无','等待']);
  }
  await open('wpa2');
  await choose('credential',1);
  assert.equal((await readings())[1],'握手未完成');
  await open('wpa3');
  await choose('credential',1);
  assert.equal((await readings())[1],'SAE 未通过');
  await open('throughput');
  await press('[data-compare=inspect]');
  assert.equal(await page.locator('.tp-breakdown[open] .tp-step[open]').count(),1);
  await press('.tp-extra>summary');
  await choose('speed',1);
  assert.equal(await page.locator('.tp-extra[open],.tp-breakdown[open]').count(),2);
  await open('roam');
  await press('[data-jump-case]');
  await press('[data-example=ft][data-value="2"]');
  await press('.trail-route [data-trail-step="1"]');
  await press('.lab [data-reset]');
  assert.equal(await at('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'1');
  assert.match(await at('.example-stats').innerText(),/79 ms/);
  await open('bss');
  assert.equal(await page.locator('.worked-example,[data-jump-case]').count(),0);
  await press('[data-trail-mode="1"]');
  await condition(2);
  await press('[data-trail-budget="1"]');
  assert.match(await at('.trail-budget').innerText(),/165\.4 ms/);
  assert.match(await at('.trail-budget').innerText(),/拒绝关联/);
  await open('ofdma');
  assert.equal(await page.locator('.worked-example,[data-jump-case]').count(),0);
  await condition(1);
  await press('.trail-route [data-trail-step="1"]');
  await press('[data-trail-budget="2"]');
  assert.match(await at('.trail-budget .trail-readings').innerText(),/1024 B/);
  assert.equal(await at('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'1');
  await condition(0);
  assert.match(await at('.trail-budget .trail-readings').innerText(),/2048 B/);
  await press('[data-trail-mode="2"]');
  assert.equal(await page.locator('.trail-budget').count(),0);
  await open('uhr');
  assert.equal(await page.locator('.worked-example,[data-jump-case]').count(),0);
  await choose('drop',3);
  assert.match(await at('.lab-compare [aria-current]').innerText(),/\b8 ms/);
  await open('dcm');
  await press('.lab [data-tone="2"]');
  await press('.lab [data-tone="3"]');
  assert.match(await at('.lab .conclusion').innerText(),/保留 0 \/ 2/);
  assert.ok(page.url().endsWith('/dcm/1-15'));
  await press('[data-studio=pin]');
  await choose('setting',2);
  await press('[data-studio=restore]');
  assert.equal(await page.locator('[data-tone][aria-pressed=true]').count(),4);
  await open('fec');
  assert.equal(await page.locator('.protocol-trail [data-trail-condition]').count(),0);
  assert.match(await at('.trail-route').innerText(),/BCC[\s\S]*LDPC/);
  await open('wpa3');
  await choose('auth',2);
  assert.match(await at('.lab .readings').innerText(),/不适用/);
  await choose('band',0);
  assert.match(await at('.lab .readings').innerText(),/SAE/);
  await choose('phone',0);
  assert.match(await at('.lab .readings').innerText(),/PSK/);
  await open('rsn');
  await choose('profile',2);
  assert.match(await at('.lab .conclusion').innerText(),/不支持/);
  await choose('device',2);
  assert.match(await at('.lab .conclusion').innerText(),/都有交集/);
  await open('mru');
  await choose('need',0);
  assert.match(await at('.lab-compare [aria-current]').innerText(),/3 份/);
  await open('mapc');
  await choose('overhead',1);
  assert.match(await at('.lab .meters').innerText(),/11\.4 Mbps/);
  await open('twt');
  const received=()=>page.locator('.wake-compare td.green').evaluateAll(cells=>cells.map(cell=>cell.cellIndex));
  assert.deepEqual(await received(),[2,3,5]);
  await press('.brief [data-brief="1"]');
  assert.deepEqual(await received(),[3,3,5]);
  await press('.brief [data-brief="2"]');
  assert.deepEqual(await received(),[4,5,5]);
  assert.equal(await at('.wake-grid [aria-pressed=true]').getAttribute('data-value'),'1');
  assert.match(await at('.trail-route [aria-pressed=true]').innerText(),/请求/);
  await choose('arrival',7);
  assert.match(await at('.wake-grid .receive').innerText(),/9\s*醒\s*收/);
  await press('[data-studio=pin]');
  await choose('period',0);
  assert.match(await at('.lab .conclusion').innerText(),/马上收取/);
  await press('[data-studio=restore]');
  assert.match(await at('.lab .conclusion').innerText(),/第 9 格/);
  await condition(1);
  assert.equal(await page.locator('.trail-route button').count(),2);
  await open('rtwt');
  const voiceSlots=()=>page.locator('.voice-compare td.voice').evaluateAll(cells=>cells.map(cell=>cell.cellIndex));
  assert.deepEqual(await voiceSlots(),[5,3,4]);
  assert.equal(await page.locator('.voice-compare .on-time').count(),1);
  assert.ok(await at('.voice-budget b').evaluate(el=>el.getBoundingClientRect().width>5));
  assert.equal(await at('.voice-compare tbody td:nth-child(4)').evaluate(el=>getComputedStyle(el,'::after').borderRightStyle),'dashed');
  await press('.brief [data-brief="0"]');
  assert.deepEqual(await voiceSlots(),[5,2,3]);
  assert.equal(await page.locator('.voice-compare .on-time').count(),2);
  await press('.brief [data-brief="2"]');
  assert.deepEqual(await voiceSlots(),[5,4,5]);
  assert.equal(await page.locator('.voice-compare .on-time').count(),0);
  assert.equal(await at('.lab [data-choice=variant][aria-pressed=true]').getAttribute('data-value'),'1');
  assert.equal(await at('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'0');
  await choose('variant',2);
  assert.match(await at('.lab .conclusion').innerText(),/迟到.*3 毫秒/);
  await choose('setting',0);
  assert.match(await at('.lab .conclusion').innerText(),/按时.*1.5 毫秒/);
  await open('psc');
  await choose('primary',2);
  assert.match(await at('.lab .conclusion').innerText(),/CH 9 不在清单/);
  await condition(3);
  assert.equal(await page.locator('.protocol-trail [data-trail-inspect]').count(),0);
  await open('rnr');
  await choose('broadcast',0);
  assert.match(await at('.readings').innerText(),/缺失/);
  await choose('broadcast',1);
  assert.deepEqual(await page.locator('.lab .readings dd').allTextContents(),['37 号','0','Studio-6']);
  await choose('ssid',1);
  assert.deepEqual(await page.locator('.lab .readings dd').allTextContents(),['37 号','1','Studio']);
  await press('[data-jump-wire]');
  await press('.extra-wire .wire-raw>summary');
  await at('.extra-wire select').selectOption('psd');
  assert.match(await at('.extra-wire').innerText(),/127 是特殊编码.*未指定.*最大功率谱密度/);
  await open('dfs');
  assert.equal(await page.locator('.lab .steps,.lab [data-choice=radar]').count(),0);
  const dfsSelection=async(index,readout)=>{
    assert.equal(await at('.dfs-grid [aria-current=true]').evaluate(el=>el.sectionRowIndex),index);
    assert.equal(await at('.beacon-box [data-choice=plan][aria-pressed=true]').getAttribute('data-value'),String(index));
    assert.equal(await at('.lab .readings div:nth-child(2) dd').innerText(),readout);
  };
  await dfsSelection(1,'4 / 8 格');
  await press('[data-studio=pin]');
  await choose('plan',0);
  await dfsSelection(0,'0 / 4 格');
  await condition(1);
  assert.equal(await page.locator('.protocol-trail [data-trail-inspect]').count(),0);
  await press('.beacon-box [data-choice=plan][data-value="2"]');
  await dfsSelection(2,'4 / 4 格');
  assert.equal(await at('[data-trail-condition][aria-pressed=true]').getAttribute('data-trail-condition'),'1');
  await press('[data-studio=restore]');
  await dfsSelection(1,'4 / 8 格');
  await condition(0);
  await press('.trail-route [data-trail-step="3"]');
  await press('.protocol-trail [data-trail-inspect]');
  assert.equal(await at('.trail-reader select').inputValue(),'next');
  await dfsSelection(1,'4 / 8 格');
  await open('csa');
  for(const i of [1,2,3,0]){
    await condition(i);
    await press('.trail-route [data-trail-step="3"]');
    assert.equal(await page.locator('[data-trail-inspect]').count(),i<2?1:0);
  }
}

async function checkStarter(page,touch=false){
  const press=sel=>page.locator(sel).first()[touch?'tap':'click']();
  await page.goto(url+'#timeline');
  const links=page.locator('.study-link');
  assert.deepEqual(await links.evaluateAll(items=>items.map(a=>a.hash)),['#features','#stories','#paths']);
  if(touch){
    const next=page.locator('.controls [data-action="next"]');
    await next.scrollIntoViewIfNeeded();
    const {x,y,width,height}=await next.boundingBox();
    const eras=await page.locator('.era').count();
    for(let i=0;i<eras;i++){
      const previous=await page.locator('.era[aria-pressed=true]').getAttribute('data-era');
      await page.touchscreen.tap(x+width/2,y+height/2);
      assert.notEqual(await page.locator('.era[aria-pressed=true]').getAttribute('data-era'),previous);
      assert.ok(Math.abs((await next.boundingBox()).y-y)<=1,'timeline control moved');
    }
  }
  await press('.study-intro a');
  const stage=n=>page.locator('[data-stage="'+n+'"]');
  await stage(1).waitFor();
  assert.equal(await stage(1).getAttribute('aria-expanded'),'true');
  if(touch)await stage(3).tap();
  else await stage(3).press('Space');
  assert.equal(await stage(3).getAttribute('aria-expanded'),'true');
  assert.equal(page.url(),url+'#features/start/3');
  await press('.starter li a');
  await page.waitForSelector('[data-lesson=cca]');
  assert.equal(await page.locator('.crumbs span').innerText(),'01 / 03');
  await press('.starter-nav a:last-child');
  await page.waitForSelector('[data-lesson=csma]');
  await page.reload();
  await press('.starter-nav a:last-child');
  await page.waitForSelector('[data-lesson=retry]');
  await press('.starter-nav .primary-story');
  await press('[data-story=next]');
  const story=page.url();
  await press('.story-event a');
  await press('.crumbs a[href^="#stories/"]');
  await page.waitForSelector('.story-stage');
  assert.equal(page.url(),story);
  await press('.story-back a[href="#features/start/4"]');
  await page.waitForSelector('[data-stage="4"][aria-expanded=true]');
  await press('[data-library=beacon]');
  await press('[data-explore=list]');
  await press('.starter a[href="#features/ofdm"]');
  await press('.crumbs a');
  await page.waitForSelector('.catalog.compact');
  assert.equal(page.url(),url+'#features/start/4/beacon/compact');
  assert.equal(await stage(4).getAttribute('aria-expanded'),'true');
  await press('[data-stage="4"]');
  assert.equal(page.url(),url+'#features/all/beacon/compact');
  assert.equal(await page.locator('#starter-content').isVisible(),false);
  await press('.catalog-heading [data-action=search]');
  await page.locator('.search-field input').fill('新手入门');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-stage="1"][aria-expanded=true]');
  assert.equal(page.url(),url+'#features/start/1');
}

async function checkLearningScenes(page,touch=false){
  const press=selector=>page.locator(selector).first()[touch?'tap':'click']();
  await page.goto(url+'#features/qam64');
  await press('[data-readpart=lab]');
  const dots=page.locator('.lab .qam'),bits=page.locator('.iq-coords');
  await dots[touch?'tap':'click']();
  const before=await bits.innerText();
  await dots.press('ArrowLeft');
  assert.notEqual(await bits.innerText(),before);
  assert.match(await bits.innerText(),/共 6 位/);
  assert.equal(await page.locator('.corner-grid').isVisible(),false);
  await press('.rotation-details summary');
  const slider=page.locator('[data-adjust=rotation]');
  await slider.press('Home');
  await slider.press('End');
  assert.equal(await page.locator('.rotation-details .corner-grid').count(),1);
  assert.deepEqual(await page.locator('.corner-grid strong').allTextContents(),['正确','越界','越界','越界']);
  assert.equal(await page.locator('.lab .qam').count(),1);
  await page.goto(url+'#features/tim');
  await press('[data-brief="2"]');
  for(const [id,n] of [['period',2],['arrival',3],['wake',5]]){
    await page.locator('[data-tim='+id+']').selectOption(String(n));
  }
  assert.match(await page.locator('.brief-feedback').innerText(),/单播第 5 格，组播第 4 格/);
  assert.equal(page.url(),url+'#features/tim');
  await press('[data-brief="1"]');
  assert.ok(await page.locator('[data-tim=wake]').isDisabled());
  await press('[data-brief="0"]');
  assert.ok(await page.locator('[data-tim=period]').isDisabled());
  for(const [path,n,pattern] of [['security/1-1-2',4,/等不到/],['send/0-0-2',6,/可以发/],['mesh/0-0-2',3,/已到主节点/]]){
    await page.goto(url+'#stories/'+path);
    const details=page.locator('[data-event-detail]');
    await details.first().waitFor();
    assert.equal(await details.count(),n);
    await details.last()[touch?'tap':'click']();
    assert.match(await page.locator('.event-detail').innerText(),pattern);
    assert.equal(page.url(),url+'#stories/'+path);
    assert.equal(await page.locator('[data-event-detail][aria-pressed=true]').count(),1);
  }
  await page.goto(url+'#stories/upload/0-2-0-1-1');
  assert.doesNotMatch(await page.locator('.flow-map').innerText(),/✓|dBm/);
  await press('[data-story="go-7"]');
  assert.match(await page.locator('.flow-map').innerText(),/✓/);
  assert.match(await page.locator('.story-stage').textContent(),/290 μs[\s\S]*480 μs/);
  await page.goto(url+'#compare/ax,be');
  const panel=page.locator('.common-study');
  await press('.common-study summary');
  const fixed=await page.locator('.study-figure').innerText();
  assert.equal((await panel.innerText()).match(/1201 Mbps/g)?.length,2);
  await panel.locator('[data-common=band]').selectOption('4');
  await press('[data-common=high]');
  assert.match(await panel.innerText(),/320 MHz[\s\S]*4096-QAM/);
  for(const [id,j] of [['users',2],['busy',2],['traffic',1],['signal',2],['streams',0]]){
    const before=await panel.locator('strong').first().innerText();
    await panel.locator('[data-common='+id+']').selectOption(String(j));
    assert.notEqual(await panel.locator('strong').first().innerText(),before,id);
  }
  assert.equal(await page.locator('.study-figure').innerText(),fixed);
  await press('.tech-link');
  await page.waitForSelector('.brief');
  await page.goBack();
  await page.waitForSelector('.common-controls select');
  assert.equal(await page.locator('[data-common=band]').inputValue(),'4');
  await press('[data-explore=differences]');
  await press('[data-action=swap]');
  await page.reload();
  await page.waitForSelector('.common-study[open]');
  assert.equal(page.url(),url+'#compare/be,ax');
  assert.equal(await page.locator('[data-explore=differences]').getAttribute('aria-pressed'),'true');
  assert.ok(await page.locator('[data-common=high]').isChecked());
  assert.deepEqual(await panel.locator('select').evaluateAll(els=>els.map(el=>el.value)),['0','4','2','2','1','2']);
  // A second comparison must have its own inputs, even after navigating back twice.
  await press('.tech-link');
  await page.waitForSelector('.lesson');
  await press('nav [data-page=compare]');
  await page.waitForSelector('.common-study');
  assert.equal(await page.locator('[data-common=band]').inputValue(),'2');
  await press('.common-study summary');
  await page.locator('[data-common=band]').selectOption('1');
  await page.goBack();
  await page.waitForSelector('.lesson');
  await page.goBack();
  await page.waitForSelector('.common-study[open]');
  assert.equal(await page.locator('[data-common=band]').inputValue(),'4');
  await press('.common-study summary');
  await press('.tech-link');
  await page.waitForSelector('.lesson');
  await press('.crumbs a');
  await page.waitForSelector('.common-study');
  assert.equal(await panel.evaluate(el=>el.open),false);
  assert.equal(await page.locator('[data-common=band]').inputValue(),'4');
  for(const key of ['home','mmwave','vehicle','iot']){
    await page.goto(url+'#branches/'+key);
    await page.waitForSelector('.branch-visual');
    const seen=new Set();
    for(const button of await page.locator('[data-setting]').all()){
      await button[touch?'tap':'click']();
      seen.add(await page.locator('.branch-visual svg').evaluate(el=>el.innerHTML.replace(/<text.*?<\/text>/g,'')));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key);
    }
    assert.equal(seen.size,await page.locator('[data-setting]').count(),key);
  }
}

async function checkLinkedExamples(page,touch=false){
  const press=selector=>page.locator(selector).first()[touch?'tap':'click']();
  for(const [hash,expected] of [
    ['stories/roam/1-2-3','8 ms'],['stories/rate/0-0-4','114.7 Mbps'],
    ['stories/find6/2-1-0','漏掉 9'],['stories/upload/0-2-0-1-1','路由器先取得'],
    ['paths/late','单播'],['paths/missing6','扫描范围']
  ]){
    await page.goto(url+'#'+hash);
    await press(hash.startsWith('paths')?'.path-links a':'.story-event a');
    await page.waitForSelector('.example-source');
    assert.ok((await page.locator('.brief-feedback').innerText()).includes(expected),hash);
    await press('.crumbs a');
    await page.waitForURL(url+'#'+hash);
  }
  await page.goto(url+'#paths/slow');
  await press('.path-links a:nth-child(2)');
  await page.waitForSelector('[data-lesson=throughput]');
  assert.match(await page.locator('.brief-feedback').innerText(),/130.9 Mbps/);
  assert.match(page.url(),/512-8-0-100-2/);
  for(const [id,which] of Object.entries({fd:2,upr:2,ft:3,wpa3:1,pspoll:1,uapsd:2,tidmap:2,emlsr:2})){
    await page.goto(url+'#features/'+id);
    await press('[data-readpart=process]');
    const chosen=page.locator('.trail-route [aria-pressed=true]');
    await chosen.waitFor();
    assert.equal(await chosen.getAttribute('data-trail-step'),'0',id);
    await press('[data-readpart=packet]');
    assert.equal(await chosen.getAttribute('data-trail-step'),String(which),id);
    if(id==='fd'){
      await press('.trail-route [data-trail-step="3"]');
      await press('[data-readpart=packet]');
      assert.equal(await chosen.getAttribute('data-trail-step'),'3');
    }
  }
  await page.goto(url+'#features/ofdma');
  await press('[data-star]');
  await page.goto(url+'#features');
  await page.reload();
  await press('.reading-shelf summary');
  await page.waitForSelector('.reading-shelf div:last-child a[href="#features/ofdma"]');
  await press('[data-fold-all]');
  assert.equal(await page.locator('.topic-card:visible').count(),0);
  await page.locator('.catalog-jump select').selectOption('2');
  assert.ok(await page.locator('.topic-card:visible').count());
  await press('.topic-card:visible');
  await press('.crumbs a');
  await page.waitForSelector('.topic-card:visible');
  assert.equal(await page.locator('.topic-grid:visible').count(),1);
  if(await page.locator('[data-explore=list]').getAttribute('aria-pressed')==='true')await press('[data-explore=list]');
  await press('[data-explore=list]');
  await page.goto(url+'#features');
  await page.reload();
  await page.waitForSelector('.catalog.compact');
  if(!touch)return;
  await page.goto(url+'#stories/upload');
  await press('[data-settings-toggle]');
  await press('[data-story=next]');
  assert.equal(await page.locator('.story-settings').isVisible(),false);
  await press('.story-event a');
  await press('.crumbs a');
  await page.waitForSelector('.story-actions');
  assert.equal(await page.locator('.story-settings').isVisible(),false);
  await press('[data-settings-toggle]');
  await page.waitForSelector('.story-settings');
  for(const id of ['ofdm','ofdma','mu','rts','qam64']){
    await page.goto(url+'#features/'+id);
    await press('[data-readpart=lab]');
    for(const part of ['result','controls','diagram']){
      await press('[data-lab-section='+part+']');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.lab,.lab *')&&
        document.activeElement.getBoundingClientRect().top>=85&&document.activeElement.getBoundingClientRect().top<innerHeight),id+' '+part);
    }
  }
}
async function checkReadingReturn(page,touch=false){
  const press=selector=>page.locator(selector).first()[touch?'tap':'click']();
  const wait=selector=>page.locator(selector).first().waitFor();
  const region=async()=>{
    const note=page.locator('.band-note');
    assert.match(await note.innerText(),/中国大陆.*6 GHz.*假设当地允许/);
    assert.equal(await note.locator('a[href^="https://www.miit.gov.cn/"]').count(),2);
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  };
  await page.goto(url+'#features/gen/axe');
  await wait('.gen-intro');
  await region();
  await press('.topic-card[href="#features/band6"]');
  await wait('[data-lesson=band6]');
  await region();
  assert.equal(await page.locator('.lesson h1:focus').count(),1);
  await page.goto(url+'#features/dcm/1-15');
  await wait('.experiment-level[open]');
  assert.equal(page.url(),url+'#features/dcm/1-15');
  assert.equal(await page.locator('.experiment-level>summary:focus').count(),1);
  await page.goto(url+'#paths/missing6');
  await wait('.path-feature');
  await region();
  await press('.primary-story');
  await wait('.story-total');
  await region();
  assert.equal(await page.locator('.story-page>h1:focus').count(),1);
  assert.match(await page.locator('.story-total').innerText(),/未发现/);
  await press('[data-story="pick-0-3"]');
  assert.match(await page.locator('.story-total').innerText(),/等齐信息 63 TU/);
  await press('[data-story="pick-1-2"]');
  assert.match(await page.locator('.story-total').innerText(),/等齐信息 3 TU/);
  await press('.search-btn');
  const input=page.locator('.search-field input');
  await input.fill('什么是 RU');
  await page.locator('.results a').first().focus();
  await page.locator('#panel').evaluate(el=>el.scrollTop=el.scrollHeight);
  await page.keyboard.press('Control+k');
  assert.equal(await input.inputValue(),'什么是 RU');
  assert.ok(await input.evaluate(el=>el===document.activeElement));
  assert.equal(await page.locator('#panel').evaluate(el=>el.scrollTop),0);
  await page.keyboard.press('Meta+k');
  assert.equal(await input.inputValue(),'什么是 RU');
  assert.equal(await page.locator('.results a').first().getAttribute('href'),'#features/ofdma');
  await input.fill('OFDMAA');
  await wait('.results .empty');
  assert.match(await page.locator('.search-hints').innerText(),/OFDMA/);
  await input.fill('OFDMA 有什么用');
  await input.press('Enter');
  await wait('[data-lesson=ofdma]');
  await press('.lesson-heading .term-link[title="解释 RU"]');
  await wait('.term-panel .ru-sample');
  await press('.term-panel [data-action=close]');
  for(const part of ['lab','brief','process','packet','top']){
    await press('[data-readpart="'+part+'"]');
    if(part==='packet'){
      await wait('.trail-reader');
      const y=await page.locator('.trail-reader').evaluate(el=>el.getBoundingClientRect().top);
      assert.ok(y>=35&&y<110,'packet position '+y);
    }
    assert.equal(page.url(),url+'#features/ofdma');
  }
  assert.equal(await page.evaluate(()=>scrollY),0);
  const card='.topic-card[href="#features/throughput"]';
  await page.goto(url+'#features');
  await page.locator(card).evaluate(el=>el.scrollIntoView({block:'center'}));
  const y=await page.evaluate(()=>scrollY);
  assert.ok(y>500);
  for(const back of ['history','crumb']){
    await press(card);
    await wait('[data-lesson=throughput]');
    if(back==='history')await page.goBack();
    else await press('.crumbs a');
    await wait(card);
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y)<3,back+' lost catalog offset');
    assert.ok(await page.locator(card).evaluate(el=>el===document.activeElement));
  }
  for(const hash of ['gen/ax','all/beacon/compact','group/'+await page.evaluate(()=>chapters.ofdma[0])]){
    await page.goto(url+'#features/'+hash);
    const cards=page.locator('.topic-card:visible');
    const ids=await cards.evaluateAll(links=>links.map(a=>a.hash));
    const index=hash==='gen/ax'?ids.indexOf('#features/ofdma'):0;
    await press('.topic-card[href="'+ids[index]+'"]');
    await wait('.lesson-nav');
    assert.equal(await page.locator('.lesson-nav a').last().getAttribute('href'),ids[index+1]);
    await press('.lesson-nav a:last-child');
    await wait('[data-lesson="'+ids[index+1].split('/')[1]+'"]');
    assert.equal(await page.locator('.lesson-nav a').first().getAttribute('href'),ids[index]);
    await press('.crumbs a');
    await wait('.catalog');
    assert.equal(page.url(),url+'#features/'+hash);
  }
  for(const [route,choice,link] of [['branches/iot','[data-use="1"]','.branch-topic a'],['compare/ax,be','[data-explore=differences]','.tech-link']]){
    await page.goto(url+'#'+route);
    await press(choice);
    await press('[data-setting="2"]');
    for(const back of ['history','crumb']){
      await press(link);
      await wait('.lesson');
      if(back==='history')await page.goBack();
      else await press('.crumbs a');
      await wait(choice);
      assert.equal(await page.locator('[data-setting="2"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator(choice).getAttribute('aria-pressed'),'true',route+' '+back);
    }
  }
}

async function checkLessonRetry(browser){
  for(const failed of ['csma.js','radio.css']){
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    const errors=[],requests=[];
    page.setDefaultTimeout(6500);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>requests.push(request.url().split('/').at(-1)));
    await page.route('**/'+failed,route=>route.abort(),{times:1});
    await page.goto(url+'#features');
    await page.locator('.topic-card[href="#features/ofdma"]').press('Enter');
    const alert=page.locator('#app [role=alert]');
    assert.ok((await alert.innerText()).includes(failed));
    const retry=page.locator('[data-action=retryLesson]');
    assert.ok(await retry.evaluate(el=>el===document.activeElement));
    if(failed==='csma.js'){
      assert.ok(!requests.includes('rts.js'),'dependent script ran without csma.js');
      await retry.press('Enter');
      await page.waitForSelector('[data-lesson=ofdma]');
      await page.locator('.crumbs a').first().click();
      await page.waitForSelector('.topic-card[href="#features/ofdma"]:focus');
    }else{
      await page.goto(url+'#features');
      await page.waitForSelector('.catalog');
    }
    await page.locator('.topic-card[href="#features/rts"]').click();
    await page.waitForSelector('[data-lesson=rts]');
    const files=await page.evaluate(()=>[...document.querySelectorAll('template[data-lesson-assets]')]
      .flatMap(t=>[...t.content.children].map(el=>el.getAttribute('src')||el.getAttribute('href'))));
    for(const path of files){
      const name=path.split('/').at(-1);
      assert.equal(requests.filter(f=>f===name).length,name===failed?2:1,name);
    }
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('link[rel=stylesheet]')]
      .map(el=>el.getAttribute('href')).filter(href=>href.startsWith('src/labs/'))),files.filter(f=>f.startsWith('src/labs/')&&f.endsWith('.css')));
    assert.deepEqual(errors,[]);
    await page.close();
  }
}

async function check() {
  const browser=await chromium.launch({headless:true,channel:process.env.PW_CHANNEL||undefined});
  try {
    await checkLessonRetry(browser);
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(6500);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())});
    const find=selector=>page.locator(selector).first();
    const click=selector=>find(selector).click();
    const ready=selector=>find(selector).waitFor({state:'visible'});
    const expand=async(selector)=>{if(!await find(selector).evaluate(e=>e.open))await click(selector+'>summary')};
    const open=async(hash,selector)=>{
      await page.goto(url+'#features'+hash);
      await find(selector).waitFor({state:'attached'});
      if(await page.locator('.lesson').count()){
        await expand('.experiment-level');
        await expand('.evidence-level');
      }
      await ready(selector);
    };
    const requested=[];
    page.on('request',request=>requested.push(request.url().split('/').at(-1)));
    await page.goto(url+'#stories/upload');
    await ready('.story-stage');
    assert.ok(!requested.some(f=>['trails.js','studio.js','packet-pdml.js'].includes(f)));
    await page.goto(url+'#features/cfo');
    await ready('[data-lesson=cfo]');
    await expand('.evidence-level');
    await ready('.trail-route [data-trail-step="0"]');
    await page.goto(url+'#features/twt');
    await ready('[data-lesson=twt]');
    assert.ok(!requested.some(f=>/^(router|devices)\.(png|webp)$|packet-pdml/.test(f)));
    await click('[data-brief-compare]');
    await ready('.brief-compare [href="#features/tim"]');
    await ready('.brief-compare [href="#features/uapsd"]');
    await click('[data-concept=twt]');
    await click('.brief-compare [href="#features/rtwt"]');
    await ready('[data-lesson=rtwt]');
    await click('.search-btn');
    await find('.search-field input').fill('FILS 和 UPR 的区别');
    await page.keyboard.press('Enter');
    await ready('.brief-compare [href="#features/upr"]');
    await click('.brief-compare [href="#features/fd"]');
    await ready('[data-lesson=fd]');
    assert.ok(!requested.includes('packet-pdml.js'));
    await expand('.evidence-level');
    await ready('.trail-route [data-trail-step="0"][aria-pressed="true"]');
    await ready('.discovery-reader .wire-inspector');
    await page.goto(url+'#features/fec');
    await ready('[data-lesson=fec]');
    await expand('.evidence-level');
    await ready('.trail-route [data-trail-step="0"][aria-pressed="true"]');
    assert.equal(requested.filter(f=>f==='packet-pdml.js').length,1);
    await checkStarter(page);
    await checkStories(page);
    await checkReadingReturn(page);
    await checkLinkedExamples(page);
    await checkLearningScenes(page);
    await checkCsaStart(page);
    await checkEvidence(page);
    await checkGuidedLessons(page);
    await checkScenarioTables(page);
    await checkTrailPosition(page);
    for(const id of ['uhr','mapc']){
      await open('/'+id,'.draft-notice');
      assert.match(await find('.draft-notice').innerText(),/草案/);
    }
    await open('','.catalog');
    const keys=await page.evaluate(()=>courseOrder);
    for(const id of ['uhr','mapc'])assert.match(await find('.topic-card[href="#features/'+id+'"]').innerText(),/草案/);
    const targets=Array.from(checkInventory().keys());
    for (const width of [320,390,768,960,961,1366]) {
      await page.setViewportSize({width,height:940});
      const issues=await page.evaluate(targets=>{
        const failed=[],lessonDrawings=new Map();
        const check=routeName=>{
          if(document.body.scrollWidth>innerWidth+1) failed.push([routeName,'body']);
          if(/undefined|NaN/.test(document.body.innerText)) failed.push([routeName,'invalid text']);
          const content=document.querySelectorAll('.lesson,.lesson-title,.lab,.catalog,.path-select button,.path-links a,.case-panel,.case-panel *:not(svg *),.sample-evidence,.wire-grid');
          for (const el of content) {
            if(el.clientWidth&&el.scrollWidth>el.clientWidth+2) {
              failed.push([routeName,el.className||el.tagName,el.scrollWidth,el.clientWidth]);
              break;
            }
          }
        };
        for(const id of courseOrder) {
          history.replaceState(null,'','#features/'+id);
          route();
          if(!document.querySelector('.lesson[data-lesson="'+id+'"] .lab'))failed.push([id,'lesson missing']);
          const quick=document.querySelector('.brief'),labBefore=JSON.stringify(labState),urlBefore=location.hash;
          const options=quick.querySelectorAll('[data-brief]'),answers=new Set();
          const limit=innerWidth===320?720:innerWidth===390?844:innerWidth===1366?768:innerHeight;
          if(quick.querySelector('.brief-feedback strong').getBoundingClientRect().bottom+scrollY>limit)
            failed.push([id,'initial result below fold']);
          if(document.querySelector('.lesson-level[open]')||options.length<2)failed.push([id,'layers']);
          for(const button of options) {
            button.click();
            answers.add(quick.querySelector('.brief-feedback').innerText);
            if(button.getAttribute('aria-pressed')!=='true'||quick.querySelectorAll('[aria-pressed=true]').length!==1)failed.push([id,'selection']);
            for(const el of quick.querySelectorAll('*:not(svg *)')){
              if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)failed.push([id,el.tagName,el.innerText]);
            }
            if(!quick.querySelector('.brief-board').innerText||/undefined|NaN/.test(quick.innerHTML))failed.push([id,'drawing']);
          }
          if(id==='ofdma'){
            const rounds=[...quick.querySelectorAll('.spectrum-pair')];
            const [a,b,c]=[...rounds[3].children].map(el=>el.getBoundingClientRect().width);
            if(rounds.length!==4||rounds.slice(0,3).some(row=>row.firstElementChild.offsetWidth<row.clientWidth-1)
              ||Math.abs(a-c)>1||Math.abs(a/b-106/26)>.05)failed.push([id,'RU proportions',a,b,c]);
          }
          if(id==='mesh'){
            const sender=quick.querySelector('.relay-chart tr:nth-child(2) .relay-source');
            if(sender.offsetHeight>parseFloat(getComputedStyle(sender).lineHeight)*2+3)failed.push([id,'wrapped sender']);
          }
          if(answers.size!==options.length||location.hash!==urlBefore||JSON.stringify(labState)!==labBefore)failed.push([id,'independent controls']);
          quick.querySelector('[data-brief-compare]').click();
          if(!panel.open||!panel.querySelector('.brief-compare')||panel.scrollWidth>panel.clientWidth+1)failed.push([id,'concept comparison']);
          panel.close();
          quick.querySelector('details').open=true;
          document.querySelectorAll('.lesson-level').forEach(e=>e.open=true);
          if(document.querySelector('[data-jump-trail]')&&!document.querySelector('.protocol-trail .trail-detail'))failed.push([id,'walkthrough missing']);
          const trail=document.querySelector('.protocol-trail');
          if(trail){
            if(trail.querySelector('.trail-route [aria-pressed=true]')?.dataset.trailStep!=='0')failed.push([id,'initial step']);
            // A local action like listing PSCs has a highlighted row but no frame chip.
            const firstRow=trail.querySelector('.trail-seq .seq-row');
            if(firstRow&&!firstRow.classList.contains('on'))failed.push([id,'initial sequence row']);
            if(!trail.querySelector('[data-trail-move="-1"]:disabled')||
              trail.querySelector('.trail-detail p').textContent!==trailModel(id).steps[0].note)failed.push([id,'initial detail']);
          }
          for(const group of document.querySelectorAll('.csa-stages,.lab .steps,.lab .trail-seq,.radio-steps')){
            if(group.querySelector('[aria-pressed=true]')?.dataset.value!=='0')failed.push([id,'initial lab step',group.className]);
          }
          if(['csa','ampdu','bss','roam','twt'].includes(id)&&document.querySelector('.extra-wire [data-variant][aria-pressed=true]')?.dataset.variant!=='0')failed.push([id,'initial packet']);
          if(['csma','rts'].includes(id)&&document.querySelector('.csma-play input').value!=='0')failed.push([id,'initial playback']);
          const drawing=selector=>document.querySelector(selector+' svg[aria-hidden=true]')?.innerHTML;
          if(!drawing('.lesson-title'))failed.push([id,'lesson icon']);
          const trailIcon=drawing('.protocol-trail h3');
          if(trailIcon&&drawing('.lesson-title')!==trailIcon)failed.push([id,'topic icon']);
          lessonDrawings.set(id,drawing('.lesson-title'));
          // Step buttons carry icons; the sequence-diagram chips are plain labels and stay exempt.
          for(const node of document.querySelectorAll('.trail-route [data-trail-step],.case-takeaway,.case-sources a,.trail-focus')){
            if(!node.querySelector('svg[aria-hidden=true]'))failed.push([id,'missing icon',node.textContent]);
          }
          for(const a of document.querySelectorAll('a[href*="github.com/"],a[href*="android.googlesource.com/"]')){
            if(a.hash&&!targets.includes(a.href)) failed.push([id,'unknown source',a.href]);
          }
          document.querySelector('.sample-evidence').open=true;
          document.querySelectorAll('.case-extension,.extra-wire,.sample-wire,.wire-raw,.wire-table').forEach(node=>node.open=true);
          check(id);
          if(Object.hasOwn(extraLessons,id)){
            const item=extraLessons[id],root=document.querySelector('.lesson');
            if(!root.querySelector('.protocol-trail').innerText.includes(item.basis))failed.push([id,'basis']);
            const use=s=>root.querySelector(s).click();
            const advanced=s=>root.querySelector('.lab '+s);
            const probe=(i,part)=>{
              const section=root.querySelector(part);
              for(const el of section.querySelectorAll('button,.trial-scale strong,.trial-scale span,td,th,.readings dd,.lesson-math,.ledger-title,.trail-detail')){
                if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)failed.push([id,i,part,el.innerText.slice(0,50)]);
              }
              if(document.body.scrollWidth>innerWidth+1||/undefined|NaN|Infinity/.test(section.innerText))failed.push([id,i,part]);
            };
            if(item.trial){
              const math=advanced('.lab-derivation');
              if(!math||math.open)failed.push([id,'derivation default']);
              else math.querySelector('summary').click();
            }
            for(const i of item.options.keys()){
              use('.lab [data-choice=variant][data-value="'+i+'"]');
              const slider=advanced('input[data-adjust=setting]');
              const inactive=item.inactive?.(i);
              const options=[...root.querySelectorAll('.lab [data-adjust=setting],.lab [data-choice=setting]')];
              if(!options.length||options.some(el=>el.matches(':disabled')!==!!inactive))failed.push([id,'disabled',i]);
              if(inactive){
                if(advanced('.lesson-inactive p')?.textContent!==inactive)failed.push([id,'reason',i]);
                probe(i,'.lab');
              }else for(const j of item.range?[slider.min,slider.max]:item.values.keys()){
                if(slider){
                  slider.value=j;
                  slider.dispatchEvent(new Event('input',{bubbles:true}));
                  if(!slider.isConnected)failed.push([id,'lost slider']);
                }else if(id==='dcm'&&j>=3){
                  for(let k=0;k<4;k++)if((dcmMasks[pick('setting',0)]^dcmMasks[j])&(1<<k))use('.lab [data-tone="'+k+'"]');
                  if(labState.setting!==j)failed.push([id,'mask',j]);
                }else use('.lab [data-choice=setting][data-value="'+j+'"]');
                probe(i,'.lab');
                const m=item.run(i,Number(j)),view=item.trial?.(i,Number(j),m)??m;
                if(!advanced('.conclusion').innerText.includes(view.result))failed.push([id,'result',i,j]);
                if(item.trial&&(!advanced('.lab-derivation[open]')||!advanced('.lesson-chart')?.innerText.includes(view.label)))failed.push([id,'lab',i,j]);
              }
              const saved=JSON.stringify(labState);
              if(id!=='fec')use('[data-trail-condition="'+i+'"]');
              const t=trailModel(id,{condition:i});
              for(const [n,step] of t.steps.entries()){
                use('[data-trail-step="'+n+'"]');
                if(root.querySelector('.trail-detail p').textContent!==step.note) failed.push([id,'step',i,n]);
                const inspect=root.querySelector('[data-trail-inspect]');
                if(!!inspect!==!!step.frame)failed.push([id,'inspection',i,n]);
                if(inspect&&[320,1366].includes(innerWidth)){
                  inspect.click();
                  if(root.querySelector('.trail-reader select')?.value!==step.key)failed.push([id,'packet',i,n]);
                  // Rendering replaces the button along with the inspector.
                  use('[data-trail-inspect]');
                  if(root.querySelector('.trail-reader'))failed.push([id,'collapse',i,n]);
                }
                probe(i,'.protocol-trail');
              }
              if(saved!==JSON.stringify(labState))failed.push([id,'state leak']);
            }
            use('[data-reset]');
            if(location.hash!=='#features/'+id)failed.push([id,'reset link']);
          }
          for(const old of document.querySelectorAll('[data-variant]')) {
            document.querySelector('[data-variant="'+old.dataset.variant+'"]').click();
            check(id);
          }
        }
        for(const path of ['','/all/compact',...generationKeys.map(key=>'/gen/'+key)]){
          history.replaceState(null,'','#features'+path);
          route();
          check(path);
          const cards=document.querySelectorAll('.topic-card');
          if(cards.length!==catalogIds(readCatalog(location.hash)).length)failed.push([path,'card count']);
          for(const card of cards){
            const id=card.hash.split('/')[1],title=card.querySelector('strong');
            const svg=title.querySelector('svg[aria-hidden=true]');
            if(!svg?.getBoundingClientRect().width||svg.innerHTML!==lessonDrawings.get(id))failed.push([path,id,'card icon']);
            if(title.textContent!==features[id][0]||title.scrollWidth>title.clientWidth+1)failed.push([path,id,'card title']);
          }
        }
        for(const id of scenarioIds){
          history.replaceState(null,'','#features/path/'+id);
          route();
          check(id);
          const links=document.querySelectorAll('.path-links a');
          if(links.length!==studyPaths[scenarioIds.indexOf(id)][3].length)failed.push([id,'scenario links missing']);
          if(!document.querySelector('.catalog-help[href="#paths/'+id+'"]'))failed.push([id,'scenario entry']);
          for(const n of [0,1,2]){
            history.replaceState(null,'',scenarioHash(id,n));route();check(id+'/'+n);
            const targets=Array.from(document.querySelectorAll('.route-answer .path-links a'),a=>a.hash.split('/')[1]);
            if(targets.join(' ')!==scenarios[id].branches[n].topics)failed.push([id,n,'wrong branch']);
          }
        }
        return failed;
      },targets);
      assert.deepEqual(issues,[],JSON.stringify([width,issues.slice(0,4)]));
    }
    // Reset the document after the synchronous route stress test.
    await page.reload();
    for (const width of [390,1366]) {
      await page.setViewportSize({width,height:940});
      // The numbered route must stay intact across chapter boundaries, even at
      // Throughput (last topic in the global order but not necessarily in a path).
      const routes=await page.evaluate(()=>studyPaths.map(([, , ,ids],i)=>[scenarioIds[i],ids]));
      for(const [path,ids] of routes){
        const origin='/path/'+path;
        await open(origin,'.path-links');
        await click('.path-links a');
        for(const [i,id] of ids.entries()){
          await ready('[data-lesson="'+id+'"]');
          const nav=await page.locator('.lesson-nav a').evaluateAll(links=>links.map(a=>a.hash));
          const route='#features'+origin;
          assert.equal(await find('.crumbs a').getAttribute('href'),route);
          assert.equal(await find('.crumbs span').innerText(),'路径 '+String(i+1).padStart(2,'0')+' / '+String(ids.length).padStart(2,'0'));
          if(i)assert.equal(nav[0].split('/')[1],ids[i-1]);
          else assert.equal(nav[0],route);
          if(i+1<ids.length)assert.equal(nav[1].split('/')[1],ids[i+1]);
          else assert.equal(nav[1],route);
          await page.locator('.lesson-nav a').last().click();
        }
        await ready('.catalog');
        assert.equal(page.url(),url+'#features'+origin);
      }
      await open('/path/users','.path-links');
      await page.locator('.path-links a').nth(1).press('Enter');
      await ready('[data-lesson=ofdma]');
      assert.equal(await page.locator('.lesson-level[open]').count(),0);
      await find('[data-brief="0"]').press('Space');
      assert.match(await find('.brief-feedback').innerText(),/3 轮/);
      assert.equal(await page.locator('[data-brief="0"]:focus').count(),1);
      await click('[data-brief-compare]');
      await click('.brief-compare a[href="#features/mu"]');
      await ready('[data-lesson=mu]');
      await page.reload();
      await ready('[data-lesson=mu]');
      assert.match(await find('.crumbs span').innerText(),/路径 03/);
      await page.goBack();
      await ready('[data-lesson=ofdma]');
      assert.match(await find('.crumbs span').innerText(),/路径 02/);
      await click('.search-btn');
      await find('.search-field input').fill('隔墙网速慢');
      await page.keyboard.press('Enter');
      await ready('.path-links a[href="#features/mcs"]');
      assert.equal(page.url(),url+'#paths/signal');
      await open('/path/signal','.topic-card');
      await click('.topic-card[href="#features/mcs"]');
      await ready('[data-lesson=mcs]');
      assert.doesNotMatch(await find('.crumbs span').innerText(),/路径/);
      await click('.search-btn');
      await click('.search-hints button');
      await page.keyboard.press('Enter');
      await ready('.path-links');
      assert.equal(page.url(),url+'#paths/slow');
      await click('.path-links a');
      await ready('[data-lesson=phy]');
      await expand('.experiment-level');
      await click('.lab [data-choice=bw][data-value="40"]');
      await page.locator('.lesson-nav a').last().click();
      await ready('[data-lesson=throughput]');
      assert.equal(await page.evaluate(()=>trafficLink(labState).bw),40);
      await page.reload();
      assert.match(await find('.crumbs span').innerText(),/路径 02/);
      await page.goto(url+'#features/blockack/512-4-68-4092-0');
      await ready('.experiment-level[open] .tx-fold>summary');
      assert.equal(await find('.tx-ruler').isVisible(),false);
      assert.equal(await page.locator('.evidence-level[open]').count(),0);
      await click('.brief [data-brief="0"]');
      assert.equal(await page.evaluate(()=>labState.ssn),4092);
      await open('/budget','.lesson-chart');
      await click('[data-studio=pin]');
      await find('.lab [data-choice=secondary][data-value="0"]').press('Enter');
      await find('[data-adjust=setting]').press('ArrowRight');
      assert.equal(page.url(),url+'#features/budget/0-93-0');
      assert.equal(await find('[data-adjust=setting]').evaluate(el=>el===document.activeElement),true);
      await click('[data-studio=restore]');
      assert.equal(page.url(),url+'#features/budget');
      await click('.lab [data-reset]');
      assert.equal(await find('.studio-ref').isVisible(),false);
      await page.goto(url+'#features/mesh/1-1');
      await ready('[data-lesson=mesh] .experiment-level[open] .lesson-chart');
      assert.match(await find('.lab .conclusion').innerText(),/9 毫秒/);
      await page.reload();
      assert.match(await find('.lab .conclusion').innerText(),/9 毫秒/);
      await click('.search-btn');
      await find('.search-field input').fill('扫码配网');
      await page.keyboard.press('Enter');
      await ready('[data-lesson=dpp]');
      await expand('.evidence-level');
      await click('.trail-route [data-trail-step="1"]');
      await find('[data-trail-inspect]').press('Enter');
      assert.equal(await find('.trail-reader select').inputValue(),'dppType');
      await open('/ofdm','.milestones');
      for(const key of ['ab','g','n','ac','ax','axe','be']){
        const link=find('.milestones a[href="#timeline/'+key+'"]');
        if(width===390) await link.click();
        else await link.press('Enter');
        await ready('[data-era="'+key+'"][aria-pressed=true]');
        await page.goBack();
        await ready('[data-lesson=ofdm]');
        await expand('.evidence-level');
        await ready('[data-lesson=ofdm] .milestones');
      }
      await open('','.catalog');
      await click('.gen-select a[href="#features/gen/ax"]');
      await ready('.gen-intro');
      await click('[data-library="beacon"]');
      await click('[data-explore="list"]');
      const filtered=page.url();
      assert.match(filtered,/#features\/gen\/ax\/beacon\/compact$/);
      const visible=()=>page.locator('.topic-card:visible').count();
      const expected=await page.evaluate(()=>catalogIds({gen:'ax'}).filter(id=>beaconTopics.has(id)).length);
      assert.equal(await visible(),expected);
      for(const back of ['breadcrumb','browser']){
        await click('.topic-card[href="#features/ofdma"] strong svg');
        await ready('[data-lesson=ofdma]');
        assert.equal(page.url(),url+'#features/ofdma');
        if(back==='breadcrumb') await click('.crumbs a');
        else await page.goBack();
        await ready('.catalog.compact');
        assert.equal(page.url(),filtered);
        assert.equal(await visible(),expected);
      }
      await page.reload();
      await ready('.catalog.compact');
      assert.equal(await visible(),expected);
      await open('/group/resource','.topic-card[href="#features/ofdma"]');
      await click('.topic-card[href="#features/ofdma"]');
      await ready('[data-lesson=ofdma]');
      await open('','.catalog');
      await click('.catalog-heading [data-action=search]');
      await find('.search-field input').fill('OFDMA');
      await page.keyboard.press('Enter');
      await ready('[data-lesson=ofdma]');
      assert.equal(page.url(),url+'#features/ofdma');
      await open('/path/slow','.path-links');
      await click('.path-links a');
      await ready('[data-lesson=phy]');
      await expand('.experiment-level');
      await ready('.phy-speed');
      await click('.phy-to-throughput');
      await ready('[data-lesson=throughput]');
      assert.equal(await page.evaluate(()=>linkKey(trafficLink(labState))),'6-80-11-2-0.8');
      await open('/path/roam','.path-links');
      await click('.path-links a');
      await ready('[data-lesson=roam]');
      await expand('.evidence-level');
      await click('[data-jump-case]');
      await click('[data-example="ft"][data-value="2"]');
      assert.match(await find('.example-stats').innerText(),/79 ms/);
      await click('[data-jump-wire]');
      await ready('.extra-wire[open] .decode-tree');
      assert.equal(await page.locator('.extra-wire .wire-raw[open]').count(),0);
      await find('[data-variant="4"]').press('Enter');
      assert.match(await find('.wire-outcome').innerText(),/状态 7/);
      assert.equal(await page.locator('[data-variant="4"]:focus').count(),1);
      await click('[data-variant="8"]');
      assert.match(await find('.extra-wire [data-pick][aria-pressed=true]').innerText(),/Status code/i);
      await click('.extra-wire .wire-raw>summary');
      assert.equal(await find('.wire-explain h4').innerText(),'Status Code');
      const tree='.extra-wire .decode-tree', chosen=()=>find(tree+' [data-pick][aria-pressed=true]').getAttribute('data-pick');
      await open('/pmf','[data-jump-wire]');
      await click('[data-jump-wire]');
      assert.equal(await chosen(),'pmf-0');
      const moreFields=find('.extra-wire [data-tree-more]');
      const additional=page.locator(tree+' .decode-readout').filter({hasText:'RSN Pre-Auth capabilities'}).first();
      assert.equal(await additional.isVisible(),false);
      await moreFields.check();
      assert.ok(await additional.isVisible());
      assert.match(await find('.extra-wire .decode-note:visible').innerText(),/必须支持管理帧保护/);
      await click('[data-variant="1"]');
      assert.equal(await find(tree+' [data-pick="pmf-0"] del').textContent(),'Required');
      assert.equal(await find(tree+' [data-pick="pmf-0"] strong').textContent(),'Not required');
      await find(tree+' [data-pick="pmf-1"]').press('Enter');
      assert.equal(await chosen(),'pmf-1');
      assert.ok(await moreFields.isChecked());
      assert.equal(await page.locator(tree+' [data-pick="pmf-1"]:focus').count(),1);
      await moreFields.uncheck();
      assert.equal(await additional.isVisible(),false);
      const note=find('.extra-wire .decode-note:visible');
      assert.match(await note.innerText(),/wlan\.rsn\.capabilities\.mfpc/);
      assert.equal(await note.evaluate(n=>!!n.closest('.decode-inline')),width===390);
      await click('.extra-wire .decode-note:visible .wire-proof');
      assert.match(await find('.extra-wire .bit-match').innerText(),/B7/);
      await click('.extra-wire [data-byte="38"]');
      assert.equal(await chosen(),'identifier');
      await click('.extra-wire [data-return-tree]');
      assert.equal(await page.locator(tree+' [data-pick="identifier"]:focus').count(),1);
      await click('.extra-wire .wire-table>summary');
      await click('.extra-wire .wire-table [data-field="pairCipher"]');
      assert.equal(await chosen(),'pairCipher');
      assert.ok(await find('.extra-wire .wire-table').evaluate(el=>el.open));
      await open('/blockack','[data-jump-wire]');
      await click('[data-jump-wire]');
      assert.equal(await chosen(),'bitmap-2');
      await click('[data-variant="3"]');
      assert.equal(await page.locator('.extra-wire .wire-inspector').count(),0);
      await click('[data-variant="0"]');
      assert.equal(await chosen(),'bitmap');
      await open('/csa','[data-jump-wire]');
      await click('[data-jump-wire]');
      await click('[data-variant="3"]');
      assert.match(await note.innerText(),/随时可能切换/);
      await click('[data-variant="0"]');
      assert.equal(await page.locator(tree+' [data-field="count"]').count(),0);
      assert.match(await find('.extra-wire .case-takeaway').innerText(),/不含 CSA/);
      await open('/mlo','[data-jump-wire]');
      await click('[data-jump-wire]');
      await click('[data-variant="2"]');
      assert.match(await find('.extra-wire [data-pick][aria-pressed=true]').innerText(),/Multi-Link Control/);
      await click('.extra-wire .wire-raw>summary');
      assert.equal(await find('.wire-explain h4').innerText(),'Multi-Link Control');
      await click('[data-variant="3"]');
      assert.equal(await find('.wire-explain h4').innerText(),'EML Capabilities');
      await open('/ofdma','[data-jump-wire]');
      await click('[data-jump-wire]');
      await click('[data-variant="1"]');
      await click('.extra-wire .wire-proof:visible');
      await find('.extra-wire [data-byte="33"]').press('Space');
      assert.equal(await page.locator('[data-byte="33"][aria-current=true]:focus').count(),1);
      assert.equal((await page.locator('.extra-wire .wire-bits b').allTextContents()).join(''),'00000100');
      await find('.extra-wire [aria-label="下一字段"]').press('Enter');
      assert.equal(await page.locator('.extra-wire [aria-label="下一字段"]:focus').count(),1);
      await open('/edca','[data-jump-wire]');
      await click('[data-jump-wire]');
      await ready('.sample-wire[open] .decode-tree');
      await click('.sample-wire .wire-raw>summary');
      await ready('.sample-wire[open] .wire-hex');
      await open('/fd','.discovery-reader');
      const waits=()=>page.locator('.lab .readings dd').allTextContents();
      assert.equal(await page.locator('.discovery-path li').count(),5);
      assert.deepEqual(await waits(),['3 TU','60 TU','64.512 ms']);
      await click('[data-brief="1"]');
      assert.equal(await page.locator('.discovery-path li').count(),4);
      assert.deepEqual(await waits(),['3 TU','60 TU','64.512 ms']);
      await click('[data-brief="0"]');
      await click('.lab [data-choice=mode][data-value="2"]');
      assert.deepEqual(await waits(),['3 TU','0 TU','3.072 ms']);
      assert.match(await find('.discovery-reader h3').innerText(),/40 TU.*UPR/);
      await find('.lab [data-adjust=arrival]').fill('81');
      assert.deepEqual(await waits(),['19 TU','0 TU','19.456 ms']);
      assert.match(await find('.discovery-reader h3').innerText(),/100 TU.*Beacon/);
      await click('.lab [data-reset]');
      assert.deepEqual(await waits(),['3 TU','60 TU','64.512 ms']);
      await click('[data-jump-wire]');
      await click('.discovery-reader .wire-raw>summary');
      await click('[data-byte="27"]');
      assert.equal((await page.locator('.wire-bits b').allTextContents()).join(''),'00011000');
      await click('[data-tick="60"]');
      assert.match(await find('.discovery-reader h3').innerText(),/60 TU/);
      assert.deepEqual(await waits(),['3 TU','60 TU','64.512 ms']);
      await click('[data-bit="11"]');
      assert.equal(await find('.wire-explain code').innerText(),'63 10');
      await click('[data-bit="6"]');
      await click('[data-byte="44"]');
      assert.equal(await find('.wire-explain code').innerText(),'02');
      await find('[data-wire-select]').selectOption('control');
      assert.equal(await find('.wire-explain code').innerText(),'25 10');
      await click('[data-reset]');
      assert.equal(await page.locator('[data-byte]').count(),50);
      await open('/upr','.discovery-reader');
      assert.equal(await page.locator('.discovery-path li').count(),4);
      assert.deepEqual(await waits(),['3 TU','0 TU','3.072 ms']);
      assert.equal(await page.locator('.trail-seq .seq-row.msg').count(),2);
      await click('.trail-route [data-trail-step="4"]');
      assert.match(await find('.trail-detail').innerText(),/不必等下一次信标/);
      await click('[data-trail-condition="0"]');
      assert.equal(await page.locator('.trail-seq .seq-row.msg').count(),4);
      await click('[data-trail-condition="1"]');
      await click('.discovery-reader .wire-raw>summary');
      await click('[data-byte="63"]');
      assert.equal(await find('.wire-explain code').innerText(),'00 0f ac 08');
      await click('.wire-hint summary');
      await click('[data-hint="0"]');
      assert.match(await find('.wire-hint details[open]').innerText(),/无字节可查/);
      await click('[data-trace="1"]');
      assert.match(await find('.probe-evidence strong').innerText(),/20 TU → 40 TU → 60 TU → 80 TU/);
      await click('[data-trace="2"]');
      assert.match(await find('.probe-evidence strong').innerText(),/Probe Request/);
      assert.equal(await find('.wire-explain code').innerText(),'00 0f ac 08');
      assert.equal(await page.locator('[data-byte="63"][aria-current=true]').count(),1);
      await open('/802.11mc','[data-lesson=ftm]');
      await click('.ftm-sample>summary');
      assert.match(await find('.ftm-sample').innerText(),/10、6、12/);
      await click('.ftm-octet [data-choice=responder]');
      assert.equal(await find('.ftm-sample').evaluate(el=>el.open),true);
      await open('/blockack/512-4-68-4092-0','.tx-fold>summary');
      await click('.tx-fold>summary');
      await click('.tx-ruler [data-tx="3"]');
      assert.match(await find('.agg-detail p').innerText(),/b2 对应序列号 2/);
      const enterTrail=async id=>{
        await open('/'+id,'[data-lesson="'+id+'"] [data-jump-trail]');
        await click('[data-jump-trail]');
        await ready('.protocol-trail .trail-detail');
      };
      // Inspect the relevant event explicitly, independently of the initial step.
      const step=label=>page.locator('.trail-route [data-trail-step]').filter({hasText:label}).click();
      const selected=()=>find('.trail-reader select').inputValue();
      const detail=()=>find('.trail-detail').innerText();
      const takeaway=()=>find('.protocol-trail .case-takeaway').innerText();
      await enterTrail('rsn');
      await step('看选择');
      assert.match(await detail(),/802\.1X/);
      await open('/dot1x','.protocol-trail');
      await click('[data-trail-mode="1"]');
      await step('M1');
      const roleIcons=()=>page.locator('.trail-stamp b svg').evaluateAll(nodes=>nodes.map(svg=>svg.innerHTML));
      const downlink=await roleIcons();
      assert.equal(downlink.length,2);
      assert.notEqual(downlink[0],downlink[1]);
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'info');
      await click('.trail-reader .wire-raw>summary');
      assert.match(await find('.trail-reader .wire-bits').innerText(),/0x8a/);
      await find('[data-trail-move="1"]').press('Enter');
      assert.deepEqual(await roleIcons(),downlink.reverse());
      assert.equal(await page.locator('[data-trail-move="1"]:focus').count(),1);
      assert.match(await detail(),/沿用 M1/);
      await find('.trail-reader select').selectOption('fcs');
      assert.ok(await find('.trail-reader .wire-hex').evaluate(box=>{
        const b=box.getBoundingClientRect(),cell=box.querySelector('[aria-current=true]').getBoundingClientRect();
        return cell.top>=b.top&&cell.bottom<=b.bottom;
      }));
      await click('[data-trail-condition="1"]');
      await step('等待超时');
      assert.match(await detail(),/未见 M4/);
      assert.equal(await page.locator('.interrupted[aria-pressed=true][aria-label*="异常"] svg').count(),1);
      assert.equal(await page.locator('.protocol-trail .field-position').count(),0);
      assert.equal((await page.locator('[data-trail-mode]').allInnerTexts()).join(','),'按条件追踪,企业接入报文');
      await enterTrail('pmf');
      await click('[data-trail-condition="1"]');
      await step('解除认证');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'mmie');
      await click('[data-trail-reset]');
      assert.equal(await page.locator('.trail-reader').count(),0);
      assert.equal(page.url(),url+'#features/pmf');
      await enterTrail('ampdu');
      await click('[data-trail-condition="2"]');
      await step('找边界');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'crc1');
      assert.match(await detail(),/偏移 80/);
      await click('[data-trail-mode="2"]');
      assert.equal(await find('.trail-route [aria-pressed=true]').getAttribute('data-trail-step'),'0');
      await step('找边界');
      assert.equal(await selected(),'crc0');
      assert.match(await takeaway(),/补发 71 B/);
      await enterTrail('blockack');
      await click('[data-trail-mode="1"]');
      await step('找位');
      await click('[data-trail-inspect]');
      assert.equal(await find('.trail-reader [aria-current=true]').getAttribute('data-byte'),'28');
      assert.equal(await page.locator('.trail-reader [data-branch^="seq-map0-"][open]').count(),1);
      assert.equal(await find('.trail-reader [data-pick][aria-pressed=true]').getAttribute('data-pick'),'map0-70');
      await enterTrail('ofdma');
      await click('[data-trail-condition="1"]');
      await step('B 未发送');
      assert.match(await detail(),/未收到 Trigger/);
      await click('[data-trail-condition="2"]');
      await step('HE TB · B');
      assert.match(await detail(),/FCS 错误/);
      await enterTrail('wpa3');
      await step('终端提交');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'saeGroup');
      assert.match(await find('.trail-reader .decode-tree').innerText(),/SAE Message Type: Commit \(1\)/);
      await click('[data-trail-step="2"]');
      assert.equal(await selected(),'element');
      await click('[data-trail-step="3"]');
      assert.equal(await selected(),'sendConfirm');
      await click('[data-trail-step="4"]');
      assert.equal(await selected(),'confirm');
      assert.match(await find('.trail-reader .decode-note:visible').innerText(),/32 字节/);
      await enterTrail('mu');
      await step('压缩反馈');
      assert.match(await detail(),/25 dB/);
      await click('[data-trail-inspect]');
      await click('.trail-reader [data-pick="angles-1"]');
      const related='.trail-reader .decode-note:visible [data-related]';
      await click(related);
      assert.equal(await selected(),'deltaSnr');
      assert.match(await find('.trail-reader .decode-note:visible').innerText(),/27 dB/);
      assert.equal(await find('.trail-reader [aria-current=true][data-byte]').getAttribute('data-byte'),'128');
      await click(related);
      assert.equal(await find('.trail-reader [aria-pressed=true][data-pick]').getAttribute('data-pick'),'angles-1');
      assert.equal(await find('.trail-reader [aria-current=true][data-byte]').getAttribute('data-byte'),'33');
      await click('[data-trail-condition="1"]');
      assert.match(await takeaway(),/两轮分时/);
      await enterTrail('mlo');
      assert.equal(await page.locator('[data-trail-mode]').count(),0);
      await open('/tidmap','.protocol-trail');
      await click('[data-trail-mode="1"]');
      assert.match(await takeaway(),/数据经链路 1/);
      await click('[data-trail-condition="1"]');
      assert.match(await takeaway(),/数据经链路 0/);
      await enterTrail('bss');
      await click('[data-trail-mode="0"]');
      await click('[data-trail-condition="2"]');
      await step('提交能力');
      assert.match(await detail(),/缺基本速率/);
      await click('[data-trail-move="1"]');
      assert.match(await detail(),/状态 18/);
      await open('','.catalog');
      await click('.catalog-heading [data-action=search]');
      await find('.search-field input').fill('FTIE');
      await page.keyboard.press('Enter');
      await ready('[data-lesson=ft]');
      await expand('.evidence-level');
      await click('[data-trail-mode="2"]');
      await step('FT 请求');
      assert.match(await detail(),/经 DS/);
      await click('[data-trail-condition="2"]');
      assert.match(await takeaway(),/79 ms/);
      for(const [key,id] of [['signal','mcs'],['links','mlo'],['security','rsn'],['latency','uhr']]){
        await open('/path/'+key,'.path-links');
        await click('.path-links a');
        await ready('[data-lesson='+id+']');
        await click('.crumbs a');
        await ready('.path-links');
        assert.equal(page.url(),url+'#features/path/'+key);
      }
      await open('/uapsd','.protocol-trail');
      await click('[data-trail-mode="1"]');
      await step('下行');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'qos');
      assert.match(await detail(),/More Data 为 1/);
      await click('[data-trail-condition="2"]');
      await step('超时');
      assert.equal(await page.locator('.trail-reader').count(),0);
      await enterTrail('twt');
      await click('[data-trail-mode="4"]');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'info');
      await open('/rnr','.lab-compare');
      await click('.lab [data-choice=ssid][data-value="1"]');
      assert.match(await find('.lab .conclusion').innerText(),/地址不同/);
      await click('.lab [data-choice=broadcast][data-value="0"]');
      assert.match(await find('.lab .readings').innerText(),/缺失/);
      await enterTrail('csa');
      assert.equal(await page.locator('[data-trail-mode]').count(),0);
      await enterTrail('band5');
      assert.match(await find('.protocol-trail').innerText(),/比较忙时/);
      await click('[data-trail-mode="2"]');
      await step('宣布切换');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'width');
      await enterTrail('csma');
      await step('冻结');
      assert.match(await detail(),/暂停计数/);
      await open('/edca','.protocol-trail');
      await click('[data-trail-mode="1"]');
      await click('[data-trail-step="2"]');
      assert.match(await detail(),/虚拟碰撞/);
      await enterTrail('qam4096');
      assert.equal(await page.locator('[data-trail-mode]').count(),0);
      const nominal=await find('.trail-readings').innerText();
      await click('[data-trail-condition="2"]');
      assert.match(await find('.trail-readings').innerText(),/越界/);
      await click('[data-trail-reset] svg');
      assert.equal(await find('.trail-readings').innerText(),nominal);
      await enterTrail('gi');
      await click('[data-trail-condition="2"]');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'timing');
      assert.match(await detail(),/3.2 μs/);
      await enterTrail('throughput');
      await click('[data-trail-condition="2"]');
      await step('累积队列');
      assert.match(await detail(),/1625000 B/);
      await enterTrail('mapc');
      assert.equal((await page.locator('[data-trail-mode]').allInnerTexts()).join(','),'协调分时,协调复用');
      await enterTrail('uhr');
      await click('[data-trail-condition="2"]');
      assert.match(await takeaway(),/P99 降到 8 ms/);
    }
    const mobile=await browser.newPage({offline:true,isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
    mobile.on('pageerror',e=>errors.push(e.message));
    mobile.setDefaultTimeout(6500);
    await checkStarter(mobile,true);
    await checkStories(mobile,true);
    await checkReadingReturn(mobile,true);
    await checkLinkedExamples(mobile,true);
    await checkLearningScenes(mobile,true);
    await checkCsaStart(mobile,true);
    await checkEvidence(mobile,true);
    await checkGuidedLessons(mobile,true);
    await checkScenarioTables(mobile,true);
    await checkPrimerPosition(mobile);
    await checkTrailPosition(mobile,true);
    await mobile.goto(url+'#features/upr');
    await mobile.locator('[data-brief="0"]').tap();
    assert.equal(await mobile.locator('.discovery-path li').count(),5);
    await mobile.locator('[data-brief="1"]').tap();
    assert.equal(await mobile.locator('.discovery-path li').count(),4);
    await mobile.locator('.experiment-level>summary').tap();
    await mobile.locator('.lab [data-choice=mode][data-value="1"]').tap();
    assert.deepEqual(await mobile.locator('.lab .readings dd').allTextContents(),['3 TU','60 TU','64.512 ms']);
    await mobile.locator('.lab [data-choice=mode][data-value="2"]').tap();
    assert.deepEqual(await mobile.locator('.lab .readings dd').allTextContents(),['3 TU','0 TU','3.072 ms']);
    await mobile.locator('.evidence-level>summary').tap();
    await mobile.locator('.trail-route [data-trail-step="4"]').tap();
    await mobile.locator('.protocol-trail .case-takeaway a[href="#features/bss"]').tap();
    await mobile.locator('[data-lesson=bss]').waitFor();
    await mobile.goto(url+'#features');
    await mobile.locator('.search-btn').tap();
    await mobile.locator('.search-field input').fill('网速慢');
    await mobile.locator('.results a').first().tap();
    await mobile.locator('.path-links a').first().tap();
    await mobile.locator('[data-lesson=phy] .lesson-nav a').last().tap();
    await mobile.locator('[data-lesson=throughput] [data-brief-compare]').tap();
    await mobile.locator('#panel [data-action=close]').tap();
    await mobile.locator('.lesson-nav a').last().tap();
    await mobile.locator('[data-lesson=ampdu] .lesson-nav a').last().tap();
    await mobile.locator('.path-links').waitFor();
    assert.equal(mobile.url(),url+'#paths/slow');
    await mobile.goto(url+'#features');
    await mobile.locator('.ftm-card strong svg').tap();
    await mobile.locator('[data-lesson=ftm] .crumbs a').first().tap();
    await mobile.locator('.catalog-help').tap();
    await mobile.locator('.path-cards [href="#paths/sleep"]').tap();
    await mobile.locator('.path-links a').first().tap();
    await mobile.locator('[data-lesson=twt] [data-brief="2"]').tap();
    assert.match(await mobile.locator('.brief-feedback').innerText(),/都在第 5 格收/);
    await mobile.locator('.brief-more summary').tap();
    await mobile.locator('.evidence-level>summary').tap();
    await mobile.locator('[data-lesson=twt] [data-jump-trail]').tap();
    await mobile.locator('.crumbs a').first().tap();
    await mobile.locator('[data-branch-choice="1"]').tap();
    await mobile.locator('.path-links a[href="#features/uapsd"]').tap();
    await mobile.locator('[data-lesson=uapsd] .evidence-level>summary').tap();
    await mobile.locator('[data-trail-mode="1"]').tap();
    await mobile.locator('[data-trail-step="1"] svg').tap();
    assert.equal(await mobile.locator('.trail-stamp b').textContent(),'STA → AP');
    await mobile.locator('[data-trail-step="3"] svg').tap();
    assert.equal(await mobile.locator('.trail-stamp b').textContent(),'AP → STA');
    await mobile.locator('[data-trail-inspect]').tap();
    await mobile.locator('.trail-reader [data-pick="fc"]').tap();
    await mobile.locator('.trail-reader [data-pick="fc-1"]').tap();
    assert.ok(await mobile.locator('.trail-reader .decode-inline:visible').isVisible());
    await mobile.locator('.trail-reader .wire-proof:visible').tap();
    await mobile.locator('.trail-reader [data-byte="1"]').tap();
    assert.equal(await mobile.locator('.trail-reader select').inputValue(),'fc');
    await mobile.locator('.crumbs a').first().tap();
    await mobile.locator('.path-links').waitFor();
    assert.equal(mobile.url(),url+'#paths/sleep/1');
    await mobile.goto(url+'#features/path/relay');
    await mobile.locator('.path-links a').first().tap();
    await mobile.locator('[data-lesson=mesh] [data-brief="2"]').tap();
    assert.match(await mobile.locator('.brief-feedback').innerText(),/4 毫秒/);
    await mobile.locator('.evidence-level>summary').tap();
    await mobile.locator('.trail-route [data-trail-step="1"]').tap();
    await mobile.locator('[data-trail-inspect]').tap();
    assert.equal(await mobile.locator('.trail-reader select').inputValue(),'ra');
    await mobile.locator('.lesson-nav a').last().tap();
    await mobile.locator('[data-lesson=macaddr] [data-brief="2"]').tap();
    assert.match(await mobile.locator('.brief-live').innerText(),/地址 4/);
    await mobile.close();
    assert.deepEqual(errors,[]);
    console.log('Offline browser checks passed for '+keys.length+' lessons, six viewport widths, all scenarios and interactive examples.');
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
