'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');
const entry = process.env.VPM_BODY_PARSER_ENTRY || path.resolve(__dirname, '..');
const installed = require('node:module').createRequire(path.join(entry, 'package.json'));
const parser = require(entry);
const before = require('./upstream.cjs');
const iconv = installed('viconv-lite');
const { exchange, incoming, invoke } = require('./helpers.cjs');
const jsonHeader = { 'content-type': 'application/json' };
const formHeader = { 'content-type': 'application/x-www-form-urlencoded' };

test('upstream provenance and the complete nine-dependency VPM boundary', () => {
  for (const [file, hash] of Object.entries(installed('./PROVENANCE.json').source.sha256)) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'fixtures/body-parser-2.4.0', file))).digest('hex'), hash, file);
  }
  const dependencies = installed('./package.json').dependencies;
  assert.equal(Object.keys(dependencies).length, 9);
  for (const name of Object.keys(dependencies)) assert.match(name, /^v/);
  assert.throws(() => parser(), /individual middleware/);
});

test('normal JSON, raw, text and form requests match upstream middleware', async () => {
  const cases = [
    ['json', '{}', {}, jsonHeader], ['json', ' \t\r\n[1,2,3]', {}, jsonHeader],
    ['json', '{"name":"café 💩"}', {}, jsonHeader], ['json', '', {}, jsonHeader],
    ['json', 'null', { strict: false }, jsonHeader], ['json', '123', { strict: false }, jsonHeader],
    ['json', '{"a":2}', { reviver: (key, value) => key === 'a' ? value * 2 : value }, jsonHeader],
    ['json', 'not json', {}, { 'content-type': 'text/plain' }],
    ['raw', Buffer.from([0, 1, 255]), {}, { 'content-type': 'application/octet-stream; charset=unknown' }],
    ['text', 'hello 💩', {}, { 'content-type': 'text/plain' }],
    ['text', '', {}, { 'content-type': 'text/plain' }],
    ['urlencoded', 'a=1&a=2&person[name]=Ada', {}, formHeader],
    ['urlencoded', 'a=1&a=2&person[name]=Ada', { extended: true }, formHeader],
    ['urlencoded', 'a[2]=x&a[0]=y&bad=%E0%A4%A', { extended: true }, formHeader],
    ['urlencoded', '__proto__[polluted]=yes&toString=hello&safe=ok', { extended: true }, formHeader],
    ['urlencoded', 'utf8=%26%2310003%3B&a=%E9&b=%26%2310003%3B', { charsetSentinel: true, interpretNumericEntities: true }, formHeader],
  ];
  for (const [kind, body, options, headers] of cases) {
    const old = await exchange(before[kind](options), body, headers);
    const next = await exchange(parser[kind](options), body, headers);
    assert.deepEqual(next, old, kind + ': ' + body);
    assert.equal(next.status, 200);
  }
  assert.equal(Object.prototype.polluted, undefined);
});

test('JSON strictness, malformed syntax and per-request reviver failures', async () => {
  for (const body of ['null', 'true', '1', '"text"', '   ', '{broken']) {
    const result = await exchange(parser.json(), body, jsonHeader);
    assert.equal(result.status, 400); assert.equal(result.result.error.type, 'entity.parse.failed');
  }
  assert.deepEqual((await exchange(parser.json({ strict: false }), 'false', jsonHeader)).result.body, false);
  const req = incoming({ ...jsonHeader, 'content-length': '2' });
  const error = await invoke(parser.json(), req, req => req.end('42'));
  assert.ok(error instanceof SyntaxError); assert.equal(error.body, '42');
});

