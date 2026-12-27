import split from "vsplit2";
const stream = split((line) => ({ line }));
stream.end("done");
for await (const { line } of stream) line.trim();
