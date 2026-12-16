'use strict';

const context = require('./async_local_storage');
const labelsKey = 'logging.googleapis.com/labels';
const spanKey = 'logging.googleapis.com/spanId';
const installed = new WeakSet();

function splitArgs([first, second]) {
  if (typeof first === 'function') return { cb: first };
  return Buffer.isEncoding(first) ? { encoding: first, cb: second } : {};
}

function getModifiedData(data, encoding, stderr = false, invocation = context.getCurrentContext()) {
  if (!invocation) return data;
  const text = ArrayBuffer.isView(data)
    ? Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString()
    : Buffer.from(data, encoding).toString();
  let record;
  try { record = JSON.parse(text.replace(/\x1b\[[\d;]*m/g, '')); } catch {}
  const structured = record && typeof record === 'object' && !Array.isArray(record);
  if (!structured) record = { message: text };
  const metadata = record[labelsKey];
  const labels = metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata : {};
  labels.execution_id = invocation.executionId;
  record[labelsKey] = labels;
  if (invocation.spanId) record[spanKey] ??= invocation.spanId;
  if (structured && stderr) record.severity ??= 'ERROR';
  return JSON.stringify(record) + '\n';
}

function loggingHandlerAddExecutionContext() {
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write;
    if (installed.has(write)) continue;
    function withContext(chunk, ...args) {
      const invocation = context.getCurrentContext();
      if (!invocation) return Reflect.apply(write, this, [chunk, ...args]);
      const { encoding, cb } = splitArgs(args);
      return Reflect.apply(write, this, [getModifiedData(chunk, encoding, stream === process.stderr, invocation), 'utf8', cb]);
    }
    installed.add(withContext);
    stream.write = withContext;
  }
}

function sendCrashResponse({ err, res, callback, silent, statusHeader = 'crash', statusOverride = 500 }) {
  if (!silent) console.error(err?.stack ?? err);
  if (res && !res.headersSent && !res.destroyed) {
    res.set('x-google-status', statusHeader);
    if (process.env.NODE_ENV === 'production') res.sendStatus(statusOverride);
    else res.status(statusOverride).send(String(err?.message ?? err));
  }
  callback?.();
}

module.exports = { getModifiedData, splitArgs, loggingHandlerAddExecutionContext, sendCrashResponse,
  EXECUTION_CONTEXT_LABELS_KEY: labelsKey, EXECUTION_CONTEXT_SPAN_ID_KEY: spanKey };
