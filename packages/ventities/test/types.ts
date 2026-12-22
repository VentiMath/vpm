import d = require("ventities/decode");
new d.EntityDecoder(d.htmlDecodeTree, (cp, n) => cp + n).startEntity(
  d.DecodingMode.Attribute,
);
