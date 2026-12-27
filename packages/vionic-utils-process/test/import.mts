import api, { createProcessEnv, getPathParts } from "vionic-utils-process";
const env = api.createProcessEnv({ Path: "sdk", HOME: undefined });
const entries: string[] = getPathParts(createProcessEnv(env).PATH);
