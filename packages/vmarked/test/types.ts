import api = require("vmarked");
const r = new api.marked.Renderer();
r.heading = (html, level) => String(level) + html;
const m = api.setOptions({
  renderer: r,
  gfm: true,
  highlight: (code, language) => language + code,
});
const tokens: api.marked.TokensList = new api.Lexer().lex("abc");
const html: string = m("# Setup");
void [html, tokens];
// @ts-expect-error sync only
api.marked("x", { async: true });
// @ts-expect-error no built-in sanitizer
api.marked("x", { sanitize: true });
