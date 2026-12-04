'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module'),vm=require('node:vm');
const own=require(process.env.VPM_WHICH_ENTRY||'../../packages/vwhich/index.cjs');
const file=require.resolve('cross-spawn/lib/util/resolveCommand');
function caller(which){const mod={exports:{}};const base=createRequire(file);const wrapper=vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file});wrapper(id=>id==='which'?which:base(id),mod,mod.exports);return mod.exports}
const baseline=caller(require('which-app')),candidate=caller(own);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vwhich-caller-')),previous=process.cwd();
try{
 fs.mkdirSync(dir+'/bin');const tool=dir+'/bin/tool';fs.writeFileSync(tool,'fixture');fs.chmodSync(tool,0o755);
 const cases=[{command:'tool',options:{env:{PATH:dir+'/bin'}}},{command:'tool',options:{cwd:dir,env:{PATH:'bin'}}},{command:'./bin/tool',options:{cwd:dir,env:{PATH:''}}},{command:'missing',options:{cwd:dir,env:{PATH:'bin'}}},{command:'missing',options:{cwd:dir+'/absent',env:{PATH:dir+'/bin'}}}];
 for(const input of cases){assert.equal(candidate(input),baseline(input));assert.equal(process.cwd(),previous)}
 console.log('Unchanged cross-spawn 7.0.6 resolver passes executable, custom cwd, relative PATH, missing-command and cwd-restoration checks.');
}finally{process.chdir(previous);fs.rmSync(dir,{recursive:true,force:true})}
