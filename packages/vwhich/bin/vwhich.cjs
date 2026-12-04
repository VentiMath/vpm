#!/usr/bin/env node
'use strict';
const which = require('../index.cjs');
function main(args) {
  let all = false, silent = false, literal = false;
  const commands = [];
  for (const arg of args) {
    if (arg === '--' && !literal) { literal = true; continue; }
    if (!literal && arg.startsWith('-')) {
      for (const flag of arg.slice(1)) {
        if (flag === 'a') all = true;
        else if (flag === 's') silent = true;
        else { process.stderr.write('vwhich: unknown option -' + flag + '\n'); return 1; }
      }
    } else commands.push(arg);
  }
  if (!commands.length) { process.stderr.write('usage: vwhich [-as] [--] program ...\n'); return 1; }
  let status = 0;
  for (const command of commands) {
    const found = which.sync(command, {all, nothrow: true});
    if (found === null) status = 1;
    else if (!silent) process.stdout.write((Array.isArray(found) ? found.join('\n') : found) + '\n');
  }
  return status;
}
process.exitCode = main(process.argv.slice(2));
