import Pend from "vpend";
const q = new Pend();
const work: Pend.Task = (done) => done(new Error("failed"));
q.go(work);
q.wait((error) => error?.message);
