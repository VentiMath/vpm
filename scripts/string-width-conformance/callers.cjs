'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{createRequire}=require('node:module'),assert=require('node:assert/strict');
const own=require(process.env.VPM_WIDTH_ENTRY||path.resolve(__dirname,'../../packages/vstring-width/index.cjs'));
function caller(width){const cache=new Map();let calls=0;function load(file){if(cache.has(file))return cache.get(file).exports;const local=createRequire(file),m={exports:{}};cache.set(file,m);const req=id=>{if(id==='string-width')return s=>{calls++;return width(s);};const target=local.resolve(id);return /[/\\]wrap-ansi[/\\]index\.js$/.test(target)?load(target):local(id);};vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file})(req,m,m.exports);return m.exports;}
 return {api:load(require.resolve('@ionic/utils-terminal/dist/format.js')),calls:()=>calls};}
const old=require(createRequire(require.resolve('@ionic/utils-terminal')).resolve('string-width')),a=caller(own),b=caller(old);let count=0;
for(const s of ['plain text','中文 resources','\x1b[31mred words\x1b[m','e\u0301 text','👩‍👩‍👧‍👦 help']){
 for(const width of [8,20,80]){assert.equal(a.api.wordWrap(s,{width}),b.api.wordWrap(s,{width}));count++;}
 assert.equal(a.api.columnar([[s,'help'],['short','next']],{}),b.api.columnar([[s,'help'],['short','next']],{}));count++;
 assert.equal(a.api.stringWidth(s),b.api.stringWidth(s));count++;
}
assert(a.calls()>20);assert.equal(a.calls(),b.calls());console.log(count+' unchanged Ionic width/wrap/table comparisons, '+a.calls()+' real calls pass.');
