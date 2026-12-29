import tmp = require("vtmp");
tmp.setGracefulCleanup();
tmp.file(
  { prefix: "jscodeshift", postfix: ".cjs" },
  (err, file, fd, cleanup) => {
    if (err) throw err;
    file.trim();
    fd.toFixed();
    cleanup((e) => e?.message);
  },
);
const d: undefined = tmp.fileSync({ discardDescriptor: true }).fd;
tmp.file((err, name, fd) => fd.toFixed());
// @ts-expect-error a file callback is required
tmp.file({ prefix: "missing" });
