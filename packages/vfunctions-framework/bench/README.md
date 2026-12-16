# vfunctions-framework measurements

Each cell shows @google-cloud/functions-framework 5.0.2 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| http-get | 118,685 → 184,088 · | 69,995 → 66,954 · |
| http-deep-path | 113,787 → 150,361 · | 81,936 → 64,655 ↓ |
| http-json | 117,590 → 155,726 · | 93,519 → 77,254 · |
| http-form | 136,595 → 123,483 · | 143,791 → 83,404 ↓ |
| http-json-charset | 126,714 → 141,538 · | 99,839 → 82,609 · |
| http-form-charset | 138,610 → 119,777 · | 120,758 → 89,201 · |
| http-async-json | 125,439 → 120,879 · | 112,014 → 84,095 ↓ |
| cloud-event | 125,761 → 109,154 · | Control failed |

Node results vary widely between process pairs, including the GET paths. The control variation prevents a reliable claim about speed. The stock 5.0.2 CloudEvent handler fails on Bun 1.4.4 in process.domain.bind, so the paired Bun run covers HTTP only. Both event conformance suites run on both runtimes.

[Workloads](requests.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
