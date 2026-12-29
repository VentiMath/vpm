import api from "./index.cjs";
// Bun unwraps the default export on CommonJS modules marked __esModule.
export default api.default ?? api;
