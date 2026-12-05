'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const entry=process.env.VPM_CLIUI_ENTRY||require.resolve('../index.cjs'),api=require(entry),{width,strip}=require(require('node:path').join(require('node:path').dirname(entry),'terminal.cjs'));
test('current named and legacy callable entry, DSL, reset and spans',()=>{assert.equal(api,api.cliui);const u=api({width:20});u.div('Title\n -h\tShow help');assert.equal(u.toString(),'Title\n -hShow help');u.resetOutput();u.span('ok');u.div({text:'ready',padding:[0,0,0,4]});assert.equal(u.toString(),'ok  ready');assert(u instanceof api.UI);});
test('column inputs remain untouched and resizing recalculates widths',()=>{const column=Object.freeze({text:'alpha beta gamma',padding:Object.freeze([0,0,0,0])}),u=api({width:20});u.div(column,'description');assert.match(u.toString(),/alpha beta/);u.width=40;assert.equal(u.toString(),'alpha beta gamma    description');assert.equal(column.width,undefined);});
test('centered columns retain their allocated width',()=>{const u=api({width:15});u.div('a',{text:'b',align:'center',padding:[0,1,0,1]},'c');const output=u.toString();assert.equal(output.indexOf('c'),10);assert.equal(output,'a      b  c');});
test('colored hard wrapping never drops glyphs',()=>{const u=api({width:3});u.div({text:'\x1b[32mgreen labels\x1b[39m'});assert.equal(u.toString(),'\x1b[32mgre\x1b[39m\n\x1b[32men\x1b[39m\n\x1b[32mlab\x1b[39m\n\x1b[32mels\x1b[39m');assert.equal(strip(u.toString()).replace(/\n/g,''),'greenlabels');});
test('grapheme clusters, full-width characters and NFC survive wrapping',()=>{const u=api({width:3});u.div({text:'a 👩‍👩‍👧‍👦 b e\u0301 中文'});const lines=u.toString().split('\n');assert(lines.every(line=>width(line)<=3));assert(u.toString().includes('👩‍👩‍👧‍👦'));assert(u.toString().includes('é'));assert.equal(width('🇨🇦👍🏽1️⃣'),6);assert.equal(width('中文'),4);});
test('terminal colors and OSC links remain local to wrapped lines',()=>{const u=api({width:5});u.div({text:'\x1b[1m\x1b[38;2;1;2;3mhello world\x1b[39m\x1b[22m'});const lines=u.toString().split('\n');assert.equal(strip(lines[0]),'hello');assert(lines[0].endsWith('\x1b[39m\x1b[22m'));assert(lines[1].startsWith('\x1b[1m\x1b[38;2;1;2;3m'));const link=api({width:3});link.div({text:'\x1b]8;;https://ventimath.org\x1b\\abcdef\x1b]8;;\x1b\\'});assert.equal(strip(link.toString()),'abc\ndef');assert.equal(link.toString().split('\n')[0].endsWith('\x1b]8;;\x1b\\'),true);});
test('unwrapped overflow keeps subsequent columns aligned on later lines',()=>{const u=api({wrap:false});u.div({text:'中文 resources',padding:[0,1,0,2]},{text:'next',padding:[1,0,0,0]});assert.equal(u.toString(),'  中文 resources\n'+' '.repeat(17)+'next');});
test('invalid dimensions fail predictably and narrow borders remain bounded',()=>{for(const width of [-1,Infinity,NaN,1.5])assert.throws(()=>api({width}),RangeError);assert.throws(()=>{const u=api();u.div({text:'a',padding:[0,-1,0,0]});u.toString();},RangeError);const u=api({width:2});u.div({text:'a',border:true});assert.equal(strip(u.toString()).replace(/[^a]/g,''),'a');});

test('zero-width guards preserve preformatted indentation',()=>{const u=api({width:30});u.div({text:'\u200b one\n\u200b    two'});assert.equal(u.toString(),'\u200b one\n\u200b    two');});

test('owned stripping and width cover colon colors, C1, palette and short controls',()=>{
 for(const [text,n] of [['\x1b[38:2::1:2:3mcolor\x1b[m',5],['\x9dtitle\x07x',1],['\x1b]P0123456x',1],['\x1b7text',4],['ﾊﾞ',2],['का',2],['⌚\ufe0e',1]])assert.equal(width(text),n);
});
test('colon and C1 styles stay local at line breaks',()=>{
 for(const open of ['\x1b[38:2::1:2:3m','\x9b31m']){
  const u=api({width:2});u.div(open+'abcd\x1b[39m');const lines=u.toString().split('\n');assert.deepEqual(lines.map(strip),['ab','cd']);assert(lines[0].endsWith('\x1b[39m'));assert(lines[1].startsWith(open[0]==='\x9b'?'\x1b[31m':open));
 }
 const u=api({width:2});u.div('\x9d8;;https://example.test\x9cabcd\x9d8;;\x9c');assert.deepEqual(u.toString().split('\n').map(strip),['ab','cd']);assert(u.toString().split('\n')[0].endsWith('\x1b]8;;\x1b\\'));
});
test('interleaved controls never split a visible grapheme',()=>{
 const u=api({width:1});u.div('e\x1b[31m\u0301Z\x1b[39m');const lines=u.toString().split('\n');assert.deepEqual(lines.map(strip),['e\u0301','Z']);assert(lines[0].endsWith('\x1b[39m'));assert(lines[1].startsWith('\x1b[31m'));
});
