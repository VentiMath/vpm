'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),os=require('node:os'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const ownPath=process.env.VPM_CLIUI_ENTRY||path.resolve(__dirname,'../../packages/visaacs-cliui/index.cjs'),own=require(ownPath);let count=0;
function load(name,layout){const file=require.resolve(name),local=createRequire(file),m={exports:{}};let injected=0;vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file})(id=>id==='@isaacs/cliui'||id==='@isaacs/cliui/min'?(injected++,layout):local(id),m,m.exports);assert.equal(injected,1,'The caller must load the selected CLI layout implementation');return m.exports;}
for(const name of ['jackspeak','jackspeak-app'])for(const columns of [20,40,80,120]){
 const old=process.stdout.columns;process.stdout.columns=columns;
 try{const control=name==='jackspeak'?require('@isaacs/cliui'):require('cliui-app');
 for(const scenario of ['short','long','unicode']){
  const build=layout=>{const {jack}=load(name,layout);return jack({usage:'math-tools [options] <files>'}).heading('VentiMath tools').description('Build and inspect mathematics resources.').opt({input:{short:'i',description:scenario==='long'?'Choose a directory containing the complete problem set and all associated figures.':'Input directory',hint:'path'}}).flag({help:{short:'h',description:'Show help'},verbose:{description:'Print detailed processing information'}}).num({count:{default:5,description:scenario==='unicode'?'Number of 中文 problems 👩‍🏫':'Maximum number of problems'}}).heading('Examples',2).description('math-tools --input=archive --count=10',true).usage();};
  assert.equal(build(own),build(control),name+' '+columns+' '+scenario);count++;
 }
 }finally{if(old===undefined)delete process.stdout.columns;else process.stdout.columns=old;}
}
// Run the real installed glob program. Substitute only jackspeak's cliui import;
// leave glob, its options and the jackspeak help-rendering body unchanged.
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-cliui-callers-'));
try{
 fs.symlinkSync(__dirname+'/node_modules',tmp+'/node_modules',process.platform==='win32'?'junction':'dir');
 const source=path.dirname(require.resolve('glob-app/package.json')),stage=tmp+'/glob';fs.cpSync(source,stage,{recursive:true});
 const jackRoot=path.dirname(require.resolve('jackspeak-app/package.json')),jackStage=tmp+'/jack';fs.cpSync(jackRoot,jackStage,{recursive:true});
 const cli=stage+'/dist/esm/bin.mjs',jack=jackStage+'/dist/esm/index.js';let body=fs.readFileSync(cli,'utf8');assert(body.includes("from 'jackspeak'"));fs.writeFileSync(cli,body.replace("from 'jackspeak'","from "+JSON.stringify(pathToFileURL(jack).href)));
 const original=fs.readFileSync(jack,'utf8');assert(original.includes("from '@isaacs/cliui'"));
 for(const columns of [30,80,120]){
  const run=entry=>{fs.writeFileSync(jack,original.replace("from '@isaacs/cliui'","from "+JSON.stringify(pathToFileURL(entry).href)));const result=spawnSync(process.execPath,['--import',pathToFileURL(tmp+'/width.mjs').href,cli,'--help'],{encoding:'utf8',timeout:10000});assert.ifError(result.error);assert.equal(result.status,0,result.stderr);return result.stdout;};
  fs.writeFileSync(tmp+'/width.mjs','process.stdout.columns='+columns+';');assert.equal(run(ownPath),run(require.resolve('cliui-app')), 'glob '+columns);count++;
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log(count+' unchanged current/app jackspeak and glob help comparisons pass.');
