# vindent-string

Indent matcher output while keeping the original text and line endings.
Both CommonJS and ES modules expose the same function. It has no runtime
dependencies.

```js
import indent from "vindent-string";

indent("Score\n8", 2); // "  Score\n  8"
indent("a\r\n\r\nb", 1, { indent: "> ", includeEmptyLines: true });
// "> a\r\n> \r\n> b"
```

The default prefix is one space. Pass a non-negative safe integer to repeat
the prefix. Lines containing only whitespace keep their existing whitespace.
With `includeEmptyLines` enabled, even an empty final line gets a prefix.
CRLF is one boundary. CR, LF, line separator and paragraph separator also work.

## Compatibility

The target is indent-string 6.0.0. Jest DOM 6.9.1 uses 4.0.0 through redent
3.0.0. Version 4 can insert a prefix between CR and LF when including empty
lines. Both versions can interpret dollar sequences in the prefix as string
replacement instructions. For example, `$&` disappears and a dollar followed
by a backtick can repeat all preceding text. VPM inserts these strings
literally. Fractional counts and NaN are rejected.

See [matcher comparisons](../../scripts/testing-library-conformance#matcher-indentation)
and [isolated measurements](bench/results).
