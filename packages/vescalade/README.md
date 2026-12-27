# vescalade

Walk up a directory tree to find project files. The compatibility target
is escalade 3.2.0. MSW uses yargs 17.7.2 to locate the nearest package
manifest. The Browserslist database updater 1.2.3 uses the containing
directory to decide which lockfile belongs to a project.

```js
import find from "vescalade"
import findSync from "vescalade/sync"

const manifest = await find("src", (dir, names) =>
  names.includes("package.json") ? "package.json" : false
)
const project = findSync(".", (dir, names) =>
  names.includes("package.json") ? dir : ""
)
```

Start with a file or directory. A file starts the search in its parent.
The callback sees an absolute directory and the names inside it. A
relative name or absolute path ends the search. A falsy result continues it. A match
resolves against the directory being visited. A complete miss returns
`undefined`. Missing starting paths and filesystem errors propagate.

The async entry awaits each decision before visiting the next directory.
The sync entry requires an immediate result. A returned promise raises a
type error pointing to the async entry. Both entries use lexical parent
paths and read current directory contents on each call.

[Caller checks](../../scripts/terminal-layout-conformance#project-discovery) ·
[Measurements](bench/results)
