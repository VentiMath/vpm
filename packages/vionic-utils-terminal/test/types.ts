import {
  TERMINAL_INFO,
  indent,
  EscapeCode,
  wordWrap,
  columnar,
} from "vionic-utils-terminal";
if (TERMINAL_INFO.tty) indent(1) + EscapeCode.eraseLines(1);
wordWrap("test", { width: 42, append: ".." });
// @ts-expect-error tables contain strings
columnar([[123]]);
