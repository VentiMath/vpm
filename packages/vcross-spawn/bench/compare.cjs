'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),fixture=path.resolve(__dirname,'../../../scripts/cross-spawn-conformance');
const upstream=require.resolve('cross-spawn',{paths:[fixture]});
const load=require(fixture+'/load.cjs');
const cases=[
 {name:'POSIX dispatch only',make(file){const cp={spawn:(command,args,options)=>({command,args,options})};const api=load(file,{child_process:cp,'node:child_process':cp,process:{...process,platform:'darwin'}});return()=>api.spawn('tool',['first','space value'],{cwd:'/tmp',env:{PATH:'/bin'}})},validate(value){assert.equal(value.command,'tool');assert.equal(value.args.length,2);assert.equal(value.options.env.PATH,'/bin')}},
 ...[false,true].map(batch=>({name:batch?'Windows batch quoting':'Windows executable quoting',make(file){const escape=file===upstream?require(path.dirname(file)+'/util/escape.js'):require(path.dirname(file)+'/windows.cjs');const quote=file===upstream?batch?escape.batchArgument:escape.argument:value=>escape.quote(value,batch);const value='a value with "quotes" and \\slashes\\ and %PATH% & stuff';return()=>quote(value)},validate(value){assert.equal(typeof value,'string');assert(value.includes('%%cd:~,%'))}})),
 {name:'real process spawnSync',make(file){const api=require(file);return()=>api.spawnSync(process.execPath,['-e','process.stdout.write("ok")'],{encoding:'utf8'})},validate(value){assert.equal(value.status,0);assert.equal(value.stdout,'ok')}},
];
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:root+'/index.cjs',cases,files:['index.cjs','windows.cjs','../vshebang-command/index.cjs','../vshebang-regex/index.cjs','../vpath-key/index.cjs','bench/compare.cjs','../../scripts/cross-spawn-conformance/load.cjs','../../scripts/cross-spawn-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
