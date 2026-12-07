"use strict";
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'),upstream=process.argv.includes('--upstream'),fixture=require('./fixture.json');
const archive=__dirname+'/encodeurl-3.0.1.tar.gz';
assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vencodeurl-conformance-'));
try {
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(__dirname+'/node_modules',temporary+'/node_modules','dir');
 const entry=upstream?root+'/packages/vencodeurl/test/fixtures/encodeurl-3.0.1.mjs':(process.env.VPM_ENCODEURL_ENTRY||root+'/packages/vencodeurl')+'/index.mjs';
 const source=fs.readFileSync(temporary+'/src/index.spec.ts','utf8').replace('from "vitest"','from "./harness.mjs"').replace('from "./index.js"','from '+JSON.stringify(pathToFileURL(entry).href));
 fs.writeFileSync(temporary+'/spec.mjs',source);
 fs.writeFileSync(temporary+'/harness.mjs',`import mocha from 'mocha';import assert from 'node:assert/strict';import {format} from 'node:util';export const {describe,it}=mocha;export const expect=value=>({toBe:expected=>assert.equal(value,expected)});it.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];it(format(name,...args),()=>body(...args));}};`);
 const reportFile=temporary+'/report.json';
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--timeout','60000','--exit','spec.mjs'],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:1024*1024});
 if(result.error)throw result.error;
 if(!fs.existsSync(reportFile))throw Error(result.stderr+'\n'+result.stdout);
 const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?'encodeurl':'vencodeurl',...report.stats}));
 for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
