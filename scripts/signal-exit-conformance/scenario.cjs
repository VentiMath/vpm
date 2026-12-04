'use strict';
const [entry,kind,other]=process.argv.slice(2),api=require(entry),on=api.onExit||api;
const fs=require('node:fs'),write=value=>fs.writeSync(1,JSON.stringify(value)+'\n');
if(kind==='self-remove'){const off=on(()=>{write('first');off();});on(()=>write('second'));}
else if(kind==='duplicate'){const callback=()=>write('kept');const off=on(callback);on(callback);off();off();}
else if(kind==='remove'){const done=on(()=>write('removed'));done();done();on(()=>write('kept'));}
else if(kind==='order'){on((code,sig)=>write(['last',code,sig]),{alwaysLast:true});process.on('exit',()=>write('native'));on((code,sig)=>write(['regular',code,sig]));}
else if(kind==='exit'){on((code,sig)=>write([code,sig]));process.exit(7);}
else if(kind==='throw'){on((code,sig)=>write([code,sig]));throw Error('controlled failure');}
else if(kind==='handled'){on((code,sig)=>{write([code,sig]);return true;});process.kill(process.pid,'SIGTERM');setTimeout(()=>write('alive'),50);}
else if(kind==='listener'){on((code,sig)=>write(['exit',code,sig]));process.on('SIGTERM',()=>write('user'));process.kill(process.pid,'SIGTERM');setTimeout(()=>{},50);}
else if(kind==='mixed'){const second=require(other);on((code,sig)=>write(['first',code,sig]));(second.onExit||second)((code,sig)=>write(['second',code,sig]));process.kill(process.pid,'SIGTERM');setInterval(()=>{},1000);}
else if(kind==='signal'){on((code,sig)=>write([code,sig]));process.kill(process.pid,'SIGTERM');setInterval(()=>{},1000);}
else on((code,sig)=>write([code,sig]));
