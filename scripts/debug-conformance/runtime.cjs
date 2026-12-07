'use strict';
// Sinon 14 spies expect a data-property method. Bun exposes the same native
// function through a configurable accessor. Materialize it for both controls;
// do not replace its behavior, omit tests or change production code.
const util = require('node:util');
const descriptor = Object.getOwnPropertyDescriptor(util, 'formatWithOptions');
if (descriptor?.get && descriptor.configurable) Object.defineProperty(util, 'formatWithOptions', {
  value: util.formatWithOptions, writable: true, enumerable: descriptor.enumerable, configurable: true,
});
