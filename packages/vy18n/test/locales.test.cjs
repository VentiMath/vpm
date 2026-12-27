"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const y18n = require("vy18n");
function temporary(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vy18n-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(directory, "fr.json"),
    JSON.stringify({
      Save: "Enregistrer",
      Item: { one: "Un article", other: "%d articles" },
    }),
  );
  fs.writeFileSync(
    path.join(directory, "fr_BE.json"),
    JSON.stringify({ Save: "Sauver" }),
  );
  return (options) => y18n({ directory, ...options });
}
test("ESM and CommonJS exports agree", async () =>
  assert.equal((await import("vy18n")).default, y18n));
test("regional files take priority, then language, then source", (t) => {
  const create = temporary(t);
  const messages = create({ locale: "fr_CA" });
  const { __, getLocale, setLocale } = messages;
  assert.equal(__("Save"), "Enregistrer");
  for (const name of ["fr-CA", "fr_FR.UTF-8", "fr"]) {
    setLocale(name);
    assert.equal(messages.locale, name);
    assert.equal(getLocale(), name);
    assert.equal(__("Save"), "Enregistrer");
  }
  setLocale("fr-BE");
  assert.equal(__("Save"), "Sauver");
  setLocale("unknown");
  assert.equal(__("Save"), "Save");
  assert.equal(
    create({ locale: "fr_CA", fallbackToLanguage: false }).__("Save"),
    "Save",
  );
});
test("overlays belong only to the active locale and instance", (t) => {
  const create = temporary(t),
    a = create({ locale: "fr_CA" }),
    b = create({ locale: "fr_CA" });
  a.updateLocale({ Save: "Continue" });
  a.setLocale("fr");
  assert.equal(a.__("Save"), "Enregistrer");
  a.setLocale("fr_CA");
  assert.equal(a.__("Save"), "Continue");
  assert.equal(b.__("Save"), "Enregistrer");
});
test("empty values, inherited names and tagged interpolation", (t) => {
  const m = temporary(t)();
  m.updateLocale({ empty: "", "Hi %s %s": "Hello %s %s!" });
  const { __ } = m;
  assert.equal(__("empty"), "");
  assert.equal(__("constructor"), "constructor");
  assert.equal(__("toString"), "toString");
  assert.equal(__`Hi ${"A"} ${"B"}`, "Hello A B!");
  assert.equal(__("Hi %s %s", "A", "B"), "Hello A B!");
});
test("plural substitutions and partial forms", (t) => {
  const m = temporary(t)({ locale: "fr" });
  assert.equal(m.__n("Item", "Items", 0), "0 articles");
  assert.equal(m.__n("Item", "Items", 1), "Un article");
  assert.equal(m.__n("Item", "Items", 7), "7 articles");
  m.updateLocale({ Flag: { one: "One %s" } });
  assert.equal(m.__n("Flag", "%d flags: %s", 1, "answer"), "One answer");
  assert.equal(m.__n("Flag", "%d flags: %s", 2, "choices"), "2 flags: choices");
  assert.equal(m.__n("Only %s", "Many %s", 3, "args"), "Many args");
});
test("read-only callbacks run once and no file is created", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vy18n-ro-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const m = y18n({ directory });
  let count = 0;
  assert.equal(
    m.__("Hello %s", "friend", () => count++),
    "Hello friend",
  );
  assert.equal(
    m.__n("%d entry", "%d entries", 2, () => count++),
    "2 entries",
  );
  m.updateLocale({ Help: "Aide" });
  assert.equal(count, 2);
  assert.deepEqual(fs.readdirSync(directory), []);
  assert.throws(() => y18n({ directory, updateFiles: true }), /read-only/);
});
test("invalid locale selection leaves the current messages alone", (t) => {
  const m = temporary(t)({ locale: "fr" });
  for (const name of ["", "../fr", "fr\\a", "fr/CA", null])
    assert.throws(() => m.setLocale(name), TypeError);
  assert.equal(m.__("Save"), "Enregistrer");
});
test("broken locale files surface errors and can be retried", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vy18n-bad-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, "en.json"),
    m = y18n({ directory });
  fs.writeFileSync(file, "{");
  assert.throws(() => m.__("Help"), SyntaxError);
  fs.writeFileSync(file, "[]");
  assert.throws(() => m.__("Help"), TypeError);
  fs.writeFileSync(file, '{"Help":"OK"}');
  assert.equal(m.__("Help"), "OK");
});
