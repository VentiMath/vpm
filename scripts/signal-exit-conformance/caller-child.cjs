'use strict';
const fs=require('node:fs'),vm=require('node:vm'),{createRequire}=require('node:module');
const replacement=require(process.argv[2]),kind=process.argv[3];
const file=require.resolve(kind==='ionic'?'@ionic/utils-process':'foreground-child'),local=createRequire(file),m={exports:{}};
vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file})(name=>name==='signal-exit'?replacement:local(name),m,m.exports);
if(kind==='ionic'){m.exports.onExit(()=>fs.writeSync(1,'cleanup\n'));process.exit(4);}
else m.exports.foregroundChild(process.execPath,['-e','process.exit(3)'],(code,signal,info)=>{fs.writeSync(1,JSON.stringify({code,signal,watchdog:typeof info.watchdogPid==='number'})+'\n');return false;});
