# Earlier measurements

The following October 26 record describes the former derived runtime and a shared-process harness. It is historical evidence, not the performance of the independent rewrite.

```sh
node packages/vsend/bench/compare.cjs /path/to/node_modules/send
bun packages/vsend/bench/compare.cjs /path/to/node_modules/send
```

Pass the installed `send` 1.2.1 directory to compare its complete dependency
stack. Omitting it uses the shared-primitives fixture instead.

One local run on October 26, 2026, against installed `send` 1.2.1 and its upstream
dependencies. Cells are **send / vsend**, in median microseconds per completed
request. Seven alternating samples of 200 sequential requests follow 50 warmup
requests per implementation. Outputs are compared before timing and consumed
during timing. Both implementations use keep-alive, warm filesystem caches,
and localhost HTTP with no TLS.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| 4 KiB file GET | 222.1 / 244.0 | 205.2 / 214.3 |
| HEAD | 108.9 / 122.2 | 103.5 / 114.0 |
| Single 1 KiB range | 208.6 / 211.8 | 206.9 / 199.9 |
| 304 | 108.4 / 129.6 | 105.3 / 115.1 |

Ordinary GETs were **4–10% slower**, HEAD was **10–12% slower**, and 304 responses
were **9–20% slower**. The range case was close: 2% slower on Node and 3% faster
on Bun. These measurements include filesystem and HTTP work and show no broad
speedup. They do not measure concurrent production throughput, tail latency,
memory, HTTP/2 performance, or cold-cache behavior.

