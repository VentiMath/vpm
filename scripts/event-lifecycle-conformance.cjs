'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
module.exports=function run(directory,name){
 const fixture=require(directory+'/fixture.json'),upstream=process.argv.includes('--upstream');
 const packageName=name==='vee-first'?'ee-first':'on-finished';
 const archive=directory+'/'+packageName+'-'+fixture.version+'.tar.gz';
 assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),fixture.sha256);
 const temporary=fs.mkdtempSync(path.join(os.tmpdir(),name+'-acceptance-'));
 try{
  const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
  fs.symlinkSync(directory+'/node_modules',temporary+'/node_modules','dir');
  if(!upstream){const entry=process.env[name==='vee-first'?'VPM_FIRST_ENTRY':'VPM_FINISHED_ENTRY']||path.resolve(directory,'../../packages/'+name);fs.writeFileSync(temporary+'/index.js','module.exports=require('+JSON.stringify(entry)+');\n');}
  const reportFile=temporary+'/report.json';
  const result=spawnSync(process.execPath,[directory+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--timeout','15000','--exit','test/test.js'],{cwd:temporary,encoding:'utf8',timeout:180000,maxBuffer:2*1024*1024});
  if(result.error)throw result.error;
  if(!fs.existsSync(reportFile))throw Error(result.stderr+'\n'+result.stdout);
  const report=JSON.parse(fs.readFileSync(reportFile));if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
  console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?packageName:name,...report.stats}));
  for(const failure of report.failures)console.log(failure.fullTitle+'\n'+failure.err.message);
  process.exitCode=result.status;
 }finally{fs.rmSync(temporary,{recursive:true,force:true});}
};
