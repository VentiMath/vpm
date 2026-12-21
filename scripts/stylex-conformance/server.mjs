import { renderToStaticMarkup } from "react-dom/server";
import { panel } from "./sample.jsx";
export function render(index) {
  return renderToStaticMarkup(panel(index));
}
