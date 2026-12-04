'use strict';
const {spawn} = require('node:child_process');
const {onExit} = require('vsignal-exit');
const {proxySignals} = require('./proxy-signals.cjs');
const {watchdog} = require('./watchdog.cjs');
const noop = () => {};
function normalizeFgArgs(values) {
  const program = values[0];
  let cursor = 1;
  let args = [];
  if (Array.isArray(values[cursor])) args = values[cursor++];
  else if (values[cursor] === undefined) cursor++;
  const setting = values[cursor];
  const options = setting && typeof setting === 'object' ? {...setting} : {};
  const cleanup = typeof setting === 'function' ? setting
    : typeof values[cursor + 1] === 'function' ? values[cursor + 1] : noop;
  return Array.isArray(program) ? [program[0], program.slice(1), options, cleanup] : [program, args, options, cleanup];
}
function foregroundChild(...values) {
  const [command, args, options, cleanup] = normalizeFgArgs(values);
  const ipc = typeof process.send === 'function';
  const child = spawn(command, args, {...options, stdio:ipc ? [0,1,2,'ipc'] : [0,1,2]});
  let exited = false, closed = false, released = false;
  const unproxy = proxySignals(child);
  const offExit = onExit(() => {
    if (exited) return;
    try { child.kill('SIGHUP'); } catch { try { child.kill('SIGTERM'); } catch {} }
  });
  const dog = watchdog(child);
  const parentMessage = (message, handle) => { if (child.connected) child.send(message, handle); };
  const childMessage = (message, handle) => { if (process.connected) process.send(message, handle); };
  if (ipc) { process.on('message', parentMessage); child.on('message', childMessage); }
  function release() {
    if (released) return;
    released = true; unproxy(); offExit();
    if (ipc) { process.removeListener('message', parentMessage); child.removeListener('message', childMessage); }
  }
  child.once('exit', () => { exited = true; });
  child.once('error', error => {
    release();
    // Preserve native unhandled-error behavior while removing our resources.
    if (child.listenerCount('error') === 0) throw error;
  });
  dog.once('error', error => {
    release();
    try { child.kill('SIGKILL'); } catch {}
    child.emit('error', error);
  });
  dog.once('close', (code, signal) => {
    if (exited || closed || released) return;
    release();
    try { child.kill('SIGKILL'); } catch {}
    child.emit('error', Object.assign(new Error('vforeground-child watchdog exited before its child'), {cause:{code,signal,pid:dog.pid}}));
  });
  child.once('close', async (code, signal) => {
    if (closed) return;
    closed = true;
    let result;
    try {
      result = cleanup(code, signal, {watchdogPid:dog.pid});
      if (result && typeof result.then === 'function') result = await result;
    }
    finally { release(); }
    if (result === false) return;
    if (typeof result === 'number') { code = result; signal = null; }
    else if (typeof result === 'string') signal = result;
    if (!signal) { process.exit(code || 0); return; }
    setTimeout(noop, 2000);
    try { process.kill(process.pid, signal); } catch { process.kill(process.pid, 'SIGTERM'); }
  });
  return child;
}
module.exports = {foregroundChild, normalizeFgArgs};
