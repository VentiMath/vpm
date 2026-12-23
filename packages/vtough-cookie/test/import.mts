import { Cookie, CookieJar, MemoryCookieStore } from "vtough-cookie";
const jar = new CookieJar(new MemoryCookieStore());
const cookie = Cookie.parse("test=1");
if (cookie)
  jar.setCookieSync(cookie, { href: "http://localhost/" }, { http: false });
const result: string = CookieJar.deserializeSync(
  jar.toJSON(),
).getCookieStringSync("http://localhost/");
