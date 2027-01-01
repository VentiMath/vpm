'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Gaxios} = require('..');
const url = 'https://oauth.example.invalid/token';

test('form encoding survives the charset parameter', async () => {
  const client = new Gaxios({url, method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}});
  const response = await client.request({
    data:{scope:'one two', assertion:'a+b=c'},
    fetchImplementation:async (_, {body}) => new Response(String(body)),
  });
  assert.equal(response.data, 'scope=one+two&assertion=a%2Bb%3Dc');
});

test('OAuth values are removed from both error snapshots without changing caller state', async () => {
  const params = new URLSearchParams({access_token:'fixture-query'});
  const data = new URLSearchParams({refresh_token:'fixture-form'});
  await assert.rejects(new Gaxios().request({url, params, data, method:'POST',
    fetchImplementation:async () => new Response('invalid', {status:400})}), error => {
    for (const copy of [error.config, error.response.config]) {
      assert.doesNotMatch(copy.params.toString() + copy.data + copy.body + copy.url, /fixture-/);
    }
    return true;
  });
  assert.equal(params.get('access_token'), 'fixture-query');
  assert.equal(data.get('refresh_token'), 'fixture-form');
});

test('retry deadline and caller cancellation include a pending decision', {timeout:3000}, async () => {
  for (const cancel of [true, false]) {
    const controller = new AbortController();
    let attempts = 0;
    await assert.rejects(new Gaxios().request({url, signal:controller.signal,
      retryConfig:{totalTimeout:cancel ? 1000 : 50, shouldRetry() {
        if (cancel) controller.abort();
        return new Promise(() => {});
      }},
      fetchImplementation:async () => { attempts++; return new Response('retry', {status:503}); },
    }), error => error.code === (cancel ? 'AbortError' : 'ETIMEDOUT'));
    assert.equal(attempts,1);
  }
});
