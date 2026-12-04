import api = require('./index.cjs');
export default api;
export const cliui: typeof api;
export const UI: typeof api.UI;
export type UI = api.UI;
export type UIOptions = api.UIOptions;
export type Column = api.Column;
export type ColumnArray = api.ColumnArray;
