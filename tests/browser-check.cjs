// Optional offline browser smoke test. Run from the repo root with Playwright.
const {chromium}=require('playwright');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {checkInventory}=require('./check-sources.cjs');
const url=pathToFileURL(join(__dirname,'..','index.html')).href;

async function check() {
  const browser=await chromium.launch({headless:true,channel:process.env.PW_CHANNEL||undefined});
  try {
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(6500);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())});
    const find=selector=>page.locator(selector).first();
    const click=selector=>find(selector).click();
    const ready=selector=>find(selector).waitFor({state:'visible'});
    const open=async(hash,selector)=>{
      await page.goto(url+'#features'+hash);
      await ready(selector);
    };
    await open('','.catalog');
    const keys=await page.evaluate(()=>courseOrder);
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
          // The RNR lesson hosts its walkthrough inside the main lab instead of a protocol trail.
          if(document.querySelector('[data-jump-trail]')&&!document.querySelector('.protocol-trail .trail-detail'))failed.push([id,'walkthrough missing']);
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
          document.querySelectorAll('.extra-wire,.sample-wire,.wire-table').forEach(node=>node.open=true);
          check(id);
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
          if(document.querySelectorAll('[data-path] svg[aria-hidden=true]').length!==scenarioIds.length)failed.push([id,'scenario icons']);
        }
        return failed;
      },targets);
      assert.deepEqual(issues,[],JSON.stringify([width,issues.slice(0,4)]));
    }
    for (const width of [390,1366]) {
      await page.setViewportSize({width,height:940});
      await open('/ofdm','.milestones');
      for(const key of ['ab','g','n','ac','ax','axe','be']){
        const link=find('.milestones a[href="#timeline/'+key+'"]');
        if(width===390) await link.click();
        else await link.press('Enter');
        await ready('[data-era="'+key+'"][aria-pressed=true]');
        await page.goBack();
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
      await ready('.phy-speed');
      await click('.phy-to-throughput');
      await ready('[data-lesson=throughput]');
      assert.equal(await page.evaluate(()=>linkKey(trafficLink(labState))),'6-80-11-2-0.8');
      await open('/path/roam','.path-links');
      await click('.path-links a');
      await ready('[data-lesson=roam]');
      await click('[data-jump-case]');
      await click('[data-example="ft"][data-value="2"]');
      assert.match(await find('.example-stats').innerText(),/79 ms/);
      await click('[data-jump-wire]');
      await ready('.extra-wire[open] .wire-hex');
      await find('[data-variant="4"]').press('Enter');
      assert.match(await find('.wire-outcome').innerText(),/状态 7/);
      assert.equal(await page.locator('[data-variant="4"]:focus').count(),1);
      await click('[data-variant="8"]');
      assert.equal(await find('.wire-explain h4').innerText(),'Status Code');
      await open('/mlo','[data-jump-wire]');
      await click('[data-jump-wire]');
      await click('[data-variant="2"]');
      assert.equal(await find('.wire-explain h4').innerText(),'Multi-Link Control');
      await click('[data-variant="3"]');
      assert.equal(await find('.wire-explain h4').innerText(),'EML Capabilities');
      await open('/ofdma','[data-jump-wire]');
      await click('[data-jump-wire]');
      await click('[data-variant="1"]');
      await find('.extra-wire [data-byte="33"]').press('Space');
      assert.equal(await page.locator('[data-byte="33"][aria-current=true]:focus').count(),1);
      assert.equal((await page.locator('.extra-wire .wire-bits b').allTextContents()).join(''),'00000100');
      await find('.extra-wire [aria-label="下一字段"]').press('Enter');
      assert.equal(await page.locator('.extra-wire [aria-label="下一字段"]:focus').count(),1);
      await open('/csma','[data-jump-wire]');
      await click('[data-jump-wire]');
      await ready('.sample-wire[open] .wire-hex');
      await open('/fd','.discovery-reader');
      await click('[data-jump-wire]');
      await click('[data-byte="27"]');
      assert.equal((await page.locator('.wire-bits b').allTextContents()).join(''),'00011000');
      await click('[data-tick="60"]');
      assert.match(await find('.discovery-reader h3').innerText(),/60 TU/);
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
      await click('[data-byte="63"]');
      assert.equal(await find('.wire-explain code').innerText(),'00 0f ac 08');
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
      await open('/blockack/512-4-68-4092-0','.tx-ruler');
      await click('.tx-ruler [data-tx="3"]');
      assert.match(await find('.agg-detail p').innerText(),/b2 对应序列号 2/);
      const enterTrail=async id=>{
        await open('/'+id,'[data-lesson="'+id+'"] [data-jump-trail]');
        await click('[data-jump-trail]');
        await ready('.protocol-trail .trail-detail');
      };
      const selected=()=>find('.trail-reader select').inputValue();
      const detail=()=>find('.trail-detail').innerText();
      const takeaway=()=>find('.protocol-trail .case-takeaway').innerText();
      await enterTrail('rsn');
      const roleIcons=()=>page.locator('.trail-stamp b svg').evaluateAll(nodes=>nodes.map(svg=>svg.innerHTML));
      const downlink=await roleIcons();
      assert.equal(downlink.length,2);
      assert.notEqual(downlink[0],downlink[1]);
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'info');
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
      assert.match(await detail(),/未见 M4/);
      assert.equal(await page.locator('.interrupted[aria-pressed=true][aria-label*="异常"] svg').count(),1);
      assert.equal(await page.locator('.protocol-trail .field-position').count(),0);
      assert.equal(await page.locator('.trail-reader').count(),0);
      // Only this lesson's modes are offered; PMF's process stays on the PMF page.
      assert.equal((await page.locator('[data-trail-mode]').allInnerTexts()).join(','),'企业 802.1X,公共 OWE');
      await enterTrail('pmf');
      await click('[data-trail-condition="1"]');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'mmie');
      await click('[data-trail-reset]');
      assert.equal(await page.locator('.trail-reader').count(),0);
      assert.equal(page.url(),url+'#features/pmf');
      await enterTrail('ampdu');
      await click('[data-trail-condition="2"]');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'crc1');
      assert.match(await detail(),/偏移 80/);
      await click('[data-trail-mode="2"]');
      assert.equal(await selected(),'crc0');
      assert.match(await takeaway(),/补发 71 B/);
      await enterTrail('blockack');
      await click('[data-trail-mode="1"]');
      await click('[data-trail-inspect]');
      assert.equal(await find('.trail-reader [aria-current=true]').getAttribute('data-byte'),'28');
      await enterTrail('ofdma');
      await click('[data-trail-condition="1"]');
      assert.match(await detail(),/未收到 Trigger/);
      await click('[data-trail-condition="2"]');
      assert.match(await detail(),/FCS 错误/);
      await enterTrail('mu');
      assert.match(await detail(),/25 dB/);
      await click('[data-trail-condition="1"]');
      assert.match(await takeaway(),/两轮分时/);
      await enterTrail('mlo');
      await click('[data-trail-mode="1"]');
      assert.match(await takeaway(),/数据经链路 1/);
      await click('[data-trail-condition="1"]');
      assert.match(await takeaway(),/数据经链路 0/);
      await enterTrail('bss');
      await click('[data-trail-condition="2"]');
      assert.match(await detail(),/缺基本速率/);
      await click('[data-trail-move="1"]');
      assert.match(await detail(),/状态 18/);
      await open('','.catalog');
      await click('.catalog-heading [data-action=search]');
      await find('.search-field input').fill('FTIE');
      await page.keyboard.press('Enter');
      await ready('[data-lesson=roam]');
      await click('[data-jump-trail]');
      await click('[data-trail-mode="1"]');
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
      await enterTrail('twt');
      await click('[data-trail-mode="2"]');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'qos');
      assert.match(await detail(),/More Data 为 1/);
      await click('[data-trail-condition="2"]');
      assert.equal(await page.locator('.trail-reader').count(),0);
      await click('[data-trail-mode="4"]');
      assert.equal(await selected(),'info');
      // RNR: the discovery sequence lives in the main lab and follows the element toggle.
      await open('/rnr','.trail-seq');
      assert.equal(await page.locator('.trail-seq .seq-row').count(),3);
      assert.match(await page.locator('.trail-seq [data-choice=cue][aria-pressed=true]').innerText(),/RNR 提示/);
      assert.match(await page.locator('.trail-seq .seq-row.note').innerText(),/不同名/);
      await click('.lab [data-choice=ssid][data-value="1"]');
      assert.match(await page.locator('.trail-seq .seq-row.note').innerText(),/同名/);
      await click('.trail-seq [data-choice=cue][data-value="2"]');
      assert.match(await find('.studio-focus').innerText(),/接入条件/);
      await click('.lab [data-choice=broadcast][data-value="0"]');
      assert.match(await page.locator('.trail-seq').innerText(),/自主扫描/);
      await enterTrail('csa');
      assert.equal(await page.locator('[data-trail-mode]').count(),0);
      await enterTrail('band5');
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'width');
      await enterTrail('csma');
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
    await mobile.goto(url+'#features');
    await mobile.locator('.ftm-card strong svg').tap();
    await mobile.locator('[data-lesson=ftm] .crumbs a').first().tap();
    await mobile.getByRole('button',{name:'待机耗电',exact:true}).tap();
    await mobile.locator('.path-links a').first().tap();
    await mobile.locator('[data-lesson=twt] [data-jump-trail]').tap();
    await mobile.locator('[data-trail-mode="2"]').tap();
    await mobile.locator('[data-trail-step="1"] svg').tap();
    assert.equal(await mobile.locator('.trail-stamp b').textContent(),'STA → AP');
    await mobile.locator('[data-trail-step="3"] svg').tap();
    assert.equal(await mobile.locator('.trail-stamp b').textContent(),'AP → STA');
    await mobile.locator('[data-trail-inspect]').tap();
    await mobile.locator('.trail-reader [data-byte="1"]').tap();
    assert.equal(await mobile.locator('.trail-reader select').inputValue(),'fc');
    await mobile.locator('.crumbs a').first().tap();
    await mobile.locator('.path-links').waitFor();
    assert.equal(mobile.url(),url+'#features/path/sleep');
    await mobile.close();
    assert.deepEqual(errors,[]);
    console.log('Offline browser checks passed for '+keys.length+' lessons, six viewport widths, all scenarios and interactive examples.');
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
