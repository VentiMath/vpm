'use strict';
// Honor browser-like Node hosts as well as the package's browser export condition.
const browserHost = typeof process === 'undefined' || process.type === 'renderer' || process.browser === true || process.__nwjs;
module.exports = browserHost ? require('./browser.js') : require('./node.js');
