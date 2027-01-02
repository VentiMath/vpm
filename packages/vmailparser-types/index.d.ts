// Only the asynchronous buffered parser is used in the mail service.
declare module "mailparser" {
  import type { Buffer } from "node:buffer";

  export interface Mailbox {
    name: string;
    address?: string;
    group?: Mailbox[];
  }

  export interface AddressList {
    value: Mailbox[];
  }

  export interface Attachment {
    content: Buffer;
    contentType: string;
    size: number;
    filename?: string;
    cid?: string;
  }

  export interface ParsedMail {
    headers: Map<string, unknown>;
    from?: AddressList;
    replyTo?: AddressList;
    to?: AddressList | AddressList[];
    subject?: string;
    text?: string;
    html?: string | false;
    messageId?: string;
    inReplyTo?: string;
    references?: string | string[];
    attachments: Attachment[];
  }

  export interface ParseOptions {
    keepCidLinks?: boolean;
    skipTextToHtml?: boolean;
  }

  export function simpleParser(source: Buffer | string, options?: ParseOptions): Promise<ParsedMail>;
}
