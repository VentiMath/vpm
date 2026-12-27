"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { candidate } = require("./callers.cjs");
const { command, fixture } = require("./command.cjs");
const control = fixture("y18n"),
  y18n = candidate("vy18n");
const directory = path.join(path.dirname(fixture.resolve("yargs")), "locales");
const files = fs
  .readdirSync(directory)
  .filter((name) => name.endsWith(".json"))
  .sort();
const options = { directory, updateFiles: false };
const base = control(options),
  live = y18n(options);
let labels = 0,
  forms = 0;
for (const file of files) {
  const name = file.slice(0, -5);
  base.setLocale(name);
  live.setLocale(name);
  for (const [key, translation] of Object.entries(
    JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")),
  )) {
    if (typeof translation === "string") {
      assert.equal(live.__(key), base.__(key), file + " " + key);
      labels++;
    } else
      for (const count of [0, 1, 2]) {
        const args = [key, key, count, "2", "3"];
        assert.equal(live.__n(...args), base.__n(...args), file + " " + key);
        forms++;
      }
  }
}
let screens = 0,
  spacing = 0;
const layout = {
  cliui: candidate("vcliui"),
  "yargs-parser": candidate("vyargs-parser"),
};
const cells = candidate("vstring-width");
// Pin the requested locale at the yargs factory boundary so the host's
// language settings cannot change the control or candidate.
function run(factory, locale, extra) {
  let visits = 0;
  const invoke = command({
    ...extra,
    y18n(opts) {
      assert.equal(opts.updateFiles, false);
      const messages = factory({ ...opts, locale });
      return {
        ...messages,
        setLocale() {
          visits++;
          messages.setLocale(locale);
        },
      };
    },
  });
  const cases = [
    [],
    ["--help"],
    ["init", "--help"],
    ["init", "public", "--save"],
  ];
  const result = cases.map((tokens) => invoke(tokens));
  assert.ok(visits > 0);
  return result;
}
for (const file of [...files, "fr_CA.json", "es_MX.json", "C.json"]) {
  const name = file.slice(0, -5);
  const expected = run(control, name);
  const actual = run(y18n, name);
  assert.deepEqual(actual, expected, name);
  // Separate translation parity from the layout engine's Unicode cell widths.
  const integrated = run(y18n, name, layout);
  assert.deepEqual(integrated, run(control, name, layout));
  for (const [i, screen] of integrated.entries()) {
    const original = expected[i];
    if (screen.output === original.output) continue;
    assert.ok(name === "hi" || name === "th", name);
    const rows = screen.output.split("\n"),
      before = original.output.split("\n");
    assert.equal(rows.length, before.length);
    for (const [j, line] of rows.entries()) {
      if (line === before[j]) continue;
      assert.equal(line.replace(/ +\[/, " ["), before[j].replace(/ +\[/, " ["));
      assert.equal(cells(line), 80);
    }
    spacing++;
  }
  screens += actual.length;
}
assert.equal(files.length, 27);
assert.equal(labels, 688);
assert.equal(forms, 399);
console.log({ languages: files.length, labels, forms, screens, spacing });

// Keep differences observable without treating them as ordinary parity cases.
const regional = control({ ...options, locale: "fr-CA" }),
  improved = y18n({ ...options, locale: "fr-CA" });
assert.equal(regional.__("Show help"), "Show help");
assert.equal(
  improved.__("Show help"),
  control({ ...options, locale: "fr" }).__("Show help"),
);
regional.setLocale("de");
improved.setLocale("de");
assert.equal(regional.locale, "fr-CA");
assert.equal(regional.getLocale(), "de");
assert.equal(improved.locale, improved.getLocale());
assert.notEqual(regional.__("toString"), "toString");
assert.equal(improved.__("toString"), "toString");
