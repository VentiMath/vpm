'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const fixture=require('./fixture.json'),upstream=process.argv.includes('--upstream');
const archive=__dirname+'/content-type-3.1.1.tar.gz';
assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vcontent-type-acceptance-'));
try{
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(__dirname+'/node_modules',temporary+'/node_modules','dir');
 const entry=upstream?temporary+'/src/index.ts':path.resolve(process.env.VPM_CONTENT_TYPE_ENTRY||__dirname+'/../../packages/vcontent-type','index.js');
 for(const name of ['format','parse','validation']){
  let source=fs.readFileSync(temporary+'/src/'+name+'.spec.ts','utf8').replace('from "vitest"','from "./harness.mjs"').replace('from "./index.js"','from '+JSON.stringify(pathToFileURL(entry).href));
  if(!upstream&&!process.argv.includes('--unadapted'))source=require('./adapt.cjs')(source,name);
  fs.writeFileSync(temporary+'/'+name+'.mts',source);
 }
 fs.copyFileSync(__dirname+'/harness.mjs',temporary+'/harness.mjs');
 const reportFile=temporary+'/report.json';
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--timeout','20000','--exit','format.mts','parse.mts','validation.mts'],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:2*1024*1024});
 if(result.error)throw result.error;
 if(!fs.existsSync(reportFile))throw Error(result.stderr+'\n'+result.stdout);
 const report=JSON.parse(fs.readFileSync(reportFile));if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?'content-type':'vcontent-type',...report.stats}));
 for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
