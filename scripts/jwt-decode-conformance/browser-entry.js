import * as library from "jwt-decode";
const decode = APP_IMPORT ? library.default : library.jwtDecode;
window.formVariant = VPM_VARIANT;
window.runForms = () => {
  const output = [],
    encode = (value) => {
      const bytes = new TextEncoder().encode(JSON.stringify(value));
      return btoa(String.fromCharCode(...bytes))
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
    };
  const header = encode({ alg: "HS256", typ: "JWT" });
  for (const name of ["Ada", "Émilie", "李明", "ليلى", "🧮", "%E0%A4%A"]) {
    const payload = { id: "mock-user", name },
      token = header + "." + encode(payload) + ".signature";
    output.push(decode(token), decode(token, { header: true }));
    const { id } = decode(token);
    if (id !== "mock-user") throw Error("App caller lost id");
  }
  // Exercise the app's default import with the actual mock claim shape.
  const users = new Map([
    ["local-証明-π-🧮", 1],
    ["e6a1df26-18aa-40a1-bbbe-a6aa95e7b976", 2],
  ]);
  for (const userId of [...users.keys(), "removed"]) {
    const claims = {
      iat: 1794500000,
      iss: "Fuse",
      exp: 1795104800,
      id: userId,
    };
    const { id } = decode(header + "." + encode(claims) + ".fixture");
    if (id !== userId) throw Error("Changed mock lookup key");
    output.push(users.get(id) ?? null);
  }
  for (const token of [null, "missing", "x.!", "x.eA"]) {
    try {
      decode(token);
      throw Error("Invalid token accepted");
    } catch (e) {
      if (e.name !== "InvalidTokenError") throw e;
      output.push(e.name);
    }
  }
  return output;
};
