import xml = require("vsaxes");
new xml.SaxesParser({ xmlns: true }).on("opentag", (t) =>
  t.attributes.a.uri.toUpperCase(),
);
