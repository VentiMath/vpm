import keycode, { type KeyEvent, isEventKey, codes, names } from "vkeycode";

function closePanel(event: KeyEvent) {
  return keycode(event) === "esc";
}
const closed: boolean = closePanel({ which: 0, keyCode: 0, key: "Escape" });
const composed: boolean = isEventKey({ key: "Escape", isComposing: true }, 27);
const reverse: string | undefined = names[codes.esc!];
// @ts-expect-error numeric fields are not strings
closePanel({ keyCode: "27" });
void [closed, composed, reverse];
