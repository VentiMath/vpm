export interface AST {
  readonly type: string;
}
export interface Member<T extends AST, K extends boolean> {
  type: K extends true ? "OptionalMemberExpression" : "MemberExpression";
  object: T;
  property: { type: "Identifier"; name: "call" | "apply" };
  computed: false;
  optional: K extends true ? true : null;
}
export type Call<
  T extends AST,
  R extends AST,
  K extends boolean,
> = K extends true
  ? {
      type: "OptionalCallExpression";
      callee: Member<T, true>;
      arguments: [R, ...AST[]];
      optional: false;
    }
  : {
      type: "CallExpression";
      callee: Member<T, false>;
      arguments: [R, ...AST[]];
    };
export default function optimiseCallExpression<
  T extends AST,
  R extends AST,
  K extends boolean = false,
  A extends AST = AST,
>(target: T, receiver: R, args: readonly A[], optional?: K): Call<T, R, K>;
