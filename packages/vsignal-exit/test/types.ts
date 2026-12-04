import exit = require('../index.cjs');
const remove: () => void = exit((code, signal) => { const c: number | null | undefined = code; const s: NodeJS.Signals | null = signal; void [c,s]; }, {alwaysLast:true});
exit.onExit(() => true);exit.load();exit.unload();remove();
// @ts-expect-error callback must be callable
exit(4);
// @ts-expect-error async exit handlers cannot delay termination
exit(async () => {});
