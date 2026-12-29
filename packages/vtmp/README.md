# vtmp

Temporary files for jscodeshift 17.3.0. The reference is tmp 0.2.7. This package has no runtime dependencies.

~~~js
import { file, setGracefulCleanup } from "vtmp";
import { writeFileSync } from "node:fs";

setGracefulCleanup();
file({ prefix: "jscodeshift", postfix: ".cjs" }, (error, name, fd, remove) => {
  if (error) throw error;
  try {
    writeFileSync(fd, "module.exports = file => file.source;");
  } finally {
    remove(error => { if (error) console.error(error); });
  }
});
~~~

Call `setGracefulCleanup()` before creating files to register best-effort cleanup on process exit. Use `keep` to opt out for an individual file. Calling its cleanup function explicitly still removes it. The synchronous `fileSync` entry returns `name`, `fd` and `removeCallback`.

Files open exclusively with read/write access and mode 0600 by default. Use `tmpdir` to choose a trusted parent directory. A prefix, postfix or fixed name must be a single filename component. For generated names, `tries` limits collision retries. A fixed name never overwrites an existing entry.

The runner closes its own descriptor after writing. Cleanup compares the original device and inode before closing a descriptor or unlinking a file. In tests, tmp 0.2.7 closed a reassigned descriptor and removed a replacement at the original path. VPM preserved both. These checks assume a trusted temporary directory and do not lock out concurrent changes.

`detachDescriptor` leaves closing to the caller. `discardDescriptor` closes before returning, with an undefined descriptor. They are mutually exclusive. Directory creation, templates and name-only generation are outside the runner's needs.

[Runner checks](../../scripts/pirates-conformance#tmp) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
