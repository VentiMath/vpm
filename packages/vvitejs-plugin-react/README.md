# vvitejs-plugin-react

React JSX for Vite 8 with a local browser Fast Refresh runtime. The API target is @vitejs/plugin-react 6.4.0. Vite supplies Oxc and the development server. The plugin has no runtime package dependencies.

```js
import { defineConfig } from "vite";
import react from "vvitejs-plugin-react";

export default defineConfig({
  plugins: [react({ jsxImportSource: "vemotion-react" })],
});
```

Use Vite 8 for this setup. Applications using Babel options with an older React plugin need to move those transforms separately. The default automatic runtime uses React. Classic mode, refresh filters and a custom JSX import source are supported. Set the server’s HMR option to false to turn off refresh. HTML entries receive a preamble. Client entries served without Vite HTML processing can import `vvitejs-plugin-react/preamble` before React DOM.

Ordinary edits preserve compatible hook state. A change to hook order, an incompatible custom hook, or a standalone `// @refresh reset` comment in an instrumented function component requests a remount. The explicit reset is a difference from the tested Vite 8.4.6 control. Changed data exports and changes to the export list invalidate the module. Runtime code stays out of production and server transforms.

The verified target is a single local React application using React 19.3.1. React Compiler configuration, Babel plugin lists, cross-host refresh, recovery from a failed initial mount and arbitrary custom JSX transforms are outside this scope.

[Caller checks](../../scripts/vite-react-conformance#react) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
