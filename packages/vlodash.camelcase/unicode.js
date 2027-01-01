'use strict';

// Fold just the two Latin blocks in the identifier contract. Normalizing
// the whole string would also rewrite unrelated scripts and symbols.
const spelling = {
  Æ:'Ae', æ:'ae', Œ:'Oe', œ:'oe', Þ:'Th', þ:'th', ß:'ss', ſ:'ss',
  Ð:'D', ð:'d', Ø:'O', ø:'o', Đ:'D', đ:'d', Ħ:'H', ħ:'h', ı:'i',
  Ĳ:'IJ', ĳ:'ij', ĸ:'k', Ŀ:'L', ŀ:'l', Ł:'L', ł:'l', ŉ:'n',
  Ŋ:'N', ŋ:'n', Ŧ:'T', ŧ:'t'
};
function fold(ch) {
  return ch.charCodeAt(0) > 383 || ch === "'" ? '' : spelling[ch] ?? ch.normalize('NFD')[0];
}
const accents = /['\u2019\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u017f\u0300-\u036f\u20d0-\u20f0\ufe20-\ufe23]/g;
const boundary = /[\x00-\x2f\x3a-\x40\x5b-\x60\x7b-\xbf×÷\u1680\u180e\u2000-\u206f\u3000\ufeff]/;
const END = 0, SMALL = 1, CAPITAL = 2, OTHER = 3, DIGIT = 4, SYMBOL = 5, INVALID = 6;
function kind(s,i) {
  const c = s.charCodeAt(i);
  if (c >= 97 && c <= 122) return SMALL;
  if (c >= 65 && c <= 90) return CAPITAL;
  if (c >= 48 && c <= 57) return DIGIT;
  if (c < 192 || i >= s.length || boundary.test(s[i])) return END;
  if (c >= 0xd800 && c <= 0xdfff) return s.codePointAt(i) > 65535 ? SYMBOL : INVALID;
  if (c >= 0x2700 && c <= 0x27bf) return SYMBOL;
  return OTHER;
}

function symbolEnd(text, start) {
  let i = start;
  for (;;) {
    const code = text.codePointAt(i);
    i += code > 65535 ? 2 : 1;
    if (code >= 0x1f1e6 && code <= 0x1f1ff) {
      const next = text.codePointAt(i);
      if (next >= 0x1f1e6 && next <= 0x1f1ff) i += 2;
    }
    if (text[i] === '\ufe0f' || text[i] === '\ufe0e') i++;
    const modifier = text.codePointAt(i);
    if (modifier >= 0x1f3fb && modifier <= 0x1f3ff) i += 2;
    if (text[i] !== '\u200d' || i + 1 >= text.length || kind(text,i+1) === INVALID) return i;
    i++;
  }
}

// A non-Latin BMP letter may continue either an acronym or a lowercase
// word. Resolve its role before lowercasing so context-sensitive case
// conversion (for example Greek final sigma) sees the original word.
function wordEnd(text, start, first) {
  let i = start;
  if (first === DIGIT) {
    while (kind(text, ++i) === DIGIT) {}
    return i;
  }
  if (first === SYMBOL) return symbolEnd(text, i);
  if (first !== SMALL) {
    let split = start;
    while (true) {
      const here = kind(text,i);
      if (here !== CAPITAL && here !== OTHER) {
        if (here === END) return i;
        break;
      }
      if (here === CAPITAL && (kind(text,i+1) === SMALL || kind(text,i+1) === OTHER)) split = i;
      i++;
    }
    if (split > start) return split;
  }
  i = start + (first === CAPITAL ? 1 : 0);
  while (kind(text,i) === SMALL || kind(text,i) === OTHER) i++;
  if (i > start + 1 || first !== CAPITAL) return i;
  while (kind(text,i) === CAPITAL) i++;
  return i;
}

module.exports = function unicode(input) {
  const text = input.replace(accents, fold);
  let result = '';
  for (let pos=0; pos<text.length;) {
    const first = kind(text,pos);
    if (first === END || first === INVALID) { pos++; continue; }
    const end = wordEnd(text,pos,first);
    const word = text.slice(pos,end).toLowerCase();
    if (!result) result = word;
    else if (first !== SYMBOL) result += word[0].toUpperCase() + word.slice(1);
    else {
      // Two adjacent skin-tone modifiers split at the capitalization
      // boundary even though both were read as one symbol token.
      const a = word.codePointAt(0), b = word.codePointAt(2);
      const paired = a >= 0x1f3fb && a <= 0x1f3ff && b >= 0x1f3fb && b <= 0x1f3ff;
      result += paired ? word : word.toUpperCase();
    }
    pos = end;
  }
  return result;
};
