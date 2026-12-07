'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),fixture=require('./fixture.json');
const archive=path.join(__dirname,'debug-4.4.3.tar.gz');
assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vdebug-conformance-'));
try{
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(path.join(__dirname,'node_modules'),path.join(temporary,'node_modules'),'dir');
 const upstream=process.argv.includes('--upstream');
 if(!upstream){
  for(const entry of ['index','node','browser']) fs.writeFileSync(path.join(temporary,'src',entry+'.js'),'module.exports=require('+JSON.stringify((process.env.VPM_DEBUG_ENTRY||root+'/packages/vdebug')+'/'+entry+'.js')+');\n');
  if(!process.argv.includes('--unadapted')&&fs.existsSync(__dirname+'/adapt.cjs'))require('./adapt.cjs')(temporary);
 }
 const reportFile=path.join(temporary,'report.json');
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--require',__dirname+'/runtime.cjs','--reporter','json','--reporter-option','output='+reportFile,'--check-leaks','--timeout','3000','--exit','test.js','test.node.js'],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:12*1024*1024});
 if(result.error)throw result.error;
 if(!fs.existsSync(reportFile))throw new Error(result.stderr+'\n'+result.stdout);
 const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?'debug':'vdebug',...report.stats},null,2));
 for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
