'use strict';
const path=require('node:path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..');
const upstream=require.resolve('@isaacs/cliui',{paths:[path.resolve(__dirname,'../../../scripts/cliui-conformance')]}),vpm=root+'/index.cjs';
function sample(file,kind){const {cliui}=require(file),u=cliui({width:80});
 if(kind==='single paragraph')u.div('Build and inspect the mathematical problem archive, including documents and their associated figures.');
 else if(kind==='DSL table')u.div('Usage: math-tools\n  --input\t  Directory containing the archive\n  --help\t  Show help\n  --count\t  Maximum number of problems to process');
 else for(let i=0;i<16;i++)u.div({text:kind==='colored options'?'\x1b[32m--option-'+i+'\x1b[39m':'--option-'+i,width:24,padding:[0,2,0,2]},{text:'Choose the input directory containing mathematics problems and figures.'});
 return u.toString();
}
const cases=['single paragraph','DSL table','options table','colored options'].map(name=>({name,make(file){return()=>sample(file,name)},validate(value){assert.equal(value,sample(upstream,name));}}));
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['../vstring-width/index.cjs','../vstrip-ansi/index.cjs','../vget-east-asian-width/index.cjs','../vget-east-asian-width/width-data.cjs','index.cjs','terminal.cjs','bench/compare.cjs','../../scripts/cliui-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
