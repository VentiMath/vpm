# Babel plugin declarations

Install the pinned test controls with npm ci in this directory. Run
compare.cjs with Node and Bun. The comparison injects
[vbabel-helper-plugin-utils](../../packages/vbabel-helper-plugin-utils)
into the installed plugin and preset factories, including the inherited
TypeScript syntax and transform plugins. Each reference runs the same cases.

The tests exercise 96 factory calls and compare generated code and source
map mappings for 35 JSX, TS and TSX transforms against each of 7.28.6,
7.29.7 and 7.29.17. The application resolves the first two through its
React and code transformation tools. Its Vite configuration normally uses
the automatic JSX runtime. The JSX self and source plugins exercise the
classic development path for compatibility.

The regression probe uses a frozen host with inherited version checks
and a hidden field. All three references lose both when filling missing
methods. VPM retains them. Real project builds with complete APIs bypass
the fallback.

The isolated benchmark invokes the installed factories with plugin or
preset API objects obtained from Babel core 7.29.0. It excludes module
loading, traversal and code generation. The preset host lacks assumption
support and exercises the compatibility path.

## Preset

Run `node scripts/babel-plugin-utils-conformance/preset.cjs` and repeat with Bun after installing the pinned controls. The [VPM TypeScript preset](../../packages/vbabel-preset-typescript) selects its own VPM transforms. The suite compares 42 generated programs and source-map mapping strings with Babel 7.29.7, checks seven syntax errors and executes four CTS cases to compare export updates, module paths and top-level receivers.

The jscodeshift worker selects this preset for TypeScript transform files. The Astryx runner also uses jscodeshift directly as a parser. A separate read-only coverage check compiled all 2,672 TypeScript and TSX files in the VentiMath source and tools snapshot through each preset. Emitted code and mapping strings matched throughout. Those files were never executed. The [benchmarks](../../packages/vbabel-preset-typescript/bench/results) use the same synthetic inputs as the TypeScript plugin measurements, with filename selection and preset processing included.
