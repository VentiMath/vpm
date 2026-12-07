"use strict";
const rows = [
 ['short plain text', 'Cannot GET /missing-'],
 ['short redirect text', 'Redirecting to /?a=1&b='],
 ['short markup', '<p title="quoted">Hello & goodbye</p>'],
 ['2 KB plain text', 'plain text '.repeat(200)],
 ['2 KB, early escape', '<' + 'plain text '.repeat(200)],
 ['2 KB, late escape', 'plain text '.repeat(200) + '<'],
 ['2 KB, sparse escapes', ('<hello' + 'plain text '.repeat(20) + '>').repeat(10)],
 ['1 KB, dense escapes', `<&'">`.repeat(200)],
 ['Unicode with escapes', '😀é你好&'.repeat(100)],
];
const entity={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
module.exports=Object.fromEntries(rows.map(([name,prefix])=>[name,Array.from({length:32},(_,i)=>{const input=prefix+i;return {input,output:Array.from(input,c=>entity[c]||c).join('')};})]));
