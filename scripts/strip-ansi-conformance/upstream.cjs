'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const strip=process.env.VPM_STRIP_ANSI_CONTROL?require('strip-ansi').default:require(process.env.VPM_STRIP_ANSI_ENTRY||path.resolve(__dirname,'../../packages/vstrip-ansi/index.cjs'));let groups=0,assertions=0;
const source=fs.readFileSync(__dirname+'/upstream/test.js','utf8').replace(/^import .*;\r?\n/gm,'');
vm.runInNewContext(source,{stripAnsi:strip,test:(name,fn)=>{fn({is(a,b){assert.equal(a,b,name);assertions++;}});groups++;}},{filename:'strip-ansi-upstream/test.js'});
console.log(groups+' pinned upstream groups, '+assertions+' assertions pass.');
