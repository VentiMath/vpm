# vprompts

Independent terminal questions for Capacitor 8.2.0, targeting the
`prompts` 2.4.2 calls in its platform and device selectors, initialization,
migration and Cordova preference handling.

```js
import prompt from "vprompts";

const { platform } = await prompt({
  type: "select",
  name: "platform",
  message: "Choose a platform",
  choices: [
    { title: "iOS", value: "ios" },
    { title: "Android", value: "android" },
  ],
});
```

The default callable and its `prompt` property accept one question or an
array. Text prompts support defaults, Tab, cursor movement and editing.
Backspace removes one grapheme, including joined emoji. A confirmation
accepts Y, N or Enter. Selection preserves the original value, including
device objects. Arrows and Tab wrap and long lists scroll.

Each question can supply `stdin` and `stdout`. Ctrl+C, Escape and end of
input return partial answers and invoke `onCancel` after releasing the
terminal. A truthy `onCancel` result continues. A truthy `onSubmit` stops
the sequence. `inject` queues answers for tests.

This scope excludes other prompt types, dynamic questions, validation and
format callbacks, and global overrides. Terminal layout and symbols can
differ from upstream.

[Caller checks](../../scripts/native-run-conformance#capacitor-prompts) ·
[Benchmarks](bench/results) use scripted keystrokes through memory streams,
including input setup and rendering.
