"use strict";
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const meta=require('./fixture.json'),root=path.resolve(__dirname,'../..'),temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-'+meta.package+'-'));
try{
 const archive=__dirname+'/upstream.tar.gz';assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),meta.sha256);
 const tar=spawnSync('tar',['-xzf',archive,'--strip-components=1','-C',temporary],{encoding:'utf8'});assert.equal(tar.status,0,tar.stderr);
 fs.symlinkSync(__dirname+'/node_modules',temporary+'/node_modules','dir');
 const upstream=process.argv.includes('--upstream'),entry=upstream?require.resolve(meta.package):(process.env['VPM_'+meta.package.toUpperCase().replaceAll('-','_')+'_ENTRY']||root+'/packages/v'+meta.package);
 // Redirect only the public entry. All upstream assertions remain unchanged.
 fs.writeFileSync(temporary+'/index.js','const api=require('+JSON.stringify(entry)+'); module.exports='+(upstream?'api':'Object.assign({_extensionConflicts:[]},api)')+';');
 const reportFile=temporary+'/report.json';
 const result=spawnSync(process.execPath,[__dirname+'/node_modules/mocha/bin/mocha.js','--reporter','json','--reporter-option','output='+reportFile,'--timeout','3000','test/'],{cwd:temporary,encoding:'utf8',timeout:120000,maxBuffer:1024*1024});
 assert(fs.existsSync(reportFile),result.stdout+result.stderr);const report=JSON.parse(fs.readFileSync(reportFile));
 if(process.env.OUTPUT)fs.copyFileSync(reportFile,process.env.OUTPUT);
 console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,target:upstream?meta.package:'v'+meta.package,...report.stats}));
 for(const f of report.failures)console.log(f.fullTitle+'\n'+f.err.message);
 process.exitCode=result.status;
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
