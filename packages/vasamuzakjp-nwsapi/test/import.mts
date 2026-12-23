import createEngine from "vasamuzakjp-nwsapi";
declare const document: { documentElement: { id: string } };
const selector = createEngine({ document });
const first: string | undefined = selector.closest(
  "nav",
  document.documentElement,
)?.id;
selector.select("*", document, (el) => el.id === "x");
