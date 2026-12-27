# vyargs-parser

Argument parsing for the MSW 2.7.5 setup command under yargs 17.7.2.
The baseline is yargs-parser 21.1.1.

```js
import parse from "vyargs-parser"

const { argv } = parse.detailed(["init", "public", "--save", "--cwd=./app"], {
  boolean: ["save"],
  string: ["cwd"],
  normalize: ["cwd"]
})
// argv._ is ["init", "public"], argv.save is true, argv.cwd is "app".
```

The parser separates command discovery from typed parsing. It supports
positional values, aliases, dashed names, grouped short flags, defaults,
boolean negation, normalized paths and literal tails after `--`. Use an
argument vector for paths that contain spaces. The string form groups
quoted words and performs no shell expansion.

If `--cwd` appears twice, upstream tries to redefine the same property and
throws. VPM keeps the last directory, including normalization, and allows
later assignments through that property. Reserved object path names throw.

This package targets the MSW command surface. Array and count options,
fixed arity, configuration files, environment variables, custom coercion
and the browser entry are outside scope.

[Command checks](../../scripts/terminal-layout-conformance#msw-commands) ·
[Measurements](bench/results)
