'use strict';
const {Root, Type, Enum, Namespace, Service} = require('vprotobufjs');
const {FileDescriptorSet, FileDescriptorProto} = require('vprotobufjs/ext/descriptor');
const {fileRoot} = require('./util');
const alias = require('vlodash.camelcase');

exports.Long = require('vlong');
exports.IdempotencyLevel = Object.fromEntries(
  ['IDEMPOTENCY_UNKNOWN', 'NO_SIDE_EFFECTS', 'IDEMPOTENT'].map(key => [key, key])
);
exports.isAnyExtension = value => value != null && Object(value) === value &&
  typeof value['@type'] === 'string';

const descriptorView = {
  defaults: true, json: true, oneofs: true, bytes: String, enums: String, longs: String,
};

function describe(value) {
  return value.$type.toObject(value, descriptorView);
}

function attributes(method) {
  const extra = [];
  const fields = new Map([
    ['deprecated', false], ['idempotency_level', 'IDEMPOTENCY_UNKNOWN'],
    ['uninterpreted_option', extra],
  ]);
  for (const group of method.parsedOptions ?? []) {
    for (const [key, value] of Object.entries(group)) {
      if (key === 'uninterpreted_option') extra.push(value);
      else fields.set(key, value);
    }
  }
  return Object.fromEntries(fields);
}

// One schema load owns its encoded files and compiled codecs. Each public
// use of a type gets a fresh, editable description of the message.
class Definitions {
  constructor(root, conversion) {
    this.conversion = conversion;
    this.factories = new Map();
    this.messages = new Map();
    this.files = [];
    root.resolveAll();
    for (const file of root.toDescriptor('proto3').file) {
      this.index(file.package || '', file.messageType);
      const bytes = FileDescriptorProto.encode(file).finish();
      this.files.push(Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes));
    }
  }

  index(parent, children) {
    for (const message of children ?? []) {
      const key = parent + '.' + message.name;
      this.messages.set(key, message);
      if (message.nestedType?.length) this.index(key, message.nestedType);
    }
  }

  makeFactory(message) {
    const reflection = this.messages.get(message.fullName) ?? message.toDescriptor('proto3');
    const conversion = this.conversion;
    const fileDescriptorProtos = this.files;
    function serialize(input) {
      if (Array.isArray(input)) {
        throw new TypeError('Failed to serialize message: expected object with ' +
          message.name + ' structure, got array instead');
      }
      const encoded = message.encode(message.fromObject(input)).finish();
      return Buffer.isBuffer(encoded) ? encoded : Buffer.from(encoded);
    }
    function deserialize(data) {
      return message.toObject(message.decode(data), conversion);
    }
    return () => ({
      format: 'Protocol Buffer 3 DescriptorProto',
      type: describe(reflection), fileDescriptorProtos, serialize, deserialize,
    });
  }

  message(type) {
    let factory = this.factories.get(type);
    if (!factory) {
      factory = this.makeFactory(type);
      this.factories.set(type, factory);
    }
    return factory();
  }

  service(service) {
    const prefix = '/' + qualified(service) + '/';
    return Object.fromEntries(service.methodsArray.map(rpc => {
      const requestType = this.message(rpc.resolvedRequestType);
      const responseType = this.message(rpc.resolvedResponseType);
      return [rpc.name, {
        path: prefix + rpc.name,
        originalName: alias(rpc.name),
        requestType, responseType,
        requestSerialize: requestType.serialize, requestDeserialize: requestType.deserialize,
        responseSerialize: responseType.serialize, responseDeserialize: responseType.deserialize,
        requestStream: Boolean(rpc.requestStream), responseStream: Boolean(rpc.responseStream),
        options: attributes(rpc),
      }];
    }));
  }

  // Nested messages belong to their enclosing descriptor, not the package index.
  *entries(namespace) {
    for (const member of namespace.nestedArray) {
      if (member instanceof Type) yield [qualified(member), this.message(member)];
      else if (member instanceof Enum) yield [qualified(member), {
        format: 'Protocol Buffer 3 EnumDescriptorProto',
        type: describe(member.toDescriptor('proto3')), fileDescriptorProtos: this.files,
      }];
      else if (member instanceof Service) yield [qualified(member), this.service(member)];
      else if (member instanceof Namespace) yield* this.entries(member);
    }
  }
}

function qualified(member) {
  return member.fullName.slice(1);
}

function bind(root, options = {}) {
  return Object.fromEntries(new Definitions(root, options).entries(root));
}

exports.load = async (paths, options = {}) => bind(await fileRoot(options).load(paths, options), options);
exports.loadSync = (paths, options = {}) => bind(fileRoot(options).loadSync(paths, options), options);
exports.fromJSON = (schema, options) => bind(Root.fromJSON(schema), options);

function importSet(set, options) {
  return bind(Root.fromDescriptor(set), options);
}
exports.loadFileDescriptorSetFromObject = (object, options) =>
  importSet(FileDescriptorSet.fromObject(object), options);
exports.loadFileDescriptorSetFromBuffer = (input, options) =>
  importSet(FileDescriptorSet.decode(input), options);
