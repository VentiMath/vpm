'use strict';

const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const path = require('node:path');
const caller = createRequire(path.join(__dirname,'node_modules/@google-cloud/storage/package.json'));
const id = caller.resolve('@google-cloud/paginator');
const stock = caller('@google-cloud/paginator');
if (!process.argv.includes('--upstream')) require.cache[id].exports = require('../../packages/vpaginator');
const {Storage} = require('@google-cloud/storage');
const bucket = new Storage({projectId:'fixture'}).bucket('example');

async function list(fail) {
  const query = Object.freeze({prefix:'uploads/demo/'});
  const tokens = [];
  bucket.request = ({uri, qs}, callback) => {
    assert.equal(uri,'/o');
    assert.equal(qs.prefix,query.prefix);
    tokens.push(qs.pageToken);
    if (tokens.length === 1) return callback(null,{items:[{name:qs.prefix+'one'}], nextPageToken:'empty'});
    if (tokens.length === 2) return callback(null,{nextPageToken:'last'});
    assert.equal(tokens.length,3);
    if (fail) return callback(new Error('listing failed'));
    callback(null,{items:[{name:qs.prefix+'two'}]});
  };
  const pending = bucket.getFiles(query);
  if (fail) await assert.rejects(pending,/listing failed/);
  else {
    const [files] = await pending;
    assert.deepEqual(files.map(file => file.name),['uploads/demo/one','uploads/demo/two']);
  }
  assert.deepEqual(tokens,[undefined,'empty','last']);
  assert.deepEqual(query,{prefix:'uploads/demo/'});
}

list(false).then(() => list(true)).then(() => console.log('Storage prefix listing, empty intermediate page and late failure passed'))
  .catch(error => {console.error(error);process.exitCode=1;})
  .finally(() => {require.cache[id].exports = stock;});
