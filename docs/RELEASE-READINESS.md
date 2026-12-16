# Release readiness

Snapshot: December 7, 2026. The workspace has **290 package folders**. GitHub has
**24 release families**, with 59 published revisions and archives for **95 distinct
package folders**. Thus 195 folders have no published archive. A release family
can contain many dependencies; neither folder count nor release count is an app
adoption count. The removed CSS-to-React-Native chain is one example of a published
family that the app no longer needs. The notification, translation, form and
date utility releases add eight previously unpublished package folders. The
standalone vpngjs archive adds fixture writing to an already-published package.
The corrected `vpngjs-7.0.0` tag supersedes `pngjs-7.0.0`; those two tags count
as one package family, with unchanged runtime and declarations.
The Material release adds the five vmui package folders within its complete
22-package runtime closure. The r2 adoption fixes, the r3 Popper transition fix
and vmaterial-react-table r4 VPM peer migration add revisions, not package folders. The old and v-prefixed
Material React Table tags count as one family. Direct app adoption is separate.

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

`vstrip-ansi` adds an independent dependency-free terminal control scanner. Current
recognizer comparisons, pinned upstream tests, unchanged Ionic formatting callers
and exact archives pass on Node/Bun. It corrects C1-only stripping and avoids
runtime-native differences. The CLI layout helper now uses it together with vstring-width, with full
layout/caller checks and a packed 15-package glob command closure. Publication
and app adoption remain pending.

`vget-east-asian-width` adds the independently generated Unicode 18.0.0 lookup,
matching get-east-asian-width 1.7.0 across all code points. Current string-width
caller checks and fresh archives pass. It is not published or adopted; the app
currently has older width callers. `vstring-width` now implements the current whole-string API over the two owned
helpers; its original/current tests and Ionic callers pass. Its three-package
closure is built but not published.

There is a publication backlog: development has outpaced packaging and adoption.
The whole project does not need to be finished before more packages can ship.
However, implementation tests, independence of the runtime, a consumable release,
and acceptance in the current app are separate requirements. Some old catalog
entries blurred those boundaries.

