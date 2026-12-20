"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/firebase-client-conformance";
const control = fixture + "/node_modules/component-current";
const service = { ready: true };
const defaults = (file, multiple = false) => {
  const { Component, ComponentContainer } = require(file);
  const container = new ComponentContainer("fixture");
  const entry = new Component(
    "client",
    () => service,
    "PUBLIC",
  ).setMultipleInstances(multiple);
  container.addComponent(entry);
  return {
    container,
    entry,
    provider: container.getProvider("client"),
    ComponentContainer,
  };
};
const cases = [
  [
    "register and initialize app service",
    (file) => {
      const { ComponentContainer, entry } = defaults(file);
      return () => {
        const box = new ComponentContainer("client");
        box.addComponent(entry);
        return box.getProvider("client").getImmediate();
      };
    },
  ],
  [
    "resolve cached service",
    (file) => {
      const { container, provider } = defaults(file);
      provider.getImmediate();
      return () => container.getProvider("client").getImmediate();
    },
  ],
  [
    "resolve named database",
    (file) => {
      const { provider } = defaults(file, true);
      provider.initialize({
        instanceIdentifier: "courses",
        options: { emulator: false },
      });
      const options = { identifier: "courses" };
      return () => provider.getImmediate(options);
    },
  ],
  [
    "clear and recreate",
    (file) => {
      const { provider } = defaults(file);
      return () => {
        provider.clearInstance();
        return provider.initialize();
      };
    },
  ],
  [
    "pending request before registration",
    (file) => {
      const { ComponentContainer, entry } = defaults(file);
      return () => {
        const box = new ComponentContainer("fixture");
        const first = box.getProvider("client").get();
        box.addComponent(entry);
        return first;
      };
    },
    true,
  ],
].map(([name, make, async = false]) => ({
  name,
  make,
  async,
  validate: (value) => assert.equal(value, service),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      control,
      fixture + "/package-lock.json",
      ...[],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
