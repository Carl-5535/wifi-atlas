const {readFileSync,readdirSync}=require('node:fs');
const {join,sep}=require('node:path');

const root=join(__dirname,'..');
const readSiteFile=file=>readFileSync(join(root,file),'utf8');
const readScripts=(...names)=>names.map(name=>readSiteFile('src/'+name+'.js')).join('\n');

function sourceFiles(){
  return readdirSync(join(root,'src'),{recursive:true})
    .filter(file=>/\.(js|css)$/.test(file))
    .map(file=>'src/'+file.split(sep).join('/'));
}

const lessonFiles=['lessons/air', 'lessons/signals', 'lessons/services', 'lessons/mechanisms', 'lessons/foundations', 'lessons/engine'];
module.exports={lessonFiles,root,readSiteFile,readScripts,sourceFiles};
