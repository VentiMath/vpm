# vgooglemaps-js-api-loader

Browser loader for the VentiMath map example. The functional interface follows
@googlemaps/js-api-loader 2.1.3. The React adapter uses the
1.16.8 constructor and promise contract.

```js
import { setOptions, importLibrary } from "vgooglemaps-js-api-loader";

setOptions({ key: browserKey, v: "weekly" });
const { Map } = await importLibrary("maps");
const map = new Map(container, { center: { lat: -34.397, lng: 150.64 }, zoom: 10 });
```

The first import in a document requests the [Google Maps JavaScript API](https://developers.google.com/maps/documentation/javascript/load-maps-js-api).
The browser still needs a working Google Maps key and service access.
The loader ships no SDK code. Server imports perform no DOM work.

Use one key, version and locale per document. Calls in the same turn share
one script with a combined library list. An existing Maps SDK can supply
the libraries directly. The loader copies the page nonce unless supplied
explicitly. A network error, invalid callback result or 30-second timeout
clears the pending script and callback. Retry by calling again. Conflicting
configurations reject without printing the options or API keys.

The alternative `new Loader({ apiKey, id, libraries: ["maps"] }).load()`
returns the Google namespace. The types describe the map and marker subset.
Custom script hosts, automatic retries and the full legacy status API are
outside scope.

[Checks](../../scripts/google-maps-conformance) · [Measurements](bench/results)

In the isolated 1.16.8 comparison, waiting for an already loaded page
took 55 ns on Node and 29 ns on Bun, down from 92 and 61 ns. Configuring
another loader on Bun cost 175 ns versus 126 ns. This is client bookkeeping
with a preloaded API and says nothing about network or tile latency.
