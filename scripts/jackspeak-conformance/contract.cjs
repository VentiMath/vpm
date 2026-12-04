'use strict';
const assert=require('node:assert/strict');
const vpm=require(process.env.VPM_JACKSPEAK_ENTRY||'../../packages/vjackspeak/index.cjs'),controls=[require('jackspeak'),require('jackspeak-app')];let count=0;
function build(api,env={},options={}){return api.jack({envPrefix:'APP',env,...options}).flag({verbose:{short:'v',default:false},'no-verbose':{short:'V'}}).flagList({debug:{short:'d'}}).opt({output:{short:'o',default:'screen'},mode:{validOptions:['plain','json']}}).optList({include:{short:'I',delim:','}}).num({count:{short:'n',default:2,validate:n=>n>=-5}}).numList({score:{short:'s'}});}
const argumentsList=[[],['-vvV'],['--verbose','--no-verbose'],['-ddd','--no-debug'],['-oout','--output=last'],['-Ione','-Itwo'],['--include='],['-n','-5'],['--count=0x10'],['-s1','-s2'],['--mode=json'],['-','file'],['file','--','--unknown'],['--','--count'],['--verbose=x'],['--count=x'],['--count=-10'],['--mode=nope'],['--unknown'],['--output'],['--count'],['--score','NaN'],['--debug=0'],['--no-no-verbose'],['before','--output=after']];
const environments=[{}, {APP_VERBOSE:'1',APP_COUNT:'3'}, {APP_INCLUDE:'a,b',APP_DEBUG:'1\n0'}, {APP_INCLUDE:'',APP_OUTPUT:''}];
function run(api,args,env,options){env={...env};try{return {result:build(api,env,options).parse(args),env};}catch{return {error:true};}}
for(const args of argumentsList)for(const env of environments)for(const options of [{},{stopAtPositional:true},{allowPositionals:false},{stopAtPositionalTest:s=>s==='before'}])for(const control of controls){assert.deepEqual(run(vpm,args,env,options),run(control,args,env,options),JSON.stringify({args,env,options}));count++;}
let seed=17;const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
for(let i=0;i<400;i++){const args=[];const chunks=[['-v'],['-V'],['-d'],['--no-debug'],['-Ione'],['--include=two'],['-n3'],['--count=1'],['-s2'],['--score=3'],['--mode=plain'],['--output=x'],['file']];for(let n=0;n<1+pick(12);n++)args.push(...chunks[pick(chunks.length)]);for(const control of controls){assert.deepEqual(run(vpm,args,{},{}),run(control,args,{},{}));count++;}}
console.log(count+' current/app parsing, environment and positional comparisons pass.');
