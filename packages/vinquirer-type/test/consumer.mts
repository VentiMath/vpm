// These imports point at the real, unchanged Inquirer declarations in both runs.
import confirm from "@inquirer/confirm";
import {
  createPrompt,
  makeTheme,
  useKeypress,
  type Theme,
} from "@inquirer/core";
import type { Context, PartialDeep } from "@inquirer/type";
import { PassThrough } from "node:stream";
const controller = new AbortController();
const options: Context = {
  input: new PassThrough(),
  output: new PassThrough(),
  signal: controller.signal,
  clearPromptOnDone: true,
};
const question = confirm(
  {
    message: 'Do you wish to save "public" as the worker directory?',
    theme: { prefix: "\x1b[93m?\x1b[39m" },
  },
  options,
);
const result: Promise<boolean> = question;
question.cancel();
const override: PartialDeep<Theme> = {
  prefix: { done: "✔" },
  spinner: { interval: 50 },
  style: { answer: (text: string) => text.toUpperCase() },
};
const theme = makeTheme(override);
const again = confirm({
  message: "Save?",
  transformer: (ok) => (ok ? "Yes" : "No"),
  theme: override,
});
const custom = createPrompt<boolean, { path: string }>(({ path }, done) => {
  useKeypress((key, rl) => {
    rl.output.mute();
    const { cols, rows } = rl.getCursorPos();
    rl.setPrompt(path);
    rl.clearLine(0);
    rl.output.unmute();
    if (key.name === "return") done(Boolean(rl.line || cols || rows));
  });
  return theme.style.message(path, "idle");
});
const answer: Promise<boolean> = custom({ path: "public" }, options);
void [answer, result, again];
