# vionic-utils-fs

Filesystem operations used by Capacitor 8.2.0, native-run 2.0.3 and Ionic
subprocess 3.0.1. The comparison target is @ionic/utils-fs 3.1.7.

```js
import { readdirp } from "vionic-utils-fs";
import { basename } from "node:path";

const packages = await readdirp(sdkRoot, {
  walkerOptions: { pathFilter: relative => basename(relative) !== "lib" },
  filter: item => basename(item.path) === "package.xml"
});
```

The breadth-first walk includes the root. `filter` selects results and
`walkerOptions.pathFilter` prunes children before inspection. Symlinks
are leaves. The walker inspects at most 16 paths concurrently, keeps
sibling names sorted and delivers callbacks in traversal order. Supply
`onError` to continue past filesystem errors. By default they reject
the returned Promise.

The walker assembles relative names from components. A trailing separator
on the root no longer cuts characters from the first component and lets
an excluded directory through. For example, the upstream control passes
`in` for `bin` when the root ends in a separator.

`statSafe` and `readdirSafe` fall back to undefined and an empty array.
`readdir` returns a Promise of sorted names. The access checks follow
links. `isExecutableFile` also requires a regular file. The directory,
read, write and removal helpers use [vfs-extra](../vfs-extra).

This package covers the mobile callers. Stream walkers, file tree builders,
checksum caches and the full fs-extra surface are outside its scope.

[Caller checks](../../scripts/native-run-conformance#mobile-filesystems) · [Measurements](bench/results)