test('construction accepts what body-parser accepts and rejects only unusable configurations', async () => {
  const factories = [parser.json, parser.raw, parser.text, parser.urlencoded]
  for (const factory of factories) {
    for (const options of [false, 1, 'json', []]) assert.throws(() => factory(options), TypeError);
    // Unusable limits: upstream boots with these, then has no limit or a 1-byte one.
    for (const limit of [-1, NaN, '', '100kbjunk', '1e3', {}]) assert.throws(() => factory({ limit }));
    for (const limit of ['8pb', -1, NaN]) assert.throws(() => factory({ limit }), RangeError);
    for (const verify of [1, 'false', {}]) assert.throws(() => factory({ verify }), TypeError);
    // body-parser 2.4.0 starts with all of these, so applications must too.
    for (const limit of [Infinity, 1e20, 0.5, 0, '1kb', 2048]) assert.doesNotThrow(() => factory({ limit }));
    for (const type of ['', [], '*', '*/*', 42, null, ['json', 'text/@'], () => true]) assert.doesNotThrow(() => factory({ type }));
    for (const inflate of [1, 0, null, 'false']) assert.doesNotThrow(() => factory({ inflate }));
    for (const verify of [null, 0, '', false]) assert.doesNotThrow(() => factory({ verify }));
  }
  assert.doesNotThrow(() => parser.raw({ defaultCharset: 1 }));
  for (const parameterLimit of [0, -1, NaN, null]) assert.throws(() => parser.urlencoded({ parameterLimit }), TypeError);
  for (const parameterLimit of ['1000', 10.1, true, Infinity]) assert.doesNotThrow(() => parser.urlencoded({ parameterLimit }));
  for (const depth of [-1, NaN]) assert.throws(() => parser.urlencoded({ extended: true, depth }), TypeError);
  assert.doesNotThrow(() => parser.urlencoded({ extended: false, depth: -1 }));
  for (const option of ['extended', 'charsetSentinel', 'interpretNumericEntities']) assert.doesNotThrow(() => parser.urlencoded({ [option]: 'false' }));
  assert.doesNotThrow(() => parser.json({ strict: 'false', reviver: null }));
  assert.throws(() => parser.json({ defaultCharset: 'latin1' }), TypeError);
  assert.throws(() => parser.text({ defaultCharset: 'not-a-charset' }), TypeError);
  assert.throws(() => parser.urlencoded({ defaultCharset: 'utf-16' }), TypeError);

  // The coerced options behave as upstream's do on requests.
  const form = 'a=1&b=2&c=3';
  assert.equal((await exchange(parser.urlencoded({ parameterLimit: '2' }), form, formHeader)).status, 413);
  assert.equal((await exchange(parser.urlencoded({ parameterLimit: 2.9 }), form, formHeader)).status, 413);
  assert.equal((await exchange(parser.json({ strict: 'false' }), '42', jsonHeader)).status, 400);
  assert.deepEqual((await exchange(parser.json({ reviver: null }), '{"a":1}', jsonHeader)).result.body, { a: 1 });
  assert.equal((await exchange(parser.json({ limit: Infinity }), '{"a":1}', jsonHeader)).status, 200);
  assert.equal((await exchange(parser.json({ limit: 0.5 }), '{}', jsonHeader)).status, 413);
  assert.equal((await exchange(parser.json({ type: '' }), '{}', jsonHeader)).status, 200);
  const gzip = { ...jsonHeader, 'content-encoding': 'gzip' };
  assert.equal((await exchange(parser.json({ inflate: 0 }), zlib.gzipSync('{}'), gzip)).status, 200);
  const nested = 'a[b][c][d][e][f][g]=x';
  assert.equal((await exchange(parser.urlencoded({ extended: 1, depth: '3' }), nested, formHeader)).status, 400);
  assert.deepEqual((await exchange(parser.urlencoded({ extended: true, depth: 1.5 }), 'a[b][c]=x', formHeader)).result.body, { a: { b: { c: 'x' } } });
});

test('options and type lists are snapshotted, with each getter read once', async () => {
  const reads = {};
  const values = { limit: '8b', inflate: true, verify: false, defaultCharset: 'UTF-8', type: ['json'], strict: true, reviver: undefined };
  const options = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value]));
  for (const name of Object.keys(values)) Object.defineProperty(options, name, { get() { reads[name] = (reads[name] || 0) + 1; return values[name]; } });
  const middleware = parser.json(options);
  for (const count of Object.values(reads)) assert.equal(count, 1);
  values.type[0] = 'text/plain'; values.limit = 0; values.strict = false;
  assert.equal((await exchange(middleware, '{"a":1}', jsonHeader)).status, 200);
  assert.equal((await exchange(middleware, '{"a":123}', jsonHeader)).status, 413);
  assert.doesNotThrow(() => parser.json(Object.freeze({ type: Object.freeze(['json', '+json']) })));
});

