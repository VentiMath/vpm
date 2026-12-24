# vclack-core

Terminal input for the Astryx CLI's template menus, editable paths and
confirmations. This independent implementation targets the parts of
@clack/core 1.4.2 behind those interactions.

~~~js
import { TextPrompt, isCancel } from "vclack-core"

const path = await new TextPrompt({
  initialValue: "./src",
  validate: value => value?.trim() ? undefined : "Enter a directory",
  render() {
    return this.state === "error" ? this.error : this.userInputWithCursor
  }
}).prompt()
if (!isCancel(path)) console.log(path)
~~~

SelectPrompt wraps arrow and j/k navigation around disabled options.
ConfirmPrompt accepts y/n or the current choice on Enter. TextPrompt
initializes the editable path at construction. It handles cursor movement,
backspace and forward delete at grapheme boundaries. In a simulated TTY
with an initial path, the reference accepted DEL as a literal byte. VPM
deletes the previous character.

Each question owns a temporary key decoder. Finish, cancellation and
exceptions remove its listeners and restore the previous raw mode.
Use one question at a time per input. Ctrl+C, Ctrl+D, Escape, EOF and
an aborted signal resolve with a cancellation symbol. A validation message
keeps the question open. Thrown errors reject the promise.

The public types describe the smaller surface. There is no date, password,
autocomplete, multiline or multiselect editor. The renderer repaints the
question on change, so cursor escape sequences can differ. Applications
using the full upstream prompt catalog should keep their current core.

[Interactive comparisons](../../scripts/cli-width-conformance) cover
selection, validation, cancellation and terminal sizing. The
[benchmarks](bench/results) measure setup, synchronous validation and
wrapping in separate processes, excluding human input time.
