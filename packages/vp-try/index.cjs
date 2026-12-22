"use strict";
const invoke = Promise.try.bind(Promise);
invoke.default = invoke;
module.exports = invoke;
