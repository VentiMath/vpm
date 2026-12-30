import Base, {
  Link,
  type LinkAttributes,
  isAllowedUri,
} from "vtiptap-extension-link";
import type { Editor, Extensions } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
const Custom = Base.extend({
  inclusive: false,
  parseHTML() {
    return [{ tag: "a[href]" }];
  },
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() || []),
      new Plugin({
        props: {
          handleClick() {
            return false;
          },
        },
      }),
    ];
  },
});
const installed: Extensions = [Custom.configure({ openOnClick: false })];
const attrs: LinkAttributes = { href: "/results" };
declare const editor: Editor;
const enabled: boolean = editor.can().setLink({ href: "" });
const active: boolean = editor.isActive(Link.name);
const valid: boolean = isAllowedUri(attrs.href);
const applied: boolean = editor
  .chain()
  .focus()
  .extendMarkRange("link")
  .setLink(attrs)
  .toggleLink()
  .unsetLink()
  .run();
const removed: boolean = editor
  .chain()
  .unsetMark("link", { extendEmptyMarkRange: true })
  .setMeta("preventAutolink", true)
  .run();
// @ts-expect-error a link requires a URL
editor.commands.setLink({ target: "_self" });
