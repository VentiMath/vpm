import render, { marked, Renderer, Lexer } from "vmarked";
const lexer: marked.Lexer = new Lexer();
marked.Lexer.prototype.lex = function (text: string): marked.TokensList {
  this.blockTokens(text, this.tokens);
  while (this.inlineQueue.length) {
    const job = this.inlineQueue.shift()!;
    this.inlineTokens(job.src, job.tokens);
  }
  return this.tokens;
};
const r: marked.Renderer = new Renderer();
r.heading = (body, level) => String(level) + body;
marked.setOptions({
  renderer: r,
  highlight: (code, lang) => lang + code,
  smartypants: false,
  pedantic: false,
  sanitize: false,
  breaks: false,
  gfm: true,
});
const html: string = render("a") + marked.parse("b") + marked("c");
void [html, lexer];
