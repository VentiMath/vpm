import {
  Subprocess,
  SubprocessError,
  fork,
  which,
} from "vionic-utils-subprocess";
const cli = new Subprocess("adb", ["devices"] as const, {
  env: { PATH: "sdk" },
});
const output: Promise<string> = cli.output();
const command: Promise<string> = which("adb", { PATH: "tools" });
const running = cli.run();
running.p.kill("SIGTERM");
fork("ipc.js", ["test"], { stdio: ["ignore", 1, 2, "ipc"] }).send({ ok: true });
const result: number | undefined = new SubprocessError("test").exitCode;
// @ts-expect-error arguments are strings
new Subprocess("tool", [0]);
