'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'),legacy=process.argv.includes('--legacy'),upstream=process.argv.includes('--upstream');
const fixture=require('./fixture.json')[legacy?1:0],archive=__dirname+'/statuses-'+fixture.version+'.tar.gz';
assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vstatuses-conformance-'));
try {
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(__dirname+'/node_modules',temporary+'/node_modules','dir');
 const entry=process.env.VPM_STATUSES_ENTRY || root+'/packages/vstatuses';
 let spec='test/test.js';
 if(legacy) {if(!upstream)fs.writeFileSync(temporary+'/index.js','module.exports=require('+JSON.stringify(entry+'/legacy.js')+');\n');}
 else {
  spec='spec.mjs';
  let source=fs.readFileSync(temporary+'/src/index.spec.ts','utf8');
  source=source.replace('from "vitest"','from "./harness.mjs"').replace('from "./index.js"','from '+JSON.stringify(pathToFileURL(upstream?__dirname+'/node_modules/statuses/dist/index.js':entry+'/index.mjs').href));
  if(!upstream&&!process.argv.includes('--unadapted')) {
   assert(source.includes('assert.isFalse(Object.isFrozen(codes));'));
   source=source.replace('assert.isFalse(Object.isFrozen(codes));','assert.isTrue(Object.isFrozen(codes));').replace('it("is unfrozen"','it("is frozen under the VPM integrity contract"');
   const before='message[404] = "Custom Not Found";\n      assert.strictEqual(message[404], "Custom Not Found");';assert(source.includes(before));
   source=source.replace(before,'assert.throws(() => { message[404] = "Custom Not Found"; }, TypeError);\n      assert.strictEqual(message[404], original);').replace('message[404] = original;', 'assert.strictEqual(message[404], original);').replace('allows status messages to be changed','rejects shared message mutation under the VPM integrity contract');
  }
  fs.writeFileSync(temporary+'/spec.mjs',source);
  fs.writeFileSync(temporary+'/harness.mjs',`import mocha from 'mocha';import chai from 'chai';import {format} from 'node:util';export const {describe,it}=mocha;export const {assert}=chai;it.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];it(format(name,...args),()=>body(...args));}};`);
 }
 const reportFile=temporary+'/report.json';
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--timeout','3000','--exit',spec],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});
 if(result.error)throw result.error;
 if(!fs.existsSync(reportFile))throw Error(result.stdout+'\n'+result.stderr);
 const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?'statuses':'vstatuses',version:fixture.version,...report.stats},null,2));
 for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
