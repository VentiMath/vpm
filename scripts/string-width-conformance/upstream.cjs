'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const width=process.env.VPM_WIDTH_CONTROL?require('string-width').default:require(process.env.VPM_WIDTH_ENTRY||path.resolve(__dirname,'../../packages/vstring-width/index.cjs'));
const source=fs.readFileSync(__dirname+'/upstream/test.mjs','utf8').replace(/^import .*;\r?\n/gm,'');
let count=0;vm.runInNewContext(source,{stringWidth:width,assert,process,test:(name,fn)=>{try{fn();count++;}catch(e){throw new Error(name,{cause:e});}}},{filename:'string-width-9-tests.mjs'});
console.log(count+' original upstream test groups pass.');
