# vtiptap-extension-task-item

Use this node with Tiptap Core, the matching ProseMirror peer and a task
list in the same editor. With nesting enabled, Tab indents and Shift+Tab
lifts a row. Enter splits a row and starts the next task unchecked.

```ts
import { TaskItem } from "vtiptap-extension-task-item"

const item = TaskItem.configure({ nested: true })
```

A leading `[ ]`, `[]` or `[x]` followed by whitespace creates a task.
The checked state is stored in JSON and in the HTML `data-checked` attribute.
The checkbox writes to the editor transaction history, so undo, redo
and reloading saved content preserve the state.

The live editor puts an accessible name on the checkbox and keeps the adjacent
span available as a visual checkmark. The name uses the first paragraph,
so checking a nested item does not change the parent’s label. Provide
`a11y.checkboxLabel(node, checked)` to customize or translate it. In
read-only mode the checkbox reverts unless `onReadOnlyChecked` accepts
the proposed change. This callback does not edit the document.

Tested on Core 2.27.2 with 2.11.7 list extensions and on 3.35.3.
The supported paths are interactive editing, HTML and JSON. Markdown
document import and export are outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
