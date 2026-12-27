import through, { transform, objectTransform, transformer } from "vthrough2";
transform().pipe(through()).end("line");
objectTransform(async (value) => value).write({ event: "started" });
transformer((chunk, encoding, done) => done(null, chunk))().resume();
