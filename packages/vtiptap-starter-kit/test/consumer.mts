import { getSchema } from "@tiptap/core";
import StarterKit, {
  StarterKit as Kit,
  type StarterKitOptions,
} from "vtiptap-starter-kit";
const options: Partial<StarterKitOptions> = {
  blockquote: false,
  code: false,
  codeBlock: false,
  link: false,
  trailingNode: false,
  heading: { levels: [1, 2, 3, 4] },
  horizontalRule: { HTMLAttributes: { class: "rule" } },
  undoRedo: { depth: 5 },
  dropcursor: { color: "blue" },
  gapcursor: false,
};
getSchema([StarterKit.configure(options)]);
Kit.configure({
  // @ts-expect-error only six heading levels exist
  heading: { levels: [7] },
});
