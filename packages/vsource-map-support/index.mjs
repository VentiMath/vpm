import api from "./index.cjs";
export const {
  install,
  uninstall,
  resetRetrieveHandlers,
  retrieveSourceMap,
  mapSourcePosition,
  wrapCallSite,
  getErrorSource,
} = api;
export default api;
