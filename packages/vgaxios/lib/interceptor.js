'use strict';

class GaxiosInterceptorManager extends Set {
  apply(pending) {
    for (const hook of this) {
      if (hook) pending = pending.then(hook.resolved, hook.rejected);
    }
    return pending;
  }
}
exports.GaxiosInterceptorManager = GaxiosInterceptorManager;
