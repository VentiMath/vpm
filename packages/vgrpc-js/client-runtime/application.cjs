"use strict";
const {
  Client,
  makeClientConstructor,
  loadPackageDefinition,
} = require("./client.cjs");
const { Channel } = require("./channel.cjs"),
  { ChannelCredentials } = require("./credentials.cjs");
const { Metadata } = require("../build/src/metadata"),
  { CallCredentials } = require("../build/src/call-credentials");
// Numeric reverse lookups are part of the gRPC JavaScript API.
function codes(labels, values) {
  const result = {};
  labels.forEach((label, index) => {
    const number = values ? values[index] : index;
    result[label] = number;
    result[number] = label;
  });
  return result;
}
const status = codes([
  "OK", "CANCELLED", "UNKNOWN", "INVALID_ARGUMENT", "DEADLINE_EXCEEDED",
  "NOT_FOUND", "ALREADY_EXISTS", "PERMISSION_DENIED", "RESOURCE_EXHAUSTED",
  "FAILED_PRECONDITION", "ABORTED", "OUT_OF_RANGE", "UNIMPLEMENTED",
  "INTERNAL", "UNAVAILABLE", "DATA_LOSS", "UNAUTHENTICATED",
]);
const logVerbosity = codes(["DEBUG", "INFO", "ERROR", "NONE"]);
const connectivityState = codes(["IDLE", "CONNECTING", "READY", "TRANSIENT_FAILURE", "SHUTDOWN"]);
const compressionAlgorithms = codes(["identity", "deflate", "gzip"]);
const propagate = codes(
  ["DEADLINE", "CENSUS_STATS_CONTEXT", "CENSUS_TRACING_CONTEXT", "CANCELLATION", "DEFAULTS"],
  [1, 2, 4, 8, 65535],
);
const credentials = {
  createInsecure: ChannelCredentials.createInsecure,
  createSsl: ChannelCredentials.createSsl,
  createFromSecureContext: ChannelCredentials.createFromSecureContext,
  createEmpty: CallCredentials.createEmpty,
  createFromMetadataGenerator: CallCredentials.createFromMetadataGenerator,
  createFromGoogleCredential: CallCredentials.createFromGoogleCredential,
  combineCallCredentials: (first, ...rest) =>
    rest.reduce((value, next) => value.compose(next), first),
  combineChannelCredentials: (first, ...rest) =>
    rest.reduce((value, next) => value.compose(next), first),
};
class StatusBuilder {
  withCode(code) {
    this.code = code;
    return this;
  }
  withDetails(details) {
    this.details = details;
    return this;
  }
  withMetadata(metadata) {
    this.metadata = metadata;
    return this;
  }
  build() {
    const result = {};
    for (const key of ["code", "details", "metadata"])
      if (this[key] !== undefined) result[key] = this[key];
    return result;
  }
}
const api = {
  credentials,
  Metadata,
  CallCredentials,
  ChannelCredentials,
  Client,
  Channel,
  makeClientConstructor,
  makeGenericClientConstructor: makeClientConstructor,
  loadPackageDefinition,
  status,
  logVerbosity,
  connectivityState,
  propagate,
  compressionAlgorithms,
  StatusBuilder,
  closeClient: (client) => client.close(),
  waitForClientReady: (client, deadline, callback) =>
    client.waitForReady(deadline, callback),
  getClientChannel: (client) => Client.prototype.getChannel.call(client),
  load() {
    throw Error("Use vgrpc-proto-loader and loadPackageDefinition");
  },
  loadObject() {
    throw Error("Use vgrpc-proto-loader and loadPackageDefinition");
  },
};
module.exports = api;
