'use strict';
// Pack a committed snapshot. A scoped application release can narrow the
// manifest's files and exports as well as pin dependencies. All included
// runtime, declarations, CSS, license and provenance bytes must match the commit.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function build({ref,tag,out,externalPins={},packageName='vlx',tagPrefix='vlx',installName=packageName,names=['vlx','vresvg','vpngjs']}) {
 assert.ok(new RegExp('^'+tagPrefix+'-\\d+\\.\\d+\\.\\d+(?:-[a-z0-9.-]+)?$').test(tag),'Invalid release tag');
 assert.ok(out,'An output directory is required');out=path.resolve(out);
 fs.mkdirSync(out,{recursive:true});assert.equal(fs.readdirSync(out).length,0,'Output must be empty; existing release assets are never overwritten');
 const commit=execFileSync('git',['rev-parse','--verify',ref+'^{commit}'],{cwd:root,encoding:'utf8'}).trim();
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-vlx-release-'));
 try {
  fs.writeFileSync(path.join(temp,'source.tar'),execFileSync('git',['archive','--format=tar',commit,'--',...names.map(n=>'packages/'+n)],{cwd:root,maxBuffer:32*1024*1024}));
  execFileSync('tar',['-xf',path.join(temp,'source.tar'),'-C',temp]);
  const base='https://github.com/VentiMath/vpm/releases/download/'+tag;
  // The legacy Undici 6 root has a separate license and release scope.
  const sourceDir=name=>path.join(temp,'packages',name,
    name==='vundici-types' && tagPrefix==='vbun-types' ? 'node24' : '');
  const metadata=Object.fromEntries(names.map(name=>[name,JSON.parse(fs.readFileSync(path.join(sourceDir(name),'package.json')))]));
  const assets=Object.fromEntries(names.map(name=>[name,name+'-'+metadata[name].version+'.tgz']));
  const manifest={schemaVersion:1,repository:'https://github.com/VentiMath/vpm',sourceCommit:commit,tag,packingTool:execFileSync('bun',['--version'],{encoding:'utf8'}).trim(),packages:[]};
  for(const name of names) {
   const dir=sourceDir(name),original=metadata[name],published=structuredClone(original);
   assert.equal(original.name,name,'Unexpected release package name');
   const provenance=JSON.parse(fs.readFileSync(path.join(dir,'PROVENANCE.json')));
   if(name==='vlx'){assert.equal(provenance.implementation.kind,'independent parser, layout and bounded PNG rasterizer implementation');assert.ok(tag==='vlx-'+original.version||tag.startsWith('vlx-'+original.version+'-'),'Tag must identify the VLX version');}
   else {
    // Some package audits record the exact registry source instead of an
    // upstream object. Only accept the direct v-prefixed name in this format.
    const baseline=provenance.upstream ?? provenance.source;
    if(!provenance.upstream) {
     assert.ok(baseline?.package,name+': missing registry package');
     assert.equal(name,'v'+baseline.package,name+': registry source does not match package');
    }
    assert.equal(original.version,baseline.version,name+': package version must match the upstream baseline');
   }
   if(name==='vfirebase-functions') {
    assert.deepEqual(published.peerDependencies,{'vfirebase-admin':'workspace:*'});
    assert.deepEqual(published.devDependencies,published.peerDependencies);
    // The application installs the exact Admin URL at its root. Keep a peer
    // version for that single registry instead of a second nested Admin.
    published.peerDependencies['vfirebase-admin']=metadata['vfirebase-admin'].version;
    delete published.devDependencies;
   }
   if(name==='vgoogle-cloud-firestore-api') require('./google-firestore-sdk-conformance/document-profile.cjs')(published);
   if(name==='vgoogle-gax') {
    // Admin, LRO and bundling adapters are workspace-only. The two schemas
    // are protocol data. Both the REST and RPC implementations use the cache.
    assert.ok(published.dependencies.vduplexify && published.dependencies['vretry-request']);
    delete published.dependencies.vduplexify;
    delete published.dependencies['vretry-request'];
    const dir='./app-runtime/';
    published.main=dir+'application.cjs';
    published.types=dir+'application.d.ts';
    const entry={types:published.types,import:dir+'application.mjs',require:published.main};
    const fallback={types:dir+'fallback.d.ts',import:dir+'application-fallback.mjs',require:dir+'fallback.cjs'};
    const messages={types:dir+'protobuf.d.ts',default:dir+'protobuf.cjs'};
    published.exports={
      '.':entry,'./build/src/index.js':entry,'./fallback':fallback,'./build/src/fallback':fallback,
      './build/src/fallback.js':fallback,'./build/src/protobuf':messages,'./build/src/protobuf.js':messages,
      './gax':published.exports['./gax'],'./package.json':'./package.json',
    };
    published.typesVersions={'*':{'build/src/protobuf':['app-runtime/protobuf.d.ts'],
      'build/src/fallback':['app-runtime/fallback.d.ts'],fallback:['app-runtime/fallback.d.ts'],
      gax:['app-runtime/settings.d.ts']}};
    published.files=['README.md','LICENSE','PROVENANCE.json',
      'build/src/jsonProtoCache.js','build/src/platform.d.ts','build/protos/status.json','build/protos/locations.json',
      ...['application.cjs','application.mjs','application.d.ts','application-fallback.mjs','fallback.cjs',
        'fallback.d.ts','grpc.cjs','calls.cjs','settings.cjs','settings.d.ts','paths.cjs','tracing.cjs',
        'protobuf.cjs','protobuf.d.ts','rest.cjs'].map(file=>'app-runtime/'+file)];
   }
   if(name==='vopentelemetry-api') {
    published.description='Context and tracing API for Firestore and GAX';
    published.main='./sdk/index.cjs';
    published.types='./sdk/index.d.ts';
    published.exports={'.':{types:published.types,import:'./sdk/index.mjs',require:published.main},'./package.json':'./package.json'};
    published.files=['sdk','LICENSE','README.md','PROVENANCE.json'];
   }
   if(name==='vgrpc-js') {
    // Package only the Firestore application client. No server or diagnostic
    // modules, legacy implementation, or declarations for those APIs.
    // Only the full workspace's server and diagnostics load schema files.
    assert.deepEqual(Object.keys(published.dependencies),['vgrpc-proto-loader']);
    delete published.dependencies;
    const entry='./client-runtime/application';
    published.description='HTTP/2 gRPC client for Google GAX and Firestore';
    published.main=entry+'.cjs';
    published.types=entry+'.d.ts';
    published.exports={
      '.':{types:published.types,import:entry+'.mjs',require:published.main},
      './package.json':'./package.json',
      './build/src/client':{types:published.types},
    };
    published.typesVersions={'*':{'build/src/client':[published.types.slice(2)]}};
    published.files=[
      'README.md','LICENSE','PROVENANCE.json',
      ...['application.cjs','application.mjs','application.d.ts','credentials.cjs','call.cjs',
        'channel.cjs','client.cjs'].map(file=>'client-runtime/'+file),
      ...['metadata','call-credentials','stream-decoder'].map(file=>'build/src/'+file+'.js'),
    ];
   }
   if(name==='vprotobufjs') {
    // Keep the general compatibility fixtures available to workspace tests.
    // Only the independent Google SDK runtime goes into application releases.
    published.files = original.files.filter(file=>file!=='src/' && file!=='ext/');
    published.files.push('ext/descriptor.js','ext/descriptor.d.ts','ext/descriptor.generated.d.ts');
    for(const key of Object.keys(published.exports)){
     if(key.startsWith('./src/') || key.startsWith('./ext/'))delete published.exports[key];
    }
    for(const key of ['./ext/descriptor','./ext/descriptor.js']){
     published.exports[key]={types:'./ext/descriptor.d.ts',default:'./ext/descriptor.js'};
    }
   }
   for(const field of ['dependencies','optionalDependencies'])for(const dependency of Object.keys(published[field]||{})) {
    // Only explicitly listed, version-matched dependencies may come from
    // outside this tag (e.g. previously released Tiptap extensions).
    if (Object.hasOwn(externalPins,dependency)) {
     const pin=externalPins[dependency];
     assert.ok(!assets[dependency]);
     if(name==='vtiptap-pm' && dependency.startsWith('prosemirror-')){
      assert.match(pin,/^\d+\.\d+\.\d+$/);
      assert.equal(published[field][dependency],pin);
      continue;
     }
     let version=original.version;
     if(published[field][dependency]==='workspace:*' || /^v[a-z0-9-]+$/.test(dependency)){
      // An existing VPM peer can have a different version than the wrapper.
      // Validate against the dependency in this exact commit before pinning it.
      assert.match(dependency,/^v(?:[a-z0-9-]+|lodash\.camelcase)$/);
      const peer=JSON.parse(execFileSync('git',['show',commit+':packages/'+dependency+'/package.json'],{cwd:root,encoding:'utf8'}));
      assert.equal(peer.name,dependency);
      if(published[field][dependency]!=='workspace:*')assert.equal(published[field][dependency],peer.version,dependency+': expected exact VPM dependency version');
      version=peer.version;
     }else assert.equal(published[field][dependency],version);
     assert.ok(pin===version && dependency.startsWith('@tiptap/') ||
       pin.startsWith('https://github.com/VentiMath/vpm/releases/download/') && pin.endsWith('/'+dependency+'-'+version+'.tgz'));
     published[field][dependency]=pin;
     continue;
    }
    assert.ok(assets[dependency],name+': dependency is missing from this release: '+dependency);
    published[field][dependency]=base+'/'+assets[dependency];
   }
   fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify(published,null,2)+'\n');
   execFileSync('bun',['pm','pack','--ignore-scripts','--destination',out,'--quiet'],{cwd:dir,stdio:['ignore','pipe','pipe']});
   const archive=path.join(out,assets[name]);
   const unpack=path.join(temp,'unpack-'+name);fs.mkdirSync(unpack);
   const entries=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).trim().split('\n');
   for(const entry of entries){assert.match(entry,/^package\//);assert.ok(!entry.split('/').includes('..'));assert.doesNotMatch(entry,/^package\/(?:test|bench|node_modules)\//);}
   execFileSync('tar',['-xzf',archive,'-C',unpack]);
   const sourceFiles={};
   for(const entry of entries.filter(p=>!p.endsWith('/'))) {
    const packed=path.join(unpack,entry),relative=entry.slice(8);
    assert.ok(fs.lstatSync(packed).isFile(),'Only regular package files may ship');
    if(relative==='package.json')assert.deepEqual(JSON.parse(fs.readFileSync(packed)),published);
    else {const bytes=fs.readFileSync(packed);assert.deepEqual(bytes,fs.readFileSync(path.join(dir,relative)),name+'/'+relative);sourceFiles[relative]=hash(bytes);}
   }
   for(const required of ['package.json','LICENSE','PROVENANCE.json','README.md',...(name==='vresvg'?['scan.wasm','src/scan.c','raster-wasm.cjs']:[]),...(name==='vlx'?['raster.cjs','raster-paths.cjs','raster-png.cjs','ACCESSIBILITY.md','font/NOTICE','font/LICENSE','equations.cjs','dom.cjs','dom.mjs','dom.d.ts','react.cjs','react.mjs','react.d.ts','react-renderer.cjs','react-renderer.mjs','styles.cjs','styles.css']:[])])assert.ok(entries.includes('package/'+required),name+': '+required);
   manifest.packages.push({name,version:published.version,asset:assets[name],url:base+'/'+assets[name],sha256:hash(fs.readFileSync(archive)),packageJsonSHA256:hash(fs.readFileSync(path.join(unpack,'package/package.json'))),dependencies:published.dependencies||{},...(published.optionalDependencies && {optionalDependencies:published.optionalDependencies}),sourceFiles});
  }
  const top=manifest.packages.find(p=>p.name===packageName);
  assert.ok(tag===tagPrefix+'-'+top.version||tag.startsWith(tagPrefix+'-'+top.version+'-'),'Tag must match the package version');
  fs.writeFileSync(path.join(out,'consumer-package.json'),JSON.stringify({dependencies:{[installName]:top.url}},null,2)+'\n');
  fs.writeFileSync(path.join(out,'release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const checksums=[...manifest.packages.map(p=>[p.asset,p.sha256]),...['release-manifest.json','consumer-package.json'].map(file=>[file,hash(fs.readFileSync(path.join(out,file)))])];
  fs.writeFileSync(path.join(out,'SHA256SUMS'),checksums.map(([file,digest])=>digest+'  '+file).join('\n')+'\n');
  console.log(JSON.stringify({sourceCommit:commit,tag,packages:manifest.packages.map(({name,version,url})=>({name,version,url}))},null,2));
  return manifest;
 } finally {fs.rmSync(temp,{recursive:true,force:true});}
}
module.exports={build};
if(require.main===module){const args=process.argv.slice(2);const take=name=>args[args.indexOf(name)+1];assert.ok(args.includes('--ref')&&args.includes('--tag')&&args.includes('--out'),'Usage: node scripts/pack-vlx-release.cjs --ref COMMIT --tag vlx-VERSION --out EMPTY_DIRECTORY');build({ref:take('--ref'),tag:take('--tag'),out:take('--out')});}
