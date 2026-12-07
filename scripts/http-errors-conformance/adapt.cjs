'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=root=>{
 const file=root+'/test/test.js';let text=fs.readFileSync(file,'utf8');
 const start=text.indexOf("describe('when status 300'");const end=text.indexOf("describe('when status 404'",start);assert(start>0&&end>start);
 let block=text.slice(start,end);
 for(const [before,after] of [["this.error.message, 'Multiple Choices'","this.error.message, 'Internal Server Error'"],["this.error.name, 'Error'","this.error.name, 'InternalServerError'"],["this.error.status, 300","this.error.status, 500"],["this.error.statusCode, 300","this.error.statusCode, 500"]]){assert(block.includes(before));block=block.replace(before,after);}
 block=block.replace('when status 300', 'when status 300 is normalized to 500 (VPM contract)');
 fs.writeFileSync(file,text.slice(0,start)+block+text.slice(end));
};
