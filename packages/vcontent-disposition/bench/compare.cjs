'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'..');
const upstream=root+'/test/fixtures/content-disposition-3.1.0.mjs',control=require(upstream),cases=[];
const plain=x=>x&&typeof x==='object'?{type:x.type,parameters:{...x.parameters}}:x;
for(const [name,method,input,options] of [
 ['create ASCII','create','report.pdf'],['create Unicode','create','雪-📚.pdf'],
 ['parse short','parse','attachment; filename=report.pdf'],
 ['parse extended','parse',"attachment; filename=snow.pdf; filename*=UTF-8''%E9%9B%AA.pdf"],
 ['parse multipart','parse','form-data; name="file"; filename="a%22b%0D%0Ac.txt"',{multipart:true}],
 ['parse mixed case','parse',' Attachment ; FILENAME = report.pdf'],
 ['parse 4 KiB quoted','parse','attachment; filename="'+'abc '.repeat(1024)+'"'],
 ['parse dense escapes','parse','attachment; filename="'+'abc\\" def\\\\ '.repeat(64)+'"'],
 ['format ASCII','format',{type:'attachment',parameters:{filename:'report.pdf'}}],
 ['format Unicode','format',{type:'attachment',parameters:{filename:'雪.pdf'}}],
 ['encode Unicode','encodeExtended','café 📚.pdf'],
 ['decode Latin-1','decodeExtended',"ISO-8859-1''caf%E9.pdf"]
]){
 const expected=plain(control[method](input,options));
 cases.push({name,make(file){const fn=require(file)[method];return()=>fn(input,options);},validate(value){assert.deepEqual(plain(value),expected);}});
}
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:root,cases,files:['index.js','headers.cjs','package.json','bench/compare.cjs','test/fixtures/content-disposition-3.1.0.mjs']}).catch(e=>{console.error(e);process.exitCode=1;});
