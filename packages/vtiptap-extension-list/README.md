# vtiptap-extension-list

Bullet lists, ordered lists, list items and list keyboard editing for Tiptap
3.35.3. The workspace StarterKit already registers these four extensions.

```ts
import { BulletList, ListItem, ListKeymap, OrderedList } from "vtiptap-extension-list"

// Add to an editor with a document, paragraph and text schema.
const extensions = [BulletList, OrderedList, ListItem, ListKeymap]
```

The toolbar can query and run `toggleBulletList()` and `toggleOrderedList()`.
Use Mod+Shift+8 or Mod+Shift+7 to toggle, Enter to split an item, and Tab or
Shift+Tab to indent or lift it. The keymap also understands nested tasks.
Register [TaskItem](../vtiptap-extension-task-item) and
[TaskList](../vtiptap-extension-task-list) separately for checkboxes.

Ordered lists retain the starting number and marker style in HTML and JSON.
Plain-text paste recognizes consecutive positive numbers, single letters
or Roman numerals. Other text stays with the normal paste handler.
The tested scope is SimpleEditor. It excludes Markdown conversion,
the aggregate ListKit, and the upstream helper namespace.

[Checks](../../scripts/tiptap-marks-conformance) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
