import optimise, {
  type AST,
  type Call,
} from "vbabel-helper-optimise-call-expression";
const obj = { type: "ThisExpression" } as const;
const fn = { type: "Identifier", name: "fn" } as const;
const args: readonly AST[] = [{ type: "NumericLiteral" }];
const call = optimise(fn, obj, args, true);
const key: "fn" = call.callee.object.name;
const tag: "ThisExpression" = call.arguments[0].type;
const shortCircuit: true = call.callee.optional;
const ordinary: Call<typeof fn, typeof obj, false> = optimise(fn, obj, args);
// @ts-expect-error optional flag is boolean
optimise(fn, obj, [], "optional");
