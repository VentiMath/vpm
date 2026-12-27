import api, {
  type ColumnarOptions,
  wordWrap,
  Cursor,
} from "vionic-utils-terminal";
const opts: ColumnarOptions = { headers: ["API", "ID"] };
const table: string = api.columnar([["iOS", "demo"]], opts);
wordWrap(table, { indentation: 2 });
Cursor.stream = { isTTY: true, write: (text) => text.length };
