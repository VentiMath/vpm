"use strict";
const assert = require("node:assert/strict");
const vpm = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-component",
);
const controls = [require("@firebase/component"), require("component-current")];

async function trace(api, mode, multi, early, action, replace) {
  const box = new api.ComponentContainer("client"),
    key = multi ? "secondary" : undefined;
  const p = box.getProvider("service"),
    events = [
      p.getComponent(),
      p.isComponentSet(),
      p.isInitialized(key),
      p.getImmediate({ identifier: key, optional: true }),
    ];
  const create = (_, settings) => {
    const id = settings.instanceIdentifier ?? "unnamed";
    events.push(["factory", id, settings.options]);
    return { id, _delete: () => events.push(["delete", id]) };
  };
  const c = new api.Component("service", create, "PUBLIC")
    .setMultipleInstances(multi)
    .setInstantiationMode(mode)
    .setServiceProps({ test: 1 })
    .setInstanceCreatedCallback((container, k, v) =>
      events.push(["created", container === box, k, v.id]),
    );
  const unsubscribe = p.onInit(
    (instance, k) => events.push(["init", instance.id, k]),
    key,
  );
  const first = early ? p.get(key) : null;
  box.addComponent(c);
  events.push([
    c.name,
    c.type,
    c.multipleInstances,
    c.instantiationMode,
    c.serviceProps,
    p.getComponent() === c,
    p.isInitialized(key),
  ]);
  if (mode === "EXPLICIT")
    p.initialize({ instanceIdentifier: key, options: { p: 1 } });
  const v =
    action === "immediate"
      ? p.getImmediate({ identifier: key })
      : await p.get(key);
  events.push([
    v.id,
    first ? (await first) === v : true,
    p.getOptions(key),
    p.isInitialized(key),
    v === (await p.get(key)),
  ]);
  p.onInit((item, k) => events.push(["late", item === v, k]), key)();
  unsubscribe();
  p.clearInstance(key);
  events.push([p.isInitialized(key), p.getOptions(key)]);
  p.initialize({ instanceIdentifier: key, options: { p: 2 } });
  if (replace) {
    box.addOrOverwriteComponent(
      new api.Component("service", () => ({ id: "new" }), "PRIVATE"),
    );
    events.push([
      box.getProvider("service") === p,
      box.getProvider("service").getImmediate().id,
    ]);
  }
  await p.delete();
  return events;
}
async function check() {
  const flags = [false, true];
  let count = 0;
  for (const mode of ["LAZY", "EAGER", "EXPLICIT"])
    for (const multi of flags)
      for (const early of flags)
        for (const action of ["immediate", "promise"])
          for (const replace of flags) {
            const args = [mode, multi, early, action, replace];
            const actual = await trace(vpm, ...args);
            for (const control of controls)
              assert.deepEqual(
                actual,
                await trace(control, ...args),
                JSON.stringify(args),
              );
            count++;
          }
  console.log(
    count,
    "service lifecycle traces matched @firebase/component 0.7.1 and 0.7.6",
  );
}
const timeout = setTimeout(() => {
  throw Error("Unsettled provider request");
}, 5000);
check().then(
  () => clearTimeout(timeout),
  (error) => {
    clearTimeout(timeout);
    console.error(error);
    process.exitCode = 1;
  },
);
