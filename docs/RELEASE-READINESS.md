# Release readiness

As of January 1, 2027 the workspace has **558 package folders**. GitHub has
**72 release families** with 122 published revisions and archives for **340 distinct
package folders**. The other 218 folders have no published archive. Each family
can cover several dependencies. See [application adoption](ADOPTION.md) for the
versions VentiMath uses.

[Functions Framework and Stripe](INSTALLATION.md#functions-host-and-payments)
ship together. The [modular Firebase web group](INSTALLATION.md#modular-firebase-web-app)
ships five archives with one direct dependency.

[Firebase Admin and Functions](INSTALLATION.md#firebase-admin-and-functions)
ship with Express and Router. The [public install trial](ADOPTION.md#firebase-admin-and-functions-trial)
matched 73 endpoint definitions and passed 210 test files.

[Firestore and Storage](INSTALLATION.md#firestore-and-storage-sdks) ship with
the document API, GAX, Auth and tracing. The [combined trial](ADOPTION.md#firestore-and-storage-sdk-trial)
uses both installer layouts and all six public archives.

[Firestore gRPC](INSTALLATION.md#firestore-grpc-client) supplies the client, loader
and Proto3 JSON converter. The [isolated install](ADOPTION.md#firestore-grpc-trial)
exercises them together.

[Firestore transport](INSTALLATION.md#firestore-transport) ships three
new archives and reuses the Google HTTP logging helper. The
[combined trial](ADOPTION.md#firestore-transport-trial) passed on both layouts.

[Storage and Firestore helpers](INSTALLATION.md#storage-and-firestore-helpers)
ship six overrides for the [combined SDK trial](ADOPTION.md#storage-and-firestore-trial).

[Storage XML](INSTALLATION.md#storage-xml) ships the reader, writer and six
helpers with a single override. The [combined trial](ADOPTION.md#storage-xml-trial)
passed against both Functions dependency layouts.

[Storage and Functions helpers](INSTALLATION.md#storage-and-functions-helpers)
ship seven packages behind five overrides. The
[combined trial](ADOPTION.md#storage-and-functions-trial) passed on Functions.

[Google HTTP](INSTALLATION.md#google-http) ships 18 packages behind six
Functions overrides. Both Google GAX branches retain their Fetch 3 transport.
The [isolated adoption trial](ADOPTION.md#google-http-trial) passed.

The [JWT stack](INSTALLATION.md#jwt-stack) ships vjsonwebtoken, vjws, vjwa
and vms. The [Functions trial](ADOPTION.md#jwt-stack-trial) used published
overrides with the existing Firebase and Google clients. VentiMath main
has also adopted the [Vite 8 build group](INSTALLATION.md#vite-8-build-group).

[Tailwind build and typography](INSTALLATION.md#tailwind-build-and-typography)
ships the Vite and Node adapters, typography, `vmagic-string`, `vremapping`
and `vsource-map-js`. Four mapping helpers reuse the Babel release pins.
The [site trial](ADOPTION.md#tailwind-build-trial) passed on Vite 8.4.6.

[Charts, HTTP and swipe gestures](INSTALLATION.md#charts-http-and-swipe-gestures)
are available independently. The [chart wrapper](../packages/vreact-apexcharts)
brings its own [prop validation](../packages/vprop-types) and comparison helper.
Keep the application chart engine pinned during the wrapper change.

[vlodash 4.18.1 and vqs 6.17.2](INSTALLATION.md#site-helpers) are available
as independent releases. The [site trial](ADOPTION.md#december-31-site-helper-trial)
verified direct imports and removal of the upstream type pins.

[vreact-popper 2.3.0](INSTALLATION.md#react-popper-navigation) ships with
`vreact-fast-compare` 3.2.2 and shares the Floating UI packages from Material r4.
The [navigation trial](ADOPTION.md#december-31-navigation-trial) removed
the upstream Popper engine and the type-only dependency on `history`.

The [Tiptap 3.35.3 release](INSTALLATION.md#tiptap-extensions) includes
16 extensions. [Public verification](../scripts/release-verification/2026-12-29-vtiptap.json)
covers both package managers and the combined editor. The separate
[StarterKit release](INSTALLATION.md#tiptap-starterkit) now supplies nine archives, including
the kit and its six remaining replacements for shared Tiptap packages. The [editor hosts](INSTALLATION.md#tiptap-editor-hosts)
supply the integrated React, Core and PM stack in 16 archives.
Use the [List override](INSTALLATION.md#tiptap-list-correction) with the kit for
ordered list import and paste.

The [Astryx CLI release](INSTALLATION.md#astryx-design-tools) supports design
lookups, four migrations used in the 0.1.2 upgrade, template writes and
declarative Neutral theme builds. Its four archives include the executable,
command routing, parser and schema validation. The project supplies Astryx
Core and Neutral for theme generation. Keep upstream available for other
migrations, project setup and integrations. [Public verification](../scripts/release-verification/2026-12-29-vastryxdesign-cli.json)
covers fresh and frozen npm and Bun installs.

The December 16 releases address eight reported problems in VLX, Material,
Material React Table, translations and Scrumboard drag handling. The
`vhello-pangea-dnd` revisions continue the original `dnd` family. Similarly,
the v-prefixed and earlier Material React Table and PNG tags each count as
one family. [Installation](INSTALLATION.md) lists the current pins.

The [December 19 releases](INSTALLATION.md#desktop-scrolling-and-nested-update-types)
cover the [FuseScrollbars desktop caller](../scripts/perfect-scrollbar-conformance/README.md#archive-verification)
and [both PartialDeep paths](../scripts/type-fest-conformance/README.md).
`vperfect-scrollbar` 1.5.6 and `vtype-fest` 4.40.0 are published and
[verified together](../scripts/release-verification/2026-12-19.json).
Application adoption is pending.

`vstylex` and `vstyleq` are unpublished. [Astryx 0.7.36 checks](../scripts/stylex-conformance) verified the Bun peer override, strict theme types, Chrome interactions and the production build. The broader test comparison reproduced 124 existing failures on both sides. Keep the compiler for source builds.

`vcapacitor-core` covers the JavaScript bridge used by sign-in, push and app
links. The production web build and [simulated shell checks](../scripts/capacitor-core-conformance)
passed. Verify the native plugins on iOS and Android before release. The CLI
and native projects still use the Capacitor toolchain.

`vcapacitor-app` adds launch URLs and lifecycle events. The [paired App and
Core checks](../scripts/capacitor-app-conformance) passed with the site's
link handler. Both JavaScript packages are [staged together](../scripts/capacitor-app-conformance#staged-javascript-package-pair)
and unpublished. Keep the native
`@capacitor/app` dependency for Gradle and Swift Package Manager.

`vdiff` now covers [both direct app imports](../scripts/diff-conformance/README.md), including Napkin line changes. It is unpublished. The package includes declarations, so those imports need no separate `@types/diff` pin.

`vfirebase-util` covers the utility imports of Firebase 12.10.0, including the older emulator banner hook. The isolated browser smoke test uses local references only. Test signed-in and emulator workflows before site adoption.

`vfirebase-component` provides the Firebase client registry. All 48 service lifecycle cases match the installed and current SDK controls. The utility, logger and registry still need a signed-in site check before broad adoption.

`vfirebase-app` covers the modular web client, including default and named apps, logging, service registration and teardown. The [five-package release](INSTALLATION.md#modular-firebase-web-app) passed the installed Auth and Storage flow. Switch the initializer and its mock together.

`vfirebase-app-compat` supplies the namespaced client and service factories for compatibility consumers. VentiMath now imports the modular API directly.

`vfirebase-app-types` covers the client and web service declarations loaded by Firebase 12.10.0. Resolve the main entry and `/private` together for all transitive imports. The type-only archive has no runtime dependencies. The app has two installed versions to replace.

[`vfirebase-auth` 1.13.13](INSTALLATION.md#modular-auth) is published. [Public archive checks](../scripts/release-verification/2026-12-20.json) passed with npm and Bun, including simulated sign-in, account linking, session restoration and authenticated uploads. Verify [direct Google and Apple sign-in and linking](../packages/vfirebase-auth/README.md#direct-browser-tokens) on staging and check native session continuity before release. The callback route is only needed for the optional popup fallback.

`vfirebase-auth-types` covers web and native sign-in contracts in the compatibility SDK. The modular client has its own declarations. Compatibility consumers also need `vfirebase-app-types`.

[`vfirebase-storage` 0.14.7](INSTALLATION.md#modular-storage) is published. [Public archive checks](../scripts/release-verification/2026-12-20.json) passed with npm and Bun. The application upload path passed seven Chrome scenarios with local services. VentiMath still uses Firebase Storage directly.

`vfirebase-storage-types` covers compatibility uploads and task snapshots. The modular client ships its own declarations. VentiMath no longer needs a compatibility Storage runtime.

`vfirebase-firestore-types` covers compatibility queries, document reads and transactions. VentiMath has removed direct frontend Firestore calls. The backend Admin SDK is a separate scope.

`vfirebase-logger` covers logging for Firebase clients. App and compat callbacks pass in Chrome. A signed-out smoke test with Firebase 12.10.0 also initialized Auth and constructed a Firestore document reference. Verify the signed-in site with one shared logger before broad adoption.

The [vjwt-decode trial](../scripts/jwt-decode-conformance/README.md#site-trial) verified the development mock sign-in and refresh handlers with a packed default import. [Published](INSTALLATION.md#mock-accounts-and-contest-version-ids).

The [vmobile-detect trial](../scripts/perfect-scrollbar-conformance/README.md#site-trial-with-vmobile-detect) verified the packaged default import in FuseScrollbars. Keep the touch and Capacitor checks. [Published](INSTALLATION.md#keyboard-shortcuts-mobile-detection-and-development-mocks) with fresh and locked install checks.

`vkeycode` passed the [Messenger panel checks](../scripts/keycode-conformance) in Chrome and a production application build. [Published](INSTALLATION.md#keyboard-shortcuts-mobile-detection-and-development-mocks) without runtime dependencies.

The [vky site trial](../scripts/ky-conformance/README.md#site-trial) verified both API clients, including typed JSON and HTTP validation errors. Use `vky/legacy` in source and mocks.

The [vreact-swipeable site trial](../scripts/swipeable-conformance/README.md#site-trial) verified both configurator dialogs and messenger in LTR and RTL. Update the hook imports, handler types and test mock together.

`visexe` and `vwhich` add two independently built, unpublished build-tool
packages. Their current and app-pinned lookup contracts pass; the unchanged
cross-spawn resolver uses both through the new PATH lookup implementation.

`vshebang-command` adds independently written interpreter extraction and passes
its upstream and unchanged file-reader caller contracts. It is not yet published.

`vcross-spawn` adds the current process-launch API and the old callable aliases
used by Ionic/foreground-child. Its real-process, Ionic, Windows-shaped and
installed-package checks pass; native Windows CI is a separate gate. Like current
cross-spawn 8 it needs no which dependency. It is not yet published or adopted.

`vsignal-exit` adds independently written exit hooks over no dependencies.
Current/legacy coexistence, unchanged Ionic and foreground-child callers, types
and packed consumers pass. It is built but not published or adopted.

`vforeground-child` completes the child lifecycle layer over `vsignal-exit`,
including signal forwarding, async cleanup, IPC and a new IPC-disconnect
watchdog. Real-process and unchanged glob CLI checks pass. Both packages remain
unpublished; native Windows CI checks are separate from local POSIX acceptance.

`vpackage-json-from-dist` adds independently written package metadata location
and fresh JSON loading for the unchanged glob/rimraf CLI callers. Source, dist,
installed layouts, URL handling, errors, types and packed consumers pass. It is
built but not published or adopted.

`visaacs-cliui` adds independently written help layout for current/app jackspeak
and the app glob CLI. The root layout API is built and tested, including legacy
entry compatibility; upstream's separately exported vendored helper modules are
outside scope. Archive checks pass; publication and app adoption remain pending.

`vjackspeak` adds the independently written argument-parser/configuration/help
caller over visaacs-cliui. Current/app comparisons, unchanged glob CLI, type
inference and packed five-package consumers pass. It is not yet released or
adopted. `vglob-bin` now adds the independently built command-line caller over
vglob, vjackspeak and vforeground-child. Current/app CLI comparisons and exact
15-package archive installs pass, including actual child processes. Publication
and app adoption remain pending; native Windows acceptance is not claimed.

**Capacitor terminal output** is [published with vwrap-ansi](INSTALLATION.md#terminal-layout).
Ionic's formatter matched 70 combined layouts with `vslice-ansi`, `vwrap-ansi`,
`vstring-width` and `vstrip-ansi` from the public archives. The release
also contains `vget-east-asian-width`, `vansi-styles` and the three fast
width and wrapping helpers. See the [verification record](../scripts/release-verification/2026-12-24-terminal.json).
Application adoption still requires scoped resolution and Capacitor checks.
Command parsing, interactive prompts and theme loading are separate.

There is a publication backlog: development has outpaced packaging and adoption.
The whole project does not need to be finished before more packages can ship.
However, implementation tests, independence of the runtime, a consumable release,
and acceptance in the current app are separate requirements. Some old catalog
entries blurred those boundaries.

| Group | Current state | What stands between it and app use |
| --- | --- | --- |
| `vindent-string` | [Published with vtesting-library-jest-dom](INSTALLATION.md#test-assertions-and-css-identifiers). [Matcher comparisons](../scripts/testing-library-conformance#matcher-indentation) cover the redent 3.0.0 caller in Jest DOM. | Installed transitively by the VPM matcher. No separate application pin needed. |
| `vpretty-format` | Unpublished. [DOM diagnostics](../scripts/testing-library-conformance#dom-diagnostics) cover the app inspector and Testing Library DOM 10.4.1. | Publish with a pinned vansi-styles archive and verify it under Testing Library. Other Jest serializers need separate work. |
| `vmin-indent` | [Published with vtesting-library-jest-dom](INSTALLATION.md#test-assertions-and-css-identifiers). [Jest DOM cases](../scripts/testing-library-conformance#minimum-indentation) exercise the app’s minimum indentation dependency. | Installed transitively by the VPM matcher. No separate application pin needed. |
| `vstrip-indent` | [Published with vtesting-library-jest-dom](INSTALLATION.md#test-assertions-and-css-identifiers). [Default and named APIs](../scripts/testing-library-conformance#stripping-margins) checked against the installed and current controls. | Installed transitively by the VPM matcher. No separate application pin needed. |
| `vredent` | [Published with vtesting-library-jest-dom](INSTALLATION.md#test-assertions-and-css-identifiers). [Caller and archive checks](../scripts/testing-library-conformance#reindenting-diagnostics) exercise the complete four-package chain. | Installed transitively by the VPM matcher. No separate application pin needed. |
| `vcss-escape` | [Published 1.5.1](INSTALLATION.md#test-assertions-and-css-identifiers). [CSS.escape comparisons](../scripts/testing-library-conformance#css-identifiers) cover Chrome and the Jest DOM form lookup. | Standalone option. The current site needs no direct pin after switching matchers. |
| `vtesting-library-jest-dom` | [Published 8.0.0](INSTALLATION.md#test-assertions-and-css-identifiers). [Preload, matcher and archive checks](../scripts/testing-library-conformance#dom-assertions) cover the contest tests on Bun. | Switch the test preload and remove its obsolete type suppression. Verify the remaining site tests. Eight matchers are supported. |
| `vxml-name-validator` | Unpublished. [jsdom 27.4.0 checks](../scripts/testing-library-conformance#xml-names) cover the site test preload and print windows. | Pin the transitive dependency for jsdom and the XML serializer when packaging the test environment. |
| `vis-potential-custom-element-name` | Unpublished. [Registry and print preview checks](../scripts/testing-library-conformance#custom-element-names) exercise the installed jsdom caller. | Resolve jsdom’s transitive import to the VPM package when packaging the test environment. |
| `vwhatwg-mimetype` | Unpublished. [Checked with jsdom 27.4.0 and data-urls.](../scripts/testing-library-conformance#mime-types) | Replace both constructor imports together. Keep byte sniffing outside this substitution. |
| `vwebidl-conversions` | Unpublished. [Checked with jsdom 27.4.0 and whatwg-url.](../scripts/testing-library-conformance#web-idl-conversions) | Review the signed zero difference before replacing the shared test dependency. |
| `vsymbol-tree` | Unpublished. [Checked against symbol-tree and real jsdom mutations.](../scripts/testing-library-conformance#object-trees) | Test dependency for jsdom. Verify the resolver before replacing the transitive package. |
| `vdecimal-js` | Unpublished. [Checked against decimal.js and jsdom input controls.](../scripts/testing-library-conformance#input-arithmetic) | Scope to the jsdom test dependency. Other decimal.js consumers may require a larger API. |
| `vxmlchars` | Unpublished. [Checked against xmlchars, saxes and jsdom.](../scripts/testing-library-conformance#xml-characters) | Target saxes in the site test environment. The legacy XML 1.0 fourth edition is outside scope. |
| `vw3c-xmlserializer` | Unpublished. [Checked with jsdom and VLX inline and display formula output.](../scripts/testing-library-conformance#xml-serialization) | Use together with vxmlchars in the frontend test environment. |
| `vsaxes` | Unpublished. [XML event and SVG round trips](../scripts/testing-library-conformance#xml-events) | Pack with vxmlchars and check the jsdom parser in the site before adoption. |
| `vxml2js` | Unpublished. [Caller checks](../scripts/sax-conformance#capacitor-xml) | Capacitor XML object conversion. |
| `velementtree` | Unpublished. [Caller checks](../scripts/sax-conformance#android-sdk-metadata) | Android SDK package metadata traversal. |
| `vini` | Unpublished. [Caller checks](../scripts/native-run-conformance#emulator-settings) | Android emulator settings and discovery. |
| `vsplit2` | Unpublished. [Caller checks](../scripts/native-run-conformance#emulator-and-adb-output) | ADB and emulator output streams. |
| `vthrough2` | Unpublished. [Caller checks](../scripts/native-run-conformance#android-stream-transforms) | ADB and emulator transform callbacks. |
| `vbplist-parser` | Unpublished. [Caller checks](../scripts/native-run-conformance#ios-binary-property-lists) | iOS binary property list decoding. |
| `vbuffer-crc32` | Unpublished. [Caller checks](../scripts/native-run-conformance#zip-filename-checksums) | Mobile archive checksums. |
| `vpend` | Unpublished. [Caller checks](../scripts/native-run-conformance#archive-file-queue) | Mobile archive file read queue. |
| `vfd-slicer` | Unpublished. [Caller checks](../scripts/native-run-conformance#range-reads) | Mobile archive range reads. |
| `vyauzl` | Unpublished. [Caller checks](../scripts/native-run-conformance#zip-entry-streams) | APK and IPA entry streams. |
| `vionic-utils-fs` | Unpublished. [Caller checks](../scripts/native-run-conformance#mobile-filesystems) | Mobile SDK and executable discovery. |
| `vionic-utils-terminal` | Unpublished. [Caller checks](../scripts/native-run-conformance#mobile-terminal-output) | Capacitor device tables and progress output. |
| `vionic-utils-array` | Unpublished. [Caller checks](../scripts/native-run-conformance#executable-lookup-order) | Ionic executable lookup order. |
| `vionic-utils-stream` | Unpublished. [Caller checks](../scripts/native-run-conformance#process-output-capture) | Ionic process output capture. |
| `vionic-utils-object` | Unpublished. [Caller checks](../scripts/native-run-conformance#environment-keys) | Ionic environment keys. |
| `vionic-utils-process` | Unpublished. [Caller checks](../scripts/native-run-conformance#process-environments) | Ionic process environments. |
| `vionic-utils-subprocess` | Unpublished. [Caller checks](../scripts/native-run-conformance#mobile-commands) | Ionic subprocess execution. |
| `vionic-cli-framework-output` | Unpublished. [Caller checks](../scripts/native-run-conformance#mobile-cli-output) | Ionic CLI output. |
| `vprompts` | Unpublished. [Caller checks](../scripts/native-run-conformance#capacitor-prompts) | Capacitor terminal prompts. |
| `vopen` | Unpublished. [Caller checks](../scripts/native-run-conformance#desktop-launchers) | Capacitor desktop launchers. |
| `vtar` | Unpublished. [Caller checks](../scripts/native-run-conformance#capacitor-templates) | Capacitor template extraction. |
| `vnative-run` | Unpublished. [Caller checks](../scripts/native-run-conformance#native-device-commands) | Capacitor device commands. |
| `vcapacitor-cli` | Unpublished. [Caller checks](../scripts/native-run-conformance#mobile-sync) | Capacitor mobile sync. |
| `vbabel-helper-plugin-utils` | Unpublished. [Caller checks](../scripts/babel-plugin-utils-conformance) | Babel plugin declarations. |
| `vbabel-plugin-syntax-jsx` | Unpublished. [Caller checks](../scripts/babel-syntax-conformance#jsx) | Babel JSX syntax. |
| `vbabel-plugin-syntax-typescript` | Unpublished. [Caller checks](../scripts/babel-syntax-conformance#typescript) | Babel TypeScript syntax. |
| `vbabel-helper-skip-transparent-expression-wrappers` | Unpublished. [Caller checks](../scripts/babel-expression-conformance#wrappers) | Babel expression wrappers. |
| `vbabel-helper-annotate-as-pure` | Unpublished. [Caller checks](../scripts/babel-expression-conformance#pure) | Babel purity annotations. |
| `vbabel-plugin-transform-optional-chaining` | Unpublished. [Caller checks](../scripts/babel-short-circuit-conformance#optional) | Babel optional chaining. |
| `vbabel-plugin-transform-nullish-coalescing-operator` | Unpublished. [Caller checks](../scripts/babel-short-circuit-conformance#nullish) | Babel nullish defaults. |
| `vbabel-helper-module-imports` | Unpublished. [Caller checks](../scripts/babel-modules-conformance#imports) | Babel module imports. |
| `vbabel-helper-module-transforms` | Unpublished. [Caller checks](../scripts/babel-modules-conformance#transforms) | Babel module transforms. |
| `vbabel-plugin-transform-modules-commonjs` | Unpublished. [Caller checks](../scripts/babel-modules-conformance#commonjs-plugin) | Babel CommonJS plugin. |
| `vbabel-helper-optimise-call-expression` | Unpublished. [Caller checks](../scripts/babel-calls-conformance) | Babel call optimisation. |
| `vbabel-helper-member-expression-to-functions` | Unpublished. [Caller checks](../scripts/babel-members-conformance#members) | Babel member operations. |
| `vbabel-helper-replace-supers` | Unpublished. [Caller checks](../scripts/babel-members-conformance#supers) | Babel super operations. |
| `vbabel-helper-create-class-features-plugin` | Unpublished. [Caller checks](../scripts/babel-members-conformance#features) | Babel class feature helper. |
| `vbabel-plugin-transform-class-properties` | Unpublished. [Caller checks](../scripts/babel-members-conformance#properties) | Babel class properties. |
| `vbabel-plugin-transform-private-methods` | Unpublished. [Caller checks](../scripts/babel-members-conformance#methods) | Babel private methods. |
| `vbabel-plugin-transform-typescript` | Unpublished. [Caller checks](../scripts/babel-members-conformance#typescript) | Babel TypeScript transform. |
| `vbabel-preset-typescript` | Unpublished. [Caller checks](../scripts/babel-plugin-utils-conformance#preset) | Babel TypeScript preset. |
| `vpirates` | Unpublished. [Caller checks](../scripts/pirates-conformance) | CommonJS compile hooks. |
| `vkind-of` | Unpublished. [Caller checks](../scripts/pirates-conformance#kind-of) | Babel option classification. |
| `vis-plain-object` | Unpublished. [Caller checks](../scripts/pirates-conformance#is-plain-object) | Babel configuration records. |
| `vshallow-clone` | Unpublished. [Caller checks](../scripts/pirates-conformance#shallow-clone) | Shallow copies for Babel. |
| `vclone-deep` | Unpublished. [Caller checks](../scripts/pirates-conformance#clone-deep) | Deep copies for Babel. |
| `vpkg-dir` | Unpublished. [Caller checks](../scripts/pirates-conformance#pkg-dir) | Package root discovery. |
| `vfind-cache-dir` | Unpublished. [Caller checks](../scripts/pirates-conformance#find-cache-dir) | Babel cache discovery. |
| `vsource-map` | Unpublished. [Caller checks](../scripts/pirates-conformance#source-map) | Recast source maps. |
| `vsource-map-support` | Unpublished. [Caller checks](../scripts/pirates-conformance#source-map-support) | Babel mapped stack traces. |
| `vjson5` | Unpublished. [Caller checks](../scripts/pirates-conformance#json5) | JSON5 configuration. |
| `vbabel-register` | Unpublished. [Caller checks](../scripts/pirates-conformance#babel-register) | Babel CommonJS registration. |
| `vgraceful-fs` | Unpublished. [Caller checks](../scripts/pirates-conformance#graceful-fs) | Worker filesystem. |
| `vneo-async` | Unpublished. [Caller checks](../scripts/pirates-conformance#neo-async) | Worker batch iteration. |
| `vtmp` | Unpublished. [Caller checks](../scripts/pirates-conformance#tmp) | Temporary transforms. |
| `vwrite-file-atomic` | Unpublished. [Caller checks](../scripts/pirates-conformance#write-file-atomic) | Atomic worker writes. |
| `vbabel-plugin-syntax-flow` | Unpublished. [Caller checks](../scripts/pirates-conformance#babel-plugin-syntax-flow) | Flow syntax. |
| `vbabel-plugin-transform-flow-strip-types` | Unpublished. [Caller checks](../scripts/pirates-conformance#babel-plugin-transform-flow-strip-types) | Flow type removal. |
| `vbabel-preset-flow` | Unpublished. [Caller checks](../scripts/pirates-conformance#babel-preset-flow) | Flow preset. |
| `vast-types` | Unpublished. [Caller checks](../scripts/pirates-conformance#ast-types) | Recast syntax trees. |
| `vrecast` | Unpublished. [Caller checks](../scripts/pirates-conformance#recast) | Codemod source printing. |
| `vjscodeshift` | Unpublished. [Caller checks](../scripts/pirates-conformance#jscodeshift) | Astryx codemods. |
| `vbabel-helper-globals` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-types-conformance#globals) | Babel scope globals. |
| `vbabel-types` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-types-conformance#types) | Babel syntax operations. |
| `vbabel-compat-data` | Unpublished. [Caller checks](../scripts/babel-types-conformance#compat) | Babel compatibility data. |
| `vbabel-template` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-types-conformance#template) | Babel syntax templates. |
| `vnode-releases` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#node-releases) | Node release tables. |
| `velectron-to-chromium` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#electron-to-chromium) | Electron Chromium mapping. |
| `vbaseline-browser-mapping` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#baseline-browser-mapping) | Baseline minimum browser versions. |
| `vcaniuse-lite` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#caniuse-lite) | Global browser usage. |
| `vbrowserslist` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#browserslist) | Global browser targets. |
| `vbabel-helper-compilation-targets` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/browserslist-conformance#babel-compilation-targets) | Babel compilation targets. |
| `vbabel-parser` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-language-conformance#parser) | CLI and Firestore source analysis. |
| `vbabel-generator` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-language-conformance#generator) | Babel module generation and mappings. |
| `vbabel-traverse` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-language-conformance#traverse) | Babel traversal and Fast Refresh. |
| `vbabel-helpers` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-language-conformance#helpers) | Babel helper injection and execution. |
| `vbabel-core` | [Published with vbabel-core](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/babel-language-conformance#core) | Babel Core application transforms. |
| `vvitejs-plugin-react` | [Published with vvitejs-plugin-react](INSTALLATION.md#vite-and-babel). [Caller checks](../scripts/vite-react-conformance#react) | React JSX and Fast Refresh with Vite 8. |
| `vimmutable` | Unpublished. [Caller checks](../scripts/sass-helpers-conformance#values) | Sass immutable values. |
| `vcolorjs-io` | Unpublished. [Caller checks](../scripts/sass-helpers-conformance#color-values) | Sass color values. |
| `vbufbuild-protobuf` | Unpublished. [Caller checks](../scripts/sass-helpers-conformance#protocol) | Sass protobuf messages. |
| `vrxjs` | Unpublished. [Caller checks](../scripts/sass-helpers-conformance#streams) | Sass reactive streams. |
| `vrolldown-pluginutils` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Caller checks](../scripts/vite-react-conformance#filters) | Rolldown hook filters. |
| `vdetect-libc` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Caller checks](../scripts/vite-react-conformance#libc) | Linux C library detection. |
| `voxc-project-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#voxc-project-types) | Rolldown syntax tree declarations. |
| `vcsstype` | Unpublished. [Caller checks](../scripts/build-types-conformance#vcsstype) | React and Emotion CSS declarations. |
| `vreact-types` | Unpublished. [Caller checks](../scripts/react-types-conformance#vreact-types) | React frontend declarations. |
| `vreact-dom-types` | Unpublished. [Caller checks](../scripts/react-types-conformance#vreact-dom-types) | React DOM frontend declarations. |
| `vtiptap-extension-text-align` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Aligns headings and paragraphs in one selection. Checks saved values against allowed alignment keywords before emitting a style, including on the 2.x host. |
| `vtiptap-extension-link` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Keeps the SimpleEditor link popover, selection and paste behavior. Checks URL schemes when rendering saved marks and detects common web and email links without linkifyjs. |
| `vtiptap-extension-typography` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Preserves all 22 editor typing rules. Prevents repeated scans inside long numbers when checking for multiplication. |
| `vtiptap-extension-image` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Preserves uploaded image positions, filenames and the host schema on reload. Checks the data URL opt-in even for mixed case and leading whitespace. |
| `vtiptap-extension-task-item` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Keeps the app’s checkbox indicator visible and puts its accessible name on the input. Refreshes that name when task text changes and excludes nested task labels. |
| `vtiptap-extension-task-list` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Uses the host editor’s list command for the checklist toolbar, keyboard shortcut and saved list schema. No additional list runtime. |
| `vtiptap-extension-bold` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Preserves nested formatting when an imported weight clears bold. Handles toolbar selections and double delimiters through one editor instance. |
| `vtiptap-extension-italic` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Preserves bold spans when normal font style clears italics. Handles mixed toolbar selections and single delimiters in the same editor. |
| `vtiptap-extension-strike` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Keeps underline and strikethrough together on paste. Matches complete CSS keywords so a variable name containing line-through alone cannot add the mark. |
| `vtiptap-extension-code` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Uses exact backtick ranges for typing and paste on both editor versions. Keeps neighboring text intact and prevents other marks from formatting literal code. |
| `vtiptap-extension-code-block` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Preserves whitespace and language through HTML and JSON. Invalid VS Code metadata falls back to regular paste. Outdenting a selection of spaces can remove the whole selection safely. |
| `vtiptap-extension-blockquote` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Wraps selected blocks, preserves mixed formatting and lifts a later paragraph on Backspace without joining it to its neighbor. |
| `vtiptap-extension-heading` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | A single typing rule respects exactly the enabled heading levels. With levels 4, 1, 2 a single hash creates H1. Upstream turns it into H4. |
| `vtiptap-extension-paragraph` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor text blocks, heading and code toggles, nested items, trailing paragraphs and alignment. |
| `vtiptap-extension-hard-break` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor soft line breaks, continued marks, nested items and exiting code blocks. |
| `vtiptap-extension-document` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor root structure, nested blocks, empty documents and silent replacement. |
| `vtiptap-extension-text` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor inline text, Unicode, formatting boundaries, escaping and code whitespace. |
| `vtiptap-extension-list` | [Published 3.35.3 correction](INSTALLATION.md#tiptap-list-correction). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor toolbar, numbered and bulleted lists, nested items and keyboard boundaries, alongside separate task extensions. |
| `vtiptap-pm` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-editor-hosts). Shared ProseMirror modules and VPM cursor plugins for Tiptap. | [Checks](../scripts/tiptap-host-conformance). Bind core and all extensions to one PM host. Keep the editable ProseMirror view. |
| `vtiptap-react` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-editor-hosts). React editor lifecycle, toolbar context and upload node views for SimpleEditor. | [Checks](../scripts/tiptap-host-conformance). Requires the shared core. Covers deferred rendering and atomic uploads. |
| `vtiptap-extensions` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor undo, redo, drop and gap cursors and opt-out for the custom trailing paragraph. |
| `vtiptap-starter-kit` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | All sixteen direct kit dependencies are VPM packages. Core and PM are host peers. |
| `vtiptap-extension-horizontal-rule` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-starterkit). [Editor checks](../scripts/tiptap-marks-conformance) | Keeps surrounding text when inserting a divider. Places the cursor in the following block and reuses an existing heading or paragraph. |
| `vtiptap-extension-underline` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | SimpleEditor toolbar, keyboard and decorated paste. Disable the bundled copy with StarterKit 3. |
| `vtiptap-extension-highlight` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Color selection, switching, removal, paste and HTML updates. Requires multicolor mode for the editor palette. |
| `vtiptap-extension-subscript` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Simple editor subscript toolbar, shortcut and HTML round trips. The host supplies Tiptap core and its editor dependencies. |
| `vtiptap-extension-superscript` | [Published 3.35.3](INSTALLATION.md#tiptap-extensions). [Editor checks](../scripts/tiptap-marks-conformance) | Simple editor superscript toolbar, shortcut and HTML round trips. The host supplies Tiptap core and its editor dependencies. |
| `vtailwindcss-node` | [Published with the Tailwind adapters](INSTALLATION.md#tailwind-build-and-typography). [Build checks](../scripts/tailwind-build-conformance) | CSS layer imports, JS plugins, incremental builds and optimized maps. Requires Tailwind and Lightning CSS. Nested relative asset rebasing and TS plugin loading remain out of scope. |
| `vtailwindcss-vite` | [Published with the Tailwind adapters](INSTALLATION.md#tailwind-build-and-typography). [Build checks](../scripts/tailwind-build-conformance) | Vite 8 app styles, production optimization and development updates. The Tailwind compiler, Lightning CSS and Oxide scanner remain external engines. |
| `vmagic-string` | [Published with the Tailwind adapters](INSTALLATION.md#tailwind-build-and-typography). [Tailwind checks](../scripts/build-edits-conformance#tailwind-css-edits) | Literal media-query rewrites and source maps for the Tailwind optimizer. Other build tools can require a broader editing API. |
| `vestree-walker` | Unpublished. [Traversal checks](../scripts/build-edits-conformance#estree-traversal) | Rollup scope analysis. Vite loads the module through the SVG filter but makes no traversal calls in that path. No direct adoption needed for the filter. |
| `vestree-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#vestree-types) | BaseNode through @rollup/pluginutils 5.3.0 and vite-plugin-svgr 5.2.0. |
| `vwebxr-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#vwebxr-types) | Three.js 0.184.1 renderer, controller and session types in the immersive frontend. |
| `vbun-types` | [Published 1.5.0 r2](INSTALLATION.md#bun-test-declarations). [Caller checks](../scripts/build-types-conformance#vbun-types) | Site, Functions and SMTP tests on Bun 1.5.0 with Node 24 declarations. |
| `vsmtp-server-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#vsmtp-server-types) | Inbound connection, envelope, DATA, size and error handling. Keep `smtp-server` 3.19.17 for runtime behavior. |
| `vmailparser-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#vmailparser-types) | Promise parsing of buffered mail, grouped replies, message references and binary attachments. Keep `mailparser` 3.9.36 for runtime behavior. |
| `vthree-types` | Unpublished. [Caller checks](../scripts/build-types-conformance#vthree-types) | Three.js r184 scenes, meshes, materials, cameras, picking and example helpers. |
| `vjsdom` | [Published](INSTALLATION.md#test-windows). [Test windows](../scripts/testing-library-conformance#test-windows) | Isolated test windows, controlled forms, article checks, print previews and trusted scripts. Revision 2 adds window-scoped CSS.escape and inherited writing modes. |
| `vparse5` | [Published with vjsdom](INSTALLATION.md#test-windows). [Caller checks](../scripts/testing-library-conformance/parse5-contract.cjs) | HTML documents, fragments and serialization for the [window tree adapter](../packages/vparse5). |
| `vws` | Unpublished. [Caller checks](../scripts/testing-library-conformance/ws-contract.cjs) | WebSocket client connections for jsdom test windows. See the [scope](../packages/vws). |
| `ventities` | [Published with vjsdom](INSTALLATION.md#test-windows). [Character references and parse5](../scripts/testing-library-conformance#character-references) | Character references in documents, attributes and serialized markup. |
| `vcsstools-css-tokenizer` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS tokenization](../scripts/testing-library-conformance#css-tokenization) | CSS tokenization for declarations and component values. |
| `vcsstools-css-parser-algorithms` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS component values](../scripts/testing-library-conformance#css-component-values) | CSS component values used by the style and color parsers. |
| `vcsstools-css-calc` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS calculations](../scripts/testing-library-conformance#css-calculations) | Calculation expressions in style declarations. |
| `vcss-color-keywords` | [Published with vjsdom](INSTALLATION.md#test-windows). [Color names](../packages/vcss-color-keywords) | Named CSS colors for the conversion helpers. |
| `vcsstools-color-helpers` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS color conversions](../scripts/testing-library-conformance#css-color-conversions) | Color conversions for the style parser. |
| `vcsstools-css-color-parser` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS color parsing](../scripts/testing-library-conformance#css-color-parsing) | Color function parsing in computed styles. |
| `vasamuzakjp-css-color` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS style resolution](../scripts/testing-library-conformance#css-style-resolution) | Color resolution through vcssstyle. |
| `vcsstools-css-syntax-patches-for-csstree` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS syntax patches](../scripts/testing-library-conformance#css-syntax-patches) | Syntax patches for the declaration grammar in CSS Tree 3.2.1. |
| `vmdn-data` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS grammar data](../scripts/testing-library-conformance#css-grammar-data) | Declaration grammar data used by CSS Tree. Other subpaths are outside scope. |
| `vcss-tree` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS parsing and matching](../scripts/testing-library-conformance#css-parsing-and-matching) | Selector and declaration parsing for the test window. |
| `vcssstyle` | [Published with vjsdom](INSTALLATION.md#test-windows). [CSS declarations](../scripts/testing-library-conformance#css-declarations) | Inline styles, writing-mode and declaration lookup with vcss-tree. |
| `vacemir-cssom` | [Published with vjsdom](INSTALLATION.md#test-windows). [Stylesheet rules](../scripts/testing-library-conformance#stylesheet-rules) | Stylesheet rules, including dynamically inserted styles. |
| `vasamuzakjp-nwsapi` | [Published with vjsdom](INSTALLATION.md#test-windows). [DOM selector matching](../scripts/testing-library-conformance#dom-selector-matching) | Selector matching for the DOM query engine. |
| `vbidi-js` | [Published with vjsdom](INSTALLATION.md#test-windows). [Paragraph direction](../scripts/testing-library-conformance#paragraph-direction) | Paragraph direction for selectors. Visual text layout is outside scope. |
| `vasamuzakjp-dom-selector` | [Published with vjsdom](INSTALLATION.md#test-windows). [DOM selector queries](../scripts/testing-library-conformance#dom-selector-queries) | Document and element queries and matching style rules. |
| `vexodus-bytes` | Unpublished. [Byte decoding](../scripts/testing-library-conformance#byte-decoding) | The encoding.js and encoding-lite.js calls in jsdom. Other byte APIs are outside scope. |
| `vhtml-encoding-sniffer` | Unpublished. [HTML encoding detection](../scripts/testing-library-conformance#html-encoding-detection) | HTML document and frame encoding selection in jsdom. The app test harness normally supplies strings. |
| `vwhatwg-url` | Unpublished. [URL records](../scripts/testing-library-conformance#url-records) | jsdom records, window installers and component updates. The new upstream validation diagnostics are outside scope. |
| `vdata-urls` | Unpublished. [Data URLs](../scripts/testing-library-conformance#data-urls) | Inline resources and XHR in jsdom 27.4, including binary bytes. Application limits remain with the caller. |
| `vtldts-core` | Unpublished. [Cookie hostnames](../scripts/testing-library-conformance#cookie-hostnames) | Hostname and registrable domain stages for vtldts. No rule table or custom suffix API. |
| `vtldts` | Unpublished. [Cookie domains](../scripts/testing-library-conformance#cookie-domains) | Cookie domain lookups through tough-cookie 6.0.1. Review private rules when refreshing the data. |
| `vtough-cookie` | Unpublished. [Cookie jars](../scripts/testing-library-conformance#cookie-jars) | Synchronous jsdom jar and trusted snapshots. Excludes persistent and async stores. |
| `vtesting-library-dom` | [Published with the React adapter](INSTALLATION.md#react-component-and-hook-tests). [React test queries](../scripts/testing-library-conformance#react-test-queries) | React test adapter on real timers. Diagnostic text differs. Excludes suggestions and custom query builders. |
| `vtesting-library-react` | [Published with the React adapter](INSTALLATION.md#react-component-and-hook-tests). [React component tests](../scripts/testing-library-conformance#react-component-tests) | React 19.3 component and hook tests with real timers. Excludes legacy roots and fake timers. |
| `vopen-draft-logger` | Unpublished. [Mock request logging](../scripts/testing-library-conformance#mock-request-logging) | MSW browser interceptor diagnostics. All levels including debug respect the namespace filter. |
| `vpicomatch` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Path filters](../scripts/vite-files-conformance#path-filters) | Build patterns for Vite, Rollup and tinyglobby. No regex compiler or legacy micromatch internals. |
| `vfdir` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Directory discovery](../scripts/vite-files-conformance#directory-discovery) | Vite and tinyglobby file discovery. Grouped output and legacy count aliases are outside the app scope. |
| `vtinyglobby` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Vite glob discovery](../scripts/vite-files-conformance#vite-glob-discovery) | Vite discovery and build filters. Escaped route groups follow 0.2.17. |
| `vreact-refresh` | Unpublished. [React Fast Refresh in Vite](../scripts/react-refresh-conformance) | Babel transform for the Vite React plugin. That plugin ships its own browser runtime. |
| `vpostcss` | [Published in the Vite build group](INSTALLATION.md#vite-8-build-group). [Vite CSS processing](../scripts/postcss-conformance) | Vite 8.4.6 production and development URL rewriting. The site can drop its PostCSS peer and picocolors override. Custom syntax and arbitrary third-party plugin compatibility remain outside scope. |
| `vcrypto-js` | [Published](INSTALLATION.md#mock-accounts-and-contest-version-ids). [Frontend checks](../scripts/crypto-js-conformance#frontend-substitution) | Replace crypto-js and its type package together. Use the exported WordArray type in the mock API. Only the contest and mock caller subset is supported. |
| `vscheduler` | [Published 0.28.0](INSTALLATION.md#highlighting-and-scheduling). [React checks](../scripts/scheduler-conformance) | Verified through the React DOM 19.3.1 dependency override. Profiling and mock entries are outside scope. |
| `vprismjs` | [Published 1.30.0](INSTALLATION.md#highlighting-and-scheduling). [Code examples and JSON settings](../scripts/reader-conformance) | Replace prismjs and its type package together. Use the built-in registry and vprismjs/themes in the documentation helper. Custom grammars and plugins are outside scope. |
| `vprop-types` | [Published with the chart wrapper](INSTALLATION.md#charts-http-and-swipe-gestures). [Prop types for React components](../scripts/prop-types-conformance) | Explicit checks and library declarations. React 19 elements and bigint children are supported. Production skips validation. |
| `vreact-apexcharts` | [Published with the chart wrapper](INSTALLATION.md#charts-http-and-swipe-gestures). [React ApexCharts for family growth and dashboards](../scripts/react-apexcharts-conformance) | Packed Vite 8 import and family growth charts verified in Chrome. Switch the imports and mocks together. Keep React and the ApexCharts engine as peers. Browser wrapper only. |
| `vbabel-runtime` | Unpublished. [Babel runtime helpers for date pickers](../scripts/babel-runtime-conformance) | Only extends and objectWithoutPropertiesLoose in the date and time pickers. Map just those helper imports. |
| `vgooglemaps-js-api-loader` | Unpublished. Document-scoped Google Maps JavaScript loading for browser applications. | [Removal trial](../scripts/google-maps-conformance#dependency-removal-trial). Retire the unrouted example. If restored, verify the live map with an authorized browser key. |
| `vreact-google-maps-api` | Unpublished. React map and single-marker lifecycle for the VentiMath documentation example. | [Removal trial](../scripts/google-maps-conformance#dependency-removal-trial). Retire the unrouted example. If restored, verify the live map with an authorized browser key. |
| `vtapable` | Unpublished. [Tailwind resolver hooks](../scripts/tailwind-resolve-conformance) | Three hooks for the Tailwind resolver. Parallel and waterfall hooks are outside scope. |
| `venhanced-resolve` | Unpublished. [Tailwind styles and plugin resolution](../scripts/tailwind-resolve-conformance) | Synchronous filesystem configuration used by Tailwind. Requires vtapable. Check the Vite build before switching the application. |
| `vsupports-color` | Unpublished. [Sass diagnostic color](../scripts/sass-helpers-conformance) | Compiler diagnostic settings for Sass Embedded 2.3.0. |
| `vsync-message-port` | Unpublished. [Sass worker messages](../scripts/sass-helpers-conformance) | Worker transport for sync-child-process. Both ends of each channel must use VPM together. |
| `vsync-child-process` | Unpublished. [Sass child process](../scripts/sass-helpers-conformance) | Synchronous compiler transport for Sass Embedded 2.3.0 using vsync-message-port. |
| `vfast-string-truncated-width` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [Astryx CLI truncated width](../scripts/cli-width-conformance) | Astryx CLI prompt layout through fast-string-width and fast-wrap-ansi. |
| `vcli-width` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer terminal width for MSW setup prompts. |
| `vmute-stream` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer muted prompt output for MSW setup. |
| `vinquirer-ansi` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer cursor positioning and clearing for MSW setup. |
| `vinquirer-figures` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer prompt symbols and fallbacks for MSW setup. |
| `vyoctocolors-cjs` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer color output for MSW setup. |
| `vinquirer-type` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer confirmation types for MSW setup. |
| `vinquirer-core` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Inquirer prompt engine for MSW setup. |
| `vinquirer-confirm` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance) | Worker directory confirmation for MSW setup. |
| `vyargs-parser` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance#msw-commands) | MSW command arguments under yargs. |
| `vmarked` | Unpublished. [Tested in Chrome](../scripts/markdown-conformance#application-trial) | No active reader. Prefer removing the unused component and both upstream dependencies. If retained, vmarked supplies its own types. |
| `vmswjs-interceptors` | [Published](INSTALLATION.md#keyboard-shortcuts-mobile-detection-and-development-mocks) with `vmsw`. [Caller checks](../scripts/msw-conformance#request-matching) | Browser mock request matching and Fetch fallback. |
| `vxmldom` | Unpublished. [Caller checks](../scripts/plist-conformance#xml-reader) | Property list document reading. |
| `vxmlbuilder` | Unpublished. [Caller checks](../scripts/plist-conformance#xml-writer) | Property list and Capacitor XML output. |
| `vplist` | Unpublished. [Caller checks](../scripts/plist-conformance#apple-property-lists) | Apple XML settings and native device messages. |
| `vsax` | Unpublished. [Caller checks](../scripts/sax-conformance) | Strict XML callbacks for Capacitor and Android SDK metadata. |
| `vmsw` | [Published](INSTALLATION.md#keyboard-shortcuts-mobile-detection-and-development-mocks) with `vstatuses` and `vmswjs-interceptors`. [Combined application check](../scripts/msw-conformance#combined-application-check) | Replace the handler and browser imports together. Serve the worker from the development origin and keep its adapter import behind a build-time development check. |
| `vcliui` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance#msw-commands) | MSW help layout under yargs. |
| `vy18n` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance#command-locales) | MSW locale messages in yargs. |
| `vescalade` | Unpublished. [CLI checks](../scripts/terminal-layout-conformance#project-discovery) | Project discovery for yargs and Browserslist. |
| `vyargs` | Unpublished. [Caller checks](../scripts/terminal-layout-conformance#msw-command) | MSW worker setup command. |
| `vfast-string-width` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [Astryx CLI column counts](../scripts/cli-width-conformance) | Terminal column measurement for Astryx CLI labels and menus through vfast-string-truncated-width. |
| `vfast-wrap-ansi` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [Astryx CLI ANSI wrapping](../scripts/cli-width-conformance) | Word and grapheme wrapping for styled Astryx CLI prompts through vfast-string-width. |
| `vclack-core` | Unpublished. [Astryx CLI input and redraws](../scripts/cli-width-conformance) | Interactive input and terminal redraws for Astryx setup through vfast-wrap-ansi. |
| `vclack-prompts` | Unpublished. [Astryx CLI questions and progress](../scripts/cli-width-conformance) | Astryx setup questions, command logs and progress indicators through vclack-core. |
| `vcommander` | [Published with vastryxdesign-cli](INSTALLATION.md#astryx-design-tools). [Astryx and Capacitor CLI commands](../scripts/astryx-conformance) | Command routing and options for Astryx and Capacitor. |
| `vjiti` | Unpublished. [Astryx theme and plugin imports](../scripts/astryx-conformance) | Project-relative JavaScript and TypeScript imports for theme tooling. |
| `vslice-ansi` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [CLI checks](../scripts/terminal-layout-conformance) | Visible-column slicing for styled Capacitor CLI output. |
| `vwrap-ansi` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [CLI checks](../scripts/terminal-layout-conformance) | Terminal word wrapping for Ionic, CLIUI and command prompts. |
| `vrequires-port` | Unpublished. [Default port decisions for URL parsing](../scripts/testing-library-conformance#requires-port) | Verify the packed dependency in its consuming build before switching the site. |
| `vquerystringify` | Unpublished. [Flat query parsing and formatting for url-parse](../scripts/testing-library-conformance#querystringify) | Verify the packed dependency in its consuming build before switching the site. |
| `vuniversalify` | Unpublished. [Callback and promise adapters for file and cookie utilities](../scripts/testing-library-conformance#universalify) | Verify the packed dependency in its consuming build before switching the site. |
| `vset-cookie-parser` | Unpublished. [Combined Set-Cookie header splitting for React Router](../scripts/testing-library-conformance#set-cookie-parser) | Verify the packed dependency in its consuming build before switching the site. |
| `vis-node-process` | Unpublished. [Runtime selection for mock browser and server requests](../scripts/testing-library-conformance#is-node-process) | Verify the packed dependency in its consuming build before switching the site. |
| `vopen-draft-until` | Unpublished. [Async request results for the mock service worker](../scripts/testing-library-conformance#open-draft-until) | Verify the packed dependency in its consuming build before switching the site. |
| `voutvariant` | Unpublished. [Assertion and message formatting for MSW](../scripts/testing-library-conformance#outvariant) | Verify the packed dependency in its consuming build before switching the site. |
| `vstrict-event-emitter` | Unpublished. [Typed event delivery for mock request lifecycles](../scripts/testing-library-conformance#strict-event-emitter) | Verify the packed dependency in its consuming build before switching the site. |
| `vopen-draft-deferred-promise` | Unpublished. [Externally completed promises for intercepted requests](../scripts/testing-library-conformance#open-draft-deferred-promise) | Verify the packed dependency in its consuming build before switching the site. |
| `vheaders-polyfill` | Unpublished. [Multipart headers and mock response cookies for MSW](../scripts/testing-library-conformance#headers-polyfill) | Verify the packed dependency in its consuming build before switching the site. |
| `vpunycode` | Unpublished. [Unicode label encoding and decoding for tr46](../scripts/testing-library-conformance#punycode) | Verify the packed dependency in its consuming build before switching the site. |
| `vlz-string` | Unpublished. [Testing Playground URL compression for DOM diagnostics](../scripts/testing-library-conformance#lz-string) | Verify the packed dependency in its consuming build before switching the site. |
| `vpath-exists` | Unpublished. [File existence checks for package discovery](../scripts/testing-library-conformance#path-exists) | Verify the packed dependency in its consuming build before switching the site. |
| `vp-try` | Unpublished. [Immediate promise invocation for concurrency-limited file lookup](../scripts/testing-library-conformance#p-try) | Verify the packed dependency in its consuming build before switching the site. |
| `vis-number` | Unpublished. [Numeric input checks for glob range generation](../scripts/testing-library-conformance#is-number) | Verify the packed dependency in its consuming build before switching the site. |
| `vto-regex-range` | Unpublished. [Decimal range patterns for fill-range and brace globs](../scripts/testing-library-conformance#to-regex-range) | Verify the packed dependency in its consuming build before switching the site. |
| `vhas-flag` | Unpublished. [Exact command-line flag checks for Sass color selection](../scripts/testing-library-conformance#has-flag) | Verify the packed dependency in its consuming build before switching the site. |
| `visobject` | Unpublished. [Non-array object checks for nested configuration cloning](../scripts/testing-library-conformance#isobject) | Verify the packed dependency in its consuming build before switching the site. |
| `vkleur` | Unpublished. [Capacitor terminal colors](../scripts/env-paths-conformance#capacitor-terminal-colors) | Check both the CLI and nested prompts resolution when adopting. |
| `vuntildify` | Unpublished. [Capacitor home paths](../scripts/env-paths-conformance#capacitor-home-paths) | Account for newly expanded current-user names when replacing the Ionic 4.0.0 dependency. |
| `varia-query` | [Published with the React adapter](INSTALLATION.md#react-component-and-hook-tests). The [Testing Library and Jest DOM comparisons](../scripts/testing-library-conformance#role-queries) cover 139 role property sets and all 112 current HTML descriptors. | Used through the test tooling. The [combined app comparison](../scripts/testing-library-conformance#ventimath-comparison) covers both installed versions. Other consumers may require additional role metadata. |
| `vansi-styles` | [Published with vwrap-ansi](INSTALLATION.md#terminal-layout). [Testing Library's diagnostic formatter](../scripts/testing-library-conformance) uses this helper in frontend tests. The current and pinned palettes pass the packed comparison. | Verify the published archive with pretty-format 27.5.1. The site also installs older and newer copies for other tools. A blanket override is unverified. |
| `vdom-accessibility-api` | [Published with the React adapter](INSTALLATION.md#react-component-and-hook-tests). [Verified](../scripts/dom-accessibility-api-conformance) role queries, names and descriptions in jsdom and Chrome for the frontend test path. | Check both Testing Library DOM and Jest DOM in a frozen site install before adopting. No direct production import is needed. |
| `vdequal` | Unpublished. Verified through [Testing Library DOM and aria-query](../scripts/dequal-conformance) on the frontend test path. | Scope any adoption to `aria-query` 5.3.0. Both 5.3.2 and `varia-query` already omit the dependency. No direct site import is needed. |
| `vtailwindcss-typography` | [Published with the Tailwind adapters](INSTALLATION.md#tailwind-build-and-typography). [Verified](../scripts/tailwindcss-typography-conformance#release-candidate) prose, dark inversion and excluded widgets. | Switch the CSS directive. The plugin generates selectors without a parser override. |
| `vpostcss-selector-parser` | Unpublished. The [Typography checks](../scripts/postcss-selector-parser-conformance) cover the Help Center and documentation stylesheet. | VPM Typography emits its own selectors. Check other tooling separately before replacing its parser. |
| `vutil-deprecate` | Unpublished. [Verified](../scripts/util-deprecate-conformance) legacy selector warnings and browser behavior. | The VPM selector parser eliminates this dependency. Check remaining stream callers separately. |
| `vlucide-react` | [Published 1.94.0 r2](INSTALLATION.md#line-icons-and-the-astryx-neutral-theme) for 79 direct names and all 30 neutral theme slots. | Switch direct imports and map the theme's bare import in Vite. |
| `vmui-icons-material` | [Published 9.6.0 r2](INSTALLATION.md#material-icons) for all 31 icons, including Apple. | Use the existing Material host. Confirm both native authentication actions on iOS. |
| `vmui-x-date-pickers` | [Published 9.20.0 r2](INSTALLATION.md#material-lab-and-date-pickers) for calendar events and note reminders. Incomplete edits invalidate the previous timestamp. | Switch the adapter, provider and fields together. Use r2 for partial edits and keyboard repair. |
| `vmui-lab` | [Published 9.0.0-beta.11](INSTALLATION.md#material-lab-and-date-pickers) for responsive Masonry and activity timelines. | Switch the four Lab imports and check notes, notifications and activity layouts. |
| `vmui-material` | Published as `vmui-material-9.5.0-r4`: 100 app-scoped components, public colors and theme factories; exact archive, app build, focused caller and Chrome gates pass, including the unchanged npm date pickers. | Merge the VPM-name consumer pins and third-party resolver mappings, then review signed-in routes and adopt in the app. Unobserved unused families remain outside scope. |
| `vmui-system`, `vmui-utils`, `vmui-styled-engine`, `vmui-private-theming` | Published with Material, with a single verified theme/styling dependency graph. | Adopt the matching closure together; do not retain conflicting old VPM Emotion pins or override URLs. App acceptance remains separate. |
| `vnotistack`, `vi18next` / `vreact-i18next` | Published as `vnotistack-3.0.2` and `vreact-i18next-18.0.1-r2`, with exact dependency closures and verified public installs. | App adoption and notification/language-switch acceptance. Custom transitions and unobserved plugin/rich-text APIs remain outside scope. |
| `vreact-hook-form`, `vhookform-resolvers`, `vzod` | Published together as `vreact-hook-form-7.92.0`; public installs, types and installed form-stack checks pass. | App adoption and current route/form acceptance. The source-schema audit is refreshed at f9482ea6. Zod's entire internal/plugin protocol and Hook Form's dynamic field-array/lens APIs are not implemented. Zod parsing regressions remain documented; they are not missing functionality or an automatic publication veto. |
| `vdate-fns` | Published as `vdate-fns-4.4.0`, including all declared per-function/locale entries; plain Date/en-US and unchanged MUI adapter checks pass. | App adoption, including explicit mapping of MUI's date-fns imports to vdate-fns, and route/picker acceptance. Other locales, FP and UTCDate/TZDate modes are outside scope. |
| `vmoment` | [FuseCountdown checked in Chrome](../scripts/moment-conformance/README.md#site-trial). Unpublished. | Rename the runtime import and the `vmoment/moment` type path together. The templates and documentation only need fixed units and local dates. Formatting, plugins and contest clocks are outside this scope. |
| `vfirebase-admin`, `vfirebase-functions` | [Published together](INSTALLATION.md#firebase-admin-and-functions). | Switch both SDKs together and generate a fresh manifest for CLI discovery after each build. |
| Firestore, Storage, GAX, Auth and tracing | [Six clients published together](INSTALLATION.md#firestore-and-storage-sdks). | [Isolated Functions check](ADOPTION.md#firestore-and-storage-sdk-trial) passed. Check application adoption separately. |
| `vexpress` 5.3.0, `vrouter` 2.3.0 and their HTTP dependencies | [Published with Firebase Functions](INSTALLATION.md#firebase-admin-and-functions). [Backend coverage](BACKEND.md) lists the implementations. | Use the host overrides only with Functions Framework 5.0.2. |
| `vfunctions-framework` | [Buildpack launch verified](../packages/vfunctions-framework#google-buildpack-integration) with both Firebase install layouts. [Published with Stripe](INSTALLATION.md#functions-host-and-payments). | Keep the buildpack dependency key and remove the six host overrides. |
| Older HTTP, encoding and telemetry helpers | [The application tracing profile](../packages/vopentelemetry-api/README.md) shipped independently of the broader workspace implementation. | Keep the broader distribution out of the Functions archive. |
| `vstripe` | [Compiled Checkout and webhook handlers verified](../scripts/stripe-conformance#functions-integration). [Published with the host](INSTALLATION.md#functions-host-and-payments). | Preserve the existing API version and confirm in staging. Other Stripe resources remain outside scope. |
| `vuuid` | [Browser v4 and UUID 9 server surface verified](../scripts/uuid-conformance/README.md). [Published](INSTALLATION.md#mock-accounts-and-contest-version-ids). | Import `v4` from `vuuid/v4` in the mock record helper. Keep other UUID 11 imports separate. |
| `vprosemirror-dropcursor` | [Published 1.8.4](INSTALLATION.md#tiptap-editor-hosts). Drag feedback and valid drop positions in the Tiptap editor on the shared PM host. | Pinned by vtiptap-pm. Use the same PM archive for the Core peer. |
| `vprosemirror-gapcursor` | [Published 1.4.1](INSTALLATION.md#tiptap-editor-hosts). Keyboard and pointer selections between non-text blocks in Tiptap on the shared PM host. | Pinned by vtiptap-pm. Use the same PM archive for the Core peer. |
| `vprosemirror-model` 1.26.0 and `vprosemirror-transform` 1.14.0 | [Published with editor r2](INSTALLATION.md#tiptap-editor-hosts). Shared nodes, steps and selections. | Use one model instance across the kit and extensions. |
| `vprosemirror-state`, `-schema-list`, `-commands`, `-history`, `-keymap`, `vorderedmap`, `vrope-sequence` and `vw3c-keyname` | [Published with editor r2](INSTALLATION.md#tiptap-editor-hosts). | [Verified](../scripts/release-verification/2026-12-31-vtiptap-react-r2.json) nested lists, shortcuts, selection and history. |
| `vtiptap-core` | [Published 3.35.3 r2](INSTALLATION.md#tiptap-editor-hosts). | Bind the original peer names to the shared Core and PM archives. The integrated host omits tables. |
| `vprosemirror-view` | [Published with editor r2](INSTALLATION.md#tiptap-editor-hosts). Editable SimpleEditor view. | Real IMEs, mobile keyboards, drag moves and broader browser selection still need verification. |
| `vredux` | Store APIs implemented and tested; unreleased. | No present need to add it for the app's VPM drag-and-drop: `vhello-pangea-dnd` has no Redux runtime dependency. A new actual caller would justify a release. |
| `vtanstack-react-virtual` / `vtanstack-virtual-core` | Finished for documented single-lane table virtualization scope; unreleased. | A paired release and app caller acceptance when virtualization is enabled. Current flat table callers do not explicitly enable it; installing another package alone creates no feature. Masonry/end-anchored feeds and iOS momentum are excluded. |
| `vobject-hash`, `vordered-map`, `vfunctional-red-black-tree` | Not needed by the current owned caller graph; retained comparison/legacy code, not completed independent replacements. | Their callers eliminated them. Do not publish or rebuild them merely to increase a count. |
| `vnode-types`, `vundici-types` | The root packages target Node 22 and Undici 6. A separate [Node 24 web profile](../packages/vundici-types/node24/) covers the web imports in `@types/node@24.19.5`. | Keep Node 24 declarations. The [published web profile](INSTALLATION.md#bun-test-declarations) covers only Node’s imports. [Isolated checks](../scripts/node24-types-conformance/). |
| Build-tool leaves, source-map helpers and other small frontend foundations | Built to documented contracts, generally unpublished; not all have a current app caller. | Choose current callers, pack the needed closure and repeat fresh-install/caller gates. Babel helpers do not replace Babel itself. Redoc-only `vdecko` / `veventemitter3` evidence is historical after the viewer's removal. No need to adopt packages whose callers disappeared. |

Notifications, the translation pair, the form stack and date utilities now have
consumer releases; [pins and migration scope](INSTALLATION.md#notifications-translations-forms-and-date-utilities)
are available. Their adoption need not wait for Material, the editor or a
backend-wide cutover. Publication is not an application deployment.

[Backend scope](BACKEND.md), [frontend scope](FRONTEND.md), package READMEs and
provenance remain the detailed contract. The status above does not assert that
all historical package tests were rerun on the day of this inventory.
