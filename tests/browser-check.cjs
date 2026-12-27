// Optional offline browser smoke test. Run from the repo root with Playwright.
const {chromium}=require('playwright');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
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
    for (const width of [320,390,768,960,961,1366]) {
      await page.setViewportSize({width,height:940});
      const issues=await page.evaluate(()=>{
        const failed=[];
        const check=routeName=>{
          if(document.body.scrollWidth>innerWidth+1) failed.push([routeName,'body']);
          if(/undefined|NaN/.test(document.body.innerText)) failed.push([routeName,'invalid text']);
          const content=document.querySelectorAll('.lesson,.lab,.catalog,.case-panel,.case-panel *:not(svg *),.sample-evidence,.wire-grid');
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
          document.querySelector('.sample-evidence').open=true;
          document.querySelectorAll('.extra-wire,.sample-wire,.wire-table').forEach(node=>node.open=true);
          check(id);
          for(const old of document.querySelectorAll('[data-variant]')) {
            document.querySelector('[data-variant="'+old.dataset.variant+'"]').click();
            check(id);
          }
        }
        for (const g of generationKeys) {
          history.replaceState(null,'','#features/gen/'+g);
          route();
          check(g);
        }
        return failed;
      });
      assert.deepEqual(issues,[],JSON.stringify([width,issues.slice(0,4)]));
    }
    for (const width of [390,1366]) {
      await page.setViewportSize({width,height:940});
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
        await click('.topic-card[href="#features/ofdma"]');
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
      await click('[data-trail-inspect]');
      assert.equal(await selected(),'info');
      assert.match(await find('.trail-reader .wire-bits').innerText(),/0x8a/);
      await find('[data-trail-move="1"]').press('Enter');
      assert.equal(await page.locator('[data-trail-move="1"]:focus').count(),1);
      assert.match(await detail(),/沿用 M1/);
      await find('.trail-reader select').selectOption('fcs');
      assert.ok(await find('.trail-reader .wire-hex').evaluate(box=>{
        const b=box.getBoundingClientRect(),cell=box.querySelector('[aria-current=true]').getBoundingClientRect();
        return cell.top>=b.top&&cell.bottom<=b.bottom;
      }));
      await click('[data-trail-condition="1"]');
      assert.match(await detail(),/未见 M4/);
      assert.equal(await page.locator('.trail-reader').count(),0);
      await click('[data-trail-mode="4"]');
      await click('[data-trail-condition="1"]');
      assert.equal(await selected(),'mmie');
      await click('[data-trail-reset]');
      assert.equal(await page.locator('.trail-reader').count(),0);
      assert.equal(page.url(),url+'#features/rsn');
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
    }
    assert.deepEqual(errors,[]);
    console.log('Offline browser checks passed for '+keys.length+' lessons, six viewport widths, navigation and all five walkthroughs.');
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
