"use strict";
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
module.exports = function compareOptions(control, subject) {
  // Compare both the data and which references each caller keeps.
  class Plugin {
    constructor(id) {
      this.id = id;
    }
  }
  const plugin = new Plugin("alpha");
  const callback = () => plugin;
  const foreign = runInNewContext("({ flag: true })");
  for (let mask = 0; mask < 256; mask++) {
    const base = mask & 1 ? Object.create({ inherited: "yes" }) : {};
    const inner = Object.assign(base, {
      targets: mask & 2 ? foreign : { node: true },
      plugin: mask & 4 ? plugin : { id: plugin.id },
      transform: mask & 8 ? callback : [callback],
      exclude: mask & 16 ? [/lib/gi] : [],
      parser: mask & 32 ? Object.create(null) : { plugins: ["typescript"] },
      cache: !!(mask & 64),
    });
    if (mask & 128) Object.freeze(inner);
    const input = { presets: [[callback, inner]] };
    const expected = control(input),
      copy = subject(input);
    assert.deepEqual(copy, expected);
    const config = copy.presets[0][1];
    assert.notEqual(config, inner);
    assert.notEqual(config.targets, inner.targets);
    assert.equal(
      Object.getPrototypeOf(config.targets),
      Object.getPrototypeOf(inner.targets),
    );
    assert.equal(copy.presets[0][0], callback);
    for (const field of Object.keys(inner)) {
      assert.equal(
        config[field] === inner[field],
        expected.presets[0][1][field] === inner[field],
      );
    }
    if (mask & 4) assert.equal(config.plugin, plugin);
    if (mask & 16) assert.notEqual(config.exclude[0], inner.exclude[0]);
  }
};
