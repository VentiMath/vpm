'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {once}=require('node:events'),{PassThrough,Writable}=require('node:stream'),{pipeline}=require('node:stream/promises');
const {paginator, Paginator, ResourceStream}=require('..');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const collect=async s=>{const a=[];for await(const x of s)a.push(x);return a;};
const args=q=>paginator.parseArguments_([q]);
test('stream is lazy, pages exactly once, preserves original query and response metadata',async()=>{
 const q={prefix:'a',nested:{x:1}};let count=0;
 const result=await paginator.run_(args(q),(query,cb)=>{count++;query.nested.x++;cb(null,[count],count===1?{...query,pageToken:'2'}:null,{page:count});});
 assert.deepEqual(result,[[1,2],{prefix:'a',nested:{x:3}},{page:2}]);assert.equal(q.nested.x,1);assert.equal(count,2);
 let reads=0;const s=new ResourceStream(args({}),(_q,cb)=>{reads++;cb(null,[1],null);});assert.equal(reads,0);assert.deepEqual(await collect(s),[1]);
});
test('callback aggregation and bound method context',async()=>{
 class Client {list(query,cb){assert.equal(this.marker,42);cb(null,[query.page||1],query.page?null:{page:2},'last');}}
 new Paginator().extend(Client,'list');const c=new Client();c.marker=42;
 await new Promise((resolve,reject)=>c.list({},(e,rows,q,extra)=>{try{assert.ifError(e);assert.deepEqual(rows,[1,2]);assert.deepEqual(q,{});assert.equal(extra,'last');resolve();}catch(e){reject(e);}}));
});
test('manual modes preserve return values and callbacks',()=>{for(const q of [{autoPaginate:false},{maxResults:1},{pageSize:2},{maxResults:0}]){const cb=()=>{};const a=paginator.parseArguments_([q,cb]);const token={};assert.equal(paginator.run_(a,(query,callback)=>{assert.deepEqual(query,q);assert.equal(callback,cb);return token;}),token);}});
test('query cloning supports cycles and does not copy inherited options',()=>{const q=Object.assign(Object.create({maxApiCalls:3,highWaterMark:99}),{nested:{x:1},maxApiCalls:2,highWaterMark:1});const cyclic={};cyclic.self=cyclic;const cloned=args(cyclic).query;assert.equal(cloned.self,cloned);const a=args(q);assert.notEqual(a.query.nested,q.nested);assert.equal(a.maxApiCalls,2);assert.equal(a.query.maxApiCalls,undefined);assert.deepEqual(a.streamOptions,{highWaterMark:1});assert.equal(q.maxApiCalls,2);});
test('limits reject invalid counts and flags',()=>{for(const value of [-2,NaN,Infinity,1.5,'2',Number.MAX_SAFE_INTEGER+1])for(const key of ['maxResults','maxApiCalls','pageSize'])assert.throws(()=>args({[key]:value}),RangeError);assert.throws(()=>args({autoPaginate:'false'}),TypeError);assert.equal(args({maxResults:-1}).autoPaginate,true);});
test('zero limits make no stream requests',async()=>{for(const key of ['maxResults','maxApiCalls'])assert.deepEqual(await collect(new ResourceStream(args({[key]:0}),()=>{throw Error('called');})),[]);});
test('caps do not mutate frozen pages and preserve falsy results',async()=>{const page=Object.freeze([false,0,'',4]);const s=new ResourceStream(args({maxResults:3}),(_q,cb)=>cb(null,page,{more:true}));assert.deepEqual(await collect(s),[false,0,'']);assert.deepEqual(page,[false,0,'',4]);});
test('API-call limit stops after requested pages',async()=>{let n=0;assert.deepEqual(await collect(new ResourceStream(args({maxApiCalls:2}),(_q,cb)=>cb(null,[++n],{}))),[1,2]);});
test('page snapshots survive caller mutation after callback',async()=>{const page=[1,2,3];const s=new ResourceStream(args({highWaterMark:1}),(_q,cb)=>{cb(null,page,null);page[1]=99;});s.read(0);await tick();assert.deepEqual(await collect(s),[1,2,3]);});
test('backpressure bounds the readable queue and prevents early next-page requests',async()=>{let calls=0;const s=new ResourceStream(args({highWaterMark:1}),(_q,cb)=>{calls++;cb(null,calls===1?[1,2,3,4]:[5],calls===1?{}:null);});s.read(0);await tick();assert.equal(s.readableLength,1);assert.equal(calls,1);const result=[];for await(const item of s){result.push(item);assert(s.readableLength<=1);if(item<4)assert.equal(calls,1);await tick();}assert.deepEqual(result,[1,2,3,4,5]);assert.equal(calls,2);});
test('only one request can be in flight',async()=>{let cb,calls=0;const s=new ResourceStream(args({}),(_q,done)=>{calls++;cb=done;});s.read(0);s._read();s._read();assert.equal(calls,1);cb(null,[1],null);assert.deepEqual(await collect(s),[1]);});
test('duplicate callbacks and throws after success cannot duplicate pages or errors',async()=>{const s=new ResourceStream(args({}),(_q,cb)=>{cb(null,[1],null);cb(Error('late'));cb(null,[2],{});throw Error('after success');});assert.deepEqual(await collect(s),[1]);});
test('synchronous and asynchronous request errors propagate',async()=>{for(const sync of [true,false])await assert.rejects(collect(new ResourceStream(args({}),(_q,cb)=>{if(sync)throw Error('failure');setImmediate(()=>cb(Error('failure')));})),/failure/);});
test('malformed pages and EOF-sentinel items fail explicitly',async()=>{for(const page of [undefined,null,{},[null],[undefined]])await assert.rejects(collect(new ResourceStream(args({}),(_q,cb)=>cb(null,page,null))),TypeError);});
for(const method of ['abort','cancel','destroy'])test('destroy cancels pending '+method+' handle once and ignores late callback',async()=>{let done,cancelled=0;const s=new ResourceStream(args({}),(_q,cb)=>{done=cb;return{[method](){cancelled++;}};});s.read(0);const closed=once(s,'close');s.destroy();s.destroy();done(null,[1],{});await closed;assert.equal(cancelled,1);assert.equal(s.readableLength,0);});
test('reentrant cancellation before request handle is returned still aborts it',async()=>{let cancelled=0,s; s=new ResourceStream(args({}),()=>{s.destroy();return{abort(){cancelled++;}};});const closed=once(s,'close');s.read(0);await closed;assert.equal(cancelled,1);});
test('end during data delivery discards remaining records and pages',async()=>{let calls=0;const s=new ResourceStream(args({}),(_q,cb)=>{calls++;setImmediate(()=>cb(null,[1,2,3],{}));});const records=[];s.on('data',x=>{records.push(x);s.end();});await once(s,'end');assert.deepEqual(records,[1]);assert.equal(calls,1);});
test('AbortSignal cancels in-flight request',async()=>{const controller=new AbortController();let cancelled=0;const s=new ResourceStream(args({signal:controller.signal}),()=>({abort(){cancelled++;}}));const result=collect(s);await tick();controller.abort();await assert.rejects(result,{name:'AbortError'});assert.equal(cancelled,1);});
test('pre-aborted signal does not leave a live request',async()=>{const controller=new AbortController();controller.abort();let calls=0;const s=new ResourceStream(args({signal:controller.signal}),()=>{calls++;});await assert.rejects(collect(s),{name:'AbortError'});assert.equal(calls,0);});
test('empty pages yield to the event loop without recursive request stacks',async()=>{let n=0;const s=new ResourceStream(args({}),(_q,cb)=>cb(null,++n===100?[1]:[],n===100?null:{}));assert.deepEqual(await collect(s),[1]);assert.equal(n,100);});
test('pipeline preserves all objects through a slow writable',async()=>{const rows=[];let n=0;await pipeline(new ResourceStream(args({highWaterMark:1}),(_q,cb)=>cb(null,[++n],n<10?{}:null)),new Writable({objectMode:true,highWaterMark:1,write(x,_e,cb){rows.push(x);setImmediate(cb);}}));assert.deepEqual(rows,Array.from({length:10},(_,i)=>i+1));});
test('prototype extension is idempotent and preflights all requested methods',()=>{class C{list(){return 1;}}const p=new Paginator(),original=C.prototype.list;p.extend(C,'list');const wrapped=C.prototype.list;p.extend(C,['list','list']);assert.equal(C.prototype.list,wrapped);assert.equal(C.prototype.list_,original);class D{list(){}}const before=D.prototype.list;assert.throws(()=>p.extend(D,['list','missing']),TypeError);assert.equal(D.prototype.list,before);assert.equal(D.prototype.list_,undefined);});
test('nonwritable method and reserved names are rejected before any changes',()=>{class C{list(){}}Object.defineProperty(C.prototype,'locked',{value:()=>{},writable:false,configurable:false});const p=new Paginator(),before=C.prototype.list;assert.throws(()=>p.extend(C,['list','locked']),TypeError);assert.equal(C.prototype.list,before);assert.throws(()=>p.extend(C,'constructor'),TypeError);});
test('each paginator instance controls its wrappers and streamifiers',()=>{const p=new Paginator();class C{list(){}}p.parseArguments_=()=>({sentinel:true});p.run_=(a)=>a;p.runAsStream_=(a)=>a;p.extend(C,'list');assert.deepEqual(new C().list(),{sentinel:true});assert.deepEqual(p.streamify('list').call(new C()),{sentinel:true});});
test('premature stream close rejects aggregation instead of hanging',async()=>{const p=new Paginator();p.runAsStream_=()=>{const s=new PassThrough({objectMode:true});setImmediate(()=>s.destroy());return s;};await assert.rejects(p.run_(args({}),()=>{}),{code:'ERR_STREAM_PREMATURE_CLOSE'});});
test('direct ResourceStream options cannot override its lifecycle or object mode',()=>{for(const options of [{objectMode:false},{read(){}},{destroy(){}}])assert.throws(()=>new ResourceStream({streamOptions:options},()=>{}),TypeError);});

test('destroy between pages cancels a queued continuation',async () => {
  let calls = 0;
  const stream = new ResourceStream(args({}),(_query,done) => {
    calls++;
    done(null,['first'],{pageToken:'more'});
  });
  stream.read(0);
  stream.destroy();
  await tick();
  assert.equal(calls,1);
});

test('long runs of ready pages yield for other work',async () => {
  let calls = 0, atYield;
  const stream = new ResourceStream(args({}),(_query,done) => {
    calls++;
    if (calls === 1) setImmediate(() => {atYield = calls;});
    done(null,[calls],calls < 80 ? {pageToken:calls} : null);
  });
  const rows = await new Promise((resolve,reject) => {
    const output = [];
    stream.on('data', row => output.push(row)).on('end',() => resolve(output)).on('error',reject);
  });
  assert.deepEqual(rows, Array.from({length:80},(_,i) => i + 1));
  assert(atYield > 0 && atYield < 80);
});
