'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const values=[200,201,204,301,302,304,400,401,403,404,409,413,418,422,429,500,502,503,504];
const phrases=['OK','Created','No Content','Moved Permanently','Found','Not Modified','Bad Request','Unauthorized','Forbidden','Not Found','Conflict','Payload Too Large',"I'm a Teapot",'Unprocessable Entity','Too Many Requests','Internal Server Error','Bad Gateway','Service Unavailable','Gateway Timeout'];
const specs=[['legacy numeric code',api=>api.legacy,values,phrases],['legacy numeric string',api=>api.legacy,values.map(String),phrases],['legacy reason phrase',api=>api.legacy,phrases,values],['current message table',api=>code=>api.current.message[code],[200,404,413,422],['OK','Not Found','Content Too Large','Unprocessable Content']]];
for(const [name,selected] of [['isEmpty',[204,205,304]],['isRedirect',[300,301,302,303,307,308]],['isRetry',[502,503,504]]])specs.push([name,api=>api.current[name],values,values.map(n=>selected.includes(n))]);
const cases=specs.map(([name,select,inputs,outputs])=>({name,make(file){const fn=select(require(file));let i=0;return()=>{const at=i++%inputs.length;return {value:fn(inputs[at]),expected:outputs[at]};};},validate(x){assert.equal(x.value,x.expected);}}));
require('../../../scripts/bench-process.cjs').run({root,upstream:path.join(__dirname,'upstream.cjs'),vpm:path.join(__dirname,'vpm.cjs'),cases,files:['index.js','legacy.js','codes.json','package.json','bench/process.cjs','bench/upstream.cjs','bench/vpm.cjs','test/fixtures/statuses-2.0.2','../../scripts/statuses-conformance/node_modules/statuses/dist','../../scripts/statuses-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1;});
