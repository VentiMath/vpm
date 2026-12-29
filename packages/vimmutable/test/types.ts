import i = require("vimmutable");
const m = i.OrderedMap({ width: 42 });
const size: number = m.get("width", 0);
const sum: number = i.List([1, 2]).reduce((n, x) => n + x, 0);
// @ts-expect-error wrong value type
m.set("width", "wide");
