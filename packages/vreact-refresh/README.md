# vreact-refresh

Fast Refresh instrumentation for TypeScript and JSX in Vite development.
The implementation targets the Babel entry of react-refresh 0.19.0 and
also runs against the 0.17.0 version used by the Vite React plugin.

```js
import refresh from "vreact-refresh/babel"

export default {
  env: { development: { plugins: [refresh] } }
}
```

The development server must provide the registration and signature
callbacks. @vitejs/plugin-react 4.4.1 already ships the browser runtime
and injects the refresh boundary. To substitute this package there, the
plugin's own import of react-refresh/babel must resolve to vreact-refresh/babel.
A browser alias alone does not change the plugin's Node resolution.

The transform tracks component names through nested wrappers, records
hook order and initial state, and associates custom hooks with the bindings
the runtime can read. A comment containing `@refresh reset` requests a
remount. The plugin accepts `emitFullSignatures`, callback identifiers
`refreshReg` and `refreshSig`, and `skipEnvCheck` for callers that already
restrict the transform to development.

Only the Babel plugin ships here. There is no standalone browser runtime,
bundler preamble or production transformation. Other Babel plugin orders,
frameworks and arbitrary component factory conventions are outside the
verified scope.

[Caller checks](../../scripts/react-refresh-conformance) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
