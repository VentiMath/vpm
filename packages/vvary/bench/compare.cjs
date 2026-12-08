'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'..');
const upstream=root+'/test/fixtures/vary-2.0.0.mjs',control=require(upstream),cases=[];
for(const [name,header,fields] of [
 ['first field','','Origin'],['duplicate','Accept, Origin','origin'],['append field','Accept','Origin'],
 ['wildcard','Accept, *',['Origin','Cookie']],['HTTP whitespace','Accept,\tOrigin','origin,\tCookie'],
 ['1000 fields',Array.from({length:500},(_,i)=>'X-'+i).join(', '),Array.from({length:1000},(_,i)=>'X-'+i)]
]){const expected=control.append(header,fields);cases.push({name,make(file){const {append}=require(file);return()=>append(header,fields);},validate(value){assert.equal(value,expected);}});}
for(const [name,method,input] of [['parse list','parse','Accept,\tOrigin, Cookie'],['format list','format',['Accept','Origin','Cookie']]]){
 const expected=control[method](input);cases.push({name,make(file){const fn=require(file)[method];return()=>fn(input);},validate(value){assert.deepEqual(value,expected);}});
}
cases.push({name:'response append',make(file){const {vary}=require(file);const res={value:'',getHeader(){return this.value;},setHeader(_name,value){this.value=value;}};return()=>{res.value='Accept';vary(res,'Origin');return res.value;};},validate(value){assert.equal(value,'Accept, Origin');}});
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:root,cases,files:['index.js','fields.cjs','legacy.js','package.json','bench/compare.cjs','test/fixtures/vary-2.0.0.mjs']}).catch(e=>{console.error(e);process.exitCode=1;});
