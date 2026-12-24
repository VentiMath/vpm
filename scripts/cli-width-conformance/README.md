# Terminal widths for Astryx

Astryx CLI 0.1.2 uses Clack for interactive project setup. This fixture pins
the prompt stack used by the application, including @clack/prompts 1.6.0,
fast-wrap-ansi 0.2.2, fast-string-width 3.0.2 and fast-string-truncated-width
3.0.3. The application uses this path in developer tooling.

Run from the repository root.

```sh
npm --prefix scripts/cli-width-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/cli-width-conformance/width.cjs
bun scripts/cli-width-conformance/width.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vfast-string-truncated-width scripts/cli-width-conformance/width.cjs
```

The comparison installs the [VPM leaf](../../packages/vfast-string-truncated-width)
under the original import in a temporary dependency tree. Resolution checks
confirm that Clack and fast-wrap-ansi use the unchanged width caller.
Each runtime compares 1,323 measurements with three sets of widths, 576
plain truncations, 168 wraps and three terminal transcripts. The interactive
checks render a note and log line, press Down and Enter in a selector,
then compare both output and selection at 26, 42 and 80 columns.

The direct checks also reproduce two upstream results outside Clack's
unlimited-width path. With two columns, `x界!` retains only `x` but reports
width two. With a single column reserved for an ellipsis, a styled label
can return a negative infinite slice index. VPM reports one column for the
first case and an offset immediately after the opening style for the second.
See the [isolated measurements](../../packages/vfast-string-truncated-width/bench/results).

## Full labels

With the same fixture installed, run the following from the repository root.

~~~sh
node scripts/cli-width-conformance/columns.cjs
bun scripts/cli-width-conformance/columns.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vfast-string-width scripts/cli-width-conformance/columns.cjs
~~~

Clack and fast-wrap-ansi resolve [vfast-string-width](../../packages/vfast-string-width)
in a temporary consumer. The test compares 2,704 label measurements across
four option sets, 390 wraps through the original line wrapper and four
interactive transcripts from 18 to 80 columns. The
[measurements](../../packages/vfast-string-width/bench/results) time
batches of four labels without terminal I/O.

## Wrapping

~~~sh
node scripts/cli-width-conformance/wrap.cjs
bun scripts/cli-width-conformance/wrap.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vfast-wrap-ansi scripts/cli-width-conformance/wrap.cjs
~~~

The fixture resolves [vfast-wrap-ansi](../../packages/vfast-wrap-ansi)
from Clack core and prompts, with vfast-string-width installed for both
the wrapper and the direct prompt imports. Each runtime compares 33,600
generated layouts across seven option combinations and 620 styled or
linked labels. The interactive check captures a note, log message and
keyboard selection at 18 terminal sizes from 10 to 80 columns.

The direct test also demonstrates a difference at four columns. The
family emoji in “A👨‍👩‍👧‍👦Bcd” stays on the first row in VPM. Upstream splits
the family across rows. The [package tests](../../packages/vfast-wrap-ansi/test/wrap.test.cjs)
check link terminators, combined colors and intensity, and whole glyphs.
[Isolated measurements](../../packages/vfast-wrap-ansi/bench/results)
cover identical output on both sides and exclude terminal I/O.

## Interactive input

Run `node scripts/cli-width-conformance/core.cjs` and repeat with Bun.
The [VPM core](../../packages/vclack-core) and @clack/core 1.4.2 receive
the same keys on isolated streams. Compare each prompt's state, value and
cursor across 17 questions, plus 56 prefixed strings. Cancellation is
compared through each library's own symbol guard. The separate package
tests exercise failure cleanup, Unicode edits and terminal resizing.
These fixtures use synthetic project paths and never install a template.

## CLI menus and output

Run `node scripts/cli-width-conformance/prompts.cjs` and repeat with Bun.
The [VPM prompts](../../packages/vclack-prompts) and the unmodified reference
stack receive the same 17 questions. Replay cursor movement and erasure
before comparing the visible result. Six additional transcripts exercise
notes, log levels, immediate progress completion and guides across terminal
widths. These comparisons omit color and spinner animation timing. Package
tests cover frame cleanup, input cancellation and noninteractive output.
