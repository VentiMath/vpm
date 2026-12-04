# vcross-spawn

Independent cross-platform process launching targeting **cross-spawn 8.0.0**,
with the callable and `.sync` conventions used by VentiMath's older build tools.
Node 24 and Bun 1.4.4. Uses only `vpath-key` and `vshebang-command` (which uses
`vshebang-regex`); no upstream runtime is included.

```js
import spawn, {spawnSync} from 'vcross-spawn';
const child = spawn('node', ['--version']);
child.stdout.on('data', bytes => console.log(bytes.toString()));
const result = spawnSync('node', ['--version'], {encoding: 'utf8'});
```

Async calls return the native ChildProcess; sync calls return the native result.
Input, output, cancellation, signals, timeouts and buffer limits stay with the
runtime. Argument arrays and options are copied before preparation. Explicit
`shell` requests retain the runtime's shell behavior.

On Windows, lookup searches the child's cwd and PATH/PATHEXT without changing the
parent's working directory. Executables run directly. Batch files and shebang
scripts use current cross-spawn 8 command validation and cmd argument quoting.
Unknown commands run directly so native ENOENT remains distinct from a program
exiting with status 1. Shebang reads close the descriptor even when a read fails
and parse only the bytes actually read. The limited shebang grammar is documented
in [vshebang-command](../vshebang-command/README.md).

Compared with the app-pinned cross-spawn 7, this deliberately adopts version 8's
Windows validation: unrepresentable command paths and CR/LF shell arguments are
rejected, shell built-ins require `shell: true`, and missing commands are not
inferred from a shell's exit status. We retain CommonJS/default callable and
`.sync` aliases in addition to the current named `spawn` and `spawnSync` API.
The upstream private `_parse` and `_enoent` hooks are not public VPM API.

[Acceptance](../../scripts/cross-spawn-conformance/README.md) includes real child
processes, unchanged Ionic callers, Windows-shaped differential checks, native
Windows CI tests and fresh packaged consumers. Local macOS checks do not certify
Windows process launch; the dedicated Windows CI job supplies that coverage.
[Measurements](bench/README.md) separate preparation from actual process startup.

Built and tested; a public release and app adoption remain separate steps.
