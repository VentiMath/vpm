'use strict';
// Independent lookup, response planning and delivery coordinator. Built-in
// filesystem/stream primitives do the I/O; dependencies resolve to VPM packages.
const fs = require('node:fs');
const path = require('node:path');
const { Stream } = require('node:stream');
const { ServerResponse } = require('node:http');
const configure = require('./options.cjs');
const { httpDate, trimOWS, validStrong, matchesStrong } = require('./conditions.cjs');
const createError = require('vhttp-errors');
const debug = require('vdebug')('send');
const encode = require('vencodeurl/legacy');
const escape = require('vescape-html');
const etag = require('vetag/legacy');
const fresh = require('vfresh/legacy');
const mime = require('vmime-types');
const finished = require('von-finished');
const range = require('vrange-parser/legacy');
const statuses = require('vstatuses/legacy');

const contentHeaders = ['Content-Encoding', 'Content-Language', 'Content-Length', 'Content-Range', 'Content-Type'];
const unframe = response => { response.removeHeader('Transfer-Encoding'); response.removeHeader('Trailer'); };

class Delivery extends Stream {
  constructor(request, pathname, options) {
    super();
    if (!request || typeof request !== 'object' || !request.headers) throw new TypeError('req must be an HTTP request');
    if (typeof pathname !== 'string') throw new TypeError('path must be a string');
    this.req = request;
    this.path = pathname;
    this._settings = configure(options);
    this.options = this._settings.options;
    this._phase = 'idle';
    this._reported = false;
    this._reader = null;
  }

  _stopped() {
    return this._reported || this._phase === 'finished' || this.res?.writableEnded || this.res?.destroyed ||
      this.req.aborted || this.req.socket?.destroyed;
  }

  pipe(response) {
    if (this.res) throw new Error('a send stream can only be piped once');
    this.res = response;
    if (this._stopped()) return response;
    this._phase = 'lookup';
    const stop = () => {
      this._phase = 'finished';
      const reader = this._reader;
      if (reader) { reader.unpipe(response); reader.destroy(); }
      response.removeListener('finish', stop); response.removeListener('close', stop); response.removeListener('error', stop);
    };
    // Native responses report completion and disconnect on their own events.
    // Structural/custom HTTP/1 responses retain the socket-aware fallback.
    // HTTP/2 HEAD's compatibility socket may already be non-writable.
    if (response instanceof ServerResponse || this.req.httpVersionMajor >= 2) {
      response.once('finish', stop); response.once('close', stop); response.once('error', stop);
    } else finished(response, stop);
    if (response.headersSent) { this.headersAlreadySent(); return response; }
    let decoded;
    try { decoded = decodeURIComponent(this.path); } catch { this.error(400); return response; }
    if (decoded.includes('\0')) { this.error(400); return response; }
    const root = this._settings.root;
    // Normalize only root-relative paths before checking traversal. Without a
    // root, parent components remain forbidden even if resolution would be safe.
    const relative = root !== null && decoded ? path.normalize('.' + path.sep + decoded) : decoded;
    if (configure.parent.test(relative)) { this.error(403); return response; }
    const filename = root === null ? path.resolve(relative) : path.join(root, relative);
    // _lookup checks every candidate before I/O, including the exact path.
    if (this._settings.index.length && this.hasTrailingSlash()) this.sendIndex(filename);
    else this.sendFile(filename);
    return response;
  }

  _allowed(filename) {
    const { root, dotfiles } = this._settings;
    const relative = root === null ? filename : path.relative(root, filename);
    if (root !== null && (path.isAbsolute(relative) || configure.parent.test(relative))) {
      this.error(403); return false;
    }
    if (dotfiles !== 'allow' && relative.split(path.sep).some(part => part.length > 1 && part[0] === '.')) {
      this.error(dotfiles === 'deny' ? 403 : 404); return false;
    }
    return true;
  }

  // One ordered lookup queue handles both indexes and extension fallback.
  // Only the first exact-path lookup may redirect a directory.
  _lookup(candidates, exact, previousError) {
    let cursor = 0;
    const advance = error => {
      if (this._stopped()) return;
      if (cursor === candidates.length) {
        if (error) this.onStatError(error); else this.error(404);
        return;
      }
      const filename = candidates[cursor++];
      if (!this._allowed(filename)) return;
      fs.stat(filename, (failure, stat) => {
        if (this._stopped()) return;
        if (failure) {
          if (!exact) { advance(failure); return; }
          if (failure.code === 'ENOENT' && !path.extname(filename) && !filename.endsWith(path.sep))
            this._lookup(this._settings.extensions.map(suffix => filename + '.' + suffix), false, failure);
          else this.onStatError(failure);
          return;
        }
        if (exact && stat.isDirectory()) { this.redirect(filename); return; }
        if (!stat.isFile() || filename.endsWith(path.sep)) {
          if (exact) this.error(404); else advance();
          return;
        }
        this.emit('file', filename, stat);
        this.send(filename, stat);
      });
    };
    advance(previousError);
  }

