import api = require("vuniversalify");
const f = api.fromPromise(async (n: number) => String(n));
const r: Promise<string> = f(3);
f(2, (err, v) => v?.toUpperCase());
const g = api.fromCallback(
  (n: number, done: (err: Error | null, v?: number) => void) => done(null, n),
);
const v: Promise<number> = g(2);
