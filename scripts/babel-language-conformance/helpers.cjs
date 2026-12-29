"use strict";
const assert = require("node:assert/strict");
const { folder } = require("./examples.cjs");
const ref = require("@babel/helpers");
const h = require(folder("vbabel-helpers"));
const core = require("@babel/core");
const { createClassFeaturePlugin, FEATURES } = require(
  folder("vbabel-helper-create-class-features-plugin"),
);
for (const name of h.list) {
  assert.ok(ref.list.includes(name));
  assert.equal(h.minVersion(name), ref.minVersion(name));
  assert.equal(h.isInternal(name), ref.isInternal(name));
  const expected = ref.getDependencies(name);
  assert.deepEqual(
    [...h.getDependencies(name)].sort(),
    ["set", "get"].includes(name) ? [] : [...expected].sort(),
  );
}
function rejected(fn) {
  assert.throws(fn, TypeError);
  return true;
}
function probe(x) {
  const a = {},
    field = new WeakMap(),
    brand = new WeakSet(),
    symbol = Symbol("score"),
    results = [];
  x.classPrivateFieldInitSpec(a, field, 2);
  x.classPrivateMethodInitSpec(a, brand);
  results.push(
    x.classPrivateFieldGet2(field, a),
    x.classPrivateFieldSet2(field, a, 7),
  );
  const target = x.toSetter(x.classPrivateFieldSet2, [field, a]);
  target._ = 19;
  results.push(
    field.get(a),
    x.classPrivateGetter(brand, a, (v) => field.get(v)),
    x.classPrivateSetter(brand, (v, n) => field.set(v, n), a, 14),
    field.get(a),
  );
  results.push(
    rejected(() => x.classPrivateFieldGet2(field, {})),
    rejected(() => x.classPrivateFieldSet2(field, {}, 3)),
    rejected(() => x.classPrivateFieldInitSpec(a, field, 8)),
    rejected(() => x.classPrivateMethodInitSpec(a, brand)),
  );
  class Owner {}
  results.push(
    x.assertClassBrand(Owner, Owner) === Owner,
    x.assertClassBrand(Owner, Owner, undefined),
    x.assertClassBrand(brand, a, 8),
    rejected(() => x.assertClassBrand(Owner, a)),
    rejected(() => x.readOnlyError("x")),
    rejected(() => x.writeOnlyError("y")),
  );
  for (const value of [false, 4, "abc", undefined, null, symbol])
    rejected(() => x.checkInRHS(value));
  results.push(x.checkInRHS(a) === a, x.checkInRHS(Owner) === Owner);
  const first = x.classPrivateFieldLooseKey("x"),
    second = x.classPrivateFieldLooseKey("x");
  a[first] = 3;
  results.push(
    first !== second,
    x.classPrivateFieldLooseBase(a, first) === a,
    rejected(() => x.classPrivateFieldLooseBase(Object.create(a), first)),
  );
  const key = {
    [Symbol.toPrimitive](hint) {
      results.push(hint);
      return symbol;
    },
  };
  results.push(
    x.toPropertyKey(key) === symbol,
    x.toPrimitive(42),
    x.toPrimitive({ valueOf: () => 7 }, "number"),
    rejected(() => x.toPrimitive({ [Symbol.toPrimitive]: () => ({}) })),
  );
  const base = {
    set total(value) {
      throw Error("overrode inherited setter");
    },
  };
  const dest = Object.create(base);
  x.defineProperty(dest, "total", 16);
  x.defineProperty(dest, key, 5);
  x.defineProperty(dest, "__proto__", 33);
  results.push(
    dest.total,
    dest[symbol],
    Object.getPrototypeOf(dest) === base,
    dest.__proto__,
    Object.keys(dest),
  );
  class Parent {
    get points() {
      return this.n + 2;
    }
    set points(v) {
      this.n = v - 2;
    }
    add(v) {
      return this.n + v;
    }
    static mark() {
      return this.label;
    }
  }
  class Child extends Parent {
    static label = "ok";
  }
  const instance = new Child();
  instance.n = 4;
  results.push(
    x.superPropGet(Child, "points", instance, 1),
    x.superPropGet(Child, "add", instance, 3)([3]),
    x.superPropGet(Child, "mark", Child, 2)([]),
  );
  results.push(
    x.superPropSet(Child, "points", 13, instance, 1, 1),
    instance.n,
    x.getPrototypeOf(Child) === Parent,
    x.superPropBase(Child.prototype, "add") === Parent.prototype,
  );
  const fixed = Object.defineProperty({}, "n", { value: 2 });
  results.push(
    x.get(fixed, "n"),
    x.set(fixed, "n", 1, {}, false),
    rejected(() => x.set(fixed, "n", 1, {}, true)),
  );
  const source = { value: 2, keep: 4, [symbol]: 8 };
  results.push(
    x.objectWithoutPropertiesLoose(source, ["value"]),
    x.objectWithoutProperties(source, ["value", symbol]),
    x.objectWithoutProperties(source, [])[symbol],
  );
  const copied = x.objectSpread2(
    {},
    source,
    Object.defineProperty({}, "hidden", { value: 6 }),
  );
  results.push(
    copied[symbol],
    copied.hidden,
    Object.keys(copied),
    x.extends({ x: 8 }, { x: 6, y: 9 }),
  );
  for (const v of [0, "", null, undefined, symbol, {}, () => {}])
    results.push(x.typeof(v));
  const esm = { __esModule: true, default: 7 };
  results.push(
    x.interopRequireDefault(esm) === esm,
    x.interopRequireDefault("value").default,
    x.interopRequireWildcard(esm) === esm,
    x.interopRequireWildcard(esm, true).default === esm,
  );
  let reads = 0;
  const mod = {
    state: 4,
    get count() {
      return ++reads;
    },
  };
  const ns = x.interopRequireWildcard(mod);
  results.push(
    reads,
    ns.count,
    ns.count,
    ns.state,
    ns.default === mod,
    x.interopRequireWildcard(mod) === ns,
    x.interopRequireWildcard(mod, true) !== ns,
    x.interopRequireWildcard(null).default,
  );
  for (const input of [
    "../main.ts",
    "./code.d.ts",
    "./code.d.mts",
    "./file.Mts",
    "./page.tsx",
    "./data.cts",
    "library.ts",
    "./file.ts?raw",
    null,
    6,
  ]) {
    for (const preserve of [false, true])
      results.push(x.tsRewriteRelativeImportExtensions(input, preserve));
  }
  return results;
}
function external(babel) {
  const code = babel.buildExternalHelpers([...h.list], "var");
  return Function(code + "\nreturn babelHelpers")();
}
const expected = probe(external(core));
const options = { configFile: false, babelrc: false };
const plugin = (loose, feature) => (api) =>
  createClassFeaturePlugin({ api, feature, loose, name: "fields" + feature });
