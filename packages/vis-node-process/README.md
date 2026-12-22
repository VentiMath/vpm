# vis-node-process

Runtime selection for mock browser and server requests. MSW 2.7.5 consults isNodeProcess during worker setup, cookie storage and delay selection. VentiMath starts its demo worker lazily.

The zero-argument predicate checks the local process global on each call. It recognizes Node and Bun and excludes renderer and worker processes with a non-browser type. It is a runtime hint only.

```js
const { isNodeProcess } = require("vis-node-process")
const workerAllowed = !isNodeProcess()
```

A missing or null process and a browser shim without a Node version all select the browser path. Importing the module needs no platform globals.

See the [is-node-process 1.2.0 comparison](../../scripts/testing-library-conformance#is-node-process), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