  sendFile(filename) { this._lookup([filename], true); }
  sendIndex(directory) { this._lookup(this._settings.index.map(name => path.join(directory, name)), false); }

  send(filename, stat) {
    if (this._stopped()) return;
    const response = this.res;
    if (response.headersSent) { this.headersAlreadySent(); return; }
    if (!Number.isSafeInteger(stat.size) || stat.size < 0) { this.error(500); return; }
    this._phase = 'headers';
    debug('pipe "%s"', filename);
    this.setHeader(filename, stat);
    if (this._stopped()) return;
    if (response.headersSent) { this.headersAlreadySent(); return; }
    this.type(filename);
    if (this.isCachable() && !['CONNECT', 'OPTIONS', 'TRACE'].includes(this.req.method) && this.isConditionalGET()) {
      if (this.isPreconditionFailure()) { this.error(412); return; }
      if (this.req.method === 'GET' || this.req.method === 'HEAD') {
        if (this.isFresh()) { this.notModified(); return; }
      } else if (fresh({'if-none-match': this.req.headers['if-none-match']}, this._validators())) {
        this.error(412); return;
      }
    }
    const window = this._window(stat.size);
    if (!window) return;
    unframe(response);
    response.setHeader('Content-Length', window.length);
    if (this.req.method === 'HEAD') { response.end(); return; }
    if (!window.length) { response.end(); this.emit('end'); return; }
    this.stream(filename, {start: window.offset, end: window.offset + window.length - 1, highWaterMark: this.options.highWaterMark});
  }

  _window(size) {
    const response = this.res, request = this.req;
    let offset = this.options.start ?? 0;
    let length = Math.max(0, size - offset);
    if (this.options.end !== undefined) length = Math.min(length, this.options.end - offset + 1);
    response.removeHeader('Content-Range');
    const value = request.headers.range;
    if (this._settings.acceptRanges && request.method === 'GET' && response.statusCode === 200 &&
        typeof value === 'string' && /^[ \t]*bytes=/i.test(value) && this.isRangeFresh()) {
      const ranges = range(length, value, {combine: true});
      if (ranges === -1) {
        const contentRange = 'bytes */' + length;
        // A custom error handler inherits the same header as upstream, as well
        // as metadata for middleware that clears/rebuilds the response.
        response.setHeader('Content-Range', contentRange);
        this.error(416, {headers: {'Content-Range': contentRange}});
        return null;
      }
      if (ranges !== -2 && ranges.length === 1) {
        const part = ranges[0];
        response.statusCode = 206;
        response.setHeader('Content-Range', `bytes ${part.start}-${part.end}/${length}`);
        offset += part.start;
        length = part.end - part.start + 1;
      }
    }
    return {offset, length};
  }

  stream(filename, options) {
    if (this._stopped()) return;
    let reader;
    try { reader = fs.createReadStream(filename, options); } catch (error) { this.onStatError(error); return; }
    this._phase = 'streaming';
    this._reader = reader;
    const response = this.res;
    let reachedEnd = false;
    reader.on('error', error => {
      reader.unpipe(response); reader.destroy();
      if (!this._stopped()) this.onStatError(error);
    });
    reader.once('end', () => {
      reachedEnd = true;
      if (this._stopped()) return;
      if (options && reader.bytesRead !== options.end - options.start + 1) {
        this.error(500, new Error('file changed length during transfer')); return;
      }
      this.emit('end');
    });
    reader.once('close', () => {
      if (this._reader === reader) this._reader = null;
      if (!reachedEnd && !this._stopped()) this.error(500, new Error('file stream closed before ending'));
    });
    this.emit('stream', reader);
    if (this._stopped() || reader.destroyed) { reader.destroy(); return; }
    reader.pipe(response);
  }

  error(status, cause) {
    if (this._reported) return;
    this._reported = true;
    if (this._reader) { this._reader.unpipe(this.res); this._reader.destroy(); }
    const error = cause instanceof Error ? createError(status, cause, {expose: false}) : createError(status, ...(cause ? [cause] : []));
    if (this.listenerCount('error')) { this.emit('error', error); return; }
    const response = this.res;
    if (this._phase === 'finished' || response.destroyed || response.writableEnded) return;
    if (response.headersSent) { response.destroy(); return; }
    for (const name of response.getHeaderNames()) response.removeHeader(name);
    for (const [name, value] of Object.entries(error.headers || {})) response.setHeader(name, value);
    response.statusCode = error.status;
    this._html('Error', escape(statuses.message[error.status] || String(error.status)));
  }

