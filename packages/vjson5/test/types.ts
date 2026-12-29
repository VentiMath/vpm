import json5 = require("vjson5");
const opts = json5.parse<{ plugins: string[] }>("{plugins:[]}");
const items: string[] = opts.plugins;
json5.parse("{}", function (key, value) {
  return key === "test" ? undefined : value;
});
const raw = json5.parse("{}");
// @ts-expect-error A parsed value needs narrowing.
const str: string = raw;
// @ts-expect-error The supported entry is text.
json5.parse(23);
