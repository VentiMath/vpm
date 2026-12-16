'use strict';
const SignatureType = Object.freeze(['http', 'event', 'cloudevent']);
module.exports = { SignatureType, isValidSignatureType: value => SignatureType.includes(value) };
