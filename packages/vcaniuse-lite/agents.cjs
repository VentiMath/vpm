"use strict";
const [width, rows] = require("./global.json");
const agents = {};
for (const [
  id,
  browser,
  prefix,
  exceptions,
  offset,
  labels,
  shares,
  dates,
] of rows) {
  const versions = Array(width).fill(null),
    usage_global = {},
    release_date = {};
  for (let i = 0; i < labels.length; i++) {
    const v = labels[i];
    versions[offset + i] = v;
    usage_global[v] = shares[i];
    release_date[v] = dates[i];
  }
  const data = { usage_global, prefix, versions, browser, release_date };
  if (exceptions) data.prefix_exceptions = exceptions;
  agents[id] = data;
}
exports.agents = agents;
