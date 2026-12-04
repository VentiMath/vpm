'use strict';
const assert=require('node:assert/strict');
const own=require(process.env.VPM_SHEBANG_COMMAND_ENTRY||'../../packages/vshebang-command/index.cjs'),upstream=require('shebang-command');
let count=0;
const heads=['#!','#! ','#!  ','#!\t','no\n#!','\ufeff#!'],paths=['','/bin/sh','/usr/bin/env','/bin/','node','/long/'+ 'x'.repeat(1024),'/🧪/tool'],tails=['',' ',' -e',' -e -x','  arg','\targ',' node',' -S node'],ends=['','\ncode','\rcode','\r\ncode','\u2028code','\u2029code'];
for(const head of heads)for(const path of paths)for(const tail of tails)for(const end of ends){const text=head+path+tail+end;assert.equal(own(text),upstream(text),JSON.stringify(text));count++}
console.log(count+' exact shebang-command 2.0.0 comparisons pass.');
