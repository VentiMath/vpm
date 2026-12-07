'use strict';
const {format} = require('node:url');
const encode = require('vencodeurl/legacy');
const escape = require('vescape-html');
const stale = ['Content-Type', 'Content-Encoding', 'Content-Language', 'Content-Range', 'Transfer-Encoding', 'Trailer'];
function clear(response) { for (const field of stale) response.removeHeader(field); }
exports.error = (status, message) => Object.assign(new Error(message), {status, statusCode: status, expose: status < 500});
exports.methodNotAllowed = response => {
  clear(response);
  response.statusCode = 405;
  response.setHeader('Allow', 'GET, HEAD');
  response.setHeader('Content-Length', '0');
  response.end();
};
exports.redirect = (response, original, head) => {
  // Never mutate the parsed object shared with downstream URL-cache consumers.
  const pathname = (original.pathname + '/').replace(/^\/+/, '/');
  const location = encode(format({...original, path: null, pathname}));
  const html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Redirecting</title>\n</head>\n<body>\n<pre>Redirecting to ${escape(location)}</pre>\n</body>\n</html>\n`;
  clear(response);
  response.statusCode = 301;
  response.setHeader('Location', location);
  response.setHeader('Content-Type', 'text/html; charset=UTF-8');
  response.setHeader('Content-Length', Buffer.byteLength(html));
  response.setHeader('Content-Security-Policy', "default-src 'none'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.end(head ? undefined : html);
};
