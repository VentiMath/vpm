import copy = require("vclone-deep");
const worker = copy({
  plugins: [(x: string) => x.toUpperCase()],
  ignore: [/node_modules/],
});
const result: string = worker.plugins[0]("name");
const at: number = worker.ignore[0].lastIndex;
// @ts-expect-error Callbacks retain their types.
worker.plugins[0](1);
const transform = copy({ value: 1 }, (record) => Object.keys(record));
// @ts-expect-error A custom clone function can change the result.
transform.value;
