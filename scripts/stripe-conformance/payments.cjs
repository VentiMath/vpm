'use strict';
// Optional acceptance check for an isolated, compiled Functions application.
// Only loopback HTTP is real. No credentials, payment service or database needed.
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

const root = path.resolve(process.argv[2]);
const entry = path.join(root, 'lib/payments.js');
const load = createRequire(entry);
const framework = path.dirname(load.resolve('@google-cloud/functions-framework/package.json'));
assert.equal(load(path.join(framework, 'package.json')).name, 'vfunctions-framework');
assert.equal(load('vstripe/package.json').version, '23.1.0');
assert.equal(fs.readFileSync(entry, 'utf8').match(/require\(['"]vstripe['"]\)/g)?.length, 2);
const { getServer } = load(path.join(framework, 'lib/server.js'));
const secret = 'whsec_fixture';
const store = new Map([
  ['system_config/stripe', {secretKey: 'sk_test_fixture', webhookSecret: secret}],
  ['system_config/payment_clubs', {memberClubIds: ['test']}],
]);
const writes = [];
function collection(name) {
  return {doc(id) {
    const key = name + '/' + id;
    return {
      key,
      collection: child => collection(key + '/' + child),
      get: async () => ({exists: store.has(key), data: () => store.get(key)}),
    };
  }};
}
const db = {
  collection,
  runTransaction: async work => work({
    get: ref => ref.get(),
    set(ref, data) { writes.push(ref.key); store.set(ref.key, data); },
  }),
};
for (const [name, exports] of Object.entries({
  utils: {db, corsHeaders: {}, resolveUserId: async () => '123', verifyAuth: async () => 'demo'},
  clubMembership: {canonicalClubRole: async () => 'member'},
  paymentAdmin: {},
})) {
  const file = load.resolve('./' + name);
  load.cache[file] = {id: file, filename: file, loaded: true, exports};
}

const loopback = globalThis.fetch;
const sent = [];
const session = {...require('./fixtures.cjs').session, amount_total: 5000,
  metadata: {userId: 'demo', paymentOptionId: 'single_session', paymentOptionName: 'Single Session'}};
globalThis.fetch = async (url, init) => {
  assert.equal(String(url), 'https://api.stripe.com/v1/checkout/sessions');
  sent.push(init);
  return Response.json(session);
};

async function serve(handler, check) {
  const server = getServer(handler, {signatureType: 'http', timeoutMilliseconds: 5000});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await check((route, body, headers) => loopback(base + route, {
      method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: {'content-type': 'application/json; charset=utf-8', ...headers},
    }));
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

async function checkPayments() {
  const {payments, stripeWebhook} = load(entry);
  await serve(payments, async post => {
    const origin = 'https://ventimath.com';
    const reply = await post('/checkout', JSON.stringify({paymentOptionId: 'single_session', returnPath: '/billing'}), {origin});
    assert.equal(reply.status, 200);
    assert.deepEqual(await reply.json(), {url: session.url});
    assert.equal(sent.length, 1);
    const [request] = sent;
    assert.equal(request.method, 'POST');
    const headers = new Headers(request.headers);
    assert.equal(headers.get('stripe-version'), '2025-02-24.acacia');
    assert.equal(headers.get('authorization'), 'Bearer sk_test_fixture');
    assert.ok(headers.get('idempotency-key'));
    const params = new URLSearchParams(request.body);
    assert.equal(params.get('line_items[0][price_data][unit_amount]'), '5000');
    assert.equal(params.get('line_items[0][price_data][currency]'), 'usd');
    assert.equal(params.get('payment_method_types[0]'), 'card');
    for (const [key, value] of Object.entries(session.metadata)) assert.equal(params.get('metadata[' + key + ']'), value);
    assert.equal(params.get('success_url'), origin + '/billing?status=success&session_id={CHECKOUT_SESSION_ID}');
    assert.equal(params.get('cancel_url'), origin + '/billing?status=cancelled');
  });
  await serve(stripeWebhook, async post => {
    const event = {...require('./fixtures.cjs').event, data: {object: session}, description: 'π + membership'};
    const bytes = JSON.stringify(event, null, 2) + '\n';
    function sign(text) {
      const timestamp = Math.floor(Date.now()/1000);
      const hash = createHmac('sha256', secret).update(timestamp + '.').update(text).digest('hex');
      return {'stripe-signature': 't=' + timestamp + ',v1=' + hash};
    }
    const signed = sign(bytes);
    const missing = JSON.stringify({...event, data: {object: {...session, metadata: {}}}});
    for (const [body, headers] of [[bytes, {}], [bytes.trimEnd(), signed], [missing, sign(missing)]]) {
      const reply = await post('/', body, headers);
      assert.equal(reply.status, 400);
      await reply.json();
      assert.equal(writes.length, 0);
    }
    for (let delivery = 0; delivery < 2; delivery++) {
      const reply = await post('/', bytes, signed);
      assert.equal(reply.status, 200);
      assert.deepEqual(await reply.json(), {received: true});
      assert.deepEqual(writes, ['payments/' + session.id, 'users/demo/payments/' + session.id]);
      assert.deepEqual(store.get(writes[0]), store.get(writes[1]));
      assert.equal(store.get(writes[0]).amountInCents, 5000);
    }
  });
  assert.equal(sent.length, 1);
  console.log('Installed Checkout, signed raw bytes, rejections and idempotent delivery passed');
}
checkPayments().catch(error => {console.error(error); process.exitCode = 1;})
  .finally(() => {globalThis.fetch = loopback;});
