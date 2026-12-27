// Plain source URLs in HTML/Markdown, or a shared base plus a literal in lesson scripts.
const {readdirSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const sources=require('./source-links.json');
const root=join(__dirname,'..');

function rawUrl(base){
  const github=base.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/(v\d+(?:\.\d+)+|[a-f0-9]{40})\/([\w./-]+)$/);
  if(github) return 'https://raw.githubusercontent.com/'+github.slice(1).join('/');
  if(/^https:\/\/android\.googlesource\.com\/[\w./-]+\/\+\/(?:[a-f0-9]{40}|refs\/tags\/[\w.-]+)\/[\w./-]+$/.test(base))
    return base+'?format=TEXT';
  throw Error('Expected a pinned source revision: '+base);
}

function range(fragment,gitiles){
  const match=fragment.match(gitiles ? /^([1-9]\d*)$/ : /^L([1-9]\d*)(?:-L([1-9]\d*))?$/);
  if(!match || (match[2] && Number(match[2])<Number(match[1]))) throw Error('Invalid line anchor: #'+fragment);
  return [Number(match[1]),Number(match[2]||match[1])];
}

function localLinks(){
  const files=['README.md','index.html',...readdirSync(root).filter(f=>f.endsWith('.js')),
    ...readdirSync(join(root,'docs')).filter(f=>f.endsWith('.md')&&f!=='coverage.md').map(f=>'docs/'+f)];
  const texts=files.map(file=>[file,readFileSync(join(root,file),'utf8')]);
  const bases=new Map(),links=new Map();
  for(const [file,text] of texts){
    if(!file.endsWith('.js')) continue;
    for(const [,name,parent,value] of text.matchAll(/^const\s+(\w+)\s*=\s*(?:(\w+)\s*\+\s*)?['"]([^'"]+)['"];/gm)){
      if(value.startsWith('https://')) bases.set(name,value);
      else if(bases.has(parent)) bases.set(name,bases.get(parent)+value);
    }
  }
  for(const [file,text] of texts){
    for(const [i,line] of text.split('\n').entries()){
      // Resolve direct links and e.g. linuxTree + 'net/wireless/scan.c#L...'.
      const pattern=/(https:\/\/(?:github\.com|android\.googlesource\.com)\/[^\s"'<>#)]+#[^\s"'<>)]*)|(\w+)\s*\+\s*['"]([^'"]*#L?\d+[^'"]*)['"]/g;
      for(const [,literal,name,suffix] of line.matchAll(pattern)){
        const at=file+':'+(i+1);
        if(name&&!bases.has(name)) throw Error(at+' unknown source base '+name);
        const url=literal||bases.get(name)+suffix;
        if(!links.has(url)) links.set(url,[]);
        links.get(url).push(at);
      }
    }
  }
  return links;
}

function checkInventory(links=localLinks()){
  const unused=new Set();
  for(const [base,entries] of Object.entries(sources)){
    rawUrl(base);
    for(const [fragment,markers] of Object.entries(entries)){
      range(fragment,base.startsWith('https://android.'));
      if(!Array.isArray(markers)||!markers.length||markers.some(m=>typeof m!=='string'||!m.trim()))
        throw Error('Missing source markers for '+base+'#'+fragment);
      unused.add(base+'#'+fragment);
    }
  }
  const errors=[];
  for(const [url,locations] of links){
    if(!unused.delete(url)) errors.push(locations.join(', ')+' unverified source: '+url);
  }
  for(const url of unused) errors.push('Unused source: '+url);
  if(errors.length) throw Error(errors.join('\n'));
  return links;
}

function checkLines(base,entries,text){
  // Count physical lines including blank ones, as in the repository viewer.
  const lines=text.replace(/\n$/,'').split('\n');
  for(const [fragment,markers] of Object.entries(entries)){
    const [first,last]=range(fragment,base.startsWith('https://android.'));
    const url=base+'#'+fragment;
    if(last>lines.length) throw Error(url+' exceeds '+lines.length+' lines');
    const sample=lines.slice(first-1,last).join(' ').replace(/\s+/g,' ');
    for(const marker of markers){
      if(!sample.includes(marker)) throw Error(url+' missing '+JSON.stringify(marker));
    }
  }
}

async function download(base){
  const url=rawUrl(base);
  for(let attempt=1;attempt<=3;attempt++){
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
      if(!response.ok) throw Error('HTTP '+response.status);
      const body=await response.text();
      return url.endsWith('?format=TEXT')?Buffer.from(body,'base64').toString('utf8'):body;
    }catch(error){
      if(attempt===3) throw Error(base+' download failed: '+error.message);
      await new Promise(resolve=>setTimeout(resolve,attempt*1000));
    }
  }
}

async function main(){
  const links=checkInventory();
  const files=Object.entries(sources);
  await Promise.all(files.map(async ([base,entries])=>checkLines(base,entries,await download(base))));
  console.log('Verified '+links.size+' line anchors in '+files.length+' pinned source files.');
}

module.exports={rawUrl,range,localLinks,checkInventory,checkLines};
if(require.main===module) main().catch(error=>{console.error(error.message);process.exitCode=1});
