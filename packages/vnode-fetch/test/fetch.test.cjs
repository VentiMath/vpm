'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),net=require('node:net'),zlib=require('node:zlib');
const {Readable,PassThrough}=require('node:stream'),{once}=require('node:events'),fetch=require('..'),upstream=require('../../../scripts/consumers/node_modules/node-fetch');
async function server(t,handler){const s=http.createServer(handler);s.listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>{s.closeAllConnections();return new Promise(r=>s.close(r));});return 'http://127.0.0.1:'+s.address().port;}
const deadline=p=>Promise.race([p,new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('test deadline')),2000);t.unref();})]);
test('public classes, default exports, header iteration and raw values',async()=>{const esm=await import('../index.js');assert.equal(esm.default,fetch);for(const name of ['Headers','Request','Response','FetchError','AbortError'])assert.equal(esm[name],fetch[name]);for(const lib of [fetch,upstream]){const h=new lib.Headers({'X-Test':['a','b']});assert.equal(h.get('x-test'),'a,b');h.append('x-other','c');assert.deepEqual([...h.keys()].sort(),['x-other','x-test']);assert.throws(()=>h.set('x\n','y'));assert.throws(()=>h.set('x','bad\r\n'));}});
test('buffer, text, JSON, arrayBuffer and clone agree with the baseline',async()=>{for(const value of ['hello','💚',Buffer.from('abc'),new Uint8Array([0,255,128]),null])for(const method of ['buffer','text','arrayBuffer']){const a=await new fetch.Response(value)[method](),b=await new upstream.Response(value)[method]();assert.deepEqual(a,b);}const r=new fetch.Response('{"x":1}');const c=r.clone();assert.deepEqual(await r.json(),{x:1});assert.equal(await c.text(),'{"x":1}');await assert.rejects(r.text(),/consumed/);});
test('exact buffer-view boundaries and native Blob reads',async()=>{const a=new Uint8Array([1,2,3,4]);assert.deepEqual(await new fetch.Response(a.subarray(1,3)).buffer(),Buffer.from([2,3]));assert.equal(await new fetch.Response(new Blob(['native'])).text(),'native');assert.equal(await (await new fetch.Response('legacy').blob()).text(),'legacy');});
test('legacy textConverted uses VPM codecs',async()=>{const r=new fetch.Response(Buffer.from([0x63,0x61,0x66,0xe9]),{headers:{'content-type':'text/plain; charset=iso-8859-1'}});assert.equal(await r.textConverted(),'café');});
test('limits cover buffers, strings, blobs and streams',async()=>{for(const value of [Buffer.from('1234'),'1234',new Blob(['1234']),Readable.from(['1234'])])await assert.rejects(new fetch.Response(value,{size:3}).buffer(),e=>e.type==='max-size');assert.equal(await new fetch.Response('123',{size:3}).text(),'123');});
test('numeric options and redirect modes reject coercion and invalid bounds',()=>{for(const field of ['size','timeout','follow','counter'])for(const value of [-1,NaN,Infinity,.5,'1'])assert.throws(()=>new fetch.Request('http://example.test',{[field]:value}));assert.throws(()=>new fetch.Request('http://example.test',{timeout:2**31}));assert.throws(()=>new fetch.Request('http://example.test',{redirect:'wrong'}));const r=new fetch.Request('http://example.test',{size:10,timeout:10});const c=new fetch.Request(r,{size:0,timeout:0});assert.equal(c.size,0);assert.equal(c.timeout,0);});
test('malformed JSON errors do not include response contents',async()=>{await assert.rejects(new fetch.Response('{secret-token').json(),e=>e.type==='invalid-json'&&!e.message.includes('secret-token'));});
test('stream collectors preserve reused bytes and reject invalid chunks',async()=>{const s=new PassThrough(),r=new fetch.Response(s),p=r.text(),b=Buffer.from('a');s.write(b);b[0]=98;s.write(b);b[0]=99;s.end();assert.equal(await p,'ab');await assert.rejects(new fetch.Response(Readable.from([{}])).buffer(),e=>e.type==='system');});
test('premature close, existing destruction and stream errors settle',async()=>{for(const mode of ['close','error','destroyed']){const s=new PassThrough();if(mode==='destroyed')s.destroy();const p=new fetch.Response(s).text();if(mode==='close')s.destroy();if(mode==='error')s.destroy(Error('fail'));await assert.rejects(deadline(p));assert.equal(s.listenerCount('data'),0);assert.equal(s.listenerCount('end'),0);}});
test('body deadline destroys and clears listeners',async()=>{const s=new PassThrough();await assert.rejects(deadline(new fetch.Response(s,{timeout:10}).text()),e=>e.type==='body-timeout'&&e.code==='ETIMEDOUT'&&e.errno==='ETIMEDOUT');assert(s.destroyed);assert.equal(s.listenerCount('data'),0);assert.equal(s.listenerCount('end'),0);});
test('HTTP methods, query, forms, headers, redirects and status match baseline',async t=>{const base=await server(t,(q,s)=>{if(q.url==='/redirect'){s.writeHead(302,{location:'/final'});s.end();return;}let body='';q.on('data',c=>body+=c);q.on('end',()=>{s.setHeader('content-type','application/json');s.end(JSON.stringify({method:q.method,url:q.url,body,type:q.headers['content-type']||null}));});});for(const opts of [{},{method:'POST',body:'hello'},{method:'POST',body:new URLSearchParams({a:'x y'})}]){assert.deepEqual(await(await fetch(base+'/query?a=1',opts)).json(),await(await upstream(base+'/query?a=1',opts)).json());}assert.equal((await fetch(base+'/redirect')).url,base+'/final');assert.equal((await fetch(base+'/redirect',{redirect:'manual'})).status,302);await assert.rejects(fetch(base+'/redirect',{redirect:'error'}),e=>e.type==='no-redirect');await assert.rejects(fetch(base+'/redirect',{follow:0}),e=>e.type==='max-redirect');});
test('redirects retain same-origin credentials and strip cross-port credentials',async t=>{const sink=await server(t,(q,s)=>s.end(JSON.stringify(q.headers)));const base=await server(t,(q,s)=>{if(q.url==='/same'){s.writeHead(302,{location:'/echo'});s.end();}else if(q.url==='/cross'){s.writeHead(302,{location:sink});s.end();}else s.end(JSON.stringify(q.headers));});const headers={authorization:'Bearer test',cookie:'session=1','proxy-authorization':'Basic test',host:'custom.test'};const same=await(await fetch(base+'/same',{headers})).json();assert.equal(same.authorization,headers.authorization);const cross=await(await fetch(base+'/cross',{headers})).json();for(const key of ['authorization','cookie','proxy-authorization'])assert.equal(cross[key],undefined);assert.notEqual(cross.host,'custom.test');});
test('gzip, zlib deflate, raw deflate, brotli and empty deflate decode',async t=>{const codecs={gzip:zlib.gzipSync,deflate:zlib.deflateSync,raw:zlib.deflateRawSync,br:zlib.brotliCompressSync,empty:()=>Buffer.alloc(0)};const base=await server(t,(q,s)=>{const name=q.url.slice(1);s.setHeader('content-encoding',name==='raw'||name==='empty'?'deflate':name);s.end(codecs[name](Buffer.from('compressed body')));});for(const name of Object.keys(codecs)){const r=await deadline(fetch(base+'/'+name));assert.equal(await deadline(r.text()),name==='empty'?'':'compressed body');}});
test('streamed requests and native Blob uploads',async t=>{const base=await server(t,(q,s)=>q.pipe(s));assert.equal(await(await fetch(base,{method:'POST',body:Readable.from(['a','b'])})).text(),'ab');assert.equal(await(await fetch(base,{method:'POST',body:new Blob(['native'])})).text(),'native');});
test('response truncation rejects after headers and stops collection',async t=>{const s=net.createServer(socket=>{socket.once('data',()=>socket.end('HTTP/1.1 200 OK\r\nContent-Length: 50\r\n\r\nshort'));});s.listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>new Promise(r=>s.close(r)));await assert.rejects(deadline(fetch('http://127.0.0.1:'+s.address().port).then(r=>r.text())));});
test('response size failure cancels the incoming transport',async t=>{let closed;const done=new Promise(r=>closed=r);const base=await server(t,(q,s)=>{s.on('close',closed);s.write('1234');});const r=await fetch(base,{size:3});await assert.rejects(r.text(),e=>e.type==='max-size');await deadline(done);});
test('abort before and after response headers settles and closes transport',async t=>{let closed;const done=new Promise(r=>closed=r);const base=await server(t,(q,s)=>{s.on('close',closed);s.write('x');});const a=new AbortController();a.abort();await assert.rejects(fetch(base,{signal:a.signal}),e=>e.name==='AbortError');const b=new AbortController();const r=await fetch(base,{signal:b.signal});const p=r.text();b.abort();await assert.rejects(p,e=>e.name==='AbortError');await deadline(done);});
test('request deadline includes waiting for a pooled socket',async t=>{
 let received,requests=0;const started=new Promise(resolve=>received=resolve);
 const base=await server(t,()=>{requests++;received();}),agent=new http.Agent({maxSockets:1}),controller=new AbortController();
 t.after(()=>agent.destroy());
 const first=fetch(base,{agent,signal:controller.signal}).catch(e=>e);
 try{await deadline(started);await assert.rejects(deadline(fetch(base,{agent,timeout:15})),e=>e.type==='request-timeout'&&e.code==='ETIMEDOUT');assert.equal(requests,1);}
 finally{controller.abort();await first;}
});
test('custom Promise constructor remains supported',async t=>{class P extends Promise{}const previous=fetch.Promise;fetch.Promise=P;try{const base=await server(t,(q,s)=>s.end('ok'));const p=fetch(base);assert(p instanceof P);assert.equal(await(await p).text(),'ok');}finally{fetch.Promise=previous;}});
test('successful bodies preserve a reusable HTTP connection',async t=>{let connections=0;const s=http.createServer((q,r)=>r.end('ok'));s.on('connection',()=>connections++);s.listen(0,'127.0.0.1');await once(s,'listening');const agent=new http.Agent({keepAlive:true});t.after(()=>{agent.destroy();s.closeAllConnections();return new Promise(r=>s.close(r));});for(let i=0;i<30;i++)assert.equal(await(await fetch('http://127.0.0.1:'+s.address().port,{agent})).text(),'ok');assert.equal(connections,1);});
test('upload errors reject and close the request without waiting for a response',async t=>{const base=await server(t,q=>q.resume());const body=new Readable({read(){this.destroy(Error('upload failed'));}});await assert.rejects(deadline(fetch(base,{method:'POST',body})),e=>e.type==='system');const dead=new PassThrough();dead.destroy();await assert.rejects(deadline(fetch(base,{method:'POST',body:dead})),e=>e.type==='system');});
test('abort is observable immediately before a body starts being consumed',async t=>{const base=await server(t,(q,s)=>s.write('x'));const controller=new AbortController();const r=await fetch(base,{signal:controller.signal});controller.abort();await assert.rejects(r.text(),e=>e.name==='AbortError');});
test('native absolute URL conversion preserves public URLs and agent fields',()=>{for(const url of ['http://example.test/a%20b?q=a%26b#frag','http://user:p%40ss@example.test:8123/x','http://[::1]:8123/path','https://münich.example/雪','http://example.test:80/'])assert.equal(new fetch.Request(url).url,new upstream.Request(url).url);});

