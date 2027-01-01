'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{createRequire}=require('node:module');
module.exports=async function callers(upstream=false){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-xml-parser-'));
 const target=upstream?require('./node_modules/fast-xml-parser'):require('../../packages/vfast-xml-parser');
 assert.equal(require('./node_modules/fast-xml-parser/package.json').version,'5.11.2');
 const calls={construct:0,parse:0,build:0};
 class XMLParser extends target.XMLParser {constructor(...args){super(...args);calls.construct++;}parse(...args){calls.parse++;return super.parse(...args);}}
 class XMLBuilder extends target.XMLBuilder {build(...args){calls.build++;return super.build(...args);}}
 const storagePackage=require.resolve('../retry-request-conformance/node_modules/@google-cloud/storage/package.json'),fixture=createRequire(storagePackage),xmlEntry=fixture.resolve('fast-xml-parser');
 assert.equal(require(storagePackage).version,'8.4.0');const original=require(xmlEntry),prefix=path.dirname(storagePackage)+path.sep,saved=new Map(Object.entries(require.cache).filter(([file])=>file.startsWith(prefix)));
 try{
  for(const [file]of saved)delete require.cache[file];require.cache[xmlEntry].exports={...target,XMLParser,XMLBuilder};
  const {TransferManager}=fixture('@google-cloud/storage');await require("./multipart.cjs")(TransferManager,directory);
  assert.deepEqual(calls,{construct:3,parse:3,build:3});
  console.log(`${upstream?'Upstream':'VPM'} XML parser Storage callers: 3 uploads, string/Buffer/sliced Buffer responses, 12 requests, MD5 and escaped completion bodies; ${JSON.stringify(calls)}.`);
 }finally{require.cache[xmlEntry].exports=original;for(const file of Object.keys(require.cache))if(file.startsWith(prefix))delete require.cache[file];for(const [file,module]of saved)require.cache[file]=module;fs.rmSync(directory,{recursive:true,force:true});}
};
if(require.main===module)module.exports(process.argv.includes('--upstream')).catch(error=>{console.error(error);process.exitCode=1;});
