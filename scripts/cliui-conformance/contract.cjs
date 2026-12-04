'use strict';
const assert=require('node:assert/strict');const own=require(process.env.VPM_CLIUI_ENTRY||'../../packages/visaacs-cliui/index.cjs'),controls=[require('@isaacs/cliui').cliui,require('cliui-app')];let count=0,state=57311;
const pick=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n;};
const texts=['alpha beta gamma','alpha  beta   gamma','long-file-name-without-spaces.txt','中文 resources','e\u0301 mathematics','🙂 help','one\ntwo',''];
for(let i=0;i<1200;i++){
 const width=[40,60,80,120][pick(4)],wrap=true,rows=[];
 for(let y=0;y<1+pick(4);y++){const cols=[];for(let c=0;c<1+pick(2);c++){cols.push({text:texts[pick(texts.length)],padding:[pick(2),pick(2),pick(2),pick(3)],...(pick(5)===0?{width:8+pick(16)}:{}),...(wrap&&pick(5)===0?{border:true}:{})});}rows.push(cols);}
 const render=api=>{const u=api({width,wrap});for(const row of rows)u.div(...structuredClone(row));const out=u.toString();assert.equal(u.toString(),out,'repeat render');return out;};
 for(const control of controls){assert.equal(render(own.cliui),render(control),JSON.stringify({width,wrap,rows}));count++;}
}
console.log(count+' seeded current/app layout comparisons pass.');