test('a compressed Storage response is limited on decoded bytes and the agent is reusable', async t => {
  const agent = new http.Agent({keepAlive:true, maxSockets:1});
  t.after(() => agent.destroy());
  const base = await server(t, (req,res) => {
    res.setHeader('Content-Encoding','gzip');
    res.end(zlib.gzipSync(Buffer.alloc(65536, 7)));
  });
  const response = await fetch(base, {agent, size:1024});
  await assert.rejects(response.buffer(), {type:'max-size'});
  const next = await deadline(fetch(base, {agent, size:65536}));
  assert.deepEqual(await next.buffer(), Buffer.alloc(65536,7));
});

test('redirected POST drops the body, a 307 never replays an upload stream', async t => {
  const seen = [];
  const base = await server(t, (req,res) => {
    seen.push(req.method + ' ' + req.url);
    req.resume();
    if (req.url !== '/sink') res.writeHead(Number(req.url.slice(1)), {location:'/sink'});
    res.end('ok');
  });
  const init = () => ({method:'POST', body:Readable.from(['x'])});
  await assert.rejects(fetch(base+'/307',init()), {type:'unsupported-redirect'});
  const result = await fetch(base+'/303',init());
  assert.equal(await result.text(),'ok');
  assert.deepEqual(seen,['POST /307','POST /303','GET /sink']);
});

test('redirect hop cannot restore credentials when returning to the original origin', async t => {
  const first = await server(t, (q,s) => {
    if (q.url === '/end') return s.end(JSON.stringify(q.headers));
    s.writeHead(302, {location:second});
    s.end();
  });
  const second = await server(t, (q,s) => {
    s.writeHead(307,{location:first+'/end'});
    s.end();
  });
  const headers = {authorization:'Bearer original',cookie:'cookie=1','proxy-authorization':'Basic secret'};
  const result = await (await fetch(first, {headers})).json();
  for (const key of Object.keys(headers)) assert.equal(result[key],undefined);
});
