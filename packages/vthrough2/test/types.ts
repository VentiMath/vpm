import through = require("vthrough2");
const stream = through(function (chunk, encoding, done) {
  encoding.toLowerCase();
  this.push(chunk.toString());
  done();
});
stream.write(new Uint8Array(12));
const wrap = through.ctor({ objectMode: true }, function (value, _, done) {
  done(null, value);
});
new wrap().end(12);
wrap({ highWaterMark: 4 }).options.objectMode;
// @ts-expect-error watermark is numeric
through({ highWaterMark: "many" });
