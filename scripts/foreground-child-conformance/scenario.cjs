'use strict';
const fs=require('node:fs'),{foregroundChild}=require(process.argv[2]);
const mode=process.argv[3],write=v=>fs.writeSync(1,JSON.stringify(v)+'\n');
const checks=()=>Object.fromEntries(['exit','SIGTERM','SIGINT','message'].map(name=>[name,process.listenerCount(name)]));
const before=checks();
const source=mode==='signal-child'?'process.kill(process.pid,"SIGTERM");setInterval(()=>{},1000)':mode==='ipc'?'process.on("message",m=>{process.send({echo:m});process.exit(0)});process.send({ready:true})':mode==='forward'?'process.on("SIGTERM",()=>{require("node:fs").writeSync(1,JSON.stringify("child received SIGTERM")+"\\n");process.exit(6)});require("node:fs").writeSync(1,JSON.stringify("ready")+"\\n");setInterval(()=>{},1000)':'process.stdout.write(JSON.stringify("child")+"\\n");process.exit(3)';
const cleanup=(code,signal,info)=>{
 write({code,signal,watchdog:typeof info.watchdogPid==='number'});
 if(mode==='keep'||mode==='ipc'){setTimeout(()=>{write({listeners:checks(),before});if(process.connected)process.disconnect();},20);return false;}
 if(mode==='code')return 8;
 if(mode==='async')return new Promise(resolve=>setTimeout(()=>{write('async cleanup');resolve(9)},20));
 if(mode==='reject')return Promise.reject(Error('cleanup rejected'));
 if(mode==='signal-result')return 'SIGTERM';
};
if(mode==='ipc')process.on('message',m=>{if(m==='ping')write('existing IPC listener');});
const child=foregroundChild(process.execPath,['-e',source],{},cleanup);
if(mode==='forward')setTimeout(()=>process.kill(process.pid,'SIGTERM'),150);
if(mode==='missing')throw Error('wrong scenario');
