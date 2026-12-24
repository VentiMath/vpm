# Venti Package Manager

Venti Package Manager (VPM) is rebuilding the JavaScript package ecosystem with
clearer code, deliberate dependencies, stronger correctness, and measured
performance—from small utilities to the libraries behind full applications.

Packages retain recognizable names and APIs where they serve users well.
Implementations and interfaces can change when a better design warrants it.
Work follows the dependencies used by real backend and frontend applications,
with current upstream releases guiding compatibility.

## Two results from VentiMath

**Typesetting advanced mathematics.** [VentiLaTeX 0.3.10](packages/vlx/)
rendered **1,982 of 1,983 selected formula occurrences** from *An Infinitely
Large Napkin* directly, including Dirac notation and circuit diagrams.
The remaining display rendered when the reader supplied two theorem labels
specific to that edition. The [audit](scripts/vlx-conformance/README.md#napkin-notation-0310)
counts occurrences in the sample, including repeated formulas.

**Running React tests with coverage.** VentiMath measured **46.2 seconds
saved (6.73%)** in one paired run on the same Ubuntu runner with Bun 1.5.0.
[vtesting-library-react 16.3.3](packages/vtesting-library-react/) and its VPM
DOM and accessibility packages ran first in 640.4 seconds. React Testing
Library 16.3.2 took 686.6 seconds. Both ran the same source, tests and
single-worker coverage command. All 534 files passed both times, hitting
the same 139,222 of 187,186 instrumented lines. These times cover the test
command only. The [reproducible component benchmarks](packages/vtesting-library-react/bench/results/)
measure individual operations separately.

## Package standards

Every replacement should explain its purpose, justify its dependencies, and
make its improvements verifiable.

- Tests cover normal use, edge cases, and the callers that depend on it.
- Benchmarks report gains and regressions against a named upstream version.
- Documentation states fixes, intentional differences, and compatibility limits.
- Types, source provenance, and licenses ship with the package.

The collection uses standard JavaScript package metadata and module exports.
The broader goal is an ecosystem that earns native support from package tooling,
including `bun install`, through demonstrated quality and practical adoption.

[Install packages](docs/INSTALLATION.md) ·
[Browse packages](packages/) ·
[Improvements and evidence](IMPROVEMENTS.md) ·
[Development guide](docs/DEVELOPMENT.md)

Repository-owned code is MIT unless a package states otherwise. Derived packages
retain their upstream licenses and attribution.
