# React declaration checks

Run from the repository root with the workspace installed.

```sh
npm --prefix scripts/react-types-conformance ci --ignore-scripts
node scripts/react-types-conformance/check.cjs vreact-types
node scripts/react-types-conformance/measure.cjs vreact-types
```

The fixtures compile identical TSX with three sets of declarations. The first uses registry dependencies throughout. The second uses the reference package with VPM supporting types. The third uses the VPM replacement. The last two are timed so a change in supporting declarations cannot explain the result. Bundler resolution checks the production JSX entry and NodeNext checks the development entry. Both run with strict checks and library checking enabled.

The package check packs the dependency chain with Bun, inspects archive contents and versions, then installs the local tarballs offline with npm and Bun. Bun also needs overrides for the transitive archive pins. Each client performs a fresh install and a clean lockfile install. The tests check installed bytes, package subpaths and TypeScript's actual file list. The local archive setup is separate from distribution through a verified release.

## vreact-types

The [consumer](../../packages/vreact-types/test/consumer.tsx) exercises state and reducers, context, ref cleanup, error boundaries, lazy components, typed forms, pointer input, layout styles, SVG events and the JSX runtimes. It checks the 78 native JSX tag names seen in the frontend and their explicit attributes, excluding open-ended data attributes. Negative cases must still fail compilation.

The application check used the frontend configuration with incremental output disabled. The ordinary check passed with the original and replacement declarations. Enabling library checks exposed two initially missing declarations for link referrer policies and function component elements. After adding them the stricter pass had no new diagnostic locations compared with the baseline. The private application source is not required for the public fixtures.

## vreact-dom-types

```sh
node scripts/react-types-conformance/check.cjs vreact-dom-types
node scripts/react-types-conformance/measure.cjs vreact-dom-types
```

The [consumer](../../packages/vreact-dom-types/test/consumer.tsx) exercises a client root, error reporters used by the testing library, portals into a document body and shadow root, form state, static markup and hydration. Negative checks reject invalid hosts, keys, root contents, markup inputs and unguarded access to thrown values.

With both packages and vcsstype, the full frontend typecheck passed. The file list contained all three VPM React DOM entries and no registry React or React DOM declarations. Turning on library checking produced the same 93 existing diagnostic locations as the unmodified project. All standalone package fixtures use library checking.
