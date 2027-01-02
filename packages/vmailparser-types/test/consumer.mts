import { Buffer } from "node:buffer";
import { simpleParser, type ParsedMail } from "mailparser";

export async function summary(bytes: Buffer) {
  const mail: ParsedMail = await simpleParser(bytes, { keepCidLinks: true, skipTextToHtml: true });
  const reply = (mail.replyTo?.value ?? []).flatMap((entry) => entry.group ?? [entry]);
  const targets = Array.isArray(mail.to) ? mail.to : mail.to ? [mail.to] : [];
  const references: string[] =
    typeof mail.references === "string" ? [mail.references] : (mail.references ?? []);
  const body: string | undefined = typeof mail.html === "string" ? mail.html : mail.text;
  const header: unknown = mail.headers.get("subject");
  return {
    subject: mail.subject,
    sender: mail.from?.value[0]?.name,
    reply: reply.map((a) => a.address?.trim()),
    body,
    references,
    header,
    recipients: targets.flatMap((t) => t.value.map((m) => m.address)),
    files: mail.attachments.map((a) => [
      a.filename,
      a.contentType,
      a.cid,
      a.size,
      a.content.toString("base64"),
    ]),
  };
}
if (false) {
  // @ts-expect-error a plain object has no raw message bytes
  await simpleParser({ message: "broken" });
  // @ts-expect-error parser switches take booleans
  await simpleParser("test", { keepCidLinks: "yes" });
  const mail = await simpleParser("Subject: empty\r\n\r\n");
  // @ts-expect-error HTML can be missing
  mail.html.trim();
  // @ts-expect-error binary content is not text
  const text: string = mail.attachments[0].content;
}
