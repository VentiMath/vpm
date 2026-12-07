'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const {AsyncResource} = require('node:async_hooks');
const first = require('vee-first');
const active = new WeakMap();

function isFinished(message) {
  const socket = message.socket, ended = message.writableEnded;
  const output = typeof ended === 'boolean' ? ended : message.finished;
  if (typeof output === 'boolean') return Boolean(output || (socket && !socket.writable));
  if (typeof message.complete !== 'boolean') return undefined;
  return Boolean(message.upgrade || !socket || !socket.readable || (message.complete && !message.readable));
}

// A linked queue avoids copying callback lists. Every registration owns its
// AsyncResource; a completion owns the two event races and the delayed socket.
class Completion {
  constructor(message) {
    this.message = message;
    this.head = this.tail = null;
    this.messageWatch = this.socketWatch = null;
    this.closed = this.hasSocket = false;
    this.done = error => this.finish(error);
    this.socketReady = socket => this.watchSocket(socket);
  }

  enqueue(listener) {
    const item = {listener, resource:new AsyncResource('von-finished', {requireManualDestroy:true}), next:null};
    if (this.tail) this.tail.next = item;
    else this.head = item;
    this.tail = item;
  }

  watchSocket(socket) {
    if (this.closed || this.hasSocket) return;
    this.hasSocket = true;
    try {
      this.message.removeListener('socket', this.socketReady);
      const handle = first([[socket, 'error', 'close']], this.done);
      if (this.closed) handle.cancel();
      else this.socketWatch = handle;
    } catch (error) { this.abort(error); }
  }

  start() {
    try {
      const handle = first([[this.message, 'end', 'finish']], this.done);
      if (this.closed) { handle.cancel(); return; }
      this.messageWatch = handle;
      const socket = this.message.socket;
      if (socket) this.watchSocket(socket);
      else {
        this.message.on('socket', this.socketReady);
        // Registration hooks run before insertion and can assign or finish.
        if (this.closed) this.message.removeListener('socket', this.socketReady);
        else if (this.message.socket) this.watchSocket(this.message.socket);
      }
    } catch (error) { this.abort(error); }
  }

  detach() {
    const message = this.message;
    if (active.get(message) === this) active.delete(message);
    const handles = [this.messageWatch, this.socketWatch];
    this.messageWatch = this.socketWatch = null;
    let failed = false, failure;
    for (const handle of handles) {
      try { if (handle) handle.cancel(); }
      catch (error) { if (!failed) { failed = true; failure = error; } }
    }
    try { message.removeListener('socket', this.socketReady); }
    catch (error) { if (!failed) { failed = true; failure = error; } }
    if (failed) throw failure;
  }

  finish(error) {
    if (this.closed) return;
    this.closed = true;
    const queue = this.head;
    this.head = this.tail = null;
    try {
      this.detach();
      for (let item = queue; item; item = item.next) {
        item.resource.runInAsyncScope(item.listener, null, error, this.message);
      }
    } finally { destroy(queue); }
  }

  abort(error) {
    if (!this.closed) {
      this.closed = true;
      const queue = this.head;
      this.head = this.tail = null;
      try { this.detach(); } catch { /* Keep the original registration error. */ }
      finally { destroy(queue); }
    }
    throw error;
  }
}

function destroy(queue) {
  for (let item = queue; item; item = item.next) item.resource.emitDestroy();
}

function onFinished(message, listener) {
  if (typeof listener !== 'function') throw new TypeError('listener must be a function');
  if (isFinished(message) !== false) {
    setImmediate(listener, null, message);
    return message;
  }
  let completion = active.get(message);
  if (completion) completion.enqueue(listener);
  else {
    completion = new Completion(message);
    completion.enqueue(listener);
    active.set(message, completion);
    completion.start();
  }
  return message;
}
module.exports = onFinished;
onFinished.isFinished = isFinished;
