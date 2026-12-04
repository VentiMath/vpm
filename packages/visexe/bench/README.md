# Executable check measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source control pairs; raw samples and source hashes retained.
Numbers are nanoseconds per lookup on warm filesystem metadata.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| bun | public executable | 3998 | 2969 | lower time in every pair, beyond control spread |
| bun | owner executable | 3981 | 3081 | lower time in every pair, beyond control spread |
| bun | supplementary group | 3083 | 2930 | unestablished at this precision |
| bun | missing ignored | 2560 | 2552 | unestablished at this precision |
| bun | async executable | 14818 | 12868 | unestablished at this precision |
| node24 | public executable | 4545 | 3032 | lower time in every pair, beyond control spread |
| node24 | owner executable | 4325 | 3218 | lower time in every pair, beyond control spread |
| node24 | supplementary group | 3181 | 3063 | lower time in every pair, beyond control spread |
| node24 | missing ignored | 6593 | 6809 | unestablished at this precision |
| node24 | async executable | 14069 | 11217 | unestablished at this precision |

Public/owner synchronous checks improve beyond the control spread on both
runtimes. Missing-file and async results do not establish a difference; async
samples are noisy. No whole-build or native-Windows speedup is claimed.
