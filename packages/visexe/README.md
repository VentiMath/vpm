# visexe

An independent executable-file check targeting **isexe 4.0.0**, with a callable
CommonJS entry for older build-tool callers. Zero runtime dependencies. Node 24
and Bun 1.4.4.

```js
import {isexe, sync, win32} from 'visexe';
await isexe('/usr/local/bin/tool');
sync('/missing', {ignoreErrors: true}); // false
win32.sync('tool.EXE', {pathExt: '.EXE;.CMD'});
```

Checks regular files (following symlinks), POSIX execute bits and user/group
membership, including supplementary groups and root. Windows checks use
case-insensitive PATHEXT suffixes. Directory candidates are never executable.
Missing files reject/throw unless `ignoreErrors` is set; EACCES returns false.
These are discovery hints, not an authorization check or a guarantee that a
subsequent process launch will succeed. Results and filesystem metadata are not
cached.

The `posix` and `win32` objects and matching subpaths expose `isexe` and `sync`.
`visexe/raw` is the same readable implementation. The root CJS function accepts
an optional error-first callback for the isexe 2 caller convention; its named
API follows version 4. It consistently returns booleans where version 2 sometimes
returned a numeric permission bit.

The explicitly selected Windows implementation splits PATHEXT on semicolons,
even on macOS/Linux. Upstream 4 uses the host delimiter there, so a Windows list
like `.COM;.EXE` fails when called on POSIX. The ordinary Windows default is
unchanged. POSIX checks avoid allocating a Set and skip group retrieval when
other/owner permissions already decide the result.

[Checks](../../scripts/isexe-conformance/README.md) cover all 512 POSIX modes,
ownership/groups, root, missing files, symlinks, live permission changes and
packed CJS/ESM/type consumers. Windows rules are exercised explicitly on a POSIX
host; native Windows process launch is not certified. [Measurements](bench/README.md)
are isolated filesystem lookups, not whole-build speed claims.

Built and tested; not yet a public release or an application dependency.
