# vsource-map-support

Translate generated stack positions to original source locations for Babel Register 7.29.7. The implementation targets its source-map-support 0.5.21 contract using [vsource-map](../vsource-map). It installs no uncaught exception listener.

~~~js
import support from "vsource-map-support";

const maps = new Map();
support.install({
  environment: "node",
  handleUncaughtExceptions: false,
  retrieveSourceMap(file) {
    const map = maps.get(file);
    return map ? { url: null, map } : null;
  },
});
// Store each new transform's flat map under its generated filename.
// Call support.uninstall() when the worker shuts down.
~~~

The package root is inert until installation. The `vsource-map-support/register` entry installs the hook immediately. Both CommonJS and ESM are supported.

- `mapSourcePosition` uses one-based lines and zero-based columns. Stack frames and the caret in `getErrorSource` use one-based columns. Native and eval frames retain the runtime's formatting.
- Each lookup consults the provider. A late or replaced map supersedes an earlier miss or hit. Supply a new map object or string on recompilation. The cache holds at most 64 filenames. Filesystem changes require a reset or reinstallation.
- `resetRetrieveHandlers()` clears providers and cached records. `uninstall()` also restores the previous stack formatter if the hook still owns it.
- The fallback reads local files up to 16 MiB each and supports inline JSON maps, base64 data and relative map files. Use trusted build artifacts. Missing and invalid maps preserve generated positions. Browser loading, remote requests, require interception and custom process exception handling are outside scope.

The hook can only resolve positions covered by the supplied map. Bun may rewrite a CommonJS file before Babel receives it. When that happens, both implementations can point into the intermediate module. Passing the original text to Babel preserves the original positions.

[Caller checks](../../scripts/pirates-conformance#source-map-support) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
