'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const folder=path.resolve(process.argv[2]),variant=process.argv[3]||'vpm',profile=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-dnd-chrome-'));
let server,child,socket,seq=0;const requests=new Map(),exceptions=[],checks=[];
(async()=>{try{
 server=http.createServer((req,res)=>{if(req.url==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(path.join(folder,variant+'.mjs')));}else{res.setHeader('Content-Type','text/html');res.end('<!doctype html><div id="root"></div><script type="module" src="/bundle.js"></script>');}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const chrome=process.env.CHROME_BIN||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>fs.existsSync(p));let port;({child,port}=await require('../vlx-conformance/launch-chrome.cjs')(chrome,profile));
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>socket.onopen=r);
 socket.onmessage=e=>{const v=JSON.parse(e.data);if(v.method==='Runtime.exceptionThrown')exceptions.push(v.params.exceptionDetails);const p=requests.get(v.id);if(p){requests.delete(v.id);clearTimeout(p.timer);v.error?p.reject(Error(JSON.stringify(v.error))):p.resolve(v.result);}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>reject(Error('Timeout '+method)),20000);requests.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});assert.equal(r.exceptionDetails,undefined,JSON.stringify(r.exceptionDetails));return r.result.value;};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await wait(20);}throw Error('Unmet condition: '+expression+'; results '+JSON.stringify(await evaluate('window.results')));};
 const key=async(key,code,virtual)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:virtual});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:virtual});await wait(50);};
 const press=keyName=>key(keyName,keyName===' '?'Space':keyName,{' ':32,ArrowDown:40,ArrowUp:38,ArrowRight:39,ArrowLeft:37,Escape:27}[keyName]);
 const focus=test=>evaluate('document.querySelector('+JSON.stringify('[data-test="'+test+'"]')+').focus()');
 const geo=test=>evaluate('window.geometry('+JSON.stringify(test)+')');
 const mouse=async(type,p)=>{await send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1});};
 const pointerStart=async test=>{const p=await geo(test);await mouse('mouseMoved',p);await mouse('mousePressed',p);await mouse('mouseMoved',{x:p.x+7,y:p.y+7});await wait(80);return p;};
 const ended=async()=>{await until('window.results.length===1');await wait(80);return evaluate('window.results[0]');};
 await send('Runtime.enable');await send('Emulation.setFocusEmulationEnabled',{enabled:true});await send('Emulation.setDeviceMetricsOverride',{width:1000,height:750,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port});await until('!!window.mount');
 if(variant==='vpm'){
  await evaluate('window.mount()');
  const start=await pointerStart('a');
  await evaluate('window.draws={}');
  for(const dx of [10,13,16]){
   await mouse('mouseMoved',{x:start.x+dx,y:start.y+7});
   await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  }
  const draws=await evaluate('window.draws');
  assert.ok(draws.a>=3,JSON.stringify(draws));
  assert.deepEqual(Object.keys(draws),['a'],JSON.stringify(draws));
  await press('Escape');await ended();
 }
 await evaluate('window.mount({strict:true})');await focus('a');await press(' ');await press('ArrowDown');await press(' ');let r=await ended();assert.deepEqual(r.destination,{droppableId:'A',index:1});assert.deepEqual(await evaluate('window.order[0].cards'),['b','a','c']);checks.push('keyboard same-list and StrictMode');
 await evaluate('window.mount()');await focus('a');await press(' ');await press('ArrowRight');await press(' ');r=await ended();assert.equal(r.destination.droppableId,'B');assert.equal(r.type,'card');await until('document.activeElement?.getAttribute("data-test")==="a"');checks.push('keyboard cross-list and focus return');
 await evaluate('window.mount()');await focus('header-A');await press(' ');await press('ArrowRight');await press(' ');r=await ended();assert.deepEqual(r.destination,{droppableId:'columns',index:1});assert.equal(r.type,'list');checks.push('nested column handles');
 await evaluate('window.mount()');await focus('a');await press(' ');await press('Escape');r=await ended();assert.equal(r.reason,'CANCEL');assert.equal(r.destination,null);assert.deepEqual(await evaluate('window.order[0].cards'),['a','b','c']);checks.push('keyboard cancellation');
 await evaluate('window.mount({disabled:true})');await pointerStart('a');await mouse('mouseReleased',await geo('d'));if(variant==='upstream')await until('window.results.length===1');else await wait(150);const disabledResults=await evaluate('window.results');if(variant==='upstream'){assert.equal(disabledResults[0].draggableId,'A');assert.equal(disabledResults[0].type,'list');}else assert.deepEqual(disabledResults,[]);
 await evaluate('window.mount()');await pointerStart('button-a');await mouse('mouseReleased',await geo('button-a'));await wait(100);assert.equal(await evaluate('window.results.length'),0);checks.push('disabled and interactive descendants');
 await evaluate('window.mount()');await pointerStart('a');let target=await geo('d');await mouse('mouseMoved',target);await wait(100);await mouse('mouseReleased',target);r=await ended();assert.equal(r.destination.droppableId,'B');assert.equal(r.destination.index,0);checks.push('mouse cross-list result');
 await evaluate('window.mount()');await focus('a');await press(' ');await press('ArrowRight');await press('ArrowRight');await press(' ');r=await ended();assert.deepEqual(r.destination,{droppableId:'C',index:0});checks.push('keyboard empty list');
 await evaluate('window.mount()');const previousB=await geo('b');await pointerStart('a');const previewB=await geo('b');assert(Math.abs((previewB.top-previousB.top)-(variant==='upstream'?-8:0))<2,'preview sibling displacement: '+(previewB.top-previousB.top));assert(await evaluate('document.querySelector("[data-test=a]").getAttribute("aria-describedby")!==null'));await press('Escape');await mouse('mouseReleased',await geo('a'));checks.push('paired CSS-gap preview and accessible handle');
 await evaluate('window.mount()');const centerGrab=await geo('a');centerGrab.y=centerGrab.top+centerGrab.height/2;centerGrab.x=centerGrab.left+2;await mouse('mousePressed',centerGrab);await mouse('mouseMoved',{x:centerGrab.x,y:centerGrab.y+7});await wait(80);await mouse('mouseReleased',{x:centerGrab.x,y:centerGrab.y+7});r=await ended();assert.deepEqual(r.destination,{droppableId:'A',index:0});checks.push('center grab does not reorder at lift');
 await evaluate('window.mount()');let pendingTouch=await geo('a');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pendingTouch.x,y:pendingTouch.y,id:9}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pendingTouch.x,y:pendingTouch.y+35,id:9}]});await wait(170);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await evaluate('window.results.length'),0);checks.push('touch movement before long press remains scrolling');
 await evaluate('window.mount()');await pointerStart('a');target={x:940,y:600};await mouse('mouseMoved',target);await wait(60);await mouse('mouseReleased',target);r=await ended();assert.equal(r.destination,null);checks.push('outside drop');
 await evaluate('window.mount()');const touch=await geo('a');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touch.x,y:touch.y,id:7}]});await wait(180);target=await geo('d');await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:target.x,y:target.y,id:7}]});await wait(100);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});r=await ended();assert.equal(r.destination.droppableId,'B');checks.push('touch long-press cross-list');
 await evaluate('window.mount({long:true})');await pointerStart('a0');const scroll=await geo('scroll-A');target={x:scroll.x,y:scroll.bottom-5};await mouse('mouseMoved',target);await until('document.querySelector("[data-test=scroll-A]").scrollTop>20');await press('Escape');await mouse('mouseReleased',target);checks.push('nested container auto-scroll');
 await evaluate('window.mount()');await pointerStart('a');await evaluate('window.teardown()');await mouse('mouseReleased',{x:500,y:500});await wait(50);assert.equal(await evaluate('document.querySelectorAll("[data-vdnd-announcer]").length'),0);checks.push('active teardown');
 const hydration=await evaluate('window.hydration()');assert(hydration.same);assert.deepEqual(hydration.errors,[]);checks.push('SSR hydration identity');
 if(variant==='vpm'){
  await evaluate('window.mount({omit:true})');await focus('a');await press(' ');await press('ArrowRight');await press(' ');r=await ended();assert.equal(r.destination.droppableId,'B');checks.push('actual caller omits droppable data props');
  await evaluate('window.mount()');await pointerStart('a');target=await geo('d');await mouse('mouseMoved',target);await wait(40);await evaluate('window.disableB()');await mouse('mouseReleased',target);r=await ended();assert.equal(r.destination,null);checks.push('live disabled destination');
 }
 await evaluate('window.teardown()');assert.deepEqual(exceptions,[]);fs.writeFileSync(path.join(folder,variant+'-results.json'),JSON.stringify({passed:true,checks},null,2));console.log(variant+': '+checks.join(', '));
}finally{for(const r of requests.values())clearTimeout(r.timer);socket?.close();if(child&&child.exitCode===null){const p=new Promise(r=>child.once('exit',r));child.kill();await p;}if(server)await new Promise(r=>server.close(r));fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}})().catch(e=>{console.error(e);process.exitCode=1;});
