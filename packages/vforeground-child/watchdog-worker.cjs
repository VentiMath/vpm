'use strict';
// IPC disconnect also detects abrupt parent death, without process-table polling.
const pid = Number(process.argv[2]);
if (!Number.isSafeInteger(pid) || pid <= 0 || pid === process.pid) process.exit(0);
process.title = 'vforeground-child watchdog for ' + pid;
let armed = true;
process.on('message', message => {
  if (message !== 'stop') return;
  armed = false;
  process.exit(0);
});
function orphaned() {
  if (!armed) return;
  armed = false;
  setTimeout(() => {
    try { process.kill(pid, 'SIGKILL'); } catch {}
  }, 500);
}
process.once('disconnect', orphaned);
if (process.connected) process.send({ready:true});
else orphaned();
