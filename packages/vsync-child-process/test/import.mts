import api, {
  SyncChildProcess,
  type Options,
  type ExitEvent,
} from "vsync-child-process";
const options: Options = { cwd: ".", timeout: 500 };
const worker: SyncChildProcess = new api.SyncChildProcess("sass", options);
worker.kill("SIGTERM");
const result = worker.next();
if (result.done) {
  const exit: ExitEvent | undefined = result.value;
}
