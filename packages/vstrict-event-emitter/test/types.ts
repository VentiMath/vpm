import api = require("vstrict-event-emitter");
const events = new api.Emitter<{ start: [string, number] }>();
events.on("start", (id, n) => id + n.toFixed());
events.emit("start", "abc", 42);
// @ts-expect-error missing status
events.emit("start", "abc");
