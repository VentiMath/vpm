'use strict';
// Independently implemented middleware policy. vsend owns file lookup and I/O.
const {resolve} = require('node:path');
const parse = require('vparseurl');
const send = require('vsend');
const response = require('./responses.cjs');

function configuration(root, input) {
  if (root == null || root === '') throw new TypeError('root path required');
  if (typeof root !== 'string' || root.includes('\0')) throw new TypeError('root path must be a nonempty string without NUL');
  if (input != null && (typeof input !== 'object' || Array.isArray(input))) throw new TypeError('options must be an object');
  const fallthrough = input?.fallthrough, redirect = input?.redirect, setHeaders = input?.setHeaders;
  for (const [name, value] of [['fallthrough', fallthrough], ['redirect', redirect]]) {
    if (value != null && typeof value !== 'boolean') throw new TypeError(name + ' must be a boolean');
  }
  if (setHeaders != null && typeof setHeaders !== 'function') throw new TypeError('setHeaders must be a function');
  // Override root without invoking an ignored getter. Sender construction reads
  // inherited supported fields once and returns an immutable owned snapshot.
  const source = Object.create(input || null);
  Object.defineProperty(source, 'root', {value: resolve(root)});
  return Object.freeze({
    fallthrough: fallthrough !== false, redirect: redirect !== false, setHeaders,
    delivery: send({headers: {}}, '/', source).options,
  });
}

module.exports = function serveStatic(root, options) {
  const config = configuration(root, options);
  return function staticFiles(request, output, next) {
    if (output.writableEnded || output.destroyed || request.aborted || request.socket?.destroyed) return;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      if (config.fallthrough) { next(); return; }
      if (output.headersSent) { next(response.error(500, "Can't set headers after they are sent.")); return; }
      response.methodNotAllowed(output);
      return;
    }

    let found = false, handedOff = false;
    const handoff = error => {
      if (handedOff) return;
      handedOff = true;
      next(config.fallthrough && !found && error.statusCode < 500 ? undefined : error);
    };
    let original, pathname;
    try {
      original = parse.original(request);
      pathname = parse(request)?.pathname;
      if (typeof pathname !== 'string' || typeof original?.pathname !== 'string') throw new TypeError('missing pathname');
    } catch {
      handoff(response.error(400, 'Invalid request URL'));
      return;
    }
    const mountedRoot = pathname === '/' && !original.pathname.endsWith('/');
    const delivery = send(request, mountedRoot ? '' : pathname, config.delivery);
    delivery.on('error', handoff);
    if (config.fallthrough) delivery.on('file', () => { found = true; });
    if (config.setHeaders) delivery.on('headers', config.setHeaders);
    delivery.on('directory', function directory() {
      if (!config.redirect || this.hasTrailingSlash()) { this.error(404); return; }
      response.redirect(output, original, request.method === 'HEAD');
    });
    delivery.pipe(output);
  };
};
