import keycode = require('./index.cjs');
export default keycode;
export type KeyEvent = keycode.KeyEvent;
export const codes: typeof keycode.codes;
export const code: typeof keycode.code;
export const aliases: typeof keycode.aliases;
export const names: typeof keycode.names;
export const title: typeof keycode.title;
export const isEventKey: typeof keycode.isEventKey;
