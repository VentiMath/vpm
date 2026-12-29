import * as entry from "./index.cjs";
// Bun unwraps __esModule defaults, Node presents the CommonJS namespace.
const api = typeof entry.default === "function" ? entry : entry.default;
export const {
  createTemplate,
  smart,
  statement,
  statements,
  expression,
  program,
} = api;
export default api.default;
