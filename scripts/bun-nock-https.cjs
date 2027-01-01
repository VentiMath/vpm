'use strict';
// Load only inside Bun test subprocesses, after the suite's Nock instance.
// Nock 14 otherwise defaults https.request(URL, options) to HTTP port 80.
const https = require('node:https'), original = https.request;
https.request = function(input, ...args) {
  if (input instanceof URL || typeof input === 'string') {
    const url = new URL(input);
    const options = args[0] && typeof args[0] === 'object' ? args.shift() : {};
    args.unshift({...options, proto:'https', port:options.port ?? (url.port || 443)});
  } else if (input && typeof input === 'object') {
    input = {...input, proto:'https', port:input.port || 443};
  }
  return original.call(this, input, ...args);
};
