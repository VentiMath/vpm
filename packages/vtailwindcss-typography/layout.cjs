"use strict";

const ink = (name) => "var(--tw-prose-" + name + ")";
const ratio = (n, d) => String(Number((n / d).toFixed(7)));
const em = (n, d) => (n === 0 ? "0" : ratio(n, d) + "em");
const vertical = (a, b = a) => ({ marginTop: a, marginBottom: b });
const inset = (x, y) => ({
  paddingInlineStart: x,
  paddingInlineEnd: x,
  paddingTop: y,
  paddingBottom: y,
});

// Express a size as the line box and gaps of a nominal 16 or 14 pixel grid.
// Distances are relative to each element's own font size in the output.
function layout(small) {
  const base = small ? 14 : 16;
  const unit = (n) => em(n, base);
  const line = small ? 24 : 28;
  const block = unit(small ? 16 : 20);
  const minor = unit(small ? 4 : 8);
  const nested = unit(small ? 8 : 12);
  const indent = unit(small ? 22 : 26);
  const media = unit(small ? 24 : 32);
  const fine = base - 2;
  const title = small ? 18 : 20;
  const root = small ? ".prose-sm" : ".prose";
  const rules = {
    fontSize: ratio(base, 16) + "rem",
    lineHeight: ratio(line, base),
  };

  // Inputs are fixed element selectors. Keep the pseudo-element separate so
  // the exclusion applies to its owner and the rule keeps class specificity.
  function rule(subject, style, pseudo = "") {
    const selector =
      ":where(" + subject + "):not(:where(.not-prose, .not-prose *))" + pseudo;
    rules[selector] = style;
  }

  // All element rules have equal specificity. Set generic code first so
  // the heading-specific sizes and the preformatted reset can override it.
  rule("code", {
    fontSize: unit(fine),
    ...(!small && { fontWeight: "600", color: ink("code") }),
  });
  if (!small) decorate(rule);
  rule("p, dl", vertical(block));
  const leadGap = em(small ? 16 : 24, title);
  rule(".lead", {
    ...(!small && { color: ink("lead") }),
    fontSize: unit(title),
    lineHeight: ratio(line + 4, title),
    ...vertical(leadGap),
  });

  // [font, line height, gap above, gap below, weight]
  const titles = small
    ? [
        [30, 36, 0, 24, 800],
        [20, 28, 32, 16, 700],
        [18, 28, 28, 8, 600],
        [14, 20, 20, 8, 600],
      ]
    : [
        [36, 40, 0, 32, 800],
        [24, 32, 48, 24, 700],
        [20, 32, 32, 12, 600],
        [16, 24, 24, 8, 600],
      ];
  for (const [i, [size, height, above, below, weight]] of titles.entries()) {
    const heading = "h" + (i + 1);
    rule(heading, {
      ...(!small && { fontWeight: String(weight), color: ink("headings") }),
      ...(i !== 3 && { fontSize: unit(size) }),
      lineHeight: ratio(height, size),
      ...vertical(em(above, size), em(below, size)),
    });
    if (!small)
      rule(heading + " strong", {
        color: "inherit",
        fontWeight: String(weight + 100),
      });
    if (i === 1 || i === 2)
      rule(heading + " code", {
        fontSize: em(size - (i === 1 && !small ? 3 : 2), size),
      });
  }
  rule("hr", {
    ...(!small && { borderTopWidth: "1px", borderColor: ink("hr") }),
    ...vertical(unit(small ? 40 : 48)),
  });
  rule("blockquote", {
    ...(!small && {
      fontStyle: "italic",
      fontWeight: "500",
      color: ink("quotes"),
      borderInlineStartWidth: "0.25rem",
      borderInlineStartColor: ink("quote-borders"),
      quotes: '"“" "”" "‘" "’"',
    }),
    ...vertical(em(small ? 24 : 32, title)),
    paddingInlineStart: em(20, title),
  });

  rule("ol, ul", { ...vertical(block), paddingInlineStart: indent });
  rule("li", vertical(minor));
  rule("ol > li, ul > li", { paddingInlineStart: unit(6) });
  rule("ul ul, ul ol, ol ul, ol ol", vertical(nested));
  rule(root + " > ul > li p", vertical(nested));
  for (const edge of ["first", "last"]) {
    const targets = ["ol", "ul"].map(
      (list) => root + " > " + list + " > li > p:" + edge + "-child",
    );
    rule(
      targets.join(", "),
      edge === "first" ? { marginTop: block } : { marginBottom: block },
    );
  }
  rule("dt", {
    marginTop: block,
    ...(!small && { color: ink("headings"), fontWeight: "600" }),
  });
  rule("dd", { marginTop: minor, paddingInlineStart: indent });

  rule("figure, img, picture, video", vertical(media));
  rule("picture > img, figure > *", vertical("0"));
  rule("figcaption", {
    ...(!small && { color: ink("captions") }),
    fontSize: unit(fine),
    lineHeight: ratio(small ? 16 : 20, fine),
    marginTop: em(small ? 8 : 12, fine),
  });

  const shadow = ink("kbd-shadows");
  rule("kbd", {
    ...(!small && {
      fontWeight: "500",
      fontFamily: "inherit",
      color: ink("kbd"),
      boxShadow: "0 0 0 1px " + shadow + ", 0 3px 0 " + shadow,
    }),
    fontSize: unit(fine),
    borderRadius: "0.3125rem",
    ...inset(unit(small ? 5 : 6), unit(small ? 2 : 3)),
  });
  const codeLine = small ? 20 : 24;
  rule("pre", {
    ...(!small && {
      color: ink("pre-code"),
      backgroundColor: ink("pre-bg"),
      overflowX: "auto",
      fontWeight: "400",
    }),
    fontSize: unit(fine),
    lineHeight: ratio(codeLine, fine),
    borderRadius: small ? "0.25rem" : "0.375rem",
    ...vertical(em(codeLine, fine)),
    ...inset(em(small ? 12 : 16, fine), em(small ? 8 : 12, fine)),
  });
  if (!small)
    rule("pre code", {
      backgroundColor: "transparent",
      borderWidth: "0",
      borderRadius: "0",
      padding: "0",
      color: "inherit",
      fontFamily: "inherit",
      fontSize: "inherit",
      fontWeight: "inherit",
      lineHeight: "inherit",
    });

  const x = em(small ? 12 : 8, fine),
    y = em(8, fine);
  rule("table", {
    ...(!small && { width: "100%", tableLayout: "auto", ...vertical("2em") }),
    fontSize: unit(fine),
    lineHeight: ratio(small ? 18 : 24, fine),
  });
  rule("thead th", {
    ...(!small && {
      verticalAlign: "bottom",
      color: ink("headings"),
      fontWeight: "600",
    }),
    paddingInlineStart: x,
    paddingInlineEnd: x,
    paddingBottom: y,
  });
  rule("tbody td, tfoot td", inset(x, y));
  const cells = ":is(thead th, tbody td, tfoot td)";
  rule(cells + ":first-child", { paddingInlineStart: "0" });
  rule(cells + ":last-child", { paddingInlineEnd: "0" });

  rule("hr + *, h2 + *, h3 + *, h4 + *, " + root + " > :first-child", {
    marginTop: "0",
  });
  rule(root + " > :last-child", { marginBottom: "0" });
  return rules;
}

