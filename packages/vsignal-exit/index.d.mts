import api from './index.cjs';
export default api;
export const onExit: typeof api.onExit;
export const load: typeof api.load;
export const unload: typeof api.unload;
export const signals: typeof api.signals;
export type Handler = api.Handler;
export type Signal = api.Signal;
