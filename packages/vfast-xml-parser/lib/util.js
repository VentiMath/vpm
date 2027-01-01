'use strict';
const criticalProperties = Object.freeze(['__proto__', 'prototype', 'constructor']);
const DANGEROUS_PROPERTY_NAMES = Object.freeze([
  'hasOwnProperty',
  'toString',
  'valueOf',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);
const keys = new Set([...criticalProperties, ...DANGEROUS_PROPERTY_NAMES]);
function check(key, label = 'name') {
  if (typeof key !== 'string') throw new TypeError('Expected a string ' + label);
  if (keys.has(key))
    throw new Error(
      '[SECURITY] Invalid ' +
        label +
        ': "' +
        key +
        '" is a reserved JavaScript keyword that could cause prototype pollution',
    );
  return key;
}
function safe(o, key, attr = false) {
  if (keys.has(key)) {
    if (criticalProperties.includes(key)) return check(key);
    if (!o.onDangerousProperty)
      throw new Error('Invalid ' + (attr ? 'attribute' : 'tag') + ' name: "' + key + '"');
    key = check(o.onDangerousProperty(key));
  }
  if (
    !attr &&
    o.strictReservedNames &&
    [o.textNodeName, o.commentPropName, o.cdataPropName, o.attributesGroupName].includes(key)
  )
    throw new Error('Invalid tag name: ' + key);
  return check(key);
}
module.exports = {criticalProperties, DANGEROUS_PROPERTY_NAMES, check, safe};
