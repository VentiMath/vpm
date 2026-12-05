'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const strip=require(process.env.VPM_STRIP_ANSI_ENTRY||path.resolve(__dirname,'../index.cjs'));
test('plain Unicode, whitespace and isolated controls are preserved',()=>{for(const s of ['', 'a\nb\tλ\r\n👨‍👩‍👧‍👦','\x07\x18\x1a\x9c','\ud800','plain'])assert.equal(strip(s),s);});
test('CSI parameters, private modes, intermediate bytes and C1 forms',()=>{for(const seq of ['\x1b[38:2::100:200:0m','\x9b31m','\x1b[?25l','\x1b[1;2 q','\x1b[>0;276;0c'])assert.equal(strip(seq+'text'),'text');});
test('C1 strings strip without needing an unrelated ESC',()=>{for(const [intro,end] of [['\x9d','\x07'],['\x90','\x9c'],['\x98','\x1b\\'],['\x9e','\x9c'],['\x9f','\x9c']])assert.equal(strip('a'+intro+'opaque'+end+'b'),'ab');});
test('OSC hyperlinks and multiline titles keep visible labels',()=>{assert.equal(strip('\x1b]8;;https://a b\x07link\x1b]8;;\x07'),'link');assert.equal(strip('a\x1b]0;title\nsecond\x1b\\b'),'ab');});
test('palette and short escapes preserve immediately following text',()=>{assert.equal(strip('\x1b]P0123456text'),'text');assert.equal(strip('\x1b]Rtext\x07later'),'text\x07later');assert.equal(strip('\x1b7text\x1b8more'),'textmore');assert.equal(strip('\x1b(0text'),'text');});
test('truncated and cancelled strings preserve their payload',()=>{for(const s of ['\x1b]unfinished','\x9dunfinished','\x1b[123;','\x1b]a\x18b','\x1b]a\x1ab'])assert.equal(strip(s),s);assert.equal(strip('\x1b]unfinished\x1b[31mtext'),'\x1b]unfinishedtext');assert.equal(strip('\x1b]title\x1b[31mvisible\x07after'),'\x1b]titlevisible\x07after');});
test('repeat calls have no recognizer-state leakage and types stay strict',()=>{for(let i=0;i<100;i++){assert.equal(strip('\x1b[31mx\x1b[m'),'x');assert.equal(strip('plain'),'plain');assert.throws(()=>strip(null),TypeError);}for(const v of [undefined,1,{},[],true,new String('x'),Symbol()])assert.throws(()=>strip(v),TypeError);});
test('large malformed payloads are preserved without recursive rescanning',{timeout:3000},()=>{const input='\x1b]'+('title;'.repeat(200000));assert.equal(strip(input),input);const repeated='\x1b]unterminated'.repeat(100000);assert.equal(strip(repeated),repeated);});

test('hyperlink fast path preserves cancellation and visible nested-string text',()=>{
 for(const intro of ['\x1b]','\x9d'])for(const end of ['\x07','\x1b\\','\x9c']){
  assert.equal(strip(intro+'8;id=1;https://例.test/a b'+end+'\x1b[31mLabel\x1b[m'+intro+'8;;'+end),'Label');
  for(const cancel of ['\x18','\x1a','\x90']){
   const input=intro+'8;;before'+cancel+'after'+end;
   const expected=cancel==='\x90'&&end!=='\x07'?intro+'8;;before':input;
   assert.equal(strip(input),expected);
  }
 }
 // A provisional replacement inside an invalid outer OSC must not make it valid.
 assert.equal(strip('\x1b]outer\x1b]8;;uri\x07visible\x07end'),'\x1b]outervisible\x07end');
 assert.equal(strip('\x1b]8;;uri\x1b[31mvisible\x07end'),'\x1b]8;;urivisible\x07end');
});

test('segments are lossless and match default stripping for layout',()=>{
 for(const s of ['', 'plain', '\x1b[31mred\x1b[m', '\x9dtitle\x07x', '\x1b]outer\x1b]8;;uri\x07text\x07end']){const parts=strip.segments(s);assert.equal(parts.map(p=>p[0]).join(''),s);assert.equal(parts.filter(p=>!p[1]).map(p=>p[0]).join(''),strip(s));}
 assert.throws(()=>strip.segments(null),TypeError);
});
