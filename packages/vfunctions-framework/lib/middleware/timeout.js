'use strict';

// Request timeouts are idle timeouts. Node installs its own keep-alive
// timeout before our finish listener runs. Never reset the socket on finish.
exports.timeoutMiddleware = duration => (req, res, next) => {
  if (!(duration > 0)) return next();
  const controller = new AbortController();
  req.abortController = controller;
  function release() {
    req.off('aborted', disconnected);
    res.off('close', disconnected);
    res.off('timeout', expired);
    res.off('finish', release);
  }
  function disconnected() {
    release();
    if (!res.writableFinished) controller.abort('request closed');
  }
  function expired() {
    release();
    req.setTimeout(0);
    controller.abort('timeout');
  }
  req.setTimeout(duration);
  req.on('aborted', disconnected);
  res.on('close', disconnected);
  res.on('timeout', expired);
  res.on('finish', release);
  next();
};
