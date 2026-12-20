# vtype-fest

Use `PartialDeep` to describe a change to nested settings without sending every
setting. This package ships only TypeScript declarations. It adds no runtime
code and has no dependencies.

```ts
import type { PartialDeep } from 'vtype-fest';

type Settings = {
  theme: { contrast: number; mode: 'light' | 'dark' };
  links: Array<{ id: string; title: string }>;
};

const patch: PartialDeep<Settings> = { theme: { mode: 'dark' } };
```

## Array behavior

By default, a supplied list replaces the previous list. Each link in the
example must still have both an ID and a title. To permit partial items,
use `PartialDeep<Settings, { recurseIntoArrays: true, allowUndefinedInNonTupleArrays: false }>`.
Omitting the second flag in recursive mode permits undefined list entries.
Tuples preserve their positions, and recursive tuple elements become optional.

## Scope

The target is type-fest 4.40.0, used by VentiMath. The root and
`vtype-fest/source/partial-deep` both export `PartialDeep` and
`PartialDeepOptions`. Use type-only imports. The 6.0.3 control descends into
arrays by default and no longer exposes that subpath.

Tests cover nested records, discriminated unions, recursive navigation trees,
read-only keys, maps, sets, functions, dates and regular expressions. Other
type-fest helpers and runtime merge behavior are outside this package.
