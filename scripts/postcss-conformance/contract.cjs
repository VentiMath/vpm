"use strict";
const a = require("node:assert/strict"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const site = require("postcss"),
  current = require("postcss-current");
const pkg = process.env.VPM_LEAF_INSTALL;
const candidate = pkg
  ? createRequire(path.join(pkg, "package.json"))("vpostcss")
  : require("../../packages/vpostcss");
const sheets = [
  "/* heading */\r\n@layer base, ui;\r\n:root { --ink: rgb(41 42 43); }\r\n",
  '@import "./fonts.css";\n@media (width > 30em) { .x:hover { background: url("./a.svg#logo") } }',
  'a { mask: url("a;{b}.png");  color: red !important;  }',
  '.b[data-key="x:y"]::before{content:"x;y:\\\"}";--test: 0; background:linear-gradient(black,white),url(bg)}',
  ".item{--tokens:{fg:red;bg:var(--color)};--empty: ;width:calc(100% - var(--size,2rem))}",
  ".row {color: red; &:is(:hover,:focus) {border:1px solid red;} color: blue; }",
  "@supports (display:grid) { .nested {display:grid; } }",
  '@font-face { font-family: "Plain"; src: url(font.woff2) format("woff2"); }',
  "@keyframes slide{0%{opacity:0}100%{opacity:1}}",
  '@charset "UTF-8";\na{background-image:image-set(url(icon) 1x, url(big) 2x)}',
  'a { background: url("data:image/svg+xml;base64,Rw==") no-repeat; }',
  "/* nested */ a{ /* start */color: red;/*end*/ }",
  ".z{a:b; c:d; --color: green  ; --icon: url(foo.svg);}",
  ".a{x:1!important;y:2 ! important; z:3 !IMPORTANT}",
  "@layer components { .tag { margin: 0; padding: 0 } }",
  "@page { size: 21cm 30cm }",
  '.a { mask: url(./x.svg); /* a */ background: image-set("a" 1x, "b" 2x); }',
  ".c\\:1{font-family:a\\;b; background:url(https://example.invalid/a.png?x=a;b=c)}",
  '.x {--quote: "/*not comment*/"; content: "/* value */";}',
  ".foo { border-color: var(--class); background: url(path/sub.svg#id) }",
];
const config = {
  from: "/project/src/demo.css",
  to: "/project/build/site.css",
  map: { annotation: false, inline: false },
};
async function exercise(post, css) {
  const seen = [];
  const plugins = [
    {
      postcssPlugin: "urls",
      async Once(root) {
        const pending = [];
        root.walkDecls((d) => {
          seen.push([
            d.prop,
            d.value,
            d.important === true,
            d.source.start,
            d.source.end,
            d.source.input.file,
          ]);
          if (d.value.includes("url("))
            pending.push(
              Promise.resolve().then(() => {
                d.value = d.value.replaceAll("url(", "url(prefix-");
              }),
            );
        });
        await Promise.all(pending);
      },
    },
  ];
  const result = await post(plugins).process(css, config);
  return [result.css, seen, result.map.toJSON()];
}
async function features(post) {
  const p = {
    postcssPlugin: "changes",
    Declaration: {
      color(d) {
        if (d.value === "red") d.value = "purple";
      },
    },
  };
  const first = await post([p]).process(
    ".warml { color: red; }\n.hmmt { color: blue; }",
    config,
  );
  const second = await post([p]).process(first.css, {
    from: config.to,
    to: "/project/dist/main.css",
    map: { prev: first.map.toJSON(), inline: false, annotation: false },
  });
  const root = post.parse(
    "a{mask:url(a);color:blue;width:100%;height:1rem} b{x:y}",
    config,
  );
  root.walkDecls(/^width|height$/, (d) => d.remove());
  root.first.last.cloneBefore({ prop: "background", value: "url(image)" });
  root.first.first.replaceWith(
    post.decl({
      prop: "opacity",
      value: 1,
      raws: { before: "", between: ":" },
    }),
  );
  const warn = (
    await post([
      {
        postcssPlugin: "notice",
        Once(r, { result }) {
          result.warn("one", { node: r.first });
        },
      },
    ]).process("body{}", config)
  ).warnings()[0];
  return [
    first.css,
    first.map.toJSON(),
    second.map.toJSON(),
    root.toString(),
    warn.text,
    warn.plugin,
    warn.line,
    warn.column,
  ];
}
async function main() {
  for (const css of sheets) {
    const actual = await exercise(candidate, css);
    for (const compare of [site, current])
      a.deepEqual(actual, await exercise(compare, css), css);
  }
  for (const compare of [site, current]) {
    a.deepEqual(await features(candidate), await features(compare));
    for (const s of [
      "}a",
      "div{",
      "div { bad }",
      "/* missing",
      'a{color:"broken}',
      "a{width:calc(2 + 1;}",
      "a { x: foo color: blue }",
    ]) {
      const failing = (p) => {
        try {
          p.parse(s, config);
        } catch (e) {
          return [e.name, e.line, e.column, e.file];
        }
        throw Error("Expected parse failure");
      };
      a.deepEqual(failing(candidate), failing(compare), s);
    }
  }
  console.log(
    sheets.length,
    "stylesheets, URL rewriting, warnings, locations, mutations, source maps and chained maps matched PostCSS 8.5.8 and 8.5.35",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
