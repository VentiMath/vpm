"use strict";

// Traverse right to left for precedence, but keep each rule's own slot order.
// A null value wins its slot without emitting a class or inline declaration.
function createMerge({ disableMix = false, transform } = {}) {
  return function merge(...rules) {
    let classes = "",
      sources = "",
      style = null,
      earlier,
      parents,
      depth = 0,
      deep;
    // Most components resolve a handful of slots. Switch to a set for large lists.
    const slots = [];
    let seen;
    let i = rules.length;
    while (true) {
      if (!i) {
        if (!parents) break;
        deep?.delete(rules);
        depth--;
        ({ rules, i, parents } = parents);
        continue;
      }
      let rule = rules[--i];
      if (rule == null || rule === false) continue;
      if (Array.isArray(rule)) {
        // Nested component layouts usually need just a few frames.
        // Promote the active path once for deeply nested style lists.
        if (!deep && depth === 8) {
          deep = new Set([rules]);
          for (let p = parents; p; p = p.parents) deep.add(p.rules);
        }
        if (deep) {
          if (deep.has(rule)) throw new TypeError("Circular style list");
          deep.add(rule);
        } else if (parents) {
          if (rule === rules) throw new TypeError("Circular style list");
          for (let p = parents; p; p = p.parents) {
            if (rule === p.rules) throw new TypeError("Circular style list");
          }
        }
        depth++;
        parents = { rules, i, parents };
        rules = rule;
        i = rules.length;
        continue;
      }
      if (transform) rule = transform(rule);
      if (rule == null) continue;
      const more = i !== 0 || parents !== undefined;
      const compiled = Object.hasOwn(rule, "$$css");
      if (!compiled && disableMix) {
        if (!style) style = { ...rule };
        else (earlier ??= []).push({ ...rule });
        continue;
      }
      if (compiled) {
        const label = rule.$$css;
        if (typeof label === "string" && label)
          sources = label + (sources ? "; " + sources : "");
      }
      let group = "",
        fields;
      for (const key of Object.keys(rule)) {
        if (key === "$$css" || (seen ? seen.has(key) : slots.includes(key)))
          continue;
        const value = rule[key];
        if (value === undefined) continue;
        if (value !== null) {
          if (compiled) {
            if (typeof value !== "string") continue;
            group = group ? group + " " + value : value;
          } else {
            fields ??= {};
            put(fields, key, value);
          }
        }
        if (more) {
          if (seen) seen.add(key);
          else if (slots.push(key) === 12) seen = new Set(slots);
        }
      }
      if (group) classes = classes ? group + " " + classes : group;
      if (fields) {
        if (!style) style = fields;
        else (earlier ??= []).push(fields);
      }
    }
    // Replay the surviving inline groups once in source order.
    if (earlier) {
      const result = earlier.pop();
      while (earlier.length) copy(result, earlier.pop());
      copy(result, style);
      style = result;
    }
    return [classes, style, sources];
  };
}
function put(target, key, value) {
  if (key === "__proto__")
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  else target[key] = value;
}
function copy(target, source) {
  for (const key of Object.keys(source)) put(target, key, source[key]);
}
exports.styleq = Object.assign(createMerge(), { factory: createMerge });
