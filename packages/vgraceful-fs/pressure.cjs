"use strict";

// One timer per filesystem. A failed request rejoins at the tail, and a
// successful close can wake the next reader without modifying node:fs.
function pressure(
  now = () => performance.now(),
  schedule = setTimeout,
  cancel = clearTimeout,
) {
  let head,
    tail,
    timer,
    immediate = false,
    delay = 1;
  function run() {
    timer = undefined;
    immediate = false;
    const task = head;
    head = task.next;
    task.next = undefined;
    if (!head) tail = undefined;
    else {
      timer = schedule(run, delay);
      delay = Math.min(32, delay * 2);
    }
    if (now() >= task.until) task.finish(task.error);
    else task.retry();
  }
  return {
    defer(task) {
      if (!task.until) task.until = now() + 60000;
      if (tail) tail.next = task;
      else head = task;
      tail = task;
      if (timer === undefined) {
        timer = schedule(run, delay);
        delay = Math.min(32, delay * 2);
      }
    },
    release() {
      delay = 1;
      if (head && !immediate) {
        immediate = true;
        cancel(timer);
        timer = schedule(run, 0);
      }
    },
  };
}
module.exports = pressure;
