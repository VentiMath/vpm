'use strict';

const { sendCrashResponse } = require('./logger');

exports.sendResponse = (result, error, res) => {
  if (error != null) return sendCrashResponse({ err: error, res, statusHeader: 'error' });
  if (result == null) return res.sendStatus(204);
  if (typeof result === 'number') return res.json(result);
  try { return res.send(result); }
  catch (err) {
    if (res.headersSent) throw err;
    console.error('Function result could not be serialized', err);
    res.sendStatus(204);
  }
};

// Only the CLI owns process shutdown. Embedding a test server has no global
// effects. A fatal process error cannot be attributed to the last unrelated
// request in a concurrently serving process.
exports.installShutdown = server => {
  function close() {
    server.close(() => { process.exitCode = 0; });
  }
  function fatal(error) {
    console.error(error);
    process.exitCode = 16;
    server.close();
    server.closeAllConnections();
  }
  const signals = { SIGTERM: close, SIGINT: close, uncaughtException: fatal, unhandledRejection: fatal };
  for (const [event, listener] of Object.entries(signals)) process.once(event, listener);
  server.once('close', () => {
    for (const [event, listener] of Object.entries(signals)) process.off(event, listener);
  });
};
