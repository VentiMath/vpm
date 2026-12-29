# vwrite-file-atomic

Replace source files from a CommonJS codemod worker. This package targets the callback used by jscodeshift 17.3.0 and the promise and synchronous entry points of write-file-atomic 5.0.1.

~~~js
import write from "vwrite-file-atomic";

await write("example.ts", "export const result = 42;\n");
~~~

Call `write(path, data, [options], [callback])` or `write.sync(path, data, [options])`. Without a callback the asynchronous form rejects on failure. When a callback is supplied it receives the error or undefined and its return value determines the promise result.

- Each asynchronous write queues behind earlier writes to the same absolute pathname. A failure releases the next writer. Synchronous calls, different aliases and separate processes do not share that queue.
- Text uses UTF-8 unless an encoding string or `encoding` option is supplied. Byte views are copied when submitted, including their offset and length.
- A short UUID filename is opened exclusively alongside the destination. A collision retries with a new name. This removes the need for imurmurhash and accommodates targets at the filesystem's basename limit.
- Existing regular files retain their ordinary permission bits and, on POSIX, ownership by default. Set `mode` or `chown: {uid, gid}` to override them, or set either to false to use the system defaults. Existing symbolic links are followed. A dangling link fails without replacing it.
- The synchronous `tmpfileCreated(path)` notification runs after creation. If it replaces the staging file at that path, the write fails and leaves the replacement alone. The file is written, flushed unless `fsync: false`, closed and renamed. Failed writes attempt to remove the staging file. [vsignal-exit](../vsignal-exit) handles normal exits and catchable termination during staging.

Use a trusted directory on a filesystem with atomic same-directory rename. Readers see the old or new contents. The file flush does not sync the parent directory. A crash or forced kill can leave a staging file. This package does not preserve extended attributes or provide cross-process locking.

[Worker checks](../../scripts/pirates-conformance#write-file-atomic) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
