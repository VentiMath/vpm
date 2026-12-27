import { createProcessEnv, getPathParts } from "vionic-utils-process";
const source = Object.freeze({ PATH: "bin", ABSENT: undefined });
const env: Record<string, string | undefined> = createProcessEnv(source, {
  PATH: "tools",
});
env.PATH = undefined;
const parts: string[] = getPathParts();
// @ts-expect-error process variables are strings or undefined
createProcessEnv({ PORT: 8000 });
// @ts-expect-error a search path is a string
getPathParts(["tools"]);
