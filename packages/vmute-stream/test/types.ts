import MuteStream = require("vmute-stream");
const opts: MuteStream.Options = { replace: "*", prompt: "> " };
const stream = new MuteStream(opts);
stream.on("data", (chunk) => {
  const part: MuteStream.Chunk = chunk;
  void part;
});
stream.mute();
stream.write(new Uint8Array(4));
stream.unmute();
stream.end("complete");
// @ts-expect-error invalid replacement type
new MuteStream({ replace: 1 });
