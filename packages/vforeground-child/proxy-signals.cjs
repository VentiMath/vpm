'use strict';
const {constants} = require('node:os');
const signals = Object.keys(constants.signals).filter(name => !['SIGKILL', 'SIGSTOP', 'SIGPROF'].includes(name));
function proxySignals(child) {
  const handlers = new Map();
  for (const signal of signals) {
    const handler = () => { try { child.kill(signal); } catch {} };
    try { process.on(signal, handler); handlers.set(signal, handler); } catch {}
  }
  let removed = false;
  const unproxy = () => {
    if (removed) return;
    removed = true;
    for (const [signal, handler] of handlers) process.removeListener(signal, handler);
    handlers.clear();
    child.removeListener('exit', unproxy);
    child.removeListener('close', unproxy);
  };
  child.once('exit', unproxy);
  child.once('close', unproxy);
  return unproxy;
}
module.exports = {proxySignals};
