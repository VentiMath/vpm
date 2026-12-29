import type { ReactNode, ReactPortal } from "react";
import ReactDOM, {
  createPortal,
  flushSync,
  requestFormReset,
  useFormStatus,
} from "react-dom";
import * as portals from "react-dom";
import {
  createRoot,
  hydrateRoot,
  type Root,
  type RootOptions,
} from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";

function Marker({ n }: { n: number }) {
  return <sup>{n}</sup>;
}

const host = document.createElement("main");
const printPage = document.implementation.createHTMLDocument();
const note: ReactPortal = createPortal(<Marker n={3} />, document.body, 3);
const printCopy = ReactDOM.createPortal(note.children, printPage.body);
const menu = portals.createPortal(
  <nav>{note}</nav>,
  host.attachShadow({ mode: "open" }),
  "navigation",
);
const view: ReactNode = (
  <>
    {menu}
    {printCopy}
  </>
);

type Reports = Pick<RootOptions, "onCaughtError" | "onRecoverableError">;
const reports: Reports = {
  onCaughtError(error, info) {
    info.errorBoundary?.forceUpdate();
    if (error instanceof Error) console.error(error.message);
  },
  onRecoverableError(error, info) {
    console.error(info.componentStack?.trim(), error);
  },
};
const root: Root = createRoot(host, {
  ...reports,
  identifierPrefix: "reader",
  onUncaughtError(error, info) {
    console.error(info.componentStack, error);
    // @ts-expect-error Thrown values must be narrowed.
    console.error(error.message);
  },
});
const answer: number = flushSync(() => {
  root.render(view);
  return 42;
});
root.render(null);
root.unmount();
createRoot(document.createDocumentFragment()).unmount();
const question = (
  <section>
    <Marker n={1} /> Statement
  </section>
);
const options = { identifierPrefix: "paper" };
const markup: string = renderToStaticMarkup(question);
host.innerHTML = renderToString(question, options);
hydrateRoot(host, question, options).unmount();
function Reset() {
  const status = useFormStatus();
  if (status.pending)
    return <output>{status.data.get("title")?.toString()}</output>;
  return <form onReset={(e) => requestFormReset(e.currentTarget)} />;
}
// @ts-expect-error Roots require a container.
createRoot(null);
// @ts-expect-error A text node cannot host a root.
createRoot(document.createTextNode("text"));
// @ts-expect-error Documents are root hosts but cannot host a portal.
createPortal(note, printPage);
// @ts-expect-error A missing body requires a guard.
createPortal(view, document.querySelector(".missing"));
// @ts-expect-error Keys cannot be ordinary objects.
createPortal(menu, host, { key: 1 });
// @ts-expect-error Root rendering accepts nodes, not a component constructor.
root.render(Marker);
// @ts-expect-error Server output requires renderable content.
renderToStaticMarkup({ arbitrary: "data" });
// @ts-expect-error An element other than a form is not a reset target.
requestFormReset(host);
