'use strict';

// Service and retry tables are Google protocol data. Only the document
// service is bound here. Administration uses a different transport contract.
const {firestore: service} = require('../lib/services');
const defaults = require('../v1/firestore_client_config.json');
const version = require('../package.json').version;
const schema = () => require('../protos/protos.json');

function route(gax, spec, request, options) {
  if (!spec.routing) return options;
  const params = {};
  if (Array.isArray(spec.routing)) {
    for (const [param, field] of spec.routing)
      params[param] = field.split('.').reduce((v, key) => v?.[key], request) ?? '';
  } else {
    for (const [pattern, key] of spec.routing.regex) {
      const match = pattern.exec(request[spec.routing.from] ?? '');
      if (match) params[key] = match.groups[key];
    }
  }
  const extra = options?.otherArgs;
  return {...options, otherArgs:{...extra, headers:{
    ...extra?.headers, 'x-goog-request-params':gax.routingHeader.fromParams(params),
  }}};
}

class FirestoreClient {
  static get servicePath() { return 'firestore.googleapis.com'; }
  static get apiEndpoint() { return this.servicePath; }
  static get scopes() { return [...service.scopes]; }
  static get port() { return 443; }
  #module;
  #transport;
  #options;
  #settings;
  #calls = new Map();
  #pending;
  #closing;

  constructor(options = {}, gax = require('vgoogle-gax')) {
    this.universeDomain = options.universeDomain ?? 'googleapis.com';
    const host = 'firestore.' + this.universeDomain;
    this.apiEndpoint = options.servicePath || options.apiEndpoint || host;
    const opts = {...options, servicePath:this.apiEndpoint, port:options.port ?? 443, numericEnums:true};
    if (this.apiEndpoint !== host && !opts.scopes) opts.scopes = FirestoreClient.scopes;
    const rest = Boolean(opts.fallback);
    this.#module = rest && gax.fallback !== true ? gax.fallback : gax;
    this.#options = opts;
    this.#transport = new this.#module.GrpcClient(opts);
    this.auth = this.#transport.auth;
    this.auth.useJWTAccessWithScope = true;
    this.auth.defaultServicePath = host;
    if (this.apiEndpoint === host) this.auth.defaultScopes = FirestoreClient.scopes;
    const header = [
      'gax/' + this.#module.version, 'gapic/' + version, 'gl-node/' + process.versions.node,
      (rest ? 'rest/' : 'grpc/') + this.#transport.grpcVersion,
    ];
    if (options.libName && options.libVersion) header.push(options.libName+'/'+options.libVersion);
    this.#settings = this.#transport.constructSettings(service.service, defaults, options.clientConfig,
      {'x-goog-api-client':header.join(' ')}, options.enableTelemetryTracing);
  }

  getProjectId(callback) { return this.auth.getProjectId(callback); }
  initialize() {
    if (this.#closing) return Promise.reject(new Error('Firestore client is closed'));
    if (!this.#pending) {
      this.#pending = Promise.resolve().then(() => {
        const tree = this.#transport.loadProtoJSON(schema());
        const target = this.#options.fallback ? tree.lookupService(service.service)
          : service.service.split('.').reduce((value, part) => value[part], tree);
        return this.#transport.createStub(target, this.#options);
      });
    }
    return this.#pending;
  }
  close() {
    return this.#closing ??= this.#pending
      ? this.#pending.then(stub => stub.close(), () => undefined)
      : Promise.resolve();
  }

  #make(spec) {
    const {name, kind} = spec;
    const gax = this.#module;
    const rest = Boolean(this.#options.fallback);
    if (kind === 'bidi' && rest) throw new Error(name + ' requires a gRPC client');
    let descriptor;
    if (kind === 'paged') descriptor = new gax.PageDescriptor('pageToken','nextPageToken',spec.resources);
    if (kind === 'server' || kind === 'bidi') descriptor = new gax.StreamDescriptor(
      kind === 'server' ? gax.StreamType.SERVER_STREAMING : gax.StreamType.BIDI_STREAMING, rest);
    const ready = this.initialize().then(stub => stub[name].bind(stub));
    const call = gax.createApiCall(ready, this.#settings[name], descriptor);
    const invoke = (request, options, callback) =>
      call(request, route(gax,spec,request,options), callback);
    return {invoke, descriptor};
  }
  invoke(spec, request = {}, options, callback, mode) {
    if (this.#closing) throw new Error('Firestore client is closed');
    if (!this.#calls.has(spec.name)) this.#calls.set(spec.name,this.#make(spec));
    const {invoke,descriptor} = this.#calls.get(spec.name);
    if (mode) return descriptor[mode](invoke,request,options);
    if (spec.kind === 'bidi') return invoke(undefined,request);
    if (typeof options === 'function') return invoke(request,undefined,options);
    return invoke(request,options,callback);
  }
}

for (const spec of service.methods) {
  const define = (suffix, mode) => Object.defineProperty(FirestoreClient.prototype, spec.name+suffix, {
    configurable:true, writable:true, value(request,options,callback) {
      return this.invoke(spec,request,options,callback,mode);
    },
  });
  define('');
  if (spec.kind === 'paged') {
    define('Async','asyncIterate');
    define('Stream','createStream');
  }
}

// Expose the document message constructors from reflection. Avoid shipping
// a second generated JS implementation of all administrative message types.
let messages;
function documentTypes() {
  if (!messages) {
    const gax = require('vgoogle-gax');
    const root = gax.protobufFromJSON(schema());
    const v1 = Object.create(null);
    for (const type of root.lookup('google.firestore.v1').nestedArray) {
      if (type instanceof gax.protobuf.Type) v1[type.name] = type.ctor;
      else if (type instanceof gax.protobuf.Enum) v1[type.name] = type.values;
    }
    messages = {google:{firestore:{v1}}};
  }
  return messages;
}
exports.FirestoreClient = FirestoreClient;
exports.v1 = {FirestoreClient};
Object.defineProperty(exports, 'protos', {enumerable:true,get:documentTypes});
