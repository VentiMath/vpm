import api = require("vopen-draft-deferred-promise");
const req = new api.DeferredPromise<number, Error>();
req.resolve(1);
req.then((n) => n.toFixed());
req.rejectionReason?.message;
const abort = new api.DeferredPromise<void>();
abort.resolve();
