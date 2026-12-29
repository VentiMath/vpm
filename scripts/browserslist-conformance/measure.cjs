"use strict";
const assert = require("node:assert/strict");
const { current: graph, application } = require("./graph.cjs");
function searches(upstream, queries) {
  return [
    ["Resolve the production browser query", application[0]],
    ["Resolve the development browser query", application[1]],
    ...queries,
  ].map(([name, query]) => {
    const expected = graph()(query);
    return {
      name,
      make(library) {
        const run = library === upstream ? graph() : graph(upstream);
        return () => run(query);
      },
      validate(value) {
        assert.deepEqual(value, expected);
      },
    };
  });
}
module.exports = searches;
