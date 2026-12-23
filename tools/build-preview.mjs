// Build the independent static preview. Leave the source pages usable over
// a plain file server and keep lab.js exports available to browser tests.
import {build} from 'esbuild';
import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve,relative,basename} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'dist'),atlas=resolve(out,'map-lab');
await mkdir(atlas,{recursive:true});
for(const name of await readdir(root)){
 if(!['assets','legacy','map-lab','index.html'].includes(name)&&!name.endsWith('.css')&&!name.endsWith('.js'))continue;
 await cp(resolve(root,name),resolve(out,name),{recursive:true,filter:path=>!path.endsWith('.test.js')});
}

// Multiple source imports use different cache suffixes for the same file.
// Resolve those to one module in the release graph, including engine cycles.
// Large datasets get independent chunks so they can download in parallel.
const data=['mediterranean-land','mediterranean-ocean','mediterranean-rivers','grand-territory-polygons'];
const result=await build({
 absWorkingDir:root,entryPoints:['map-lab/lab.js',...data.map(name=>name+'.js')],
 outdir:atlas,entryNames:'spqr-[name]-[hash]',chunkNames:'atlas-[hash]',
 format:'esm',splitting:true,bundle:true,metafile:true,target:'es2022',
 minifyWhitespace:true,legalComments:'inline',
 plugins:[{name:'versioned-local-sources',setup(api){
  api.onResolve({filter:/^\.\.?\/.*\.js\?v=[\w.-]+$/},args=>({
   path:resolve(args.resolveDir,args.path.split('?')[0])
  }));
 }}]
});
const outputs=result.metafile.outputs;
const entry=Object.keys(outputs).find(file=>outputs[file].entryPoint==='map-lab/lab.js');
if(!entry)throw Error('Missing atlas entry');
const initial=new Set();
function visit(file){
 if(initial.has(file))return;
 initial.add(file);
 for(const dep of outputs[file].imports)if(dep.kind==='import-statement')visit(dep.path);
}
visit(entry);
const hints=[...initial].map(file=>'<link rel="modulepreload" href="./'+basename(file)+'">').join('');
const html=await readFile(resolve(atlas,'index.html'),'utf8');
const release=html.replace('</head>',hints+'</head>').replace(/src="\.\/lab\.js\?v=[^"]+"/,'src="./'+basename(entry)+'"');
if(!release.includes('src="./'+basename(entry)+'"')||!release.includes(hints))throw Error('Unexpected atlas HTML');
await writeFile(resolve(atlas,'index.html'),release);
console.log('Opening atlas modules', [...initial].map(file=>[relative('dist',file),outputs[file].bytes]));
