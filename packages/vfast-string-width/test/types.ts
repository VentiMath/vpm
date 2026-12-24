import columns = require("vfast-string-width");
const options: columns.Options = {
  tabWidth: 2,
  regularWidth: 1,
  controlWidth: 0,
};
const n: number = columns("test", options);
// @ts-expect-error truncation settings belong to the prefix helper
columns("test", { limit: 12 });
