const test = require("node:test"),
  a = require("node:assert/strict"),
  k = require("vkleur"),
  flat = require("vkleur/colors");
test("detached styles preserve nested colors", () => {
  k.enabled = true;
  const strong = k.bold,
    red = k.red;
  a.equal(strong("ios"), "\x1b[1mios\x1b[22m");
  a.equal(
    red(k.blue("android") + "!"),
    "\x1b[31m\x1b[34mandroid\x1b[39m\x1b[31m!\x1b[39m",
  );
});
test("chains deduplicate styles and aliases", () => {
  k.enabled = true;
  a.equal(
    k.gray().grey().bold().bold("label"),
    "\x1b[90m\x1b[1mlabel\x1b[39m\x1b[22m",
  );
  const step = k.cyan();
  step.underline("first");
  a.equal(step.bold("next"), k.cyan().underline().bold("next"));
  a.equal(k.cyan("x"), "\x1b[36mx\x1b[39m");
});
test("terminal and flat switches are independent", () => {
  k.enabled = false;
  flat.$.enabled = true;
  a.equal(k.red().italic("one\ntwo"), "one\ntwo");
  a.equal(flat.red("a"), "\x1b[31ma\x1b[39m");
  a.equal(flat.red(null), null);
  flat.$.enabled = false;
  a.equal(flat.cyan(3), 3);
  a.equal(k.cyan(3), "3");
});
test("ESM and CJS share their switch", async () => {
  a.equal((await import("vkleur")).default, k);
  a.equal((await import("vkleur/colors")).$, flat.$);
});
