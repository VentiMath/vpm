'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'..'),cases=[];
for (const [name, method, field, header, available] of [
  ['extensions', 'types', 'accept', 'text/html;q=0.5, application/json', ['html', 'json']],
  ['explicit media', 'types', 'accept', 'text/html;q=0.5, application/json', ['text/html', 'application/json']],
  ['absent Accept', 'types', 'accept', undefined, ['html', 'json']],
  ['quoted profile', 'types', 'accept', 'application/json;profile="a,b", text/html;q=0.5', ['html', 'application/json;profile="a,b"']],
  ['encodings', 'encodings', 'accept-encoding', 'gzip;q=0.5, br', ['gzip', 'br', 'identity']],
  ['languages', 'languages', 'accept-language', 'en-US;q=0.8, fr', ['en', 'en-US', 'fr']],
  ['charsets', 'charsets', 'accept-charset', 'utf-8, iso-8859-1;q=0.5', ['utf-8', 'iso-8859-1']],
]) {
 const req={headers:{[field]:header}}, expected=require('../test/upstream.cjs')(req)[method](available,undefined);
 cases.push({name,make(file){const factory=require(file);return()=>factory(req)[method](available,undefined);},validate(value){assert.deepEqual(value,expected);}});
}
require('../../../scripts/bench-process.cjs').run({root,upstream:root+'/test/upstream.cjs',vpm:root,cases,files:["index.js", "package.json", "bench/compare.cjs", "test/upstream.cjs", "test/fixtures", "../vcontent-type/index.js", "../vnegotiator/index.js", "../vnegotiator/preferences.cjs", "../vmime-types/index.js"]}).catch(e=>{console.error(e);process.exitCode=1;});
