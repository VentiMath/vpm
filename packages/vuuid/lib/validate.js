'use strict';

const nil = '00000000-0000-0000-0000-000000000000';
const pattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
exports.NIL = nil;
exports.validate = function validate(value) {
  return (
    typeof value === 'string' &&
    value.length === 36 &&
    (value === nil || pattern.test(value))
  );
};
exports.version = function version(value) {
  if (!exports.validate(value)) throw new TypeError('Invalid UUID');
  return Number(value[14]);
};
