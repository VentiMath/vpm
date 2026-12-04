'use strict';
const assert=require('node:assert/strict'),own=require(process.env.VPM_JACKSPEAK_ENTRY||'../../packages/vjackspeak/index.cjs'),up=require('jackspeak');let count=0;
for(const level of [1,2,3,4,5,6])for(const kind of ['plain','list','code','pre']){
 const build=api=>{const j=api.jack({usage:'math-tools [options] <files>'}).heading('Math resources').description('Read and inspect contest problem resources.').flag({help:{short:'h',description:'Show help'}}).heading('Section',level).opt({mode:{short:'m',validOptions:['plain','json'],description:'Output mode'}}).numList({scores:{description:'Allowed scores'}});
 if(kind==='plain')j.description('one sentence continues\n  on the next line\n\nanother paragraph');
 if(kind==='list')j.description('choices:\n- first\n- second');
 if(kind==='code')j.description('Example:\n\n```\n  math-tools --help\n  math-tools --mode=json\n```');
 if(kind==='pre')j.description(' preformatted\n    text',{pre:true});return j;};
 for(const method of ['usage','usageMarkdown','toJSON']){const a=build(own)[method](),b=build(up)[method]();if(method==='usageMarkdown'&&kind==='code'){assert(!a.includes('\u200b'));assert.deepEqual(a,b.replace(/\u200b/g,''));}else assert.deepEqual(a,b,level+' '+kind+' '+method);count++;}
}
console.log(count+' current help/Markdown/metadata comparisons pass.');
