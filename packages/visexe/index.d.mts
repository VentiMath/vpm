import api from './index.cjs';
export default api;
export const isexe: typeof api.isexe;
export const sync: typeof api.sync;
export const posix: typeof api.posix;
export const win32: typeof api.win32;
export type IsexeOptions = api.IsexeOptions;
