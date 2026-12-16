# vmobile-detect

A dependency-free implementation of the `mobile-detect` 1.4.5 decision used by
FuseScrollbars. It reads a user-agent string and returns a mobile category or
`null`. The caller combines the result with its own touch and native-shell checks.

```js
import MobileDetect from 'vmobile-detect';

const browser = typeof window !== 'undefined';
const useNativeScrolling = browser && (
  'ontouchstart' in window ||
  window.navigator.maxTouchPoints > 0 ||
  Boolean(new MobileDetect(window.navigator.userAgent).mobile())
);
```

The constructor does not access browser globals. Only the truth value of
`mobile()` is covered. Model names, the upstream rules database, version
parsing and other methods are outside this package’s scope. A user agent
can be misleading or spoofed. This hint is suitable for UI defaults.

## Evidence

The [scroll comparison](../../scripts/perfect-scrollbar-conformance/mobile-check.cjs)
uses 1,590 distinct user agents and all eight combinations of touch events,
touch points and a native shell. Of 12,720 decisions, 12,717 match the original.
A Java client, a NetCast TV and a Windows toolbar keep desktop scrolling when
all capabilities are absent. These synthetic profiles do not measure real use.

The [pinned corpus](PROVENANCE.json) and its MIT notice live under `test/`.
No upstream detection code or user-agent data ships in the package.
[Measurements](bench/README.md) cover construction and a single query.
