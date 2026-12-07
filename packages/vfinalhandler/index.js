'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const debug = require('vdebug')('finalhandler');
const finished = require('von-finished');
const {prepare, send} = require('./response.cjs');

// A terminal callback owns exactly one response plan. Reporting later errors is
// independent of that ownership: Express still needs its error logger called.
class Terminal {
  constructor(request, response, options) {
    this.request = request;
    this.response = response;
    this.environment = options?.env || process.env.NODE_ENV || 'development';
    this.report = options?.onerror;
    if (this.report != null && typeof this.report !== 'function') throw new TypeError('onerror must be a function');
    this.claimed = false;
    this.plan = null;
  }

  accept(error) {
    if (this.claimed) { this.notify(error); return; }
    if (!error && this.response.headersSent) { debug('cannot 404 after headers sent'); return; }
    this.claimed = true;
    this.plan = prepare(this.request, this.response, error, this.environment);
    debug('default %s', this.plan.status);
    this.notify(error);
    if (!this.available()) { this.plan = null; return; }
    if (finished.isFinished(this.request)) this.deliver();
    else {
      this.request.unpipe();
      finished(this.request, error => this.deliver(error));
      this.request.resume();
    }
  }

  notify(error) {
    if (error && this.report) setImmediate(this.report, error, this.request, this.response);
  }

  available() {
    const response = this.response, request = this.request;
    if (response.writableEnded || response.destroyed || request.aborted || request.socket?.destroyed) return false;
    if (!response.headersSent) return true;
    debug('cannot %d after headers sent', this.plan.status);
    if (this.plan.error) request.socket?.destroy();
    return false;
  }

  deliver(drainError) {
    const plan = this.plan;
    try { if (!drainError && this.available()) send(this.request, this.response, plan); }
    finally { this.plan = null; }
  }
}

module.exports = function finalhandler(request, response, options) {
  const terminal = new Terminal(request, response, options);
  return error => terminal.accept(error);
};
