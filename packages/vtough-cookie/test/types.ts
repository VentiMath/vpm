import lib = require("vtough-cookie");
const cookies = new lib.CookieJar(null, { looseMode: true });
const value: lib.Cookie | undefined = cookies.setCookieSync(
  "id=2",
  "https://example.org/",
);
const restored = lib.CookieJar.fromJSON(cookies.serializeSync());
restored.getCookieStringSync("https://example.org/", {
  // @ts-expect-error invalid context
  sameSiteContext: "other",
});
