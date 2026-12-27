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

test('the offline entry loads each script and stylesheet once and resolves local assets',()=>{
  const html=readSiteFile('index.html');
  const loaded=[];
  for(const [,target] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
    checkLocal('index.html',target);
    if(/\.(js|css)$/.test(target)) loaded.push(target);
  }
  assert.deepEqual(loaded.sort(),sourceFiles().sort());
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
