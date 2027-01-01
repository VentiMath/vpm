"use strict";
const equal = require("vreact-fast-compare");
// ApexCharts owns its copy. Keep React's props separate, even when a chart
// annotates individual data points or adjusts a nested axis configuration.
function copy(value) {
  if (value == null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    // Family charts store dense [timestamp, score] pairs. Allocate one
    // detached pair directly and retain map's hole handling elsewhere.
    if (value.length === 2 && 0 in value && 1 in value) {
      const x = value[0],
        y = value[1];
      if (typeof x === "number" && typeof y === "number") return [x, y];
      return [copy(x), copy(y)];
    }
    // Use plain arrays for chart-owned storage, even for series whose
    // source is an Array subclass or has an unrelated "map" property.
    const result = new Array(value.length);
    for (let i = 0; i < result.length; i++) {
      if (i in value) result[i] = copy(value[i]);
    }
    return result;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null)
    return value instanceof Date ? new Date(value.getTime()) : value;
  const result = { ...value };
  // Most chart points have only scalar x/y fields. A spread already
  // detached those, so only revisit fields containing nested objects.
  for (const key in result) {
    if (typeof result[key] === "object" && Object.hasOwn(result, key))
      result[key] = copy(result[key]);
  }
  return result;
}
function config(
  { type, height, width, series, options },
  includeSeries = true,
) {
  const { chart, series: ignored, ...other } = options;
  const value = {
    ...copy(other),
    chart: { ...copy(chart), type, height, width },
  };
  if (includeSeries) value.series = copy(series);
  return value;
}
function change(before, after) {
  if (
    before.type !== after.type ||
    before.options.chart?.id !== after.options.chart?.id
  )
    return "replace";
  if (
    before.width !== after.width ||
    before.height !== after.height ||
    !equal(before.options, after.options)
  )
    return "options";
  if (!equal(before.series, after.series)) return "series";
  return "none";
}
module.exports = { copy, config, change };
