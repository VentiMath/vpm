import { createCaseInsensitiveObject } from "vionic-utils-object";
const env = createCaseInsensitiveObject<string>();
env[Symbol()] = "a";
const path: string = env.pAtH;
// @ts-expect-error this environment stores strings
env.Path = 3;
