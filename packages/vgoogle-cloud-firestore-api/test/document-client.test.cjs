'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const api = require('../application/index.cjs');
const {FirestoreClient} = api;
const gax = require('vgoogle-gax');

const parent = 'projects/test/databases/(default)/documents';
const name = parent + '/lessons/one';
function clientWith(open) {
  class Transport extends gax.GrpcClient {
    async createStub(service, options) {
      assert.equal(typeof service, 'function');
      assert.equal(options.servicePath, 'firestore.googleapis.com');
      return open();
    }
  }
  return new FirestoreClient({auth:{}}, {...gax,GrpcClient:Transport});
}

test('document service has one transport, shares concurrent calls and isolates headers', async () => {
  let opened = 0, closed = 0;
  const client = clientWith(() => {
    opened++;
    return {
      close() { closed++; },
      updateDocument(request, metadata, opts, done) {
        assert.equal(metadata.get('x-goog-request-params')[0], 'document.name='+encodeURIComponent(name));
        assert.equal(metadata.get('x-extra')[0], 'test');
        done(null,request.document);
      }
    };
  });
  const opts = Object.freeze({otherArgs:Object.freeze({headers:Object.freeze({'x-extra':'test'})})});
  const request = {document:{name}};
  const writes = [client.updateDocument(request,opts), client.updateDocument(request,opts)];
  assert.equal(client.initialize(),client.initialize());
  assert.deepEqual((await Promise.all(writes)).map(([doc])=>doc),[request.document,request.document]);
  await Promise.all([client.close(),client.close()]);
  assert.equal(opened,1);
  assert.equal(closed,1);
  assert.throws(()=>client.updateDocument(request), /closed/);
  await assert.rejects(client.initialize(), /closed/);
});

test('collection pages, streamed and iterated results route the same parent', async () => {
  const client = clientWith(()=>({
    close(){},
    listCollectionIds(req, metadata, opts, done) {
      assert.equal(metadata.get('x-goog-request-params')[0],'parent='+encodeURIComponent(parent));
      done(null,req.pageToken ? {collectionIds:['b']} : {collectionIds:['a'],nextPageToken:'next'});
    }
  }));
  const request = Object.freeze({parent});
  const all = ['a','b'];
  assert.deepEqual((await client.listCollectionIds(request))[0],all);
  assert.deepEqual(await Array.fromAsync(client.listCollectionIdsAsync(request)),all);
  assert.deepEqual(await Array.fromAsync(client.listCollectionIdsStream(request)),all);
  await client.close();
});

test('failed initialization reports the failure and close remains safe', async () => {
  const client = clientWith(()=>{throw new Error('credentials unavailable');});
  await assert.rejects(client.getDocument({name}), /credentials unavailable/);
  await client.close();
  const unused = clientWith(()=>assert.fail('unused client opened a channel'));
  await unused.close();
});

test('REST reads preserve the wire value and reject bidi-only methods', async () => {
  const auth = {async fetch(url, opts) {
    assert.equal(opts.method,'GET');
    assert.equal(decodeURIComponent(new URL(url).pathname), '/v1/'+name);
    return Response.json({name,fields:{counter:{integerValue:'9007199254740993'}}});
  }};
  const client = new FirestoreClient({fallback:'rest',auth,servicePath:'firestore.invalid'});
  try {
    assert.throws(()=>client.listen(),/gRPC/);
    const [doc] = await client.getDocument({name});
    assert.equal(String(doc.fields.counter.integerValue),'9007199254740993');
  } finally { await client.close(); }
});

test('application surface exposes documents without the admin client', () => {
  assert.equal(api.FirestoreAdminClient, undefined);
  assert.equal(api.v1.FirestoreClient, FirestoreClient);
  const Document = api.protos.google.firestore.v1.Document;
  assert.equal(new Document({name}).name,name);
  assert.equal(api.protos.google.firestore.admin,undefined);
});
