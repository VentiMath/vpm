'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),os=require('node:os'),vm=require('node:vm'),{createRequire}=require('node:module');
const ownPath=process.env.VPM_PACKAGE_JSON_FROM_DIST_ENTRY||path.resolve(__dirname,'../../packages/vpackage-json-from-dist/index.cjs'),own=require(ownPath),up=require('package-json-from-dist');
let count=0;
const root=path.parse(process.cwd()).root;
for(const base of ['work','space # é','distinguish','node_modules-shadow'])for(const layout of ['node_modules/pkg','node_modules/@scope/pkg','node_modules/outer/node_modules/inner','node_modules/.pnpm/pkg@1/node_modules/pkg','node_modules/.bun/pkg@1/node_modules/@scope/pkg','node_modules/.store/hash/package',''])for(const tail of ['dist/esm','dist/commonjs','src','src/deep','lib/util'])for(const fallback of [undefined,'../package.json','../../package.json','./custom.json']){
 const from=path.join(root,base,layout,tail,'index.js');for(const entry of [from,pathToFileURL(from),pathToFileURL(from).href]){assert.equal(own.findPackageJson(entry,fallback),up.findPackageJson(entry,fallback),String(entry));count++;}
}
function windows(file){const m={exports:{}},local=createRequire(file);vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(file,'utf8')+'\n})',{filename:file})(id=>id==='node:path'?path.win32:local(id),m,m.exports);return m.exports;}
const a=windows(ownPath),b=windows(require.resolve('package-json-from-dist'));
for(const base of ['C:\\work','D:\\space # é','\\\\server\\share\\work'])for(const layout of ['node_modules\\pkg','node_modules\\@scope\\pkg','node_modules\\outer\\node_modules\\inner','node_modules\\.store\\hash\\package',''])for(const tail of ['dist\\esm','src','src\\deep']){const from=path.win32.join(base,layout,tail,'file.js');assert.equal(a.findPackageJson(from),b.findPackageJson(from));count++;}
// Intentional, pinned regressions rather than hiding them in broad comparisons.
const direct=path.join(root,'project','dist','file.js');assert.equal(own.findPackageJson(direct,'../../package.json'),path.join(root,'project','package.json'));assert.notEqual(up.findPackageJson(direct,'../../package.json'),own.findPackageJson(direct,'../../package.json'));
const malformed=path.join(root,'project','node_modules','.store','hash','dist','esm','file.js');assert.throws(()=>own.findPackageJson(malformed),{code:'ERR_INVALID_ARG_VALUE'});assert(up.findPackageJson(malformed).includes('.store'));
assert.equal(a.findPackageJson('C:/work/node_modules/pkg/deep/lib/file.js'),'C:\\work\\node_modules\\pkg\\package.json');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-json-diff-'));
try{for(const json of ['{}','[]','null','12','{"name":"fixture","version":"1.0.0","__proto__":{"x":1}}']){fs.writeFileSync(dir+'/package.json',json);assert.deepEqual(own.loadPackageJson(dir+'/src/file.js'),up.loadPackageJson(dir+'/src/file.js'));count++;}}finally{fs.rmSync(dir,{recursive:true,force:true})}
console.log(count+' upstream path/JSON comparisons pass, with direct-dist, normalized Windows paths and malformed-store fixes recorded.');
