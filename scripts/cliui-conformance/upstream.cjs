'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module'),{stripVTControlCharacters}=require('node:util');
const api=process.env.VPM_CLIUI_CONTROL?require('@isaacs/cliui'):require(process.env.VPM_CLIUI_ENTRY||'../../packages/visaacs-cliui/index.cjs');
const differences=require('./differences.json');let assertions=0,tests=0,adapted=0;const pending=[];
function context(name){return {
 test(label,fn){tests++;const task=Promise.resolve().then(()=>fn(context(label))).catch(error=>{error.message=label+': '+error.message;throw error;});pending.push(task);return task;},
 equal(a,b,message){assert.equal(a,b,message);assertions++;},
 strictSame(a,b,message){const difference=differences[name];if(difference&&!process.env.VPM_CLIUI_CONTROL){assert.deepEqual(b,difference.upstream,'Pinned upstream expectation changed');assert.deepEqual(a,difference.vpm,difference.reason);adapted++;}else assert.deepEqual(a,b,message);assertions++;},
 ok(a,message){assert(a,message);assertions++;}
};}
const chalk={level:1};for(const [name,code] of [['red',31],['green',32],['blue',34]])chalk[name]=text=>'\x1b['+code+'m'+text+'\x1b[39m';
let source=fs.readFileSync(__dirname+'/upstream/cliui.ts','utf8').replace(/^import .*$/mg,'');source=globalThis.Bun?new Bun.Transpiler({loader:'ts'}).transformSync(source):stripTypeScriptTypes(source);
new Function('t','cliui','stripAnsi','chalk',source)(context('root'),api.cliui,stripVTControlCharacters,chalk);
(async()=>{let done=0;while(done<pending.length){const batch=pending.slice(done);done=pending.length;await Promise.all(batch);}assert.equal(adapted,process.env.VPM_CLIUI_CONTROL?0:2);console.log(tests+' pinned upstream test groups / '+assertions+' assertions; '+adapted+' explicit centered-column corrections.');})().catch(e=>{console.error(e);process.exitCode=1});
