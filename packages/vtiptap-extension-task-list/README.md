# vtiptap-extension-task-list

Register a checklist with Tiptap and the task item node in the same editor.
The list uses Tiptap Core as a peer and has no runtime dependency on the
combined list package.

```ts
import { TaskList } from "vtiptap-extension-task-list"
import { TaskItem } from "vtiptap-extension-task-item"

const checklist = [TaskList, TaskItem.configure({ nested: true })]
// Include ...checklist alongside StarterKit in the editor's extensions.
```

The toolbar can use the host's list commands directly.

```ts
const enabled = editor.can().toggleList("taskList", "taskItem")
const active = editor.isActive("taskList")
if (enabled) editor.chain().focus().toggleList("taskList", "taskItem").run()
```

`editor.commands.toggleTaskList()` and Ctrl/Cmd+Shift+9 use the same
list command. Set `itemTypeName` to use a renamed item node. Configure
`HTMLAttributes` to add attributes to the list. The `data-type="taskList"`
marker distinguishes saved and pasted checklists from ordinary bullet lists.
The [item node](../vtiptap-extension-task-item) owns each row's checked state.

Tested with the app's 2.11.7 extensions and Core 2.27.2, and with 3.35.3.
The verified scope covers editing, HTML and JSON. Markdown import and
export are outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
