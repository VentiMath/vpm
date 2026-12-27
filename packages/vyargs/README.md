# vyargs

Command handling for the MSW 2.7.5 worker initializer. This targets the
`yargs` 17.7.2 CommonJS contract used by that CLI. The current 18.x line has a
different module surface.

```js
const create = require("vyargs/yargs");
const args = create(["init", "public", "--save"]).scriptName("msw")
  .command("init", "Set up the worker",
    cmd => cmd.option("save", { type: "boolean" }),
    argv => console.log(argv._[1], argv.save))
  .demandCommand().help().argv;
```

The root export handles the current process. The factory creates independent
parsers. Builders configure string and boolean options, normalized paths,
positional documentation and examples. MSW registers a literal `init`, so the
directory stays in `argv._[1]`. The builder runs again for each parse. A
promise-returning handler delays completion. Help and version skip the handler.
Usage errors set the process exit code without forcibly terminating the host.

The pinned parser throws on a second `--cwd`. Here the last normalized path
wins. Command discovery, nested command grammars, strict mode, middleware,
completion, required options and arbitrary yargs plugins are outside the scope.
Applications that alias all versions of yargs may need those features.

The implementation uses `vyargs-parser`, `vcliui`, `vy18n` and `vescalade`.
Only translated message data comes from yargs, under [its MIT license](LICENSE.yargs).
[Caller checks](../../scripts/terminal-layout-conformance#msw-command)
exercise the original registration. [Paired benchmarks](bench/results) cover
registration, dispatch and formatting in an already running process.
