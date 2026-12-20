"use strict";
const { Upload, StorageError } = require("./upload.cjs");
const serviceName = "vfirebase-storage";
const settings = new WeakMap();
function invalid(message) {
  throw new StorageError("invalid-argument", message);
}
function bucketName(value) {
  if (!value) return "";
  const bucket = value.replace(/^gs:\/\//i, "").replace(/\/$/, "");
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(bucket))
    throw new StorageError("invalid-url", "Invalid bucket");
  return bucket;
}
class Client {
  constructor(app, bucket) {
    Object.defineProperty(this, "app", { value: app, enumerable: true });
    this.maxUploadRetryTime = 600000;
    settings.set(this, {
      bucket: bucketName(bucket ?? app.options.storageBucket),
      origin: "https://firebasestorage.googleapis.com",
      tasks: new Set(),
      closed: false,
    });
  }
  async _delete() {
    const cfg = settings.get(this);
    cfg.closed = true;
    for (const task of cfg.tasks) task.close();
  }
}
// Register only on the caller's app. Firebase owns the service lifetime and
// the late-bound Auth and App Check providers, even across mixed SDK builds.
function getStorage(app, bucket) {
  const container = app?.container;
  if (!container) invalid("Pass the initialized Firebase app");
  if (app.isDeleted) throw new StorageError("app-deleted");
  const provider = container.getProvider(serviceName);
  if (!provider.isComponentSet()) {
    container.addComponent({
      name: serviceName,
      type: "PRIVATE",
      multipleInstances: true,
      instantiationMode: "LAZY",
      serviceProps: {},
      onInstanceCreated: null,
      instanceFactory: (_, options) =>
        new Client(app, options.instanceIdentifier),
    });
  }
  return provider.getImmediate({ identifier: bucket });
}
function connectStorageEmulator(storage, host, port, options = {}) {
  const cfg = settings.get(storage);
  if (
    !cfg ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    (!/^[a-z0-9.-]+$/i.test(host) && host !== "::1")
  )
    invalid("Invalid emulator endpoint");
  if (cfg.tasks.size) invalid("An upload is already running");
  if (
    options.mockUserToken !== undefined &&
    typeof options.mockUserToken !== "string"
  )
    invalid("Expected a token string");
  cfg.origin = new URL(
    `http://${host === "::1" ? "[::1]" : host}:${port}`,
  ).origin;
  cfg.token = options.mockUserToken;
}
class Location {
  constructor(storage, bucket, fullPath) {
    if (!bucket) throw new StorageError("no-default-bucket");
    this.storage = storage;
    this.bucket = bucket;
    this.fullPath = fullPath;
    Object.freeze(this);
  }
  get name() {
    return this.fullPath.slice(this.fullPath.lastIndexOf("/") + 1);
  }
  get root() {
    return new Location(this.storage, this.bucket, "");
  }
  get parent() {
    return this.fullPath
      ? new Location(
          this.storage,
          this.bucket,
          this.fullPath.substring(0, this.fullPath.lastIndexOf("/")),
        )
      : null;
  }
  toString() {
    return `gs://${this.bucket}/${this.fullPath}`;
  }
}
function ref(base, path = "") {
  const child = base instanceof Location;
  const storage = child ? base.storage : base;
  const cfg = settings.get(storage);
  if (!cfg || typeof path !== "string")
    invalid("Expected a storage service or reference and a path");
  if (/^[a-z]+:\/\//i.test(path)) {
    if (child) invalid("Child paths must be relative");
    const gs = /^gs:\/\/([^/]+)\/?(.*)$/i.exec(path);
    if (gs)
      return new Location(storage, bucketName(gs[1]), gs[2].replace(/\/$/, ""));
    const http =
      /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/([^/]+)\/o(?:\/([^?#]*))?/i.exec(
        path,
      );
    if (http) {
      try {
        return new Location(
          storage,
          bucketName(http[1]),
          decodeURIComponent(http[2] || ""),
        );
      } catch {
        throw new StorageError("invalid-url");
      }
    }
    throw new StorageError("invalid-url");
  }
  const suffix = path.replace(/^\/+|\/+$/g, "").replace(/\/{2,}/g, "/");
  const parent = child ? base.fullPath : "";
  return new Location(
    storage,
    child ? base.bucket : cfg.bucket,
    parent && suffix ? parent + "/" + suffix : parent || suffix,
  );
}
function uploadBytesResumable(target, data, metadata) {
  if (!(target instanceof Location)) invalid("Expected a storage reference");
  if (!target.fullPath) throw new StorageError("invalid-root-operation");
  const config = settings.get(target.storage);
  if (config.closed) throw new StorageError("app-deleted");
  return new Upload(target, config, data, metadata);
}
module.exports = {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytesResumable,
  StorageError,
};
