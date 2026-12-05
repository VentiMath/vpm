'use strict';
process.env.NODE_ENV='test';process.env.NO_DEPRECATION='router';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),upstream=require.resolve('express',{paths:[path.resolve(__dirname,'../../../scripts/express-conformance')]}),vpm=root+'/index.js';
const cases=[];
const pass = (req, res, next) => next();
const finish = (req, res) => res.send('hello');
function normalized(result) {
  if (typeof result === 'function') return result.router.stack.map(layer => [layer.route?.path, layer.route?.stack.length]);
  return { status: result.statusCode, headers: result.fields, body: Buffer.isBuffer(result.body) ? result.body.toString() : result.body };
}
function setHeader(name, value) { this.fields[name.toLowerCase()] = value; return this; }
function getHeader(name) { return this.fields[name.toLowerCase()]; }
function removeHeader(name) { delete this.fields[name.toLowerCase()]; }
function end(body) { this.body = body; this.finished = true; return this; }
function fail(error) { throw error || new Error('benchmark fell through'); }
function invoke(app, headers = {}, method = 'GET') {
  return url => {
    const req = { url, method, headers, socket: { remoteAddress: '127.0.0.1' } };
    const res = { fields: Object.create(null), statusCode: 200, setHeader, getHeader, removeHeader, end };
    app(req, res, fail); assert.equal(res.finished, true);
    return res;
  };
}

function add(name,inputs,setup){
 const expected=require('./process-corpus.json').find(row=>row.name===name).expected;
 cases.push({name,make(file){const fn=setup(require(file));let i=0;return()=>{const at=i++%inputs.length;return {at,value:fn(inputs[at])};};},validate(result){assert.equal(JSON.stringify(normalized(result.value)),expected[result.at],name);}});
}

add('create application', ['/'], E => () => E());
add('register one route', ['/hello', '/world'], E => path => E().get(path, finish));
add('send short string with ETag', ['/hello'], E => { const a = E(); a.get('/hello', finish); return invoke(a); });
add('send JSON with ETag', ['/hello'], E => { const a = E(); a.get('/hello', (req,res) => res.json({ name: 'VentiMath', value: 42 })); return invoke(a); });
add('parameter plus query JSON', ['/users/42?q=one', '/users/a%2Fb?q=two'], E => { const a = E(); a.get('/users/:id', (req,res) => res.json({ id: req.params.id, query: req.query })); return invoke(a); });
add('extended query JSON', ['/?a[b]=1&a[c][]=x&a[c][]=y'], E => { const a = E().set('query parser', 'extended'); a.get('/', (req,res) => res.json(req.query)); return invoke(a); });
add('20 middleware then JSON', ['/hello'], E => { const a = E(); a.use(Array(20).fill(pass)); a.get('/hello', (req,res) => res.json({ ok: true })); return invoke(a); });
add('mounted application JSON', ['/child/hello'], E => { const a = E(), child = E(); child.get('/hello', (req,res) => res.json({ base: req.baseUrl })); a.use('/child', child); return invoke(a); });
add('negotiate and send JSON', ['/hello'], E => { const a = E(); a.get('/hello', (req,res) => res.format({ json() { res.json({ ok: true }); }, text() { res.send('ok'); } })); return invoke(a, { accept: 'application/json, text/plain;q=0.5' }); });
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.js','lib','package.json','bench/process.cjs','bench/process-corpus.json','../vrouter/index.js','../vrouter/lib','../../scripts/express-conformance/package-lock.json']}).catch(error=>{console.error(error);process.exitCode=1;});
