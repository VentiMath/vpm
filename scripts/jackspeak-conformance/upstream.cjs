'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const api=process.env.VPM_JACKSPEAK_CONTROL?require('jackspeak'):require(process.env.VPM_JACKSPEAK_ENTRY||'../../packages/vjackspeak/index.cjs');let groups=0,checks=0;const pending=[];
const t={test(name,fn){groups++;const task=Promise.resolve().then(()=>fn(t));pending.push(task);return task;},throws(fn){assert.throws(fn);checks++;},doesNotThrow(fn){assert.doesNotThrow(fn);checks++;}};
let code=fs.readFileSync(__dirname+'/upstream/field-validation.ts','utf8').replace(/^import .*$/mg,'');code=globalThis.Bun?new Bun.Transpiler({loader:'ts'}).transformSync(code):stripTypeScriptTypes(code);
new Function('t','Jack','jack',code)(t,api.Jack,api.jack);
Promise.all(pending).then(()=>console.log(groups+' pinned upstream field-validation groups / '+checks+' assertions pass.')).catch(e=>{console.error(e);process.exitCode=1});
