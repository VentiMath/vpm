# vutil-deprecate

Warn when an old API is called. This dependency-free package targets
`util-deprecate` 1.0.2. The VentiMath frontend reaches it through Tailwind
Typography and PostCSS Selector Parser when compiling Help Center and
documentation styles.

```js
import deprecate from "vutil-deprecate";

const legacySelector = deprecate(
  (name) => "." + name,
  "Use the selector builder instead."
);
legacySelector("label");
```

Node 24 and Bun 1.4.4 use the host's `node:util` deprecator. The server
entry preserves its warning events and runtime flags. The shared API takes
a function or constructor and a message. CommonJS callers can use
`require("vutil-deprecate")`.

## Browser behavior

Browser-aware bundlers select the browser entry. Use `vutil-deprecate/browser`
to request it explicitly. The browser reads these local storage keys.
The string `true` is case insensitive.

| Key | When read | Effect |
| --- | --- | --- |
| `noDeprecation` | At registration | Return the original function. |
| `throwDeprecation` | Before reporting | Throw before calling the target. A later call checks the flag again. |
| `traceDeprecation` | Before reporting | Use a console trace when available. |

Otherwise the wrapper warns once, even if the reporter calls it again.
The flags work without a `global` shim. A denied storage read uses the default behavior. The wrapper preserves the
caller's receiver, arguments, results and exceptions. Construction supports
classes and subclasses. Function metadata and custom static properties
are outside the contract.

## Verification

The [caller checks](../../scripts/util-deprecate-conformance) compare
generated CSS and warning registration order. [Measurements](bench/results/README.md)
separate the 35 server registrations from calls to the browser implementation.
The latter use simulated preferences and a silent console in each runtime.

The measured server setup was within control variation on both runtimes.
On Node 24 the first call to the browser implementation, including setup,
took 36 ns against 30 ns in the comparison package. Repeated calls and
the Bun first call had no clear difference. The site build uses the
server entry.