| Group | Current state | What stands between it and app use |
| --- | --- | --- |
| `vmui-material` | Published as `vmui-material-9.5.0-r3`: 100 app-scoped components, public colors and theme factories; exact archive, app build, focused caller and Chrome gates pass, including the unchanged npm date pickers. | Merge the VPM-name consumer pins and third-party resolver mappings, then review signed-in routes and adopt in the app. Unobserved unused families remain outside scope. |
| `vmui-system`, `vmui-utils`, `vmui-styled-engine`, `vmui-private-theming` | Published with Material, with a single verified theme/styling dependency graph. | Adopt the matching closure together; do not retain conflicting old VPM Emotion pins or override URLs. App acceptance remains separate. |
| `vnotistack`, `vi18next` / `vreact-i18next` | Published as `vnotistack-3.0.2` and `vreact-i18next-18.0.1`, with exact dependency closures and verified public installs. | App adoption and notification/language-switch acceptance. Custom transitions and unobserved plugin/rich-text APIs remain outside scope. |
| `vreact-hook-form`, `vhookform-resolvers`, `vzod` | Published together as `vreact-hook-form-7.92.0`; public installs, types and installed form-stack checks pass. | App adoption and current route/form acceptance. The source-schema audit is refreshed at f9482ea6. Zod's entire internal/plugin protocol and Hook Form's dynamic field-array/lens APIs are not implemented. Zod parsing regressions remain documented; they are not missing functionality or an automatic publication veto. |
| `vdate-fns` | Published as `vdate-fns-4.4.0`, including all declared per-function/locale entries; plain Date/en-US and unchanged MUI adapter checks pass. | App adoption, including explicit mapping of MUI's date-fns imports to vdate-fns, and route/picker acceptance. Other locales, FP and UTCDate/TZDate modes are outside scope. |
| `vmoment` | Finished for FuseCountdown's fixed-unit/date arithmetic scope; unreleased. | Small release and caller check. The caller is coming-soon templates, not contest exam timers; this is lower priority than broadly used app dependencies. Full Moment formatting/plugins are not implemented. |
| `vfirebase-admin`, `vfirebase-functions`, `vgoogle-auth-library`, `vgoogle-cloud-firestore`, `vgoogle-cloud-storage` | Application-facing implementations complete for their documented scope; unreleased. Not the entire upstream SDK surface. | Reconcile current app imports, review the complete runtime closure for retained upstream implementations, package immutable internal URLs, then run deployment-style install, Functions discovery/emulator/caller tests and credential/transport acceptance. No deployment is implied. |
| `vgoogle-gax`, `vgrpc-js` and protocol foundations | App-used Firestore/client paths implemented and tested; unpublished. Some packages retain attributed protocol data and unused compatibility/server runtime. | Separate generated data from executable code and keep unnecessary retained runtime out of an all-in-house consumer closure. Validate retries, streams, cancellation, auth and transaction behavior through the SDK callers when publishing. |
| `vexpress` 5.3.0, `vrouter` 2.3.0, `vpath-to-regexp` 8.4.2, `vparseurl` 1.3.3, `vsend` 1.2.1, `vserve-static` 2.2.1, `vms` 2.1.3, `vdebug` 4.4.3, `vstatuses` 3.0.0, `vhttp-errors` 2.0.1, `vencodeurl` 3.0.1, `vescape-html` 1.0.3, `vetag` 2.0.0, `vfresh` 3.0.0, `vee-first` 1.1.1, `von-finished` 2.4.2, `vfinalhandler` 2.1.1, `vcontent-type` 3.1.1, `vmedia-typer` 2.0.0, `vtype-is` 3.0.0, `vnegotiator` 1.1.0, `vaccepts` 2.0.0, `vrange-parser` 2.0.0, `vvary` 2.0.0, `vcontent-disposition` 3.1.0, `vcookie` 2.0.2, `vmime-types` 3.0.2, `vcookie-signature` 1.2.2, `vmerge-descriptors` 2.0.0, `vonce` 1.4.0, `vforwarded` 0.2.0, `vipaddr` 2.5.0, `vproxy-addr` 2.0.8, `vdepd` 2.0.0, `vbytes` 3.1.2, `vqs` 6.17.2, `viconv-lite` 0.7.3 | Independently implemented and verified on Node 24/Bun: upstream comparisons with package-specific differences, local regressions, Functions Framework/Firebase callers and packed-install gates. **Finished runtime, unreleased.** | Finish the remaining HTTP dependency rewrites (including `vraw-body` and `vbody-parser`), then prepare a consumer release and verify actual app adoption. Current package versions describe the implemented targets. |
| `vfunctions-framework` | Functionally tested but still upstream-derived. **Independent rewrite pending.** | Rewrite the framework's app-used runtime, then rerun HTTP, callable, discovery and packed consumer gates. |
| Older HTTP/encoding/XML/telemetry helpers | Built compatibility implementations with tests, unpublished; source status varies. | Do not blanket-label them independent. Known source-derived entries include `vnode-fetch`, `viconv-lite`, `vproto3-json-serializer`, `vfast-xml-parser`, `vfast-xml-builder` and `vopentelemetry-api`. Check executable code versus attributed tables/declarations, rewrite app-used retained runtime where required, and release through their callers. |
| `vstripe` | Checkout and signed snapshot webhook APIs finished for the documented app scope; unreleased. | Publish the dependency-free archive; validate the SDK API-version transition (target 23.1.0 versus app 17.7.0), raw-body verification and existing fulfillment caller. Other Stripe resources are not implemented. |
| `vuuid` | UUID 9 backend contract implemented; not a general replacement for the app's UUID 11 browser dependency. | Verify the current browser caller and remove Node-only crypto assumptions or use the caller's native UUID facility. Do not repin it globally just because v4 exists. |
| `vprosemirror-model`, `-transform`, `-state`, `-schema-list`, `-commands`, `-history`, `-keymap` and helpers | Documented model/editing units implemented, unreleased; whole editor acceptance still pending. | Preserve the requested feature-complete editor gate. Do not sell these as a complete editor cutover. Some can technically ship separately, but they do not complete View/input behavior. |
| `vprosemirror-view` | Partial, parked: decorations/read-only rendering; no public EditorView. | Hit testing, node views, native selection/input, IME, clipboard and full editor/browser acceptance. This is real implementation work, not a missing release tag. |
| `vredux` | Store APIs implemented and tested; unreleased. | No present need to add it for the app's VPM drag-and-drop: `vhello-pangea-dnd` has no Redux runtime dependency. A new actual caller would justify a release. |
| `vtanstack-react-virtual` / `vtanstack-virtual-core` | Finished for documented single-lane table virtualization scope; unreleased. | A paired release and app caller acceptance when virtualization is enabled. Current flat table callers do not explicitly enable it; installing another package alone creates no feature. Masonry/end-anchored feeds and iOS momentum are excluded. |
| `vobject-hash`, `vordered-map`, `vfunctional-red-black-tree` | Not needed by the current owned caller graph; retained comparison/legacy code, not completed independent replacements. | Their callers eliminated them. Do not publish or rebuild them merely to increase a count. |
| `vnode-types`, `vundici-types` | Declaration-only work based on Node 22 / Undici 6; not runtime replacements. | Refresh to the supported Node baseline and check current consumers before adoption. Their old baseline is not an invitation to restore Node 22 runtime support. |
| Build-tool leaves, source-map helpers and other small frontend foundations | Built to documented contracts, generally unpublished; not all have a current app caller. | Choose current callers, pack the needed closure and repeat fresh-install/caller gates. Babel helpers do not replace Babel itself. Redoc-only `vdecko` / `veventemitter3` evidence is historical after the viewer's removal. No need to adopt packages whose callers disappeared. |

Notifications, the translation pair, the form stack and date utilities now have
consumer releases; [pins and migration scope](INSTALLATION.md#notifications-translations-forms-and-date-utilities)
are available. Their adoption need not wait for Material, the editor or a
backend-wide cutover. Publication is not an application deployment.

[Backend scope](BACKEND.md), [frontend scope](FRONTEND.md), package READMEs and
provenance remain the detailed contract. The status above does not assert that
all historical package tests were rerun on the day of this inventory.