test('empty and partially invalid type lists remain isolated from caller mutation', async () => {
  for (const [kind, body, media] of [
    ['json', '{}', 'application/json'], ['raw', 'hello', 'application/octet-stream'],
    ['text', 'hello', 'text/plain'], ['urlencoded', 'a=1', 'application/x-www-form-urlencoded'],
  ]) {
    for (const initial of [[], ['unknown-extension'], [media, 'text/@'], ['text/@', media], [42, media]]) {
      const type = initial.slice();
      const middleware = parser[kind]({ type });
      assert.deepEqual(type, initial, 'construction must not normalize the caller array');
      const expected = await exchange(before[kind]({ type: initial.slice() }), body, { 'content-type': media });
      type.splice(0, type.length, expected.result.body === null ? media : 'unknown-extension');
      assert.deepEqual(await exchange(middleware, body, { 'content-type': media }), expected, kind + ': ' + JSON.stringify(initial));
    }
  }
});

test('form parameter and nesting limits, including values above the 32-bit range', async () => {
  for (const parameterLimit of [2 ** 31, 2 ** 32, Number.MAX_SAFE_INTEGER, Infinity]) {
    const result = await exchange(parser.urlencoded({ extended: true, parameterLimit }), 'a=1&b=2', formHeader);
    assert.equal(result.status, 200); assert.deepEqual(result.result.body, { a: '1', b: '2' });
  }
  assert.equal((await exchange(parser.urlencoded({ parameterLimit: 2 }), 'a=1&b=2', formHeader)).status, 200);
  const extra = await exchange(parser.urlencoded({ parameterLimit: 2 }), 'a=1&b=2&c=3', formHeader);
  assert.equal(extra.status, 413); assert.equal(extra.result.error.type, 'parameters.too.many');
  const nested = await exchange(parser.urlencoded({ extended: true, depth: 1 }), 'a[b][c]=x', formHeader);
  assert.equal(nested.status, 400); assert.equal(nested.result.error.type, 'querystring.parse.rangeError');
});

test('byte limits apply to decoded streams for identity, gzip, deflate and Brotli', async () => {
  for (const [encoding, encode] of [['identity', Buffer.from], ['gzip', zlib.gzipSync], ['deflate', zlib.deflateSync], ['br', zlib.brotliCompressSync]]) {
    const headers = { ...jsonHeader, 'content-encoding': encoding };
    assert.equal((await exchange(parser.json({ limit: 7 }), encode('{"a":1}'), headers)).status, 200);
    const extra = await exchange(parser.json({ limit: 7 }), encode('{"a":10}'), headers);
    assert.equal(extra.status, 413); assert.equal(extra.result.error.type, 'entity.too.large');
    const rejected = await exchange(parser.json({ inflate: false }), encode('{"a":1}'), headers);
    assert.equal(rejected.status, encoding === 'identity' ? 200 : 415);
  }
});

test('Zstandard is supported exactly when the runtime provides it', async () => {
  const available = typeof zlib.zstdCompressSync === 'function' && typeof zlib.createZstdDecompress === 'function';
  const body = available ? zlib.zstdCompressSync(Buffer.from('{}')) : Buffer.from('unsupported');
  const result = await exchange(parser.json(), body, { ...jsonHeader, 'content-encoding': 'zstd' });
  assert.equal(result.status, available ? 200 : 415);
});

test('truncated/corrupt compression and unsupported encodings settle once', async () => {
  const valid = zlib.gzipSync('{"message":"hello"}');
  for (const body of [Buffer.from('not gzip'), valid.subarray(0, valid.length - 5)]) {
    const result = await exchange(parser.json(), body, { ...jsonHeader, 'content-encoding': 'gzip' });
    assert.equal(result.status, 400);
  }
  const unsupported = await exchange(parser.json(), 'abc', { ...jsonHeader, 'content-encoding': 'gzip, br' });
  assert.equal(unsupported.status, 415); assert.equal(unsupported.result.error.type, 'encoding.unsupported');
});

