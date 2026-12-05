'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const strip=require(process.env.VPM_STRIP_ANSI_ENTRY||path.resolve(__dirname,'../../packages/vstrip-ansi/index.cjs'));
const target=require('strip-ansi').default,old=require('strip-ansi-six');let count=0;
const check=text=>{const value=strip(text);assert.equal(value,target(text),JSON.stringify(text));const parts=strip.segments(text);assert.equal(parts.map(p=>p[0]).join(''),text);assert.equal(parts.filter(p=>!p[1]).map(p=>p[0]).join(''),value);count++;};
// Force the upstream fast path to engage its current ansi-regex recognizer,
// including C1 control-string introducers that strip-ansi itself overlooks.
const full=text=>check('\x1b[m'+text);
for(let a=0;a<256;a++)for(let b=0;b<256;b++)full('\x1b'+String.fromCharCode(a,b)+'visible');
for(const intro of ['\x1b]','\x9d','\x1bP','\x90','\x1bX','\x98','\x1b^','\x9e','\x1b_','\x9f','\x1bk'])
 for(const payload of ['title','8;;https://example.test/a b','0;first\nsecond','opaque\x07payload',''])
 for(const end of ['\x07','\x1b\\','\x9c','','\x18','\x1a','\x1b[31m'])full('a'+intro+payload+end+'visible');
for(const intro of ['\x1b[','\x9b'])for(const param of ['','0','38;2;100;200;0','38:2::100:200:0','?25','>0;276;0','=1','1;'.repeat(100)])for(const middle of ['',' ','!',' $'])for(let end=0x40;end<=0x7e;end++)full('a'+intro+param+middle+String.fromCharCode(end)+'b');
let seed=173;const bytes=['\x1b','\x90','\x98','\x9b','\x9c','\x9d','\x9e','\x9f','[',']','P','R','k','\\','\x07','\x18','\x1a','1',';','0','m',' ','x','\n','λ','😀'];
for(let i=0;i<10000;i++){let s='';for(let j=0;j<40;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;s+=bytes[seed%bytes.length];}full(s);}
for(let i=0;i<256;i++){const text='before\x1b[38;5;'+i+'mtext\x1b[0mafter';assert.equal(strip(text),old(text));check(text);}
for(const v of [null,undefined,42,true,{},[],new String('text'),Symbol('x')])assert.throws(()=>strip(v),{name:'TypeError',message:'Expected a `string`, got `'+typeof v+'`'});
console.log(count+' current recognizer/structured/fuzz and app-color comparisons pass.');
