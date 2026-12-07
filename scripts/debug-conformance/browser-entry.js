import upstream from 'debug/src/browser.js';
import vpm from '@vdebug';
window.runChecks = () => {
  const snapshots = [];
  for (const debug of [upstream, vpm]) {
    const result = {startup: debug.enabled('startup:test'), colors: Boolean(debug.useColors()), calls: []};
    debug.enable('browser:*,-browser:secret');
    result.filters = ['browser:main', 'browser:secret', 'other'].map(name => debug.enabled(name));
    for (const colors of [false, true]) {
      for (const args of [
        ['plain'], ['hello %s %d', 'world', 3], ['object %o', {nested: [1, 2]}],
        ['large %O', {a: 1}], ['json %j %s', {a: [1, 2]}, 'tail'],
        ['percent %% and %s', 'ok'], ['styled %cword', 'font-weight:bold'],
        ['json %j %j', {a: 1}, {b: 2}], ['invalid %1 ends %', 'unused'],
      ]) {
        const log = debug('browser:main'); log.useColors = colors;
        log.log = (...values) => { values[0] = values[0].replace(/\+\d+(?:\.\d+)?(?:ms|s|m|h|d)$/, '+elapsed'); result.calls.push(values); };
        log(...args);
      }
    }
    const parent = debug('browser:parent'); parent.useColors = false;
    parent.log = (...args) => result.calls.push(args.map(value => typeof value === 'string' ? value.replace(/\+\d+ms$/, '+elapsed') : value));
    const child = parent.extend('child'); child.useColors = false; child('inherited');
    result.child = child.namespace;
    const secret = debug('browser:secret'); secret.log = () => {throw Error('excluded logger wrote');}; secret('hidden');
    result.saved = localStorage.getItem('debug');
    result.disabled = debug.disable(); result.cleared = localStorage.getItem('debug');
    debug.save('persist:*'); result.loaded = debug.load(); debug.save();
    snapshots.push(result);
  }
  if (JSON.stringify(snapshots[0]) !== JSON.stringify(snapshots[1])) throw Error(JSON.stringify(snapshots));
  if (!snapshots[1].startup || !snapshots[1].colors || snapshots[1].calls.length !== 19) throw Error('Missing expected browser coverage');
  return true;
};
