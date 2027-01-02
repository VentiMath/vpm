'use strict';
// Public names remain VPM names. Pack committed bytes and pin the entire closure.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const materialPeers={'vmui-material':'https://github.com/VentiMath/vpm/releases/download/vmui-material-9.5.0-r4/vmui-material-9.5.0.tgz'};
const tiptap=require('./tiptap-marks-conformance/release.cjs');
const starter=require('./tiptap-marks-conformance/starter-release.cjs');
const configs={
 'vstripe':{fixture:'stripe',names:['vstripe'],direct:['vstripe'],leaf:true,consumerCheck:true},
 'vfunctions-framework':require('./framework-conformance/release.cjs'),
 'vfirebase-functions':require('./firebase-functions-conformance/release.cjs'),
 'vgoogle-cloud-firestore':require('./google-firestore-sdk-conformance/client-release.cjs'),
 'vgoogle-gax':require('./google-firestore-sdk-conformance/release.cjs'),
 'vgrpc-js':require('./google-codecs-conformance/client-release.cjs'),
 'vgrpc-proto-loader':require('./google-codecs-conformance/release.cjs'),
 'vprotobufjs':require('./google-wire-conformance/release.cjs'),
 'vduplexify':require('./storage-helpers-conformance/release.cjs'),
 'vfast-xml-parser':require('./xml-parser-conformance/release.cjs'),
 'vread-package-up':require('./functions-helpers-conformance/release.cjs'),
 'vgaxios':require('./google-http-conformance/release.cjs'),
 'vjsonwebtoken':require('./jwt-conformance/release.cjs'),
 'vpostcss':require('./vite-files-conformance/release.cjs'),
 'vtailwindcss-vite':require('./tailwind-build-conformance/release.cjs'),
 'vtailwindcss-typography':{names:['vtailwindcss-typography'],direct:['vtailwindcss-typography'],fixture:'tailwindcss-typography',leaf:true,consumerCheck:true},
 'vcapacitor-app':{
  names:['vcapacitor-app','vcapacitor-core'],
  direct:['vcapacitor-app','vcapacitor-core'],
  fixture:'capacitor-core',consumerCheck:true
 },
 'vcrypto-js':{names:['vcrypto-js'],direct:['vcrypto-js'],fixture:'crypto-js',leaf:true,consumerCheck:true},
 'vmsw':{names:['vmsw','vmswjs-interceptors','vstatuses'],direct:['vmsw'],fixture:'msw',consumerCheck:true},
 'vmobile-detect':{names:['vmobile-detect'],direct:['vmobile-detect'],fixture:'mobile-detect',leaf:true,consumerCheck:true},
 'vkeycode':{names:['vkeycode'],direct:['vkeycode'],fixture:'keycode',leaf:true,consumerCheck:true},
 'vuuid':{names:['vuuid'],direct:['vuuid'],fixture:'uuid',leaf:true,consumerCheck:true},
 'vjwt-decode':{names:['vjwt-decode'],direct:['vjwt-decode'],fixture:'jwt-decode',leaf:true,consumerCheck:true},
 'vreact-swipeable':{names:['vreact-swipeable'],direct:['vreact-swipeable'],fixture:'swipeable',leaf:true,consumerCheck:true,host:{react:'19.3.1','react-dom':'19.3.1','@types/react':'19.3.0'}},
 'vky':{names:['vky'],direct:['vky'],fixture:'ky',leaf:true,consumerCheck:true},
 'vreact-apexcharts':{names:['vreact-apexcharts','vprop-types','vreact-fast-compare'],direct:['vreact-apexcharts'],fixture:'react-apexcharts',consumerCheck:true,host:{react:'19.3.1','react-dom':'19.3.1','@types/react':'19.3.0','@types/react-dom':'19.3.0',apexcharts:'4.5.0'}},
 'vscheduler':{names:['vscheduler'],direct:[],fixture:'scheduler',overrides:{scheduler:'vscheduler'},host:{react:'19.3.1','react-dom':'19.3.1'}},
 'vprismjs':{names:['vprismjs'],direct:['vprismjs'],fixture:'reader',leaf:true,contract:'reader'},
 'vlodash':{names:['vlodash'],direct:['vlodash'],fixture:'site-helpers',leaf:true},
 'vqs':{names:['vqs'],direct:['vqs'],fixture:'site-helpers',leaf:true},
 'vreact-popper':require('./react-popper-conformance/release.cjs').config,
 'vtiptap-extension-list':{names:['vtiptap-extension-list'],direct:[],fixture:'tiptap-marks',overrides:{'vtiptap-extension-list':'vtiptap-extension-list'}},
 'vtiptap-react':require('./tiptap-host-conformance/release.cjs').config,
 'vtiptap-starter-kit':{names:starter.names,direct:['vtiptap-starter-kit'],fixture:'tiptap-marks',contract:'starter-kit',host:starter.host,externalPins:starter.externalPins},
 'vtiptap-extensions':{names:tiptap.names,direct:tiptap.names,fixture:'tiptap-marks',contract:'editor',host:tiptap.host,packageName:tiptap.names[0]},
 'vastryxdesign-cli':{
  names:['vastryxdesign-cli','vcommander','vbabel-parser','vzod'],
  direct:['vastryxdesign-cli'],fixture:'astryx-cli',contract:'cli',
 },
 'vjsdom':{
  names:['vjsdom','vacemir-cssom','vcss-escape','vcssstyle','vcss-tree','vcsstools-css-tokenizer','vmdn-data',
    'vcsstools-css-syntax-patches-for-csstree','vasamuzakjp-css-color','vcsstools-css-parser-algorithms',
    'vcsstools-css-calc','vcsstools-color-helpers','vcss-color-keywords','vcsstools-css-color-parser',
    'vasamuzakjp-dom-selector','vasamuzakjp-nwsapi','vbidi-js','vparse5','ventities'],
  direct:['vjsdom'],fixture:'testing-library',contract:'window',
 },
 'vbabel-core':{names:["vbabel-core","vbabel-code-frame","vjs-tokens","vpicocolors","vbabel-helper-validator-identifier","vbabel-generator","vgen-mapping","vtrace-mapping","vresolve-uri","vsourcemap-codec","vbabel-helper-compilation-targets","vbrowserslist","vbaseline-browser-mapping","vcaniuse-lite","velectron-to-chromium","vnode-releases","vsemver","vbabel-helpers","vbabel-parser","vbabel-template","vbabel-types","vbabel-helper-string-parser","vbabel-traverse","vbabel-helper-globals"],direct:['vbabel-core'],fixture:'babel-language',contract:'release'},
 'vvitejs-plugin-react':{names:['vvitejs-plugin-react'],direct:['vvitejs-plugin-react'],fixture:'vite-react',contract:'react',leaf:true},
 'vwrap-ansi':{
  names:['vwrap-ansi','vslice-ansi','vstring-width','vstrip-ansi','vfast-wrap-ansi','vfast-string-width','vfast-string-truncated-width','vget-east-asian-width','vansi-styles'],
  direct:['vwrap-ansi','vslice-ansi','vstring-width','vstrip-ansi'],
  fixture:'terminal-layout',contract:'terminal-layout',
 },
 'vtesting-library-react':{names:['vtesting-library-react','vtesting-library-dom','vdom-accessibility-api','varia-query'],direct:['vtesting-library-react'],fixture:'testing-library',contract:'testing-library-react',react:true},
 'vcss-escape':{names:['vcss-escape'],direct:['vcss-escape'],fixture:'testing-library',contract:'escape',leaf:true},
 'vtesting-library-jest-dom':{names:['vtesting-library-jest-dom','vredent','vstrip-indent','vmin-indent','vindent-string'],direct:['vtesting-library-jest-dom'],fixture:'testing-library',contract:'jest'},
 'vlucide-react':{names:['vlucide-react'],direct:['vlucide-react'],fixture:'lucide-react',leaf:true,react:true},
 'vmui-icons-material':{names:['vmui-icons-material'],direct:['vmui-icons-material'],fixture:'mui-icons-material',leaf:true,peers:materialPeers},
 'vmui-lab':{names:['vmui-lab'],direct:['vmui-lab'],fixture:'mui-lab',leaf:true,peers:materialPeers},
 'vmui-x-date-pickers':{names:['vmui-x-date-pickers'],direct:['vmui-x-date-pickers'],fixture:'mui-x-date-pickers',leaf:true,peers:{...materialPeers,'vdate-fns':'https://github.com/VentiMath/vpm/releases/download/vdate-fns-4.4.0/vdate-fns-4.4.0.tgz'}},
 'vfirebase-app':{
  names:['vfirebase-app','vfirebase-component','vfirebase-logger','vfirebase-util','vidb'],
  direct:['vfirebase-app'],fixture:'firebase-client',consumerCheck:true,
  host:{
   'vfirebase-auth':'https://github.com/VentiMath/vpm/releases/download/vfirebase-auth-1.13.13/vfirebase-auth-1.13.13.tgz',
   'vfirebase-storage':'https://github.com/VentiMath/vpm/releases/download/vfirebase-storage-0.14.7/vfirebase-storage-0.14.7.tgz',
  }
 },
 'vfirebase-auth':{names:['vfirebase-auth'],direct:['vfirebase-auth'],fixture:'firebase-client',leaf:true},
 'vfirebase-storage':{names:['vfirebase-storage'],direct:['vfirebase-storage'],fixture:'firebase-client',leaf:true},
 'vperfect-scrollbar':{names:['vperfect-scrollbar'],direct:['vperfect-scrollbar'],fixture:'perfect-scrollbar',leaf:true},
 'vbun-types':{names:['vbun-types'],direct:['vbun-types'],fixture:'build-types',leaf:true,devOnly:true},
 'vtype-fest':{names:['vtype-fest'],direct:['vtype-fest'],fixture:'type-fest',leaf:true},
 vnotistack:{names:['vnotistack','vgoober','vclsx','vreact-transition-group'],direct:['vnotistack'],fixture:'notistack'},
 'vreact-i18next':{names:['vreact-i18next','vi18next'],direct:['vreact-i18next','vi18next'],fixture:'react-i18next'},
 'vreact-hook-form':{names:['vreact-hook-form','vhookform-resolvers','vzod'],direct:['vreact-hook-form','vhookform-resolvers','vzod'],fixture:'zod'},
 'vdate-fns':{names:['vdate-fns'],direct:['vdate-fns'],fixture:'date-fns'},
 'vmui-material':{names:['vmui-material','vmui-system','vmui-utils','vclsx','vmui-private-theming','vmui-styled-engine','vemotion-react','vemotion-cache','vemotion-sheet','vemotion-utils','vstylis','vemotion-serialize','vemotion-hash','vemotion-memoize','vemotion-unitless','vemotion-use-insertion-effect-with-fallbacks','vemotion-styled','vemotion-is-prop-valid','vfloating-ui-dom','vfloating-ui-core','vfloating-ui-utils','vreact-transition-group'],fixture:'mui-material'},
};
// Pin shared contexts at the application root as well as inside the closure.
configs['vmui-material'].direct=configs['vmui-material'].names;
function releaseConfig(family,tag) {
 if(family==='vbun-types' && tag==='vbun-types-1.5.0-r2')return {
  ...configs[family],names:['vbun-types','vundici-types'],fixture:'node24-types',
  peers:{'@types/node':'24.19.5'},overrides:{'undici-types':'vundici-types'},
 };
 // The first published window bundle predates per-window CSS escaping.
 if(family==='vjsdom' && tag==='vjsdom-31.3.0')return {...configs[family],names:configs[family].names.filter(name=>name!=='vcss-escape')};
 if(family==='vtiptap-react' && tag==='vtiptap-react-3.35.3-r2')return require('./tiptap-host-conformance/integrated-release.cjs').config;
 return family==='vtiptap-starter-kit' ? {...configs[family],...starter.forTag(tag)} : configs[family];
}
function build({family,ref,tag,out}) {
 const config=releaseConfig(family,tag);assert.ok(config,'Unknown app release family');
 const manifest=require('./pack-vlx-release.cjs').build({ref,tag,out,packageName:config.packageName??family,tagPrefix:family,names:config.names,externalPins:config.externalPins});
 const consumer={dependencies:Object.fromEntries(config.direct.map(name=>[config.installAs?.[name] ?? name,manifest.packages.find(p=>p.name===name).url]))};
 Object.assign(consumer.dependencies,config.peers);
 if(config.overrides)consumer.overrides=Object.fromEntries(Object.entries(config.overrides).map(([peer,name])=>[peer,manifest.packages.find(p=>p.name===name).url]));
 if(config.existingOverrides)Object.assign(consumer.overrides,config.existingOverrides);
 if(config.devOnly){consumer.devDependencies=consumer.dependencies;delete consumer.dependencies;}
 fs.writeFileSync(path.join(out,'consumer-package.json'),JSON.stringify(consumer,null,2)+'\n');
 const files=[...manifest.packages.map(p=>p.asset),'consumer-package.json','release-manifest.json'];
 if(family==='vmui-material'){
  const aliases={},paths={};
  const read=file=>JSON.parse(execFileSync('git',['show',manifest.sourceCommit+':'+file],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'}));
  const types=value=>value&&typeof value==='object'&&(value.types||types(value.import)||types(value.default));
  for(const name of config.names){
   const provenance=read('packages/'+name+'/PROVENANCE.json');
   const original=provenance.upstream.name||provenance.upstream.package;
   assert.equal(typeof original,'string',name+': upstream import name required');
   assert.ok(!Object.hasOwn(aliases,original),'Duplicate upstream import '+original);
   aliases[original]=name;
   for(const [entry,target] of Object.entries(read('packages/'+name+'/package.json').exports||{})){
    const declaration=types(target);if(typeof declaration!=='string')continue;
    // TS needs the declaration first; Bun skips it and uses the executable fallback.
    const runtime=v=>typeof v==='string'?(/\.(?:mjs|cjs|js)$/.test(v)?v:undefined):v&&(runtime(v.import)||runtime(v.default));
    const resolved=runtime(target)||declaration;
    paths[original+(entry==='.'?'':entry.slice(1))]=[...new Set([declaration,resolved])].map(file=>'./node_modules/'+name+'/'+file.replace(/^\.\//,''));
   }
  }
  for(const [file,data] of [['vite-aliases.json',aliases],['tsconfig-paths.json',paths]]){
   fs.writeFileSync(path.join(out,file),JSON.stringify(data,null,2)+'\n');files.push(file);
  }
 }
 fs.writeFileSync(path.join(out,'SHA256SUMS'),files.map(name=>createHash('sha256').update(fs.readFileSync(path.join(out,name))).digest('hex')+'  '+name).join('\n')+'\n');
 return manifest;
}
module.exports={build,configs,releaseConfig};
if(require.main===module){const args=process.argv.slice(2),take=k=>args[args.indexOf(k)+1];for(const flag of ['--family','--ref','--tag','--out'])assert.ok(args.includes(flag),'Missing '+flag);build({family:take('--family'),ref:take('--ref'),tag:take('--tag'),out:take('--out')});}
