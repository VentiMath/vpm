"use strict";
const isElement = (x) =>
  x != null &&
  (x.$$typeof === Symbol.for("react.element") ||
    x.$$typeof === Symbol.for("react.transitional.element"));
const specialTypes = new Set(
  [
    "fragment",
    "strict_mode",
    "profiler",
    "suspense",
    "suspense_list",
    "activity",
    "view_transition",
  ].map((name) => Symbol.for("react." + name)),
);
const componentKinds = new Set(
  [
    "memo",
    "lazy",
    "provider",
    "consumer",
    "context",
    "forward_ref",
    "client.reference",
  ].map((name) => Symbol.for("react." + name)),
);
function isComponent(value) {
  return (
    typeof value === "string" ||
    typeof value === "function" ||
    specialTypes.has(value) ||
    componentKinds.has(value?.$$typeof)
  );
}
function isChild(value, active) {
  if (
    value == null ||
    value === false ||
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "string" ||
    isElement(value)
  )
    return true;
  if (typeof value !== "object" || typeof value[Symbol.iterator] !== "function")
    return false;
  active ??= new Set();
  if (active.has(value)) return false;
  active.add(value);
  const entries = value[Symbol.iterator] === value.entries;
  for (const child of value)
    if (!isChild(entries ? child[1] : child, active)) return false;
  active.delete(value);
  return true;
}
const quote = (x) => String.fromCharCode(96) + x + String.fromCharCode(96);
function kind(value) {
  if (Array.isArray(value)) return "array";
  if (value instanceof Date) return "date";
  if (value instanceof RegExp) return "regexp";
  return typeof value;
}
function describe(value) {
  return JSON.stringify(value, (_, v) =>
    typeof v === "symbol" ? String(v) : typeof v === "bigint" ? v + "n" : v,
  );
}
module.exports = function validation(marker, guard) {
  const seen = new Set();
  function checkPropTypes(schema, props, place, owner, stack) {
    for (const key of Object.keys(schema)) {
      let problem;
      try {
        const rule = schema[key];
        problem =
          typeof rule === "function"
            ? rule(props, key, owner, place, null, marker)
            : new TypeError("Expected a validator for " + key);
      } catch (error) {
        problem = error;
      }
      if (problem == null) continue;
      const msg =
        problem instanceof Error
          ? problem.message
          : "The " + key + " validator must return null or an Error.";
      if (seen.has(msg)) continue;
      seen.add(msg);
      console.error(
        "Warning: Failed " + place + " type: " + msg + (stack?.() || ""),
      );
    }
  }
  function chain(inspect, expected) {
    function run(props, key, owner, place, path, secret) {
      guard(secret);
      const value = props[key];
      if (value == null) return null;
      return inspect(
        value,
        path || key,
        owner || "<<anonymous>>",
        place,
        props,
        key,
      );
    }
    run.isRequired = function (props, key, owner, place, path, secret) {
      guard(secret);
      const value = props[key],
        field = path || key,
        component = owner || "<<anonymous>>";
      if (value == null)
        return new Error(
          "The " +
            place +
            " " +
            quote(field) +
            " is marked as required in " +
            quote(component) +
            ", but its value is " +
            quote(value) +
            ".",
        );
      return inspect(value, field, component, place, props, key);
    };
    if (expected) primitives.set(run, expected);
    return run;
  }
  const primitives = new WeakMap();
  function invalid(field, component, place, reason, actual) {
    return new Error(
      "Invalid " +
        place +
        " " +
        quote(field) +
        (actual ? " of type " + quote(actual) : "") +
        " supplied to " +
        quote(component) +
        ", expected " +
        reason +
        ".",
    );
  }
  const api = {
    checkPropTypes,
    resetWarningCache: () => seen.clear(),
    any: chain(() => null),
  };
  const tests = {
    array: Array.isArray,
    object: (x) => typeof x === "object" && !Array.isArray(x),
    bigint: (x) => typeof x === "bigint",
    bool: (x) => typeof x === "boolean",
    func: (x) => typeof x === "function",
    number: (x) => typeof x === "number",
    string: (x) => typeof x === "string",
    symbol: (x) => typeof x === "symbol",
  };
  const fullNames = { func: "function", bool: "boolean" };
  for (const [key, test] of Object.entries(tests)) {
    const label = fullNames[key] || key;
    api[key] = chain(
      (x, f, c, p) =>
        test(x) ? null : invalid(f, c, p, quote(label), kind(x)),
      { label, test },
    );
  }
  api.element = chain((x, f, c, p) =>
    isElement(x) ? null : invalid(f, c, p, "a single ReactElement", kind(x)),
  );
  api.elementType = chain((x, f, c, p) =>
    isComponent(x)
      ? null
      : invalid(f, c, p, "a single ReactElement type", kind(x)),
  );
  api.node = chain((x, f, c, p) =>
    isChild(x) ? null : invalid(f, c, p, "a ReactNode"),
  );
  api.instanceOf = (ctor) =>
    chain((x, f, c, p) =>
      x instanceof ctor
        ? null
        : invalid(
            f,
            c,
            p,
            "instance of " + quote(ctor.name || "<<anonymous>>"),
            x.constructor?.name || "<<anonymous>>",
          ),
    );
  api.oneOf = (values) => {
    if (!Array.isArray(values)) return malformed("oneOf");
    return chain((x, f, c, p) => {
      for (const candidate of values) if (Object.is(x, candidate)) return null;
      return new Error(
        "Invalid " +
          p +
          " " +
          quote(f) +
          " of value " +
          quote(String(x)) +
          " supplied to " +
          quote(c) +
          ", expected one of " +
          describe(values) +
          ".",
      );
    });
  };
  function malformed(name) {
    console.error("Warning: " + name + " expects an array of alternatives.");
    return api.any;
  }
  api.oneOfType = (rules) => {
    if (!Array.isArray(rules) || rules.some((r) => typeof r !== "function"))
      return malformed("oneOfType");
    return chain((x, f, c, p, parent, key) => {
      // A rejected branch in a valid union needs no diagnostic or stack.
      // Still invoke custom checkers in order with the original property bag.
      for (const rule of rules) {
        const primitive = primitives.get(rule);
        if (
          primitive
            ? primitive.test(x)
            : rule(parent, key, c, p, f, marker) == null
        )
          return null;
      }
      const list = rules.map((r) => primitives.get(r)?.label).filter(Boolean);
      return invalid(
        f,
        c,
        p,
        "one of type" + (list.length ? " [" + list.join(", ") + "]" : ""),
      );
    });
  };
  function collection(array, rule) {
    return chain((x, f, c, p) => {
      if (array ? !Array.isArray(x) : !tests.object(x))
        return invalid(f, c, p, array ? "an array" : "an object", kind(x));
      const fields = array ? null : Object.keys(x);
      const length = array ? x.length : fields.length;
      for (let i = 0; i < length; i++) {
        const k = array ? i : fields[i];
        const problem = rule(
          x,
          k,
          c,
          p,
          array ? f + "[" + i + "]" : f + "." + k,
          marker,
        );
        if (problem != null) return problem;
      }
      return null;
    });
  }
  api.arrayOf = (rule) => collection(true, rule);
  api.objectOf = (rule) => collection(false, rule);
  function structure(schema, closed) {
    return chain((x, f, c, p) => {
      if (!tests.object(x)) return invalid(f, c, p, quote("object"), kind(x));
      for (const key of Object.keys(schema)) {
        const rule = schema[key];
        if (typeof rule !== "function")
          return new TypeError("Expected a validator for " + f + "." + key);
        const problem = rule(x, key, c, p, f + "." + key, marker);
        if (problem != null) return problem;
      }
      if (closed)
        for (const key of Object.keys(x))
          if (!Object.hasOwn(schema, key))
            return new Error(
              "Invalid " +
                p +
                " " +
                quote(f) +
                " key " +
                quote(key) +
                " supplied to " +
                quote(c) +
                ".",
            );
      return null;
    });
  }
  api.shape = (s) => structure(s, false);
  api.exact = (s) => structure(s, true);
  return api;
};
