'use strict';
// Workload definitions shared by validation and fresh-process measurement.
module.exports = function workloads(add, parse) {
const count=20000;
const upstream={parse};
const shapes = {
  static: ['/health'], parameters: ['/users/:id/posts/:post'], optional: ['/users{/:id}{.:ext}'], wildcard: ['/files/*path'],
  unicode: ['/固定/:名前'], escaped: ['/files/\\:name/\\{fixed\\}'], long: ['/' + 'segment/'.repeat(100) + ':id'],
};
for (const [name, inputs] of Object.entries(shapes)) add('parse / ' + name, inputs, p => p.parse);
for (const [name, inputs] of Object.entries(shapes)) add('regexp / ' + name, inputs, p => p.pathToRegexp, Math.min(count, 5000), x => ({source:x.regexp.source, flags:x.regexp.flags, keys:x.keys}));
add('regexp / 32 alternatives', ['{/a}{/b}{/c}{/d}{/e}'], p => p.pathToRegexp, Math.min(count, 500), x => ({source:x.regexp.source, keys:x.keys}));
add('regexp / path array', [['/a/:id', '/b/:id', '/c/:id', '/d/:id']], p => p.pathToRegexp, Math.min(count, 2000), x => ({source:x.regexp.source, keys:x.keys}));
const matchCases = [
  ['static hit', '/health', ['/health', '/HEALTH/']], ['static miss', '/health', ['/missing']],
  ['parameter', '/users/:id', ['/users/alice', '/users/bob']], ['parameter miss', '/users/:id', ['/posts/alice']],
  ['two parameters', '/users/:id/posts/:post', ['/users/alice/posts/123']], ['percent decoding', '/users/:id', ['/users/caf%C3%A9', '/users/a%2Fb']],
  ['optional', '/users{/:id}{.:ext}', ['/users', '/users/123.json']], ['wildcard', '/files/*path', ['/files/a/b/c', '/files/caf%C3%A9/a%2Fb/c']],
  ['prefix', '/users/:id', ['/users/alice/posts/123'], {end:false}], ['decode false', '/files/*path', ['/files/a%2Fb/c'], {decode:false}],
  ['custom decode', '/files/*path', ['/files/a/b/c'], {decode:x => x.toUpperCase()}], ['path array', ['/a/:id', '/b/:id'], ['/b/123']],
  ['Unicode', '/固定/:名前', ['/固定/名前']], ['long failure', '/:a-:b', ['/'+'x'.repeat(1000)+'/!']],
];
for (const [name, route, inputs, options] of matchCases) add('match / '+name, inputs, p => p.match(route, options));
for (const [name, route, inputs, options] of matchCases.filter(x => ['static hit', 'parameter', 'optional', 'wildcard'].includes(x[0]))) {
  add('matcher build / '+name, [route], p => route => p.match(route, options), Math.min(count, 5000), fn => inputs.map(input => fn(input)));
}
for (const [name, route, inputs, options] of [
  ['static', '/health', [{}]], ['parameter', '/users/:id', [{id:'alice'}, {id:'雪'}]],
  ['two parameters', '/users/:id/posts/:post', [{id:'alice',post:'123'}]], ['optional', '/users{/:id}{.:ext}', [{}, {id:'123',ext:'json'}]],
  ['wildcard', '/files/*path', [{path:['a','b','c']}, {path:['雪','a/b','c']}]], ['encode false', '/files/*path', [{path:'a/b/c'}], {encode:false}],
]) {
  add('template build / '+name, [route], p => s => p.compile(s,options), Math.min(count,5000), fn=>inputs.map(input=>fn(input)));
  add('generate / '+name, inputs, p=>p.compile(route,options));
}
for (const name of ['parameters', 'optional', 'escaped', 'long']) {
  const input = upstream.parse(shapes[name][0]);
  add('stringify / '+name, [input], p=>p.stringify);
}

};
