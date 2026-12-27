import confirm from "@inquirer/confirm";
import { useKeypress } from "@inquirer/core";
// @ts-expect-error missing question
confirm({ default: true });
// @ts-expect-error wrong transformer return
confirm({ message: "Save?", transformer: (value) => value });
// @ts-expect-error confirmation returns a boolean
const response: Promise<string> = confirm({ message: "Save?" });
// @ts-expect-error signal is not a boolean
confirm({ message: "Save?" }, { signal: false });
// @ts-expect-error spinner expects a numeric interval
confirm({ message: "Save?", theme: { spinner: { interval: "soon" } } });
useKeypress((key, rl) => {
  // @ts-expect-error no unnamed coordinates
  rl.clearLine(3);
  // @ts-expect-error output is a stream
  rl.output = key.name;
});
