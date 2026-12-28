import hooks, { addHook, type Hook } from "vpirates";
const hook: Hook = (source) => source;
hooks.addHook(hook, { extension: ".js", matcher: null })();
addHook(hook, { extensions: [".cjs"] })();
// @ts-expect-error matcher expects a string
addHook(hook, { matcher: (x: number) => true });
