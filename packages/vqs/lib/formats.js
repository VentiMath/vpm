'use strict';

const plus = value => String(value).replaceAll('%20', '+');
module.exports = Object.freeze({
  default: 'RFC3986',
  RFC3986: 'RFC3986',
  RFC1738: 'RFC1738',
  WHATWG: 'WHATWG',
  formatters: Object.freeze({ RFC3986: String, RFC1738: plus, WHATWG: plus }),
});
