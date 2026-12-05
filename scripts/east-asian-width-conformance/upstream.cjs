'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const api=process.env.VPM_EAW_CONTROL?require('get-east-asian-width'):require(process.env.VPM_EAW_ENTRY||path.resolve(__dirname,'../../packages/vget-east-asian-width/index.cjs'));let groups=0,assertions=0;
const source=fs.readFileSync(__dirname+'/upstream/test.js','utf8').replace(/^import .*;\r?\n/gm,'');
vm.runInNewContext(source,{...api,test:(name,fn)=>{fn({is(a,b){assert.equal(a,b,name);assertions++;},throws(fn,options){assert.throws(fn,e=>e.name===options.instanceOf.name);assertions++;}});groups++;}},{filename:'get-east-asian-width-upstream/test.js'});
console.log(groups+' pinned upstream groups, '+assertions+' assertions pass.');
