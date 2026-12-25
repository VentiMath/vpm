# vcli-width

Read the available columns at each terminal redraw. This independent
implementation targets cli-width 4.1.0 for the Inquirer confirmation prompt
used by MSW. Both CommonJS and ESM export the same function.

```js
import cliWidth from "vcli-width";

const columns = cliWidth({ output: process.stdout, defaultWidth: 80 });
```

The output stream's size method supplies columns first. A legacy tty module
supplies columns second. Either method takes priority over the stream's
`columns` property and `CLI_WIDTH`. A zero size from a method selects the
fallback, as in 4.1.0. Without a method, the first usable value from columns,
the environment or the caller's default wins. The final fallback is zero.

- Reusing frozen options works. Version 4.1.0 writes its defaults into that object.
- Sizes must be positive safe integers. A value such as `80px` in the environment
  is ignored. The reference accepts its numeric prefix.
- A terminal that goes away during a size query can report ENOTTY, EBADF or EIO.
  These select the fallback. Other query errors propagate.

[Prompt comparisons](../../scripts/terminal-layout-conformance#inquirer) ·
[Node and Bun measurements](bench/results)
