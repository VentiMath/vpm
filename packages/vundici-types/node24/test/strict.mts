const form = new FormData();
// @ts-expect-error a file name requires a Blob
form.append("file", "text", "a.txt");
// @ts-expect-error the same overload rule applies to set
form.set("file", "text", "a.txt");
// @ts-expect-error protocol options are strings
new WebSocket("wss://example.invalid", [1]);
// @ts-expect-error a Response body is not an arbitrary object
new Response({ broken: true });
const data = await new Response().json();
// @ts-expect-error a server must validate unknown JSON before using its fields
data.field;
