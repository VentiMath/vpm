# vmute-stream

A synchronous terminal stream for Inquirer prompts. This independent
implementation targets mute-stream 4.0.0 and the 2.0.0 API used by
Inquirer 10.3.2 in MSW's setup CLI. It has no package dependencies.

```js
import MuteStream from 'vmute-stream';

const output = new MuteStream();
output.pipe(process.stdout, { end: false });
output.write('Save worker directory? ');
output.mute();
// Readline echo is dropped until the prompt redraws.
output.unmute();
output.end('done\n');
```

Muted writes are discarded immediately. The destination supplies live
columns, rows and TTY status. An input pipe can supply these before a
destination connects. Pause and resume go to the input. Close and destroy
operations are forwarded to the attached streams.

## Masking and scope

An optional `replace` string masks text once per UTF-16 code unit while
preserving line endings. A known `prompt` can be redrawn after cursor
movement. In both upstream controls a write starting with a cursor command
can pass subsequent text through unchanged. Here only leading, recognized
CSI redraw sequences and a matching prompt are exempt from masking.
Replacement strings are literal. Byte chunks are decoded separately as
UTF-8 for masking. Split characters can therefore give different mask counts.

Use the default drop mode for Inquirer. The optional mask is a display
feature for trusted terminal input. The implementation uses classic stream
events, with one input and one destination, and no queued Transform API.
Ending twice emits a single end event. Writes after end are ignored.

[Confirmation checks](../../scripts/terminal-layout-conformance#inquirer) ·
[Benchmarks](bench/results) against 2.0.0 for prompt operations and
4.0.0 for the optional replacement case
