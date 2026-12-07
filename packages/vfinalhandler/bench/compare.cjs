'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Response}=require('../test/helpers.cjs');
const root=path.resolve(__dirname,'..');
const rows=[
 ['short 404',{url:'/missing?query=1'},404,'Cannot GET /missing'],
 ['long 404',{url:'/'+'a'.repeat(8192)+'/&tail'},404,'/&amp;tail'],
 ['production error',{error:{status:500}},500,'Internal Server Error'],
 ['development stack',{env:'development',error:{stack:'Error: failed\n'+('    at handle (/workspace/'+'module'.repeat(8)+'.js:10:1)\n').repeat(16)}},500,'Error: failed<br>'],
 ['HEAD error',{method:'HEAD',error:{status:403}},403,'']
];
const cases=rows.map(([name,input,status,body])=>({name,make(file){const handler=require(file);return()=>{const req={url:input.url,method:input.method||'GET',httpVersionMajor:1,complete:true,readable:false,socket:{readable:true,writable:true}};const res=new Response();handler(req,res,{env:input.env||'production'})(input.error);return res;};},validate(res){assert.equal(res.statusCode,status);assert.equal(res.ends,1);assert.equal(res.headers['x-content-type-options'],'nosniff');assert.equal(res.headers['content-type'],'text/html; charset=utf-8');if(input.method==='HEAD'){assert.equal(res.body,'');assert(res.headers['content-length']>100);}else{assert(res.body.includes(body));assert.equal(res.headers['content-length'],Buffer.byteLength(res.body));}}}));
const files=['bench/compare.cjs','test/helpers.cjs','../../scripts/finalhandler-conformance/package-lock.json','../../scripts/finalhandler-conformance/node_modules/finalhandler/index.js'];
const visited=new Set();function sources(name){if(visited.has(name))return;visited.add(name);const folder=path.resolve(root,'..',name),metadata=require(folder+'/package.json');files.push(path.relative(root,folder+'/package.json'));for(const file of metadata.files)if(/\.(?:cjs|mjs|js)$/.test(file)||file==='codes.json')files.push(path.relative(root,folder+'/'+file));for(const dependency of Object.keys(metadata.dependencies||{}))sources(dependency);}
sources('vfinalhandler');
require('../../../scripts/bench-process.cjs').run({root,upstream:path.resolve(root,'../../scripts/finalhandler-conformance/node_modules/finalhandler'),vpm:root,cases,files}).catch(error=>{console.error(error);process.exitCode=1;});
