"use strict";

const {
  createPrompt,
  makeTheme,
  isEnterKey,
  isTabKey,
  useKeypress,
  useMemo,
  usePrefix,
  useState,
} = require("vinquirer-core");

function interpret(text, fallback) {
  switch (text[0]) {
    case "y":
    case "Y":
      return true;
    case "n":
    case "N":
      return false;
    default:
      return fallback;
  }
}

const label = (value) => (value ? "Yes" : "No");

const confirm = createPrompt((options, done) => {
  const theme = useMemo(() => makeTheme(options.theme), [options.theme]);
  const [line, edit] = useState("");
  const [result, commit] = useState();
  const status = result === undefined ? "idle" : "done";
  const prefix = usePrefix({ theme, status });
  const fallback = options.default ?? true;
  useKeypress((key, terminal) => {
    // Readline clears its buffer on Return. Use the last edited line.
    if (isEnterKey(key)) {
      const answer = interpret(line, fallback);
      commit(answer);
      done(answer);
    } else if (isTabKey(key)) {
      // Replace the buffer as well as the label so a subsequent edit sees it.
      const next = label(!interpret(line, fallback));
      terminal.clearLine(0);
      terminal.write(next);
      edit(next);
    } else {
      edit(terminal.line);
    }
  });
  const question =
    prefix + " " + theme.style.message(options.message, status) + " ";
  if (result === undefined) {
    return (
      question +
      theme.style.defaultAnswer(fallback ? "Y/n" : "y/N") +
      " " +
      line
    );
  }
  const format = options.transformer ?? label;
  return question + theme.style.answer(format(result));
});

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = confirm;
