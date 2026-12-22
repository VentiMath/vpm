const test = require("node:test"),
  a = require("node:assert/strict"),
  os = require("node:os"),
  expand = require("vuntildify");
test("preserves the suffix without normalization", () => {
  for (const suffix of [
    "",
    "/",
    "//a/../b",
    "\\build\\assets",
    "/math 课/π",
    "/$&/$'/$`",
  ])
    a.equal(expand("~" + suffix), os.homedir() + suffix);
});
test("matches a complete username and no others", () => {
  const account = os.userInfo().username;
  for (const end of ["", "/build", "\\build", "/one\ntwo", "\\one\rtwo"])
    a.equal(expand("~" + account + end), os.homedir() + end);
  for (const path of [
    "",
    " ./~",
    "../~/build",
    "file:~/",
    "~" + account + "-other/build",
    "~" + account + ".tmp",
    "~/x".slice(1),
  ])
    a.equal(expand(path), path);
});
test("rejects non-string input without coercion", () => {
  for (const input of [undefined, null, 1, {}, Symbol("no")])
    a.throws(() => expand(input), TypeError);
});
test("CommonJS and ESM expose the same callable", async () => {
  a.equal((await import("vuntildify")).default, expand);
});
