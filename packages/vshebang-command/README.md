# vshebang-command

Independent shebang command extraction targeting **shebang-command 2.0.0**.
Uses the in-house `vshebang-regex`; no upstream runtime. Node 24 and Bun 1.4.4.

```js
import command from 'vshebang-command';
command('#!/usr/bin/env node\nconsole.log(1)'); // 'node'
command('#!/bin/bash -e -x');                  // 'bash -e'
command('ordinary text');                    // null
```

The first line must start with `#!`. The result is the interpreter basename
and its first literal-space argument; `env` returns that first argument alone.
Like the upstream API, this is not a shell tokenizer: `env -S node` returns
`-S`, repeated spaces retain their meaning, and a bare `env` returns undefined.
An omitted source returns null; an empty shebang returns an empty string.

A single capture and index scans avoid temporary arrays when finding the last
path segment and first argument. The complete extraction contract, unusual
spacing and the unchanged cross-spawn file reader are compared with upstream.
CommonJS and ESM expose the same function; declarations require no Node types.

[Acceptance](../../scripts/shebang-command-conformance/README.md) and
[measurements](bench/README.md) record what was tested. Built and tested;
public release and application adoption are separate.
