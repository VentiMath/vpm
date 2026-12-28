export interface AnnotationNode {
  readonly type: string;
}
export interface AnnotationPath {
  readonly node: AnnotationNode | null;
}
export default function annotateAsPure<
  T extends AnnotationNode | AnnotationPath,
>(target: T): void;
