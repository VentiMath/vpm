# vpicomatch

Glob filters and directory-prefix scanning for Vite 6.4.1, Rollup pluginutils
5.3.0 and tinyglobby. Targets picomatch 4.0.7 with an additional comparison
against VentiMath's 4.0.3.

```js
import picomatch from "vpicomatch"

const include = picomatch("src/**/*.{ts,tsx}", { ignore: "**/*.test.*" })
include("src/app/(control-panel)/page.tsx") // true
picomatch.scan("src/components/**/*.tsx").base // "src/components"
```

The callable export accepts a pattern or a list of alternatives. Paths
follow POSIX slash conventions by default on Unix. Use the windows option
for backslash-separated input. The matcher handles hidden paths, globstars,
case selection, braces, classes, extglobs, escapes and ignored files.
The scanner returns a fixed base, dynamic suffix and optional parts. Single
segments and leading separators follow the 4.0.7 parts convention.

[VPM's segment compiler](../vminimatch) handles nested matches and bounded
brace expansion. Directory matching is iterative. A single short pattern
can be reused by successive Rollup calls. The implementation limits a
pattern to 65,536 code units and a path traversal to two million steps per
row. No generated regular expression is needed.

The supported API is boolean matching, isMatch, matchBase and scan for the
build patterns above. Regex generation, captures, parser tokens, arbitrary
regex syntax, callbacks and general micromatch 2.x compatibility are outside
this scope. The package is unpublished.

[Comparisons](../../scripts/vite-files-conformance#path-filters) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)

### jscodeshift

The [worker ignore checks](../../scripts/pirates-conformance#worker-ignore-rules) exercise `isMatch` with dotfiles and lists through jscodeshift 17.3.0. This covers the observed ignore rules. Multi-digit brace ranges and some negated groups differ from micromatch 4.0.8, so avoid a general registry override.
