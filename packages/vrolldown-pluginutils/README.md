# vrolldown-pluginutils

Hook filters for Rolldown 1.6 and Vite 8. The reference API is @rolldown/pluginutils 1.1.2. Both the root and `/filter` entry expose the same functions.

```js
import { exclude, id, include, interpreter } from "vrolldown-pluginutils";

const rules = [
  exclude(id(/\/node_modules\//)),
  include(id(/\.[jt]sx?$/, { cleanUrl: true })),
];
interpreter(rules, "", "/src/Panel.tsx?import"); // true
```

The first matching rule wins. A list containing an inclusion rejects unmatched modules. Exclusions alone allow everything else. ID strings match literally in the JavaScript interpreter, while code strings match substrings. Use a regular expression for a path pattern. The native bundler evaluates the filter records with its own matching rules.

`makeIdFiltersToMatchWithQuery` extends end anchors while preserving escaped dollars and character classes. Global and sticky expressions in the interpreter always start at zero and leave the caller’s `lastIndex` untouched. In the 1.1.2 comparison a repeated global filter alternates between true and false.

The target is synchronous build filters. `filterVitePlugins` flattens nested arrays and checks synchronous build predicates against an empty config in production mode. It retains plugins when the predicate throws. The interpreter keeps query state local to each evaluation. It does not consume a caller-supplied query cache.

[Caller checks](../../scripts/vite-react-conformance#filters) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
