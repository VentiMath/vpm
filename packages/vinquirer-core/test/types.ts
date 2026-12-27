import core = require("vinquirer-core");
const q = core.createPrompt<boolean, { message: string }>(
  ({ message }, done) => {
    const [line, setLine] = core.useState("");
    const value = core.useRef<number>(1);
    const theme = core.makeTheme({ style: { answer: (s) => s.toUpperCase() } });
    core.useKeypress((key, rl) => {
      if (core.isEnterKey(key)) done(line === "yes");
      else setLine(rl.line);
      // @ts-expect-error an integer cannot be a boolean answer
      done(value.current);
    });
    return [core.usePrefix({ theme }) + message, line];
  },
);
const p: Promise<boolean> = q({ message: "Continue?" });
void p;
// @ts-expect-error missing required message
q({});
