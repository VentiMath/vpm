'use strict';
const fs=require('node:fs'),vm=require('node:vm'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const own=require(process.env.VPM_SHEBANG_COMMAND_ENTRY||'../../packages/vshebang-command/index.cjs'),upstream=require('shebang-command');
const file=require.resolve('cross-spawn/lib/util/readShebang'),source=fs.readFileSync(file,'utf8'),req=createRequire(file);
function reader(command){const module={exports:{}};vm.runInThisContext('(function(require,module,exports){'+source+'\n})',{filename:file})(id=>id==='shebang-command'?command:req(id),module,module.exports);return module.exports}
const a=reader(own),b=reader(upstream),dir=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-shebang-command-'));
try{for(const text of ['', '#!','#!/bin/sh','#!/bin/sh\nbody','#!/usr/bin/env node\r\nbody','#!/bin/bash -e -x\nbody','#!'+('a'.repeat(200))]){const f=dir+'/script';fs.writeFileSync(f,text);assert.equal(a(f),b(f))}assert.equal(a(dir+'/missing'),b(dir+'/missing'));console.log('Eight unchanged cross-spawn file-reader cases pass.')}finally{fs.rmSync(dir,{recursive:true,force:true})}
