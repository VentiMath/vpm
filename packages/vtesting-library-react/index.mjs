export * from "vtesting-library-dom";
import api from "./index.cjs";
export const {
  act,
  cleanup,
  configure,
  fireEvent,
  getConfig,
  render,
  renderHook,
} = api;
