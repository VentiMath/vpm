'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const own=require(process.env.VPM_WIDTH_ENTRY||path.resolve(__dirname,'../../packages/vstring-width/index.cjs')),upstream=require('string-width').default;
const rows=[['C1 OSC title','\x9dtitle\x07x',1],['C1 hyperlink','\x9d8;;https://example.test\x9clink\x9d8;;\x9c',4],['C1 DCS','\x90opaque\x9clink',4]].map(([name,input,expected])=>{const actual=own(input),before=upstream(input);assert.equal(actual,expected);assert.notEqual(before,expected);return {name,input,expected,upstream:before,vpm:actual};});
console.log(JSON.stringify(rows,null,2));
