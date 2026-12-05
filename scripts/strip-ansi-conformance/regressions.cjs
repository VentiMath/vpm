'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),native=require('node:util').stripVTControlCharacters;
const own=require(process.env.VPM_STRIP_ANSI_ENTRY||path.resolve(__dirname,'../../packages/vstrip-ansi/index.cjs')),upstream=require('strip-ansi').default;
const cases=[['C1 OSC without unrelated ESC','\x9d8;;https://example.test\x07link\x9d8;;\x07','link'],['C1 DCS without unrelated ESC','\x900;payload\x9cx','x'],['OSC URL with a space','\x1b]8;;https://a b\x07link\x1b]8;;\x07','link'],['colon-delimited color','\x1b[38:2::100:200:0mtext','text'],['fixed-length palette','\x1b]P0123456text','text'],['save cursor before text','\x1b7text','text']];
const record={runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,upstream:'strip-ansi 7.2.0 / ansi-regex 6.6.0',cases:cases.map(([name,input,expected])=>{const value=own(input);assert.equal(value,expected);return {name,input,expected,vpm:value,upstream:upstream(input),native:native(input)};})};
assert.notEqual(record.cases[0].upstream,record.cases[0].vpm);assert.notEqual(record.cases[1].upstream,record.cases[1].vpm);
if(process.env.RECORD)fs.writeFileSync(process.env.RECORD,JSON.stringify(record,null,2)+'\n');
console.log('Current-upstream C1 omissions and runtime-native results recorded; VPM passes all six cases.');
