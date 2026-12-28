import mark, { type AnnotationPath } from "vbabel-helper-annotate-as-pure";
declare const path: AnnotationPath;
mark(path);
mark({ type: "NewExpression", callee: { type: "Identifier" } });
// @ts-expect-error a non-null path node must have a type
mark({ node: 42 });