function decorate(rule) {
  rule("a", {
    color: ink("links"),
    textDecoration: "underline",
    fontWeight: "500",
  });
  rule("strong", { fontWeight: "600", color: ink("bold") });
  rule(
    "a strong, blockquote strong, thead th strong, a code, h1 code, h2 code, h3 code, h4 code, blockquote code, thead th code",
    { color: "inherit" },
  );
  rule("picture", { display: "block" });
  rule("blockquote p:first-of-type", { content: "open-quote" }, "::before");
  rule("blockquote p:last-of-type", { content: "close-quote" }, "::after");
  for (const side of ["::before", "::after"]) {
    rule("code", { content: '"`"' }, side);
    rule("pre code", { content: "none" }, side);
  }
  rule("ol", { listStyleType: "decimal" });
  rule("ul", { listStyleType: "disc" });
  for (const [letter, style] of [
    ["a", "alpha"],
    ["i", "roman"],
  ]) {
    for (const sensitive of ["", " s"]) {
      for (const upper of [true, false]) {
        const type = upper ? letter.toUpperCase() : letter;
        rule('ol[type="' + type + '"' + sensitive + "]", {
          listStyleType: (upper ? "upper-" : "lower-") + style,
        });
      }
    }
  }
  rule('ol[type="1"]', { listStyleType: "decimal" });
  rule("ol > li", { fontWeight: "400", color: ink("counters") }, "::marker");
  rule("ul > li", { color: ink("bullets") }, "::marker");
  rule("th, td", { textAlign: "start" });
  rule("thead", {
    borderBottomColor: ink("th-borders"),
    borderBottomWidth: "1px",
  });
  rule("tfoot", { borderTopColor: ink("th-borders"), borderTopWidth: "1px" });
  rule("tbody tr", {
    borderBottomColor: ink("td-borders"),
    borderBottomWidth: "1px",
  });
  rule("tbody tr:last-child", { borderBottomWidth: "0" });
  rule("tbody td", { verticalAlign: "baseline" });
  rule("tfoot td", { verticalAlign: "top" });
}
module.exports = { layout };
