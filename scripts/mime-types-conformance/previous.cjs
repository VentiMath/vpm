'use strict';
const {execFileSync}=require('node:child_process'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../..'),previous={exports:{}};
const commit='0bdd348075cd1932a5b6bdb79733412fd33da0ef';
vm.compileFunction(execFileSync('git',['show',commit+':packages/vmime-types/index.js'],{cwd:root,encoding:'utf8'}),['require','module','exports'])(createRequire(root+'/packages/vmime-types/package.json'),previous,previous.exports);
const current=require(root+'/packages/vmime-types');
let seed=4291,comparisons=0;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const types=['text/plain','text/html','application/json','application/pdf','text/x-new','text/','Text/HTML','\ttext/plain '];
const fields=['foo=bar','CHARSET=ascii','charset="utf-16"','note="charset"','notcharset=utf8','a =b','a= b','a="x;y"','a="x\\"y"','a="\\\\"','a="☃"','a="x\ny"','bare','','a=','a="open','a="\x80\xff"'];
for(let i=0;i<20000;i++){
 let input=types[random(types.length)];for(let k=random(8);k>0;k--)input+='; '+fields[random(fields.length)];
 for(const name of ['charset','extension','contentType']){assert.equal(current[name](input),previous.exports[name](input),name+': '+JSON.stringify(input));comparisons++;}
}
console.log(JSON.stringify({previousCommit:'0bdd348075cd1932a5b6bdb79733412fd33da0ef',seed:4291,headers:20000,comparisons}));
