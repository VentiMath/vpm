# Integrated CLI layout measurements

Balanced isolated-process comparisons on Node 24 and Bun 1.4.4: four pairs, two
identical-source controls, validation and warmup outside sampling. Raw samples,
source hashes, order effects and noise are retained in `results/`. Each worker
times one implementation. Times are ns per function call; these are not
application-wide speed claims.

| Runtime / case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: single paragraph | 22177 | 5019 | -77.6% | Lower beyond controls |
| Node 24: DSL table | 30239 | 9671 | -67.9% | Lower beyond controls |
| Node 24: options table | 284961 | 70540 | -75.1% | Lower beyond controls |
| Node 24: colored options | 313862 | 100250 | -68.1% | Lower beyond controls |
| Bun 1.4.4: single paragraph | 19142 | 5786 | -69.9% | Lower beyond controls |
| Bun 1.4.4: DSL table | 28803 | 12510 | -56.6% | Lower beyond controls |
| Bun 1.4.4: options table | 261471 | 94845 | -63.9% | Lower beyond controls |
| Bun 1.4.4: colored options | 276658 | 132571 | -53.4% | Lower beyond controls |

The control is @isaacs/cliui 9.0.0. These complete paragraph/help/table renders
produce equal output and exercise the integrated VPM width and stripping graph.
All four cases improve on both runtimes. They do not quantify application build
time; correctness cases with different upstream output are checked separately.
