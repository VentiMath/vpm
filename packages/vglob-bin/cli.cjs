#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {once} = require('node:events');
const parser = require('./options.cjs')();

async function main() {
  const {values,positionals} = parser.parse();
  if (values.version) { console.log(require('vglob/package.json').version); return; }
  if (values.help) { console.log(parser.usage()); return; }
  const inputs = positionals.length ? positionals : values.default ? [values.default] : [];
  if (!inputs.length) throw new Error('No patterns provided');
  const cwd = path.resolve(values.cwd);
  const literals = [], patterns = [];
  for (const input of inputs) {
    // Literal detection and matching must refer to the same directory. Keep
    // already-expanded names intact, even when they contain glob metacharacters.
    if (!values.all && fs.existsSync(path.resolve(cwd,input))) literals.push(path.normalize(input));
    else patterns.push(input);
  }
  const names = { 'dot-relative':'dotRelative', 'match-base':'matchBase', 'max-depth':'maxDepth', 'windows-path-no-escape':'windowsPathsNoEscape' };
  const options = {cwd};
  for (const name of ['absolute','dot','follow','ignore','mark','nobrace','nocase','nodir','noext','noglobstar','platform','realpath','root','stat','posix',...Object.keys(names)]) {
    if (values[name] !== undefined) options[names[name] || name] = values[name];
  }
  if (values.debug) console.error('vglob:',JSON.stringify({patterns,literals,options}));
  async function* matches() {
    yield* literals;
    if (patterns.length) yield* require('vglob').globIterate(patterns,options);
  }
  if (values.cmd) {
    const args = [...values['cmd-arg']];
    for await (const match of matches()) args.push(match);
    let command = values.cmd;
    const shell = process.env.SHELL || '', kind = path.basename(shell);
    // Only command text is shell syntax. Values from -g and all discovered
    // filenames travel through positional parameters, never interpolation.
    if ((values.shell || /[ "']/.test(command)) && ['sh','bash','ksh','zsh','fish'].includes(kind)) {
      const text = command + (kind === 'fish' ? ' "$argv"' : ' "$@"');
      args.unshift(...(kind === 'fish' ? ['-c',text] : ['-c',text,shell]));
      command = shell;
    } else if (values.shell) {
      process.emitWarning('Unsupported shell: executing the command directly. Use --cmd-arg for separate arguments.','UnsupportedWarning','GLOB_SHELL');
    }
    const {foregroundChild} = require('vforeground-child');
    let failed = false;
    const child = foregroundChild(command,args,{cwd},()=>failed ? 1 : undefined);
    child.once('error',error=>{failed=true;console.error('vglob: '+error.message);process.exitCode=1;});
    return;
  }
  // Bound queued output for large walks and wait for a slow consumer. Unlike
  // a data listener, iteration propagates asynchronous traversal failures.
  let buffer = '';
  async function flush() {
    if (!buffer) return;
    const ready = process.stdout.write(buffer); buffer = '';
    if (!ready) await once(process.stdout,'drain');
  }
  for await (const match of matches()) {
    if (values.debug) console.error('vglob match:',match);
    buffer += match+'\n';
    if (buffer.length >= 16384) await flush();
  }
  await flush();
}
process.stdout.on('error',error=>{
  // Ending a pipeline early (for example with head) is normal CLI behavior.
  if (error.code === 'EPIPE') process.exit(0);
  console.error('vglob: '+error.message); process.exit(1);
});
main().catch(error=>{
  console.error(parser.usage());
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode=1;
});
