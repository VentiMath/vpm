'use strict';
// Test-only module boundary injection. Original algorithms remain unchanged;
// ESM import/export syntax is adapted so Node and Bun can run Windows-shaped
// controls against one deterministic filesystem without spawning cmd on macOS.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createRequire}=require('node:module');
module.exports=function load(file,bindings={},cache=new Map()){
 if(cache.has(file))return cache.get(file).exports;
 const module={exports:{}};cache.set(file,module);const local=createRequire(file);
 let source=fs.readFileSync(file,'utf8');
 source=source.replace(/^import\s+(.*?)\s+from\s+['"]([^'"]+)['"];?$/gm,(_,what,id)=>{
  if(what.startsWith('* as '))return 'const '+what.slice(5)+' = require('+JSON.stringify(id)+');';
  return 'const '+what+' = require('+JSON.stringify(id)+');';
 });
 source=source.replace(/^export\s*\{([\s\S]*?)\};?/gm,(_,names)=>'Object.assign(module.exports,{'+names.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const [name,alias]=x.split(/\s+as\s+/);return (alias||name)+':'+name}).join(',')+'});');
 const request=id=>Object.hasOwn(bindings,id)?bindings[id]:id.startsWith('.')?load(local.resolve(id),bindings,cache):local(id);
 vm.runInNewContext('(function(require,module,exports){'+source+'\n})',{process:bindings.process||process,Buffer,console,setTimeout,clearTimeout,queueMicrotask},{filename:file})(request,module,module.exports);
 return module.exports;
};
