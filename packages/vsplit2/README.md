# vsplit2

A UTF-8 line stream for the Android tools in native-run 2.0.3. The
implementation targets the split2 4.2.0 calls that read emulator logs,
console responses and Android Debug Bridge (ADB) errors. It uses the
runtime's stream and string decoder modules and has no package dependencies.

```js
import split from "vsplit2";

for await (const line of process.stdin.pipe(split())) {
  console.log(line);
}
```

LF and CRLF end a line. Blank lines produce empty strings, a final
unterminated line is delivered, and a trailing newline adds no extra
record. The decoder carries partial UTF-8 characters across writes.
A slow reader can pause a burst between lines.

Pass a one-code-unit separator, an optional synchronous mapper and options,
or omit any of these. The default CRLF matcher and a plain LF regular
expression are also accepted. A mapper can return `undefined` to skip a
line. A returned `null` is an error because streams reserve it for EOF.
Arbitrary regular expressions, custom split objects and alternate input
encodings are outside this package's scope.

`maxLength` counts UTF-16 code units before the delimiter and defaults to
infinity. An overlong line fails the stream unless `skipOverflow` is set,
in which case processing resumes after that line. The limit applies even
when a whole record arrives in one write. With split2 4.2.0, a five-character
line can pass a four-character limit when its newline arrives in the same
write. A split CRLF can also cause a valid line to fail. The default
native-run calls set no limit.

[Caller checks](../../scripts/native-run-conformance#emulator-and-adb-output) · [Measurements](bench/results)
