'use strict';

const ascii = Array.from({length: 128}, (_, i) => String.fromCharCode(i)).join('');

exports.single = function single({chars}, replacement) {
  const symbols = chars.length === 128 ? ascii + chars : chars;
  if (symbols.length !== 256) throw new TypeError('Expected a single-byte character map');
  const units = Uint16Array.from(symbols, c => c.charCodeAt(0));
  const reverse = new Uint8Array(65536).fill(replacement.charCodeAt(0));
  for (let b = 0; b < 256; b++) reverse[symbols.charCodeAt(b)] = b;
  return {
    encode(text) {
      const out = Buffer.allocUnsafe(text.length);
      for (let i = 0; i < text.length; i++) out[i] = reverse[text.charCodeAt(i)];
      return out;
    },
    decode(bytes) {
      const out = Buffer.allocUnsafe(bytes.length * 2);
      for (let i = 0; i < bytes.length; i++) {
        const u = units[bytes[i]];
        out[i * 2] = u;
        out[i * 2 + 1] = u >>> 8;
      }
      return out.toString('utf16le');
    },
  };
};

// The GB18030 four-byte space is a sequence of parallel contiguous ranges.
function translate(value, from, to) {
  let low = 0, high = from.length;
  while (low + 1 < high) {
    const mid = (low + high) >>> 1;
    if (value < from[mid]) high = mid;
    else low = mid;
  }
  return to[low] + value - from[low];
}

function expand(rows, codes) {
  for (const [address, ...segments] of rows) {
    let code = parseInt(address, 16), point;
    for (const segment of segments) {
      if (typeof segment === 'number') {
        for (let j = 0; j < segment; j++) codes.set(code++, String.fromCodePoint(++point));
        continue;
      }
      for (let j = 0; j < segment.length;) {
        point = segment.codePointAt(j);
        j += point > 65535 ? 2 : 1;
        if (point === 0xfff) { // Big5 combining mark pair
          codes.set(code++, segment.slice(j, j + 2));
          j += 2;
        } else codes.set(code++, String.fromCodePoint(point));
      }
    }
  }
}

exports.multibyte = function multibyte(name, data, fallback, missing) {
  const codes = new Map(), leads = new Set(), output = new Map(), pairs = new Set();
  for (const table of data.tables) expand(require('../encodings/tables/' + table + '.json'), codes);
  const ranges = name === 'gb18030' && require('../encodings/tables/gb18030-ranges.json');
  const excluded = new Set();
  for (const entry of data.exclude) {
    if (typeof entry === 'number') excluded.add(entry);
    else for (let i = entry.from; i <= entry.to; i++) excluded.add(i);
  }
  // The first byte has priority over length for duplicate mappings. For
  // example EUC-JP's 8f a2 f1 precedes ad e2 even though it uses three bytes.
  function order(code) {
    if (code <= 255) return code * 0x1000000;
    if (code <= 65535) return code * 0x10000;
    return code <= 0xffffff ? code * 256 : code;
  }
  for (const [code, text] of codes) {
    for (let prefix = code >>> 8; prefix; prefix >>>= 8) leads.add(prefix);
    if (excluded.has(code)) continue;
    if (!output.has(text) || order(output.get(text)) > order(code)) output.set(text, code);
    if (text.length > 1 && text.codePointAt(0) <= 65535) pairs.add(text[0]);
  }
  for (const [key, value] of Object.entries(data.additions)) if (!output.has(key)) output.set(key, value);

  // Most requests need a single BMP lookup per character. Keep maps only
  // for the exceptional sequences and supplementary code points.
  const reverse = new Uint32Array(65536);
  const direct = new Uint32Array(65536);
  for (const [s, code] of output) {
    if (s.length === 1) { reverse[s.charCodeAt(0)] = code + 1; output.delete(s); }
  }
  for (const [code, s] of codes) {
    if (code <= 65535 && s.length === 1) { direct[code] = s.charCodeAt(0) + 1; codes.delete(code); }
  }
  const substitute = reverse[fallback.charCodeAt(0)] - 1;
  function encode(text) {
    const dest = Buffer.allocUnsafe(text.length * 4);
    let pos = 0;
    for (let i = 0; i < text.length;) {
      const point = text.codePointAt(i);
      let code;
      if (point > 65535) {
        code = output.get(text.slice(i, i + 2)) ?? -1;
        i += 2;
      } else {
        code = reverse[point] - 1;
        if (pairs.size && pairs.has(text[i]) && i + 1 < text.length) {
          const combined = output.get(text.slice(i, i + 2));
          if (combined !== undefined) { code = combined; i++; }
        }
        i++;
      }
      if (code === -1 && ranges && point >= 128 && (point < 0xd800 || point > 0xdfff)) {
        const n = translate(point, ranges.uChars, ranges.gbChars);
        dest[pos++] = 129 + Math.floor(n / 12600);
        dest[pos++] = 48 + Math.floor(n / 1260) % 10;
        dest[pos++] = 129 + Math.floor(n / 10) % 126;
        dest[pos++] = 48 + n % 10;
        continue;
      }
      if (code === -1) code = substitute === -1 ? 63 : substitute;
      if (code > 0xffffff) dest[pos++] = code >>> 24;
      if (code > 0xffff) dest[pos++] = code >>> 16;
      if (code > 255) dest[pos++] = code >>> 8;
      dest[pos++] = code;
    }
    return dest.subarray(0, pos);
  }

  function decoder() {
    let rest;
    function read(bytes, finish) {
      if (rest) { bytes = Buffer.concat([rest, bytes]); rest = undefined; }
      let result = '', i = 0;
      while (i < bytes.length) {
        const first = bytes[i];
        if (direct[first]) { result += String.fromCharCode(direct[first] - 1); i++; continue; }
        const pair = first * 256 + bytes[i + 1];
        if (direct[pair]) { result += String.fromCharCode(direct[pair] - 1); i += 2; continue; }
        let code = first, next = i + 1;
        const gb = ranges && first >= 129 && first <= 254 && bytes[next] >= 48 && bytes[next] <= 57;
        if (gb) {
          const third = bytes[i + 2], fourth = bytes[i + 3];
          if (!finish && (third === undefined || (third >= 129 && third <= 254 && fourth === undefined))) break;
          if (third >= 129 && third <= 254 && fourth >= 48 && fourth <= 57) {
            const n = (first - 129) * 12600 + (bytes[next] - 48) * 1260 + (third - 129) * 10 + fourth - 48;
            const point = translate(n, ranges.gbChars, ranges.uChars);
            result += codes.get(bytes.readUInt32BE(i)) ?? (point > 0x10ffff ? missing : String.fromCodePoint(point));
            i += 4;
            continue;
          }
        }
        while (leads.has(code) && next < bytes.length) code = code * 256 + bytes[next++];
        if (leads.has(code) && !finish) break;
        const item = codes.get(code);
        // Invalid trails can be valid starts. Consume only the rejected lead.
        if (item === undefined) { result += missing; i++; }
        else { result += item; i = next; }
      }
      if (i < bytes.length) rest = Buffer.from(bytes.subarray(i));
      return result;
    }
    return {write: b => read(b, false), end: () => rest ? read(Buffer.alloc(0), true) : ''};
  }
  return { encode, decoder, pairs };
};
