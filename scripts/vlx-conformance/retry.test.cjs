'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const {JSDOM}=require('jsdom'),React=require('react');

test('failed math chunks are shared per attempt and a later preload restores mounted formulas',async()=>{
 const dom=new JSDOM('<div id="root"></div>');
 const restore=[];
 for(const [key,value] of Object.entries({window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true})){
  const prior=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  restore.push(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key]);
 }
 const container=document.getElementById('root');
 const root=require('react-dom/client').createRoot(container);
 try{
  // Substitute the chunk transport only. No real network or module cache changes.
  const entry=path.resolve(__dirname,'../../packages/vlx/react.cjs'),local=createRequire(entry);
  const source=fs.readFileSync(entry,'utf8').replace("import('./react-renderer.mjs')",'download()');
  const attempts=[],api={};
  const download=()=>new Promise((resolve,reject)=>attempts.push({resolve,reject}));
  new Function('exports','require','download',source)(api,id=>id==='react'?React:local(id),download);
  const h=React.createElement;
  await React.act(async()=>root.render(h('div',null,h(api.InlineMath,{tex:'x'}),h(api.DisplayMath,{tex:'y',fallback:'offline'}))));
  assert.equal(attempts.length,1);
  const first=assert.rejects(api.preloadMath(),/dropped/);
  await React.act(async()=>{attempts[0].reject(Error('dropped'));await first;});
  assert.equal(attempts.length,1);
  assert.equal(container.textContent,'xoffline');
  await React.act(async()=>{
   const waits=[api.preloadMath(),api.preloadMath()];
   assert.equal(attempts.length,2);
   attempts[1].resolve({default:({tex})=>h('output',null,tex)});
   await Promise.all(waits);
  });
  assert.equal(container.querySelectorAll('output').length,2);
  assert.equal(container.textContent,'xy');
  await api.preloadMath();
  assert.equal(attempts.length,2);
 }finally{
  await React.act(async()=>root.unmount());
  restore.forEach(fn=>fn());
  dom.window.close();
 }
});
