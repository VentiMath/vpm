'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {Readable} = require('node:stream');
const {pathToFileURL} = require('node:url');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const framework = createRequire(root.resolve('@google-cloud/functions-framework'));
const storage = createRequire(root.resolve('@google-cloud/storage'));

async function main() {
  const {parseOptions} = framework('./options.js');
  const {getUserFunction} = framework('./loader.js');
  const args = parseOptions(['node','functions-framework','--target=register',
    '--port','08080','--timeout=30','--signature-type=http','--ignored-routes=/health'],{});
  assert.equal(args.port, '08080');
  assert.equal(args.timeoutMilliseconds, 30000);
  assert.equal(args.target, 'register');
  assert.equal(args.signatureType, 'http');
  for (const type of ['module','commonjs']) {
    const folder = path.join(process.argv[2],type);
    fs.mkdirSync(path.join(folder,'lib'), {recursive:true});
    fs.writeFileSync(path.join(folder,'package.json'),JSON.stringify({type,main:'lib/index.js'}));
    fs.writeFileSync(path.join(folder,'lib/index.js'), type==='module'
      ? 'export function register() { return "module" }'
      : 'exports.register = () => "commonjs"');
    const handler = await getUserFunction(folder,args.target,args.signatureType);
    assert.equal(handler.userFunction(),type);
  }
  const {ApiError} = storage('./nodejs-common/util.js');
  const response = {body:Buffer.from('A &amp; B &#x1f600;')};
  assert.equal(new ApiError({code:403,response}).message,'A & B 😀');
  // Use the SDK's actual dynamic limiter import. Both the file stream and
  // every file handle are synthetic so this can never touch a real bucket.
  const {Storage} = root('@google-cloud/storage');
  const bucket = new Storage({projectId:'test'}).bucket('fixture');
  const done = new Set();
  let live = 0, peak = 0;
  bucket.getFilesStream = () => Readable.from(Array.from({length:25}, (_,id) => ({
    async delete() {
      peak = Math.max(peak, ++live);
      await new Promise(resolve => setImmediate(resolve));
      live--;
      done.add(id);
    },
  })));
  await bucket.deleteFiles();
  assert.equal(done.size,25);
  assert.equal(peak,10);
  assert.equal(live,0);

  // Storage can use the original parser plus a strnum override, or the
  // self-contained VPM graph. Resolve the converter from the installed reader.
  const xml = createRequire(storage.resolve('fast-xml-parser'));
  const integrated = require('./installed.cjs').owner(storage,'fast-xml-parser')('./package.json').name === 'vfast-xml-parser';
  const number = xml(integrated ? 'vstrnum' : 'strnum');
  assert.equal(number('0012'),12);
  assert.equal(number('9007199254740993'),'9007199254740993');
  const source = path.resolve(path.dirname(storage.resolve('fast-xml-parser')),integrated ? 'index.mjs' : '../src/fxp.js');
  const {XMLParser} = await import(pathToFileURL(source).href);
  const result = new XMLParser().parse('<Part><PartNumber>12</PartNumber><ETag>A&amp;B</ETag></Part>');
  assert.deepEqual(result,{Part:{PartNumber:12,ETag:'A&B'}});
}
main().catch(error => { console.error(error); process.exitCode=1; });