const privateMethod =
  "class Score { #twice(v){return v*2} value(){return this.#twice(6)} }";
const cases = [
  "class Score { total = 2; value(){return this.total} }",
  "class Score { #bonus = 4; value(){this.#bonus++;return this.#bonus} }",
  "class Parent {get raw(){return this.base+1}} class Score extends Parent { base=8; computed=super.raw; value(){return this.computed} }",
  "const _defineProperty = 17; const Object = 4; class Score { [String('n')]=_defineProperty+Object; value(){return this.n} }",
];
for (const packages of [["helpers"], ["helpers", "traverse"]]) {
  require("./core-fixture.cjs")(packages, (babel) => {
    const actual = probe(external(babel));
    assert.deepEqual(actual, expected);
    // The VPM class plugin uses Scope.buildUndefinedNode to initialize
    // private methods. That API is available on the VPM traversal.
    const examples = packages.includes("traverse")
      ? [...cases, privateMethod]
      : cases;
    for (const source of examples) {
      const native = Function(source + ";return new Score().value()")();
      for (const loose of [false, true]) {
        const { code } = babel.transformSync(source, {
          ...options,
          plugins: [
            plugin(loose, FEATURES.fields),
            plugin(loose, FEATURES.privateMethods),
          ],
        });
        assert.equal(Function(code + ";return new Score().value()")(), native);
      }
    }
    // An actual Core pass can ask for the same helper twice. Both IDs
    // must resolve to the same injected function even with shadowed names.
    const imp = () => ({
      visitor: {
        Program(p) {
          const types = babel.types;
          const dep = this.addHelper("interopRequireDefault");
          assert.equal(dep.name, this.addHelper("interopRequireDefault").name);
          p.pushContainer(
            "body",
            types.expressionStatement(
              types.callExpression(types.identifier("capture"), [
                types.callExpression(dep, [types.numericLiteral(8)]),
              ]),
            ),
          );
        },
      },
    });
    const out = babel.transformSync("const _interopRequireDefault=1;", {
      ...options,
      plugins: [imp],
    });
    let value;
    Function("capture", out.code)((m) => (value = m.default));
    assert.equal(value, 8);
    console.log(
      packages.join(" + "),
      h.list.length +
        " helper exports, " +
        actual.length +
        " observations, " +
        examples.length * 2 +
        " class runs and Core injection passed",
    );
  });
}
