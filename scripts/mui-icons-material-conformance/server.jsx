import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
export function render(names, props) {
  return renderToStaticMarkup(
    names.map((name) =>
      React.createElement(icons[name], { key: name, ...props }),
    ),
  );
}
