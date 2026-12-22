import MIME = require("vwhatwg-mimetype");
const parsed: MIME | null = MIME.MIMEType.parse("image/png");
const x: string | undefined = parsed?.parameters.get("charset");
// @ts-expect-error the essence is derived
new MIME("image/png").essence = "text/plain";
