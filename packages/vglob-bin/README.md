# vglob-bin

Independent command-line tool targeting **glob-bin 1.1.0**, with the app's older
glob 10.5.0 command checked as a compatibility control. Executables are **vglob**
and **vglob-bin**. Node 24 and Bun 1.4.4; no public JavaScript API.

```sh
vglob --nodir 'src/**/*.ts'
vglob --cwd ./build --ignore '**/*.map' '**/*'
vglob -c node -g scripts/check-files.cjs 'src/**/*.ts'
```

Supports the target's flags, short aliases, default patterns, ignores, match
options, literal-path preservation, help, version output and command execution.
`--all` expands even existing names with glob syntax. Otherwise existing paths
are passed through, preserving shell-expanded names such as `[id].ts`; matching
options apply to expanded patterns. Match order is unspecified. `--version`
prints the **vglob library version**, as upstream prints its library version.
Help wording and diagnostic formatting are independently written.

The runtime uses **vglob, vjackspeak and vforeground-child**. Its entire 12-package
closure is VPM code. Version metadata is read directly from package.json; a
package-location helper is unnecessary for this layout. No upstream runtime is
copied, bundled or loaded. The glob library's bounded brace expansion, matching
work limits and symbolic-link-cycle handling still apply.

Command mode passes `--cmd-arg` values before the matched paths. Child exit codes
and signals propagate through vforeground-child. For known Unix shells, explicit
`--shell` or command text containing spaces/quotes uses positional parameters to
keep filenames separate from shell syntax. The command text itself is deliberate
shell code. An unsupported `SHELL` falls back to direct execution with a warning,
matching current glob-bin; the old glob 10 unsafe shell fallback is not retained.

Corrections over current glob-bin, with [recorded evidence](../../scripts/glob-bin-conformance/regressions.json):

- Literal-path detection honors `--cwd`, so a file in the launch directory cannot
  leak into results for a different directory, and bracketed filenames in that
  directory stay literal.
- Commands run in `--cwd`, consistent with the option's execute/match contract.
- `--windows-path-no-escape` reaches the matching engine; the target accepts the
  flag but omits it when constructing glob options.

Output is buffered in bounded chunks and honors stdout backpressure. Traversal
failures and failed command starts return nonzero status; closing a pipe early
exits quietly. Command mode collects arguments before spawning and remains
subject to the operating system's command-length limit. It does not truncate
matches to fit that limit.

[Acceptance](../../scripts/glob-bin-conformance/README.md) covers current/app CLI
comparisons, actual child processes and fresh npm/Bun installs. Native Windows
filesystem and shell acceptance is not claimed in this pass. Built and tested;
not yet released or adopted. The app installs the older CLI transitively through
Google HTTP tooling; these checks do not claim production invokes that command.
See [measurements](bench/README.md) and [provenance](PROVENANCE.json).
