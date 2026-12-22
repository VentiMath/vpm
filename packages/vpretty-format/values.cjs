"use strict";
const typeOf = Object.prototype.toString;
const nameOf = (item) => item.constructor?.name || "Object";
function quote(text, opts) {
  return (
    '"' + (opts.escapeString ? text.replace(/["\\]/g, "\\$&") : text) + '"'
  );
}

// A plugin can delegate arbitrary children back to the printer. Keep the
// configuration and ancestry supplied by that call, including its indentation.
function dispatch(value, config, pad, depth, refs) {
  for (const plugin of config.plugins) {
    let text;
    try {
      if (!plugin.test(value)) continue;
      if (plugin.serialize) {
        text = plugin.serialize(value, config, pad, depth, refs, render);
      } else {
        const nested = (child) => render(child, config, pad, depth, refs);
        const indent = (s) =>
          config.indent + s.replace(/\n/g, "\n" + config.indent);
        text = plugin.print(
          value,
          nested,
          indent,
          {
            min: config.min,
            spacing: config.spacingInner,
            edgeSpacing: config.spacingOuter,
          },
          config.colors,
        );
      }
    } catch (error) {
      if (error?.name === "PrettyFormatPluginError") throw error;
      const failure = new Error(error?.message ?? String(error), {
        cause: error,
      });
      failure.name = "PrettyFormatPluginError";
      throw failure;
    }
    if (typeof text !== "string")
      throw new TypeError(
        'pretty-format: Plugin must return type "string" but instead returned "' +
          typeof text +
          '".',
      );
    return text;
  }
}
function render(value, c, pad, depth, refs, converted = false) {
  if (c.plugins.length) {
    const printed = dispatch(value, c, pad, depth, refs);
    if (printed !== undefined) return printed;
  }
  if (value === null) return "null";
  switch (typeof value) {
    case "string":
      return quote(value, c);
    case "number":
      return Object.is(value, -0) ? "-0" : String(value);
    case "bigint":
      return value + "n";
    case "function":
      return c.printFunctionName
        ? "[Function " + (value.name || "anonymous") + "]"
        : "[Function]";
    case "object":
      break;
    default:
      return String(value);
  }
  const kind = typeOf.call(value);
  if (kind === "[object Date]")
    return Number.isNaN(value.getTime()) ? "Date { NaN }" : value.toISOString();
  if (kind === "[object Error]") return "[" + String(value) + "]";
  if (kind === "[object RegExp]")
    return c.escapeRegex
      ? String(value).replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&")
      : String(value);
  if (refs.includes(value)) return "[Circular]";
  const name = nameOf(value);
  if (depth >= c.maxDepth) return "[" + name + "]";
  const path = [...refs, value];
  if (!converted && c.callToJSON && typeof value.toJSON === "function")
    return render(value.toJSON(), c, pad, depth + 1, path, true);
  const next = pad + c.indent;
  const print = (x) => render(x, c, next, depth + 1, path);
  const rows = [];
  let truncated = false;
  let list = false,
    label = name;
  if (kind === "[object Set]" || kind === "[object Map]") {
    for (const item of value) {
      if (rows.length >= c.maxWidth) {
        truncated = true;
        rows.push("…");
        break;
      }
      rows.push(
        kind === "[object Set]"
          ? print(item)
          : print(item[0]) + " => " + print(item[1]),
      );
    }
  } else if (
    Array.isArray(value) ||
    (ArrayBuffer.isView(value) && typeof value.length === "number")
  ) {
    list = true;
    if (c.min || (!c.printBasicPrototype && name === "Array")) label = "";
    for (let i = 0; i < value.length; i++) {
      if (i >= c.maxWidth) {
        truncated = true;
        rows.push("…");
        break;
      }
      rows.push(i in value ? print(value[i]) : "");
    }
  } else {
    if (c.min || (!c.printBasicPrototype && name === "Object")) label = "";
    const keys = Object.keys(value);
    if (c.compareKeys !== null) keys.sort(c.compareKeys);
    for (const symbol of Object.getOwnPropertySymbols(value))
      if (Object.prototype.propertyIsEnumerable.call(value, symbol))
        keys.push(symbol);
    for (const key of keys) rows.push(print(key) + ": " + print(value[key]));
  }
  return block(label, list, rows, c, pad, truncated);
}
function block(label, list, rows, c, pad, truncated) {
  const open = (label ? label + " " : "") + (list ? "[" : "{"),
    close = list ? "]" : "}";
  if (!rows.length || c.min) return open + rows.join(", ") + close;
  const line = "\n" + pad + c.indent;
  return (
    open +
    line +
    rows.join("," + line) +
    (truncated ? "" : ",") +
    "\n" +
    pad +
    close
  );
}
module.exports = { render, block };
