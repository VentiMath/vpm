"use strict";
const { prettyDOM, getByRole, prettyFormat } = require("@testing-library/dom");
module.exports = function observe(document) {
  const root = document.body;
  root.innerHTML =
    '<main><form aria-label="Contest signup" data-note="&quot;ready&quot;"><h2>Grade &amp; team</h2><input id="grade" value="8"><button disabled>Next</button><p>𝔭 &lt; 7</p><!-- internal --><style>.hidden{display:none}</style><script>/* skipped */</script></form><svg><title>Graph</title><path d="M0 0L3 1"/></svg></main>';
  const form = root.querySelector("form");
  const results = [];
  for (const options of [
    { highlight: false },
    { highlight: true },
    {
      highlight: true,
      theme: {
        tag: "blueBright",
        prop: "white",
        value: "magenta",
        content: "bold",
      },
    },
    { min: true, highlight: false },
    { indent: 0, highlight: false },
    { indent: 4, maxDepth: 2, highlight: true },
    { maxDepth: 0, highlight: false },
    { highlight: false, filterNode: (n) => n.nodeName !== "INPUT" },
  ]) {
    for (const target of [document, form, root.firstChild]) {
      for (const limit of [73, 7000])
        results.push(prettyDOM(target, limit, options));
    }
  }
  const frame = document.createElement("iframe");
  root.appendChild(frame);
  frame.contentDocument.body.innerHTML = "<p>Other document</p>";
  results.push(prettyDOM(frame.contentDocument, 7000, { highlight: false }));
  frame.remove();
  const failures = [];
  for (const role of ["button", "slider"]) {
    try {
      getByRole(root, role, { name: "Previous" });
    } catch (e) {
      failures.push(e.message);
    }
  }
  const { DOMElement, DOMCollection } = prettyFormat.plugins;
  const collections = [
    form.elements,
    form.attributes,
    form.childNodes,
    form.dataset,
    root.children,
  ];
  const lists = collections.map((value) =>
    prettyFormat.format(value, { plugins: [DOMCollection, DOMElement] }),
  );
  return { results, failures, lists };
};
