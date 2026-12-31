'use strict';

// getRandomValues is also available to browsers without randomUUID.
exports.default = function randomBytes() {
  const provider = globalThis.crypto;
  if (typeof provider?.getRandomValues !== 'function') {
    throw new Error(
      'UUID generation needs Web Crypto or a supplied random source',
    );
  }
  return provider.getRandomValues(new Uint8Array(16));
};
