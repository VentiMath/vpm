'use strict';
const { alpha } = require('vmui-system');

// A channel variable follows scheme changes without relative-color syntax.
// Use ordinary rgba/hsla when the theme gives us a concrete palette.
function tint(color, opacity, channel) {
  if (channel && typeof color === 'string' && color.startsWith('var(')) {
    return 'rgba(' + channel + ' / ' + opacity + ')';
  }
  if (typeof opacity === 'number' && /^(?:#|rgba?\(|hsla?\()/i.test(color) && !color.includes('var(')) {
    try { return alpha(color, opacity); } catch { /* an authored CSS expression */ }
  }
  // currentColor and arbitrary custom properties have no known RGB channels.
  return 'rgb(from ' + color + ' r g b / ' + opacity + ')';
}
function sum(a,b) {
  return typeof a === 'number' && typeof b === 'number' ? a+b : 'calc(' + a + ' + ' + b + ')';
}
module.exports = { tint, sum };
