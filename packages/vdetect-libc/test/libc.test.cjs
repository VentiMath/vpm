"use strict";
const a = require("node:assert/strict"),
  { test } = require("node:test");
const { load, linux, image, musl, glibc } = require("./linux.fixture.cjs");
const name = "vdetect-libc",
  entry = require.resolve(name);
test("both entry points agree on the current host", async () => {
  const d = require(name),
    e = await import(name);
  for (const k of Object.keys(d)) a.equal(d[k], e[k]);
  a.equal(await e.family(), d.familySync());
  a.equal(await e.version(), d.versionSync());
  a.equal(await e.isNonGlibcLinux(), d.isNonGlibcLinuxSync());
  if (process.platform !== "linux") {
    a.equal(d.familySync(), null);
    a.equal(d.versionSync(), null);
    a.equal(d.isNonGlibcLinuxSync(), false);
  }
});
test("both ELF classes and byte orders pick the interpreter and ignore decoys", async () => {
  for (const little of [true, false])
    for (const wide of [true, false]) {
      for (const [loader, expected] of [
        [musl, "musl"],
        [glibc, "glibc"],
        ["/lib/ld-linux-armhf.so.3", "glibc"],
        ["/lib/ld64.so.2", "glibc"],
        ["/lib/ld-musl-aarch64.so.1", "musl"],
      ]) {
        const exe = image(loader, wide, little);
        exe.write(expected === "musl" ? glibc : musl, 270);
        const env = linux({
          exe,
          tool: expected === "musl" ? "GNU libc" : "musl libc",
        });
        const d = load(entry, env);
        a.equal(d.familySync(), expected);
        a.equal(await d.family(), expected);
        a.equal(d.isNonGlibcLinuxSync(), expected === "musl");
        a.equal(env.stats.closed, 1);
        a.equal(env.stats.report + env.stats.commands + env.stats.tool, 0);
      }
    }
});
test("invalid, truncated and static executables fall back without a scan", () => {
  const bad = image(musl);
  bad.fill(255, 32, 40);
  const missingNul = image(musl);
  missingNul.fill(1, 120 + musl.length);
  const fake = image(null);
  fake.write(musl, 166);
  const undersized = image(musl);
  undersized.writeUInt16LE(1, 54);
  for (const exe of [
    null,
    Buffer.alloc(1),
    bad,
    missingNul,
    fake,
    undersized,
    image(musl).subarray(0, 124),
    image("/etc/lib/ld-unknown.so"),
  ]) {
    const env = linux({
        exe,
        report: { header: { glibcVersionRuntime: "2.39" } },
      }),
      d = load(entry, env);
    a.equal(d.familySync(), "glibc");
    a.equal(d.versionSync(), "2.39");
    a.equal(env.stats.commands, 0);
    a.ok(env.stats.max <= 16384);
  }
});
test("only a version request needs a tool when the runtime lacks a version", async () => {
  for (const [loader, banner, version] of [
    [musl, "musl libc (aarch64)\nVersion 1.2.5\n", "1.2.5"],
    [glibc, "ldd (Ubuntu GLIBC 2.39-0ubuntu8) 2.39\n", "2.39"],
  ]) {
    const env = linux({ exe: image(loader), version: banner }),
      d = load(entry, env);
    await d.family();
    a.equal(env.stats.commands, 0);
    a.deepEqual(await Promise.all([d.version(), d.version()]), [
      version,
      version,
    ]);
    a.equal(d.versionSync(), version);
    a.equal(env.stats.commands, 1);
    a.equal(
      load(entry, linux({ exe: image(loader), version: banner })).versionSync(),
      version,
    );
  }
});
test("pending lookups are shared and failed probes cache unknown", async () => {
  for (const [extra, expected] of [
    [{ report: { sharedObjects: [musl] } }, "musl"],
    [{ tool: "GNU C Library" }, "glibc"],
    [{ tool: "musl libc" }, "musl"],
    [{}, null],
  ]) {
    const env = linux({ exe: null, ...extra }),
      d = load(entry, env);
    a.deepEqual(
      await Promise.all(Array.from({ length: 9 }, () => d.family())),
      Array(9).fill(expected),
    );
    a.equal(d.familySync(), expected);
    a.equal(env.stats.exe, 1);
    a.equal(await d.isNonGlibcLinux(), expected !== "glibc");
    a.equal(env.stats.commands, 0);
  }
});
test("non-Linux hosts make no probes", async () => {
  const env = linux({ platform: "darwin" }),
    d = load(entry, env);
  a.equal(d.familySync(), null);
  a.equal(await d.version(), null);
  a.equal(await d.isNonGlibcLinux(), false);
  a.ok(Object.values(env.stats).every((n) => n === 0));
});
test("extends a full prefix only up to the inspection boundary", async () => {
  for (const offset of [
    2040,
    4096,
    16384 - musl.length - 1,
    16384 - musl.length,
    16385,
  ]) {
    const exe = Buffer.alloc(17000);
    exe.set(image(musl));
    exe.writeBigUInt64LE(BigInt(offset), 72);
    exe.write(musl, offset);
    const expected = offset + musl.length < 16384 ? "musl" : null;
    for (const sync of [true, false]) {
      const env = linux({ exe });
      const d = load(entry, env);
      a.equal(sync ? d.familySync() : await d.family(), expected);
      a.equal(env.stats.exe, 1);
      a.equal(env.stats.closed, 1);
      a.ok(env.stats.max <= 16384);
    }
  }
});
