"use strict";
const api = {
  ...require("./application.cjs"),
  setLogger: (logger) => require("../build/src/logging").setLogger(logger),
  setLogVerbosity: (level) =>
    require("../build/src/logging").setLoggerVerbosity(level),
};
// Server/diagnostic/experimental compatibility is deliberately separate. Importing
// the application client, including its ESM facade, never evaluates these modules.
function deferred(file, name) {
  let loaded;
  const get = () => loaded || (loaded = require("../build/src/index")[name]);
  const proxy = new Proxy(function () {}, {
    get(_target, key) {
      return Reflect.get(get(), key);
    },
    apply(_target, receiver, args) {
      return Reflect.apply(get(), receiver, args);
    },
    construct(_target, args, target) {
      return Reflect.construct(get(), args, target === proxy ? get() : target);
    },
  });
  return proxy;
}
for (const [file, names] of Object.entries({
  server: ["Server"],
  "server-credentials": ["ServerCredentials"],
  "client-interceptors": [
    "ListenerBuilder",
    "RequesterBuilder",
    "InterceptingCall",
    "InterceptorConfigurationError",
  ],
  channelz: ["getChannelzServiceDefinition", "getChannelzHandlers"],
  admin: ["addAdminServicesToServer"],
  "server-interceptors": [
    "ServerListenerBuilder",
    "ResponderBuilder",
    "ServerInterceptingCall",
  ],
  orca: ["ServerMetricRecorder"],
}))
  for (const name of names) api[name] = deferred(file, name);
api.experimental = new Proxy(
  {},
  {
    get(_target, key) {
      return require("../build/src/experimental")[key];
    },
    ownKeys() {
      return Reflect.ownKeys(require("../build/src/experimental"));
    },
    getOwnPropertyDescriptor(_target, key) {
      return {
        value: require("../build/src/experimental")[key],
        enumerable: true,
        configurable: true,
      };
    },
  },
);
module.exports = api;
