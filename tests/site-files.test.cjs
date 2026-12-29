const test=require('node:test');
const assert=require('node:assert/strict');
const {existsSync}=require('node:fs');
const {dirname,join}=require('node:path');
const {root,readSiteFile,sourceFiles}=require('./site-files.cjs');

function checkLocal(file,target){
  if(!target || /^(?:[a-z]+:|#)/i.test(target)) return;
  const path=target.split(/[?#]/)[0];
  assert.ok(existsSync(join(root,dirname(file),path)),file+' → '+path);
}

test('the offline entry declares each immediate and deferred resource once',()=>{
  const html=readSiteFile('index.html');
  const loaded=[];
  for(const [,target] of html.matchAll(/\b(?:src|href|name="packet-data" content)="([^"]+)"/g)){
    checkLocal('index.html',target);
    if(/\.(js|css)$/.test(target)) loaded.push(target);
  }
  assert.deepEqual(loaded.sort(),sourceFiles().sort());
  assert.doesNotMatch(html,/rel="preload"[^>]*\.(png|webp)|<script[^>]+packet-pdml/);
  assert.match(html,/name="packet-data" content="src\/frames\/packet-pdml.js"/);
  const bytes=file=>require('node:fs').statSync(join(root,file)).size;
  const initial=loaded.filter(name=>!name.endsWith('packet-pdml.js'));
  assert.ok(initial.reduce((sum,file)=>sum+bytes(file),0)<2100000,'首屏未压缩的脚本与样式预算');
  for(const name of ['devices','router'])assert.ok(bytes('assets/'+name+'.webp')<350000);
  for(const file of loaded.filter(name=>name.endsWith('.css'))){
    for(const [,target] of readSiteFile(file).matchAll(/url\(\s*['"]?([^'")\s]+)/g))
      checkLocal(file,target);
  }
});

test('local links in the README and design guide resolve relative to each document',()=>{
  for(const file of ['README.md','docs/design.md']){
    for(const [,target] of readSiteFile(file).matchAll(/\]\(([^)\s]+)\)/g))
      checkLocal(file,target);
  }
});
