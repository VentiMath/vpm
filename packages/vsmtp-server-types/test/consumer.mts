import { SMTPServer, type SMTPServerOptions } from "smtp-server";
import type { Buffer } from "node:buffer";

const clients = new Set<string>();
const options: SMTPServerOptions = {
  authOptional: true,
  size: 256,
  maxClients: 3,
  socketTimeout: 1500,
  onConnect(session, done) {
    const address: string = session.remoteAddress;
    clients.add(session.id);
    done(address ? null : new Error("Missing peer"));
  },
  onClose(session) {
    clients.delete(session.id);
  },
  onMailFrom(sender, session, done) {
    const bounce: boolean = sender.address === "";
    done();
  },
  onRcptTo(recipient, session, done) {
    const hasRecipient = session.envelope.rcptTo.some((r) => r.address === recipient.address);
    done(hasRecipient ? new Error("Duplicate recipient") : null);
  },
  onData(stream, session, done) {
    let read = 0;
    stream.on("data", (chunk: Buffer) => {
      read += chunk.length;
    });
    stream.on("error", (error) => done(error));
    stream.on("end", () => {
      const sender = session.envelope.mailFrom;
      const origin: string = sender ? sender.address : "";
      const targets: string[] = session.envelope.rcptTo.map((r) => r.address);
      if (stream.sizeExceeded)
        return done(Object.assign(new Error("Too large"), { responseCode: 552 }));
      done();
    });
    if (false) {
      // @ts-expect-error numeric replies alone are not errors
      done(552);
      // @ts-expect-error each recipient has an address
      session.envelope.rcptTo.push("outside@example.invalid");
      // @ts-expect-error DATA has no file path
      stream.path.toLowerCase();
    }
  },
};

const server = new SMTPServer(options);
server.server.on("connection", (socket) => socket.setTimeout(1200));
server.on("error", (error) => void error.message);
if (false) {
  server.listen(0, () => server.close());
  // @ts-expect-error limits are byte counts
  new SMTPServer({ size: "5mb" });
  // @ts-expect-error the handler must be callable
  new SMTPServer({ onData: true });
}
