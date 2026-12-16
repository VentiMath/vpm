'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-http-archives-'));
const run=(bin,args,cwd=temporary,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:12*1024*1024,env:{...process.env,npm_config_cache:temporary+'/npm-cache',BUN_INSTALL_CACHE_DIR:temporary+'/bun-cache',...env}});
try{
 const archives={},visiting=new Set(),acceptanceFailures=[];
 function pack(name){
  if(archives[name])return archives[name];assert(!visiting.has(name),'cyclic package closure');visiting.add(name);
  const source=root+'/packages/'+name,metadata=JSON.parse(fs.readFileSync(source+'/package.json'));
  for(const dependency of Object.keys(metadata.dependencies||{})){assert(dependency.startsWith('v'));pack(dependency);}
  const stage=temporary+'/stage-'+name;fs.cpSync(source,stage,{recursive:true,filter:p=>!p.includes('/node_modules')});
  for(const dependency of Object.keys(metadata.dependencies||{}))metadata.dependencies[dependency]='file:'+temporary+'/'+archives[dependency];
  fs.writeFileSync(stage+'/package.json',JSON.stringify(metadata));
  const result=JSON.parse(run('npm',['pack',stage,'--ignore-scripts','--json']))[0];
  if(name==='vstatuses')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','index.mjs','legacy.js','legacy.d.ts','codes.json','package.json'].sort());
  if(name==='vencodeurl')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','index.mjs','legacy.js','legacy.d.ts','package.json'].sort());
  if(name==='vescape-html')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vetag')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','core.cjs','index.d.ts','index.js','index.mjs','legacy.js','legacy.d.ts','package.json'].sort());
  if(name==='vipaddr'){
   assert.equal(metadata.dependencies,undefined);
   assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','lib/parse.js','lib/ranges.json','package.json'].sort());
  }
  if(name==='vdepd'){
   assert.equal(metadata.dependencies,undefined);
   assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','browser.js','validate.cjs','package.json'].sort());
  }
  if(name==='vproxy-addr'){
   assert.deepEqual(Object.keys(metadata.dependencies).sort(),['vforwarded','vipaddr']);
   assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','package.json'].sort());
  }
  if(['vcookie-signature','vmerge-descriptors','vonce','vforwarded','vbytes'].includes(name)){
   assert.equal(metadata.dependencies,undefined);
   assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','package.json'].sort());
  }
  if(name==='vmime-types')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','catalog.cjs','header.cjs','package.json'].sort());
  if(name==='vcookie')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','cookies.cjs','package.json'].sort());
  if(name==='vcontent-disposition')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','headers.cjs','package.json'].sort());
  if(name==='vvary')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','legacy.js','legacy.d.ts','fields.cjs','package.json'].sort());
  if(name==='vrange-parser')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','README.md','PROVENANCE.json','index.js','index.d.ts','legacy.js','legacy.d.ts','ranges.cjs','package.json'].sort());
  if(name==='vtype-is')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','legacy.d.ts','legacy.js','matching.cjs','package.json'].sort());
  if(name==='vmedia-typer')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','legacy.d.ts','legacy.js','names.cjs','package.json'].sort());
  if(name==='vcontent-type')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vfinalhandler')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','response.cjs','package.json'].sort());
  if(name==='von-finished')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vee-first')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vfresh')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','tags.cjs','dates.cjs','index.d.ts','index.js','index.mjs','legacy.js','legacy.d.ts','package.json'].sort());
  if(name==='vhttp-errors')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vms')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vdebug')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','common.js','node.js','browser.js','package.json'].sort());
  if(name==='vparseurl')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','package.json'].sort());
  if(name==='vsend')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','options.cjs','conditions.cjs','package.json'].sort());
  if(name==='vserve-static')assert.deepEqual(result.files.map(f=>f.path).sort(),['LICENSE','PROVENANCE.json','README.md','index.d.ts','index.js','responses.cjs','package.json'].sort());
  assert(result.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));
  visiting.delete(name);return archives[name]=result.filename;
 }
 pack('vexpress');pack('vrouter');
 for(const manager of ['npm','bun']){
  const dir=temporary+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{vexpress:'file:'+temporary+'/'+archives.vexpress,vrouter:'file:'+temporary+'/'+archives.vrouter,vstatuses:'file:'+temporary+'/'+archives.vstatuses,vfresh:'file:'+temporary+'/'+archives.vfresh,vetag:'file:'+temporary+'/'+archives.vetag,vencodeurl:'file:'+temporary+'/'+archives.vencodeurl,'vescape-html':'file:'+temporary+'/'+archives['vescape-html']}}));
  run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  fs.writeFileSync(dir+'/entries.mjs',`import express,{Router,json} from 'vexpress';import router,{Route} from 'vrouter';import assert from 'node:assert/strict';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);assert.equal(express,require('vexpress'));assert.equal(Router,router);assert.equal(Route,router.Route);assert.equal(json,express.json);assert.equal(require('vexpress/package.json').version,'5.3.0');assert.equal(require('vrouter/package.json').version,'2.3.0');`);
  fs.writeFileSync(dir+'/statuses.mjs',`import {message,isRedirect} from 'vstatuses';import status from 'vstatuses/legacy';import assert from 'node:assert/strict';assert.equal(message[413],'Content Too Large');assert.equal(status(413),'Payload Too Large');assert.equal(isRedirect(305),false);assert.equal(status.redirect[305],true);`);
  fs.writeFileSync(dir+'/encodeurl.mjs',`import {encodeUrl} from 'vencodeurl';import legacy from 'vencodeurl/legacy';import assert from 'node:assert/strict';assert.equal(encodeUrl('%%20'),'%25%20');assert.equal(legacy(123),'123');assert.throws(()=>encodeUrl(123),TypeError);`);
  fs.writeFileSync(dir+'/escape-html.mjs',`import escape from 'vescape-html';import assert from 'node:assert/strict';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);assert.equal(escape,require('vescape-html'));assert.equal(escape('<&>'),'&lt;&amp;&gt;');assert.throws(()=>escape(Symbol('x')),TypeError);`);
  fs.writeFileSync(dir+'/etag.mjs',`import {etag} from 'vetag';import legacy from 'vetag/legacy';import assert from 'node:assert/strict';assert.match(etag(''),/~47DEQ/);assert.match(legacy(''),/-2jmj/);assert.notEqual(etag('body'),legacy('body'));`);
  fs.writeFileSync(dir+'/fresh.mjs',`import {fresh,preconditionFailed,allowsRange} from 'vfresh';import legacy from 'vfresh/legacy';import assert from 'node:assert/strict';const h={'if-none-match':'*','cache-control':'no-cache'};assert.equal(fresh(h,{getHeader(){throw Error('unneeded');}}),true);assert.equal(legacy(h,{}),false);assert.equal(preconditionFailed({},{}),false);assert.equal(allowsRange({},{}),true);`);
  const pathEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vrouter/package.json').resolve('vpath-to-regexp'));
  const parseEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vparseurl'));
  const sendEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vsend'));
  const staticEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vserve-static'));
  const debugEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vdebug'));
  const msEntry=path.dirname(require('node:module').createRequire(debugEntry+'/package.json').resolve('vms'));
  const errorEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vhttp-errors'));
  const statusEntry=path.dirname(require('node:module').createRequire(errorEntry+'/package.json').resolve('vstatuses'));
  const encodeEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vencodeurl'));
  const escapeEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vescape-html'));
  const etagEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vetag'));
  const freshEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vfresh'));
  const finishedEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('von-finished'));
  const firstEntry=path.dirname(require('node:module').createRequire(finishedEntry+'/package.json').resolve('vee-first'));
  const finalEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vfinalhandler'));
  const contentEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vcontent-type'));
  const mediaEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vtype-is'));
  const mediaTypeEntry=path.dirname(require('node:module').createRequire(mediaEntry+'/package.json').resolve('vmedia-typer'));
  const acceptsEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vaccepts'));
  const negotiatorEntry=path.dirname(require('node:module').createRequire(acceptsEntry+'/package.json').resolve('vnegotiator'));
  const rangeEntry=path.dirname(require('node:module').createRequire(sendEntry+'/package.json').resolve('vrange-parser'));
  const varyEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vvary'));
  const dispositionEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vcontent-disposition'));
  const cookieEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vcookie'));
  const mimeEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vmime-types'));
  const signatureEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vcookie-signature'));
  const mergeEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vmerge-descriptors'));
  const onceEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vonce'));
  const proxyEntry=path.dirname(require('node:module').createRequire(dir+'/node_modules/vexpress/package.json').resolve('vproxy-addr'));
  const forwardedEntry=path.dirname(require('node:module').createRequire(proxyEntry+'/package.json').resolve('vforwarded'));
  const ipEntry=path.dirname(require('node:module').createRequire(proxyEntry+'/package.json').resolve('vipaddr'));
  const resolveFrom=parent=>require('node:module').createRequire(parent+'/package.json').resolve;
  const depdEntry=path.dirname(resolveFrom(dir+'/node_modules/vexpress')('vdepd'));
  assert.equal(path.dirname(resolveFrom(dir+'/node_modules/vrouter')('vdepd')),depdEntry);
  const bodyEntry=path.dirname(resolveFrom(dir+'/node_modules/vexpress')('vbody-parser'));
  const rawEntry=path.dirname(resolveFrom(bodyEntry)('vraw-body'));
  const bytesEntry=path.dirname(resolveFrom(bodyEntry)('vbytes'));
  assert.equal(path.dirname(resolveFrom(rawEntry)('vbytes')),bytesEntry);
  const qsEntry=path.dirname(resolveFrom(bodyEntry)('vqs'));
  assert.equal(path.dirname(resolveFrom(dir+'/node_modules/vexpress')('vqs')),qsEntry);
  const iconvEntry=path.dirname(resolveFrom(bodyEntry)('viconv-lite'));
  assert.equal(path.dirname(resolveFrom(rawEntry)('viconv-lite')),iconvEntry);
  const env={VPM_ICONV_ENTRY:iconvEntry,VPM_QS_ENTRY:qsEntry,VPM_BYTES_ENTRY:bytesEntry,VPM_BODY_PARSER_ENTRY:bodyEntry,VPM_RAW_BODY_ENTRY:rawEntry,VPM_DEPD_ENTRY:depdEntry,VPM_PROXY_ADDR_ENTRY:proxyEntry,VPM_IPADDR_ENTRY:ipEntry,VPM_FORWARDED_ENTRY:forwardedEntry,VPM_ONCE_ENTRY:onceEntry,VPM_MERGE_ENTRY:mergeEntry,VPM_SIGNATURE_ENTRY:signatureEntry,VPM_MIME_TYPES_ENTRY:mimeEntry,VPM_COOKIE_ENTRY:cookieEntry,VPM_CONTENT_DISPOSITION_ENTRY:dispositionEntry,VPM_VARY_ENTRY:varyEntry,VPM_RANGE_PARSER_ENTRY:rangeEntry,VPM_ACCEPTS_ENTRY:acceptsEntry,VPM_NEGOTIATOR_ENTRY:negotiatorEntry,VPM_TYPE_IS_ENTRY:mediaEntry,VPM_MEDIA_TYPER_ENTRY:mediaTypeEntry,VPM_CONTENT_TYPE_ENTRY:contentEntry,VPM_FINALHANDLER_ENTRY:finalEntry,VPM_FINISHED_ENTRY:finishedEntry,VPM_FIRST_ENTRY:firstEntry,VPM_FRESH_ENTRY:freshEntry,VPM_ETAG_ENTRY:etagEntry,VPM_ESCAPE_HTML_ENTRY:escapeEntry,VPM_ENCODEURL_ENTRY:encodeEntry,VPM_HTTP_ERRORS_ENTRY:errorEntry,VPM_STATUSES_ENTRY:statusEntry,VPM_MS_ENTRY:msEntry,VPM_DEBUG_ENTRY:debugEntry,VPM_STATIC_ENTRY:staticEntry,VPM_SEND_ENTRY:sendEntry,VPM_PARSEURL_ENTRY:parseEntry,VPM_EXPRESS_ENTRY:dir+'/node_modules/vexpress',VPM_ROUTER_ENTRY:dir+'/node_modules/vrouter',VPM_PATH_REGEXP_ENTRY:pathEntry};
  for(const runtime of ['node','bun']){
   run(runtime,['entries.mjs'],dir);
   run(runtime,['statuses.mjs'],dir);
   run(runtime,['encodeurl.mjs'],dir);
   run(runtime,['etag.mjs'],dir);
   run(runtime,['fresh.mjs'],dir);
   run(runtime,['--input-type=module','-e',`import content,{parse,format,isTypeValid,isTokenValid} from ${JSON.stringify(contentEntry+'/index.js')};import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(content,createRequire(import.meta.url)(${JSON.stringify(contentEntry)}));assert.equal(parse,content.parse);assert.equal(format,content.format);assert.equal(isTypeValid('text/html'),true);assert.equal(isTokenValid('charset'),true);`],dir);
   run(runtime,['--input-type=module','-e',`import finalhandler from ${JSON.stringify(finalEntry+'/index.js')};import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(finalhandler,createRequire(import.meta.url)(${JSON.stringify(finalEntry)}));`],dir);
   run(runtime,['--input-type=module','-e',`import finished from ${JSON.stringify(finishedEntry+'/index.js')};import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(finished,createRequire(import.meta.url)(${JSON.stringify(finishedEntry)}));assert.equal(finished.isFinished({writableEnded:true}),true);`],dir);
   run(runtime,['--input-type=module','-e',`import first from ${JSON.stringify(firstEntry+'/index.js')};import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(first,createRequire(import.meta.url)(${JSON.stringify(firstEntry)}));const h=first([]);h.cancel();`],dir);
   run(runtime,['escape-html.mjs'],dir);
   // Retain full-suite failures while completing the independent archive,
   // caller and type checks. A failure still makes the whole gate fail below.
   try { process.stdout.write(run(runtime,[__dirname+'/run.cjs'],dir,env)); }
   catch(error) { acceptanceFailures.push({runtime,consumer:dir,output:String(error.stdout||error.message)}); }
   process.stdout.write(run(runtime,[__dirname+'/callers.cjs'],dir,env));
   process.stdout.write(run(runtime,[root+'/scripts/mime-types-conformance/run.cjs'],dir,env));
   if(process.argv.includes('--acceptance'))process.stdout.write(run(runtime,[root+'/scripts/router-conformance/run.cjs','--current'],dir,env));
   process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vrouter/test/router.test.cjs',root+'/packages/vexpress/test/express.test.cjs',root+'/packages/vexpress/test/startup.test.cjs',root+'/packages/vpath-to-regexp/test/path.test.cjs',root+'/packages/vpath-to-regexp/test/upstream.test.cjs',root+'/packages/vparseurl/test/parse.test.cjs',root+'/packages/vparseurl/test/upstream.test.cjs',root+'/packages/vsend/test/send.test.cjs',root+'/packages/vserve-static/test/static.test.cjs',root+'/packages/vms/test/ms.test.cjs',root+'/packages/vdebug/test/debug.test.cjs',root+'/packages/vstatuses/test/status.test.cjs',root+'/packages/vhttp-errors/test/errors.test.cjs',root+'/packages/vencodeurl/test/encode.test.cjs',root+'/packages/vescape-html/test/escape.test.cjs',root+'/packages/vetag/test/etag.test.cjs',root+'/packages/vfresh/test/fresh.test.cjs',root+'/packages/vee-first/test/first.test.cjs',root+'/packages/von-finished/test/finished.test.cjs',root+'/packages/vfinalhandler/test/handler.test.cjs',root+'/packages/vfinalhandler/test/http.test.cjs',root+'/packages/vcontent-type/test/content-type.test.cjs',root+'/packages/vmedia-typer/test/media.test.cjs',root+'/packages/vmedia-typer/test/current.test.cjs',root+'/packages/vtype-is/test/type-is.test.cjs',root+'/packages/vtype-is/test/current.test.cjs',root+'/packages/vnegotiator/test/negotiator.test.cjs',root+'/packages/vaccepts/test/accepts.test.cjs',root+'/packages/vrange-parser/test/range.test.cjs',root+'/packages/vrange-parser/test/current.test.cjs',root+'/packages/vvary/test/vary.test.cjs',root+'/packages/vvary/test/current.test.cjs',root+'/packages/vcontent-disposition/test/content-disposition.test.cjs',root+'/packages/vcontent-disposition/test/current.test.cjs',root+'/packages/vcookie/test/cookie.test.cjs',root+'/packages/vcookie/test/current.test.cjs',root+'/packages/vmime-types/test/mime.test.cjs',root+'/packages/vmime-types/test/runtime.test.cjs',root+'/packages/vmerge-descriptors/test/merge.test.cjs',root+'/packages/vmerge-descriptors/test/upstream.test.cjs',root+'/packages/vcookie-signature/test/signature.test.cjs',root+'/packages/vonce/test/once.test.cjs',root+'/packages/vonce/test/upstream.test.cjs',root+'/packages/vforwarded/test/forwarded.test.cjs',root+'/packages/vforwarded/test/upstream.test.cjs',root+'/packages/vipaddr/test/vipaddr.test.cjs',root+'/packages/vipaddr/test/upstream.test.cjs',root+'/packages/vproxy-addr/test/proxy-addr.test.cjs',root+'/packages/vproxy-addr/test/upstream.test.cjs',root+'/packages/vqs/test/query.test.cjs',root+'/packages/viconv-lite/test/iconv.test.cjs',root+'/packages/vraw-body/test/body.test.cjs',root+'/packages/vbody-parser/test/body.test.cjs',root+'/packages/vbytes/test/bytes.test.cjs',root+'/packages/vbytes/test/upstream.test.cjs',root+'/packages/vdepd/test/depd.test.cjs',root+'/packages/vdepd/test/upstream.test.cjs',root+'/packages/vcookie-signature/test/upstream.test.cjs'],dir,env));
  }
  process.stdout.write(run('node',[root+'/scripts/debug-conformance/browser.cjs'],dir,env));
  for(const name of ['vexpress','vrouter','vpath-to-regexp','vparseurl','vsend','vserve-static','vms','vdebug','vstatuses','vhttp-errors','vencodeurl','vescape-html','vetag','vfresh','vee-first','von-finished','vfinalhandler','vcontent-type','vmedia-typer','vtype-is','vnegotiator','vaccepts','vrange-parser','vvary','vcontent-disposition','vcookie','vmime-types','vcookie-signature','vmerge-descriptors','vonce','vforwarded','vipaddr','vproxy-addr','vdepd','vqs','viconv-lite','vraw-body','vbody-parser','vbytes']){
   const text=fs.readFileSync(root+'/packages/'+name+'/test/types.ts','utf8').replace(/(['"])\.\.\/legacy\1/g,JSON.stringify(name+'/legacy')).replace(/(['"])\.\.\1/g,JSON.stringify(name));fs.writeFileSync(dir+'/'+name+'.cts',text);
  }
  const platform=require('../platform-types.cjs'),config=platform.configuration(['vexpress','vrouter','vpath-to-regexp','vparseurl','vsend','vserve-static','vms','vdebug','vstatuses','vhttp-errors','vencodeurl','vescape-html','vetag','vfresh','vee-first','von-finished','vfinalhandler','vcontent-type','vmedia-typer','vtype-is','vnegotiator','vaccepts','vrange-parser','vvary','vcontent-disposition','vcookie','vmime-types','vcookie-signature','vmerge-descriptors','vonce','vforwarded','vipaddr','vproxy-addr','vdepd','vqs','viconv-lite','vraw-body','vbody-parser','vbytes'].map(name=>dir+'/'+name+'.cts'));platform.clean(platform.compile(config));
 }
  console.log(Object.keys(archives).length+' VPM HTTP archives: fresh/frozen npm+Bun, both runtime regression suites and real caller adapters, ESM/CJS identity and TS7 consumers pass.');
  if(acceptanceFailures.length)throw new Error('Full Express acceptance failed (other archive checks completed): '+JSON.stringify(acceptanceFailures,null,2));
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