test('charset decoding, BOMs, Unicode JSON and pre-pipe charset rejection', async () => {
  for (const charset of ['utf-8', 'utf-16le', 'utf-16be']) {
    const body = iconv.encode('{"word":"日本"}', charset, { addBOM: true });
    assert.deepEqual((await exchange(parser.json(), body, { 'content-type': 'application/json; charset=' + charset })).result.body, { word: '日本' });
  }
  const text = await exchange(parser.text(), Buffer.from('636166e9', 'hex'), { 'content-type': 'text/plain; charset=iso-8859-1' });
  assert.equal(text.result.body, 'café');
  for (const verify of [false, () => {}]) {
    const req = incoming({ 'content-type': 'text/plain; charset=unknown', 'content-encoding': 'gzip', 'content-length': '3' });
    req.pipe = () => assert.fail('unsupported charset piped input');
    const error = await invoke(parser.text({ verify }), req);
    assert.equal(error.status, 415); assert.equal(error.type, 'charset.unsupported');
  }
});

test('verify receives inflated original bytes before decoding, including raw null charset', async () => {
  for (const kind of ['json', 'raw', 'text', 'urlencoded']) {
    const body = kind === 'json' ? '{"a":1}' : 'a=1';
    const middleware = parser[kind]({ type: '*/*', verify(req, res, buffer, encoding) {
      assert.ok(Buffer.isBuffer(buffer)); assert.equal(buffer.toString(), body);
      assert.equal(encoding, kind === 'raw' ? null : 'utf-8');
    } });
    assert.equal((await exchange(middleware, zlib.gzipSync(body), { ...jsonHeader, 'content-encoding': 'gzip' })).status, 200);
  }
});

test('frozen errors, custom statuses and primitive throws do not break error delivery', async () => {
  const custom = Object.freeze(Object.assign(new Error('custom'), { status: 422, code: 'E_CUSTOM', type: 'custom.failure', detail: 'kept' }));
  for (const thrown of [null, undefined, 'denied', custom, Object.freeze(new SyntaxError('frozen'))]) {
    for (const hook of ['verify', 'reviver']) {
      const req = incoming({ ...jsonHeader, 'content-length': '7' });
      const error = await invoke(parser.json({ [hook]: () => { throw thrown; } }), req, req => req.end('{"a":1}'));
      assert.equal(error.cause, thrown);
      assert.equal(error.status, thrown === custom ? 422 : hook === 'verify' ? 403 : 400);
      assert.equal(error.type, thrown === custom ? 'custom.failure' : hook === 'verify' ? 'entity.verify.failed' : 'entity.parse.failed');
      if (thrown === custom) { assert.equal(error.detail, 'kept'); assert.equal(error.code, 'E_CUSTOM'); }
    }
  }
  assert.deepEqual(Object.keys(custom), ['status', 'code', 'type', 'detail']);
});

test('callback error stacks are resolved once and readable after freezing the wrapper', async () => {
  let reads = 0;
  const original = new SyntaxError('original callback');
  Object.defineProperty(original, 'stack', { get() { reads++; return 'SyntaxError: original callback\n    at original-site'; } });
  Object.freeze(original);
  const req = incoming({ ...jsonHeader, 'content-length': '7' });
  const error = await invoke(parser.json({ reviver() { throw original; } }), req, req => req.end('{"a":1}'));
  assert.ok(reads <= 1, 'delivering an HTTP error must not repeatedly format the original stack');
  assert.ok(error instanceof SyntaxError);
  assert.ok(require('node:util').types.isNativeError(error));
  assert.equal(error.cause, original); assert.equal(error.status, 400);
  assert.equal(error.type, 'entity.parse.failed'); assert.equal(error.body, '{"a":1}');
  Object.freeze(error);
  assert.equal(error.stack, original.stack);
  assert.equal(error.stack, 'SyntaxError: original callback\n    at original-site');
  assert.equal(reads, 2, 'one wrapper read and one explicit original read');
});

test('error stack overrides do not reevaluate the original stack', () => {
  const { bodyError } = installed('./lib/utils');
  let reads = 0;
  const original = new Error('original');
  Object.defineProperty(original, 'stack', { get() { reads++; return 'original trace'; } });
  const error = bodyError(403, original);
  const initialReads = reads;
  assert.ok(initialReads <= 1);
  error.stack = 'caller trace';
  assert.equal(error.stack, 'caller trace'); assert.equal(reads, initialReads);
  assert.equal(error.cause, original);
  Object.freeze(error);
  assert.throws(() => { error.stack = 'another trace'; }, TypeError);
});

