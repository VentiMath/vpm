'use strict';
const {EventEmitter} = require('node:events');
const assert = require('node:assert/strict');
const upstream = require('../../packages/vee-first/test/fixtures/ee-first-1.1.1.cjs');
const vpm = require(process.env.VPM_FIRST_ENTRY || '../../packages/vee-first');
function inspect(first) {
  let duplicateCalls = 0;
  const duplicate = new EventEmitter();
  first([[duplicate, 'finish', 'finish']], () => { duplicateCalls++; });
  duplicate.emit('finish');
  const removal = new EventEmitter(), h = first([[removal, 'a', 'b', 'c']], () => {});
  removal.on('removeListener', () => { throw Error('hook'); });
  try { h.cancel(); } catch {}
  const late = new EventEmitter(), failure = Error('late failure'); let lateCalls = 0, originalError = false;
  late.on('newListener', name => { if (name === 'b') late.emit('a'); });
  late.on = function(name, handler) { EventEmitter.prototype.on.call(this,name,handler); if(name === 'b') throw failure; return this; };
  try { first([[late,'a','b','c']], () => { lateCalls++; }); } catch(error) { originalError = error === failure; }
  return {duplicateCalls, removalListeners:['a','b','c'].map(n=>removal.listenerCount(n)),lateCalls,lateListeners:['a','b','c'].map(n=>late.listenerCount(n)),originalError};
}
const expected = {duplicateCalls:1,removalListeners:[0,0,0],lateCalls:1,lateListeners:[0,0,0],originalError:true};
const result = {upstream:inspect(upstream),vpm:inspect(vpm)};
assert.deepEqual(result.vpm, expected);
console.log(JSON.stringify({runtime:process.version,bun:process.versions.bun,...result},null,2));
