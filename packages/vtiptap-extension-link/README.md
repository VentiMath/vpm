# vtiptap-extension-link

Link editing for VentiMath's SimpleEditor. The host provides Tiptap Core and
ProseMirror. The extension adds no runtime dependencies of its own.

```ts
import Link from "vtiptap-extension-link";

const links = Link.configure({ openOnClick: false });
// Include links in the editor's extensions.
editor.chain().focus().extendMarkRange("link").setLink({ href: "/results" }).run();
editor.commands.unsetLink();
```

Both default and named `Link` exports support `.extend()`. Keep the editor's
custom click selection, Escape handling and button filter in its wrapper.
It can add those behaviors through `this.parent()`. With StarterKit 3 use
`StarterKit.configure({ link: false })` to avoid registering Link twice.

- Use `setLink`, `toggleLink`, `unsetLink` and `getAttributes("link")`. The
  popover may also insert a marked text node directly. The rendered link is
  checked even when the command was bypassed. `preventAutolink` suppresses
  automatic relinking for a transaction.
- The toolbar can check `can().setLink({ href: "" })` before the user enters
  a URL. Relative paths, fragments and allowed schemes work. `isAllowedUri`
  and `shouldAutoLink` options can restrict destinations. Protocol lists
  belong to the configured editor.
- Paste a single URL over selected text to link the selection. Pasted prose,
  a typed space or a paragraph break can turn a web or email address into a
  link. Common terminal punctuation is excluded. Bare hosts use the configured
  protocol, initially HTTP. Manual links and explicitly typed web URLs do
  not require a recognized top-level domain.
- Tiptap 2 documents keep the four attributes href, target, rel and class.
  The current host also supports title. The tests cover the app's versions
  of Core 2.27.2 and PM 2.11.7 and the 3.35.3 host.

Automatic detection targets everyday web addresses and email. It uses a
[limited domain suffix set](urls.cjs) and an 8,192-character limit per candidate.
It does not implement the entire linkifyjs grammar, Markdown links or custom
scheme tokenization. The URI check is a scheme filter. Use your application's
own destination rules for host restrictions.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
