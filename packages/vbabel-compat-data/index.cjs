"use strict";
module.exports = {
  get plugins() {
    return require("./plugins.cjs");
  },
  get nativeModules() {
    return require("./native-modules.cjs");
  },
};
