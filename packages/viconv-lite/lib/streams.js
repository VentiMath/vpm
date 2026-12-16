'use strict';

function collect(done) {
  if (typeof done !== 'function') throw new TypeError('Expected a callback');
  const chunks = [];
  const data = value => chunks.push(value);
  const end = () => finish(null);
  const closed = () => finish(new Error('Conversion stream closed before end'));
  const finish = error => {
    this.off('data', data).off('error', finish).off('end', end).off('close', closed);
    if (error) done(error);
    else done(null, this.decoding ? chunks.join('') : Buffer.concat(chunks));
  };
  return this.once('end', end).once('close', closed).once('error', finish).on('data', data);
}

module.exports = function enable(api, { Transform }) {
  function conversion(decoding) {
    return class Conversion extends Transform {
      constructor(codec, options) {
        const config = {...options};
        delete config.encoding;
        delete config.defaultEncoding;
        if (!decoding) config.decodeStrings = false;
        super(config);
        this.codec = codec;
        this.decoding = decoding;
        if (decoding) this.setEncoding('utf8');
      }
      _transform(value, _, next) {
        if (decoding ? !(value instanceof Uint8Array) : typeof value !== 'string') {
          return next(new TypeError(decoding ? 'Iconv decoding stream needs buffers as its input' : 'Iconv encoding stream needs strings as its input'));
        }
        let result;
        try { result = this.codec.write(value); } catch (e) { return next(e); }
        next(null, result);
      }
      _flush(next) {
        let tail;
        try { tail = this.codec.end(); } catch (e) { return next(e); }
        next(null, tail);
      }
      collect(callback) { return collect.call(this, callback); }
    };
  }
  api.IconvLiteEncoderStream = conversion(false);
  api.IconvLiteDecoderStream = conversion(true);
  api.supportsStreams = true;
};