test('non-string original stacks retain a captured wrapper trace', () => {
  const { bodyError } = installed('./lib/utils');
  for (const stack of [undefined, null, 42, {}]) {
    const original = Object.freeze(Object.assign(new Error('fallback message'), { stack }));
    const error = bodyError(400, original);
    assert.match(error.stack, /fallback message/);
    assert.match(error.stack, /bodyError/);
    assert.equal(original.stack, stack); assert.equal(error.cause, original);
  }
  for (const thrown of [null, undefined, 'primitive message']) {
    const error = bodyError(400, thrown);
    assert.equal(typeof error.stack, 'string'); assert.equal(error.cause, thrown);
  }
  const limit = Error.stackTraceLimit;
  try {
    Error.stackTraceLimit = undefined;
    const original = new Error('disabled capture');
    original.stack = undefined;
    const error = bodyError(400, original);
    assert.doesNotThrow(() => error.stack);
    assert.equal(error.cause, original);
  } finally { Error.stackTraceLimit = limit; }
});

test('compressed request abort, error and premature close settle and detach listeners', async () => {
  for (const event of ['aborted', 'error', 'close']) {
    const req = incoming({ ...jsonHeader, 'content-encoding': 'gzip', 'transfer-encoding': 'chunked' });
    let decoded;
    const pipe = req.pipe;
    req.pipe = function (destination) { decoded = destination; return pipe.call(this, destination); };
    const sourceError = new Error('source failed');
    const error = await invoke(parser.json(), req, req => {
      req.write(zlib.gzipSync('{"a":1}').subarray(0, 6));
      if (event !== 'error') req.aborted = true;
      req.emit(event, event === 'error' ? sourceError : undefined);
      if (event === 'error') req.end();
    });
    assert.equal(error.status, 400);
    if (event !== 'error') assert.equal(error.type, 'request.aborted');
    assert.equal(decoded.destroyed, true);
    for (const name of ['aborted', 'error', 'close']) assert.equal(req.listenerCount(name), 0, name);
  }
});

