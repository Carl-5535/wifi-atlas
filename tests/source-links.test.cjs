const test=require('node:test');
const assert=require('node:assert/strict');
const {rawUrl,localLinks,checkInventory,checkLines}=require('./check-sources.cjs');

const header='https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h';
const host='https://android.googlesource.com/platform/external/wpa_supplicant_8/+/refs/tags/android-16.0.0_r4/hostapd/hostapd.conf';

test('lesson and documentation line links match the pinned inventory in both directions',()=>{
  checkInventory();
});

test('an incorrect assembled URL and an orphaned reference report their locations',()=>{
  const links=localLinks();
  const valid=header+'#L925-L938';
  const locations=links.get(valid);
  assert.ok(links.delete(valid));
  links.set(header+'#L844-L857',locations);
  assert.throws(()=>checkInventory(links),/src\/content\/topics\.js:\d+.*#L844-L857\nUnused source: .*#L925-L938/);
});

test('raw sources use the selected revision, never a moving branch',()=>{
  assert.equal(rawUrl(header),'https://raw.githubusercontent.com/torvalds/linux/v6.12/include/linux/ieee80211.h');
  assert.equal(rawUrl(host),host+'?format=TEXT');
  assert.throws(()=>rawUrl(header.replace('v6.12','master')),/pinned/);
  assert.throws(()=>rawUrl(host.replace('tags','heads')),/pinned/);
});

test('line checks count blank lines, enforce both bounds and require every marker',()=>{
  const source='start\r\n\r\nstruct\tframe {\r\n  int count;\r\n};\r\n';
  checkLines(header,{'L3-L4':['struct frame','count']},source);
  checkLines(host,{'4':['count']},source);
  assert.throws(()=>checkLines(header,{'L2-L3':['struct frame','count']},source),/missing "count"/);
  assert.throws(()=>checkLines(header,{'L4-L6':['count']},source),/exceeds/);
  assert.throws(()=>checkLines(host,{'3':['count']},source),/missing/);
  for(const key of ['L0','L4-L3','L2-4','3','L3x'])
    assert.throws(()=>checkLines(header,{[key]:['count']},source),/Invalid line anchor/);
});
