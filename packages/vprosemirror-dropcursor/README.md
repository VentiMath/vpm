# vprosemirror-dropcursor

Drag feedback for SimpleEditor, measured against prosemirror-dropcursor 1.8.4 on Tiptap 3.35.3. The plugin uses the editor's existing state and transform modules through its `@tiptap/pm` peer.

```js
import { dropCursor } from "vprosemirror-dropcursor";

const plugin = dropCursor({ class: "drop-guide", color: "currentColor", width: 2 });
```

Use one drop plugin per view. The default is a one-pixel black line. Set
`color: false` to style it entirely through CSS. Block drops span the
neighboring block and text drops use the caret height. For internal drags,
the schema determines the nearest insertion point. A node may disable the
marker with `disableDropCursor` or a predicate that receives the view, hit
and event.

The marker uses the editor's document, allows pointer events through and
accounts for scaling, scrolling and container borders. It clears on a
missed hit, a newly forbidden target, leaving the editor, a read-only
transition or destruction. This package only draws feedback. The editor
still owns drag data and insertion. Rotation and non-axis-aligned transforms
are outside the checked scope.

The [Chrome comparison](../../scripts/tiptap-marks-conformance/dropcursor-browser.cjs)
substitutes the plugin in a separate StarterKit build. The public kit keeps
its original dependencies. [Benchmarks](bench/results) measure setup and
teardown with a listener fixture. They do not measure browser layout time.
