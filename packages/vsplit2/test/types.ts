import split = require("vsplit2");
const lines: split.LineStream<string> = split({
  maxLength: 64,
  skipOverflow: true,
});
lines.write(new Uint8Array(8));
lines.on("data", (line) => line.startsWith("adb"));
split("|", (line) => (line ? line.length : undefined)).on("data", (count) =>
  count.toFixed(),
);
split(/\r?\n/, { readableHighWaterMark: 1 }).end("done");
// @ts-expect-error input is text or bytes
lines.write(false);
// @ts-expect-error length must be numeric
split({ maxLength: "5" });
