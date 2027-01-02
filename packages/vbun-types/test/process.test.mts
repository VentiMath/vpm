import { expect, test } from "bun:test";
import { Buffer } from "node:buffer";

test("sync child receives bytes and an explicit environment", async () => {
  const bytes = Buffer.from([0, 128, 255]);
  const child = Bun.spawnSync(
    [process.execPath, "-e", 'process.stderr.write(process.env.LABEL);process.stdin.pipe(process.stdout);'],
    {
      env: { ...process.env, LABEL: "copied" },
      cwd: import.meta.dir,
      stdin: bytes,
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  const code: number | null = child.exitCode;
  const output: Buffer = child.stdout;
  expect(code).toBe(0);
  expect(output).toEqual(bytes);
  expect(child.stderr.toString("utf8")).toBe("copied");
  expect(child.success).toBe(true);
  await Bun.sleep(0);
  Bun.gc(true);
});

if (false) {
  // @ts-expect-error delays are not duration strings
  Bun.sleep("20ms");
  // @ts-expect-error force requires a boolean
  Bun.gc("yes");
  // @ts-expect-error process arguments are strings
  Bun.spawnSync(["bun", 123]);
  // @ts-expect-error a process exit code can be null after a signal
  const code: number = Bun.spawnSync(["bun"]).exitCode;
}