  _html(title, body) {
    const response = this.res;
    const html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n</head>\n<body>\n<pre>${body}</pre>\n</body>\n</html>\n`;
    unframe(response);
    response.removeHeader('Content-Encoding'); response.removeHeader('Content-Language');
    response.setHeader('Content-Type', 'text/html; charset=UTF-8');
    response.setHeader('Content-Length', Buffer.byteLength(html));
    response.setHeader('Content-Security-Policy', "default-src 'none'");
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.end(this.req.method === 'HEAD' ? undefined : html);
  }

  redirect(filename) {
    if (this._stopped()) return;
    if (this.res.headersSent) { this.headersAlreadySent(); return; }
    if (this.listenerCount('directory')) { this.emit('directory', this.res, filename); return; }
    if (this.hasTrailingSlash()) { this.error(403); return; }
    const location = encode((this.path + '/').replace(/^\/+/, '/'));
    this.res.removeHeader('Content-Range');
    this.res.statusCode = 301;
    this.res.setHeader('Location', location);
    this._html('Redirecting', 'Redirecting to ' + escape(location));
  }

  hasTrailingSlash() { return this.path.endsWith('/'); }
  headersAlreadySent() { this.error(500, new Error("Can't set headers after they are sent.")); }
  onStatError(error) { this.error(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG'].includes(error.code) ? 404 : 500, error); }
  isCachable() { const code = this.res.statusCode; return code >= 200 && code < 300 || code === 304; }
  isConditionalGET() {
    const headers = this.req.headers;
    return headers['if-match'] !== undefined || headers['if-unmodified-since'] !== undefined ||
      headers['if-none-match'] !== undefined || headers['if-modified-since'] !== undefined;
  }
  _validators() { return {etag: this.res.getHeader('ETag'), 'last-modified': this.res.getHeader('Last-Modified')}; }
  isFresh() {
    const headers = this.req.headers;
    return fresh({'cache-control': headers['cache-control'], 'if-none-match': headers['if-none-match'],
      'if-modified-since': headers['if-none-match'] === undefined ? headers['if-modified-since'] : undefined}, this._validators());
  }
  isPreconditionFailure() {
    const value = this.req.headers['if-match'];
    if (value !== undefined) return !matchesStrong(value, this.res.getHeader('ETag'));
    const unmodified = httpDate(this.req.headers['if-unmodified-since']);
    const modified = httpDate(this.res.getHeader('Last-Modified'));
    return Number.isFinite(unmodified) && Number.isFinite(modified) && modified > unmodified;
  }
  isRangeFresh() {
    const value = this.req.headers['if-range'];
    if (value === undefined) return true;
    if (typeof value !== 'string') return false;
    const condition = trimOWS(value), tag = this.res.getHeader('ETag');
    if (condition.includes('"')) return validStrong(condition) && validStrong(tag) && condition === tag;
    const date = httpDate(condition);
    return Number.isFinite(date) && date === httpDate(this.res.getHeader('Last-Modified'));
  }
  removeContentHeaderFields() { for (const name of contentHeaders) this.res.removeHeader(name); }
  notModified() { this.removeContentHeaderFields(); unframe(this.res); this.res.statusCode = 304; this.res.end(); }
  type(filename) { if (!this.res.getHeader('Content-Type')) this.res.setHeader('Content-Type', mime.contentType(path.extname(filename)) || 'application/octet-stream'); }
  setHeader(filename, stat) {
    this.emit('headers', this.res, filename, stat);
    if (this._stopped() || this.res.headersSent) return;
    const values = this._settings, response = this.res;
    if (values.acceptRanges && !response.getHeader('Accept-Ranges')) response.setHeader('Accept-Ranges', 'bytes');
    if (values.cacheControl && !response.getHeader('Cache-Control'))
      response.setHeader('Cache-Control', 'public, max-age=' + Math.floor(values.age / 1000) + (values.immutable ? ', immutable' : ''));
    if (values.lastModified && !response.getHeader('Last-Modified')) response.setHeader('Last-Modified', stat.mtime.toUTCString());
    if (values.etag && !response.getHeader('ETag')) response.setHeader('ETag', etag(stat));
  }
}

module.exports = function send(request, pathname, options) { return new Delivery(request, pathname, options); };
