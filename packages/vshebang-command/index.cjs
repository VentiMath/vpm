'use strict';
const marker = require('vshebang-regex');
module.exports = function shebangCommand(source = '') {
  const match = source.match(marker);
  if (!match) return null;
  const line = match[1];
  const start = line.charCodeAt(0) === 32 ? 1 : 0;
  const boundary = line.indexOf(' ', start);
  const end = boundary === -1 ? line.length : boundary;
  const executable = line.slice(Math.max(start, line.lastIndexOf('/', end - 1) + 1), end);
  let argument;
  if (boundary !== -1) {
    const next = line.indexOf(' ', boundary + 1);
    argument = line.slice(boundary + 1, next === -1 ? line.length : next);
  }
  // This is the upstream command-extraction API, not a shell tokenizer.
  if (executable === 'env') return argument;
  return argument ? executable + ' ' + argument : executable;
};
