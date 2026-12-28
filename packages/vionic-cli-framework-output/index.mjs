import api from "./index.cjs";
export const {
  createDefaultLogger,
  Logger,
  StreamOutputStrategy,
  TTYOutputStrategy,
  TaskChain,
  Task,
  Spinner,
  LOGGER_LEVELS,
  NO_COLORS,
  ICON_SUCCESS,
  ICON_FAILURE,
  TTY_WIDTH,
  indent,
  sliceAnsi,
  stringWidth,
  stripAnsi,
  wordWrap,
} = api;
export default api;
