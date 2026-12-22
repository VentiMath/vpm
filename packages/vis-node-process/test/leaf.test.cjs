const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vis-node-process");
test("runtime detects the local Node-compatible process", () => {
  a.equal(v.isNodeProcess(), true);
});
test("a missing process can be installed after import", () => {
  const vm = require("node:vm"),
    c = { module: { exports: {} } };
  vm.runInNewContext(
    require("node:fs").readFileSync(
      require.resolve("vis-node-process"),
      "utf8",
    ),
    c,
  );
  const detect = c.module.exports.isNodeProcess;
  a.equal(detect(), false);
  c.process = null;
  a.equal(detect(), false);
  c.process = { versions: { node: "24" }, type: "renderer" };
  a.equal(detect(), false);
  c.process.type = "browser";
  a.equal(detect(), true);
});
