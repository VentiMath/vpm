"use strict";
const { eastAsianWidth } = require("vget-east-asian-width");
const nonAscii = /[^\x20-\x7e]/;
const composed =
  /[\p{Mark}\p{Emoji_Modifier}\p{Regional_Indicator}\p{Grapheme_Extend}\u200d\u1100-\u11ff]/u;
// These code units cover common Latin, CJK and emoji labels. A cheap
// first pass lets multi-code-unit clusters use one scanner. More complex
// scripts use the platform grapheme iterator when they contain joiners.
const complexScript =
  /[^\x00-\xff\u0300-\u036f\u200d\u20e3\u2500-\u257f\u3041-\u3096\u30a1-\u30fa\u4e00-\u9fff\uac00-\ud7a3\ud83c-\ud83e\udc00-\udfff\ufe0e\ufe0f]/;
const sequence =
  /(?:\p{Regional_Indicator}{1,2}|\p{Extended_Pictographic}[\ufe0e\ufe0f]?\p{Emoji_Modifier}?(?:\u200d\p{Extended_Pictographic}[\ufe0e\ufe0f]?\p{Emoji_Modifier}?)*|.)[\u0300-\u036f\ufe0e\ufe0f\u20e3\u200d]*/suy;
const emoji = /^\p{Emoji_Presentation}/u;
const asEmoji = /^\p{Emoji}\ufe0f/u;
const mark = /^\p{Mark}/u;
let segmenter;

// Return the first offset after a CSI, OSC hyperlink, or other escaped
// control string. The bytes are part of the slice but occupy no columns.
function afterEscape(text, offset) {
  let i = offset + 1;
  let code = text.charCodeAt(offset);
  if (code === 27) {
    const next = text.charCodeAt(i++);
    if (!(next >= 64 && next <= 95)) return Math.min(i, text.length);
    code = next + 64;
  }
  if (code === 155) {
    while (i < text.length) {
      const c = text.charCodeAt(i++);
      if (c >= 64 && c <= 126) break;
    }
  } else if (
    code === 157 ||
    code === 144 ||
    code === 152 ||
    code === 158 ||
    code === 159
  ) {
    while (i < text.length) {
      const c = text.charCodeAt(i++);
      if (c === 156 || (c === 7 && code === 157)) break;
      if (c === 27 && text.charCodeAt(i) === 92) return i + 1;
    }
  }
  return i;
}

function measure(input, truncate = {}, options = {}) {
  const { limit = Infinity, ellipsis = "", ellipsisWidth } = truncate;
  const {
    regularWidth = 1,
    wideWidth = 2,
    emojiWidth = 2,
    tabWidth = 8,
    controlWidth = 0,
  } = options;
  const plain = !nonAscii.test(input);
  if (plain && input.length * regularWidth <= limit)
    return {
      width: input.length * regularWidth,
      index: input.length,
      truncated: false,
      ellipsed: false,
    };
  const suffix =
    limit === Infinity
      ? 0
      : (ellipsisWidth ??
        (ellipsis ? measure(ellipsis, {}, options).width : 0));
  const available = Math.max(0, limit - suffix);
  if (plain && regularWidth > 0 && Number.isFinite(available)) {
    const index = Math.min(input.length, Math.floor(available / regularWidth));
    return {
      width: index * regularWidth,
      index,
      truncated: true,
      ellipsed: suffix <= limit,
    };
  }
  let width = 0,
    index = 0,
    retained = 0,
    end = 0;
  let clusters;
  if (complexScript.test(input) && composed.test(input)) {
    segmenter ??= new Intl.Segmenter("en", { granularity: "grapheme" });
    clusters = segmenter.segment(input)[Symbol.iterator]();
  }
  while (index < input.length) {
    const cp = input.codePointAt(index);
    let next = index + (cp > 65535 ? 2 : 1);
    let glyph;
    if (clusters) {
      // The escape scanner can jump over several segment boundaries.
      let item;
      do {
        item = clusters.next().value;
      } while (item && item.index < index);
      if (item && item.index === index) {
        glyph = item.segment;
        next = index + glyph.length;
      }
    } else if (cp >= 32 && input.charCodeAt(next) >= 0x300) {
      const tail = input.charCodeAt(next);
      if (
        tail <= 0x36f ||
        tail === 0x200d ||
        tail === 0x20e3 ||
        tail === 0xfe0f ||
        tail === 0xfe0e ||
        (tail === 0xd83c && cp >= 0x2000)
      ) {
        sequence.lastIndex = index;
        if (sequence.test(input)) {
          next = sequence.lastIndex;
          glyph = input.slice(index, next);
        }
      }
    }
    let delta;
    if (
      cp === 27 ||
      cp === 155 ||
      cp === 157 ||
      cp === 144 ||
      cp === 152 ||
      cp === 158 ||
      cp === 159
    ) {
      next = afterEscape(input, index);
      delta = 0;
    } else if (cp === 9) delta = tabWidth;
    else if (cp < 32 || (cp >= 127 && cp <= 159))
      delta = controlWidth * (next - index);
    else if (cp < 127 && !glyph?.includes("\ufe0f")) delta = regularWidth;
    else if (
      (cp >= 0x2500 && cp <= 0x257f) ||
      (cp >= 160 && cp < 0x300 && !glyph)
    )
      delta = regularWidth;
    else if (cp >= 0x1f1e6 && cp <= 0x1f1ff) delta = emojiWidth;
    else if (
      (cp >= 0x3041 && cp <= 0x3096) ||
      (cp >= 0x30a1 && cp <= 0x30fa) ||
      (cp >= 0x4e00 && cp <= 0x9fff) ||
      (cp >= 0xac00 && cp <= 0xd7a3)
    )
      delta = wideWidth;
    else {
      glyph ??= String.fromCodePoint(cp);
      if (mark.test(glyph)) delta = 0;
      else if (emoji.test(glyph) || asEmoji.test(glyph)) delta = emojiWidth;
      else delta = eastAsianWidth(cp) === 2 ? wideWidth : regularWidth;
    }
    width += delta;
    if (width > limit)
      return {
        width: retained,
        index: end,
        truncated: true,
        ellipsed: suffix <= limit,
      };
    index = next;
    // An exact fit needs no suffix. Keep a separate fallback boundary until
    // the first overflow so a tab or a wide glyph cannot create fake space.
    if (width <= available) {
      retained = width;
      end = index;
    }
  }
  return { width, index, truncated: false, ellipsed: false };
}
module.exports = measure;
