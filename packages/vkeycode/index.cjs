'use strict';

// Index browser key numbers by group. A key has one canonical name and
// optionally several spellings accepted in shortcut definitions.
const names = Object.create(null);
const codes = Object.create(null);
const aliases = Object.create(null);
const modern = Object.create(null);
function define(number, label, ...other) {
  names[number] = label;
  codes[label] = number;
  for (const alternate of other) codes[alternate] = aliases[alternate] = number;
}
function block(first, labels) {
  labels.forEach((label, i) => define(first + i, label));
}
for (let digit = 0; digit < 10; digit++) {
  define(48 + digit, String(digit));
  define(96 + digit, 'numpad ' + digit);
}
block(65, Array.from('abcdefghijklmnopqrstuvwxyz'));
block(112, Array.from({ length: 12 }, (_, i) => 'f' + (i + 1)));
block(106, ['numpad *', 'numpad +']);
block(109, ['numpad -', 'numpad .', 'numpad /']);
block(186, Array.from(';=,-./`'));
block(219, ['[', '\\', ']', "'"]);
block(144, ['num lock', 'scroll lock']);
block(182, ['my computer', 'my calculator']);
block(8, ['backspace', 'tab']);
define(13, 'enter', 'return');
define(16, 'shift', '⇧');
define(17, 'ctrl', 'control', 'ctl', '⌃');
define(18, 'alt', 'option', '⌥');
define(19, 'pause/break', 'break', 'pause');
define(20, 'caps lock', 'caps');
define(27, 'esc', 'escape');
define(32, 'space', 'spacebar', 'spc');
define(33, 'page up', 'pgup');
define(34, 'page down', 'pgdn');
block(35, ['end', 'home', 'left', 'up', 'right', 'down']);
define(45, 'insert', 'ins');
define(46, 'delete', 'del');
define(91, 'left command', 'cmd', 'windows', '⌘');
define(93, 'right command');
codes.command = 91;
Object.assign(modern, {
  ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40,
  PageUp: 33, PageDown: 34, CapsLock: 20, NumLock: 144, ScrollLock: 145,
  Meta: 91, Escape: 27, Esc: 27, ' ': 32
});
// Keep the hot event lookup dense. The public reverse table contains
// only assigned numbers, while every legacy byte has a private slot.
const byNumber = Array.from({ length: 256 }, (_, i) => names[i]);
Object.setPrototypeOf(byNumber, null);
function eventNumber(event) {
  const numeric = event.which || event.keyCode || event.charCode;
  // Do not reinterpret an unknown physical code (notably 229 during IME).
  let number = numeric;
  if (!numeric) {
    const key = event.key;
    if (typeof key === 'string') number = modern[key] ?? codes[key.toLowerCase()];
  }
  if (typeof number !== 'number' || (number === 27 && event.isComposing)) return;
  return number;
}
function keycode(value) {
  if (typeof value === 'number') return byNumber[value];
  if (typeof value === 'string') {
    return codes[value.toLowerCase()] ?? (value.length === 1 ? value.charCodeAt(0) : undefined);
  }
  if (value && typeof value === 'object') return byNumber[eventNumber(value)];
}
function isEventKey(event, expected) {
  if (!event || typeof event !== 'object') return;
  const target = typeof expected === 'string' ? codes[expected.toLowerCase()] : expected;
  return typeof target === 'number' && target === eventNumber(event);
}
Object.freeze(names);
Object.freeze(codes);
module.exports = Object.assign(keycode, {
  codes, code: codes, aliases: Object.freeze(aliases), names, title: names, isEventKey
});
