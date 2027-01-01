# vlodash

An independent, dependency-free implementation of the Lodash operations used
in the VentiMath site. The compatibility fixtures exercise both the site's
4.17.21 baseline and 4.18.1. The version identifies the comparison target.

```ts
import _, { debounce } from 'vlodash';
import isEqual from 'vlodash/isEqual';

const settings = _.merge({}, defaults, overrides);
const changed = !isEqual(previous, settings);
const update = debounce(saveSettings, 300);
// On unmount
update.cancel();
```

## Caller coverage

| Use | Operations |
| --- | --- |
| Navigation, courses and labels | `countBy`, `find`, `map`, `filter`, `reject`, `some`, `xor` |
| Notifications and galleries | `orderBy` and `sortBy` with stable ties |
| Models, preferences and forms | `defaults`, `merge`, `set`, `setWith`, `transform`, `uniqueId` |
| Charts and change detection | `clone`, `cloneDeep`, `isEmpty`, `isObject`, `isEqual` |
| Search, mail and input | `deburr`, `truncate`, `debounce` with `cancel` and `flush` |
| Sidebar | `times` and the numeric `_(count).times(fn)` form |

Each helper is available through the default object and as a named ESM export.
The `isEqual` subpath can be imported by itself. All entry points share a
counter within a loaded package instance.

## Integration

At the [tested revision](../../scripts/lodash-conformance/verification.json),
75 site files imported Lodash. Replace the default and named imports with
`vlodash` and change the deep comparison hook to `vlodash/isEqual`.
The archive supplies both module systems' declarations. Remove the direct
`lodash` and `@types/lodash` dependencies together. Keep other packages'
own Lodash dependencies and standalone utilities such as `lodash.merge` separate.

If the Vite config explicitly lists `lodash` in `optimizeDeps.include`, update
that entry to `vlodash` too. An import rewrite alone leaves the development
server looking for an uninstalled dependency. In the later site trial, all
73 current importers typechecked against the packed declarations, including
the deep comparison hook. An isolated Bun 1.5.0 resolution removed two lock
records and added one. The original 75-file comparison remains linked above.

Navigation search uses `countBy(pages, 'title')` to decide which page
labels need a parent name. It accepts literal property keys and single-value
callbacks. Titles such as `constructor` and `__proto__` count like any other
title. The returned object has the normal object prototype.

## Scope and differences

- Collections support arrays and records, callback predicates, direct property
  names and object matches. Property names in collection lookups are literal.
  General wrapper chains, mixins, deep predicate paths and tuple shorthands
  are outside this implementation.
- Settings writes mutate the target. Use an empty merge target to isolate
  nested settings. `clone` is shallow. Merge descends through arrays by
  index and plain objects by own enumerable string keys. It ignores inherited
  settings. The write helpers skip `__proto__`, `constructor` and `prototype`.
  An unsafe path is rejected before creating any intermediate objects.
- Deep copies support ordinary records, arrays, dates, maps, sets and typed
  data. Custom instances retain identity. Map comparisons distinguish keys
  from values. Primitive values are distinct from boxed equivalents.
- `truncate` handles `length` and `omission`, measuring extended graphemes
  with `Intl.Segmenter`. It can keep clusters intact that older splitting
  rules would divide. Separator-based truncation is outside scope.

Run `npm --prefix scripts/lodash-conformance ci --ignore-scripts`, then run
`scripts/lodash-conformance/check.cjs` with Node and Bun for app-shaped
comparisons. The [isolated measurements](bench/results/README.md) use 4.18.1.
Their inputs are synthetic and measure individual operations.

For the [Chrome comparison](bench/results/chrome.json), also install
the [browser tools](../../scripts/reader-conformance/). Run
`OUTPUT=packages/vlodash/bench/results/chrome.json node packages/vlodash/bench/browser.cjs`
from the repository root. Counting titles across 64 links took 38.8% less
time than Lodash 4.17.21 in four balanced pairs with identical final counts.
The two same-source controls varied by up to 4.4%. This measures the title
count only. It excludes rendering and navigation.
