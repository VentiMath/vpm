# vbabel-register

A synchronous CommonJS transform hook for the jscodeshift 17.3.0 worker. Its reference is @babel/register 7.29.7. The caller supplies Babel Core 7 as a peer. Tests use 7.29.0.

~~~js
const register = require("vbabel-register");
const preset = require("vbabel-preset-typescript").default;
const commonJS = require("vbabel-plugin-transform-modules-commonjs").default;

register({
  babelrc: false,
  configFile: false,
  extensions: [".js", ".ts", ".tsx"],
  presets: [preset],
  plugins: [commonJS],
});

try {
  const transform = require("./transform.ts");
} finally {
  register.revert();
}
~~~

Like Babel Register, importing the package installs the default hook. Calling the function replaces the active registration. The default scope is the working directory excluding dependency folders. Explicit ignore and only filters go through Babel. Registration snapshots options, so later changes to a plugin options object leave the installed configuration intact. The Babel caller name stays `@babel/register` for plugin compatibility.

[vpirates](../vpirates) manages loaders. Transforms must emit JavaScript. Use a TypeScript transform or preset for typed files. Node skips its own second type-stripping pass when this hook alone has transformed a file. [vclone-deep](../vclone-deep) isolates options. [vsource-map-support](../vsource-map-support) reports original positions for mapped files. Reverting removes the loader and flushes pending cache changes. The map hook stays available for errors from previously loaded modules, retaining up to 256 recent maps.

## Caching and scope

The cache checks the actual compiler input, options, compiler version and environment. [vfind-cache-dir](../vfind-cache-dir) locates the package cache. The default file has a VPM-specific name. An explicit `BABEL_CACHE_PATH` should identify a dedicated, trusted cache file. The disk format is private to this implementation. Each write replaces the file atomically. Concurrent workers may evict each other's entries. Only the latest 256 filenames are kept and disk snapshots larger than 32 MiB are skipped.

Use `cache: false` or `BABEL_DISABLE_CACHE=1` for plugins that depend on hidden state such as closure variables, external files or ambient settings. Cache keys cannot capture those values. The peer is optional at install time and required when a file is compiled.

The tested scope covers synchronous CommonJS loading. Native ESM interception, asynchronous compilation and the experimental worker entry are outside scope. Bun may preprocess TypeScript before CommonJS hooks run. VPM's JSX and TSX fallback can read original text when no earlier loader handles that extension.

[Worker checks](../../scripts/pirates-conformance#babel-register) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
