'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const encode = require('vencodeurl/legacy');
const escape = require('vescape-html');
const parse = require('vparseurl');
const phrases = require('vstatuses/legacy').message;
const controlled = new Set(['content-encoding','content-language','content-range','transfer-encoding','trailer','content-security-policy','x-content-type-options','content-type','content-length']);
const stale = ['Content-Encoding','Content-Language','Transfer-Encoding','Trailer'];
const prefix = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>';
const suffix = '</pre>\n</body>\n</html>\n';
const errorCode = value => Number.isInteger(value) && value >= 400 && value <= 599;
const phrase = code => phrases[code] || 'Unknown Error';

function prepare(request, response, error, environment) {
  if (!error) {
    let pathname;
    try { pathname = parse.original(request)?.pathname; } catch {}
    return {status:404, text:'Cannot '+request.method+' '+encode(pathname || 'resource'), headers:null, error:false};
  }
  const primary = error.status;
  const secondary = errorCode(primary) ? primary : error.statusCode;
  const explicit = errorCode(secondary);
  const fallback = explicit ? secondary : response.statusCode;
  const status = errorCode(fallback) ? fallback : 500;
  let headers = null, text;
  if (explicit) {
    const input = error.headers;
    if (input && typeof input === 'object') headers = Object.entries(input).map(([name,value]) => [name,Array.isArray(value)?value.slice():value]);
  }
  if (environment !== 'production') {
    text = error.stack;
    if (!text && typeof error.toString === 'function') text = error.toString();
  }
  return {status, text:text || phrase(status), headers, error:true};
}

function send(request, response, plan) {
  const body = prefix + escape(plan.text).replaceAll('\n','<br>').replaceAll('  ',' &nbsp;') + suffix;
  response.statusCode = plan.status;
  if (request.httpVersionMajor < 2) response.statusMessage = phrase(plan.status);
  response.removeHeader('Content-Range');
  if (plan.headers) for (const [name,value] of plan.headers) {
    const lower = name.toLowerCase();
    if (!controlled.has(lower) || lower === 'content-range' && plan.status === 416) response.setHeader(name,value);
  }
  for (const name of stale) response.removeHeader(name);
  response.setHeader('Content-Security-Policy', "default-src 'none'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Content-Length', Buffer.byteLength(body));
  if (request.method === 'HEAD') response.end();
  else response.end(body,'utf8');
}
module.exports = {prepare,send};
