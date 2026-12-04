'use strict';
const path=require('node:path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..'),upstream=require.resolve('jackspeak',{paths:[path.resolve(__dirname,'../../../scripts/jackspeak-conformance')]}),vpm=root+'/index.cjs';
function build(api,env){return api.jack({usage:'math-tools [options] <files>',...(env?{envPrefix:'APP',env}:{})}).flag({verbose:{short:'v',default:false},help:{short:'h',description:'Show help'}}).opt({output:{short:'o',default:'screen',description:'Choose the output file'}}).optList({include:{short:'I',description:'Include a directory'}}).num({count:{short:'n',default:3,description:'Limit the number of problems'}});}
const args=['-v','-n5','-Ione','-Itwo','--output=file','problems'];
const cases=[
 {name:'build and parse',make(file){const api=require(file);return()=>build(api).parse(args)},validate(value){assert.equal(value.values.count,5);assert.deepEqual(value.values.include,['one','two']);}},
 {name:'reused parser',make(file){const j=build(require(file));return()=>j.parse(args)},validate(value){assert.equal(value.values.output,'file');assert.deepEqual(value.positionals,['problems']);}},
 {name:'environment parse',make(file){const j=build(require(file),{APP_COUNT:'4'});return()=>j.parse(['--output=x'])},validate(value){assert.equal(value.values.count,4);assert.equal(value.values.output,'x');}},
 {name:'reject unknown',make(file){const j=build(require(file));return()=>{try{j.parse(['--unknown']);return false;}catch(e){return e.cause?.code;}}},validate(value){assert.equal(value,'JACKSPEAK');}},
 {name:'build and help',make(file){const api=require(file);return()=>build(api).usage()},validate(value){assert.equal(value,build(require(upstream)).usage());}}
];
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.cjs','help.cjs','bench/compare.cjs','../visaacs-cliui/index.cjs','../visaacs-cliui/terminal.cjs','../../scripts/jackspeak-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
