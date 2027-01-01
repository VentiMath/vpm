'use strict';

const timerLimit = 2 ** 31 - 1;
const scheduleLimit = 100000;
function read(object, name, fallback) {
  if (!Object.hasOwn(object, name)) return fallback;
  const value = object[name];
  return value === undefined ? fallback : value;
}

function delay(value) {
  if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) {
    throw new RangeError('Expected a finite, nonnegative, safely representable delay');
  }
  return value;
}

function copyTimeouts(source) {
  if (!Array.isArray(source)) throw new TypeError('Expected an array of delays');
  const count = source.length;
  if (count > scheduleLimit) throw new RangeError('At most 100000 retry delays');
  // Ignore Array subclasses' constructors and reject holes rather than inheriting
  // entries or ending a retry sequence unexpectedly.
  const result = new Array(count);
  for (let i = 0; i < count; i++) {
    if (!Object.hasOwn(source, i)) throw new TypeError('Missing retry delay');
    result[i] = delay(source[i]);
  }
  return result;
}

// A request can be waiting for its caller OR waiting to start the next
// attempt. One alarm owns both roles. Its identity also guards callbacks
// already queued when a timeout is cancelled or the operation is reused.
class RetryOperation {
  #phase = 'ready';
  #alarm = null;
  #number = 1;
  #started;
  #repeat;
  #unref;
  #budget;
  _errors = [];
  _fn = null;
  _operationTimeout = null;
  _operationTimeoutCb = null;

  constructor(schedule, options = {}) {
    if (typeof options === 'boolean') options = {forever: options};
    if (!options || typeof options !== 'object') throw new TypeError('Invalid retry options');
    this.#repeat = read(options, 'forever', false);
    this.#unref = read(options, 'unref', false);
    this.#budget = read(options, 'maxRetryTime', Infinity);
    if (typeof this.#repeat !== 'boolean' || typeof this.#unref !== 'boolean') {
      throw new TypeError('Expected boolean forever and unref');
    }
    if (typeof this.#budget !== 'number' || !(this.#budget >= 0)) {
      throw new RangeError('Invalid maximum retry time');
    }
    this._originalTimeouts = copyTimeouts(schedule);
  }

  get _timer() { return this.#phase === 'waiting' ? this.#alarm : null; }
  get _timeout() { return this.#phase === 'running' ? this.#alarm : null; }

  #cancel() {
    if (this.#alarm !== null) clearTimeout(this.#alarm);
    this.#alarm = null;
  }
  #arm(ms, fire) {
    const start = performance.now();
    const schedule = remaining => {
      const chunk = Math.min(remaining, timerLimit);
      const alarm = setTimeout(() => {
        if (this.#alarm !== alarm) return;
        this.#alarm = null;
        if (remaining > timerLimit) {
          const left = ms - (performance.now() - start);
          if (left > 0) return schedule(left);
        }
        fire();
      }, Math.ceil(chunk));
      this.#alarm = alarm;
      if (this.#unref) alarm.unref?.();
    };
    schedule(ms);
  }

  #invoke() {
    this.#phase = 'running';
    if (this._operationTimeoutCb) {
      this.#arm(this._operationTimeout, () => {
        if (this.#number === 1) this._operationTimeoutCb();
        else this._operationTimeoutCb(this.#number);
      });
    }
    try { this._fn(this.#number); }
    catch (error) { this.stop(); throw error; }
  }

  attempt(fn, timeoutOptions = {}) {
    if (typeof fn !== 'function') throw new TypeError('Expected an attempt function');
    if (this.#phase === 'stopped') return;
    const options = timeoutOptions ?? {};
    const interval = delay(read(options, 'timeout', 0));
    const notice = read(options, 'cb', null);
    if (notice !== null && typeof notice !== 'function') throw new TypeError('Invalid timeout callback');
    this.#cancel();
    this._fn = fn;
    this._operationTimeout = interval;
    this._operationTimeoutCb = notice;
    this.#started = performance.now();
    this.#invoke();
  }

  retry(error) {
    if (this.#phase === 'stopped') return false;
    if (!error) { this.stop(); return false; }
    if (this.#phase === 'waiting') return true;
    if (this.#phase === 'ready') throw new TypeError('Call attempt before retry');
    this.#cancel();
    if (this.#repeat) this._errors.length = 0;
    this._errors.push(error);
    const plan = this._originalTimeouts;
    const wait = plan[this.#number - 1] ?? (this.#repeat ? plan.at(-1) ?? 1 : undefined);
    if (wait === undefined) { this.stop(); return false; }
    // Both runtimes clamp short timers to a tick. Do not accept work whose
    // earliest scheduled tick is already outside the caller's budget.
    const tick = Math.max(1, Math.ceil(wait));
    if (tick >= this.#budget - (performance.now() - this.#started)) {
      const failure = new Error('RetryOperation timeout occurred');
      failure.code = 'ERR_RETRY_TIMEOUT';
      this._errors.unshift(failure);
      this.stop();
      return false;
    }
    this.#phase = 'waiting';
    this.#arm(wait, () => {
      this.#number++;
      this.#invoke();
    });
    return true;
  }

  stop() {
    this.#cancel();
    this.#phase = 'stopped';
    this._fn = this._operationTimeoutCb = null;
  }
  reset() {
    this.stop();
    this._operationTimeout = null;
    this.#phase = 'ready';
    this._errors.length = 0;
    this.#number = 1;
  }
  attempts() { return this.#number; }
  errors() { return this._errors; }
  mainError() {
    if (this._errors.length < 2) return this._errors[0] ?? null;
    const histogram = new Map();
    let winner, highest = 0;
    for (const failure of this._errors) {
      const reason = failure?.message ?? failure;
      const count = (histogram.get(reason) ?? 0) + 1;
      histogram.set(reason, count);
      if (count >= highest) {
        highest = count;
        winner = failure;
      }
    }
    return winner;
  }
  try(fn, options) { return this.attempt(fn, options); }
  start(fn, options) { return this.attempt(fn, options); }
}

RetryOperation.copyTimeouts = copyTimeouts;
module.exports = RetryOperation;
