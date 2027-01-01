# React property checks

Run `npm ci --ignore-scripts` in this directory, then `node contract.cjs`
and `bun contract.cjs`. The comparison checks 948 validation decisions
against prop-types 15.8.1 across primitive, compound, optional and required
declarations. Examples include picker fields, chart series and component
types. Required-field messages are checked separately.

The two bigint node cases are excluded from the parity count. React 19.3.1
elements and bigint children are intentional extensions. The control rejects
the current element marker. The checks construct a real React element and
verify the difference in both the node and element validators.

The package tests cover development warning caching, custom validators,
recursive input, production behavior and entry points. The [benchmarks](../../packages/vprop-types/bench/results/)
time schema creation and explicit development checks. React 19 does not
automatically run these checks for function components.

The [chart install check](chart.cjs) runs in the [chart archive suite](../react-apexcharts-conformance/archives.cjs)
on Node and Bun. It resolves vprop-types from the actual installed wrapper.
Development accepts both numeric and percentage sizes, flags malformed width
and series once each, and retains the caller's validator identities.
Production must load no validators when importing the wrapper.