test('real compressed HTTP client disconnect settles the middleware', async () => {
  let resolveResult;
  const completed = new Promise(resolve => { resolveResult = resolve; });
  let resolveOpened;
  const opened = new Promise(resolve => { resolveOpened = resolve; });
  const middleware = parser.json();
  const server = http.createServer((req, res) => {
    middleware(req, res, error => { resolveResult(error); if (!res.destroyed) res.end(); });
    resolveOpened();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let timer;
  try {
    const client = http.request({ host: '127.0.0.1', port: server.address().port, method: 'POST', headers: { ...jsonHeader, 'content-encoding': 'gzip', 'content-length': 1000 } });
    client.on('error', () => {});
    client.write(zlib.gzipSync('{"a":1}').subarray(0, 6));
    await opened; client.destroy();
    const error = await Promise.race([completed, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('aborted HTTP request did not settle')), 1000); })]);
    assert.equal(error.type, 'request.aborted'); assert.equal(error.status, 400);
  } finally { clearTimeout(timer); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('pipe failures roll back decoder and request subscriptions', async () => {
  const req = incoming({ ...jsonHeader, 'content-encoding': 'gzip', 'content-length': '2' });
  let decoder;
  req.pipe = destination => { decoder = destination; throw new Error('pipe failed'); };
  const error = await invoke(parser.json(), req, req => req.end('{}'));
  assert.equal(error.status, 400); assert.equal(error.message, 'pipe failed');
  assert.equal(decoder.destroyed, true);
  for (const name of ['aborted', 'error', 'close']) assert.equal(req.listenerCount(name), 0);
});

test('unmatched/no-body/already-consumed requests skip and preserve existing bodies', async () => {
  for (const headers of [{}, { 'content-length': '3', 'content-type': 'text/plain' }]) {
    const req = incoming(headers); req.body = { existing: true };
    const error = await invoke(parser.json(), req);
    assert.equal(error, undefined); assert.deepEqual(req.body, { existing: true });
  }
  const req = incoming(jsonHeader); req.complete = true; req.body = { done: true }; req.socket.readable = false;
  await invoke(parser.json(), req);
  assert.deepEqual(req.body, { done: true });
});

test('custom type callback errors use next once; exceptions from next propagate', async () => {
  const req = incoming({ ...jsonHeader, 'content-length': '2' });
  const thrown = new Error('type failed');
  const error = await invoke(parser.json({ type() { throw thrown; } }), req);
  assert.equal(error.cause, thrown);
  const skipped = incoming({}); let calls = 0;
  assert.throws(() => parser.json()(skipped, {}, () => { calls++; throw thrown; }), value => value === thrown);
  assert.equal(calls, 1); skipped.destroy();
});

test('default, named and parser subpath exports resolve to identical factories', async () => {
  const esm = await import(require('node:url').pathToFileURL(path.join(entry, 'index.js')).href); assert.equal(esm.default, parser);
  for (const name of ['json', 'raw', 'text', 'urlencoded']) {
    assert.equal(esm[name], parser[name]);
    assert.equal(installed('vbody-parser/' + name), parser[name]);
    assert.equal((await import(require('node:url').pathToFileURL(installed.resolve('vbody-parser/' + name)).href)).default, parser[name]);
  }
});

test('verification captures the original bytes for each Functions request before parsing', async () => {
  const save = (req, _res, bytes) => { req.rawBody = bytes; };
  const handlers = [
    [parser.json({ verify: save, type: () => true }), '{"x":1}', { x: 1 }],
    [parser.urlencoded({ verify: save, extended: true }), 'x[y]=1', { x: { y: '1' } }],
    [parser.text({ verify: save }), 'héllo', 'héllo'],
    [parser.raw({ verify: save, type: '*/*' }), 'raw', Buffer.from('raw')],
  ];
  for (const [index, [handle, input, parsed]] of handlers.entries()) {
    const type = ['application/json', 'application/x-www-form-urlencoded', 'text/plain', 'application/other'][index];
    for (const compressed of [false, true]) {
      const bytes = Buffer.from(input);
      const wire = compressed ? zlib.gzipSync(bytes) : bytes;
      const req = incoming({ 'content-type': type, 'content-encoding': compressed ? 'gzip' : 'identity',
        'content-length': String(wire.length) });
      const error = await invoke(handle, req, source => {
        const view = Buffer.alloc(3);
        for (let offset = 0; offset < wire.length; offset += 3) {
          const used = wire.copy(view, 0, offset, offset + 3);
          // Only reuse after a synchronous listener has consumed the bytes.
          source.write(compressed ? Buffer.from(view.subarray(0, used)) : view.subarray(0, used));
        }
        source.end();
      });
      assert.ifError(error);
      assert.deepEqual(req.body, parsed);
      assert.deepEqual(req.rawBody, bytes);
    }
  }
});

test('strict scalar rejection keeps values out of diagnostic text and skips the reviver', async () => {
  let calls = 0;
  const parserForRequest = parser.json({ reviver() { calls++; } });
  const req = incoming({ ...jsonHeader, 'content-length': '8' });
  const failure = await invoke(parserForRequest, req, req => req.end('"secret"'));
  assert.equal(calls, 0);
  assert.equal(failure.type, 'entity.parse.failed');
  assert.equal(failure.body, '"secret"');
  assert.doesNotMatch(failure.message, /secret/);
  assert.doesNotMatch(failure.stack, /secret/);
});

test('throwing metadata getters cannot prevent verification error delivery', async () => {
  const original = new Error('bad signature');
  const broken = () => { throw new Error('metadata access'); };
  Object.defineProperties(original, {
    extra: { enumerable: true, get: broken }, stack: { get: broken }, status: { get: broken },
  });
  const req = incoming({ ...jsonHeader, 'content-length': '2' });
  const error = await invoke(parser.json({ verify() { throw original; } }), req, req => req.end('{}'));
  assert.equal(error.status, 403);
  assert.equal(error.cause, original);
  assert.equal(error.type, 'entity.verify.failed');
  assert.match(error.stack, /bad signature/);
});

test('repeated form requests do not share field limits or parsed bodies', async () => {
  const handle = parser.urlencoded({ parameterLimit: 2, extended: true });
  const results = await Promise.all(['x=1&x=2', 'a=1&b=2&c=3', 'x[y]=4'].map(async text => {
    const req = incoming({ ...formHeader, 'content-length': String(text.length) });
    const error = await invoke(handle, req, req => req.end(text));
    return error ? [error.status, error.type] : req.body;
  }));
  assert.deepEqual(results, [{ x: ['1', '2'] }, [413, 'parameters.too.many'], { x: { y: '4' } }]);
});
