import serialize from "vw3c-xmlserializer";
const value: string = serialize({ nodeType: 11 }, { requireWellFormed: true });
// @ts-expect-error requires a node
serialize("<svg/>");
