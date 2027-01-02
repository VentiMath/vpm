declare module "smtp-server" {
  import type { Server } from "node:net";
  import type { Readable } from "node:stream";

  export interface SMTPAddress {
    address: string;
  }

  export interface SMTPServerSession {
    id: string;
    remoteAddress: string;
    envelope: {
      mailFrom: SMTPAddress | false;
      rcptTo: SMTPAddress[];
    };
  }

  // A size violation is reported on the stream once DATA has drained.
  export interface SMTPServerDataStream extends Readable {
    sizeExceeded?: boolean;
  }

  export type Reply = (problem?: (Error & { responseCode?: number }) | null) => void;

  export interface SMTPServerOptions {
    authOptional?: boolean;
    disabledCommands?: string[];
    size?: number;
    maxClients?: number;
    socketTimeout?: number;
    onConnect?(session: SMTPServerSession, reply: Reply): void;
    onClose?(session: SMTPServerSession, detail?: unknown): void;
    onMailFrom?(sender: SMTPAddress, session: SMTPServerSession, reply: Reply): void;
    onRcptTo?(recipient: SMTPAddress, session: SMTPServerSession, reply: Reply): void;
    onData?(stream: SMTPServerDataStream, session: SMTPServerSession, reply: Reply): void;
  }

  export class SMTPServer {
    constructor(options: SMTPServerOptions);
    readonly server: Server;
    on(event: "error", listener: (error: Error) => void): this;
    listen(port: number, ready?: () => void): void;
    close(done?: () => void): void;
  }
}
