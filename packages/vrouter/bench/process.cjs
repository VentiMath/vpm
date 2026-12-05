'use strict';
process.env.NODE_ENV='test';process.env.NO_DEPRECATION='router';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),upstream=require.resolve('router-current',{paths:[path.resolve(__dirname,'../../../scripts/router-conformance')]}),vpm=root+'/index.js';
const cases=[];
const finish = (req, res) => res.end(JSON.stringify(req.params));
const pass = (req, res, next) => next();
function invoke(router, method = 'GET') {
  return url => {
    let output;
    router({ url, method }, { end(value) { output = value; } }, error => { throw error || new Error('benchmark fell through'); });
    return output;
  };
}

function normalized(value){return typeof value==='function'?value.stack.map(layer=>[layer.route?.path,layer.route?.stack.length]):value;}

function add(name,inputs,setup){
 const expected=require('./process-corpus.json').find(row=>row.name===name).expected;
 cases.push({name,make(file){const fn=setup(require(file));let i=0;return()=>{const at=i++%inputs.length;return {at,value:fn(inputs[at])};};},validate(result){assert.equal(JSON.stringify(normalized(result.value)),expected[result.at],name);}});
}

add('register one static route', ['/hello', '/world'], R => path => R().get(path, finish));
add('register one parameter route', ['/users/:id', '/teams/:team'], R => path => R().get(path, finish));
add('register 20 mounted middleware', ['/api'], R => path => R().use(path, Array(20).fill(pass)));
add('dispatch one parameter', ['/users/42', '/users/abc'], R => { const r = R(); r.get('/users/:id', finish); return invoke(r); });
add('dispatch escaped parameter', ['/users/a%20b', '/users/a%2Fb'], R => { const r = R(); r.get('/users/:id', finish); return invoke(r); });
add('dispatch through 20 middleware', ['/hello'], R => { const r = R(); r.use(Array(20).fill(pass)); r.get('/hello', finish); return invoke(r); });
add('dispatch nested mergeParams', ['/teams/red/users/42', '/teams/blue/users/99'], R => { const r = R(), child = R({ mergeParams: true }); child.get('/users/:id', finish); r.use('/teams/:team', child); return invoke(r); });
add('dispatch query requiring full parse', ['/hello?q=a b'], R => { const r = R(); r.get('/hello', finish); return invoke(r); });
add('dispatch error recovery', ['/hello'], R => { const r = R(); const error = new Error('expected'); r.use((req, res, next) => next(error)); r.use((err, req, res, next) => next()); r.get('/hello', finish); return invoke(r); });
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.js','lib','package.json','bench/process.cjs','bench/process-corpus.json','../vpath-to-regexp','../../scripts/router-conformance/package-lock.json']}).catch(error=>{console.error(error);process.exitCode=1;});
