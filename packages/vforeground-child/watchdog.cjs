'use strict';
const {spawn} = require('node:child_process');
const path = require('node:path');
function watchdog(child) {
  const dog = spawn(process.execPath, [path.join(__dirname, 'watchdog-worker.cjs'), String(child.pid)], {
    stdio:['ignore', 'ignore', 'pipe', 'ipc'], windowsHide:true,
  });
  dog.stderr?.pipe(process.stderr, {end:false});
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    child.removeListener('exit', stop);
    child.removeListener('close', stop);
    try { dog.kill('SIGKILL'); } catch {}
  };
  child.once('exit', stop);
  child.once('close', stop);
  dog.once('close', () => {
    stopped = true;
    child.removeListener('exit', stop);
    child.removeListener('close', stop);
  });
  return dog;
}
module.exports = {watchdog};
