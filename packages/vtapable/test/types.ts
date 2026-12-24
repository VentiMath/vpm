import hooks = require("vtapable");
const h = new hooks.AsyncSeriesBailHook<[string, number], string>([
  "request",
  "stage",
]);
h.withOptions({ stage: -1 }).tapAsync("plugin", (request, stage, done) =>
  done(null, request + stage),
);
h.tapPromise("test", async (x) => x);
const resolved: Promise<string | undefined> = h.promise("file", 1);
// @ts-expect-error request is required
h.callAsync(0, () => {});
const sync = new hooks.SyncHook<string>(["path"]);
sync.tap("report", (value) => value.toUpperCase());
sync.call("main");
// @ts-expect-error synchronous hooks reject callback taps
sync.tapAsync("async", () => {});
