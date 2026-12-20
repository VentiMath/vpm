"use strict";
const unit = 256 * 1024;
class StorageError extends Error {
  constructor(code, detail = "Upload failed", status = 0) {
    super(`Firebase Storage: ${detail} (storage/${code})`);
    this.name = "FirebaseError";
    this.code = "storage/" + code;
    this.status = status;
  }
}
function failure(status) {
  const code =
    {
      401: "unauthenticated",
      403: "unauthorized",
      404: "object-not-found",
      412: "retry-limit-exceeded",
      402: "quota-exceeded",
    }[status] || "unknown";
  return new StorageError(code, "Storage request failed", status);
}
function check(ok) {
  if (!ok) throw new StorageError("unknown", "Unexpected upload response");
}
function asFile(data) {
  if (data instanceof Blob) return data;
  if (data instanceof ArrayBuffer || data instanceof Uint8Array)
    return new Blob([data]);
  throw new StorageError(
    "invalid-argument",
    "Expected File, Blob, Uint8Array or ArrayBuffer",
  );
}
function properties(ref, file, meta) {
  const contentType =
    meta?.contentType || file.type || "application/octet-stream";
  if (typeof contentType !== "string" || /[\x00-\x1f\x7f]/.test(contentType))
    throw new StorageError("invalid-argument", "Invalid content type");
  const json = { name: ref.fullPath, contentType };
  for (const key of [
    "cacheControl",
    "contentLanguage",
    "contentEncoding",
    "contentDisposition",
    "md5Hash",
  ])
    if (meta?.[key] != null) json[key] = meta[key];
  if (meta?.customMetadata) json.metadata = { ...meta.customMetadata };
  return json;
}
function multipart(file, resource) {
  const boundary = Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
    x.toString(16).padStart(8, "0"),
  ).join("");
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=utf-8\r\n\r\n${JSON.stringify(resource)}\r\n--${boundary}\r\nContent-Type: ${resource.contentType}\r\n\r\n`,
    file,
    `\r\n--${boundary}--`,
  ]);
  return [
    {
      "X-Goog-Upload-Protocol": "multipart",
      "Content-Type": "multipart/related; boundary=" + boundary,
    },
    body,
  ];
}
async function auth(app, token) {
  const get = (name) =>
    app.container.getProvider(name).getImmediate({ optional: true });
  const [user, checkToken] = await Promise.all([
    token === undefined ? get("auth-internal")?.getToken() : null,
    get("app-check-internal")?.getToken(),
  ]);
  const headers = {
    "X-Firebase-Storage-Version": "webjs/vfirebase-storage-0.14.7",
  };
  const id = token ?? user?.accessToken;
  if (id) headers.Authorization = "Firebase " + id;
  if (checkToken?.token) headers["X-Firebase-AppCheck"] = checkToken.token;
  if (app.options.appId) headers["X-Firebase-GMPID"] = app.options.appId;
  return headers;
}
class Upload {
  #ref;
  #cfg;
  #file;
  #resource;
  #meta;
  #total;
  #session;
  #sent = 0;
  #offered = 0;
  #next = unit;
  #state = "running";
  #controller;
  #listeners = new Set();
  #result;
  #settle;
  #error;
  constructor(ref, cfg, data, metadata) {
    this.#ref = ref;
    this.#cfg = cfg;
    this.#file = asFile(data);
    this.#total = this.#file.size;
    this.#resource = properties(ref, this.#file, metadata);
    this.#meta = { ...metadata, contentType: this.#resource.contentType };
    this.#result = new Promise((resolve, reject) => {
      this.#settle = { resolve, reject };
    });
    this.#result.catch(() => {}); // Observers can be used without awaiting.
    cfg.tasks.add(this);
    this.#start();
  }
  get snapshot() {
    return {
      ref: this.#ref,
      task: this,
      bytesTransferred: this.#sent,
      totalBytes: this.#total,
      state: this.#state,
      metadata: this.#meta,
    };
  }
  then(ok, fail) {
    return this.#result.then(ok, fail);
  }
  catch(fail) {
    return this.#result.catch(fail);
  }
  on(event, listener, error, complete) {
    if (event !== "state_changed") throw new StorageError("invalid-argument");
    if (arguments.length === 1)
      return (...handlers) => this.on(event, ...handlers);
    const observer =
      listener && typeof listener === "object"
        ? listener
        : { next: listener, error, complete };
    const entry = { observer, active: true };
    if (this.#settle) this.#listeners.add(entry);
    this.#notify(entry, this.snapshot);
    return () => {
      entry.active = false;
      this.#listeners.delete(entry);
    };
  }
  #notify(entry, snapshot) {
    queueMicrotask(() => {
      if (!entry.active) return;
      const o = entry.observer;
      if (snapshot.state === "success") o.complete?.();
      else if (snapshot.state === "canceled" || snapshot.state === "error")
        o.error?.(this.#error);
      else o.next?.(snapshot);
    });
  }
  #emit() {
    const snap = this.snapshot;
    for (const entry of this.#listeners) this.#notify(entry, snap);
  }
  #finish(error) {
    if (!this.#settle) return;
    if (!error) {
      this.#sent = this.#total;
      this.#emit();
    }
    this.#state = error
      ? error.code === "storage/canceled"
        ? "canceled"
        : "error"
      : "success";
    this.#error = error;
    this.#cfg.tasks.delete(this);
    this.#file = null;
    this.#session = null;
    if (error) this.#settle.reject(error);
    else this.#settle.resolve(this.snapshot);
    this.#settle = null;
    this.#controller.abort();
    this.#emit();
    this.#listeners.clear();
  }
  cancel() {
    if (!this.#settle) return false;
    this.#finish(new StorageError("canceled"));
    return true;
  }
  close() {
    this.#finish(new StorageError("app-deleted"));
  }
  pause() {
    if (this.#state !== "running") return false;
    this.#state = "paused";
    this.#controller.abort();
    this.#emit();
    return true;
  }
  resume() {
    if (this.#state !== "paused") return false;
    this.#state = "running";
    this.#emit();
    this.#start();
    return true;
  }
  #start() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    this.#run(signal).catch((error) => {
      if (!signal.aborted)
        this.#finish(
          error instanceof StorageError ? error : new StorageError("unknown"),
        );
    });
  }
  async #run(signal) {
    const { bucket, fullPath, storage } = this.#ref;
    const endpoint = `${this.#cfg.origin}/v0/b/${encodeURIComponent(bucket)}/o?name=${encodeURIComponent(fullPath)}`;
    const limit = storage.maxUploadRetryTime;
    if (!Number.isFinite(limit) || limit < 0)
      throw new StorageError("invalid-argument");
    let query = !!this.#session,
      delay = 500,
      remaining = limit;
    while (!signal.aborted) {
      const headers = await auth(storage.app, this.#cfg.token);
      if (signal.aborted) return;
      const phase = this.#session
        ? query
          ? "query"
          : "chunk"
        : this.#total <= unit
          ? "multipart"
          : "start";
      let body,
        end = this.#sent;
      if (phase === "multipart") {
        const [extra, bytes] = multipart(this.#file, this.#resource);
        Object.assign(headers, extra);
        body = bytes;
      } else if (phase === "start") {
        headers["X-Goog-Upload-Protocol"] = "resumable";
        headers["X-Goog-Upload-Command"] = "start";
        headers["X-Goog-Upload-Header-Content-Length"] = String(this.#total);
        headers["X-Goog-Upload-Header-Content-Type"] =
          this.#resource.contentType;
        headers["Content-Type"] = "application/json; charset=utf-8";
        body = JSON.stringify(this.#resource);
      } else if (phase === "query") {
        headers["X-Goog-Upload-Command"] = "query";
      } else {
        end = Math.min(this.#total, this.#sent + this.#next);
        headers["X-Goog-Upload-Command"] =
          end === this.#total ? "upload, finalize" : "upload";
        headers["X-Goog-Upload-Offset"] = String(this.#sent);
        this.#offered = end;
        body = this.#file.slice(this.#sent, end);
      }
      let response, text;
      // Bound a stalled transfer as well as the time spent backing off.
      const request = new AbortController();
      const stop = () => request.abort();
      signal.addEventListener("abort", stop, { once: true });
      const timeout = setTimeout(
        stop,
        Math.min(120000, Math.max(1000, remaining)),
      );
      try {
        response = await fetch(this.#session || endpoint, {
          method: "POST",
          headers,
          body,
          signal: request.signal,
          redirect: "manual",
        });
        text = await response.text();
      } catch {
        if (signal.aborted) return;
        response = null;
      } finally {
        clearTimeout(timeout);
        signal.removeEventListener("abort", stop);
      }
      if (signal.aborted) return;
      if (
        !response ||
        response.status >= 500 ||
        [408, 429].includes(response.status)
      ) {
        // A lost response can mean the chunk already landed. Never guess the offset.
        if (request.signal.aborted || remaining < delay)
          throw new StorageError("retry-limit-exceeded");
        remaining -= delay;
        await new Promise((resolve) => {
          const stop = () => {
            clearTimeout(id);
            signal.removeEventListener("abort", stop);
            resolve();
          };
          const id = setTimeout(stop, delay);
          signal.addEventListener("abort", stop, { once: true });
        });
        delay = Math.min(30000, delay * 2);
        query = !!this.#session;
        this.#next = unit;
        continue;
      }
      if (!response.ok) throw failure(response.status);
      const status = response.headers.get("X-Goog-Upload-Status");
      if (phase === "start") {
        const location = response.headers.get("X-Goog-Upload-URL");
        check(status === "active" && location);
        const url = new URL(location);
        check(
          url.origin === this.#cfg.origin && !url.username && !url.password,
        );
        this.#session = url.href;
      } else if (phase === "query" && status === "active") {
        const raw = response.headers.get("X-Goog-Upload-Size-Received");
        check(
          raw !== null &&
            /^\d+$/.test(raw) &&
            Number(raw) >= this.#sent &&
            Number(raw) <= this.#offered,
        );
        this.#sent = Number(raw);
        this.#emit();
        query = false;
      } else if (phase === "chunk" && end < this.#total) {
        check(status === "active");
        this.#sent = end;
        this.#next = Math.min(this.#next * 2, 8 * 1024 * 1024);
        this.#emit();
      } else {
        check(phase === "multipart" || status === "final");
        const resource = JSON.parse(text);
        check(
          resource.bucket === bucket &&
            resource.name === fullPath &&
            String(resource.size) === String(this.#total),
        );
        const { metadata: customMetadata, ...rest } = resource;
        this.#meta = {
          ...rest,
          customMetadata,
          fullPath,
          name: this.#ref.name,
          size: this.#total,
          ref: this.#ref,
        };
        this.#finish();
        return;
      }
    }
  }
}
module.exports = { StorageError, Upload };
