'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const {load, schema, names, entry, gaxEntry, firestoreSchema} = require('../../../scripts/camelcase-conformance/loader.cjs');
const root = path.resolve(__dirname, '..');
const fixture = '../../scripts/camelcase-conformance/';
const sources = ['index.js', 'unicode.js', 'package.json', 'PROVENANCE.json', 'bench/compare.cjs',
  '../../scripts/bench-library.cjs', fixture+'package-lock.json', fixture+'loader.cjs',
  fixture+'node_modules/lodash.camelcase/index.js', '../../scripts/protobuf-conformance/package-lock.json',
  ...[entry, path.join(path.dirname(entry),'util.js'), gaxEntry, firestoreSchema].map(f => path.relative(root, f))];

async function main() {
  const lib = await require('../../../scripts/bench-library.cjs').load({
    upstream: () => require('../../../scripts/camelcase-conformance/node_modules/lodash.camelcase'),
    vpm: () => require('..'),
  });
  const cases = [
    ['short PascalCase RPC', 'GetDocument', 'getDocument'],
    ['already camelCase', 'batchGetDocuments', 'batchGetDocuments'],
    ['digits and acronyms', 'get_v2_HTTP_response', 'getV2HttpResponse'],
    ['Latin accents', 'déjà vu Æther Straße', 'dejaVuAetherStrasse'],
    ['other scripts', 'ΣΊΓΜΑ 你好 世界', 'σίγμα你好世界'],
    ['joined emoji', 'hello 👩🏽‍💻 world 🇺🇸', 'hello👩🏽‍💻World🇺🇸'],
  ].map(([name, input, expected]) => ({
    name, make: fn => () => fn(input), validate: result => assert.equal(result, expected),
  }));
  cases.push({
    name:'13 mixed RPC names', make: fn => () => names.map(fn).join('|'),
    validate: value => assert.equal(value, 'getDocument|batchGetDocuments|runQuery|getIamPolicy|setIamPolicy|testIamPermissions|xmlHttpRequest|getUrlValue|http2Request|fooBar|getV2Url|abc|a')
  });
  const firestore = JSON.parse(fs.readFileSync(firestoreSchema,'utf8'));
  for (const [label, json, key, method, alias] of [
    ['13 methods', schema,'fixture.Catalog','GetIamPolicy','getIamPolicy'],
    ['Firestore', firestore,'google.firestore.v1.Firestore','BatchGetDocuments','batchGetDocuments']
  ]) {
    cases.push({
      name: 'gRPC loader / '+label,
      make(fn) {
        const {loader} = load(fn);
        return () => loader.fromJSON(json)[key];
      },
      validate: value => assert.equal(value[method].originalName,alias)
    });
  }
  await run({root, ...lib, cases, files:sources});
}
main().catch(error => { console.error(error); process.exitCode = 1; });
