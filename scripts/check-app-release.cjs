'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),directory=path.resolve(process.argv[2]||'.'),published=process.argv.includes('--published');
const installOnly=process.argv.includes('--install-only');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(directory,'release-manifest.json')));
const family=Object.keys(require('./pack-app-release.cjs').configs).find(name=>manifest.tag.startsWith(name+'-'));
assert.ok(family,'Unknown release');
const config=require('./pack-app-release.cjs').releaseConfig(family,manifest.tag),fixture=path.join(__dirname,config.fixture+'-conformance');
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-app-release-'));
const run=(bin,args,cwd,env={})=>execFileSync(bin,args,{cwd,env:{...process.env,npm_config_cache:scratch+'/npm-cache',BUN_INSTALL_CACHE_DIR:scratch+'/bun-cache',...env},encoding:'utf8',timeout:family==='vmui-material'?3600000:300000,maxBuffer:8e6});
async function main(){
 assert.deepEqual(manifest.packages.map(p=>p.name),config.names);
 const consumer=JSON.parse(fs.readFileSync(path.join(directory,'consumer-package.json')));
 const section=config.devOnly?'devDependencies':'dependencies';
 const expected={[section]:{...Object.fromEntries(config.direct.map(n=>[config.installAs?.[n] ?? n,manifest.packages.find(p=>p.name===n).url])),...config.peers}};
 if(config.overrides)expected.overrides=Object.fromEntries(Object.entries(config.overrides).map(([key,name])=>[key,manifest.packages.find(p=>p.name===name).url]));

 if(config.existingOverrides)Object.assign(expected.overrides,config.existingOverrides);
 assert.deepEqual(consumer,expected);
 const files=[...manifest.packages.map(p=>p.asset),'consumer-package.json','release-manifest.json'];
 if(family==='vmui-material')files.push('vite-aliases.json','tsconfig-paths.json');
 const sums=new Map(fs.readFileSync(path.join(directory,'SHA256SUMS'),'utf8').trim().split('\n').map(line=>{const [sum,name]=line.split('  ');return[name,sum]}));
 assert.deepEqual([...sums.keys()].sort(),files.toSorted());
 for(const name of files)assert.equal(sha(fs.readFileSync(path.join(directory,name))),sums.get(name),name);
 const tiptap=family==='vtiptap-extensions'?require('./tiptap-marks-conformance/release.cjs'):null;
 const starter=family==='vtiptap-starter-kit'?require('./tiptap-marks-conformance/starter-release.cjs'):null;
 const base='https://github.com/VentiMath/vpm/releases/download/'+manifest.tag;
 for(const item of manifest.packages){
  assert.equal(item.url,base+'/'+item.asset);assert.equal(item.sha256,sums.get(item.asset));
  for(const [dep,url] of Object.entries({...item.dependencies,...item.optionalDependencies}))assert.equal(url,config.externalPins?.[dep]??manifest.packages.find(p=>p.name===dep)?.url,'Missing pinned dependency: '+dep);
 }
 if(published)for(const name of [...files,'SHA256SUMS']){const r=await fetch(base+'/'+name);assert.ok(r.ok,name+': '+r.status);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(directory,name)),name);}
 for(const manager of ['npm','bun']){
  const dir=path.join(scratch,manager);fs.mkdirSync(dir);
  const local=Object.fromEntries(manifest.packages.map(p=>[p.name,'file:'+path.join(directory,p.asset)]));
  if(family==='vpostcss'||family==='vjsonwebtoken'||family==='vgaxios'||family==='vread-package-up'||family==='vfast-xml-parser'||family==='vduplexify'||family==='vprotobufjs'||family==='vgrpc-proto-loader'||family==='vgrpc-js'||family==='vgoogle-gax'||family==='vgoogle-cloud-firestore'){
   const check=require(fixture+'/installed.cjs');
   (family==='vgrpc-js'||family==='vgoogle-cloud-firestore'?check.withClient:check)({dir,manager,manifest,consumer,local,published,run,installOnly});
   continue;
  }
  if(config.fixture==='node24-types'){
   require('./node24-types-conformance/installed.cjs')({dir,manager,manifest,consumer,local,published,run});
   continue;
  }
  if(family==='vfunctions-framework'){
   require(fixture+'/installed.cjs')({dir,manager,manifest,consumer,local,published,run});
   continue;
  }
  if(family==='vfirebase-functions'){
   require(fixture+'/installed.cjs')({dir,manager,manifest,consumer,local,published,run});
   continue;
  }
  if(family==='vtiptap-extension-list'){
   require('./tiptap-marks-conformance/list-release.cjs').check({dir,manager,manifest,consumer,local,published,run});
   continue;
  }
  if(family==='vtiptap-react'){
   require(config.names.includes('vtiptap-core')?'./tiptap-host-conformance/integrated-release.cjs':'./tiptap-host-conformance/release.cjs').check({dir,manager,manifest,consumer,local,published,run});
   continue;
  }
  // A standalone leaf installs directly from its tarball with either manager.
  const scheduler=family==='vscheduler';
  const stagedBun=!scheduler&&manager==='bun'&&!published&&!config.leaf&&!tiptap;
  const pins=published?consumer[section]:local;
  // Bun resolves nested tarball URLs even with local overrides. Install the
  // standalone helpers first and extract the remaining staged archives below.
  const standalone=stagedBun&&(config.contract||config.consumerCheck) ? Object.fromEntries(manifest.packages
    .filter(item=>!Object.keys(item.dependencies).length).map(item=>[item.name,local[item.name]])) : null;
  const dependencies=config.consumerCheck ? standalone??pins : scheduler ? {...config.host} : config.contract ? standalone??pins : config.leaf ? {...pins,
    ...(config.peers||config.react?{...config.peers,react:'19.3.1','react-dom':'19.3.1','@types/react':'19.2.2',csstype:'3.1.3'}:{}),...(family==='vperfect-scrollbar'?{react:'19.3.1','@types/react':'19.2.2'}:{})} :
    {...(stagedBun?{}:pins),react:'19.3.1','react-dom':'19.3.1','@types/react':'19.3.0','@types/react-dom':'19.3.0'};
  if(stagedBun && (starter || family==='vreact-popper' || family==='vtailwindcss-vite'))Object.assign(dependencies,config.externalPins);
  if(config.host) Object.assign(dependencies,config.host);
  const packageOverrides=scheduler
   ? {overrides:published?consumer.overrides:{scheduler:local.vscheduler}}
   : !published&&!stagedBun&&!config.leaf&&!tiptap?{overrides:local}:{};
  if(config.react && config.contract)Object.assign(dependencies,{react:'19.3.1','react-dom':'19.3.1','@types/react':'19.3.0','@types/react-dom':'19.3.0'});
  fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',[section]:dependencies,...packageOverrides}));
  run(manager,manager==='npm'?['install','--ignore-scripts','--no-audit','--no-fund']:['install','--ignore-scripts'],dir);
  const lock=path.join(dir,manager==='npm'?'package-lock.json':'bun.lock');
  const frozen=fs.readFileSync(lock);
  if(family==='vtailwindcss-vite' && !stagedBun) {
   require(fixture+'/installed.cjs').graph(dir,manager);
  }
  const checkScheduler=scheduler&&require('./scheduler-conformance/installed.cjs');
  if(scheduler)checkScheduler(dir,manager,run,manifest.packages[0],true,installOnly);
  if(config.devOnly){
   require(fixture+'/installed.cjs')(fs.realpathSync(dir),manager,run,family);
   fs.rmSync(dir+'/node_modules',{recursive:true,force:true});
  }
  const siteHelper=config.fixture==='site-helpers';
  if(siteHelper)require(fixture+'/installed.cjs')(fs.realpathSync(dir),manager,run,family,true);
  if(family==='vprismjs'){
   require('./testing-library-conformance/installed.cjs')(family,dir,fixture+'/contract.cjs',manager);
  }
  if((config.consumerCheck && !stagedBun) || scheduler || tiptap || starter || family==='vreact-popper' || siteHelper || family==='vprismjs'){
   if(tiptap)tiptap.checkGraph(dir);
   fs.rmSync(path.join(dir,'node_modules'),{recursive:true,force:true});
  }
  const reactTests=family==='vtesting-library-react' ? require('./testing-library-conformance/release-react.cjs') : null;
  const buildTools=family==='vbabel-core'||family==='vvitejs-plugin-react';
  const terminal=family==='vwrap-ansi'||buildTools?require('./terminal-layout-conformance/release.cjs'):null;
  const verifyGraph=terminal||family==='vjsdom'||family==='vastryxdesign-cli' ? require('./terminal-layout-conformance/release.cjs').verifyInstall : null;
  if(verifyGraph && !stagedBun){
   verifyGraph(dir,manifest);
   fs.rmSync(path.join(dir,'node_modules'),{recursive:true,force:true});
  }
  if(reactTests && !stagedBun) {
   reactTests.verifyInstall(dir,manifest);
   // Recreate the installation using only the lock and package manager cache.
   fs.rmSync(path.join(dir,'node_modules'),{recursive:true,force:true});
  }
  run(manager,manager==='npm'?['ci','--ignore-scripts','--no-audit','--no-fund']:['install','--ignore-scripts','--frozen-lockfile'],dir);
  assert.deepEqual(fs.readFileSync(lock),frozen,'locked installation changed its lockfile');
  if(scheduler){
   checkScheduler(dir,manager,run,manifest.packages[0],false,installOnly);
   continue;
  }
  const modules=dir+'/node_modules';
  if(stagedBun)for(const item of manifest.packages){if(standalone?.[item.name])continue;const target=modules+'/'+item.name;fs.mkdirSync(target,{recursive:true});run('tar',['-xzf',path.join(directory,item.asset),'-C',target,'--strip-components=1'],dir);}
  if(stagedBun)console.log('Before publication: Bun frozen install plus exact closure extraction; public URL resolution is checked after publication.');
  for(const item of manifest.packages){
   const pkg=modules+'/'+item.name;const metadata=JSON.parse(fs.readFileSync(pkg+'/package.json'));
   assert.equal(metadata.name,item.name);assert.equal(metadata.version,item.version);
   assert.equal(sha(fs.readFileSync(pkg+'/package.json')),item.packageJsonSHA256);
   for(const [file,hash] of Object.entries(item.sourceFiles))assert.equal(sha(fs.readFileSync(pkg+'/'+file)),hash,item.name+'/'+file);
  }
  if(config.consumerCheck){
   const check=family==='vfirebase-app'?'/installed-app.cjs':'/installed.cjs';
   await require(fixture+check)(fs.realpathSync(dir),manager,run,installOnly);
   continue;
  }
  if(family==='vreact-popper'){
   require('./react-popper-conformance/release.cjs').check({dir,manager,run,manifest,stagedBun});
   continue;
  }
  if(starter){starter.check(dir,manager,run,config);continue;}
  if(tiptap){tiptap.test(dir,manager,run);continue;}
  if(verifyGraph)verifyGraph(dir,manifest);
  if(terminal){
   if(buildTools){
    const installed=require('./testing-library-conformance/installed.cjs');
    installed(family,dir,path.join(fixture,config.contract+'.cjs'),manager,stagedBun);
    if(family==='vbabel-core')installed('vbabel-parser',dir,path.join(fixture,'parser.cjs'),manager,stagedBun);
    if(family==='vvitejs-plugin-react'&&manager==='npm') process.stdout.write(run('node',[fixture+'/browser.cjs'],dir,{VPM_LEAF_INSTALL:dir}));
   }else terminal.check(dir,manager,stagedBun,run);
   continue;
  }
  if(reactTests){
   reactTests.verifyInstall(dir,manifest);
   reactTests.check(dir,manager,stagedBun,run);
   continue;
  }
  if(config.contract){
   const control=path.join(fixture,family==='vprismjs'?'contract.cjs':config.contract+'-contract.cjs');
   const options=family==='vjsdom'?{env:{VPM_JSDOM_RELEASE:manifest.tag}}:{};
   require('./testing-library-conformance/installed.cjs')(family,dir,control,manager,stagedBun,options);
   if(family==='vprismjs'&&manager==='npm'&&!installOnly)process.stdout.write(run('node',[fixture+'/browser.cjs'],dir,{VPM_LEAF_INSTALL:dir}));
   if(family==='vcss-escape'&&manager==='npm')process.stdout.write(run('node',[fixture+'/escape-browser.cjs'],dir,{VPM_LEAF_INSTALL:dir}));
   continue;
  }
  if(config.leaf){
   assert.deepEqual(manifest.packages[0].dependencies,{});
   if(config.peers){
    const resolveFrom=(name,base)=>fs.realpathSync(require.resolve(name,{paths:[base]}));
    for(const peer of ['react',...Object.keys(config.peers)]){
     assert.equal(resolveFrom(peer,modules+'/'+family),resolveFrom(peer,dir),peer+' must be shared');
    }
    fs.copyFileSync(fixture+'/archive-check.mjs',dir+'/check.mjs');
    for(const runtime of ['node','bun'])process.stdout.write(run(runtime,['check.mjs'],dir));
    for(const ext of ['mts','cts'])fs.copyFileSync(fixture+'/consumer.ts',dir+'/consumer.'+ext);
    process.stdout.write(run('node',[__dirname+'/mui-material-conformance/types.cjs',dir],dir));
    const env={VPM_MATERIAL_INSTALL:dir,VPM_SYSTEM_INSTALL:dir,NODE_ENV:'production'};
    for(const runtime of ['node','bun'])process.stdout.write(run(runtime,[fixture+'/contract.cjs'],dir,env));
    if(manager==='npm'&&!installOnly)for(const mode of ['production','development'])
     process.stdout.write(run('node',[fixture+'/browser.cjs'],dir,{...env,VPM_REACT_MODE:mode}));
   }else require(path.join(fixture,'installed.cjs'))(fs.realpathSync(dir),manager,run,family,installOnly);
   console.log(manager+' '+family+' fresh and frozen installs verified.');
   continue;
  }
  // Every exported JS subpath must resolve through the installed package.
  const specifiers=[];
  const runtimeTarget=value=>typeof value==='string'?/\.(?:cjs|mjs|js)$/.test(value):value&&Object.entries(value).some(([condition,target])=>condition!=='types'&&runtimeTarget(target));
  for(const item of manifest.packages){const p=JSON.parse(fs.readFileSync(modules+'/'+item.name+'/package.json'));for(const [key,target] of Object.entries(p.exports||{'.':p.main}))if(key!== './package.json'&&!key.includes('*')&&runtimeTarget(target))specifiers.push(item.name+(key==='.'?'':key.slice(1)));}
  fs.writeFileSync(dir+'/entries.mjs',`import {createRequire} from 'node:module';const require=createRequire(import.meta.url);for(const s of ${JSON.stringify(specifiers)}){await import(s);require(s);}console.log('Installed ESM/CJS entries: ${specifiers.length}');`);
  for(const runtime of ['node','bun'])process.stdout.write(run(runtime,['entries.mjs'],dir));
  for(const ext of ['mts','cts']){
   let text=fs.readFileSync(fixture+'/consumer.'+ext,'utf8');
   if(family==='vdate-fns')text=text.replace(/^import \{ AdapterDateFns \}.*\n/m,'').replace(/^new AdapterDateFns.*\n/m,'');
   fs.writeFileSync(dir+'/consumer.'+ext,text);
  }
  if(family==='vmui-material'){
   const env={VPM_MATERIAL_INSTALL:dir,VPM_RELEASE_MANIFEST:path.join(directory,'release-manifest.json')};
   fs.copyFileSync(fixture+'/archive-check.mjs',dir+'/material-check.mjs');
   fs.copyFileSync(fixture+'/adoption-types.mts',dir+'/adoption-types.mts');
   for(const runtime of ['node','bun'])process.stdout.write(run(runtime,['material-check.mjs'],dir,env));
   process.stdout.write(run('node',[fixture+'/types.cjs',dir],dir,env));
   // Runtime and type mappings are explicit third-party resolver configuration;
   // package identities and direct dependencies remain VPM names.
   const aliases=JSON.parse(fs.readFileSync(directory+'/vite-aliases.json'));
   const paths=JSON.parse(fs.readFileSync(directory+'/tsconfig-paths.json'));
   assert.deepEqual(Object.values(aliases).sort(),config.names.toSorted());
   for(const targets of Object.values(paths))for(const target of targets)assert.ok(fs.existsSync(path.resolve(dir,target)),target);
   process.stdout.write(run('node',[fixture+'/adoption-icons.cjs'],dir,env));
   process.stdout.write(run('node',[fixture+'/adoption-resolver.cjs',dir,directory],dir,env));
   const identity=`import {createRequire} from 'node:module';import assert from 'node:assert/strict';const r=createRequire(import.meta.url);for(const name of ${JSON.stringify(config.names)}){const inner=createRequire(r.resolve(name+'/package.json'));for(const dependency of Object.keys(inner(name+'/package.json').dependencies||{}))assert.equal(inner.resolve(dependency),r.resolve(dependency),name+' shares '+dependency);}console.log('All 22 packages share root dependency instances');`;
   fs.writeFileSync(dir+'/identity.mjs',identity);
   for(const runtime of ['node','bun'])process.stdout.write(run(runtime,['identity.mjs'],dir));
   if(!published&&!installOnly&&manager==='npm')process.stdout.write(run('node',[fixture+'/release-checks.cjs'],dir,env));
   if(installOnly)console.log('Install-only pass: component/browser suites are not repeated in this invocation.');
   console.log(manager+': Material archive bytes, entries, dependency identity, strict types and SSR pass.');
   continue;
  }
  const {compile,clean}=require('./platform-types.cjs');
  for(const bundler of [false,true])clean(compile({compilerOptions:{strict:true,noEmit:true,skipLibCheck:false,target:'ES2022',lib:['ES2022','DOM','DOM.Iterable','ES2022.Intl'],module:bundler?'ESNext':'NodeNext',moduleResolution:bundler?'Bundler':'NodeNext',types:[],typeRoots:[modules+'/@types']},files:[dir+'/consumer.mts',...(!bundler?[dir+'/consumer.cts']:[])]}));
  const env={VPM_RELEASE_NODE_MODULES:modules,VNOTISTACK_ENTRY:modules+'/vnotistack/index.cjs',VNOTISTACK_DIR:modules+'/vnotistack',VFORM_ENTRY:modules+'/vreact-hook-form/index.cjs',VZOD_ENTRY:modules+'/vzod/index.cjs',VRESOLVERS_ZOD:modules+'/vhookform-resolvers/zod.cjs'};
  const checks=family==='vnotistack'?['notistack-conformance/run.cjs']:family==='vreact-i18next'?['i18next-conformance/run.cjs','react-i18next-conformance/run.cjs']:family==='vreact-hook-form'?['zod-conformance/run.cjs','resolvers-conformance/run.cjs','zod-conformance/forms.cjs']:['date-fns-conformance/run.cjs','date-fns-conformance/adapter.cjs'];
  for(const runtime of ['node','bun'])for(const script of checks)process.stdout.write(run(runtime,[path.join(__dirname,script)],dir,env));
  if(manager==='npm'){
   const browser=family==='vreact-hook-form'?'hook-form':config.fixture;
   process.stdout.write(run('node',[path.join(__dirname,browser+'-conformance/browser.cjs')],dir,env));
  }
  console.log(manager+': '+(stagedBun?'frozen peers and exact staged closure':'fresh/frozen VPM-name installs')+', exact bytes, public entries, TS7, Node/Bun caller checks pass.');
 }
 console.log(manifest.tag+': '+(published?'public URLs and SHA256 verified':'exact local archives verified'));
}
main().catch(e=>{console.error(e.stdout?.toString()||'',e.stderr?.toString()||'',e);process.exitCode=1}).finally(()=>fs.rmSync(scratch,{recursive:true,force:true}));
