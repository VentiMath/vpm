import transform, {
  type MemberPath,
  type Services,
} from "vbabel-helper-member-expression-to-functions";
declare const path: { traverse(): void };
const visitor = {
  MemberExpression(this: Services, member: MemberPath) {
    this.handle(member, true);
  },
};
transform(path, visitor, {
  get(m: MemberPath) {
    return m.node.property;
  },
});
// @ts-expect-error path must support traversal
transform({}, visitor, {
  get(m: MemberPath) {
    return m.node.object;
  },
});
