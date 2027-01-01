'use strict';
const {accessSync, constants} = require('node:fs');
const {isAbsolute, resolve} = require('node:path');
const {Root, common} = require('vprotobufjs');

// JSON imports stay literal so bundlers can locate the additional well-known types.
const schemas = {
  api: require('vprotobufjs/google/protobuf/api.json'),
  descriptor: require('vprotobufjs/google/protobuf/descriptor.json'),
  source_context: require('vprotobufjs/google/protobuf/source_context.json'),
  type: require('vprotobufjs/google/protobuf/type.json'),
};
for (const key of Object.keys(schemas)) {
  common(key, schemas[key].nested.google.nested.protobuf.nested);
}

exports.fileRoot = function fileRoot(options) {
  const root = new Root();
  const directories = options?.includeDirs;
  if (directories == null) return root;
  if (!Array.isArray(directories)) throw new TypeError('The includeDirs option must be an array');

  const relative = root.resolvePath.bind(root);
  root.resolvePath = (parent, request) => {
    if (isAbsolute(request)) return request;
    for (const directory of directories) {
      const candidate = resolve(directory, request);
      try {
        accessSync(candidate, constants.R_OK);
        return candidate;
      } catch (error) {
        if (!['ENOENT','ENOTDIR','EACCES','EPERM'].includes(error.code)) throw error;
      }
    }
    process.emitWarning(request + ' not found in any of the include paths ' + directories);
    return relative(parent, request);
  };
  return root;
};
