'use strict';
module.exports = function debounce(callback, wait = 0, options = {}) {
  if (typeof callback !== 'function') throw new TypeError('Expected a function');
  const delay = Math.max(0, Number(wait) || 0);
  const leading = Boolean(options.leading), trailing = options.trailing !== false;
  const ceiling = options.maxWait == null ? Infinity : Math.max(delay, Number(options.maxWait) || 0);
  let timer, pending, context, previous, deadline, result;
  function deliver() {
    const args = pending, self = context;
    pending = context = undefined;
    result = callback.apply(self, args);
    return result;
  }
  function finish() {
    clearTimeout(timer);
    timer = undefined;
    if (trailing && pending) return deliver();
    pending = context = undefined;
    return result;
  }
  function tick() {
    const now = Date.now();
    const remaining = Math.min(previous + delay, deadline) - now;
    if (remaining <= 0 || now < previous) finish();
    else timer = setTimeout(tick, remaining);
  }
  function schedule(...args) {
    const now = Date.now();
    pending = args;
    context = this;
    previous = now;
    if (timer === undefined) {
      deadline = now + ceiling;
      timer = setTimeout(tick, delay);
      if (leading) return deliver();
    } else if (now >= deadline) {
      clearTimeout(timer);
      deadline = now + ceiling;
      timer = setTimeout(tick, delay);
      return deliver();
    }
    return result;
  }
  schedule.cancel = () => {
    clearTimeout(timer);
    pending = context = timer = undefined;
  };
  schedule.flush = () => timer === undefined ? result : finish();
  return schedule;
};
