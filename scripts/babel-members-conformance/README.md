# Babel property operations

Install the pinned Babel 7.29.7 helpers and class plugins with `npm --prefix scripts/babel-members-conformance ci --ignore-scripts`. The fixture uses Babel core 7.29.0. Only the helpers under test are substituted in the class-features package. The comparison dependencies stay in this fixture.

## Members

Run `node scripts/babel-members-conformance/members.cjs` and repeat with Bun. The fixtures evaluate original JavaScript, then compile and execute it through Babel's class properties and private methods plugins in default and loose modes. They compare returned values and logs for 182 cases. Additional checks use native behavior as the reference for two differences with the pinned control.

- In `item?.pick?.().#x` with a local constant, the control throws building an assignment with a missing left side. VPM tests each link in order. A present method receives the original object.
- In loose mode, a private tagged template with a side-effectful receiver can run that receiver twice in the control. VPM captures it once before the tag is invoked.

A separate local check used 54 VentiMath class-bearing files in both modes after TypeScript stripping. All 108 compiled results matched the original plugins in code and mapping strings. The member traversal ran ten times without invoking the operation handlers. The executable public cases above exercise those paths. The [benchmarks](../../packages/vbabel-helper-member-expression-to-functions/bench/results) include parsing, transformation and generation with source maps.
