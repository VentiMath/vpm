# Command-line measurements

The harness measures complete invocations, including runtime startup, module
loading, filesystem work, stdout capture and (for command mode) the child and
watchdog lifecycle. Control: glob-bin 1.1.0's shipped binary, with its bundled
glob 13.0.1. VPM uses vglob 14.0.6 and the independently built dependency closure.

Four balanced process pairs and two identical-source controls run independently
on Node 24 and Bun. Each measured invocation is a fresh subprocess. Output is validated outside
timed blocks; both implementations include the same process-status checks during
each invocation. Samples are retained
without trimming. A consistent difference must exceed the controls' spread to
be described as established. This is a CLI benchmark, not a whole-build claim.

Help text is deliberately shorter in VPM; its invocation timing does not establish
an equivalent-layout rendering speedup. Matching cases return the same paths.

Results are recorded in `results/node24.json` and `results/bun.json`.

| Runtime / complete invocation | Upstream ms | VPM ms | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: help invocation | 52.79 | 50.70 | -4.7% | No established difference |
| Node 24: 128-file walk | 46.88 | 45.01 | -4.0% | No established difference |
| Node 24: literal invocation | 45.74 | 36.51 | -19.4% | Lower in every pair, beyond controls |
| Node 24: command and child | 80.84 | 82.81 | +1.8% | No established difference |
| Bun 1.4.4: help invocation | 34.31 | 22.40 | -35.1% | Lower in every pair, beyond controls |
| Bun 1.4.4: 128-file walk | 33.35 | 27.11 | -16.1% | Lower in every pair, beyond controls |
| Bun 1.4.4: literal invocation | 28.38 | 18.64 | -34.1% | Lower in every pair, beyond controls |
| Bun 1.4.4: command and child | 41.23 | 41.30 | -1.2% | No established difference |

Literal calls avoid loading the glob engine when no expansion is needed. The
128-file walk improves on Bun; Node walk and child-command differences on both
runtimes remain within the control spread. No whole-build speedup is claimed.
