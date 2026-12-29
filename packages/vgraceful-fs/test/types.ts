import fs = require("vgraceful-fs");
fs.readFile("a.js", (err, source) => {
  if (!err) source.toString("utf8");
});
fs.readdir(".", (err, names) =>
  names.forEach((f) => fs.stat(f, (err, s) => s.isDirectory())),
);
fs.open("a.js", "r", (err, fd) => fs.close(fd, (e) => e?.code));
// @ts-expect-error reads require a callback
fs.readFile("a.js");
