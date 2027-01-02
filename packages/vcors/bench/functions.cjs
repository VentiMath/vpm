'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const upstream = path.resolve(root, '../../scripts/firebase-functions-conformance/node_modules/cors');
const origin = 'https://app.example';
const requested = 'authorization,content-type';

function scenario(name, method, callable) {
  return {
    name,
    make(location) {
      const cors = require(location);
      // The Functions wrappers resolve their options inside each invocation.
      return () => {
        const req = {method, headers:{origin, 'access-control-request-headers':requested}};
        const res = {
          headers:Object.create(null), statusCode:200, next:0, ended:0,
          getHeader(key) { return this.headers[key.toLowerCase()]; },
          setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
          removeHeader(key) { delete this.headers[key.toLowerCase()]; },
          end() { this.ended++; },
        };
        const policy = callable ? {origin:true, methods:'POST'} : {origin:true};
        cors(policy)(req, res, error => { if (error) throw error; res.next++; });
        return res;
      };
    },
    validate(res) {
      const preflight = method === 'OPTIONS';
      assert.equal(res.next, preflight ? 0 : 1);
      assert.equal(res.ended, preflight ? 1 : 0);
      assert.equal(res.statusCode, preflight ? 204 : 200);
      assert.equal(res.getHeader('Access-Control-Allow-Origin'), origin);
      assert.equal(res.getHeader('Vary'), preflight ? 'Origin, Access-Control-Request-Headers' : 'Origin');
      if (preflight) {
        assert.equal(res.getHeader('Access-Control-Allow-Headers'), requested);
        assert.equal(res.getHeader('Access-Control-Allow-Methods'), callable ? 'POST' : 'GET,HEAD,PUT,PATCH,POST,DELETE');
      }
    },
  };
}

run({
  root, upstream, vpm:root,
  cases:[
    scenario('onRequest GET', 'GET', false),
    scenario('onRequest preflight', 'OPTIONS', false),
    scenario('onCall preflight', 'OPTIONS', true),
  ],
  files:['bench/functions.cjs','index.js','package.json','../vvary/index.js','../vvary/fields.cjs',
    '../../scripts/firebase-functions-conformance/package-lock.json','../../scripts/firebase-functions-conformance/node_modules/cors/lib'],
}).catch(error => { console.error(error); process.exitCode = 1; });
