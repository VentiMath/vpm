import tar = require("vtar");
const done: Promise<void> = tar.extract({
  file: "project.tar.gz",
  cwd: "./app",
});
// @ts-expect-error explicit destination is required
tar.x({ file: "project.tar" });
// @ts-expect-error extraction never follows links
tar.extract({ file: "app.tar", cwd: "./app", follow: true });
