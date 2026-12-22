import M, { MIMEType } from "vwhatwg-mimetype";
const parsed: MIMEType = new M("text/plain");
parsed.parameters.set("charset", "utf-8");
const rows: [string, string][] = [...parsed.parameters];
const ok: boolean = parsed.isJavaScript({ prohibitParameters: true });
// @ts-expect-error string values only
parsed.parameters.set("a", 2);
