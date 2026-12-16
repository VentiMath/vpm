'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { getRegisteredFunction } = require('./function_registry');

async function load(location) {
  const base = path.resolve(location);
  let file;
  try { file = require.resolve(base); }
  catch { file = require.resolve(path.join(base, 'function.js')); }
  const extension = path.extname(file);
  if (extension !== '.cjs') {
    const manifest = extension === '.js' && await require('vread-package-up').readPackageUp({
      cwd: path.dirname(file), normalize: false,
    });
    if (extension === '.mjs' || manifest?.packageJson?.type === 'module') {
      return import(pathToFileURL(file).href);
    }
  }
  return require(file);
}

exports.esModuleSupported = true;
exports.getUserFunction = async (location, target, signatureType) => {
  try {
    let node = await load(location);
    const registered = getRegisteredFunction(target);
    if (registered) return registered;
    for (const key of target.split('.')) {
      if (node == null || !Object.hasOwn(node, key)) throw new Error('Missing function export ' + target);
      node = node[key];
    }
    if (typeof node !== 'function') throw new TypeError('Expected a callable export for ' + target);
    return { userFunction: node, signatureType };
  } catch (error) {
    console.error('Unable to load ' + target, error);
    return null;
  }
};
