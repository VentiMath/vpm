import api, { createCaseInsensitiveObject } from "vionic-utils-object";
const env = createCaseInsensitiveObject();
env.Path = "tools";
const path: string | undefined = env.PATH;
api.createCaseInsensitiveObject<number>().count = 3;
