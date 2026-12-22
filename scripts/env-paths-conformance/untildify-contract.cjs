"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  os = require("node:os");
const { compare, directory } = require("./terminal-caller.cjs");
const root = directory("vuntildify");
const own = require(root),
  legacy = require("untildify"),
  current = require("./current/node_modules/untildify").default;
const username = os.userInfo().username;
let common = 0,
  named = 0;
for (const prefix of [
  "~",
  "~" + username,
  "~" + username + "-extra",
  "~not-" + username,
  "",
  ".",
  "..",
  "/tmp",
  "C:",
  "relative/~",
  "~ +",
  "~$USER",
]) {
  for (const slash of ["", "/", "\\", "//", "/../", "\\..\\"]) {
    for (const rest of [
      "",
      "build",
      "index.html",
      "ios/App",
      "android\\app",
      "public assets",
      "α/π",
      "$&",
      "$1",
      "~",
      "..",
      "file name",
    ]) {
      const input = prefix + slash + rest;
      const expected = current(input);
      a.equal(own(input), expected, JSON.stringify(input));
      if (expected === legacy(input)) common++;
      else {
        a.ok(
          input === "~" + username ||
            input.startsWith("~" + username + "/") ||
            input.startsWith("~" + username + "\\"),
        );
        a.equal(legacy(input), input);
        named++;
      }
    }
  }
}
a.ok(named > 0);
// The 6.0.0 control drops the rest of a named path at a JS line terminator.
// Preserve the complete file name just as shorthand expansion does.
for (const slash of ["/", "\\"])
  for (const separator of ["\n", "\r", "\u2028", "\u2029"]) {
    const suffix = slash + "lesson" + separator + "two";
    const input = "~" + username + suffix;
    a.equal(current(input), os.homedir() + slash + "lesson");
    a.equal(own(input), os.homedir() + suffix);
    a.equal(own(input), own("~" + suffix));
  }
for (const value of [undefined, 123, null, false, Symbol(), [], {}])
  for (const api of [own, legacy, current])
    a.throws(() => api(value), TypeError);
// No system account or filesystem is modified by these synthetic cases.
const src = fs.readFileSync(root + "/index.cjs", "utf8");
for (const home of ["/srv/a$b", "C:\\Users\\Classroom", "/home/π"]) {
  for (const available of [true, false]) {
    let reads = 0;
    const env = {
      module: { exports: {} },
      require(key) {
        a.equal(key, "node:os");
        return {
          homedir: () => home,
          userInfo() {
            reads++;
            if (!available) throw new Error("No account database");
            return { username: "class.test+1" };
          },
        };
      },
    };
    vm.runInNewContext(src, env);
    const expand = env.module.exports;
    a.equal(expand("/absolute"), "/absolute");
    a.equal(expand("~\\build"), home + "\\build");
    a.equal(reads, 0);
    a.equal(
      expand("~class.test+1/build"),
      (available ? home : "~class.test+1") + "/build",
    );
    a.equal(expand("~class.test+12"), "~class.test+12");
    a.equal(reads, 1);
  }
}
async function run() {
  await compare({ expand: own });
  if (!process.env.VPM_LEAF_INSTALL)
    await compare({ expand: own, color: require(directory("vkleur")) });
  console.log(
    common,
    "shared cases,",
    named,
    "named home upgrades, six simulated accounts and Capacitor web directory checks passed",
  );
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
