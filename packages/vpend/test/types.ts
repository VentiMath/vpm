import Pend = require("vpend");
const queue = new Pend();
queue.max = 1;
const done: Pend.Done = queue.hold();
queue.go((finish) => finish(null));
queue.wait((err) => err?.message);
done();
// @ts-expect-error invalid completion argument
done(3);
// @ts-expect-error the queue controls this count
queue.pending = 4;
