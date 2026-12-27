import api from "./index.cjs";
export const {
  CI_ENVIRONMENT_VARIABLES,
  CI_ENVIRONMENT_VARIABLES_DETECTED,
  TERMINAL_INFO,
  TTY_WIDTH,
  indent,
  prettyPath,
  expandPath,
  generateFillSpaceStringList,
  columnar,
  wordWrap,
  stripAnsi,
  stringWidth,
  sliceAnsi,
  EscapeCode,
  Cursor,
} = api;
export default api;
