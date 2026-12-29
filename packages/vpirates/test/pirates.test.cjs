"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const table = require("node:module")._extensions;
const { addHook } = require("vpirates");
const suffix = ".vp-test";
const desc = (key) => Object.getOwnPropertyDescriptor(table, key);
function withLoader(test, loader = (m, f) => m._compile("source", f, 99)) {
  const initial = desc(suffix);
  Object.defineProperty(table, suffix, {
    value: loader,
    configurable: true,
    writable: true,
    enumerable: false,
  });
  try {
    return test();
  } finally {
    if (initial) Object.defineProperty(table, suffix, initial);
    else delete table[suffix];
  }
}
function attach(transform, opts) {
  return addHook(transform, { exts: [suffix], ...opts });
}
function invoke(filename = "test" + suffix) {
  const mod = Object.create({
    _compile(s, path, extra) {
      assert.equal(this, mod);
      assert.equal(extra, 99);
      assert.equal(path, filename);
      return s;
    },
  });
  try {
    return table[suffix](mod, filename);
  } finally {
    assert.equal(Object.hasOwn(mod, "_compile"), false);
  }
}
test("named hooks are available to both module systems", async () => {
  const es = await import("vpirates");
  assert.equal(es.addHook, addHook);
  assert.equal(es.default.addHook, addHook);
});
test("out-of-order removal preserves the other hooks and the previous descriptor", () =>
  withLoader(() => {
    const baseline = desc(suffix);
    const a = attach((s) => s + "a"),
      b = attach((s) => s + "b"),
      c = attach((s) => s + "c");
    assert.equal(invoke(), "sourceabc");
    b();
    b();
    assert.equal(invoke(), "sourceac");
    a();
    assert.equal(invoke(), "sourcec");
    c();
    assert.deepEqual(desc(suffix), baseline);
  }));
test("deduplicate extensions and honor the public alias order", () =>
  withLoader(() => {
    const base = desc(suffix);
    const undo = addHook((s) => s + "!", {
      extensions: [suffix, suffix],
      exts: [".vp-other"],
      ext: ".js",
    });
    assert.equal(invoke(), "source!");
    assert.equal(desc(".vp-other"), undefined);
    undo();
    assert.deepEqual(desc(suffix), base);
  }));
test("invalid options leave the registry untouched", () =>
  withLoader(() => {
    const base = desc(suffix);
    for (const bad of [null, 12, "x", "..//", "\0", ".a/b"])
      assert.throws(
        () => addHook((x) => x, { extensions: [suffix, bad] }),
        TypeError,
      );
    assert.throws(() => attach(null), TypeError);
    assert.throws(() => attach((s) => s, { matcher: "x" }), TypeError);
    assert.deepEqual(desc(suffix), base);
  }));
test("roll back earlier extensions if a later loader cannot be installed", () =>
  withLoader(() => {
    const base = desc(suffix);
    Object.defineProperty(table, ".vp-broken", {
      configurable: true,
      get() {
        throw Error("unavailable");
      },
    });
    try {
      assert.throws(
        () => addHook((x) => x, { exts: [suffix, ".vp-broken"] }),
        /unavailable/,
      );
      assert.deepEqual(desc(suffix), base);
    } finally {
      delete table[".vp-broken"];
    }
  }));
test("respect other installers and leave the displaced hook inert", () =>
  withLoader(() => {
    const undo = attach((s) => s + "!");
    const current = table[suffix],
      foreign = (mod, file) => current(mod, file);
    table[suffix] = foreign;
    undo();
    assert.equal(table[suffix], foreign);
    assert.equal(invoke(), "source");
  }));
test("only match full paths outside dependency directories by default", () =>
  withLoader(() => {
    const log = [];
    const undo = attach((s) => s + "!", {
      matcher: (file) => {
        log.push(file);
        return true;
      },
    });
    assert.equal(invoke("dir/node_modules/mod/a" + suffix), "source");
    assert.equal(invoke("dir/node_modules-other/a" + suffix), "source!");
    assert.equal(invoke("dir/a.ignored"), "source");
    assert.deepEqual(log, [resolve("dir/node_modules-other/a" + suffix)]);
    undo();
  }));
test("a throwing loader, hook and non-text result all restore the compiler", () => {
  withLoader(() => {
    for (const [hook, err] of [
      [
        () => {
          throw Error("hook");
        },
        /hook/,
      ],
      [() => null, /string/],
    ]) {
      const undo = attach(hook);
      assert.throws(() => invoke(), err);
      undo();
    }
  });
  withLoader(
    () => {
      const undo = attach((x) => x);
      assert.throws(() => invoke(), /loader/);
      undo();
    },
    () => {
      throw Error("loader");
    },
  );
});
test("nested loads use a fresh snapshot of the active hooks", () =>
  withLoader(() => {
    const undo = attach((s, file) => {
      if (file.startsWith("outer")) {
        undo();
        return invoke("inner" + suffix) + ":nested";
      }
      return s + "!";
    });
    assert.equal(invoke("outer" + suffix), "source:nested");
    assert.equal(invoke(), "source");
  }));
test("preserve accessor and read-only loader descriptors", () =>
  withLoader(() => {
    const handler = table[suffix];
    for (const descriptor of [
      { value: handler, writable: false },
      {
        get() {
          return handler;
        },
      },
    ]) {
      Object.defineProperty(table, suffix, {
        ...descriptor,
        enumerable: false,
        configurable: true,
      });
      const before = desc(suffix);
      const undo = attach((s) => s + "!");
      try {
        assert.equal(invoke(), "source!");
      } finally {
        undo();
      }
      assert.deepEqual(desc(suffix), before);
    }
  }));

test("only a single JavaScript emitter can skip a redundant Node TypeScript pass", () => {
  let hint;
  withLoader(
    () => {
      const run = (format) => {
        hint = format;
        return table[suffix](
          { _compile: (code, file, kind) => kind },
          "app" + suffix,
        );
      };
      const remove = attach((s) => s + "!", { output: "javascript" });
      try {
        assert.equal(run("typescript"), undefined);
        assert.equal(run("module-typescript"), "module");
        assert.equal(run("commonjs-typescript"), "commonjs");
        assert.equal(run("custom"), "custom");
        const second = attach((s) => s + "?");
        try {
          assert.equal(run("typescript"), "typescript");
        } finally {
          second();
        }
      } finally {
        remove();
      }
      const pass = attach((s) => s, { output: "javascript" });
      try {
        assert.equal(run("typescript"), "typescript");
      } finally {
        pass();
      }
      const standard = attach((s) => s + "!");
      try {
        assert.equal(run("typescript"), "typescript");
      } finally {
        standard();
      }
    },
    (m, f) => m._compile("source", f, hint),
  );
});
