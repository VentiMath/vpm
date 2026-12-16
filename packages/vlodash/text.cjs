'use strict';
const latin = {
  Æ: 'Ae', æ: 'ae', Œ: 'Oe', œ: 'oe', Ð: 'D', ð: 'd', Ø: 'O', ø: 'o', Þ: 'Th',
  þ: 'th', ß: 'ss', Đ: 'D', đ: 'd', Ħ: 'H', ħ: 'h', ı: 'i', Ĳ: 'IJ', ĳ: 'ij',
  ĸ: 'k', Ŀ: 'L', ŀ: 'l', Ł: 'L', ł: 'l', ŉ: "'n", Ŋ: 'N', ŋ: 'n', Ŧ: 'T',
  ŧ: 't', ſ: 's'
};
// Normalize the small Latin range once, keeping non-Latin scripts intact.
let letters;
function deburr(value) {
  const text = String(value ?? '');
  const first = text.search(/[\u00c0-\u017f\u0300-\u036f\u20d0-\u20ff\ufe20-\ufe2f]/);
  if (first < 0) return text;
  if (!letters) {
    letters = Array.from({ length: 192 }, (_, n) => {
      const ch = String.fromCharCode(192 + n);
      return latin[ch] ?? ch.normalize('NFD')[0];
    });
  }
  let output = text.slice(0, first);
  for (let i = first; i < text.length; i++) {
    const n = text.charCodeAt(i);
    if (n >= 192 && n < 384) output += letters[n - 192];
    else if (n < 0x300 || !/[\u0300-\u036f\u20d0-\u20ff\ufe20-\ufe2f]/.test(text[i])) output += text[i];
  }
  return output;
}
let segmenter;
function truncate(value, options = {}) {
  const text = String(value ?? '');
  const limit = options.length === undefined ? 30 : Math.max(0, Math.trunc(options.length) || 0);
  if (text.length <= limit) return text;
  const suffix = options.omission === undefined ? '...' : String(options.omission);
  if (!/[^\x20-\x7e]/.test(text + suffix)) return text.slice(0, Math.max(0, limit - suffix.length)) + suffix;
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const offsets = [];
  // Stop at the first overflowing grapheme even for a long mail body.
  for (const part of segmenter.segment(text)) {
    offsets.push(part.index);
    if (offsets.length > limit) {
      let keep = limit;
      for (const unused of segmenter.segment(suffix)) if (--keep <= 0) break;
      return text.slice(0, offsets[Math.max(0, keep)]) + suffix;
    }
  }
  return text;
}
let next = 0;
function uniqueId(prefix) { return String(prefix ?? '') + ++next; }
module.exports = { deburr, truncate, uniqueId };
