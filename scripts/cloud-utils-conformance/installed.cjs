'use strict';
// Exercise the installed Storage package with no require-cache substitutions.
// Keep the transport local and check the request after project decoration.
const {createRequire} = require('node:module');
const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function storageCalls(root) {
  const entry = root.resolve('@google-cloud/storage');
  const sdk = createRequire(entry);
  for (const slug of ['projectify', 'promisify']) {
    assert.equal(sdk('@google-cloud/' + slug + '/package.json').name, 'v' + slug);
  }
  const {Storage} = root('@google-cloud/storage');
  const {util} = sdk('./nodejs-common/util.js');
  const project = 'storage-app';
  const req = {
    uri: 'https://example.invalid/projects/{{projectId}}',
    qs: {project: '{{projectId}}'},
    json: {config: {id: '{{projectId}}'}},
    multipart: [{body: 'p={{projectId}}'}],
  };
  util.decorateRequest(req, project);
  assert.deepEqual(
    [req.uri, req.qs.project, req.json.config.id, req.multipart[0].body],
    ['https://example.invalid/projects/' + project, project, project, 'p=' + project],
  );

  const storage = new Storage({projectId: project, retryOptions: {autoRetry: false}});
  const bucket = storage.bucket('fixtures');
  const files = ['writeups/p.1.png', 'writeups/p.2.png'];
  const seen = [];
  storage.request = (options, done) => {
    const page = options.qs.pageToken;
    seen.push(page);
    assert.equal(options.qs.prefix, 'writeups/');
    const body = {items: [{name: files[page ? 1 : 0]}]};
    if (!page) body.nextPageToken = 'continue';
    setImmediate(() => done(null, body, {statusCode: 200}));
  };
  const [all] = await bucket.getFiles({prefix: 'writeups/'});
  assert.deepEqual(
    all.map((file) => file.name),
    files,
  );
  assert.deepEqual(seen, [undefined, 'continue']);
  const file = bucket.file(files[0]);
  const denied = Object.assign(new Error('mock denial'), {code: 403});
  storage.request = (_, done) => setImmediate(() => done(denied));
  await assert.rejects(file.getMetadata(), (error) => error === denied);
  const failure = await new Promise((resolve) => file.getMetadata(resolve));
  assert.equal(failure, denied);
};

if (require.main === module)
  module.exports(createRequire(path.resolve(process.argv[2], 'package.json'))).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
