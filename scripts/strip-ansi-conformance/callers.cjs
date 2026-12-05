'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{createRequire}=require('node:module'),assert=require('node:assert/strict');
const own=require(process.env.VPM_STRIP_ANSI_ENTRY||path.resolve(__dirname,'../../packages/vstrip-ansi/index.cjs'));
function caller(strip){
 const cache=new Map();let injections=0,calls=0;
 function load(file){if(cache.has(file))return cache.get(file).exports;const local=createRequire(file),m={exports:{}};cache.set(file,m);
  const requireWithStrip=id=>{
   if(id==='strip-ansi'){injections++;return s=>{calls++;return strip(s);};}
   const resolved=local.resolve(id);if(/[/\\](?:string-width|wrap-ansi)[/\\]index\.js$/.test(resolved))return load(resolved);
   return local(id);
  };
  vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file})(requireWithStrip,m,m.exports);return m.exports;
 }
 const format=load(require.resolve('@ionic/utils-terminal/dist/format.js'));return {format,count:()=>({calls,injections})};
}
let comparisons=0;
for(const control of [require('strip-ansi-six'),require('strip-ansi').default]){
 const a=caller(own),b=caller(control);
 for(const text of ['plain text','\x1b[31mred\x1b[0m and green','\x1b[1mbold 中文 👩‍🏫\x1b[m','\x1b]8;;https://example.test\x07link\x1b]8;;\x07','line one\n\x1b[34mline two\x1b[m']){
  for(const method of ['stripAnsi','stringWidth']){assert.equal(a.format[method](text),b.format[method](text));comparisons++;}
  for(const width of [8,20,80]){assert.equal(a.format.wordWrap(text,{width,indentation:2,append:'|'}),b.format.wordWrap(text,{width,indentation:2,append:'|'}));comparisons++;}
  assert.equal(a.format.columnar([[text,'other'],['short','value']],{headers:['Name','Value']}),b.format.columnar([[text,'other'],['short','value']],{headers:['Name','Value']}));comparisons++;
 }
 assert(a.count().injections>=3);assert(a.count().calls>100);assert.deepEqual(a.count(),b.count());
 console.log('Ionic actual strip calls:',a.count().calls,'through',a.count().injections,'unchanged import sites.');
}
console.log(comparisons+' unchanged Ionic stripping, width, wrap and table comparisons pass.');
