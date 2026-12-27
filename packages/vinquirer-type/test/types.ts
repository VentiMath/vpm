import type {
  Context,
  InquirerReadline,
  PartialDeep,
  Prettify,
  Prompt,
} from "vinquirer-type";
import { PassThrough } from "node:stream";

type Theme = Prettify<
  { readonly prefix: string } & {
    style: { answer: (value: string) => string };
    spinner: { frames: string[] };
  }
>;
const patch: PartialDeep<Theme> = {
  style: { answer: (value) => value.toUpperCase() },
  spinner: { frames: ["-", "|"] },
};
// @ts-expect-error a formatter must be callable
patch.style = { answer: "Yes" };
// @ts-expect-error patches retain readonly fields
patch.prefix = "!";
const io: Context = {
  input: new PassThrough(),
  output: new PassThrough(),
  clearPromptOnDone: true,
  signal: new AbortController().signal,
};
declare const ask: Prompt<boolean, { message: string }>;
const answer = ask({ message: "Save?" }, io);
answer.then((value) => value satisfies boolean);
answer.cancel();
// @ts-expect-error the config cannot omit its message
ask({}, io);
// @ts-expect-error invalid context stream
ask({ message: "Save?" }, { output: "stdout" });
// @ts-expect-error use a signal, not the controller
ask({ message: "Save?" }, { signal: new AbortController() });
declare const rl: InquirerReadline;
rl.output.mute();
rl.setPrompt(rl.line);
rl.clearLine(-1);
rl.write(String(rl.getCursorPos().cols));
rl.output.unmute();
// @ts-expect-error directional erasure only
rl.clearLine(2);
