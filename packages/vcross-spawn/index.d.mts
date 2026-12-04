import api from './index.cjs';
export default api;
export const spawn: typeof api;
export const spawnSync: typeof api.spawnSync;
export const sync: typeof api.sync;
export type SpawnOptions = api.SpawnOptions;
export type SpawnSyncOptions = api.SpawnSyncOptions;
export type ChildProcess = api.ChildProcess;
