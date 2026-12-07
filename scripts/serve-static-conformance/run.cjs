'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),fixture=require('./fixture.json');
const archive=path.join(__dirname,'serve-static-2.2.1.tar.gz');
assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vserve-static-conformance-'));
try{
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(path.join(__dirname,'node_modules'),path.join(temporary,'node_modules'),'dir');
 const upstream=process.argv.includes('--upstream');
 if(!upstream){
  fs.writeFileSync(path.join(temporary,'index.js'),'module.exports=require('+JSON.stringify(process.env.VPM_STATIC_ENTRY||root+'/packages/vserve-static')+');\n');
  if(!process.argv.includes('--unadapted')&&fs.existsSync(__dirname+'/adapt.cjs'))require('./adapt.cjs')(temporary);
 }
 // Bun's asynchronous filesystem errors can omit stack. Preserve the same
 // error/status assertions by rendering String(error) in the test server only.
 // Apply identically to upstream and VPM; --raw exposes the original fixture.
 if(!process.argv.includes('--raw')){
  const test=path.join(temporary,'test/test.js');let source=fs.readFileSync(test,'utf8');
  const before="res.end(err ? err.stack : 'sorry!')";
  assert.equal(source.split(before).length,2);
  fs.writeFileSync(test,source.replace(before,"res.end(err ? (err.stack || String(err)) : 'sorry!')"));
 }
 const reportFile=path.join(temporary,'report.json');
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--check-leaks','--timeout','3000','--exit','test/test.js'],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:12*1024*1024});
 if(result.error)throw result.error;
 if(!fs.existsSync(reportFile))throw new Error(result.stderr+'\n'+result.stdout);
 const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?'serve-static':'vserve-static',...report.stats},null,2));
 for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
