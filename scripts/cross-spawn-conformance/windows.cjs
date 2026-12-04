'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),load=require('./load.cjs');
const root=path.resolve(__dirname,'../..'),base=path.dirname(require.resolve('cross-spawn'));
const ownPath=process.env.VPM_CROSS_SPAWN_ENTRY||root+'/packages/vcross-spawn/index.cjs';
const key=require(root+'/packages/vpath-key'),command=require(root+'/packages/vshebang-command');
const windows=path.win32;
function fixture(file,options={}){
 const env={Path:'C:\\bin;"C:\\space dir"',PATHEXT:'.EXE;.CMD;.BAT;.COM',...options.parent};
 const files=new Map(Object.entries({
  'C:\\bin\\node.EXE':'binary', 'C:\\bin\\tool.cmd':'@echo off', 'C:\\work\\local.BAT':'@echo off',
  'C:\\child\\bin\\other.EXE':'binary','C:\\work\\script':'#!/usr/bin/env node\n',
  'C:\\work\\short':'#!/usr/bin/env node','C:\\work\\denied.cmd':'read-denied',
  'C:\\space dir\\space tool.cmd':'@echo off',...options.files,
 }).map(([k,v])=>[k.toLowerCase(),v]));
 let next=0;const descriptors=new Map(),stats=[];let opens=0,closes=0;
 const host={
  statSync(name){stats.push(name);return files.has(name.toLowerCase())?{isFile:()=>true}:undefined},
  openSync(name){if(!files.has(name.toLowerCase()))throw Object.assign(Error('missing'),{code:'ENOENT'});const fd=++next;descriptors.set(fd,files.get(name.toLowerCase()));opens++;return fd},
  readSync(fd,out,offset,length){const contents=descriptors.get(fd);if(contents==='read-denied')throw Object.assign(Error('denied'),{code:'EACCES'});return Buffer.from(contents).copy(out,offset,0,length)},
  closeSync(fd){assert.ok(descriptors.delete(fd));closes++},
 };
 const proc={platform:'win32',env,cwd:()=> 'C:\\work',chdir:()=>{throw Error('must not change parent cwd')}};
 const keyFn=opts=>key({...opts,env:opts?.env||env,platform:'win32'});
 const calls=[];const cp={spawn:(command,args,options)=>{const result={command,args,options};calls.push(result);return result},spawnSync:(command,args,options)=>{const result={command,args,options};calls.push(result);return result}};
 const bindings={process:proc,fs:host,'node:fs':host,path:windows,'node:path':{...windows,win32:windows},'child_process':cp,'node:child_process':cp,'path-key':keyFn,'vpath-key':keyFn,'shebang-command':command,'vshebang-command':command,url:{fileURLToPath:href=>decodeURIComponent(new URL(href).pathname.slice(1)).replaceAll('/','\\')},'node:url':{fileURLToPath:href=>decodeURIComponent(new URL(href).pathname.slice(1)).replaceAll('/','\\')}};
 return {api:load(file,bindings),calls,stats,resources:()=>({opens,closes,remaining:descriptors.size})};
}
const canonical=value=>JSON.parse(JSON.stringify(value));let count=0;
const commands=['node','tool','local','script','short','denied.cmd','space tool','missing','dir','./script','C:\\bin\\tool.cmd'];
const args=[[],['space here','a"b','slash\\','slash\\"quote','%PATH%','!x!','x&echo vpm-probe','(x)','x|y'],['line\nbreak'],['carriage\rreturn']];
const options=[{}, {cwd:'C:\\child',env:{Path:'bin',pathext:'.EXE;.CMD'}},{cwd:{href:'file:///C:/child',protocol:'file:'},env:{Path:'bin'}},{forceShell:true},{shell:true},{shell:'powershell.exe'}];
for(const name of commands)for(const argv of args)for(const opt of options){
 const left=fixture(ownPath),right=fixture(base+'/index.js');
 const run=({api})=>{try{return canonical(api.spawn(name,argv,opt))}catch(e){return{error:e.code||e.name}}};
 assert.deepEqual(run(left),run(right),JSON.stringify({name,argv,opt}));
 assert.deepEqual(left.resources(),right.resources());assert.equal(left.resources().remaining,0);count++;
}
for(const name of ['"tool.cmd"','tool.cmd ','tool.cmd.','a%b','a^b','a\nb','a\rb','node\t']){
 const a=fixture(ownPath);assert.throws(()=>a.api.spawn(name,[]),{code:'ERR_INVALID_ARG_VALUE'});assert.equal(a.calls.length,0);count++;
}
// Current escaping control, including long backslash runs: exact cmd bytes.
const own=fixture(path.join(path.dirname(ownPath),'windows.cjs')).api;
const upstream=load(base+'/util/escape.js');
for(let n=0;n<600;n++){
 const sample=['','abc','%VAR%','a&b','"quoted"','C:\\path\\','()*!^`<>|;,?'].map((s,i)=>s+'\\'.repeat((n+i)%35)).join('')+(n%2?'"':'');
 assert.equal(own.quote(sample,false),upstream.argument(sample));assert.equal(own.quote(sample,true),upstream.batchArgument(sample));count+=2;
}
assert.equal(own.quote('\\'.repeat(20000)+'"',true),upstream.batchArgument('\\'.repeat(20000)+'"'));count++;
console.log(count+' Windows-shaped invocations/escaping checks pass current cross-spawn 8; descriptors close after success and read failure.');
