# vuntildify

Expand the home directory shorthand in paths used by Ionic's terminal formatter and Capacitor's native project checks.

```js
import untildify from "vuntildify"
const outputDirectory = untildify("~/projects/build")
```

Only the first path component is examined. Forward and backslashes, repeated separators, Unicode and relative path segments are preserved. No filesystem lookup or shell expansion is performed on the input. Ionic resolves and shortens the resulting path separately.

The target is untildify 6.0.0. Capacitor's installed 4.0.0 leaves `~username` literal. This package expands it when the full account name matches the current user, as 6.0.0 does. Other names remain literal. If the system cannot report the current account, named paths remain unchanged and ordinary `~` still works.

One intentional difference from 6.0.0 concerns filenames with line breaks. In a named home path, that version drops the suffix starting at the first line break. This implementation keeps every character, matching the ordinary `~/` form. Eight regression cases cover both path separators and four line terminators.

The home directory is read at import. The first named path triggers the account lookup. Both values are reused for the life of the module. Code that changes effective user at runtime should load the package after that change.

[Compatibility and caller checks](../../scripts/env-paths-conformance#capacitor-home-paths) · [Node and Bun measurements](bench/results)
