"use strict";
const a = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { buildSync } = require("esbuild");
const fixture = require("./react-fixture.cjs")();
const { name, window, consumer } = fixture;
async function scene(key) {
  const { lib: t, react: R } = fixture.subject(key);
  const h = R.createElement,
    events = [],
    seen = [];
  function Field({ caption }) {
    const [value, set] = R.useState("");
    R.useEffect(() => {
      events.push("mount");
      return () => events.push("dispose");
    }, []);
    const on = (type) => () => events.push(type);
    return h(
      "section",
      null,
      h("input", {
        "aria-label": caption,
        value,
        onChange: (e) => set(e.target.value),
        onFocus: on("focus"),
        onBlur: on("blur"),
      }),
      h(
        "button",
        {
          onClick: () => set((v) => v + "!"),
          onPointerEnter: on("enter"),
          onPointerLeave: on("leave"),
        },
        "Save",
      ),
      h("output", null, value),
    );
  }
  const wrap = ({ children }) => h("article", null, children);
  const view = t.render(h(Field, { caption: "Title" }), { wrapper: wrap });
  const input = view.getByLabelText("Title"),
    button = t.screen.getByRole("button", { name: "Save" });
  t.fireEvent.focus(input);
  t.fireEvent.change(input, { target: { value: "Paper" } });
  t.fireEvent.blur(input);
  t.fireEvent.pointerEnter(button);
  t.fireEvent.pointerLeave(button);
  t.fireEvent.click(button);
  const snapshot = view.asFragment();
  view.rerender(h(Field, { caption: "Topic" }));
  t.fireEvent.click(button);
  seen.push(
    view.baseElement === document.body,
    view.getByLabelText("Topic") === input,
    view.container.querySelector("output").textContent,
    snapshot.querySelector("output").textContent,
    view.container.firstChild.tagName,
  );
  view.unmount();
  seen.push(view.container.childNodes.length, events.slice());
  t.cleanup();
  const context = R.createContext(0);
  const hook = t.renderHook(
    (n) => {
      const [value, set] = R.useState(1);
      return { value: n + value + R.useContext(context), set };
    },
    {
      initialProps: 3,
      wrapper: ({ children }) => h(context.Provider, { value: 5 }, children),
    },
  );
  seen.push(hook.result.current.value);
  t.act(() => hook.result.current.set(3));
  hook.rerender(8);
  seen.push(hook.result.current.value);
  await t.act(async () => {
    await Promise.resolve();
    hook.result.current.set(4);
  });
  seen.push(hook.result.current.value);
  hook.unmount();
  t.cleanup();
  const target = document.createElement("div");
  target.innerHTML = "<b>server</b>";
  const first = target.firstChild;
  const hydrated = t.render(h("b", null, "server"), {
    container: target,
    hydrate: true,
  });
  seen.push(first === target.firstChild);
  const replacement = t.render(h("b", null, "updated"), { container: target });
  seen.push(
    first === target.firstChild,
    replacement.getByText("updated").textContent,
  );
  hydrated.unmount();
  t.cleanup();
  function Later() {
    const [ready, set] = R.useState(false);
    R.useEffect(() => {
      const id = setTimeout(() => set(true), 3);
      return () => clearTimeout(id);
    }, []);
    return h("p", null, ready ? "published" : "draft");
  }
  const next = t.render(h(Later));
  seen.push((await next.findByText("published")).textContent);
  t.cleanup();
  t.configure({ reactStrictMode: true, testIdAttribute: "data-key" });
  let mounts = 0;
  function Count() {
    R.useEffect(() => {
      mounts++;
    }, []);
    return h("i", { "data-key": "n" }, "active");
  }
  const strict = t.render(h(Count));
  seen.push(mounts, strict.getByTestId("n").textContent);
  t.cleanup();
  t.configure({ reactStrictMode: false, testIdAttribute: "data-testid" });
  seen.push(document.body.childElementCount);
  return seen;
}
async function main() {
  const expected = await scene("@testing-library/react");
  a.deepEqual(await scene("react-current"), expected);
  const got = await scene(name);
  a.deepEqual(got, expected);
  a.deepEqual(got.slice(0, 6), [true, true, "Paper!!", "Paper!", "ARTICLE", 0]);
  a.deepEqual(got.slice(7), [
    9,
    16,
    17,
    true,
    true,
    "updated",
    "published",
    2,
    "active",
    0,
  ]);
  const t = consumer(name + "/pure");
  const host = document.body.appendChild(document.createElement("div"));
  const old = t.render("old", { container: host });
  old.unmount();
  const now = t.render("live", { container: host });
  old.unmount();
  a.throws(() => old.rerender("stale"), /unmounted/);
  a.equal(now.getByText("live").textContent, "live");
  t.cleanup();
  a.equal(host.parentNode, document.body);
  a.equal(host.childElementCount, 0);
  host.remove();
  a.throws(() => t.render("old", { legacyRoot: true }), /19/);
  a.throws(
    () => t.render(null, { onUncaughtError() {} }),
    /Errors from render/,
  );
  const prior = globalThis.IS_REACT_ACT_ENVIRONMENT;
  a.throws(
    () =>
      t.act(() => {
        throw Error("bad sync");
      }),
    /bad sync/,
  );
  a.equal(globalThis.IS_REACT_ACT_ENVIRONMENT, prior);
  await a.rejects(
    t.act(async () => {
      throw Error("bad async");
    }),
    /bad async/,
  );
  a.equal(globalThis.IS_REACT_ACT_ENVIRONMENT, prior);
  const waits = [];
  const jobs = [0, 1].map((i) =>
    t
      .getConfig()
      .asyncWrapper(() => new Promise((resolve) => (waits[i] = resolve))),
  );
  waits[0]();
  await jobs[0];
  a.equal(globalThis.IS_REACT_ACT_ENVIRONMENT, false);
  waits[1]();
  await jobs[1];
  a.equal(globalThis.IS_REACT_ACT_ENVIRONMENT, prior);
  const react = consumer("react");
  a.throws(
    () =>
      t.render(
        react.createElement(() => {
          throw Error("cannot mount");
        }),
      ),
    /cannot mount/,
  );
  a.equal(document.body.childElementCount, 0);
  for (const entry of ["index", "pure"]) {
    const file = consumer.resolve(name + "/package.json");
    const esm = await import(new URL(entry + ".mjs", pathToFileURL(file)).href);
    a.equal(esm.render, t.render);
    a.equal(esm.fireEvent, t.fireEvent);
    a.equal(esm.screen, t.screen);
  }
  const bundle = buildSync({
    stdin: {
      contents:
        'import {render,screen} from "vtesting-library-react";globalThis.tests=[render,screen]',
      resolveDir: require("node:path").dirname(
        consumer.resolve(name + "/package.json"),
      ),
    },
    bundle: true,
    write: false,
    platform: "browser",
    metafile: true,
  });
  const files = Object.keys(bundle.metafile.inputs);
  a.ok(files.some((f) => f.includes("vtesting-library-dom/")));
  a.ok(!files.some((f) => f.includes("node_modules/@testing-library/")));
  console.log("React 19.3.1 matched both controls:", JSON.stringify(expected));
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fixture.close());
