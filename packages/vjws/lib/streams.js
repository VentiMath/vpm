'use strict';
const { Readable, Writable } = require('node:stream');
const { Buffer, constants } = require('node:buffer');
const compact = require('./core');

function premature() {
  return Object.assign(new Error('JWS source closed before end'), {code: 'ERR_STREAM_PREMATURE_CLOSE'});
}

// Each input has a single owner. Input from an existing readable and manual
// writes share byte accounting. Caller-owned sources are never destroyed.
class Port {
  constructor(owner, value, supplied) {
    this.owner = owner;
    this.total = 0;
    this.source = typeof value?.pipe === 'function' ? value : null;
    if (this.source && (typeof value.on !== 'function' || typeof value.removeListener !== 'function')) {
      throw new TypeError('Expected a readable event source');
    }
    this.ready = supplied && !this.source;
    this.value = this.ready ? value : undefined;
    this.parts = [];
  }
  append(chunk, encoding) {
    if (this.ready) throw new Error('JWS input is already complete');
    const text = typeof chunk === 'string';
    const data = text ? Buffer.from(chunk, encoding) : compact.binary(chunk);
    if (!data) throw new TypeError('Expected string or byte chunks');
    if (data.length > this.owner.limit - this.total) {
      throw Object.assign(new RangeError('JWS input exceeds maxBuffer'), {code: 'ERR_JWS_INPUT_TOO_LARGE'});
    }
    if (!data.length) return;
    this.total += data.length;
    this.parts.push(text ? data : Buffer.from(data));
  }
  seal() {
    if (this.ready) return;
    this.value = this.parts.length === 1 ? this.parts[0] : Buffer.concat(this.parts, this.total);
    this.parts.length = 0;
    this.ready = true;
  }
  writable() {
    if (this.sink) return this.sink;
    const port = this;
    const sink = this.sink = new Writable({
      objectMode: true,
      write(chunk, encoding, next) {
        try { port.append(chunk, encoding); }
        catch (error) { port.failure = error; return next(error); }
        next();
      },
      final(next) {
        try { port.seal(); }
        catch (error) { port.failure = error; return next(error); }
        next();
      },
    });
    Object.defineProperty(sink, 'buffer', {get: () => port.value});
    sink.on('error', cause => this.owner.destroy(cause));
    sink.once('finish', () => this.owner.run());
    sink.once('close', () => {
      if (!this.ready && !this.owner.finished) this.owner.destroy(premature());
    });
    if (this.owner.finished) sink.destroy();
    return sink;
  }
  attach() {
    const source = this.source;
    if (!source) return;
    const fail = error => this.owner.destroy(error);
    const close = () => { if (!this.ready) fail(source.errored || premature()); };
    const finish = () => {
      try { this.seal(); } catch (error) { return fail(error); }
      this.owner.run();
    };
    const collect = data => {
      try { this.append(data); } catch (error) { fail(error); }
    };
    this.detach = () => {
      source.removeListener('data', collect);
      source.removeListener('end', finish);
      source.removeListener('close', close);
      // A destroyed input may still have its error queued for this turn.
      const remove = () => source.removeListener('error', fail);
      if (source.destroyed) setImmediate(remove);
      else remove();
      if (source.listenerCount?.('data') === 0) source.pause?.();
    };
    source.on('error', fail);
    source.on('close', close);
    source.on('end', finish);
    source.on('data', collect);
    process.nextTick(() => {
      if (this.owner.finished || this.ready) return;
      if (source.errored) return fail(source.errored);
      if (source.readableEnded) return finish();
      if (source.destroyed) return close();
      try { source.resume?.(); } catch (error) { fail(error); }
    });
  }
  release() {
    this.detach?.();
    this.detach = this.source = null;
    this.parts.length = 0;
    this.sink?.destroy();
  }
}

class Result extends Readable {
  constructor(options, signing) {
    super({objectMode: true});
    this.limit = options.maxBuffer ?? constants.MAX_LENGTH;
    if (!Number.isSafeInteger(this.limit) || this.limit < 0 || this.limit > constants.MAX_LENGTH) {
      throw new RangeError('maxBuffer must be a valid byte count');
    }
    this.plan = signing ? compact.prepare(options.header) : null;
    this.algorithm = this.plan?.alg ?? options.algorithm;
    this.encoding = options.encoding;
    const alias = signing ? 'privateKey' : 'publicKey';
    const key = compact.pick(options, alias);
    if (key == null && typeof this.algorithm === 'string' && this.algorithm.startsWith('HS') &&
        [alias, 'key', 'secret'].some(k => Object.hasOwn(options, k))) {
      throw new TypeError('secret must be a string or buffer or a KeyObject');
    }
    const input = signing ? options.payload : options.signature;
    this.credential = new Port(this, key, key != null || this.algorithm === 'none');
    this.content = new Port(this, input, input !== undefined);
    this.finished = false;
    try {
      this.credential.attach();
      this.content.attach();
    } catch (error) {
      this.release();
      throw error;
    }
    process.nextTick(() => this.run());
  }
  get key() { return this.credential.writable(); }
  get secret() { return this.key; }
  _read() {}
  release() {
    this.finished = true;
    this.credential.release();
    this.content.release();
  }
  _destroy(error, next) {
    if (!this.finished) this.release();
    next(error);
  }
  run() {
    if (this.finished || this.destroyed || this.running) return this.result;
    for (const input of [this.credential, this.content]) {
      const error = input.failure ?? input.sink?.errored;
      if (error) { this.destroy(error); return; }
    }
    if (!this.credential.ready || !this.content.ready) return;
    // A payload serializer can re-enter sign() or cancel this operation.
    this.running = true;
    const data = this.content.value, key = this.credential.value;
    let decoded, result;
    try {
      if (this.plan) result = compact.seal(this.plan, data, key, this.encoding);
      else {
        const record = compact.read(data);
        result = compact.check(record, this.algorithm, key);
        decoded = compact.unpack(record, {encoding: this.encoding});
      }
    } catch (error) { this.destroy(error); return; }
    if (this.destroyed) return;
    this.result = result;
    this.release();
    if (this.plan) this.emit('done', result);
    else this.emit('done', result, decoded);
    if (!this.destroyed) {
      this.push(result);
      this.push(null);
    }
    return result;
  }
}

class Signing extends Result {
  get payload() { return this.content.writable(); }
  get privateKey() { return this.key; }
  sign() { return this.run(); }
}
class Verification extends Result {
  get signature() { return this.content.writable(); }
  get publicKey() { return this.key; }
  verify() { return this.run(); }
}
exports.signer = options => new Signing(options ?? {}, true);
exports.verifier = options => new Verification(options ?? {}, false);
