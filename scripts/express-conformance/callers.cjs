'use strict';
// Run the unchanged, pinned Cloud Functions HTTP adapters with only Express and
// Router substituted. No cloud credentials or external network are involved.
const assert=require('node:assert/strict'),path=require('node:path'),http=require('node:http');
const {createRequire,Module}=require('node:module'),{once}=require('node:events');
const root=path.resolve(__dirname,'../..'),from=createRequire(root+'/scripts/consumers/package.json');
const control=process.argv.includes('--upstream'),load=Module._load;
const express=control?from('express'):require(process.env.VPM_EXPRESS_ENTRY||root+'/packages/vexpress');
const router=control?from('router'):require(process.env.VPM_ROUTER_ENTRY||root+'/packages/vrouter');
const calls={express:0,router:0};
const frameworkRoot=path.dirname(from.resolve('@google-cloud/functions-framework'));
const originals=[];
for(const [name,replacement] of [['express',express],['router',router]]){
 const id=from.resolve(name);from(name);const cached=require.cache[id];originals.push([cached,cached.exports]);
 cached.exports=new Proxy(replacement,{apply(target,thisArg,args){calls[name]++;return Reflect.apply(target,thisArg,args);}});
}
const {getServer}=require(frameworkRoot+'/server.js'),{parseOptions}=require(frameworkRoot+'/options.js');
const {onRequest,onCall}=from('firebase-functions/v2/https');
const app=express().set('trust proxy',true),child=express.Router({mergeParams:true});
child.param('id',(req,res,next,value)=>{req.params.id=value.toUpperCase();next();});
child.get('/:id',(req,res)=>res.json({team:req.params.team,id:req.params.id,base:req.baseUrl,q:req.query.q,protocol:req.protocol}));
app.use('/teams/:team',child);
app.post('/body',(req,res)=>res.json({body:req.body,raw:req.rawBody.toString('utf8')}));
app.get('/fail',async()=>{throw Object.assign(new Error('expected'),{status:422});});
app.get('/cached',(req,res)=>res.send('stable'));
app.use((error,req,res,next)=>res.status(error.status||500).json({message:error.message}));
const servers=[getServer(onRequest({cors:true},app),parseOptions([],{FUNCTION_SIGNATURE_TYPE:'http',GCLOUD_PROJECT:'vpm-test'})),getServer(onCall({cors:true},request=>({answer:request.data.value+1})),parseOptions([],{FUNCTION_SIGNATURE_TYPE:'http',GCLOUD_PROJECT:'vpm-test'}))];
function request(server,url,options={}){return new Promise((resolve,reject)=>{
 const req=http.request({host:'127.0.0.1',port:server.address().port,path:url,agent:false,method:options.method||'GET',headers:options.headers||{}},res=>{const buffers=[];res.on('data',b=>buffers.push(b));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text:Buffer.concat(buffers).toString()}));});req.on('error',reject);req.end(options.body);
});}
(async()=>{
 try{
  for(const server of servers){server.listen(0,'127.0.0.1');await once(server,'listening');}
  let result=await request(servers[0],'/teams/red/a%20b?q=hello',{headers:{'x-forwarded-proto':'https','origin':'https://ventimath.test'}});
  assert.equal(result.status,200);assert.deepEqual(JSON.parse(result.text),{team:'red',id:'A B',base:'/teams/red',q:'hello',protocol:'https'});assert.equal(result.headers['access-control-allow-origin'],'https://ventimath.test');
  result=await request(servers[0],'/body',{method:'POST',headers:{'content-type':'application/json'},body:'{"value":42}'});assert.deepEqual(JSON.parse(result.text),{body:{value:42},raw:'{"value":42}'});
  result=await request(servers[0],'/fail');assert.equal(result.status,422);assert.deepEqual(JSON.parse(result.text),{message:'expected'});
  result=await request(servers[0],'/cached');assert.equal(result.text,'stable');const etag=result.headers.etag;assert(etag);
  result=await request(servers[0],'/cached',{headers:{'if-none-match':etag}});assert.equal(result.status,304);assert.equal(result.text,'');
  result=await request(servers[0],'/cached',{method:'HEAD'});assert.equal(result.status,200);assert.equal(result.text,'');
  result=await request(servers[0],'/missing');assert.equal(result.status,404);
  result=await request(servers[0],'/body',{method:'OPTIONS',headers:{origin:'https://ventimath.test','access-control-request-method':'POST'}});assert.equal(result.status,204);
  result=await request(servers[1],'/',{method:'POST',headers:{'content-type':'application/json'},body:'{"data":{"value":41}}'});assert.equal(result.status,200);assert.deepEqual(JSON.parse(result.text),{result:{answer:42}});
  assert(calls.express>0);console.log(JSON.stringify({target:control?'upstream':'vexpress',requests:9,caller:'Functions Framework 5.0.2 and firebase-functions 7.4.0',calls}));
 }finally{for(const [cached,value] of originals)cached.exports=value;for(const server of servers){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
})().catch(error=>{console.error(error);process.exitCode=1;});
