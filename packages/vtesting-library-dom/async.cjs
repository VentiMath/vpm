"use strict";
function install(config) {
  function waitFor(check, options = {}) {
    if (typeof check !== "function")
      throw new TypeError("waitFor needs a callback");
    return config.asyncWrapper(
      () =>
        new Promise((resolve, reject) => {
          const {
            container = globalThis.document,
            timeout = config.asyncUtilTimeout,
            interval = 50,
            mutationObserverOptions = {
              attributes: true,
              childList: true,
              subtree: true,
              characterData: true,
            },
            onTimeout,
          } = options;
          const win =
            container?.ownerDocument?.defaultView || container?.defaultView;
          let last,
            running = false,
            finished = false,
            poll,
            deadline,
            observer;
          function done(deliver, value) {
            if (finished) return;
            finished = true;
            clearInterval(poll);
            clearTimeout(deadline);
            observer?.disconnect();
            deliver(value);
          }
          function retry() {
            if (finished || running) return;
            running = true;
            try {
              const value = check();
              if (value && typeof value.then === "function") {
                Promise.resolve(value).then(
                  (v) => done(resolve, v),
                  (err) => {
                    last = err;
                    running = false;
                  },
                );
              } else done(resolve, value);
            } catch (error) {
              last = error;
              running = false;
            }
          }
          function expire() {
            const failure =
              last instanceof Error ? last : new Error("Timed out in waitFor.");
            try {
              done(reject, onTimeout ? onTimeout(failure) : failure);
            } catch (err) {
              done(reject, err);
            }
          }
          if (win?.MutationObserver) {
            observer = new win.MutationObserver(retry);
            observer.observe(container, mutationObserverOptions);
          }
          deadline = setTimeout(expire, timeout);
          poll = setInterval(retry, interval);
          retry();
        }),
    );
  }
  async function waitForElementToBeRemoved(input, options) {
    const empty = (x) => !x || (Array.isArray(x) && !x.length);
    const read =
      typeof input === "function"
        ? input
        : () => [input].flat().filter((node) => node?.isConnected);
    if (empty(read())) throw new Error("Element is already removed");
    return waitFor(() => {
      let result;
      try {
        result = read();
      } catch (e) {
        if (e.name === "TestingLibraryElementError") return;
        throw e;
      }
      if (!empty(result))
        throw new Error("Timed out waiting for element removal");
    }, options);
  }
  return { waitFor, waitForElementToBeRemoved };
}
module.exports = install;
