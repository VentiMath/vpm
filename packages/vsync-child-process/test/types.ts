import proc = require("vsync-child-process");
const task = new proc.SyncChildProcess("sass", ["--embedded"], {
  windowsHide: true,
});
task.stdin.write(new Uint8Array(8));
task.stdin.end();
const e = task.next();
if (!e.done) {
  const bytes: Uint8Array = e.value.data;
  e.value.data.toString("utf8");
} else {
  const status: number | undefined = e.value?.code;
}
// @ts-expect-error only writable binary or text input
task.stdin.write(7);
