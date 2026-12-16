'use strict';

const { StringDecoder } = require('node:string_decoder');
const empty = Buffer.alloc(0);

function fixedWidth(size, convert, tail = '') {
  let pending = empty;
  return {
    write(input) {
      const bytes = pending.length ? Buffer.concat([pending, input]) : input;
      const end = bytes.length - bytes.length % size;
      pending = end === bytes.length ? empty : Buffer.from(bytes.subarray(end));
      return convert(bytes.subarray(0, end));
    },
    end() {
      const extra = pending.length ? tail : '';
      pending = empty;
      return extra;
    },
  };
}

function cesuEncode(text) {
  const bytes = Buffer.allocUnsafe(text.length * 3);
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit < 128) { bytes[n++] = unit; continue; }
    if (unit < 2048) bytes[n++] = 192 | (unit >> 6);
    else {
      bytes[n++] = 224 | (unit >> 12);
      bytes[n++] = 128 | ((unit >> 6) & 63);
    }
    bytes[n++] = 128 | (unit & 63);
  }
  return bytes.subarray(0, n);
}

function cesuDecoder() {
  let need = 0, unit, minimum;
  return {
    write(bytes) {
      let s = '';
      for (const byte of bytes) {
        if (need) {
          if ((byte & 192) === 128) {
            unit = unit * 64 + (byte & 63);
            if (!--need) s += unit >= minimum || (minimum === 128 && unit === 0) ? String.fromCharCode(unit) : '�';
            continue;
          }
          s += '�';
          need = 0;
        }
        if (byte < 128) s += String.fromCharCode(byte);
        else if (byte < 192 || byte >= 240) s += '�';
        else {
          need = byte < 224 ? 1 : 2;
          minimum = need === 1 ? 128 : 2048;
          unit = byte & (need === 1 ? 31 : 15);
        }
      }
      return s;
    },
    end() { const last = need ? '�' : ''; need = 0; return last; },
  };
}

// UTF-7 shifts transport UTF-16BE in complete groups of three code units.
// A streaming conversion retains at most two units or seven base64 digits.
function shifted(imap) {
  const mark = imap ? '&' : '+';
  const safe = imap ? /^[\x20-\x7e]$/ : /^[a-zA-Z0-9'(),./:?\t\n\r -]$/;
  const digit = imap ? /^[A-Za-z0-9+,]$/ : /^[A-Za-z0-9+/]$/;
  function encoder() {
    let pending = '', started = false;
    function flush(final) {
      if (!pending && !started) return '';
      if (!started && pending === mark && final) { pending = ''; return mark + '-'; }
      const count = final ? pending.length : pending.length - pending.length % 3;
      if (!count && !final) return '';
      const digits = Buffer.from(pending.slice(0, count), 'utf16le').swap16().toString('base64').replace(/=+$/, '');
      const result = (started ? '' : mark) + (imap ? digits.replaceAll('/', ',') : digits) + (final ? '-' : '');
      pending = pending.slice(count);
      started = !final;
      return result;
    }
    return {
      write(input) {
        let s = '';
        for (const c of input) {
          if (safe.test(c)) s += flush(true) + (c === mark ? mark + '-' : c);
          else pending += c;
        }
        return Buffer.from(s + flush(false), 'ascii');
      },
      end() { return Buffer.from(flush(true), 'ascii'); },
    };
  }
  function decoder() {
    let active = false, digits = '', any = false;
    function drain() {
      const buf = Buffer.from(imap ? digits.replaceAll(',', '/') : digits, 'base64');
      digits = '';
      return buf.subarray(0, buf.length & ~1).swap16().toString('utf16le');
    }
    return {
      write(bytes) {
        let s = '';
        for (const b of bytes) {
          const c = b < 128 ? String.fromCharCode(b) : '�';
          if (active) {
            if (digit.test(c)) {
              any = true;
              digits += c;
              if (digits.length === 8) s += drain();
              continue;
            }
            s += !any && c === '-' ? mark : drain();
            active = false;
            if (c === '-') continue;
          }
          if (c === mark) { active = true; any = false; }
          else s += c;
        }
        return s;
      },
      end() { active = false; return drain(); },
    };
  }
  return {encoder, decoder};
}

exports.make = function make(key) {
  switch (key) {
    case 'utf7': case 'utf7imap': return shifted(key === 'utf7imap');
    case 'cesu8': return {encode: cesuEncode, decoder: cesuDecoder};
    case 'utf16be': return {
      encode: s => Buffer.from(s, 'utf16le').swap16(),
      decoder: () => {
        const reader = new StringDecoder('utf16le');
        const chunks = fixedWidth(2, b => reader.write(Buffer.from(b).swap16()));
        return {write: chunks.write, end() { chunks.end(); return reader.end(); }};
      },
    };
    case 'utf32le': case 'utf32be': {
      const little = key.endsWith('le');
      return {
        encode(s) {
          const bytes = Buffer.allocUnsafe(s.length * 4);
          let i = 0;
          for (let j = 0; j < s.length; j++) {
            const point = s.codePointAt(j);
            if (point > 65535) j++;
            bytes[i++] = point;
            bytes[i++] = point >>> 8;
            bytes[i++] = point >>> 16;
            bytes[i++] = 0;
          }
          if (!little) bytes.subarray(0, i).swap32();
          return bytes.subarray(0, i);
        },
        decoder: () => fixedWidth(4, bytes => {
          const out = Buffer.allocUnsafe(bytes.length);
          let pos = 0;
          for (let i = 0; i < bytes.length; i += 4) {
            let n = little ? bytes.readUInt32LE(i) : bytes.readUInt32BE(i);
            if (n > 0x10ffff) n = 0xfffd;
            if (n >= 0x10000) {
              n -= 0x10000;
              out[pos++] = n >>> 10;
              out[pos++] = 0xd8 + (n >>> 18);
              n = 0xdc00 | (n & 1023);
            }
            out[pos++] = n;
            out[pos++] = n >>> 8;
          }
          return out.toString('utf16le', 0, pos);
        }, '�'),
      };
    }
    case 'base64': case 'hex': return {
      encoder() {
        let pending = '';
        const block = key === 'hex' ? 2 : 4;
        return {
          write(s) {
            s = pending + (key === 'base64' ? s.replace(/\s/g, '') : s);
            const end = s.length - s.length % block;
            pending = s.slice(end);
            return Buffer.from(s.slice(0, end), key);
          },
          end() { const b = Buffer.from(pending, key); pending = ''; return b; },
        };
      },
      decoder: () => new StringDecoder(key),
    };
    case 'utf8': case 'ucs2': case 'binary': return {
      encode: s => Buffer.from(s, key), decoder: () => new StringDecoder(key),
    };
    default: throw new Error('Unknown Unicode encoding ' + key);
  }
};

exports.detect = function detect(bytes, size, fallback) {
  const family = size === 2 ? 'utf16' : 'utf32';
  let score = 0;
  for (let i = 0; i + size <= bytes.length && i < size * 64; i += size) {
    const le = bytes.readUIntLE(i, size), be = bytes.readUIntBE(i, size);
    if (i === 0 && (le === 0xfeff || be === 0xfeff)) return family + (le === 0xfeff ? 'le' : 'be');
    if (le < 256 && be >= 256) score++;
    if (be < 256 && le >= 256) score--;
    if (size === 4) score += Number(le <= 0x10ffff) - Number(be <= 0x10ffff);
  }
  return score === 0 ? fallback : family + (score > 0 ? 'le' : 'be');
};
