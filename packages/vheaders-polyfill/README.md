# vheaders-polyfill

Multipart headers and mock response cookies for MSW. MSW 2.7.5 reads Content-Disposition and Content-Type from multipart sections and calls Headers.prototype.getSetCookie on a response header bag.

This adapter uses the platform Headers class on Node 24, Bun and current browsers. It implements stringToHeaders and a borrowable getSetCookie method. It does not install a global polyfill or provide the upstream header conversion utility collection.

```js
const {stringToHeaders} = require("vheaders-polyfill")
const part = stringToHeaders("Content-Type: image/png")
part.get("content-type")
```

Header names and values use platform validation. Splitting at the first colon supports compact fields without a space and preserves colons in their values. Invalid field lines are rejected. Combined cookies use the same VPM splitter as React Router.

See the [headers-polyfill 4.0.3 comparison](../../scripts/testing-library-conformance#headers-polyfill), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
