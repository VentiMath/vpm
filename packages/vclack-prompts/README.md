# vclack-prompts

Terminal questions and command output for the Astryx CLI. This independent
implementation targets @clack/prompts 1.6.0 as used by Astryx CLI 0.1.2.
It uses [vclack-core](../vclack-core) for input, editing and cancellation.

~~~js
import { confirm, text, isCancel, log } from "vclack-prompts"

const path = await text({
  message: "Template directory",
  initialValue: "./src/pages",
  validate: value => value?.trim() ? undefined : "Enter a path"
})
if (!isCancel(path)) {
  const overwrite = await confirm({ message: "Overwrite?", initialValue: false })
  if (overwrite === true) log.info("Replacing " + path)
}
~~~

- select returns the option's original value. Hints follow the cursor.
  Navigation wraps, skips disabled items and keeps the current item visible.
- confirm defaults to Yes. Pass initialValue false for an opt-in action.
  text accepts a placeholder, editable initial value, fallback and synchronous
  validator. Use isCancel before interpreting the answer.
- intro, outro, cancel, note and log write to the supplied output or stdout.
  Notes pad by display width. spinner supports messages, completion,
  cancellation, errors and cleanup. Pipes receive no animation frames.

Scope is the CLI command paths for setup, template creation, upgrades and
report prompts. Other Clack widgets, prompt groups and progress bars are
outside this package. Redraw commands, colors, spinner timing and scrolling
in very short terminals can differ. Applications own cancellation policy
and any filesystem actions.

[Caller checks](../../scripts/cli-width-conformance) compare initial and
final screens with the reference on simulated terminals. The
[measurements](bench/results) cover status messages, notes and a
complete selection on in-memory streams.
