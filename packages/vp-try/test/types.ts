import api = require("vp-try");
const value: Promise<number> = api((a: number, b: number) => a + b, 1, 2);
const nested: Promise<string> = api(async () => "ok");
