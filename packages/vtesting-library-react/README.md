# vtesting-library-react

React 19.3 component and hook testing for VentiMath. Targets React Testing
Library 16.3.3 and compares the site's 16.3.2 on the same React build.
Bring matching React and React DOM peers. The package uses
[vtesting-library-dom](../vtesting-library-dom) for queries and events.

```js
import { afterEach, expect, test } from "bun:test"
import { createElement, useState } from "react"
import { act, cleanup, render, renderHook } from "vtesting-library-react"

afterEach(cleanup)
test("round progress", () => {
  const hook = renderHook(() => useState(0))
  const [, setRound] = hook.result.current
  act(() => { setRound(3) })
  const view = render(createElement("p", null, String(hook.result.current[0])))
  expect(view.getByText("3")).toBeTruthy()
})
```

Initialize the DOM before loading the adapter. With Bun, dynamically import
the adapter from the test preload after installing jsdom. The default
entry registers cleanup with a global afterEach or teardown if present.
Use `vtesting-library-react/pure` for explicit lifecycle management.

Each container has one active React root. Re-rendering preserves component
state. Cleanup removes generated hosts, leaves caller-supplied containers
in place and releases React effects. Hooks expose only committed values.
The adapter handles strict mode, wrappers, hydration, fragments, event
dispatch and real-time async queries. Legacy roots, simulated clocks,
React 18, and parity with every diagnostic or synthetic event are outside
the verified scope.

[Caller checks](../../scripts/testing-library-conformance#react-component-tests) ·
[Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
