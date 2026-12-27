import {
  createPrompt,
  useKeypress,
  useEffect,
  type Context,
  type Prompt,
} from "vinquirer-core";
const task: Prompt<number, string> = createPrompt<number, string>(
  (label, done) => {
    useEffect((rl) => {
      rl.output.mute();
      return () => rl.output.unmute();
    }, []);
    useKeypress((key, rl) => {
      if (key.name === "return") done(rl.getCursorPos().cols);
    });
    return label;
  },
);
const opts: Context = { clearPromptOnDone: true };
task("Width?", opts).cancel();
// @ts-expect-error context expects a stream
task("?", { input: "stdin" });
