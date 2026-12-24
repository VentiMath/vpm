import hooks, { AsyncSeriesHook, SyncHook } from "vtapable";
new AsyncSeriesHook<[]>().callAsync((err) => {
  if (err) throw err;
});
new hooks.SyncHook<[number]>(["stage"]).call(1);
new SyncHook().call();
