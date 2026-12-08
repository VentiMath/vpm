"use strict";
const { ServerResponse } = require("node:http");
const path = require("node:path");
const disposition = require("vcontent-disposition"),
  mime = require("vmime-types"),
  cookie = require("vcookie");
const statuses = require("vstatuses/legacy"),
  vary = require("vvary/legacy"),
  encode = require("vencodeurl/legacy"),
  escape = require("vescape-html");
const sign = require("vcookie-signature").sign,
  createError = require("vhttp-errors"),
  send = require("vsend");
const finished = require("von-finished"),
  deprecate = require("vdepd")("express"),
  utils = require("./utils");
const response = (module.exports = Object.create(ServerResponse.prototype));
response.status = function (code) {
  if (!Number.isInteger(code))
    throw new TypeError(
      `Invalid status code: ${JSON.stringify(code)}. Status code must be an integer.`,
    );
  if (code < 100 || code > 999)
    throw new RangeError(
      `Invalid status code: ${JSON.stringify(code)}. Status code must be greater than 99 and less than 1000.`,
    );
  this.statusCode = code;
  return this;
};
response.get = function (name) {
  return this.getHeader(name);
};
response.header = response.set = function (name, value) {
  if (arguments.length === 1) {
    for (const key of Object.keys(name)) this.set(key, name[key]);
    return this;
  }
  value = Array.isArray(value) ? value.map(String) : String(value);
  if (name.toLowerCase() === "content-type") {
    if (Array.isArray(value))
      throw new TypeError("Content-Type cannot be set to an Array");
    if (!utils.isUtf8ContentType(value)) value = mime.contentType(value);
  }
  this.setHeader(name, value);
  return this;
};
response.append = function (name, value) {
  const prior = this.get(name);
  return this.set(name, prior ? [].concat(prior, value) : value);
};
response.type = response.contentType = function (type) {
  return this.set(
    "Content-Type",
    type.includes("/")
      ? type
      : mime.contentType(type) || "application/octet-stream",
  );
};
response.links = function (links) {
  const pieces = [];
  if (this.get("Link")) pieces.push(this.get("Link"));
  for (const name of Object.keys(links))
    for (const url of [].concat(links[name]))
      pieces.push(`<${url}>; rel="${name}"`);
  return this.set("Link", pieces.join(", "));
};
response.vary = function (field) {
  vary(this, field);
  return this;
};
response.location = function (url) {
  return this.set("Location", encode(url));
};
response.send = function (value) {
  let body = value,
    encoding;
  if (typeof body === "string") {
    encoding = "utf8";
    this.set(
      "Content-Type",
      utils.setCharset(this.get("Content-Type") || "text/html", "utf-8"),
    );
  } else if (body === null) body = "";
  else if (ArrayBuffer.isView(body)) {
    if (!Buffer.isBuffer(body))
      body = Buffer.from(body.buffer, body.byteOffset, body.byteLength);
    if (!this.get("Content-Type")) this.type("bin");
  } else if (
    typeof body === "object" ||
    typeof body === "number" ||
    typeof body === "boolean"
  )
    return this.json(body);
  const generator = this.app.get("etag fn"),
    tag = !this.get("ETag") && typeof generator === "function";
  let length;
  if (body !== undefined) {
    // Custom generators receive the historical Buffer form. Built-in VPM
    // generators can hash short strings directly without a second allocation.
    if (
      !Buffer.isBuffer(body) &&
      !(
        body.length < 1000 &&
        (!tag || generator === utils.etag || generator === utils.wetag)
      )
    ) {
      body = Buffer.from(body, encoding);
      encoding = undefined;
    }
    length = Buffer.isBuffer(body)
      ? body.length
      : Buffer.byteLength(body, encoding);
    if (!this.get("Transfer-Encoding")) this.set("Content-Length", length);
  }
  if (this.get("Transfer-Encoding")) this.removeHeader("Content-Length");
  if (tag && length !== undefined) {
    const value = generator(body, encoding);
    if (value) this.set("ETag", value);
  }
  if (this.req.fresh) this.statusCode = 304;
  if (this.statusCode === 204 || this.statusCode === 304) {
    for (const name of [
      "Content-Type",
      "Content-Length",
      "Transfer-Encoding",
      "Trailer",
    ])
      this.removeHeader(name);
    body = "";
  } else if (this.statusCode === 205) {
    this.set("Content-Length", 0);
    this.removeHeader("Transfer-Encoding");
    this.removeHeader("Trailer");
    body = "";
  }
  if (this.req.method === "HEAD") this.end();
  else this.end(body, encoding);
  return this;
};
function stringify(app, value) {
  let text = JSON.stringify(
    value,
    app.get("json replacer"),
    app.get("json spaces"),
  );
  if (app.get("json escape") && typeof text === "string")
    text = text.replace(
      /[<>&]/g,
      (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
    );
  return text;
}
response.json = function (value) {
  const text = stringify(this.app, value);
  if (!this.get("Content-Type")) this.set("Content-Type", "application/json");
  return this.send(text);
};
response.jsonp = function (value) {
  let text = stringify(this.app, value),
    name = this.req.query[this.app.get("jsonp callback name")];
  if (!this.get("Content-Type"))
    this.set({
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "application/json",
    });
  if (Array.isArray(name)) name = name[0];
  if (typeof name === "string" && name.length) {
    this.set({
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "text/javascript",
    });
    name = name.replace(/[^\w$.[\]]/g, "");
    text =
      text === undefined
        ? ""
        : text.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    text =
      "/**/ typeof " + name + " === 'function' && " + name + "(" + text + ");";
  }
  return this.send(text);
};
response.sendStatus = function (code) {
  return this.status(code)
    .type("txt")
    .send(statuses.message[code] || String(code));
};
response.format = function (choices) {
  const keys = Object.keys(choices).filter((key) => key !== "default"),
    req = this.req,
    next = req.next;
  const selected = keys.length && req.accepts(keys);
  this.vary("Accept");
  if (selected) {
    this.set("Content-Type", utils.normalizeType(selected).value);
    choices[selected](req, this, next);
  } else if (Object.hasOwn(choices, "default") && choices.default)
    choices.default(req, this, next);
  else
    next(
      createError(406, {
        types: utils.normalizeTypes(keys).map((type) => type.value),
      }),
    );
  return this;
};
response.cookie = function (name, value, options) {
  const opts = { ...options };
  if (opts.signed && !this.req.secret)
    throw new Error('cookieParser("secret") required for signed cookies');
  let text =
    typeof value === "object" ? "j:" + JSON.stringify(value) : String(value);
  if (opts.signed) text = "s:" + sign(text, this.req.secret);
  if (opts.maxAge != null) {
    const milliseconds = Number(opts.maxAge);
    if (!Number.isNaN(milliseconds)) {
      opts.expires = new Date(Date.now() + milliseconds);
      opts.maxAge = Math.floor(milliseconds / 1000);
    }
  }
  opts.path ??= "/";
  return this.append("Set-Cookie", cookie.serialize(name, text, opts));
};
response.clearCookie = function (name, options) {
  const opts = { path: "/", ...options, expires: new Date(1) };
  delete opts.maxAge;
  return this.cookie(name, "", opts);
};
response.attachment = function (filename) {
  const name = filename === undefined ? undefined : path.basename(filename);
  if (name) this.type(path.extname(name));
  return this.set("Content-Disposition", disposition.create(name));
};
response.redirect = function (code, url) {
  if (arguments.length < 2) {
    url = code;
    code = 302;
  }
  if (!url) deprecate("Provide a url argument");
  if (typeof url !== "string") deprecate("Url must be a string");
  if (typeof code !== "number") deprecate("Status must be a number");
  const target = this.location(url).get("Location"),
    label = statuses.message[code];
  let body;
  this.format({
    text() {
      body = label + ". Redirecting to " + target;
    },
    html() {
      body =
        "<!DOCTYPE html><head><title>" +
        label +
        "</title></head><body><p>" +
        label +
        ". Redirecting to " +
        escape(target) +
        "</p></body>";
    },
    default() {
      body = "";
    },
  });
  this.status(code);
  this.removeHeader("Transfer-Encoding");
  this.removeHeader("Trailer");
  if (code === 204 || code === 304) {
    this.removeHeader("Content-Type");
    this.removeHeader("Content-Length");
    body = "";
  } else {
    if (code === 205) body = "";
    this.set("Content-Length", Buffer.byteLength(body));
  }
  this.end(this.req.method === "HEAD" ? undefined : body);
};
response.render = function (name, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  this.req.app.render(
    name,
    { ...options, _locals: this.locals },
    callback ||
      ((error, text) => (error ? this.req.next(error) : this.send(text))),
  );
};
response.sendFile = function (filename, options, callback) {
  if (!filename)
    throw new TypeError("path argument is required to res.sendFile");
  if (typeof filename !== "string")
    throw new TypeError("path must be a string to res.sendFile");
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  const opts = { ...options, etag: this.app.enabled("etag") };
  if (!opts.root && !path.isAbsolute(filename))
    throw new TypeError(
      "path must be absolute or specify root to res.sendFile",
    );
  if (opts.headers)
    opts.headers = Object.fromEntries(
      Object.entries(opts.headers).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.slice() : value,
      ]),
    );
  transfer(this, send(this.req, encodeURI(filename), opts), opts, (error) => {
    if (callback) return callback(error);
    if (error?.code === "EISDIR") return this.req.next();
    if (error && error.code !== "ECONNABORTED" && error.syscall !== "write")
      this.req.next(error);
  });
};
response.download = function (filename, name, options, callback) {
  if (typeof name === "function") {
    callback = name;
    name = undefined;
    options = undefined;
  } else if (typeof options === "function") {
    callback = options;
    options = undefined;
  }
  if (name && typeof name === "object") {
    options = name;
    name = undefined;
  }
  const headers = {
    "Content-Disposition": disposition.create(path.basename(name || filename)),
  };
  for (const [key, value] of Object.entries(options?.headers || {}))
    if (key.toLowerCase() !== "content-disposition") headers[key] = value;
  return this.sendFile(
    options?.root ? filename : path.resolve(filename),
    { ...options, headers },
    callback,
  );
};
function transfer(response, file, options, callback) {
  let complete = false,
    streaming;
  const finish = (error) => {
    if (complete) return;
    complete = true;
    callback(error);
  };
  const abort = () =>
    finish(
      Object.assign(new Error("Request aborted"), { code: "ECONNABORTED" }),
    );
  file.on("directory", () =>
    finish(Object.assign(new Error("EISDIR, read"), { code: "EISDIR" })),
  );
  file.on("error", finish);
  file.on("end", () => finish());
  file.on("file", () => {
    streaming = false;
  });
  file.on("stream", () => {
    streaming = true;
  });
  if (options.headers)
    file.on("headers", (res) => {
      for (const key of Object.keys(options.headers))
        res.setHeader(key, options.headers[key]);
    });
  finished(response, (error) => {
    if (error?.code === "ECONNRESET") return abort();
    if (error) return finish(error);
    setImmediate(() => {
      if (!complete) {
        if (streaming === false) finish();
        else abort();
      }
    });
  });
  file.pipe(response);
}
