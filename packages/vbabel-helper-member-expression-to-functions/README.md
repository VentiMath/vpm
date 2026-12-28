# vbabel-helper-member-expression-to-functions

Turn property operations into calls supplied by Babel 7 class visitors. The default export accepts a root path, a visitor and a handler object. The visitor passes each selected member path to `this.handle`. A traversal owns its capture table, so nested class visitors can share a capture without leaking it across compilations.

The helper dispatches reads, calls, tags, assignments, updates and destructuring writes. Compound assignments capture the receiver at the correct evaluation point. Updates use JavaScript increment and decrement to preserve numeric conversion and bigint behavior. An optional link can skip an entire call, including its arguments.

Two differences from the 7.29.7 comparison are covered by executable regressions. Optional method chains can lead to a private field even on a constant receiver. Loose private template tags evaluate the receiver once.

The package uses [VPM transparent expression wrappers](../vbabel-helper-skip-transparent-expression-wrappers) and the host's path and scope APIs. Supply the handlers needed by the selected operations. Checks target the class properties and private methods visitors. Proposal-only optional assignment, custom decorator transforms and arbitrary visitor combinations are outside the tested scope.

[Caller checks](../../scripts/babel-members-conformance#members) · [Benchmarks](bench/results)
