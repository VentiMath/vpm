'use strict';

const {isUint8Array} = require('node:util').types;
const validate = require('./options');
const enable = require('./streams');
const unicode = require('./unicode');
const tables = require('./tables');
const empty = Buffer.alloc(0);
const api = module.exports;
api.defaultCharUnicode = '�';
api.defaultCharSingleByte = '?';
api.encodings = null;
api._codecDataCache = Object.create(null);

function canonical(name) {
  if (typeof name !== 'string') throw new TypeError('Encoding must be a string');
  return name.toLowerCase().replace(/:\d{4}$/, '').replace(/[^a-z0-9]/g, '');
}
function buffer(value) {
  if (Buffer.isBuffer(value)) return value;
  if (!isUint8Array(value)) throw new TypeError('Expected Uint8Array');
  return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
}
function defaultFor(key, options) {
  const chosen = options?.defaultEncoding?.toLowerCase().replace('-', '').replace('ucs4', 'utf32') ?? key + 'le';
  if (!chosen.startsWith(key)) throw new TypeError('Expected an explicit ' + key + ' byte order');
  return chosen;
}

function autoReader(key, options) {
  const size = key === 'utf16' ? 2 : 4;
  const fallback = defaultFor(key, options);
  const initialBufs = [];
  let count = 0, reader;
  function start(chunk) {
    const bytes = initialBufs.length ? Buffer.concat([...initialBufs, chunk]) : chunk;
    initialBufs.length = 0;
    reader = api.getDecoder(unicode.detect(bytes, size, fallback), options);
    return reader.write(bytes);
  }
  return {
    initialBufs,
    write(input) {
      const bytes = buffer(input);
      if (reader) return reader.write(bytes);
      if (!bytes.length) return '';
      count += bytes.length;
      if (count >= size * 8) return start(bytes);
      initialBufs.push(Buffer.from(bytes));
      return '';
    },
    end() {
      const text = reader ? '' : start(empty);
      return text + (reader.end() || '');
    },
  };
}

function build(key, data) {
  const automatic = key === 'utf16' || key === 'utf32';
  const impl = automatic ? null : data.chars ? tables.single(data, api.defaultCharSingleByte) :
    data.tables ? tables.multibyte(key, data, api.defaultCharSingleByte, api.defaultCharUnicode) : unicode.make(key);
  function encoder(options) {
    if (automatic) return api.getEncoder(defaultFor(key, options), {addBOM:true, ...options});
    const writer = impl.encoder?.();
    let prefix = data.unicode && options?.addBOM ? '\ufeff' : '', pending = '';
    return {
      write(text) {
        if (typeof text !== 'string') throw new TypeError('Expected text');
        let value = prefix + pending + text;
        prefix = pending = '';
        const unit = value.charCodeAt(value.length - 1);
        if (!writer && ((unit >= 0xd800 && unit <= 0xdbff) || impl.pairs?.has(value.at(-1)))) {
          pending = value.slice(-1);
          value = value.slice(0, -1);
        }
        return writer ? writer.write(value) : impl.encode(value);
      },
      end() {
        if (writer) return writer.end();
        const tail = prefix + pending;
        pending = prefix = '';
        return tail ? impl.encode(tail) : empty;
      },
    };
  }
  function decoder(options) {
    if (automatic) return autoReader(key, options);
    const reader = impl.decoder?.();
    let check = data.unicode && options?.stripBOM !== false;
    function strip(value) {
      if (check && value.length) {
        check = false;
        if (value[0] === '\ufeff') {
          if (typeof options?.stripBOM === 'function') options.stripBOM();
          return value.slice(1);
        }
      }
      return value;
    }
    return {
      write(input) {
        const bytes = buffer(input);
        return strip(reader ? reader.write(bytes) : impl.decode(bytes));
      },
      end() { return reader ? strip(reader.end() || '') : ''; },
    };
  }
  return {encoder, decoder, utf8: key === 'utf8', bomAware:data.unicode, encode:impl?.encode, decode:impl?.decode};
}

function getCodec(name) {
  const cache = api._codecDataCache;
  if (typeof name === 'string' && Object.hasOwn(cache, name)) return cache[name];
  const names = api.encodings ??= Object.assign(Object.create(null), require('../encodings/catalog.json'));
  let key = canonical(name);
  if (Object.hasOwn(cache, key)) return cache[key];
  const chain = new Set();
  while (!Object.hasOwn(cache, key)) {
    if (!Object.hasOwn(names, key)) throw new Error('Encoding not recognized: ' + name);
    if (chain.has(key)) throw new Error('Cyclic encoding alias: ' + name);
    chain.add(key);
    const data = names[key];
    if (typeof data === 'string') { key = canonical(data); continue; }
    if (typeof data === 'function') cache[key] = new data({encodingName:key}, api);
    else if (data.type && !data.chars && !data.tables) { key = canonical(data.type); continue; }
    else cache[key] = build(key, data);
  }
  for (const alias of chain) cache[alias] = cache[key];
  return cache[key];
}
api.getCodec = getCodec;
api._canonicalizeEncoding = canonical;
api.encodingExists = name => { try { getCodec(name); return true; } catch { return false; } };
api.getEncoder = (name, options) => {
  const codec = getCodec(name);
  return new codec.encoder(validate(options), codec);
};
api.getDecoder = (name, options) => {
  const codec = getCodec(name);
  return new codec.decoder(validate(options), codec);
};
api.encode = function encode(text, name, options) {
  if (typeof text !== 'string') throw new TypeError('Expected text');
  const codec = getCodec(name);
  if (options == null && codec.encode) return codec.encode(text);
  const writer = new codec.encoder(validate(options), codec);
  const body = writer.write(text), tail = writer.end();
  return tail?.length ? Buffer.concat([body, tail]) : body;
};
api.decode = function decode(bytes, name, options) {
  const data = buffer(bytes);
  const codec = getCodec(name);
  if (options == null && codec.utf8) {
    const bom = data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf;
    return data.toString('utf8', bom ? 3 : 0);
  }
  if (options == null && codec.decode) return codec.decode(data);
  const reader = new codec.decoder(validate(options), codec);
  return reader.write(data) + (reader.end() || '');
};
api.enableStreamingAPI = stream => enable(api, stream);
api.enableStreamingAPI(require('node:stream'));
api.encodeStream = (name, options) => new api.IconvLiteEncoderStream(api.getEncoder(name, options), options);
api.decodeStream = (name, options) => new api.IconvLiteDecoderStream(api.getDecoder(name, options), options);
